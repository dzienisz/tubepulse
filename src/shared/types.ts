export type Language =
  | 'en'
  | 'pl'
  | 'es'
  | 'pt'
  | 'de'
  | 'fr'
  | 'it'
  | 'ja'
  | 'ko'
  | 'zh'
  | 'hi'
  | 'id';
export type UiMode = 'simple' | 'pro';
export type AccentTheme = 'slate' | 'crimson' | 'cyber' | 'emerald';
export type HealthGrade = 'S+' | 'S' | 'A' | 'B' | 'C';

export interface VideoRecord {
  id: string;
  title: string;
  channelName: string;
  channelUrl: string;
  isShort: boolean;
  isMusic?: boolean;
  category: string;
  durationSec: number;
  realWatchSec: number;
  contentWatchSec: number;
  timeSavedSec: number;
  lastPositionSec: number;
  maxPositionSec: number;
  completed: boolean;
  watchCount: number;
  lastSessionId: string;
  firstWatchedAt: number;
  lastWatchedAt: number;
  tags: string[];
  views?: number;
  likes?: number;
  dislikes?: number;
  comments?: number;
  publishDate?: string;
}

export interface DailyStats {
  date: string; // YYYY-MM-DD local
  realWatchSec: number;
  contentWatchSec: number;
  timeSavedSec: number;
  videosWatched: number;
  shortsWatched: number;
  shortsWatchSec: number;
  hourlySec: number[]; // length 24
  topChannelSec: Record<string, number>;
}

export interface ChannelStats {
  name: string;
  url: string;
  realWatchSec: number;
  contentWatchSec: number;
  videosCount: number;
  shortsCount: number;
  lastWatchedAt: number;
}

export interface ActiveSession {
  videoId: string;
  tabId?: number;
  title: string;
  channelName: string;
  channelUrl: string;
  isShort: boolean;
  isMusic?: boolean;
  category: string;
  durationSec: number;
  currentTimeSec: number;
  playbackRate: number;
  paused: boolean;
  qualityLabel: string;
  droppedFrames: number;
  totalFrames: number;
  views: number;
  likes: number;
  dislikes: number | null;
  comments: number;
  publishDate: string;
  tags: string[];
  updatedAt: number;
}

export interface RydData {
  dislikes: number;
  likes: number;
  rating: number;
}

export interface UserSettings {
  uiMode: UiMode;
  dailyGoalMin: number;
  enableDailyLimit: boolean;
  trackingPaused: boolean;
  saveVideoHistory: boolean;
  showOverlay: boolean;
  overlayDefaultCollapsed: boolean;
  enableDislikeApi: boolean;
  trackShorts: boolean;
  language: Language;
  accentTheme: AccentTheme;
  reviewPromptDismissed?: boolean;
  hasExportedWrapped?: boolean;
}

export interface StorageSchema {
  version: number;
  settings: UserSettings;
  daily: Record<string, DailyStats>;
  channels: Record<string, ChannelStats>;
  videos: Record<string, VideoRecord>;
  activeSession: ActiveSession | null;
  lastTrackedSessionId?: string;
}

export interface HeartbeatPayload {
  sessionId: string;
  videoId: string;
  title: string;
  channelName: string;
  channelUrl: string;
  isShort: boolean;
  isMusic?: boolean;
  category: string;
  durationSec: number;
  deltaRealSec: number;
  playbackRate: number;
  currentTimeSec: number;
  ended: boolean;
  tags: string[];
  views?: number;
  likes?: number;
  dislikes?: number;
  comments?: number;
  publishDate?: string;
  timestampMs?: number;
}

export interface VideoHealth {
  engagementRate: number;
  likeViewRatio: number;
  approvalRatio: number | null;
  viewsPerDay: number | null;
  grade: HealthGrade;
  score: number;
}

export interface ViewerPersona {
  key: 'speedrunner' | 'nightOwl' | 'loyalist' | 'shortsSurfer' | 'deepDiver' | 'explorer';
  title: string;
  subtitle: string;
  badge: string;
}

export interface HeatmapCell {
  date: string;
  sec: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export type RuntimeMessage =
  | { type: 'RECORD_HEARTBEAT'; payload: HeartbeatPayload }
  | { type: 'UPDATE_ACTIVE_SESSION'; payload: ActiveSession }
  | { type: 'CLEAR_ACTIVE_SESSION'; videoId?: string }
  | { type: 'FETCH_RYD'; videoId: string }
  | { type: 'OPEN_DASHBOARD'; tab?: string }
  | { type: 'OPEN_SIDEPANEL' };
