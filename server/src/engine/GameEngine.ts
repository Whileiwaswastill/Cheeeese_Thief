import { Server } from 'socket.io';
import {
  Room,
  Player,
  GamePhase,
  NightSubPhase,
  Role,
  SocketEvents,
  DISCUSSION_SKIP_AFTER_SECONDS,
} from '../../../shared/types';
import { config } from '../config';
import { sanitizePlayer } from '../rooms/RoomManager';
import { registerGameEngine, unregisterGameEngine } from '../socket/gameHandler';

export class GameEngine {
  private room: Room;
  private io: Server;
  private diceMap: Map<string, number> = new Map();      // playerId → diceValue
  private peekedPlayers: Set<string> = new Set();          // 已经偷看过骰子的玩家
  private votes: Map<string, string> = new Map();           // voterId → targetId
  private cheeseStolen: boolean = false;
  private cheeseOwnerId: string | null = null;
  private phaseTimers: NodeJS.Timeout[] = [];
  private nightLoopRunning = false;
  private dayPhaseStartTime: number | null = null;

  constructor(room: Room, io: Server) {
    this.room = room;
    this.io = io;
    registerGameEngine(room.code, this);
  }

  // ==================== 主流程 ====================

  start(): void {
    this.room.phase = GamePhase.SETUP;
    this.assignRoles();
    this.generateDice();

    // 告知每位玩家其身份和骰子
    for (const player of this.room.players) {
      const socket = this.io.sockets.sockets.get(player.socketId || '');
      if (socket) {
        socket.emit(SocketEvents.GAME_SETUP, {
          role: player.role!,
          diceValue: this.diceMap.get(player.id)!,
          players: this.room.players.map(sanitizePlayer),
        });
      }
    }

    console.log(`[游戏] 房间 ${this.room.code} SETUP 完成`);

    // 延迟进入夜晚阶段（给玩家看身份+骰子的时间）
    setTimeout(() => {
      this.startNightPhase();
    }, 8000);
  }

  reset(): void {
    this.diceMap.clear();
    this.peekedPlayers.clear();
    this.votes.clear();
    this.cheeseStolen = false;
    this.cheeseOwnerId = null;
    this.clearTimers();
    this.nightLoopRunning = false;
    this.room.phase = GamePhase.LOBBY;
    this.room.nightSubPhase = NightSubPhase.IDLE;
    this.room.currentCallNumber = 0;

    // 清除所有玩家的游戏数据
    for (const player of this.room.players) {
      player.role = undefined;
      player.diceValue = undefined;
      player.voteTarget = null;
    }
  }

  // ==================== 角色分配 ====================

  private assignRoles(): void {
    const playerCount = this.room.players.length;
    const roles: Role[] = [];

    // MVP: 4-5人，1个大盗 + 其余贪睡鼠
    roles.push(Role.CHEESE_THIEF);
    for (let i = 1; i < playerCount; i++) {
      roles.push(Role.SLEEPY_MOUSE);
    }

    // Fisher-Yates 洗牌
    for (let i = roles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [roles[i], roles[j]] = [roles[j], roles[i]];
    }

    // 分配角色
    this.room.players.forEach((player, index) => {
      player.role = roles[index];
    });

    console.log(`[角色] ${this.room.code}: ${this.room.players.map(p => `${p.nickname}=${p.role}`).join(', ')}`);
  }

  // ==================== 骰子生成 ====================

  private generateDice(): void {
    for (const player of this.room.players) {
      const diceValue = Math.floor(Math.random() * 6) + 1;
      this.diceMap.set(player.id, diceValue);
      player.diceValue = diceValue;
    }

    console.log(`[骰子] ${this.room.code}: ${Array.from(this.diceMap.entries()).map(([id, v]) => {
      const p = this.room.players.find(pl => pl.id === id);
      return `${p?.nickname}=${v}`;
    }).join(', ')}`);
  }

  // ==================== 夜晚阶段 ====================

  private async startNightPhase(): Promise<void> {
    this.room.phase = GamePhase.NIGHT;
    this.room.nightSubPhase = NightSubPhase.IDLE;
    this.cheeseStolen = false;

    // 告知所有人夜晚开始
    this.io.to(this.room.code).emit(SocketEvents.GAME_NIGHT_START);

    // 关闭语音（夜晚静音）
    this.io.to(this.room.code).emit('voice:disable');

    this.nightLoopRunning = true;

    // 依次叫号 1→6
    for (let n = 1; n <= 6 && this.nightLoopRunning; n++) {
      await this.callNumber(n);
    }

    if (this.nightLoopRunning) {
      this.endNightPhase();
    }
  }

