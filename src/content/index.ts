import {
  extractVideoMetadata,
  getRouteVideoInfo,
  isYouTubeMusicHost,
  type BridgeVideoPayload
} from './metadata';
import { PlaybackTracker } from './tracker';

const tracker = new PlaybackTracker();

let latestBridge: BridgeVideoPayload | null = null;
let lastUrl = window.location.href;
let currentVideoId: string | null = null;

function refreshRoute(): void {
  const route = getRouteVideoInfo(window.location.href, latestBridge?.videoId ?? null);
  if (!route) {
    currentVideoId = null;
    tracker.setVideo(null, null);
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

  if (isNewVideo) {
    window.postMessage({ source: 'TUBEPULSE_REQUEST_BRIDGE_DATA' }, window.location.origin);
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

// Fallback URL observer for Shorts scroll transitions & YT Music SPA playback
setInterval(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href;
    refreshRoute();
  } else if (isYouTubeMusicHost() && !currentVideoId) {
    window.postMessage({ source: 'TUBEPULSE_REQUEST_BRIDGE_DATA' }, window.location.origin);
  }
}, 1000);

tracker.start();
refreshRoute();
