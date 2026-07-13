import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { getSocket } from '../../services/socket';
import { useNavigate } from 'react-router-dom';
import { PlayerAvatar } from '../ui/PlayerAvatar';
import { Button } from '../ui/Button';
import { Role } from '../../types/game';
import { SocketEvents } from '../../types/game';

export function GameResult() {
  const navigate = useNavigate();
  const { gameResult, playerId } = useGameStore();

  if (!gameResult) return null;

  const { winner, players: resultPlayers, cheeseThiefId } = gameResult;
  const isGoodWin = winner === 'good';
  const myPlayer = resultPlayers.find((p) => p.id === playerId);
  const iWon = isGoodWin
    ? myPlayer?.role === Role.SLEEPY_MOUSE
    : myPlayer?.role === Role.CHEESE_THIEF;

  const handlePlayAgain = () => {
    const socket = getSocket();
    if (socket) {
      socket.emit(SocketEvents.GAME_RESTART);
    }
  };

  const handleLeave = () => {
    const socket = getSocket();
    if (socket) {
      socket.emit('room:leave');
    }
    navigate('/');
  };

  return (
    <div className="page-container">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="card-cheese max-w-lg w-full text-center"
      >
        {/* 胜负 Banner */}
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className={`rounded-2xl p-6 mb-6 ${
            iWon
              ? 'bg-gradient-to-br from-cheese-400 to-yellow-500'
              : 'bg-gradient-to-br from-thief-400 to-red-500'
          }`}
        >
          <div className="text-5xl mb-2">{iWon ? '🎉' : '😢'}</div>
          <h1 className="text-3xl font-black text-white drop-shadow-lg">
            {iWon ? '你赢了！' : '你输了...'}
          </h1>
          <p className="text-white/80 font-semibold mt-1">
            {isGoodWin ? '🟢 好人阵营胜利！' : '🔴 奶酪大盗胜利！'}
          </p>
        </motion.div>

        {/* 身份揭晓 */}
        <div className="mb-6">
          <h3 className="text-lg font-black text-mouse-800 mb-3">👥 身份揭晓</h3>
          <div className="grid grid-cols-2 gap-3">
            {resultPlayers.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, rotateY: 90 }}
                animate={{ opacity: 1, rotateY: 0 }}
                transition={{ delay: 0.5 + i * 0.2 }}
                className={`rounded-2xl p-3 text-center border-2 ${
                  p.role === Role.CHEESE_THIEF
                    ? 'border-thief-400 bg-thief-50'
                    : 'border-cheese-400 bg-cheese-50'
                }`}
              >
                <div className="text-2xl mb-1">
                  {p.role === Role.CHEESE_THIEF ? '🧀' : '🐭'}
                </div>
                <p className="font-black text-mouse-800 text-sm">{p.nickname}</p>
                <div className={`chip mt-1 text-xs ${
                  p.role === Role.CHEESE_THIEF
                    ? 'bg-thief-200 text-thief-700'
                    : 'bg-cheese-200 text-mouse-700'
                }`}>
                  {p.role === Role.CHEESE_THIEF ? '大盗' : '贪睡鼠'}
                </div>
                <p className="text-2xl font-black text-mouse-600 mt-1">🎲{p.diceValue}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-3">
          <Button onClick={handlePlayAgain} variant="primary" className="flex-1">
            🔄 再来一局
          </Button>
          <Button onClick={handleLeave} variant="secondary">
            ← 离开
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
