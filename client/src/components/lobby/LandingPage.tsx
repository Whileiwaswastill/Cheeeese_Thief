import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { getSocket } from '../../services/socket';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { SocketEvents } from '../../types/game';

export function LandingPage() {
  const navigate = useNavigate();
  const { nickname, setNickname, setPlayerCount } = useGameStore();

  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [roomCode, setRoomCode] = useState('');
  const [playerCount, setLocalPlayerCount] = useState<4 | 5>(4);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 从 URL 参数预填房间号（邀请链接跳转）
  useEffect(() => {
    const room = new URLSearchParams(window.location.search).get('room');
    if (room) {
      setRoomCode(room.toUpperCase());
      setMode('join');
    }
  }, []);

  const handleCreate = () => {
    if (!nickname.trim()) {
      setError('请输入昵称');
      return;
    }
    setLoading(true);
    setError('');

    const socket = getSocket();
    if (!socket.connected) {
      setError('正在连接服务器，请稍后...');
      setLoading(false);
      return;
    }

    setPlayerCount(playerCount);

    socket.emit(SocketEvents.LOBBY_CREATE, {
      nickname: nickname.trim(),
      playerCount,
    });

    socket.once(SocketEvents.LOBBY_CREATED, (data: { roomCode: string }) => {
      setLoading(false);
      navigate(`/room/${data.roomCode}`);
    });

    socket.once(SocketEvents.LOBBY_ERROR, (data: { message: string }) => {
      setError(data.message);
      setLoading(false);
    });

    setTimeout(() => {
      setLoading(false);
      setError('创建超时，请重试');
    }, 10000);
  };

  const handleJoin = () => {
    if (!nickname.trim()) {
      setError('请输入昵称');
      return;
    }
    if (!roomCode.trim()) {
      setError('请输入房间号');
      return;
    }
    setLoading(true);
    setError('');

    const socket = getSocket();
    if (!socket.connected) {
      setError('正在连接服务器，请稍后...');
      setLoading(false);
      return;
    }

    socket.emit(SocketEvents.LOBBY_JOIN, {
      roomCode: roomCode.trim(),
      nickname: nickname.trim(),
    });

    socket.once(SocketEvents.LOBBY_JOINED, (data: { roomCode: string }) => {
      setLoading(false);
      navigate(`/room/${data.roomCode || roomCode.trim()}`);
    });

    socket.once(SocketEvents.LOBBY_ERROR, (data: { message: string }) => {
      setError(data.message);
      setLoading(false);
    });

    setTimeout(() => {
      setLoading(false);
      setError('加入超时，请重试');
    }, 10000);
  };

  return (
    <div className="page-container">
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="text-center mb-8"
      >
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="text-7xl mb-4"
        >
          🧀
        </motion.div>
        <h1 className="title-text text-mouse-800 mb-2">
          奶酪大盗
        </h1>
        <p className="text-mouse-500 font-semibold text-lg">
          Cheese Thief · 线上联机桌游派对
        </p>
      </motion.div>

      {mode === 'menu' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col gap-4 w-full max-w-sm"
        >
          <Input
            label="你的昵称"
            placeholder="输入昵称..."
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
            error={error}
          />
          <Button onClick={() => setMode('create')} variant="primary">
            🏠 创建房间
          </Button>
          <Button onClick={() => setMode('join')} variant="secondary">
            🚪 加入房间
          </Button>
        </motion.div>
      )}

      {mode === 'create' && (
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col gap-4 w-full max-w-sm"
        >
          <h2 className="text-2xl font-bold text-mouse-800 text-center">创建房间</h2>

          <Input
            label="你的昵称"
            placeholder="输入昵称..."
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
          />

          <div>
            <label className="block text-sm font-bold text-mouse-600 mb-2 ml-1">
              游戏人数
            </label>
            <div className="flex gap-3">
              {([4, 5] as const).map((n) => (
                <button
                  key={n}
                  onClick={() => setLocalPlayerCount(n)}
                  className={`flex-1 py-3 rounded-2xl font-bold text-lg transition-all ${
                    playerCount === n
                      ? 'bg-cheese-500 text-mouse-900 shadow-cheese'
                      : 'bg-white border-2 border-cheese-300 text-mouse-500 hover:bg-cheese-100'
                  }`}
                >
                  {n} 人
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-thief-500 text-sm font-semibold text-center">{error}</p>
          )}

          <Button onClick={handleCreate} variant="primary" loading={loading}>
            🎮 创建并进入房间
          </Button>
          <Button onClick={() => { setMode('menu'); setError(''); }} variant="secondary">
            ← 返回
          </Button>
        </motion.div>
      )}

      {mode === 'join' && (
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex flex-col gap-4 w-full max-w-sm"
        >
          <h2 className="text-2xl font-bold text-mouse-800 text-center">加入房间</h2>

          <Input
            label="房间号"
            placeholder="输入6位房间号..."
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            maxLength={6}
          />

          <Input
            label="你的昵称"
            placeholder="输入昵称..."
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
          />

          {error && (
            <p className="text-thief-500 text-sm font-semibold text-center">{error}</p>
          )}

          <Button onClick={handleJoin} variant="primary" loading={loading}>
            🚪 加入房间
          </Button>
          <Button onClick={() => { setMode('menu'); setError(''); }} variant="secondary">
            ← 返回
          </Button>
        </motion.div>
      )}
    </div>
  );
}
