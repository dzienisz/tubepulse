import { applyHeartbeat } from '../shared/analytics';
import { getFirefoxBrowser } from '../shared/browser-panel';
import { loadStorage, saveStorage } from '../shared/storage';
import type { RuntimeMessage, RydData, StorageSchema } from '../shared/types';
import { registerUninstallSurvey } from '../shared/uninstall-survey';

const MAX_STORED_VIDEOS = 2000;
const RYD_CACHE_TTL_MS = 3_600_000; // 1 hour

registerUninstallSurvey(typeof chrome !== 'undefined' ? chrome.runtime : undefined);

const rydCache = new Map<string, { data: RydData | null; fetchedAt: number }>();

// Serialized storage queue prevents race conditions across multiple YouTube tabs
let storageQueue: Promise<unknown> = Promise.resolve();

function enqueueStorageTask<T>(task: (current: StorageSchema) => Promise<{ next?: StorageSchema; result: T }>): Promise<T> {
  const run = storageQueue.then(async () => {
    const current = await loadStorage();
    const { next, result } = await task(current);
    if (next) {
      await saveStorage(next);
    }
    return result;
  });
  storageQueue = run.catch(() => undefined);
  return run;
}

function pruneVideos(videos: StorageSchema['videos']): StorageSchema['videos'] {
  const entries = Object.entries(videos);
  if (entries.length <= MAX_STORED_VIDEOS) return videos;
  entries.sort((a, b) => b[1].lastWatchedAt - a[1].lastWatchedAt);
  return Object.fromEntries(entries.slice(0, MAX_STORED_VIDEOS));
}

async function fetchRydData(videoId: string): Promise<RydData | null> {
  const cached = rydCache.get(videoId);
  if (cached && Date.now() - cached.fetchedAt < RYD_CACHE_TTL_MS) {
    return cached.data;
  }

  const storage = await loadStorage();
  if (!storage.settings.enableDislikeApi) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(
      `https://returnyoutubedislikeapi.com/votes?videoId=${encodeURIComponent(videoId)}`,
      { signal: controller.signal }
    );
    if (!res.ok) {
      rydCache.set(videoId, { data: null, fetchedAt: Date.now() });
      return null;
    }
    const json = (await res.json()) as {
      dislikes?: number;
      likes?: number;
      rating?: number;
    };
    const data: RydData = {
      dislikes: typeof json.dislikes === 'number' ? json.dislikes : 0,
      likes: typeof json.likes === 'number' ? json.likes : 0,
      rating: typeof json.rating === 'number' ? json.rating : 0
    };
    rydCache.set(videoId, { data, fetchedAt: Date.now() });
    return data;
  } catch {
    rydCache.set(videoId, { data: null, fetchedAt: Date.now() });
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function openDashboardTab(tab?: string): Promise<void> {
  const baseUrl = chrome.runtime.getURL('dashboard.html');
  const targetUrl = tab ? `${baseUrl}#${encodeURIComponent(tab)}` : baseUrl;
  const existing = await chrome.tabs.query({ url: `${baseUrl}*` });
  if (existing.length > 0 && existing[0].id !== undefined) {
    await chrome.tabs.update(existing[0].id, { active: true, url: targetUrl });
    if (existing[0].windowId !== undefined) {
      await chrome.windows.update(existing[0].windowId, { focused: true });
    }
    return;
  }
  await chrome.tabs.create({ url: targetUrl });
}

chrome.runtime.onMessage.addListener((message: RuntimeMessage, sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;

  if (message.type === 'RECORD_HEARTBEAT') {
    enqueueStorageTask(async (current) => {
      const updated = applyHeartbeat(current, message.payload);
      const next: StorageSchema = {
        ...updated,
        videos: pruneVideos(updated.videos)
      };
      return { next, result: true };
    })
      .then((ok) => sendResponse({ ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message.type === 'UPDATE_ACTIVE_SESSION') {
    enqueueStorageTask(async (current) => {
      if (current.settings.trackingPaused || !current.settings.saveVideoHistory) {
        return {
          next: current.activeSession ? { ...current, activeSession: null } : undefined,
          result: true
        };
      }
      const session = {
        ...message.payload,
        tabId: sender.tab?.id ?? message.payload.tabId
      };
      return {
        next: { ...current, activeSession: session },
        result: true
      };
    })
      .then((ok) => sendResponse({ ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message.type === 'CLEAR_ACTIVE_SESSION') {
    enqueueStorageTask(async (current) => {
      const tabId = sender.tab?.id;
      const shouldClear =
        !current.activeSession ||
        (message.videoId && current.activeSession.videoId === message.videoId) ||
        (tabId !== undefined && current.activeSession.tabId === tabId);
      if (!shouldClear) return { result: false };
      return {
        next: { ...current, activeSession: null },
        result: true
      };
    })
      .then((ok) => sendResponse({ ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message.type === 'FETCH_RYD') {
    fetchRydData(message.videoId)
      .then((data) => sendResponse({ data }))
      .catch(() => sendResponse({ data: null }));
    return true;
  }

  if (message.type === 'OPEN_DASHBOARD') {
    openDashboardTab(message.tab)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message.type === 'OPEN_SIDEPANEL') {
    const windowId = sender.tab?.windowId;
    const openFn = async () => {
      if (chrome.sidePanel?.open && windowId !== undefined) {
        await chrome.sidePanel.open({ windowId });
        return true;
      }
      const win = await chrome.windows.getLastFocused();
      if (chrome.sidePanel?.open && win.id !== undefined) {
        await chrome.sidePanel.open({ windowId: win.id });
        return true;
      }
      const ffBrowser = getFirefoxBrowser();
      if (ffBrowser?.sidebarAction?.open) {
        try {
          await ffBrowser.sidebarAction.open();
          return true;
        } catch {
          // Firefox sidebarAction.open requires direct toolbar/popup user gesture; fall back to companion popup window
        }
      }
      await chrome.windows.create({
        url: chrome.runtime.getURL('sidepanel.html'),
        type: 'popup',
        width: 420,
        height: 760
      });
      return true;
    };
    openFn()
      .then((ok) => sendResponse({ ok }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  return false;
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    const welcomeUrl = `${chrome.runtime.getURL('dashboard.html')}?welcome=1`;
    chrome.tabs.create({ url: welcomeUrl }).catch(() => undefined);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  enqueueStorageTask(async (current) => {
    if (current.activeSession?.tabId === tabId) {
      return {
        next: { ...current, activeSession: null },
        result: true
      };
    }
    return { result: false };
  }).catch(() => undefined);
});
