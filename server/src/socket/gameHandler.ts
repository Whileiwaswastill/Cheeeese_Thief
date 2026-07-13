import { Server, Socket } from 'socket.io';
import { RoomManager } from '../rooms/RoomManager';
import { SocketEvents, GamePhase } from '../../../shared/types';

// 游戏引擎实例存储
const gameEngines = new Map<string, any>();

export function setupGameHandlers(
  io: Server,
  socket: Socket,
  roomManager: RoomManager
): void {
  // 投出骰子确认（动画完成后）
  socket.on('dice:ready', () => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;
    // 骰子确认会由 GameEngine 处理
  });

  // 夜晚偷看骰子
  socket.on(SocketEvents.GAME_NIGHT_PEEK, (data: { targetPlayerId: string }) => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { room } = result;
    const engine = gameEngines.get(room.code);
    if (engine) {
      engine.handlePeek(socket.id, data.targetPlayerId);
    }
  });

  // 偷奶酪
  socket.on('night:steal', () => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { room } = result;
    const engine = gameEngines.get(room.code);
    if (engine) {
      engine.handleSteal(socket.id);
    }
  });

  // 跳过讨论
  socket.on(SocketEvents.GAME_DAY_SKIP, () => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { room } = result;
    const engine = gameEngines.get(room.code);
    if (engine) {
      engine.handleSkipDiscussion(socket.id);
    }
  });

  // 聊天消息
  socket.on(SocketEvents.GAME_CHAT, (data: { message: string }) => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { player, room } = result;

    if (room.phase !== GamePhase.DAY) return;

    if (!data.message || data.message.trim().length === 0) return;
    if (data.message.length > 500) return;

    io.to(room.code).emit(SocketEvents.GAME_CHAT, {
      playerId: player.id,
      playerNickname: player.nickname,
      message: data.message.trim(),
      timestamp: Date.now(),
    });
  });

  // 投票
  socket.on(SocketEvents.GAME_VOTE, (data: { targetPlayerId: string }) => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { room } = result;
    const engine = gameEngines.get(room.code);
    if (engine) {
      engine.handleVote(socket.id, data.targetPlayerId);
    }
  });

  // 再来一局
  socket.on(SocketEvents.GAME_RESTART, () => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { player, room } = result;
    if (!player.isHost) return;

    const engine = gameEngines.get(room.code);
    if (engine) {
      engine.reset();
      engine.start();
    }
  });

  // 语音信令中继
  socket.on(SocketEvents.VOICE_SIGNAL, (data: { to: string; signal: any }) => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { player } = result;

    // 转发信令数据给目标玩家
    io.to(data.to).emit(SocketEvents.VOICE_SIGNAL, {
      from: player.id,
      signal: data.signal,
    });
  });
}

export function registerGameEngine(roomCode: string, engine: any): void {
  gameEngines.set(roomCode, engine);
}

export function unregisterGameEngine(roomCode: string): void {
  gameEngines.delete(roomCode);
}
