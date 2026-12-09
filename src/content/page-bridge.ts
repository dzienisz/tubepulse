// Runs in MAIN world on youtube.com to read live SPA playerResponse & movie_player state safely.

interface BridgeVideoData {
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

function collectBridgeData(): BridgeVideoData | null {
  const urlVideoId = getCurrentVideoIdFromUrl();
  if (!urlVideoId) return null;

  const isShort = window.location.pathname.startsWith('/shorts/');
  const flexy = document.querySelector('ytd-watch-flexy') as (HTMLElement & { playerData?: YtPlayerResponse }) | null;
  const flexyData = extractFromPlayerResponse(flexy?.playerData);

  const initialPr = (window as unknown as { ytInitialPlayerResponse?: YtPlayerResponse }).ytInitialPlayerResponse;
  const initialData = extractFromPlayerResponse(initialPr);

  const moviePlayer = document.getElementById('movie_player') as (HTMLElement & {
    getVideoData?: () => { video_id?: string; title?: string; author?: string };
    getPlaybackQualityLabel?: () => string;
    getDuration?: () => number;
  }) | null;

  const mpData = moviePlayer?.getVideoData?.();
  const qualityLabel = moviePlayer?.getPlaybackQualityLabel?.() || '';
  const mpDuration = moviePlayer?.getDuration?.() || 0;

  // Prefer data whose videoId matches the current URL to avoid stale globals after SPA navigation
  const chosen =
    (cachedResponse?.videoId === urlVideoId ? cachedResponse : null) ??
    (flexyData?.videoId === urlVideoId ? flexyData : null) ??
    (initialData?.videoId === urlVideoId ? initialData : null);

  const mpMatches = mpData?.video_id === urlVideoId;

  return {
    videoId: urlVideoId,
    title: chosen?.title || (mpMatches ? mpData?.title : '') || '',
    channelName: chosen?.channelName || (mpMatches ? mpData?.author : '') || '',
    channelId: chosen?.channelId || '',
    durationSec: chosen?.durationSec || (mpMatches ? mpDuration : 0) || 0,
    views: chosen?.views || 0,
    category: chosen?.category || '',
    publishDate: chosen?.publishDate || '',
    tags: chosen?.tags || [],
    qualityLabel,
    isShort
  };
}

function emitBridgeData(): void {
  const payload = collectBridgeData();
  if (!payload) return;
  window.postMessage(
    {
      source: 'TUBEPULSE_PAGE_BRIDGE',
      payload
    },
    window.location.origin
  );
}

window.addEventListener('yt-page-data-updated', (evt: Event) => {
  const detail = (evt as CustomEvent<{ pageData?: { playerResponse?: YtPlayerResponse } }>).detail;
  const parsed = extractFromPlayerResponse(detail?.pageData?.playerResponse);
  if (parsed?.videoId) {
    cachedResponse = parsed;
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

// Initial emit
setTimeout(emitBridgeData, 200);
