import { getIntlLocale, t } from './i18n';
import type {
  ChannelStats,
  DailyStats,
  HealthGrade,
  HeatmapCell,
  HeartbeatPayload,
  Language,
  StorageSchema,
  VideoHealth,
  VideoRecord,
  ViewerPersona
} from './types';

export function getLocalDateKey(ts: number = Date.now()): string {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatCompactDuration(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  if (safe < 60) return `${safe}s`;
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatDetailedDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatCompactNumber(num: number, lang: Language = 'en'): string {
  if (!Number.isFinite(num) || num < 0) return '0';
  const locale = getIntlLocale(lang);
  if (num < 1000) return Math.round(num).toLocaleString(locale);
  if (num < 1_000_000) {
    const val = num / 1000;
    return `${val >= 100 ? Math.round(val) : Number(val.toFixed(1))}K`;
  }
  if (num < 1_000_000_000) {
    const val = num / 1_000_000;
    return `${val >= 100 ? Math.round(val) : Number(val.toFixed(1))}M`;
  }
  const val = num / 1_000_000_000;
  return `${Number(val.toFixed(2))}B`;
}

export function formatFinishTime(
  remainingSec: number,
  playbackRate: number,
  nowMs: number = Date.now()
): string {
  if (!Number.isFinite(remainingSec) || remainingSec <= 0) return '--:--';
  const rate = playbackRate > 0 ? playbackRate : 1;
  const realRemainingMs = (remainingSec / rate) * 1000;
  const finishDate = new Date(nowMs + realRemainingMs);
  const hh = String(finishDate.getHours()).padStart(2, '0');
  const mm = String(finishDate.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

const CATEGORY_KEYWORDS: Array<{ category: string; keywords: RegExp }> = [
  { category: 'Tech & Code', keywords: /\b(code|coding|programming|typescript|react|ai|llm|linux|gpu|cpu|tech|software|dev|tutorial|programowanie|komputer)\b/i },
  { category: 'Gaming', keywords: /\b(gameplay|gaming|game|speedrun|minecraft|elden|valorant|cs2|steam|ps5|xbox|gra|zagrajmy)\b/i },
  { category: 'Music', keywords: /\b(official video|music|album|live session|lofi|beats|remix|concert|muzyka|piosenka)\b/i },
  { category: 'Science & Edu', keywords: /\b(science|physics|math|space|documentary|history|biology|nauka|kosmos|fizyka|historia)\b/i },
  { category: 'Finance & Biz', keywords: /\b(finance|crypto|stocks|startup|business|economy|biznes|finanse|gielda|inwestowanie)\b/i },
  { category: 'Podcast & Talk', keywords: /\b(podcast|interview|wywiad|rozmowa|debate|q&a)\b/i }
];

export function inferCategory(rawCategory: string, title: string, tags: string[]): string {
  const cleanRaw = rawCategory?.trim();
  if (cleanRaw && cleanRaw.toLowerCase() !== 'unknown') {
    return cleanRaw;
  }
  const haystack = `${title} ${tags.join(' ')}`;
  for (const rule of CATEGORY_KEYWORDS) {
    if (rule.keywords.test(haystack)) {
      return rule.category;
    }
  }
  return 'General';
}

export function computeVideoHealth(
  views: number,
  likes: number,
  dislikes: number | null,
  comments: number,
  publishDateIso?: string,
  nowMs: number = Date.now()
): VideoHealth {
  const safeViews = Math.max(0, views);
  const safeLikes = Math.max(0, likes);
  const safeComments = Math.max(0, comments);

  const engagementRate =
    safeViews > 0 ? ((safeLikes + safeComments) / safeViews) * 100 : 0;
  const likeViewRatio = safeViews > 0 ? (safeLikes / safeViews) * 100 : 0;

  let approvalRatio: number | null = null;
  if (dislikes !== null && dislikes >= 0 && safeLikes + dislikes > 0) {
    approvalRatio = (safeLikes / (safeLikes + dislikes)) * 100;
  }

  let viewsPerDay: number | null = null;
  if (publishDateIso) {
    const parsed = Date.parse(publishDateIso);
    if (Number.isFinite(parsed)) {
      const ageDays = Math.max(1, (nowMs - parsed) / 86_400_000);
      viewsPerDay = safeViews / ageDays;
    }
  }

  // Score out of 100: logarithmically scale engagement expectations for viral reach, plus approval & velocity
  const logExcess = safeViews > 100_000 ? Math.log10(safeViews / 100_000) : 0;
  const targetLikeRatio = Math.max(1.2, 5.0 - logExcess * 0.9);
  const targetEngRatio = Math.max(1.5, 6.0 - logExcess * 1.05);

  const likePoints = Math.min(35, (likeViewRatio / targetLikeRatio) * 35);
  const engPoints = Math.min(20, (engagementRate / targetEngRatio) * 20);
  const approvalPoints =
    approvalRatio !== null
      ? Math.min(35, Math.max(0, ((approvalRatio - 65) / 35) * 35))
      : 24;
  const velocityEligible = approvalRatio === null || approvalRatio >= 75;
  const velocityPoints =
    velocityEligible && viewsPerDay !== null && viewsPerDay > 0
      ? Math.min(10, Math.max(0, (Math.log10(viewsPerDay) - 1) * 2.5))
      : 0;

  const score = Math.round(
    Math.max(0, Math.min(100, likePoints + engPoints + approvalPoints + velocityPoints))
  );

  let grade: HealthGrade = 'C';
  if (score >= 90) grade = 'S+';
  else if (score >= 78) grade = 'S';
  else if (score >= 64) grade = 'A';
  else if (score >= 48) grade = 'B';

  return {
    engagementRate,
    likeViewRatio,
    approvalRatio,
    viewsPerDay,
    grade,
    score
  };
}

function emptyDaily(date: string): DailyStats {
  return {
    date,
    realWatchSec: 0,
    contentWatchSec: 0,
    timeSavedSec: 0,
    videosWatched: 0,
    shortsWatched: 0,
    shortsWatchSec: 0,
    hourlySec: Array.from({ length: 24 }, () => 0),
    topChannelSec: {}
  };
}

export function applyHeartbeat(data: StorageSchema, payload: HeartbeatPayload): StorageSchema {
  if (data.settings.trackingPaused) {
    return data;
  }
  if (payload.isShort && !data.settings.trackShorts) {
    return data;
  }

  const deltaReal = Math.max(0, Math.min(60, payload.deltaRealSec));
  if (deltaReal <= 0) return data;

  const rate = payload.playbackRate > 0 ? Math.min(8, payload.playbackRate) : 1;
  const deltaContent = deltaReal * rate;
  const deltaSaved = Math.max(0, deltaContent - deltaReal);
  const ts = payload.timestampMs ?? Date.now();
  const dateKey = getLocalDateKey(ts);
  const hour = new Date(ts).getHours();

  const saveHistory = data.settings.saveVideoHistory !== false;
  const existingVideo = saveHistory ? data.videos[payload.videoId] : undefined;
  const isNewSession = saveHistory
    ? !existingVideo || existingVideo.lastSessionId !== payload.sessionId
    : data.lastTrackedSessionId !== payload.sessionId;
  const completedNow =
    payload.ended ||
    (payload.durationSec > 0 && payload.currentTimeSec / payload.durationSec >= 0.9);

  const rawCategory = payload.isMusic && !payload.category ? 'Music' : payload.category;
  const nextCategory = inferCategory(rawCategory, payload.title, payload.tags);

  const nextVideo: VideoRecord | null = saveHistory
    ? existingVideo
      ? {
          ...existingVideo,
          title: payload.title || existingVideo.title,
          channelName: payload.channelName || existingVideo.channelName,
          channelUrl: payload.channelUrl || existingVideo.channelUrl,
          isShort: payload.isShort,
          isMusic: Boolean(payload.isMusic || existingVideo.isMusic),
          category: nextCategory || existingVideo.category,
          durationSec: payload.durationSec || existingVideo.durationSec,
          realWatchSec: existingVideo.realWatchSec + deltaReal,
          contentWatchSec: existingVideo.contentWatchSec + deltaContent,
          timeSavedSec: existingVideo.timeSavedSec + deltaSaved,
          lastPositionSec: payload.currentTimeSec,
          maxPositionSec: Math.max(existingVideo.maxPositionSec, payload.currentTimeSec),
          completed: existingVideo.completed || completedNow,
          watchCount: existingVideo.watchCount + (isNewSession ? 1 : 0),
          lastSessionId: payload.sessionId,
          lastWatchedAt: ts,
          tags: payload.tags.length > 0 ? payload.tags : existingVideo.tags,
          views: payload.views ?? existingVideo.views,
          likes: payload.likes ?? existingVideo.likes,
          dislikes: payload.dislikes ?? existingVideo.dislikes,
          comments: payload.comments ?? existingVideo.comments,
          publishDate: payload.publishDate || existingVideo.publishDate
        }
      : {
          id: payload.videoId,
          title: payload.title || 'YouTube Video',
          channelName: payload.channelName || 'Unknown Channel',
          channelUrl: payload.channelUrl || '',
          isShort: payload.isShort,
          isMusic: Boolean(payload.isMusic),
          category: nextCategory,
          durationSec: payload.durationSec,
          realWatchSec: deltaReal,
          contentWatchSec: deltaContent,
          timeSavedSec: deltaSaved,
          lastPositionSec: payload.currentTimeSec,
          maxPositionSec: payload.currentTimeSec,
          completed: completedNow,
          watchCount: 1,
          lastSessionId: payload.sessionId,
          firstWatchedAt: ts,
          lastWatchedAt: ts,
          tags: payload.tags,
          views: payload.views,
          likes: payload.likes,
          dislikes: payload.dislikes,
          comments: payload.comments,
          publishDate: payload.publishDate
        }
    : null;

  const prevDaily = data.daily[dateKey] ?? emptyDaily(dateKey);
  const nextHourly = [...prevDaily.hourlySec];
  while (nextHourly.length < 24) nextHourly.push(0);
  nextHourly[hour] = (nextHourly[hour] ?? 0) + deltaReal;

  const channelKey = payload.channelName?.trim() || 'Unknown Channel';
  const nextDaily: DailyStats = {
    ...prevDaily,
    realWatchSec: prevDaily.realWatchSec + deltaReal,
    contentWatchSec: prevDaily.contentWatchSec + deltaContent,
    timeSavedSec: prevDaily.timeSavedSec + deltaSaved,
    videosWatched: prevDaily.videosWatched + (isNewSession && !payload.isShort ? 1 : 0),
    shortsWatched: prevDaily.shortsWatched + (isNewSession && payload.isShort ? 1 : 0),
    shortsWatchSec: prevDaily.shortsWatchSec + (payload.isShort ? deltaReal : 0),
    hourlySec: nextHourly,
    topChannelSec: {
      ...prevDaily.topChannelSec,
      [channelKey]: (prevDaily.topChannelSec[channelKey] ?? 0) + deltaReal
    }
  };

  const prevChannel = data.channels[channelKey];
  const nextChannel: ChannelStats = prevChannel
    ? {
        ...prevChannel,
        url: payload.channelUrl || prevChannel.url,
        realWatchSec: prevChannel.realWatchSec + deltaReal,
        contentWatchSec: prevChannel.contentWatchSec + deltaContent,
        videosCount: prevChannel.videosCount + (isNewSession && !payload.isShort ? 1 : 0),
        shortsCount: prevChannel.shortsCount + (isNewSession && payload.isShort ? 1 : 0),
        lastWatchedAt: ts
      }
    : {
        name: channelKey,
        url: payload.channelUrl || '',
        realWatchSec: deltaReal,
        contentWatchSec: deltaContent,
        videosCount: payload.isShort ? 0 : 1,
        shortsCount: payload.isShort ? 1 : 0,
        lastWatchedAt: ts
      };

  return {
    ...data,
    daily: {
      ...data.daily,
      [dateKey]: nextDaily
    },
    channels: {
      ...data.channels,
      [channelKey]: nextChannel
    },
    videos: nextVideo
      ? {
          ...data.videos,
          [payload.videoId]: nextVideo
        }
      : data.videos,
    lastTrackedSessionId: payload.sessionId
  };
}

export function computeStreak(
  daily: Record<string, DailyStats>,
  todayKey: string = getLocalDateKey()
): { current: number; best: number; activeDays: number } {
  const activeDates = Object.values(daily)
    .filter((d) => d.realWatchSec >= 10)
    .map((d) => d.date)
    .sort();

  const activeSet = new Set(activeDates);
  const activeDays = activeDates.length;
  if (activeDays === 0) return { current: 0, best: 0, activeDays: 0 };

  const shiftDate = (iso: string, deltaDays: number): string => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    return getLocalDateKey(dt.getTime());
  };

  // Current streak: count backwards from today (or yesterday if nothing watched yet today)
  let current = 0;
  let cursor = activeSet.has(todayKey) ? todayKey : shiftDate(todayKey, -1);
  while (activeSet.has(cursor)) {
    current += 1;
    cursor = shiftDate(cursor, -1);
  }

  // Best streak over all activeDates
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const dt of activeDates) {
    if (prev && shiftDate(prev, 1) === dt) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = dt;
  }

  return { current, best, activeDays };
}

export function computeHourlyProfile(daily: Record<string, DailyStats>): {
  hourlySec: number[];
  peakHour: number;
} {
  const hourlySec = Array.from({ length: 24 }, () => 0);
  for (const day of Object.values(daily)) {
    for (let h = 0; h < 24; h += 1) {
      hourlySec[h] += day.hourlySec?.[h] ?? 0;
    }
  }
  let peakHour = 0;
  let maxVal = -1;
  for (let h = 0; h < 24; h += 1) {
    if (hourlySec[h] > maxVal) {
      maxVal = hourlySec[h];
      peakHour = h;
    }
  }
  return { hourlySec, peakHour };
}

export function computeHeatmap(
  daily: Record<string, DailyStats>,
  weeks: number = 16,
  todayDate: Date = new Date()
): HeatmapCell[][] {
  const totalDays = weeks * 7;
  const end = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  // Align end to Saturday so columns represent clean Sun-Sat weeks, or just end at today
  const cells: HeatmapCell[] = [];
  let maxSec = 0;

  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const dt = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
    const key = getLocalDateKey(dt.getTime());
    const sec = daily[key]?.realWatchSec ?? 0;
    if (sec > maxSec) maxSec = sec;
    cells.push({ date: key, sec, level: 0 });
  }

  const thresholdBase = Math.max(1800, maxSec);
  for (const c of cells) {
    if (c.sec <= 0) {
      c.level = 0;
    } else {
      const ratio = c.sec / thresholdBase;
      if (ratio < 0.25) c.level = 1;
      else if (ratio < 0.5) c.level = 2;
      else if (ratio < 0.8) c.level = 3;
      else c.level = 4;
    }
  }

  const grid: HeatmapCell[][] = [];
  for (let w = 0; w < weeks; w += 1) {
    grid.push(cells.slice(w * 7, w * 7 + 7));
  }
  return grid;
}

export function computeViewerPersona(data: StorageSchema, lang: Language): ViewerPersona {
  const days = Object.values(data.daily);
  const totalReal = days.reduce((sum, d) => sum + d.realWatchSec, 0);
  const totalContent = days.reduce((sum, d) => sum + d.contentWatchSec, 0);
  const totalShortsSec = days.reduce((sum, d) => sum + d.shortsWatchSec, 0);
  const avgSpeed = totalReal > 0 ? totalContent / totalReal : 1;
  const shortsShare = totalReal > 0 ? totalShortsSec / totalReal : 0;

  const { hourlySec } = computeHourlyProfile(data.daily);
  const nightSec = (hourlySec[22] + hourlySec[23] + hourlySec[0] + hourlySec[1] + hourlySec[2] + hourlySec[3]);
  const nightShare = totalReal > 0 ? nightSec / totalReal : 0;

  const channels = Object.values(data.channels).sort((a, b) => b.realWatchSec - a.realWatchSec);
  const topChannelShare =
    totalReal > 0 && channels[0] ? channels[0].realWatchSec / totalReal : 0;

  if (avgSpeed >= 1.45) {
    return {
      key: 'speedrunner',
      badge: t(lang, 'personaSpeedrunnerBadge'),
      title: t(lang, 'personaSpeedrunnerTitle'),
      subtitle: t(lang, 'personaSpeedrunnerSub', { speed: avgSpeed.toFixed(2) })
    };
  }
  if (nightShare >= 0.35) {
    return {
      key: 'nightOwl',
      badge: t(lang, 'personaNightOwlBadge'),
      title: t(lang, 'personaNightOwlTitle'),
      subtitle: t(lang, 'personaNightOwlSub')
    };
  }
  if (shortsShare >= 0.45) {
    return {
      key: 'shortsSurfer',
      badge: t(lang, 'personaShortsBadge'),
      title: t(lang, 'personaShortsTitle'),
      subtitle: t(lang, 'personaShortsSub')
    };
  }
  if (topChannelShare >= 0.35 && channels[0]) {
    return {
      key: 'loyalist',
      badge: t(lang, 'personaLoyalistBadge'),
      title: t(lang, 'personaLoyalistTitle'),
      subtitle: t(lang, 'personaLoyalistSub', {
        channel: channels[0].name,
        pct: Math.round(topChannelShare * 100)
      })
    };
  }
  if (channels.length >= 12) {
    return {
      key: 'explorer',
      badge: t(lang, 'personaExplorerBadge'),
      title: t(lang, 'personaExplorerTitle'),
      subtitle: t(lang, 'personaExplorerSub', { count: channels.length })
    };
  }
  return {
    key: 'deepDiver',
    badge: t(lang, 'personaDeepDiverBadge'),
    title: t(lang, 'personaDeepDiverTitle'),
    subtitle: t(lang, 'personaDeepDiverSub')
  };
}

export function computeCategoryBreakdown(videos: Record<string, VideoRecord>): Array<{
  category: string;
  realWatchSec: number;
  count: number;
  share: number;
}> {
  const map = new Map<string, { realWatchSec: number; count: number }>();
  let total = 0;

  for (const v of Object.values(videos)) {
    const cat = v.category || 'General';
    const prev = map.get(cat) ?? { realWatchSec: 0, count: 0 };
    prev.realWatchSec += v.realWatchSec;
    prev.count += 1;
    map.set(cat, prev);
    total += v.realWatchSec;
  }

  return Array.from(map.entries())
    .map(([category, stats]) => ({
      category,
      realWatchSec: stats.realWatchSec,
      count: stats.count,
      share: total > 0 ? stats.realWatchSec / total : 0
    }))
    .sort((a, b) => b.realWatchSec - a.realWatchSec);
}

export function computeContinueWatching(
  videos: Record<string, VideoRecord>,
  limit: number = 12
): VideoRecord[] {
  return Object.values(videos)
    .filter((v) => !v.isShort && !v.completed && v.durationSec >= 60 && v.lastPositionSec >= 20)
    .sort((a, b) => b.lastWatchedAt - a.lastWatchedAt)
    .slice(0, limit);
}

export function summarizePeriod(
  data: StorageSchema,
  daysBack: number | null,
  nowMs: number = Date.now()
): {
  realWatchSec: number;
  contentWatchSec: number;
  timeSavedSec: number;
  videosWatched: number;
  shortsWatched: number;
  shortsWatchSec: number;
  avgSpeed: number;
  topChannels: Array<{ name: string; sec: number }>;
  peakHour: number;
  activeDays: number;
} {
  const cutoffKey =
    daysBack !== null ? getLocalDateKey(nowMs - (daysBack - 1) * 86_400_000) : null;

  let realWatchSec = 0;
  let contentWatchSec = 0;
  let timeSavedSec = 0;
  let videosWatched = 0;
  let shortsWatched = 0;
  let shortsWatchSec = 0;
  let activeDays = 0;
  const hourly = Array.from({ length: 24 }, () => 0);
  const chanMap = new Map<string, number>();

  for (const day of Object.values(data.daily)) {
    if (cutoffKey && day.date < cutoffKey) continue;
    if (day.realWatchSec > 0) activeDays += 1;
    realWatchSec += day.realWatchSec;
    contentWatchSec += day.contentWatchSec;
    timeSavedSec += day.timeSavedSec;
    videosWatched += day.videosWatched;
    shortsWatched += day.shortsWatched;
    shortsWatchSec += day.shortsWatchSec;
    for (let h = 0; h < 24; h += 1) {
      hourly[h] += day.hourlySec?.[h] ?? 0;
    }
    for (const [ch, sec] of Object.entries(day.topChannelSec ?? {})) {
      chanMap.set(ch, (chanMap.get(ch) ?? 0) + sec);
    }
  }

  let peakHour = 20;
  let peakVal = -1;
  for (let h = 0; h < 24; h += 1) {
    if (hourly[h] > peakVal) {
      peakVal = hourly[h];
      peakHour = h;
    }
  }

  const topChannels = Array.from(chanMap.entries())
    .map(([name, sec]) => ({ name, sec }))
    .sort((a, b) => b.sec - a.sec)
    .slice(0, 5);

  return {
    realWatchSec,
    contentWatchSec,
    timeSavedSec,
    videosWatched,
    shortsWatched,
    shortsWatchSec,
    avgSpeed: realWatchSec > 0 ? contentWatchSec / realWatchSec : 1,
    topChannels,
    peakHour,
    activeDays
  };
}
