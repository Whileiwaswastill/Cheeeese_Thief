import path from 'path';
import fs from 'fs';

const clientDistPath = path.resolve(process.cwd(), '../client/dist');
export const hasClientDist = fs.existsSync(path.join(clientDistPath, 'index.html'));
export const clientDist = clientDistPath;

function parseCorsOrigin(value: string | undefined): string | string[] | boolean {
  if (!value) {
    // 一体化部署时自动适配任意穿透域名
    return hasClientDist ? true : 'http://localhost:5173';
  }
  if (value === '*') return true;
  if (value.includes(',')) {
    return value.split(',').map((o) => o.trim()).filter(Boolean);
  }
  return value;
}

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  corsOrigin: parseCorsOrigin(process.env.CORS_ORIGIN),
  // 夜晚每个点数睁眼时间（秒）
  nightWakeDuration: 5,
  // 两次叫号间隔（秒）
  nightBetweenDuration: 2,
  // 白天讨论时间（秒）
  dayDiscussionDuration: 120,
  // 投票时间（秒）
  voteDuration: 30,
  // 房间号长度
  roomCodeLength: 6,
};
