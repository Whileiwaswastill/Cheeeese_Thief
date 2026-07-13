import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../../store/gameStore';
import { getSocket } from '../../services/socket';
import { SocketEvents } from '../../types/game';
import { PlayerAvatar } from '../ui/PlayerAvatar';
import { CONSTANTS } from '../../utils/constants';
import type { ChatPayload } from '../../types/game';

export function DayPhase() {
  const { players, playerId } = useGameStore();
  const [messages, setMessages] = useState<ChatPayload[]>([]);
  const [input, setInput] = useState('');
  const [discussionDuration, setDiscussionDuration] = useState<number>(CONSTANTS.DAY_DISCUSSION_DURATION);
  const [timeLeft, setTimeLeft] = useState<number>(CONSTANTS.DAY_DISCUSSION_DURATION);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const elapsed = discussionDuration - timeLeft;
  const canSkip =
    elapsed >= CONSTANTS.DISCUSSION_SKIP_AFTER_SECONDS && timeLeft > 0;

  // 监听聊天消息
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleChat = (data: ChatPayload) => {
      setMessages((prev) => [...prev, data]);
    };

    socket.on(SocketEvents.GAME_CHAT, handleChat);

    // 获取白天持续时间
    socket.on(SocketEvents.GAME_DAY_START, (data: { duration: number }) => {
      setDiscussionDuration(data.duration);
      setTimeLeft(data.duration);
    });

    return () => {
      socket.off(SocketEvents.GAME_CHAT, handleChat);
      socket.off(SocketEvents.GAME_DAY_START);
    };
  }, []);

  // 倒计时
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 自动滚动
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    const socket = getSocket();
    if (!socket) return;

    socket.emit(SocketEvents.GAME_CHAT, { message: input.trim() });
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSkipDiscussion = () => {
    const socket = getSocket();
    if (!socket || !canSkip) return;
    socket.emit(SocketEvents.GAME_DAY_SKIP);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="page-container">
      <div className="w-full max-w-2xl h-[90vh] flex flex-col">
        {/* 顶部信息栏 */}
        <motion.div
          initial={{ y: -50 }}
          animate={{ y: 0 }}
          className="card-cheese mb-4 flex items-center justify-between"
        >
          <div>
            <h2 className="text-xl font-black text-mouse-800">☀️ 自由讨论</h2>
            <p className="text-sm text-mouse-500 font-semibold">谁偷了奶酪？</p>
          </div>

          {/* 倒计时 */}
          <div className="flex items-center gap-3">
            <div className={`text-center ${timeLeft <= 30 ? 'text-thief-500' : 'text-mouse-700'}`}>
              <div className="text-3xl font-black" style={{ fontFamily: 'Fredoka One' }}>
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </div>
              <p className="text-xs font-semibold">剩余时间</p>
            </div>

            {canSkip && (
              <button
                onClick={handleSkipDiscussion}
                className="px-4 py-2 rounded-xl bg-mouse-200 hover:bg-mouse-300
                           text-mouse-700 font-bold text-sm transition-colors whitespace-nowrap"
              >
                ⏭️ 跳过讨论
              </button>
            )}
          </div>
        </motion.div>

        {/* 玩家指示器 */}
        <div className="flex justify-center gap-2 mb-4 flex-wrap">
          {players.map((p, i) => (
            <PlayerAvatar
              key={p.id}
              nickname={p.nickname}
              isHost={p.isHost}
              isConnected={p.isConnected}
              index={i}
              size="sm"
            />
          ))}
        </div>

        {/* 聊天区域 */}
        <div className="flex-1 bg-white/80 backdrop-blur-sm rounded-3xl p-4 mb-4 overflow-y-auto shadow-card">
          {messages.length === 0 && (
            <div className="flex items-center justify-center h-full text-mouse-400">
              <p className="text-center font-semibold">
                💬 开始讨论吧！<br />
                <span className="text-sm">使用下方的输入框发送消息，或直接用语音交流</span>
              </p>
            </div>
          )}

          {messages.map((msg, i) => {
            const isMe = msg.playerId === playerId;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: isMe ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex mb-3 ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[75%] ${isMe ? 'order-1' : ''}`}>
                  {!isMe && (
                    <p className="text-xs font-bold text-mouse-500 ml-2 mb-0.5">
                      {msg.playerNickname}
                    </p>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2 ${
                      isMe
                        ? 'bg-cheese-500 text-mouse-900 rounded-br-md'
                        : 'bg-mouse-100 text-mouse-700 rounded-bl-md'
                    }`}
                  >
                    <p className="text-sm font-semibold">{msg.message}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* 输入区域 */}
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入你的推理..."
            className="input-cheese flex-1"
            maxLength={500}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="btn-primary px-6 whitespace-nowrap"
          >
            📤 发送
          </button>
        </div>
      </div>
    </div>
  );
}
