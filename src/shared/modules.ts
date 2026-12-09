export interface ExtensionModuleSpec {
  id: string;
  name: string;
  status: 'active' | 'planned';
  mountPoints: Array<'overlay' | 'popup' | 'sidepanel' | 'dashboard'>;
  description: string;
}

/**
 * Clean extension module registry designed so future capabilities
 * (such as the private extension-only chat in TubePulse Lounge)
 * can plug into Side Panel & Dashboard without rewriting analytics core.
 */
export const EXTENSION_MODULES: ExtensionModuleSpec[] = [
  {
    id: 'watch-analytics',
    name: 'Personal Watch Analytics',
    status: 'active',
    mountPoints: ['popup', 'sidepanel', 'dashboard'],
    description: 'Real-time playback tracker, time-saved counter, heatmap, chronotype & streaks.'
  },
  {
    id: 'video-intelligence',
    name: 'Live Video Intelligence',
    status: 'active',
    mountPoints: ['overlay', 'sidepanel'],
    description: 'Health grade, engagement ratio, RYD approval bar, velocity & speed controls.'
  },
  {
    id: 'wrapped-studio',
    name: 'Wrapped Card Studio',
    status: 'active',
    mountPoints: ['dashboard'],
    description: 'Client-side PNG recap card generator & shareable summary exporter.'
  },
  {
    id: 'private-lounge',
    name: 'TubePulse Lounge (Private Chat)',
    status: 'planned',
    mountPoints: ['sidepanel', 'dashboard'],
    description: 'Private real-time chat exclusively for TubePulse extension users, synced by videoId.'
  }
];

export interface LoungeMessage {
  id: string;
  roomId: string; // e.g. `video:${videoId}` or custom friend room
  authorAlias: string;
  body: string;
  videoTimestampSec?: number;
  createdAt: number;
}

export interface LoungeBridgeInterface {
  connect(roomId: string): Promise<void>;
  disconnect(): Promise<void>;
  sendMessage(body: string, videoTimestampSec?: number): Promise<void>;
  onMessage(cb: (msg: LoungeMessage) => void): () => void;
}
