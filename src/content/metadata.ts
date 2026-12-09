export interface BridgeVideoPayload {
  videoId: string;
  title: string;
  channelName: string;
  channelId: string;
  durationSec: number;
  views: number;
  category: string;
  publishDate: string;
  tags: string[];
  qualityLabel: string;
  isShort: boolean;
}

export interface VideoMetadata {
  videoId: string;
  isShort: boolean;
  title: string;
  channelName: string;
  channelUrl: string;
  durationSec: number;
  views: number;
  likes: number;
  comments: number;
  category: string;
  publishDate: string;
  tags: string[];
  qualityLabel: string;
}

export function getRouteVideoInfo(href: string = window.location.href): { videoId: string; isShort: boolean } | null {
  try {
    const url = new URL(href);
    if (url.pathname === '/watch') {
      const id = url.searchParams.get('v');
      return id ? { videoId: id, isShort: false } : null;
    }
    const shortsMatch = url.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
    if (shortsMatch) {
      return { videoId: shortsMatch[1], isShort: true };
    }
    return null;
  } catch {
    return null;
  }
}

function parseCompactCount(raw: string | null | undefined): number {
  if (!raw) return 0;
  const cleaned = raw
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Handle Polish & English shorthand e.g. "124 tys.", "1,4 mln", "45.2K", "1.2M"
  const lower = cleaned.toLowerCase();
  const match = lower.match(/(\d+(?:[.,]\d+)?)\s*(tys\.?|mln|mld|k|m|b)?/i);
  if (!match) {
    const digitsOnly = cleaned.replace(/[^\d]/g, '');
    return digitsOnly ? Number(digitsOnly) : 0;
  }

  let numStr = match[1];
  const suffix = (match[2] || '').toLowerCase();

  // If no suffix and contains grouping commas/dots like "1,234,567" or "123 456"
  if (!suffix) {
    const digitsOnly = cleaned.replace(/[^\d]/g, '');
    return digitsOnly ? Number(digitsOnly) : 0;
  }

  numStr = numStr.replace(',', '.');
  const val = parseFloat(numStr);
  if (!Number.isFinite(val)) return 0;

  if (suffix.startsWith('tys') || suffix === 'k') return Math.round(val * 1000);
  if (suffix === 'mln' || suffix === 'm') return Math.round(val * 1_000_000);
  if (suffix === 'mld' || suffix === 'b') return Math.round(val * 1_000_000_000);
  return Math.round(val);
}

function readDomLikes(isShort: boolean): number {
  if (isShort) {
    const activeReel = document.querySelector('ytd-reel-video-renderer[is-active]');
    const likeEl = activeReel?.querySelector('#like-button button[aria-label], like-button-view-model button[aria-label]');
    const label = likeEl?.getAttribute('aria-label') || likeEl?.textContent || '';
    return parseCompactCount(label);
  }

  const selectors = [
    'ytd-watch-metadata like-button-view-model button[aria-label]',
    '#top-level-buttons-computed segmented-like-dislike-button-view-model like-button-view-model button[aria-label]',
    'ytd-menu-renderer like-button-view-model button[aria-label]',
    '#segmented-like-button button[aria-label]'
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) {
      const aria = el.getAttribute('aria-label') || '';
      const count = parseCompactCount(aria);
      if (count > 0) return count;
      const textCount = parseCompactCount(el.textContent);
      if (textCount > 0) return textCount;
    }
  }
  return 0;
}

function readDomViews(isShort: boolean): number {
  if (isShort) return 0;
  const infoText =
    document.querySelector('ytd-watch-info-text #info span')?.textContent ||
    document.querySelector('#info-container #info span')?.textContent ||
    document.querySelector('#count ytd-video-view-count-renderer span.view-count')?.textContent ||
    '';
  return parseCompactCount(infoText);
}

function readDomComments(): number {
  const countText =
    document.querySelector('ytd-comments-header-renderer #count .count-text')?.textContent ||
    document.querySelector('#comments #count span')?.textContent ||
    '';
  return parseCompactCount(countText);
}

function readDomTitle(isShort: boolean): string {
  if (isShort) {
    const activeReel = document.querySelector('ytd-reel-video-renderer[is-active]');
    const reelTitle = activeReel?.querySelector('h2.title yt-formatted-string, .ytShortsVideoTitleViewModelShortsVideoTitle')?.textContent?.trim();
    if (reelTitle) return reelTitle;
  }
  const watchTitle =
    document.querySelector('ytd-watch-metadata h1 yt-formatted-string')?.textContent?.trim() ||
    document.querySelector('#title h1 yt-formatted-string')?.textContent?.trim() ||
    document.title.replace(/\s*-\s*YouTube$/, '').trim();
  return watchTitle || '';
}

function readDomChannel(isShort: boolean): { name: string; url: string } {
  if (isShort) {
    const activeReel = document.querySelector('ytd-reel-video-renderer[is-active]');
    const a = activeReel?.querySelector('ytd-channel-name a, a[href*="/@"], a[href*="/channel/"]') as HTMLAnchorElement | null;
    if (a) {
      return { name: a.textContent?.trim() || '', url: a.href || '' };
    }
  }
  const link = document.querySelector(
    'ytd-watch-metadata #owner ytd-channel-name a, #upload-info ytd-channel-name a'
  ) as HTMLAnchorElement | null;
  if (link) {
    return {
      name: link.textContent?.trim() || '',
      url: link.href || ''
    };
  }
  return { name: '', url: '' };
}

export function extractVideoMetadata(
  videoId: string,
  isShort: boolean,
  bridge: BridgeVideoPayload | null,
  videoEl: HTMLVideoElement | null
): VideoMetadata {
  const matchingBridge = bridge && bridge.videoId === videoId ? bridge : null;
  const domChan = readDomChannel(isShort);

  const channelName = matchingBridge?.channelName || domChan.name || 'YouTube Creator';
  const channelUrl =
    domChan.url ||
    (matchingBridge?.channelId
      ? `https://www.youtube.com/channel/${matchingBridge.channelId}`
      : '');

  const durationSec =
    (videoEl && Number.isFinite(videoEl.duration) && videoEl.duration > 0
      ? Math.round(videoEl.duration)
      : 0) ||
    matchingBridge?.durationSec ||
    0;

  return {
    videoId,
    isShort,
    title: matchingBridge?.title || readDomTitle(isShort) || 'YouTube Video',
    channelName,
    channelUrl,
    durationSec,
    views: matchingBridge?.views || readDomViews(isShort),
    likes: readDomLikes(isShort),
    comments: readDomComments(),
    category: matchingBridge?.category || '',
    publishDate: matchingBridge?.publishDate || '',
    tags: matchingBridge?.tags || [],
    qualityLabel: matchingBridge?.qualityLabel || ''
  };
}
