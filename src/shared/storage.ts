import { applyHeartbeat } from './analytics';
import { detectDefaultLanguage, isSupportedLanguage } from './i18n';
import type { StorageSchema, UserSettings } from './types';

export const STORAGE_KEY = 'tubepulse_data_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  dailyGoalMin: 90,
  showOverlay: true,
  overlayDefaultCollapsed: false,
  enableDislikeApi: true,
  trackShorts: true,
  language: detectDefaultLanguage(),
  accentTheme: 'crimson',
  reviewPromptDismissed: false,
  hasExportedWrapped: false
};

export function createEmptyStorage(): StorageSchema {
  return {
    version: 1,
    settings: {
      ...DEFAULT_SETTINGS,
      language: detectDefaultLanguage()
    },
    daily: {},
    channels: {},
    videos: {},
    activeSession: null
  };
}

function normalizeStorage(raw: unknown): StorageSchema {
  const base = createEmptyStorage();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<StorageSchema>;
  const rawLang = obj.settings?.language;
  return {
    version: 1,
    settings: {
      ...base.settings,
      ...(obj.settings ?? {}),
      language: isSupportedLanguage(rawLang) ? rawLang : base.settings.language
    },
    daily: obj.daily && typeof obj.daily === 'object' ? obj.daily : {},
    channels: obj.channels && typeof obj.channels === 'object' ? obj.channels : {},
    videos: obj.videos && typeof obj.videos === 'object' ? obj.videos : {},
    activeSession: obj.activeSession ?? null
  };
}

export async function loadStorage(): Promise<StorageSchema> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return normalizeStorage(result[STORAGE_KEY]);
}

export async function saveStorage(data: StorageSchema): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: data });
}

export async function saveSettings(partial: Partial<UserSettings>): Promise<StorageSchema> {
  const current = await loadStorage();
  const next: StorageSchema = {
    ...current,
    settings: { ...current.settings, ...partial }
  };
  await saveStorage(next);
  return next;
}

export async function exportBackupJson(): Promise<string> {
  const data = await loadStorage();
  return JSON.stringify({ ...data, activeSession: null }, null, 2);
}

export async function importBackupJson(jsonText: string): Promise<StorageSchema> {
  const parsed: unknown = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure');
  }
  const candidate = parsed as Record<string, unknown>;
  if (
    typeof candidate.daily !== 'object' ||
    typeof candidate.channels !== 'object' ||
    typeof candidate.videos !== 'object'
  ) {
    throw new Error('Missing TubePulse tables');
  }
  const normalized = normalizeStorage(candidate);
  await saveStorage(normalized);
  return normalized;
}

export async function resetAllStats(): Promise<StorageSchema> {
  const current = await loadStorage();
  const next: StorageSchema = {
    ...createEmptyStorage(),
    settings: current.settings
  };
  await saveStorage(next);
  return next;
}

