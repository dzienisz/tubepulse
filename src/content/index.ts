import { loadStorage, STORAGE_KEY } from '../shared/storage';
import type { RydData, StorageSchema } from '../shared/types';
import {
  extractVideoMetadata,
  getRouteVideoInfo,
  isYouTubeMusicHost,
  type BridgeVideoPayload
} from './metadata';
import { YouTubeOverlay } from './overlay';
import { PlaybackTracker } from './tracker';

const tracker = new PlaybackTracker();
const overlay = new YouTubeOverlay(
  () => tracker.getLiveSnapshot(),
  () => tracker.findVideoElement()
);

let latestBridge: BridgeVideoPayload | null = null;
let lastUrl = window.location.href;
let currentVideoId: string | null = null;
let rydCacheForPage = new Map<string, RydData | null>();
let currentSettingsEnableRyd = true;

async function syncStorage(): Promise<void> {
  try {
    const data = await loadStorage();
    currentSettingsEnableRyd = data.settings.enableDislikeApi;
    overlay.syncSettings(data);
  } catch {
    // Ignore when extension reloads
  }
}

function requestRyd(videoId: string): void {
  if (!currentSettingsEnableRyd) return;
  if (rydCacheForPage.has(videoId)) {
    const cached = rydCacheForPage.get(videoId) ?? null;
    overlay.updateRyd(videoId, cached);
    tracker.broadcastActive(false, cached?.dislikes ?? null);
    return;
  }
  try {
    chrome.runtime.sendMessage({ type: 'FETCH_RYD', videoId }, (res?: { data?: RydData | null }) => {
      if (chrome.runtime.lastError) return;
      const data = res?.data ?? null;
      rydCacheForPage.set(videoId, data);
      overlay.updateRyd(videoId, data);
      if (videoId === currentVideoId) {
        tracker.broadcastActive(true, data?.dislikes ?? null);
      }
    });
  } catch {
    // Ignore
  }
}

function refreshRoute(): void {
  const route = getRouteVideoInfo(window.location.href, latestBridge?.videoId ?? null);
  if (!route) {
    currentVideoId = null;
    tracker.setVideo(null, null);
    overlay.setVideo(null, null, null);
    return;
  }

  const isNewVideo = route.videoId !== currentVideoId;
  currentVideoId = route.videoId;

  const videoEl = tracker.findVideoElement();
  const metadata = extractVideoMetadata(
    route.videoId,
    route.isShort,
    latestBridge,
    videoEl,
    route.isMusic
  );

  tracker.setVideo(route.videoId, metadata);
  const cachedRyd = rydCacheForPage.get(route.videoId) ?? null;
  overlay.setVideo(route.videoId, metadata, cachedRyd);

  if (isNewVideo) {
    window.postMessage({ source: 'TUBEPULSE_REQUEST_BRIDGE_DATA' }, window.location.origin);
    requestRyd(route.videoId);
    setTimeout(() => refreshMetadataOnly(), 800);
    setTimeout(() => refreshMetadataOnly(), 2000);
  }
}

function refreshMetadataOnly(): void {
  const route = getRouteVideoInfo(window.location.href, latestBridge?.videoId ?? null);
  if (!route || route.videoId !== currentVideoId) return;
  const videoEl = tracker.findVideoElement();
  const metadata = extractVideoMetadata(
    route.videoId,
    route.isShort,
    latestBridge,
    videoEl,
    route.isMusic
  );
  tracker.updateMetadata(metadata);
  overlay.updateMetadata(metadata);
  overlay.ensureMounted();
}

window.addEventListener('message', (evt: MessageEvent) => {
  if (evt.source !== window) return;
  if (evt.data?.source === 'TUBEPULSE_PAGE_BRIDGE' && evt.data.payload) {
    const incoming = evt.data.payload as BridgeVideoPayload;
    latestBridge = incoming;
    if (
      incoming.videoId &&
      incoming.videoId !== currentVideoId &&
      (incoming.isMusic || getRouteVideoInfo(window.location.href, incoming.videoId)?.videoId === incoming.videoId)
    ) {
      refreshRoute();
    } else {
      refreshMetadataOnly();
    }
  }
});

window.addEventListener('yt-navigate-start', () => {
  tracker.flush(false);
});

window.addEventListener('yt-navigate-finish', () => {
  lastUrl = window.location.href;
  setTimeout(refreshRoute, 180);
});

window.addEventListener('popstate', () => {
  lastUrl = window.location.href;
  setTimeout(refreshRoute, 180);
});

window.addEventListener('beforeunload', () => {
  tracker.flush(false);
  if (currentVideoId) {
    tracker.clearActiveSession(currentVideoId);
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
  const next = changes[STORAGE_KEY].newValue as StorageSchema | undefined;
  if (next) {
    currentSettingsEnableRyd = next.settings.enableDislikeApi;
    overlay.syncSettings(next);
  }
});

// Fallback URL observer for Shorts scroll transitions, YT Music playback & dynamic SPA replacements
setInterval(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href;
    refreshRoute();
  } else if (isYouTubeMusicHost() && !currentVideoId) {
    window.postMessage({ source: 'TUBEPULSE_REQUEST_BRIDGE_DATA' }, window.location.origin);
  } else if (currentVideoId) {
    overlay.ensureMounted();
  }
}, 1000);

void syncStorage().then(() => {
  tracker.start();
  refreshRoute();
});
