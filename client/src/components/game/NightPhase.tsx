import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { getSocket } from '../../services/socket';
import { SocketEvents, Role } from '../../types/game';
import { PlayerAvatar } from '../ui/PlayerAvatar';
import { Modal } from '../ui/Modal';

export function NightPhase() {
  const {
    currentCallNumber,
    nightSubPhase,
    myRole,
    players,
    playerId,
    peekedDice,
    cheeseOwnerId,
    setPeekedDice,
  } = useGameStore();

  const [wakeUpData, setWakeUpData] = useState<{
    awakePlayerIds: string[];
    awakePlayerNicknames: string[];
    canPeek: boolean;
    isCheeseThief: boolean;
  } | null>(null);

  const [showPeekModal, setShowPeekModal] = useState(false);
  const [stoleCheese, setStoleCheese] = useState(false);
  const wakeDataRef = useRef(wakeUpData);

  // 监听睁眼事件
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleWakeUp = (data: NonNullable<typeof wakeUpData>) => {
      if (!playerId || !data.awakePlayerIds.includes(playerId)) {
        setWakeUpData(null);
        wakeDataRef.current = null;
        return;
      }

      setWakeUpData(data);
      wakeDataRef.current = data;
      if (data.canPeek) {
        setShowPeekModal(true);
      }
      if (data.isCheeseThief) {
        setStoleCheese(true);
      }
    };

    socket.on(SocketEvents.GAME_NIGHT_WAKE_UP, handleWakeUp);

    // 每轮叫号时重置
    socket.on(SocketEvents.GAME_NIGHT_CALL, () => {
      setWakeUpData(null);
      setShowPeekModal(false);
      setPeekedDice(null);
    });

    return () => {
      socket.off(SocketEvents.GAME_NIGHT_WAKE_UP, handleWakeUp);
      socket.off(SocketEvents.GAME_NIGHT_CALL);
    };
  }, [playerId, setPeekedDice]);

  // 偷看处理
  const handlePeek = useCallback((targetPlayerId: string) => {
    const socket = getSocket();
    if (!socket) return;

    socket.emit(SocketEvents.GAME_NIGHT_PEEK, { targetPlayerId });
    setShowPeekModal(false);
  }, [getSocket()]);

  const isAwake = wakeUpData !== null;
  const otherPlayers = players.filter((p) => p.id !== playerId);

  return (
    <div className="fixed inset-0 z-40">
      {/* 夜晚背景 */}
      <div className="absolute inset-0 bg-gradient-to-b from-gray-900 via-indigo-950 to-gray-900">
        {/* 星星动画 */}
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 40}%`,
            }}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1 + Math.random() * 3, repeat: Infinity, delay: Math.random() * 2 }}
          />
        ))}
      </div>

      <div className="relative z-10 h-full flex flex-col items-center justify-center p-4">
        {/* Zzz 闭眼动画 */}
        {!isAwake && (
          <motion.div
            className="text-center"
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <div className="text-6xl mb-4">😴</div>
            <p className="text-white/70 text-2xl font-bold">Zzz...</p>
            <p className="text-white/40 text-sm mt-2">夜晚中，安静等待...</p>
          </motion.div>
        )}

        {/* 叫号显示 */}
        <AnimatePresence>
          {nightSubPhase === 'calling' && (
            <motion.div
              initial={{ scale: 3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              className="absolute top-1/4"
            >
              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 text-center border border-white/20">
                <p className="text-white/60 text-lg mb-2">当前点数</p>
                <p className="text-white text-8xl font-black" style={{ fontFamily: 'Fredoka One' }}>
                  {currentCallNumber}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 睁眼状态 */}
        <AnimatePresence>
          {isAwake && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="card-cheese max-w-md w-full text-center"
            >
              <div className="text-4xl mb-3">☀️</div>
              <h2 className="text-2xl font-black text-mouse-800 mb-2">你醒了！</h2>

              {wakeUpData!.awakePlayerNicknames.length > 0 ? (
                <div className="mb-4">
                  <p className="text-mouse-500 font-semibold mb-2">和你一起醒来的人：</p>
                  <div className="flex justify-center gap-2 flex-wrap">
                    {wakeUpData!.awakePlayerNicknames.map((name, i) => (
                      <span key={i} className="chip bg-cheese-200 text-mouse-700 font-bold">
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-green-600 font-bold mb-4">
                  只有你一个人醒了！
                </p>
              )}

              {/* 贪睡鼠单人醒 - 偷看按钮 */}
              {wakeUpData!.canPeek && (
                <button
                  onClick={() => setShowPeekModal(true)}
                  className="btn-primary w-full mb-2"
                >
                  👀 偷看别人的骰子
                </button>
              )}

              {/* 大盗醒 - 偷奶酪状态 */}
              {wakeUpData!.isCheeseThief && stoleCheese && (
                <div className="bg-thief-100 rounded-2xl p-4 border-2 border-thief-400">
                  <p className="text-4xl mb-2">🧀</p>
                  <p className="text-thief-600 font-black text-lg">你偷走了奶酪！</p>
                </div>
              )}

              {/* 多人醒不能偷看提示 */}
              {isAwake && myRole === Role.SLEEPY_MOUSE && !wakeUpData!.canPeek && (
                <p className="text-mouse-400 text-sm font-semibold">
                  多人同时醒来，不能偷看骰子
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* 奶酪被偷提示（全场可见） */}
        <AnimatePresence>
          {cheeseOwnerId && (
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="absolute bottom-8 bg-thief-500 text-white rounded-2xl px-6 py-3 shadow-lg"
            >
              <span className="text-xl mr-2">🧀</span>
              <span className="font-black">
                {players.find((p) => p.id === cheeseOwnerId)?.nickname || '有人'} 偷走了奶酪！
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 玩家列表（底部） */}
        <div className="absolute bottom-4 flex gap-2 flex-wrap justify-center">
          {otherPlayers.map((p, i) => (
            <PlayerAvatar
              key={p.id}
              nickname={p.nickname}
              isConnected={p.isConnected}
              index={i}
              size="sm"
            />
          ))}
        </div>
      </div>

      {/* 偷看弹窗 */}
      <Modal
        isOpen={showPeekModal}
        title="👀 选择偷看目标"
        onClose={() => setShowPeekModal(false)}
      >
        <p className="text-sm text-mouse-500 mb-4 font-semibold">
          选择一名玩家，偷看他的骰子点数
        </p>
        <div className="grid grid-cols-2 gap-3">
          {otherPlayers.map((p, i) => (
            <button
              key={p.id}
              onClick={() => handlePeek(p.id)}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-cheese-100
                         border-2 border-transparent hover:border-cheese-400 transition-all"
            >
              <PlayerAvatar nickname={p.nickname} index={i} size="sm" />
            </button>
          ))}
        </div>

        {/* 偷看结果 */}
        {peekedDice && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="mt-4 bg-cheese-100 rounded-2xl p-4 text-center"
          >
            <p className="text-sm text-mouse-500 mb-1">
              {players.find((p) => p.id === peekedDice.playerId)?.nickname} 的骰子：
            </p>
            <p className="text-4xl font-black text-mouse-800">{peekedDice.value}</p>
          </motion.div>
        )}
      </Modal>
    </div>
  );
}
