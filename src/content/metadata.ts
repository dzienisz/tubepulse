export interface BridgeVideoPayload {
  videoId: string;
  title: string;
  channelName: string;
  channelId: string;
  durationSec: number;
  views: number;
  commentsText?: string;
  category: string;
  publishDate: string;
  tags: string[];
  qualityLabel: string;
  isShort: boolean;
  isMusic?: boolean;
}

export interface VideoMetadata {
  videoId: string;
  isShort: boolean;
  isMusic: boolean;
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

export function isYouTubeMusicHost(hostname: string = window.location.hostname): boolean {
  return hostname.toLowerCase() === 'music.youtube.com';
}

export function getRouteVideoInfo(
  href: string = window.location.href,
  bridgeVideoId?: string | null
): { videoId: string; isShort: boolean; isMusic: boolean } | null {
  try {
    const url = new URL(href);
    const isMusic = isYouTubeMusicHost(url.hostname);
    if (url.pathname === '/watch') {
      const id = url.searchParams.get('v');
      return id ? { videoId: id, isShort: false, isMusic } : null;
    }
    if (!isMusic) {
      const shortsMatch = url.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
      if (shortsMatch) {
        return { videoId: shortsMatch[1], isShort: true, isMusic: false };
      }
    }
    if (isMusic && bridgeVideoId) {
      return { videoId: bridgeVideoId, isShort: false, isMusic: true };
    }
    return null;
  } catch {
    return null;
  }
}

export function parseCompactCount(raw: string | null | undefined): number {
  if (!raw) return 0;
  const cleaned = raw
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Handle localized YouTube shorthands (EN, PL, ES/PT, DE/FR/IT, CJK, HI, ID)
  const suffixMatch = cleaned.match(
    /(\d+(?:[.,]\d+)?)\s*(tys\.?|mln|mld|mio\.?|mrd\.?|tsd\.?|mil|rb|jt|万|만|亿|억|लाख|करोड़|हज़ार|k|m|b)(?=$|[\s.,;:!?)]|[^\p{L}])/iu
  );
  if (!suffixMatch) {
    const digitsOnly = cleaned.replace(/[^\d]/g, '');
    return digitsOnly ? Number(digitsOnly) : 0;
  }

  const numStr = suffixMatch[1].replace(',', '.');
  const suffix = suffixMatch[2].toLowerCase().replace(/\.$/, '');
  const val = parseFloat(numStr);
  if (!Number.isFinite(val)) return 0;

  if (suffix === 'tys' || suffix === 'k' || suffix === 'tsd' || suffix === 'mil' || suffix === 'rb' || suffix === 'हज़ार') {
    return Math.round(val * 1_000);
  }
  if (suffix === '万' || suffix === '만') {
    return Math.round(val * 10_000);
  }
  if (suffix === 'लाख') {
    return Math.round(val * 100_000);
  }
  if (suffix === 'mln' || suffix === 'mio' || suffix === 'm' || suffix === 'jt') {
    return Math.round(val * 1_000_000);
  }
  if (suffix === 'करोड़') {
    return Math.round(val * 10_000_000);
  }
  if (suffix === '억' || suffix === '亿') {
    return Math.round(val * 100_000_000);
  }
  if (suffix === 'mld' || suffix === 'mrd' || suffix === 'b') {
    return Math.round(val * 1_000_000_000);
  }
  return Math.round(val);
}

function readDomLikes(isShort: boolean, isMusic: boolean): number {
  if (isMusic) {
    const musicSelectors = [
      'ytmusic-player-bar ytmusic-like-button-renderer #button-shape-like button[aria-label]',
      'ytmusic-player-bar like-button-view-model button[aria-label]',
      'ytmusic-like-button-renderer #button-shape-like button[aria-label]'
    ];
    for (const sel of musicSelectors) {
      const el = document.querySelector(sel);
      if (el) {
        const count = parseCompactCount(el.getAttribute('aria-label') || el.textContent);
        if (count > 0) return count;
      }
    }
    return 0;
  }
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

function readDomTitle(isShort: boolean, isMusic: boolean): string {
  if (isMusic) {
    const barTitle = document
      .querySelector('ytmusic-player-bar .title.ytmusic-player-bar, ytmusic-player-bar yt-formatted-string.title')
      ?.textContent?.trim();
    if (barTitle) return barTitle;
    return document.title.replace(/\s*-\s*YouTube Music$/, '').trim();
  }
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

function readDomChannel(isShort: boolean, isMusic: boolean): { name: string; url: string } {
  if (isMusic) {
    const artistLink = document.querySelector(
      'ytmusic-player-bar .byline.ytmusic-player-bar a, ytmusic-player-bar .subtitle.ytmusic-player-bar a'
    ) as HTMLAnchorElement | null;
    if (artistLink?.textContent?.trim()) {
      return { name: artistLink.textContent.trim(), url: artistLink.href || '' };
    }
    const byline = document
      .querySelector('ytmusic-player-bar .byline.ytmusic-player-bar, ytmusic-player-bar .subtitle.ytmusic-player-bar')
      ?.textContent?.trim();
    if (byline) {
      return { name: byline.split('•')[0].trim(), url: '' };
    }
    return { name: '', url: '' };
  }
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
  videoEl: HTMLVideoElement | null,
  isMusic: boolean = isYouTubeMusicHost()
): VideoMetadata {
  const matchingBridge = bridge && bridge.videoId === videoId ? bridge : null;
  const domChan = readDomChannel(isShort, isMusic);
  const resolvedIsMusic = Boolean(isMusic || matchingBridge?.isMusic);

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
    isMusic: resolvedIsMusic,
    title: matchingBridge?.title || readDomTitle(isShort, resolvedIsMusic) || 'YouTube Video',
    channelName,
    channelUrl,
    durationSec,
    views: matchingBridge?.views || readDomViews(isShort),
    likes: readDomLikes(isShort, resolvedIsMusic),
    comments: readDomComments() || parseCompactCount(matchingBridge?.commentsText),
    category: matchingBridge?.category || (resolvedIsMusic ? 'Music' : ''),
    publishDate: matchingBridge?.publishDate || '',
    tags: matchingBridge?.tags || [],
    qualityLabel: matchingBridge?.qualityLabel || ''
  };
}
