import path from 'path';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { ExpressPeerServer } from 'peer';
import { config, hasClientDist, clientDist } from './config';
import { RoomManager } from './rooms/RoomManager';
import { setupLobbyHandlers } from './socket/lobbyHandler';
import { setupGameHandlers } from './socket/gameHandler';
import { setupConnectionHandler } from './socket/connectionHandler';

const app = express();
const httpServer = createServer(app);

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// PeerJS 信令服务器
const peerServer = ExpressPeerServer(httpServer, {
  path: '/peerjs',
  allow_discovery: true,
});

app.use('/peerjs', peerServer);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

const io = new Server(httpServer, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST'],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

const roomManager = new RoomManager();

io.on('connection', (socket) => {
  console.log(`[连接] 玩家连接: ${socket.id}`);

  setupConnectionHandler(io, socket, roomManager);
  setupLobbyHandlers(io, socket, roomManager);
  setupGameHandlers(io, socket, roomManager);

  socket.on('disconnect', (reason) => {
    console.log(`[断开] 玩家断开: ${socket.id} (${reason})`);
    roomManager.handleDisconnect(socket.id, io);
  });
});

// 一体化部署：托管前端静态文件（单端口，适合内网穿透）
if (hasClientDist) {
  app.use(express.static(clientDist));
  // 排除 socket.io / peerjs，避免 SPA 回退路由干扰长连接
  app.get(/^\/(?!socket\.io|peerjs).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 定期清理空闲房间
setInterval(() => {
  roomManager.cleanupIdleRooms();
}, 60000);

httpServer.listen(config.port, () => {
  console.log(`🧀 奶酪大盗服务器已启动 → http://localhost:${config.port}`);
  if (hasClientDist) {
    console.log('📦 前端已集成，只需映射此端口即可联机');
  }
});

export { io, roomManager };
