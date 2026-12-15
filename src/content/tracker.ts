import type { ActiveSession, HeartbeatPayload } from '../shared/types';
import type { VideoMetadata } from './metadata';

export interface TrackerStateSnapshot {
  currentTimeSec: number;
  durationSec: number;
  playbackRate: number;
  paused: boolean;
  droppedFrames: number;
  totalFrames: number;
  sessionSavedSec: number;
}

export class PlaybackTracker {
  private videoId: string | null = null;
  private sessionId: string = '';
  private lastVideoTime: number | null = null;
  private pendingRealSec = 0;
  private sessionSavedSec = 0;
  private lastFlushAt = 0;
  private lastBroadcastAt = 0;
  private lastPlaybackRate = 1;
  private lastPosition = 0;
  private lastMetadata: VideoMetadata | null = null;
  private intervalId: number | null = null;
  private boundVideo: HTMLVideoElement | null = null;

  private onPause = () => {
    this.flush(false);
    this.broadcastActive(true);
  };

  private onEnded = () => {
    this.flush(true);
    this.broadcastActive(true);
  };

  private onSeeked = () => {
    const v = this.findVideoElement();
    if (v) {
      this.lastVideoTime = v.currentTime;
      this.lastPosition = v.currentTime;
    }
  };

  public start(): void {
    if (this.intervalId !== null) return;
    this.intervalId = window.setInterval(() => this.tick(), 1000);
  }

