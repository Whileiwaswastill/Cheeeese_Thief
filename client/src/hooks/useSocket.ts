import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { getSocket } from '../services/socket';
import { SocketEvents } from '../types/game';
import type {
  LobbyCreatedPayload,
  LobbyJoinedPayload,
  LobbySettingsPayload,
  GameSetupPayload,
  NightCallPayload,
  NightWakeUpPayload,
  NightPeekResultPayload,
  NightStealCheesePayload,
  ChatPayload,
  VoteResultPayload,
  GameResultPayload,
} from '../types/game';

export function useSocket() {
  const store = useGameStore;
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const socket = getSocket();

    // 如果已连接，直接设置状态
    if (socket.connected) {
      store.getState().setConnected(true);
    }

    socket.on('connect', () => {
      console.log('[Socket] 已连接:', socket.id);
      store.getState().setConnected(true);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] 断开连接:', reason);
      store.getState().setConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.warn('[Socket] 连接错误:', err.message);
      store.getState().setConnected(false);
    });

    // ========== 大厅事件 ==========
    socket.on(SocketEvents.LOBBY_CREATED, (data: LobbyCreatedPayload) => {
      store.getState().setPlayerId(data.playerId);
      store.getState().setRoomCode(data.roomCode);
      store.getState().setIsHost(true);
    });

    socket.on(SocketEvents.LOBBY_JOINED, (data: LobbyJoinedPayload) => {
      if (data.roomCode) {
        store.getState().setRoomCode(data.roomCode);
      }
      if (data.playerId) {
        store.getState().setPlayerId(data.playerId);
      }
      if (data.playerCount) {
        store.getState().setPlayerCount(data.playerCount);
      }
      if (data.players) {
        store.getState().setPlayers(data.players as any);
      }
      if (data.settings) {
        store.getState().setGameSettings(data.settings);
      }
    });

    socket.on(SocketEvents.LOBBY_SETTINGS_UPDATE, (data: LobbySettingsPayload) => {
      store.getState().setGameSettings(data.settings);
    });

    socket.on(SocketEvents.LOBBY_PLAYER_LEFT, (data: { playerId: string; players: any[] }) => {
      store.getState().setPlayers(data.players as any);
    });

    socket.on(SocketEvents.LOBBY_ERROR, (data: { code: string; message: string }) => {
      console.error('[大厅错误]', data.code, data.message);
    });

    // ========== 游戏事件 ==========
    socket.on(SocketEvents.GAME_SETUP, (data: GameSetupPayload) => {
      store.getState().setMyRole(data.role);
      store.getState().setMyDice(data.diceValue);
      store.getState().setPhase('setup');
    });

    socket.on(SocketEvents.GAME_NIGHT_START, () => {
      store.getState().setPhase('night');
      store.getState().setNightSubPhase('idle');
    });

    socket.on(SocketEvents.GAME_NIGHT_CALL, (data: NightCallPayload) => {
      store.getState().setCurrentCallNumber(data.number);
      store.getState().setNightSubPhase('calling');
    });

    socket.on(SocketEvents.GAME_NIGHT_WAKE_UP, (data: NightWakeUpPayload) => {
      const { playerId } = store.getState();
      if (playerId && data.awakePlayerIds.includes(playerId)) {
        store.getState().setNightSubPhase('waking');
      }
    });

    socket.on(SocketEvents.GAME_NIGHT_PEEK_RESULT, (data: NightPeekResultPayload) => {
      store.getState().setPeekedDice({
        playerId: data.targetPlayerId,
        value: data.targetDiceValue,
      });
    });

    socket.on(SocketEvents.GAME_NIGHT_STEAL_CHEESE, (data: NightStealCheesePayload) => {
      store.getState().setCheeseOwnerId(data.playerId);
    });

    socket.on(SocketEvents.GAME_NIGHT_END, () => {
      store.getState().setNightSubPhase('finished');
    });

    socket.on(SocketEvents.GAME_DAY_START, () => {
      store.getState().setPhase('day');
    });

    socket.on(SocketEvents.GAME_VOTE_START, () => {
      store.getState().setPhase('vote');
      store.getState().setVoteTarget(null);
    });

    socket.on('vote:update', (data: { votedCount: number; totalCount: number }) => {
      store.getState().setVoteProgress(data);
    });

    socket.on(SocketEvents.GAME_VOTE_RESULT, (_data: VoteResultPayload) => {
      store.getState().setPhase('result');
    });

    socket.on(SocketEvents.GAME_RESULT, (data: GameResultPayload) => {
      store.getState().setGameResult(data);
    });

    // ========== 语音信令 ==========
    socket.on(SocketEvents.VOICE_SIGNAL, (data: { from: string; signal: any }) => {
      window.dispatchEvent(new CustomEvent('voice-signal', { detail: data }));
    });

    socket.on('voice:enable', () => {
      window.dispatchEvent(new CustomEvent('voice-enable'));
    });

    socket.on('voice:disable', () => {
      window.dispatchEvent(new CustomEvent('voice-disable'));
    });

    return () => {
      // 不移除事件监听器，因为 socket 是单例
    };
  }, []);

  return null; // 不再返回 socketRef，组件通过 getSocket() 获取
}
