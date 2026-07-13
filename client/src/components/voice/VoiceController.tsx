import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVoice } from '../../hooks/useVoice';
import { useVoiceStore } from '../../store/voiceStore';
import { useGameStore } from '../../store/gameStore';
import { VoiceIndicator } from './VoiceIndicator';

export function VoiceController() {
  const { toggleMute } = useVoice();
  const { voiceEnabled, localMuted, micPermission, peers } = useVoiceStore();
  const { players, playerId } = useGameStore();

  // 大厅阶段自动开启语音
  useEffect(() => {
    if (!voiceEnabled) {
      // 大厅中默认开启
      useVoiceStore.getState().setVoiceEnabled(true);
      // 延迟连接，等 Peer 初始化完毕
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('voice-enable'));
      }, 1500);
    }
  }, []);

  const otherPlayersWithVoice = players.filter(
    (p) => p.id !== playerId
  );

  return (
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
      {/* 说话状态指示器 */}
      <AnimatePresence>
        {voiceEnabled && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="flex items-center gap-2 bg-white/90 backdrop-blur-sm rounded-2xl px-3 py-2 shadow-card"
          >
            {otherPlayersWithVoice.map((p, i) => {
              const peerState = peers.get(p.id);
              return (
                <VoiceIndicator
                  key={p.id}
                  nickname={p.nickname}
                  speaking={peerState?.speaking ?? false}
                  connected={peerState?.connected ?? false}
                  index={i}
                />
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 静音按钮 */}
      {micPermission !== 'denied' && (
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={toggleMute}
          className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-lg transition-all ${
            !voiceEnabled
              ? 'bg-gray-400 text-white'
              : localMuted
              ? 'bg-thief-500 text-white animate-pulse'
              : 'bg-green-500 text-white'
          }`}
          title={localMuted ? '取消静音' : '静音'}
        >
          {!voiceEnabled ? '🔇' : localMuted ? '🔴' : '🎤'}
        </motion.button>
      )}

      {/* 无麦克风提示 */}
      {micPermission === 'denied' && (
        <div className="bg-thief-100 text-thief-600 rounded-2xl px-3 py-2 text-xs font-bold shadow-card">
          🎤 无麦克风权限
        </div>
      )}
    </div>
  );
}
