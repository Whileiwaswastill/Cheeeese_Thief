import { v4 as uuidv4 } from 'uuid';
import { Server } from 'socket.io';
import {
  Room,
  Player,
  GamePhase,
  NightSubPhase,
  LobbyCreatePayload,
  LobbyJoinPayload,
  ErrorCode,
  DEFAULT_GAME_SETTINGS,
} from '../../../shared/types';

export class RoomManager {
  private rooms: Map<string, Room> = new Map();
  private playerRooms: Map<string, string> = new Map(); // socketId → roomCode

  /**
   * 生成6位数字房间号（排除0和1，避免混淆）
   */
  generateRoomCode(): string {
    const CHARS = '23456789';
    const existingCodes = new Set(this.rooms.keys());

    let code: string;
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += CHARS[Math.floor(Math.random() * CHARS.length)];
      }
    } while (existingCodes.has(code));

    return code;
  }

  /**
   * 创建房间
   */
  createRoom(
    socketId: string,
    data: LobbyCreatePayload,
    io: Server
  ): { roomCode: string; playerId: string } | { error: ErrorCode } {
    const playerId = uuidv4();
    const roomCode = this.generateRoomCode();

    const host: Player = {
      id: playerId,
      nickname: data.nickname,
      socketId,
      isHost: true,
      isConnected: true,
    };

    const room: Room = {
      code: roomCode,
      players: [host],
      playerCount: data.playerCount,
      hostId: playerId,
      phase: GamePhase.LOBBY,
      nightSubPhase: NightSubPhase.IDLE,
      currentCallNumber: 0,
      cheeseOwnerId: null,
      settings: { ...DEFAULT_GAME_SETTINGS },
      createdAt: Date.now(),
    };

    this.rooms.set(roomCode, room);
    this.playerRooms.set(socketId, roomCode);

    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      socket.join(roomCode);
    }

    console.log(`[房间] 创建房间 ${roomCode}，房主: ${data.nickname}`);
    return { roomCode, playerId };
  }

  /**
   * 加入房间
   */
  joinRoom(
    socketId: string,
    data: LobbyJoinPayload,
    io: Server
  ): { playerId: string; room: Room } | { error: ErrorCode } {
    const room = this.rooms.get(data.roomCode);

    if (!room) {
      return { error: ErrorCode.ROOM_NOT_FOUND };
    }

    if (room.phase !== GamePhase.LOBBY) {
      return { error: ErrorCode.GAME_ALREADY_STARTED };
    }

    if (room.players.length >= room.playerCount) {
      return { error: ErrorCode.ROOM_FULL };
    }

    // 检查昵称重复
    if (room.players.some((p) => p.nickname === data.nickname)) {
      return { error: ErrorCode.NICKNAME_TAKEN };
    }

    const playerId = uuidv4();
    const player: Player = {
      id: playerId,
      nickname: data.nickname,
      socketId,
      isHost: false,
      isConnected: true,
    };

    room.players.push(player);
    this.playerRooms.set(socketId, room.code);

    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      socket.join(room.code);
    }

    console.log(`[房间] ${data.nickname} 加入房间 ${room.code}`);
    return { playerId, room };
  }

  /**
   * 获取玩家所在的房间
   */
  getPlayerRoom(socketId: string): Room | null {
    const roomCode = this.playerRooms.get(socketId);
    if (!roomCode) return null;
    return this.rooms.get(roomCode) || null;
  }

  /**
   * 获取房间
   */
  getRoom(roomCode: string): Room | null {
    return this.rooms.get(roomCode) || null;
  }

  /**
   * 获取玩家
   */
  getPlayer(socketId: string): { player: Player; room: Room } | null {
    const room = this.getPlayerRoom(socketId);
    if (!room) return null;
    const player = room.players.find((p) => p.socketId === socketId);
    if (!player) return null;
    return { player, room };
  }

  /**
   * 处理断线
   */
  handleDisconnect(socketId: string, io: Server): void {
    const room = this.getPlayerRoom(socketId);
    if (!room) return;

    const player = room.players.find((p) => p.socketId === socketId);
    if (!player) return;

    player.isConnected = false;
    this.playerRooms.delete(socketId);

    console.log(`[断线] ${player.nickname} 从房间 ${room.code} 断开`);

    // 如果还在大厅阶段，直接移除
    if (room.phase === GamePhase.LOBBY) {
      room.players = room.players.filter((p) => p.id !== player.id);

      if (room.players.length === 0) {
        this.rooms.delete(room.code);
        console.log(`[房间] 房间 ${room.code} 已删除（无玩家）`);
        return;
      }

      // 如果房主离开，转移房主
      if (room.hostId === player.id && room.players.length > 0) {
        room.hostId = room.players[0].id;
        room.players[0].isHost = true;
      }

      io.to(room.code).emit('lobby:player_left', {
        playerId: player.id,
        players: room.players.map(sanitizePlayer),
      });
    }

    // 游戏中断线：标记为断开，60秒后如果没重连就移除
    // TODO: 实现游戏中断线处理
  }

  /**
   * 清理空闲房间
   */
  cleanupIdleRooms(): void {
    const now = Date.now();
    const idleTimeout = 10 * 60 * 1000; // 10分钟

    for (const [code, room] of this.rooms) {
      if (
        room.phase === GamePhase.LOBBY &&
        now - room.createdAt > idleTimeout
      ) {
        this.rooms.delete(code);
        console.log(`[清理] 删除空闲房间 ${code}`);
      }
    }
  }

  /**
   * 更新玩家 socketId（用于重连）
   */
  updatePlayerSocket(playerId: string, newSocketId: string, io: Server): Room | null {
    for (const room of this.rooms.values()) {
      const player = room.players.find((p) => p.id === playerId);
      if (player) {
        player.socketId = newSocketId;
        player.isConnected = true;
        this.playerRooms.set(newSocketId, room.code);

        const socket = io.sockets.sockets.get(newSocketId);
        if (socket) {
          socket.join(room.code);
        }
        return room;
      }
    }
    return null;
  }
}

/**
 * 返回给客户端的玩家信息（不含敏感数据）
 */
export function sanitizePlayer(player: Player): Omit<Player, 'socketId' | 'role' | 'diceValue' | 'voteTarget'> & {
  role?: undefined;
  diceValue?: undefined;
  voteTarget?: undefined;
} {
  return {
    id: player.id,
    nickname: player.nickname,
    isHost: player.isHost,
    isConnected: player.isConnected,
  };
}