  public stop(): void {
    this.flush(false);
    this.unbindVideo();
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public setVideo(videoId: string | null, metadata: VideoMetadata | null): void {
    if (videoId !== this.videoId) {
      this.flush(false);
      if (this.videoId && !videoId) {
        this.clearActiveSession(this.videoId);
      }
      this.videoId = videoId;
      this.sessionId = videoId ? `${videoId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` : '';
      this.lastVideoTime = null;
      this.pendingRealSec = 0;
      this.sessionSavedSec = 0;
      this.lastFlushAt = Date.now();
    }
    this.lastMetadata = metadata;
    this.ensureVideoBound();
    if (videoId && metadata) {
      this.broadcastActive(true);
    }
  }

  public updateMetadata(metadata: VideoMetadata): void {
    if (metadata.videoId === this.videoId) {
      this.lastMetadata = metadata;
    }
  }

  public getLiveSnapshot(): TrackerStateSnapshot {
    const v = this.findVideoElement();
    const q = v?.getVideoPlaybackQuality?.();
    return {
      currentTimeSec: v && Number.isFinite(v.currentTime) ? v.currentTime : this.lastPosition,
      durationSec:
        (v && Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0) ||
        this.lastMetadata?.durationSec ||
        0,
      playbackRate: v?.playbackRate || this.lastPlaybackRate || 1,
      paused: v ? v.paused : true,
      droppedFrames: q?.droppedVideoFrames ?? 0,
      totalFrames: q?.totalVideoFrames ?? 0,
      sessionSavedSec: this.sessionSavedSec
    };
  }

  public findVideoElement(): HTMLVideoElement | null {
    if (this.lastMetadata?.isShort) {
      const shortVideo = document.querySelector(
        'ytd-reel-video-renderer[is-active] video'
      ) as HTMLVideoElement | null;
      if (shortVideo) return shortVideo;
    }
    const primary = document.querySelector('#movie_player video.html5-main-video') as HTMLVideoElement | null;
    if (primary) return primary;
    const html5Main = document.querySelector('video.html5-main-video') as HTMLVideoElement | null;
    if (html5Main) return html5Main;
    return document.querySelector('ytmusic-player video, video') as HTMLVideoElement | null;
  }

  private ensureVideoBound(): void {
    const v = this.findVideoElement();
    if (v === this.boundVideo) return;
    this.unbindVideo();
    if (v) {
      this.boundVideo = v;
      this.lastVideoTime = v.currentTime;
      v.addEventListener('pause', this.onPause);
      v.addEventListener('ended', this.onEnded);
      v.addEventListener('seeked', this.onSeeked);
    }
  }

  private unbindVideo(): void {
    if (!this.boundVideo) return;
    this.boundVideo.removeEventListener('pause', this.onPause);
    this.boundVideo.removeEventListener('ended', this.onEnded);
    this.boundVideo.removeEventListener('seeked', this.onSeeked);
    this.boundVideo = null;
  }

  private tick(): void {
    if (!this.videoId || !this.lastMetadata) return;
    this.ensureVideoBound();
    const v = this.boundVideo;
    if (!v) return;

    const rate = v.playbackRate > 0 ? v.playbackRate : 1;
    this.lastPlaybackRate = rate;
    this.lastPosition = Number.isFinite(v.currentTime) ? v.currentTime : this.lastPosition;

    const isPlaying = !v.paused && !v.ended && v.readyState >= 2;
    if (isPlaying) {
      const cur = v.currentTime;
      if (this.lastVideoTime !== null) {
        const videoDelta = cur - this.lastVideoTime;
        // Validate delta against normal playback at current speed to filter scrubbing jumps
        if (videoDelta > 0.05 && videoDelta < 5 * rate) {
          const realDelta = Math.min(2.5, videoDelta / rate);
          this.pendingRealSec += realDelta;
          this.sessionSavedSec += Math.max(0, videoDelta - realDelta);
        }
      }
      this.lastVideoTime = cur;
    } else {
      this.lastVideoTime = v.currentTime;
    }

    const now = Date.now();
    if (now - this.lastFlushAt >= 5000 && this.pendingRealSec >= 0.5) {
      this.flush(false);
    }
    if (now - this.lastBroadcastAt >= 2000) {
      this.broadcastActive(false);
    }
  }

  public flush(ended: boolean): void {
    if (!this.videoId || !this.lastMetadata || this.pendingRealSec < 0.25) {
      if (ended && this.videoId && this.lastMetadata) {
        // Send completion ping with small delta if video ended right after a flush
        this.sendHeartbeat(0.25, true);
      }
      return;
    }

    const delta = this.pendingRealSec;
    this.pendingRealSec = 0;
    this.lastFlushAt = Date.now();
    this.sendHeartbeat(delta, ended);
  }

  private sendHeartbeat(deltaRealSec: number, ended: boolean): void {
    if (!this.videoId || !this.lastMetadata) return;
    const snap = this.getLiveSnapshot();
    const payload: HeartbeatPayload = {
      sessionId: this.sessionId,
      videoId: this.videoId,
      title: this.lastMetadata.title,
      channelName: this.lastMetadata.channelName,
      channelUrl: this.lastMetadata.channelUrl,
      isShort: this.lastMetadata.isShort,
      isMusic: this.lastMetadata.isMusic,
      category: this.lastMetadata.category,
      durationSec: snap.durationSec || this.lastMetadata.durationSec,
      deltaRealSec,
      playbackRate: snap.playbackRate,
      currentTimeSec: snap.currentTimeSec,
      ended,
      tags: this.lastMetadata.tags,
      views: this.lastMetadata.views,
      likes: this.lastMetadata.likes,
      comments: this.lastMetadata.comments,
      publishDate: this.lastMetadata.publishDate,
      timestampMs: Date.now()
    };

    try {
      chrome.runtime.sendMessage({ type: 'RECORD_HEARTBEAT', payload }, () => {
        void chrome.runtime.lastError;
      });
    } catch {
      // Extension context may be invalidated after reload
    }
  }

  public broadcastActive(force: boolean, dislikes: number | null = null): void {
    if (!this.videoId || !this.lastMetadata) return;
    const now = Date.now();
    if (!force && now - this.lastBroadcastAt < 1800) return;
    this.lastBroadcastAt = now;

    const snap = this.getLiveSnapshot();
    const session: ActiveSession = {
      videoId: this.videoId,
      title: this.lastMetadata.title,
      channelName: this.lastMetadata.channelName,
      channelUrl: this.lastMetadata.channelUrl,
      isShort: this.lastMetadata.isShort,
      isMusic: this.lastMetadata.isMusic,
      category: this.lastMetadata.category || 'General',
      durationSec: snap.durationSec || this.lastMetadata.durationSec,
      currentTimeSec: snap.currentTimeSec,
      playbackRate: snap.playbackRate,
      paused: snap.paused,
      qualityLabel: this.lastMetadata.qualityLabel,
      droppedFrames: snap.droppedFrames,
      totalFrames: snap.totalFrames,
      views: this.lastMetadata.views,
      likes: this.lastMetadata.likes,
      dislikes,
      comments: this.lastMetadata.comments,
      publishDate: this.lastMetadata.publishDate,
      tags: this.lastMetadata.tags,
      updatedAt: now
    };

    try {
      chrome.runtime.sendMessage({ type: 'UPDATE_ACTIVE_SESSION', payload: session }, () => {
        void chrome.runtime.lastError;
      });
    } catch {
      // Ignore invalidated context
    }
  }

  public clearActiveSession(videoId?: string): void {
    try {
      chrome.runtime.sendMessage({ type: 'CLEAR_ACTIVE_SESSION', videoId }, () => {
        void chrome.runtime.lastError;
      });
    } catch {
      // Ignore
    }
  }
}
