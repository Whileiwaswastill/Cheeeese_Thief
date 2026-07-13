// Socket.io 单例服务 —— 默认同源连接，单端口部署无需配置
import { io, Socket } from 'socket.io-client';
import { getDefaultServerUrl } from './serverUrl';

let socket: Socket | null = null;
const currentUrl = getDefaultServerUrl();

function createSocket(url: string): Socket {
  const isLocal =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  return io(url, {
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
    // 内网穿透隧道 WebSocket 不稳定，远程访问时强制 polling 避免反复断连
    ...(!isLocal ? { transports: ['polling'], upgrade: false } : {}),
  });
}

export function getServerUrl(): string {
  return currentUrl;
}

export function getSocket(): Socket {
  if (!socket) {
    socket = createSocket(currentUrl);
  }
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
