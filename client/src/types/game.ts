// 重新导出共享类型
export {
  Role,
  GamePhase,
  NightSubPhase,
  SocketEvents,
  ErrorCode,
  DEFAULT_GAME_SETTINGS,
  GAME_SETTINGS_LIMITS,
  DISCUSSION_SKIP_AFTER_SECONDS,
} from '../../../shared/types';

export type {
  Player,
  Room,
  GameSettings,
  LobbyCreatePayload,
  LobbyCreatedPayload,
  LobbyJoinPayload,
  LobbyJoinedPayload,
  LobbySettingsPayload,
  LobbyStartPayload,
  GameSetupPayload,
  NightCallPayload,
  NightWakeUpPayload,
  NightPeekPayload,
  NightPeekResultPayload,
  NightStealCheesePayload,
  ChatPayload,
  VotePayload,
  VoteResultPayload,
  GameResultPayload,
  VoiceSignalPayload,
} from '../../../shared/types';
