import { create } from 'zustand';

export interface PeerState {
  playerId: string;
  connected: boolean;
  speaking: boolean;
  muted: boolean; // 对方是否静音
}

interface VoiceState {
  // 本地状态
  localMuted: boolean;
  voiceEnabled: boolean;
  micPermission: 'prompt' | 'granted' | 'denied' | 'unknown';

  // 远端状态
  peers: Map<string, PeerState>;

  // Actions
  setLocalMuted: (muted: boolean) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setMicPermission: (permission: VoiceState['micPermission']) => void;

  setPeerState: (playerId: string, state: Partial<PeerState>) => void;
  removePeer: (playerId: string) => void;
  clearPeers: () => void;
}

export const useVoiceStore = create<VoiceState>((set) => ({
  localMuted: false,
  voiceEnabled: false,
  micPermission: 'unknown',
  peers: new Map(),

  setLocalMuted: (muted) => set({ localMuted: muted }),
  setVoiceEnabled: (enabled) => set({ voiceEnabled: enabled }),
  setMicPermission: (permission) => set({ micPermission: permission }),

  setPeerState: (playerId, state) =>
    set((prev) => {
      const newPeers = new Map(prev.peers);
      const existing = newPeers.get(playerId) || {
        playerId,
        connected: false,
        speaking: false,
        muted: false,
      };
      newPeers.set(playerId, { ...existing, ...state });
      return { peers: newPeers };
    }),

  removePeer: (playerId) =>
    set((prev) => {
      const newPeers = new Map(prev.peers);
      newPeers.delete(playerId);
      return { peers: newPeers };
    }),

  clearPeers: () => set({ peers: new Map() }),
}));
