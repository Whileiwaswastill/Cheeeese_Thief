# 🧀 奶酪大盗 (Cheese Thief)

线上联机桌游派对！4-5 人骰子机制身份推理游戏，10 分钟一局，无玩家出局。

## 🎮 游戏简介

《奶酪大盗》是一款轻量狼人杀平替桌游。玩家秘密获得身份后摇骰子，夜晚按骰子点数依次睁眼执行行动，白天通过语音辩论推理出谁是奶酪大盗并投票。

- **人数**: 4-5 人（MVP 版本）
- **时长**: 5-10 分钟
- **类型**: 骰子机制身份推理 / 嘴炮派对

### 角色

| 角色 | 人数 | 目标 |
|------|------|------|
| 🧀 奶酪大盗 | 1 | 不被投票出局 |
| 🐭 贪睡鼠 | 3-4 | 投票抓住奶酪大盗 |

## 🚀 快速开始

### 一键联机（推荐，只需开一个隧道）

适合樱花内网穿透、ngrok 等场景，**只需映射本地 3001 端口**。

```powershell
# 1. 安装依赖（首次）
cd c:\Users\Administrator\Desktop\Cheese_Thief\Cheese_Thief
npm.cmd install
cd server; npm.cmd install
cd ..\client; npm.cmd install
cd ..

# 2. 构建并启动（前端+后端合一，单端口 3001）
npm.cmd run serve

# 3. 樱花穿透映射本地 3001 → 获得公网地址
# 4. 浏览器打开穿透地址，创建房间，复制邀请链接发给朋友
```

朋友打开邀请链接即可加入，**无需填写服务器地址**。

### 本地开发

前后端分离热更新，适合改代码：

```powershell
npm.cmd run dev
# 浏览器打开 http://localhost:5173
```

### 内网穿透步骤（樱花示例）

1. 执行 `npm.cmd run serve` 启动游戏
2. 樱花面板编辑隧道：
   - **本地端口**：3001
   - **隧道类型**：HTTP（不是 TCP）
   - **自动 HTTPS**：选「自动」或「启用」（国内节点网页流量必须开）
3. **重启 frpc 启动器**（改完必须重启，否则 HTTPS 不生效）
4. 复制樱花面板里提供的 **HTTPS 连接地址**（不要自己把 `http://` 改成 `https://`）
5. 用该 HTTPS 地址打开游戏，创建房间 → 复制邀请链接 → 发给朋友

> 本地服务仍跑在 `http://localhost:3001`，樱花在公网侧套 HTTPS，本地无需配证书。

**常见报错对照：**

| 报错 | 原因 | 解决 |
|------|------|------|
| `501` + 禁止 HTTP 访问 | 用了 `http://` 公网地址 | 开启自动 HTTPS，用面板里的 HTTPS 地址 |
| `ERR_SSL_PROTOCOL_ERROR` | HTTPS 未真正生效（未重启 frpc，或地址不对） | 确认自动 HTTPS 已开启 → 重启 frpc → 用面板 HTTPS 链接 |
| `EADDRINUSE` | 3001 端口被占用 | `taskkill /PID <进程号> /F` 后重新 `npm.cmd run serve` |

### 部署

**前端 (Vercel)**:
1. Fork/推送此仓库到 GitHub
2. 在 Vercel 中导入项目
3. 设置 Root Directory 为 `client`
4. 部署！

**后端 (Railway)**:
1. 在 Railway 中导入项目
2. 设置 Root Directory 为 `server`
3. 设置环境变量 `CORS_ORIGIN` 为 Vercel 域名
4. 部署！

## 🛠️ 技术栈

| 层 | 技术 |
|---|---|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion |
| 状态管理 | Zustand |
| 实时通信 | Socket.io v4 |
| 语音 | WebRTC (PeerJS Mesh) |
| 后端 | Node.js + Express + TypeScript |
| 部署 | Vercel (前端) + Railway (后端) |

## 📁 项目结构

```
Cheese_Thief/
├── shared/          # 共享类型定义
├── server/          # 游戏服务器（Node.js + Socket.io）
│   └── src/
│       ├── engine/  # 游戏逻辑引擎
│       ├── rooms/   # 房间管理
│       └── socket/  # 事件处理器
└── client/          # 前端应用（React + Vite）
    └── src/
        ├── components/
        │   ├── lobby/   # 大厅（创建/加入房间）
        │   ├── game/    # 游戏界面
        │   ├── voice/   # 语音控制
        │   └── ui/      # 通用 UI 组件
        ├── hooks/       # 自定义 Hooks
        └── store/       # Zustand 状态管理
```

## 🎯 后续计划

- [ ] 6-8 人扩展（加入背锅鼠 + 帮凶）
- [ ] 游戏历史记录
- [ ] 更丰富的卡通动画和音效
- [ ] 移动端适配优化

---

🧀 祝你的奶酪永远不会被偷走！
