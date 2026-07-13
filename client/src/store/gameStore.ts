import { create } from 'zustand';
import type { Player, Role, GameSettings } from '../types/game';
import { DEFAULT_GAME_SETTINGS } from '../types/game';

interface GameState {
  // 连接状态
  connected: boolean;
  setConnected: (connected: boolean) => void;

  // 玩家信息
  playerId: string | null;
  nickname: string;
  setPlayerId: (id: string) => void;
  setNickname: (name: string) => void;

  // 房间信息
  roomCode: string | null;
  playerCount: number;
  isHost: boolean;
  gameSettings: GameSettings;
  setRoomCode: (code: string) => void;
  setPlayerCount: (count: number) => void;
  setIsHost: (host: boolean) => void;
  setGameSettings: (settings: GameSettings) => void;

  // 玩家列表
  players: Player[];
  setPlayers: (players: Player[]) => void;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;

  // 游戏状态（使用 string 以兼容 enum 值和字面量）
  phase: string | null;
  nightSubPhase: string;
  currentCallNumber: number;
  setPhase: (phase: string) => void;
  setNightSubPhase: (subPhase: string) => void;
  setCurrentCallNumber: (number: number) => void;

  // 个人信息
  myRole: Role | null;
  myDice: number | null;
  setMyRole: (role: Role) => void;
  setMyDice: (value: number) => void;

  // 偷看结果
  peekedDice: { playerId: string; value: number } | null;
  setPeekedDice: (data: { playerId: string; value: number } | null) => void;

  // 奶酪状态
  cheeseOwnerId: string | null;
  setCheeseOwnerId: (id: string | null) => void;

  // 投票
  voteTarget: string | null;
  voteProgress: { votedCount: number; totalCount: number };
  setVoteTarget: (id: string | null) => void;
  setVoteProgress: (progress: { votedCount: number; totalCount: number }) => void;

  // 游戏结果
  gameResult: {
    winner: 'good' | 'thief';
    players: Array<{ id: string; nickname: string; role: Role; diceValue: number }>;
    cheeseThiefId: string;
  } | null;
  setGameResult: (result: GameState['gameResult']) => void;

  // 重置
  reset: () => void;
}

const initialState = {
  connected: false,
  playerId: null,
  nickname: '',
  roomCode: null,
  playerCount: 4,
  isHost: false,
  gameSettings: { ...DEFAULT_GAME_SETTINGS },
  players: [],
  phase: null as string | null,
  nightSubPhase: 'idle' as string,
  currentCallNumber: 0,
  myRole: null as Role | null,
  myDice: null as number | null,
  peekedDice: null as { playerId: string; value: number } | null,
  cheeseOwnerId: null as string | null,
  voteTarget: null as string | null,
  voteProgress: { votedCount: 0, totalCount: 0 },
  gameResult: null,
};

export const useGameStore = create<GameState>((set) => ({
  ...initialState,

  setConnected: (connected) => set({ connected }),
  setPlayerId: (id) => set({ playerId: id }),
  setNickname: (name) => set({ nickname: name }),
  setRoomCode: (code) => set({ roomCode: code }),
  setPlayerCount: (count) => set({ playerCount: count }),
  setIsHost: (host) => set({ isHost: host }),
  setGameSettings: (settings) => set({ gameSettings: settings }),
  setPlayers: (players) => set({ players }),
  updatePlayer: (playerId, updates) =>
    set((state) => ({
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, ...updates } : p
      ),
    })),
  setPhase: (phase) => set({ phase }),
  setNightSubPhase: (subPhase) => set({ nightSubPhase: subPhase }),
  setCurrentCallNumber: (number) => set({ currentCallNumber: number }),
  setMyRole: (role) => set({ myRole: role }),
  setMyDice: (value) => set({ myDice: value }),
  setPeekedDice: (data) => set({ peekedDice: data }),
  setCheeseOwnerId: (id) => set({ cheeseOwnerId: id }),
  setVoteTarget: (id) => set({ voteTarget: id }),
  setVoteProgress: (progress) => set({ voteProgress: progress }),
  setGameResult: (result) => set({ gameResult: result }),
  reset: () => set(initialState),
}));
