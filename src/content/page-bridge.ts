// Runs in MAIN world on youtube.com to read live SPA playerResponse & movie_player state safely.

interface BridgeVideoData {
  videoId: string;
  title: string;
  channelName: string;
  channelId: string;
  durationSec: number;
  views: number;
  commentsText: string;
  category: string;
  publishDate: string;
  tags: string[];
  qualityLabel: string;
  isShort: boolean;
  isMusic: boolean;
}

interface YtPlayerResponse {
  videoDetails?: {
    videoId?: string;
    title?: string;
    author?: string;
    channelId?: string;
    lengthSeconds?: string;
    viewCount?: string;
    keywords?: string[];
  };
  microformat?: {
    playerMicroformatRenderer?: {
      category?: string;
      publishDate?: string;
      uploadDate?: string;
      ownerChannelName?: string;
    };
  };
}

function getCurrentVideoIdFromUrl(): string | null {
  try {
    const url = new URL(window.location.href);
    if (url.pathname === '/watch') {
      return url.searchParams.get('v');
    }
    const shortsMatch = url.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]+)/);
    if (shortsMatch) return shortsMatch[1];
  } catch {
    return null;
  }
  return null;
}

function extractFromPlayerResponse(pr: YtPlayerResponse | undefined | null): Partial<BridgeVideoData> | null {
  if (!pr || !pr.videoDetails?.videoId) return null;
  const vd = pr.videoDetails;
  const mf = pr.microformat?.playerMicroformatRenderer;
  return {
    videoId: vd.videoId,
    title: vd.title || '',
    channelName: vd.author || mf?.ownerChannelName || '',
    channelId: vd.channelId || '',
    durationSec: Number(vd.lengthSeconds || 0) || 0,
    views: Number(vd.viewCount || 0) || 0,
    category: mf?.category || '',
    publishDate: mf?.publishDate || mf?.uploadDate || '',
    tags: Array.isArray(vd.keywords) ? vd.keywords.slice(0, 18) : []
  };
}

let cachedResponse: Partial<BridgeVideoData> | null = null;
let cachedPageData: unknown = null;

function readYtTextField(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const obj = node as { simpleText?: unknown; runs?: Array<{ text?: unknown }> };
  if (typeof obj.simpleText === 'string' && obj.simpleText.trim()) {
    return obj.simpleText.trim();
  }
  if (Array.isArray(obj.runs)) {
    const joined = obj.runs
      .map((r) => (typeof r?.text === 'string' ? r.text : ''))
      .join('')
      .trim();
    if (joined) return joined;
  }
  return '';
}

function findNestedCommentCount(node: unknown, depth: number = 0): string {
  if (!node || typeof node !== 'object' || depth > 8) return '';
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = findNestedCommentCount(item, depth + 1);
      if (hit) return hit;
    }
    return '';
  }
  const obj = node as Record<string, unknown>;
  const headerRenderer = obj.commentsEntryPointHeaderRenderer as { commentCount?: unknown } | undefined;
  if (headerRenderer?.commentCount) {
    const text = readYtTextField(headerRenderer.commentCount);
    if (text) return text;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'engagementPanels') continue;
    if (v && typeof v === 'object') {
      const hit = findNestedCommentCount(v, depth + 1);
      if (hit) return hit;
    }
  }
  return '';
}

function extractCommentsText(ytData: unknown, expectedVideoId: string): string {
  if (!ytData || typeof ytData !== 'object') return '';
  const data = ytData as {
    currentVideoEndpoint?: { watchEndpoint?: { videoId?: string } };
    engagementPanels?: Array<{
      engagementPanelSectionListRenderer?: {
        panelIdentifier?: string;
        targetId?: string;
        header?: {
          engagementPanelTitleHeaderRenderer?: {
            contextualInfo?: unknown;
          };
        };
      };
    }>;
  };

  const dataVideoId = data.currentVideoEndpoint?.watchEndpoint?.videoId;
  if (dataVideoId && dataVideoId !== expectedVideoId) {
    return '';
  }

  if (Array.isArray(data.engagementPanels)) {
    for (const panel of data.engagementPanels) {
      const renderer = panel?.engagementPanelSectionListRenderer;
      if (!renderer) continue;
      const ident = `${renderer.panelIdentifier || ''} ${renderer.targetId || ''}`.toLowerCase();
      if (ident.includes('comment')) {
        const text = readYtTextField(renderer.header?.engagementPanelTitleHeaderRenderer?.contextualInfo);
        if (text) return text;
      }
    }
  }

  return findNestedCommentCount(ytData);
}

function isMusicHost(): boolean {
  return window.location.hostname === 'music.youtube.com';
}

