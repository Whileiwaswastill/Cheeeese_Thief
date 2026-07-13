import { Server, Socket } from 'socket.io';
import { RoomManager, sanitizePlayer } from '../rooms/RoomManager';
import { SocketEvents, ErrorCode, normalizeGameSettings, GamePhase, GameSettings } from '../../../shared/types';
import { GameEngine } from '../engine/GameEngine';

export function setupLobbyHandlers(
  io: Server,
  socket: Socket,
  roomManager: RoomManager
): void {
  // 创建房间
  socket.on(SocketEvents.LOBBY_CREATE, (data: { nickname: string; playerCount: 4 | 5 }) => {
    if (!data.nickname || !data.playerCount) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.INVALID_ACTION,
        message: '请输入昵称',
      });
      return;
    }

    const trimmedNickname = data.nickname.trim();
    if (trimmedNickname.length === 0 || trimmedNickname.length > 12) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.INVALID_ACTION,
        message: '昵称长度需在1-12个字符之间',
      });
      return;
    }

    if (![4, 5].includes(data.playerCount)) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.INVALID_ACTION,
        message: '人数需为4或5人',
      });
      return;
    }

    const result = roomManager.createRoom(socket.id, {
      nickname: trimmedNickname,
      playerCount: data.playerCount,
    }, io);

    if ('error' in result) {
      socket.emit(SocketEvents.LOBBY_ERROR, { code: result.error, message: '创建房间失败' });
      return;
    }

    // 告知创建者房间号+玩家ID
    socket.emit(SocketEvents.LOBBY_CREATED, {
      roomCode: result.roomCode,
      playerId: result.playerId,
    });

    // 同时发送玩家列表（让房主看到自己）
    const room = roomManager.getRoom(result.roomCode);
    if (room) {
      socket.emit(SocketEvents.LOBBY_JOINED, {
        roomCode: result.roomCode,
        playerId: result.playerId,
        players: room.players.map(sanitizePlayer),
        playerCount: room.playerCount,
        settings: room.settings,
      });
    }
  });

  // 加入房间
  socket.on(SocketEvents.LOBBY_JOIN, (data: { roomCode: string; nickname: string }) => {
    if (!data.roomCode || !data.nickname) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.INVALID_ACTION,
        message: '请输入房间号和昵称',
      });
      return;
    }

    const trimmedCode = data.roomCode.trim().toUpperCase();
    const trimmedNickname = data.nickname.trim();

    if (trimmedNickname.length === 0 || trimmedNickname.length > 12) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.INVALID_ACTION,
        message: '昵称长度需在1-12个字符之间',
      });
      return;
    }

    const result = roomManager.joinRoom(socket.id, {
      roomCode: trimmedCode,
      nickname: trimmedNickname,
    }, io);

    if ('error' in result) {
      const messages: Record<string, string> = {
        [ErrorCode.ROOM_NOT_FOUND]: '房间不存在',
        [ErrorCode.ROOM_FULL]: '房间已满',
        [ErrorCode.GAME_ALREADY_STARTED]: '游戏已开始，无法加入',
        [ErrorCode.NICKNAME_TAKEN]: '昵称已被使用，请换一个',
      };
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: result.error,
        message: messages[result.error] || '加入失败',
      });
      return;
    }

    socket.emit(SocketEvents.LOBBY_JOINED, {
      roomCode: result.room.code,
      playerId: result.playerId,
      players: result.room.players.map(sanitizePlayer),
      playerCount: result.room.playerCount,
      settings: result.room.settings,
    });

    // 广播更新玩家列表给其他人
    socket.to(result.room.code).emit(SocketEvents.LOBBY_JOINED, {
      players: result.room.players.map(sanitizePlayer),
      settings: result.room.settings,
    });
  });

  // 房主更新游戏设置
  socket.on(SocketEvents.LOBBY_SETTINGS_UPDATE, (data: { settings?: Partial<GameSettings> }) => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { player, room } = result;

    if (!player.isHost) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.NOT_HOST,
        message: '只有房主可以修改设置',
      });
      return;
    }

    if (room.phase !== GamePhase.LOBBY) return;

    const normalized = normalizeGameSettings(data.settings);
    if (!normalized) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.INVALID_ACTION,
        message: '游戏设置无效',
      });
      return;
    }

    room.settings = normalized;
    io.to(room.code).emit(SocketEvents.LOBBY_SETTINGS_UPDATE, { settings: normalized });
  });

  // 开始游戏
  socket.on(SocketEvents.LOBBY_START, (data?: { settings?: Partial<GameSettings> }) => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { player, room } = result;

    if (!player.isHost) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.NOT_HOST,
        message: '只有房主可以开始游戏',
      });
      return;
    }

    if (room.players.filter((p) => p.isConnected).length < room.playerCount) {
      socket.emit(SocketEvents.LOBBY_ERROR, {
        code: ErrorCode.NOT_ENOUGH_PLAYERS,
        message: `需要${room.playerCount}名玩家才能开始`,
      });
      return;
    }

    if (data?.settings) {
      const normalized = normalizeGameSettings(data.settings);
      if (!normalized) {
        socket.emit(SocketEvents.LOBBY_ERROR, {
          code: ErrorCode.INVALID_ACTION,
          message: '游戏设置无效',
        });
        return;
      }
      room.settings = normalized;
    }

    console.log(
      `[游戏] 房间 ${room.code} 开始游戏 (夜晚${room.settings.nightWakeDuration}s / 讨论${room.settings.dayDiscussionDuration}s)`
    );
    const engine = new GameEngine(room, io);
    engine.start();
  });

  // 离开房间
  socket.on('room:leave', () => {
    const result = roomManager.getPlayer(socket.id);
    if (!result) return;

    const { player, room } = result;
    room.players = room.players.filter((p) => p.id !== player.id);

    socket.leave(room.code);

    if (room.players.length === 0) {
      // 最后一人离开，删除房间
      roomManager['rooms'].delete(room.code);
      return;
    }

    if (room.hostId === player.id && room.players.length > 0) {
      room.hostId = room.players[0].id;
      room.players[0].isHost = true;
    }

    io.to(room.code).emit('lobby:player_left', {
      playerId: player.id,
      players: room.players.map(sanitizePlayer),
    });
  });
}
