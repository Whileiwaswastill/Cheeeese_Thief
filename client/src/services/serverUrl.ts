/** 获取默认服务器地址（同源部署，自动适配穿透域名） */
export function getDefaultServerUrl(): string {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://localhost:3001';
}

/** 规范化服务器地址 */
export function normalizeServerUrl(url: string): string {
  let normalized = url.trim();
  if (!normalized) return getDefaultServerUrl();
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `http://${normalized}`;
  }
  return normalized.replace(/\/+$/, '');
}

/** 从服务器地址解析 PeerJS 连接参数 */
export function parsePeerConfig(serverUrl: string) {
  const url = new URL(normalizeServerUrl(serverUrl));
  const isSecure = url.protocol === 'https:';
  const defaultPort = isSecure ? 443 : 80;
  const port = url.port ? parseInt(url.port, 10) : defaultPort;

  return {
    host: url.hostname,
    port,
    secure: isSecure,
    path: '/peerjs',
  };
}

/** 生成邀请链接 */
export function buildInviteLink(roomCode: string): string {
  return `${window.location.origin}/room/${roomCode}`;
}