function collectBridgeData(): BridgeVideoData | null {
  const isMusic = isMusicHost();
  const urlVideoId = getCurrentVideoIdFromUrl();

  const isShort = !isMusic && window.location.pathname.startsWith('/shorts/');
  const flexy = document.querySelector('ytd-watch-flexy') as (HTMLElement & {
    playerData?: YtPlayerResponse;
    data?: unknown;
  }) | null;
  const flexyData = extractFromPlayerResponse(flexy?.playerData);

  const initialPr = (window as unknown as { ytInitialPlayerResponse?: YtPlayerResponse }).ytInitialPlayerResponse;
  const initialData = extractFromPlayerResponse(initialPr);
  const initialYtData = (window as unknown as { ytInitialData?: unknown }).ytInitialData;

  const moviePlayer = document.getElementById('movie_player') as (HTMLElement & {
    getVideoData?: () => { video_id?: string; title?: string; author?: string };
    getPlayerResponse?: () => YtPlayerResponse;
    getPlaybackQualityLabel?: () => string;
    getDuration?: () => number;
  }) | null;

  const mpData = moviePlayer?.getVideoData?.();
  const mpPrData = extractFromPlayerResponse(moviePlayer?.getPlayerResponse?.());
  const qualityLabel = moviePlayer?.getPlaybackQualityLabel?.() || '';
  const mpDuration = moviePlayer?.getDuration?.() || 0;

  const activeVideoId = urlVideoId || (isMusic && mpData?.video_id ? mpData.video_id : null);
  if (!activeVideoId) return null;

  // Prefer live playerResponse matching the active videoId to avoid stale globals across SPA navigation / Music auto-next
  const chosen =
    (mpPrData?.videoId === activeVideoId ? mpPrData : null) ??
    (cachedResponse?.videoId === activeVideoId ? cachedResponse : null) ??
    (flexyData?.videoId === activeVideoId ? flexyData : null) ??
    (initialData?.videoId === activeVideoId ? initialData : null);

  const mpMatches = mpData?.video_id === activeVideoId;
  const commentsText =
    extractCommentsText(cachedPageData, activeVideoId) ||
    extractCommentsText(flexy?.data, activeVideoId) ||
    extractCommentsText(initialYtData, activeVideoId);

  return {
    videoId: activeVideoId,
    title: chosen?.title || (mpMatches ? mpData?.title : '') || '',
    channelName: chosen?.channelName || (mpMatches ? mpData?.author : '') || '',
    channelId: chosen?.channelId || '',
    durationSec: chosen?.durationSec || (mpMatches ? mpDuration : 0) || 0,
    views: chosen?.views || 0,
    commentsText,
    category: chosen?.category || (isMusic ? 'Music' : ''),
    publishDate: chosen?.publishDate || '',
    tags: chosen?.tags || [],
    qualityLabel,
    isShort,
    isMusic
  };
}

let lastEmittedVideoId: string | null = null;

function emitBridgeData(): void {
  const payload = collectBridgeData();
  if (!payload) return;
  lastEmittedVideoId = payload.videoId;
  window.postMessage(
    {
      source: 'TUBEPULSE_PAGE_BRIDGE',
      payload
    },
    window.location.origin
  );
}

window.addEventListener('yt-page-data-updated', (evt: Event) => {
  const detail = (evt as CustomEvent<{ pageData?: { playerResponse?: YtPlayerResponse; response?: unknown } }>).detail;
  const parsed = extractFromPlayerResponse(detail?.pageData?.playerResponse);
  if (parsed?.videoId) {
    cachedResponse = parsed;
  }
  if (detail?.pageData?.response) {
    cachedPageData = detail.pageData.response;
  }
  emitBridgeData();
});

window.addEventListener('yt-navigate-finish', () => {
  setTimeout(emitBridgeData, 150);
  setTimeout(emitBridgeData, 700);
});

window.addEventListener('message', (evt: MessageEvent) => {
  if (evt.source !== window) return;
  if (evt.data?.source === 'TUBEPULSE_REQUEST_BRIDGE_DATA') {
    emitBridgeData();
  }
});

// Detect YouTube Music auto-next track changes (which may not fire yt-navigate-finish)
if (isMusicHost()) {
  setInterval(() => {
    const mp = document.getElementById('movie_player') as (HTMLElement & {
      getVideoData?: () => { video_id?: string };
    }) | null;
    const vid = mp?.getVideoData?.()?.video_id || getCurrentVideoIdFromUrl();
    if (vid && vid !== lastEmittedVideoId) {
      emitBridgeData();
    }
  }, 1500);
}

// Initial emit
setTimeout(emitBridgeData, 200);