export function generateDemoData(nowMs: number = Date.now()): StorageSchema {
  let state = createEmptyStorage();
  const sampleCatalog = [
    {
      id: 'demo_fw_01',
      title: 'How Modern GPUs Actually Compute Shaders',
      channelName: 'Branch Education',
      channelUrl: 'https://www.youtube.com/@BranchEducation',
      category: 'Tech & Code',
      durationSec: 1740,
      isShort: false,
      tags: ['gpu', 'shaders', 'architecture', '3d']
    },
    {
      id: 'demo_mk_02',
      title: 'M4 Max vs Custom Linux Workstation — Real Dev Benchmarks',
      channelName: 'Theo - t3.gg',
      channelUrl: 'https://www.youtube.com/@t3dotgg',
      category: 'Tech & Code',
      durationSec: 1320,
      isShort: false,
      tags: ['typescript', 'benchmarks', 'hardware']
    },
    {
      id: 'demo_sc_03',
      title: 'Why Neutron Stars Spin 700 Times Per Second',
      channelName: 'Veritasium',
      channelUrl: 'https://www.youtube.com/@veritasium',
      category: 'Science & Edu',
      durationSec: 1580,
      isShort: false,
      tags: ['physics', 'space', 'astrophysics']
    },
    {
      id: 'demo_pl_04',
      title: 'Kanał Zero: Debata o AI i przyszłości pracy w Polsce',
      channelName: 'Kanał Zero',
      channelUrl: 'https://www.youtube.com/@KanalZero',
      category: 'Podcast & Talk',
      durationSec: 3420,
      isShort: false,
      tags: ['ai', 'debata', 'polska', 'podcast']
    },
    {
      id: 'demo_kr_05',
      title: 'Building a Zero-Latency Synth in WebAudio',
      channelName: 'Fireship',
      channelUrl: 'https://www.youtube.com/@Fireship',
      category: 'Tech & Code',
      durationSec: 640,
      isShort: false,
      tags: ['webaudio', 'javascript', 'synth']
    },
    {
      id: 'demo_gm_06',
      title: 'Elden Ring No-Hit Speedrun Breakdown',
      channelName: 'Summoning Salt',
      channelUrl: 'https://www.youtube.com/@SummoningSalt',
      category: 'Gaming',
      durationSec: 2650,
      isShort: false,
      tags: ['speedrun', 'gaming', 'eldenring']
    },
    {
      id: 'demo_sh_07',
      title: '1 CSS Trick That Saves Hours #shorts',
      channelName: 'Kevin Powell',
      channelUrl: 'https://www.youtube.com/@KevinPowell',
      category: 'Tech & Code',
      durationSec: 48,
      isShort: true,
      tags: ['css', 'shorts', 'frontend']
    },
    {
      id: 'demo_sh_08',
      title: 'Mind-blowing optical illusion in 30 seconds',
      channelName: 'Kurzgesagt',
      channelUrl: 'https://www.youtube.com/@kurzgesagt',
      category: 'Science & Edu',
      durationSec: 42,
      isShort: true,
      tags: ['science', 'illusion', 'shorts']
    }
  ];

  // Deterministic pseudo-random helper so tests & demo remain stable
  let seed = 421337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let dayOffset = 89; dayOffset >= 0; dayOffset -= 1) {
    // Keep last 12 days continuous for a nice active streak, skip occasional older days
    if (dayOffset > 12 && rand() < 0.22) continue;

    const sessionsToday = 2 + Math.floor(rand() * 4);
    for (let s = 0; s < sessionsToday; s += 1) {
      const item = sampleCatalog[Math.floor(rand() * sampleCatalog.length)];
      const hourChoices = [9, 13, 18, 20, 21, 22, 23];
      const hour = hourChoices[Math.floor(rand() * hourChoices.length)];
      const dayDt = new Date(nowMs - dayOffset * 86_400_000);
      dayDt.setHours(hour, Math.floor(rand() * 55), 0, 0);

      const rate = item.isShort ? 1 : [1, 1.25, 1.5, 1.75][Math.floor(rand() * 4)];
      const totalWatchReal = item.isShort
        ? 35 + Math.floor(rand() * 25)
        : 240 + Math.floor(rand() * 720);

      const sessionId = `demo_${dayOffset}_${s}`;
      // Split into chunks <= 55s as applyHeartbeat caps single deltas at 60s
      let remaining = totalWatchReal;
      let pos = 30;
      while (remaining > 0) {
        const chunk = Math.min(50, remaining);
        remaining -= chunk;
        pos = Math.min(item.durationSec, pos + chunk * rate);
        const isLast = remaining <= 0;
        const leaveUnfinished = dayOffset <= 2 && item.id === 'demo_pl_04';
        state = applyHeartbeat(state, {
          sessionId,
          videoId: item.id,
          title: item.title,
          channelName: item.channelName,
          channelUrl: item.channelUrl,
          isShort: item.isShort,
          category: item.category,
          durationSec: item.durationSec,
          deltaRealSec: chunk,
          playbackRate: rate,
          currentTimeSec: leaveUnfinished ? 1140 : pos,
          ended: !leaveUnfinished && isLast && pos >= item.durationSec * 0.9,
          tags: item.tags,
          views: 420_000 + Math.floor(rand() * 900_000),
          likes: 24_000 + Math.floor(rand() * 45_000),
          dislikes: 320 + Math.floor(rand() * 600),
          comments: 1400 + Math.floor(rand() * 2500),
          publishDate: '2026-09-14',
          timestampMs: dayDt.getTime()
        });
      }
    }
  }

  return state;
}

export async function loadDemoData(): Promise<StorageSchema> {
  const current = await loadStorage();
  const demo = generateDemoData();
  const merged: StorageSchema = {
    ...demo,
    settings: current.settings
  };
  await saveStorage(merged);
  return merged;
}
