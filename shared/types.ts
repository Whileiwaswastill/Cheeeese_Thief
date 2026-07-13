// ==================== 角色定义 ====================
export enum Role {
  CHEESE_THIEF = 'cheese_thief',   // 奶酪大盗
  SLEEPY_MOUSE = 'sleepy_mouse',   // 贪睡鼠
}

export enum GamePhase {
  LOBBY = 'lobby',
  SETUP = 'setup',
  NIGHT = 'night',
  DAY = 'day',
  VOTE = 'vote',
  RESULT = 'result',
}

export enum NightSubPhase {
  IDLE = 'idle',
  CALLING = 'calling',       // 正在叫号
  WAKING = 'waking',         // 玩家睁眼中
  BETWEEN_CALLS = 'between', // 两次叫号之间
  FINISHED = 'finished',
}

// ==================== 玩家 ====================
export interface Player {
  id: string;
  nickname: string;
  socketId?: string;
  isHost: boolean;
  isConnected: boolean;
  // 游戏内信息（仅在自己客户端可见）
  role?: Role;
  diceValue?: number;
  // 投票目标
  voteTarget?: string | null;
}

// ==================== 游戏设置 ====================
export interface GameSettings {
  nightWakeDuration: number;      // 夜晚每个点数睁眼时间（秒）
  dayDiscussionDuration: number;  // 白天讨论时间（秒）
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  nightWakeDuration: 5,
  dayDiscussionDuration: 120,
};

export const GAME_SETTINGS_LIMITS = {
  nightWakeDuration: { min: 3, max: 15 },
  dayDiscussionDuration: { min: 30, max: 300 },
} as const;

export const DISCUSSION_SKIP_AFTER_SECONDS = 30;

export function normalizeGameSettings(
  input: Partial<GameSettings> | undefined
): GameSettings | null {
  if (!input) return null;

  const nightWakeDuration = Math.round(Number(input.nightWakeDuration));
  const dayDiscussionDuration = Math.round(Number(input.dayDiscussionDuration));

  if (
    !Number.isFinite(nightWakeDuration) ||
    !Number.isFinite(dayDiscussionDuration) ||
    nightWakeDuration < GAME_SETTINGS_LIMITS.nightWakeDuration.min ||
    nightWakeDuration > GAME_SETTINGS_LIMITS.nightWakeDuration.max ||
    dayDiscussionDuration < GAME_SETTINGS_LIMITS.dayDiscussionDuration.min ||
    dayDiscussionDuration > GAME_SETTINGS_LIMITS.dayDiscussionDuration.max
  ) {
    return null;
  }

  return { nightWakeDuration, dayDiscussionDuration };
}

// ==================== 房间 ====================
export interface Room {
  code: string;
  players: Player[];
  playerCount: number;       // 设定的最大人数 (4 or 5)
  hostId: string;
  phase: GamePhase;
  nightSubPhase: NightSubPhase;
  currentCallNumber: number; // 当前叫到的点数 (1-6)
  cheeseOwnerId: string | null; // 当前奶酪持有者（大盗偷走后）
  settings: GameSettings;
  createdAt: number;
}

// ==================== Socket 事件 Payload ====================

// 大厅事件
export interface LobbyCreatePayload {
  nickname: string;
  playerCount: 4 | 5;
}

export interface LobbyCreatedPayload {
  roomCode: string;
  playerId: string;
}

export interface LobbyJoinPayload {
  roomCode: string;
  nickname: string;
}

export interface LobbyJoinedPayload {
  players?: Player[];
  roomCode?: string;
  playerCount?: number;
  playerId?: string;
  settings?: GameSettings;
}

export interface LobbySettingsPayload {
  settings: GameSettings;
}

export interface LobbyStartPayload {
  settings?: GameSettings;
}

// 游戏事件
export interface GameSetupPayload {
  role: Role;
  diceValue: number;
  players: Player[];
}

export interface NightCallPayload {
  number: number;
  awakePlayerIds: string[];
}

export interface NightWakeUpPayload {
  awakePlayerIds: string[];
  awakePlayerNicknames: string[];
  canPeek: boolean;          // 贪睡鼠单人醒才能偷看
  isCheeseThief: boolean;    // 是否是大盗（需要偷奶酪）
}

export interface NightPeekPayload {
  targetPlayerId: string;
}

export interface NightPeekResultPayload {
  targetPlayerId: string;
  targetDiceValue: number;
}

export interface NightStealCheesePayload {
  playerId: string;
  playerNickname: string;
}

export interface ChatPayload {
  playerId: string;
  playerNickname: string;
  message: string;
  timestamp: number;
}

export interface VotePayload {
  targetPlayerId: string;
}

export interface VoteResultPayload {
  votes: Record<string, string[]>;  // targetId -> voterIds[]
  winnerId: string | null;          // null if tie
  winnerNickname: string | null;
  isTie: boolean;
}

export interface GameResultPayload {
  winner: 'good' | 'thief';  // MVP 只有好人和大盗赢
  players: {
    id: string;
    nickname: string;
    role: Role;
    diceValue: number;
  }[];
  cheeseThiefId: string;
}

// 语音信令
export interface VoiceSignalPayload {
  from: string;
  to: string;
  data: any;
}

// ==================== Socket 事件名常量 ====================
export const SocketEvents = {
  // 连接
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',

  // 大厅
  LOBBY_CREATE: 'lobby:create',
  LOBBY_CREATED: 'lobby:created',
  LOBBY_JOIN: 'lobby:join',
  LOBBY_JOINED: 'lobby:joined',
  LOBBY_PLAYER_LEFT: 'lobby:player_left',
  LOBBY_START: 'lobby:start',
  LOBBY_SETTINGS_UPDATE: 'lobby:settings_update',
  LOBBY_ERROR: 'lobby:error',

  // 游戏
  GAME_SETUP: 'game:setup',
  GAME_NIGHT_START: 'game:night_start',
  GAME_NIGHT_CALL: 'game:night_call',
  GAME_NIGHT_WAKE_UP: 'game:night_wake_up',
  GAME_NIGHT_PEEK: 'game:night_peek',
  GAME_NIGHT_PEEK_RESULT: 'game:night_peek_result',
  GAME_NIGHT_STEAL_CHEESE: 'game:night_steal_cheese',
  GAME_NIGHT_END: 'game:night_end',
  GAME_DAY_START: 'game:day_start',
  GAME_DAY_SKIP: 'game:day_skip',
  GAME_CHAT: 'game:chat',
  GAME_VOTE_START: 'game:vote_start',
  GAME_VOTE: 'game:vote',
  GAME_VOTE_RESULT: 'game:vote_result',
  GAME_RESULT: 'game:result',
  GAME_RESTART: 'game:restart',

  // 语音
  VOICE_JOIN: 'voice:join',
  VOICE_SIGNAL: 'voice:signal',
} as const;

// ==================== 错误码 ====================
export enum ErrorCode {
  ROOM_NOT_FOUND = 'ROOM_NOT_FOUND',
  ROOM_FULL = 'ROOM_FULL',
  NICKNAME_TAKEN = 'NICKNAME_TAKEN',
  GAME_ALREADY_STARTED = 'GAME_ALREADY_STARTED',
  NOT_ENOUGH_PLAYERS = 'NOT_ENOUGH_PLAYERS',
  NOT_HOST = 'NOT_HOST',
  INVALID_ACTION = 'INVALID_ACTION',
}
