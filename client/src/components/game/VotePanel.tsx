import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { getSocket } from '../../services/socket';
import { SocketEvents } from '../../types/game';
import { PlayerAvatar } from '../ui/PlayerAvatar';

export function VotePanel() {
  const { players, playerId, voteProgress } = useGameStore();
  const [selected, setSelected] = useState<string | null>(null);
  const [voted, setVoted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);

  const otherPlayers = players.filter((p) => p.id !== playerId);

  // 倒计时
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleVote = (targetId: string) => {
    if (voted) return;

    const socket = getSocket();
    if (!socket) return;

    setSelected(targetId);
    setVoted(true);
    socket.emit(SocketEvents.GAME_VOTE, { targetPlayerId: targetId });
  };

  return (
    <div className="page-container">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card-cheese max-w-lg w-full text-center"
      >
        <div className="text-5xl mb-4">🗳️</div>
        <h2 className="text-2xl font-black text-mouse-800 mb-2">投票时间！</h2>
        <p className="text-mouse-500 font-semibold mb-2">
          你认为谁是奶酪大盗？
        </p>

        {/* 倒计时 */}
        <div className={`inline-block rounded-2xl px-6 py-2 mb-6 ${timeLeft <= 10 ? 'bg-thief-100 text-thief-600' : 'bg-cheese-100 text-mouse-600'}`}>
          <span className="text-2xl font-black" style={{ fontFamily: 'Fredoka One' }}>
            {timeLeft}
          </span>
          <span className="text-sm font-bold ml-1">秒</span>
        </div>

        {/* 投票进度 */}
        <p className="text-sm text-mouse-400 font-semibold mb-4">
          已投票：{voteProgress.votedCount}/{voteProgress.totalCount}
        </p>

        {/* 投票目标 */}
        {voted ? (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="bg-cheese-100 rounded-2xl p-6 mb-6"
          >
            <p className="text-lg font-bold text-mouse-700 mb-2">✅ 你已投票给</p>
            <PlayerAvatar
              nickname={players.find((p) => p.id === selected)?.nickname || ''}
              index={players.findIndex((p) => p.id === selected)}
              size="lg"
            />
            <p className="text-sm text-mouse-500 mt-3">等待其他人投票...</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 gap-4 mb-6">
            {otherPlayers.map((p, i) => (
              <motion.button
                key={p.id}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleVote(p.id)}
                className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-all border-2 ${
                  selected === p.id
                    ? 'border-cheese-500 bg-cheese-100 shadow-cheese'
                    : 'border-transparent hover:border-cheese-300 hover:bg-cheese-50'
                }`}
              >
                <PlayerAvatar
                  nickname={p.nickname}
                  isHost={p.isHost}
                  index={i}
                  size="md"
                />
              </motion.button>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