  private callNumber(number: number): Promise<void> {
    return new Promise((resolve) => {
      this.room.nightSubPhase = NightSubPhase.CALLING;
      this.room.currentCallNumber = number;

      const awakePlayerIds = this.getAwakePlayers(number);

      // 广播叫号
      this.io.to(this.room.code).emit(SocketEvents.GAME_NIGHT_CALL, {
        number,
        awakePlayerIds,
      });

      // 仅给本轮应醒来的玩家发送详细信息
      for (const playerId of awakePlayerIds) {
        const player = this.room.players.find((p) => p.id === playerId);
        if (!player) continue;

        const socket = this.io.sockets.sockets.get(player.socketId || '');
        if (!socket) continue;

        const otherAwake = awakePlayerIds.filter((id) => id !== player.id);
        const canPeek =
          player.role === Role.SLEEPY_MOUSE &&
          otherAwake.length === 0 &&
          !this.peekedPlayers.has(player.id);
        const isCheeseThief = player.role === Role.CHEESE_THIEF;

        socket.emit(SocketEvents.GAME_NIGHT_WAKE_UP, {
          awakePlayerIds,
          awakePlayerNicknames: otherAwake.map(
            (id) => this.room.players.find((p) => p.id === id)?.nickname || '未知'
          ),
          canPeek,
          isCheeseThief,
        });
      }

      // 大盗睁眼时自动偷奶酪（延迟1.5秒给动画时间）
      const thiefPlayer = this.room.players.find(
        (p) => p.role === Role.CHEESE_THIEF && awakePlayerIds.includes(p.id)
      );

      if (thiefPlayer && !this.cheeseStolen) {
        setTimeout(() => {
          if (!this.cheeseStolen) {
            this.cheeseStolen = true;
            this.cheeseOwnerId = thiefPlayer.id;
            this.io.to(this.room.code).emit(SocketEvents.GAME_NIGHT_STEAL_CHEESE, {
              playerId: thiefPlayer.id,
              playerNickname: thiefPlayer.nickname,
            });
            console.log(`[夜晚] 🧀 ${thiefPlayer.nickname} 偷走了奶酪！(点数${number})`);
          }
        }, 1500);
      }

      // 5秒后关闭本轮
      setTimeout(() => {
        this.room.nightSubPhase = NightSubPhase.BETWEEN_CALLS;
        resolve();
      }, this.room.settings.nightWakeDuration * 1000);
    });
  }

  private getAwakePlayers(number: number): string[] {
    return Array.from(this.diceMap.entries())
      .filter(([_, value]) => value === number)
      .map(([playerId]) => playerId);
  }

  private endNightPhase(): void {
    this.room.nightSubPhase = NightSubPhase.FINISHED;
    this.io.to(this.room.code).emit(SocketEvents.GAME_NIGHT_END);

    console.log(`[夜晚] 房间 ${this.room.code} 夜晚结束`);

    // 进入白天
    setTimeout(() => {
      this.startDayPhase();
    }, 2000);
  }

  // ==================== 偷看处理 ====================

  handlePeek(socketId: string, targetPlayerId: string): void {
    const player = this.room.players.find((p) => p.socketId === socketId);
    if (!player) return;

    // 验证
    if (player.role !== Role.SLEEPY_MOUSE) return;
    if (this.peekedPlayers.has(player.id)) return;

    const awakePlayerIds = this.getAwakePlayers(this.room.currentCallNumber);
    if (!awakePlayerIds.includes(player.id)) return;
    if (awakePlayerIds.length > 1) return; // 必须单独醒

    const targetPlayer = this.room.players.find((p) => p.id === targetPlayerId);
    if (!targetPlayer || targetPlayer.id === player.id) return;

    // 不能偷看自己
    const targetDiceValue = this.diceMap.get(targetPlayerId);
    if (targetDiceValue === undefined) return;

    this.peekedPlayers.add(player.id);

    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.emit(SocketEvents.GAME_NIGHT_PEEK_RESULT, {
        targetPlayerId,
        targetDiceValue,
      });
    }

