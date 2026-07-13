import { Server, Socket } from 'socket.io';
import { RoomManager, sanitizePlayer } from '../rooms/RoomManager';

export function setupConnectionHandler(
  io: Server,
  socket: Socket,
  roomManager: RoomManager
): void {
  // 重连处理
  socket.on('reconnect:attempt', (data: { roomCode: string; playerId: string }) => {
    const room = roomManager.updatePlayerSocket(data.playerId, socket.id, io);
    if (room) {
      socket.emit('reconnect:success', {
        roomCode: room.code,
        players: room.players.map(sanitizePlayer),
        phase: room.phase,
      });
      console.log(`[重连] 玩家 ${data.playerId} 重新加入房间 ${room.code}`);
    } else {
      socket.emit('reconnect:failed', { message: '房间不存在或已结束' });
    }
  });
}
