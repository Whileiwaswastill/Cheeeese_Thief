import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { getSocket } from '../../services/socket';
import { buildInviteLink } from '../../services/serverUrl';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { PlayerAvatar } from '../ui/PlayerAvatar';
import { SocketEvents, GAME_SETTINGS_LIMITS } from '../../types/game';
import { CONSTANTS } from '../../utils/constants';

export function RoomWaiting() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const {
    nickname,
    players,
    playerCount,
    isHost,
    connected,
    playerId,
    roomCode: storedRoomCode,
    setRoomCode,
    setNickname,
    gameSettings,
    setGameSettings,
  } = useGameStore();

  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [error, setError] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinNickname, setJoinNickname] = useState(nickname);

  useEffect(() => {
    if (roomCode && !storedRoomCode) {
      setRoomCode(roomCode);
    }
  }, [roomCode, storedRoomCode, setRoomCode]);

  const displayCode = storedRoomCode || roomCode || '------';

  const handleCopy = (text: string, type: 'code' | 'link') => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const handleCopyCode = () => handleCopy(displayCode, 'code');
  const handleCopyLink = () => handleCopy(buildInviteLink(displayCode), 'link');

  const handleJoinFromLink = () => {
    if (!joinNickname.trim()) {
      setError('请输入昵称');
      return;
    }
    setJoinLoading(true);
    setError('');
    setNickname(joinNickname.trim());

    const socket = getSocket();
    if (!socket.connected) {
      setError('正在连接服务器，请稍后...');
      setJoinLoading(false);
      return;
    }

    socket.emit(SocketEvents.LOBBY_JOIN, {
      roomCode: displayCode,
      nickname: joinNickname.trim(),
    });

    socket.once(SocketEvents.LOBBY_JOINED, () => {
      setJoinLoading(false);
    });

    socket.once(SocketEvents.LOBBY_ERROR, (data: { message: string }) => {
      setError(data.message);
      setJoinLoading(false);
    });

    setTimeout(() => {
      setJoinLoading(false);
      setError('加入超时，请重试');
    }, 10000);
  };

  const handleStart = () => {
    const socket = getSocket();
    if (!socket) return;

    setError('');
    socket.emit(SocketEvents.LOBBY_START, { settings: gameSettings });

    socket.once(SocketEvents.LOBBY_ERROR, (data: { message: string }) => {
      setError(data.message);
    });

    socket.once(SocketEvents.GAME_SETUP, () => {
      navigate(`/game/${displayCode}`);
    });
  };

  const handleSettingsChange = (
    key: 'nightWakeDuration' | 'dayDiscussionDuration',
    value: number
  ) => {
    const nextSettings = { ...gameSettings, [key]: value };
    setGameSettings(nextSettings);

    const socket = getSocket();
    if (!socket || !isHost) return;

    socket.emit(SocketEvents.LOBBY_SETTINGS_UPDATE, { settings: nextSettings });
  };

  const handleLeave = () => {
    const socket = getSocket();
    if (socket) {
      socket.emit('room:leave');
    }
    navigate('/');
  };

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onSetup = () => {
      navigate(`/game/${displayCode}`);
    };

    socket.on(SocketEvents.GAME_SETUP, onSetup);
    return () => {
      socket.off(SocketEvents.GAME_SETUP, onSetup);
    };
  }, [displayCode, navigate]);

  if (!playerId) {
    return (
      <div className="page-container">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card-cheese w-full max-w-sm"
        >
          <h2 className="text-2xl font-bold text-mouse-800 text-center mb-2">🚪 加入房间</h2>
          <p className="text-center text-mouse-500 mb-4">
            房间号 <span className="font-black text-mouse-800">{displayCode}</span>
          </p>

          <div className="flex flex-col gap-4">
            <Input
              label="你的昵称"
              placeholder="输入昵称..."
              value={joinNickname}
              onChange={(e) => setJoinNickname(e.target.value)}
              maxLength={12}
            />

            {error && (
              <p className="text-thief-500 text-sm font-semibold text-center">{error}</p>
            )}

            <Button onClick={handleJoinFromLink} variant="primary" loading={joinLoading}>
              加入房间
            </Button>
            <Button onClick={() => navigate('/')} variant="secondary">
              ← 返回首页
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card-cheese w-full max-w-lg"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-mouse-800">🏠 等待大厅</h2>
          <div className={`chip ${connected ? 'bg-green-100 text-green-700' : 'bg-thief-100 text-thief-600'}`}>
            {connected ? '🟢 已连接' : '🔴 连接中...'}
          </div>
        </div>

        <div className="bg-cheese-100 rounded-2xl p-4 mb-6 text-center">
          <p className="text-sm text-mouse-500 mb-2 font-semibold">房间号</p>
          <div className="flex items-center justify-center gap-2 mb-3">
            {displayCode.split('').map((ch, i) => (
              <span
                key={i}
                className="inline-block w-10 h-14 bg-white rounded-xl border-2 border-cheese-400
                           text-2xl font-black text-mouse-800 flex items-center justify-center
                           shadow-sm"
                style={{ fontFamily: 'Fredoka One, monospace' }}
              >
                {ch}
              </span>
            ))}
          </div>
          <div className="flex gap-2 justify-center">
            <button
              onClick={handleCopyCode}
              className="text-sm px-4 py-1.5 bg-white rounded-xl border border-cheese-300
                         hover:bg-cheese-100 transition-colors font-semibold text-mouse-600"
            >
              {copied === 'code' ? '✅ 已复制' : '📋 复制房间号'}
            </button>
            <button
              onClick={handleCopyLink}
              className="text-sm px-4 py-1.5 bg-white rounded-xl border border-cheese-300
                         hover:bg-cheese-100 transition-colors font-semibold text-mouse-600"
            >
              {copied === 'link' ? '✅ 已复制' : '📤 复制邀请链接'}
            </button>
          </div>
        </div>

        <div className="mb-6 bg-cheese-50 rounded-2xl p-4">
          <p className="text-sm text-mouse-500 mb-4 font-semibold">⚙️ 游戏设置</p>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-mouse-700">
                  夜晚每个点数时长
                </label>
                <span className="text-sm font-black text-mouse-800">
                  {gameSettings.nightWakeDuration} 秒
                </span>
              </div>
              {isHost ? (
                <input
                  type="range"
                  min={GAME_SETTINGS_LIMITS.nightWakeDuration.min}
                  max={GAME_SETTINGS_LIMITS.nightWakeDuration.max}
                  value={gameSettings.nightWakeDuration}
                  onChange={(e) =>
                    handleSettingsChange('nightWakeDuration', Number(e.target.value))
                  }
                  className="w-full accent-cheese-500"
                />
              ) : (
                <p className="text-xs text-mouse-400">由房主设置</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-mouse-700">
                  白天讨论时长
                </label>
                <span className="text-sm font-black text-mouse-800">
                  {Math.floor(gameSettings.dayDiscussionDuration / 60)} 分{' '}
                  {gameSettings.dayDiscussionDuration % 60} 秒
                </span>
              </div>
              {isHost ? (
                <input
                  type="range"
                  min={GAME_SETTINGS_LIMITS.dayDiscussionDuration.min}
                  max={GAME_SETTINGS_LIMITS.dayDiscussionDuration.max}
                  step={15}
                  value={gameSettings.dayDiscussionDuration}
                  onChange={(e) =>
                    handleSettingsChange('dayDiscussionDuration', Number(e.target.value))
                  }
                  className="w-full accent-cheese-500"
                />
              ) : (
                <p className="text-xs text-mouse-400">由房主设置</p>
              )}
            </div>
          </div>

          <p className="text-xs text-mouse-400 mt-3">
            讨论进行 {CONSTANTS.DISCUSSION_SKIP_AFTER_SECONDS} 秒后可跳过
          </p>
        </div>

        <div className="mb-6">
          <p className="text-sm text-mouse-500 mb-3 font-semibold">
            玩家 ({players.length}/{playerCount})
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {players.map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                className="flex justify-center"
              >
                <PlayerAvatar
                  nickname={player.nickname}
                  isHost={player.isHost}
                  isConnected={player.isConnected}
                  index={index}
                  size="sm"
                />
              </motion.div>
            ))}
            {Array.from({ length: playerCount - players.length }).map((_, i) => (
              <div key={`empty-${i}`} className="flex flex-col items-center gap-1">
                <div className="w-16 h-16 rounded-full bg-cheese-200 border-2 border-dashed border-cheese-400 flex items-center justify-center">
                  <span className="text-mouse-300 text-2xl">?</span>
                </div>
                <span className="text-xs text-mouse-400 font-semibold">等待中...</span>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-thief-500 text-sm font-semibold text-center mb-4">{error}</p>
        )}

        <div className="flex gap-3">
          {isHost ? (
            <Button
              onClick={handleStart}
              variant="primary"
              className="flex-1"
              disabled={players.length < playerCount || !connected}
            >
              {players.length < playerCount
                ? `还需 ${playerCount - players.length} 人...`
                : '🎮 开始游戏'}
            </Button>
          ) : (
            <div className="flex-1 bg-cheese-50 rounded-2xl flex items-center justify-center py-3 text-mouse-500 font-semibold">
              等待房主开始游戏...
            </div>
          )}
          <Button onClick={handleLeave} variant="secondary">
            ← 离开
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