    console.log(`[夜晚] ${player.nickname} 偷看了 ${targetPlayer.nickname} 的骰子: ${targetDiceValue}`);
  }

  // ==================== 偷奶酪处理 ====================

  handleSteal(socketId: string): void {
    const player = this.room.players.find((p) => p.socketId === socketId);
    if (!player || player.role !== Role.CHEESE_THIEF) return;
    if (this.cheeseStolen) return;

    const awakePlayerIds = this.getAwakePlayers(this.room.currentCallNumber);
    if (!awakePlayerIds.includes(player.id)) return;

    this.cheeseStolen = true;
    this.cheeseOwnerId = player.id;

    this.io.to(this.room.code).emit(SocketEvents.GAME_NIGHT_STEAL_CHEESE, {
      playerId: player.id,
      playerNickname: player.nickname,
    });

    console.log(`[夜晚] 🧀 ${player.nickname} 手动偷走了奶酪！`);
  }

  // ==================== 白天阶段 ====================

  private startDayPhase(): void {
    this.room.phase = GamePhase.DAY;
    this.dayPhaseStartTime = Date.now();

    const duration = this.room.settings.dayDiscussionDuration;

    // 开启语音
    this.io.to(this.room.code).emit('voice:enable');
    this.io.to(this.room.code).emit(SocketEvents.GAME_DAY_START, {
      duration,
    });

    console.log(`[白天] 房间 ${this.room.code} 讨论开始 (${duration}s)`);

    // 倒计时后进入投票
    const timer = setTimeout(() => {
      this.startVotePhase();
    }, duration * 1000);
    this.phaseTimers.push(timer);
  }

  handleSkipDiscussion(socketId: string): void {
    if (this.room.phase !== GamePhase.DAY) return;
    if (!this.dayPhaseStartTime) return;
    if (Date.now() - this.dayPhaseStartTime < DISCUSSION_SKIP_AFTER_SECONDS * 1000) return;

    console.log(`[白天] 房间 ${this.room.code} 讨论被跳过`);
    this.clearTimers();
    this.startVotePhase();
  }

  // ==================== 投票阶段 ====================

  private startVotePhase(): void {
    this.room.phase = GamePhase.VOTE;
    this.votes.clear();

    for (const player of this.room.players) {
      player.voteTarget = null;
    }

    this.io.to(this.room.code).emit(SocketEvents.GAME_VOTE_START, {
      duration: config.voteDuration,
    });

    console.log(`[投票] 房间 ${this.room.code} 投票开始`);

    const timer = setTimeout(() => {
      this.tallyVotes();
    }, config.voteDuration * 1000);
    this.phaseTimers.push(timer);
  }

  handleVote(socketId: string, targetPlayerId: string): void {
    const player = this.room.players.find((p) => p.socketId === socketId);
    if (!player) return;
    if (this.room.phase !== GamePhase.VOTE) return;

    // 不能投自己
    if (player.id === targetPlayerId) return;

    const targetExists = this.room.players.some((p) => p.id === targetPlayerId);
    if (!targetExists) return;

    this.votes.set(player.id, targetPlayerId);
    player.voteTarget = targetPlayerId;

    // 通知投票进度
    this.io.to(this.room.code).emit('vote:update', {
      votedCount: this.votes.size,
      totalCount: this.room.players.length,
    });

    // 所有人投票后立即结算
    if (this.votes.size >= this.room.players.length) {
      this.clearTimers();
      this.tallyVotes();
    }
  }

  // ==================== 结算 ====================

  private tallyVotes(): void {
    // 统计票数
    const voteCount: Map<string, number> = new Map();
    for (const [_, targetId] of this.votes) {
      voteCount.set(targetId, (voteCount.get(targetId) || 0) + 1);
    }

    // 找最高票
    let maxVotes = 0;
    let winnerId: string | null = null;
    let isTie = false;

    for (const [playerId, count] of voteCount) {
      if (count > maxVotes) {
        maxVotes = count;
        winnerId = playerId;
        isTie = false;
      } else if (count === maxVotes) {
        isTie = true;
      }
    }

    // 构建投票详情
    const voteMap: Record<string, string[]> = {};
    for (const [voterId, targetId] of this.votes) {
      if (!voteMap[targetId]) voteMap[targetId] = [];
      voteMap[targetId].push(voterId);
    }

    const winnerNickname = winnerId
      ? this.room.players.find((p) => p.id === winnerId)?.nickname || '未知'
      : null;

    this.io.to(this.room.code).emit(SocketEvents.GAME_VOTE_RESULT, {
      votes: voteMap,
      winnerId: isTie ? null : winnerId,
      winnerNickname: isTie ? null : winnerNickname,
      isTie,
    });

    console.log(`[投票结果] ${this.room.code}: winner=${winnerNickname}, isTie=${isTie}`);

    // 延迟揭晓结果
    setTimeout(() => {
      this.revealResult(winnerId, isTie);
    }, 8000);
  }

  private revealResult(winnerId: string | null, isTie: boolean): void {
    this.room.phase = GamePhase.RESULT;

    const thief = this.room.players.find((p) => p.role === Role.CHEESE_THIEF);
    let gameWinner: 'good' | 'thief';

    if (isTie || !winnerId) {
      // 平局，大盗赢
      gameWinner = 'thief';
    } else if (winnerId === thief?.id) {
      // 抓到小偷
      gameWinner = 'good';
    } else {
      // 抓错人
      gameWinner = 'thief';
    }

    this.io.to(this.room.code).emit(SocketEvents.GAME_RESULT, {
      winner: gameWinner,
      players: this.room.players.map((p) => ({
        id: p.id,
        nickname: p.nickname,
        role: p.role!,
        diceValue: this.diceMap.get(p.id)!,
      })),
      cheeseThiefId: thief?.id || '',
    });

    console.log(`[游戏结束] ${this.room.code}: ${gameWinner === 'good' ? '好人胜利！' : '大盗胜利！'}`);
  }

  // ==================== 工具方法 ====================

  private clearTimers(): void {
    for (const timer of this.phaseTimers) {
      clearTimeout(timer);
    }
    this.phaseTimers = [];
  }

  destroy(): void {
    this.clearTimers();
    this.nightLoopRunning = false;
    unregisterGameEngine(this.room.code);
  }
}
