import { motion } from 'framer-motion';

interface VoiceIndicatorProps {
  nickname: string;
  speaking: boolean;
  connected: boolean;
  index: number;
}

const EMOJIS = ['🐭', '🐹', '🐁', '🐀', '🐿️', '🦫', '🐰', '🐻'];

export function VoiceIndicator({ nickname, speaking, connected, index }: VoiceIndicatorProps) {
  const emoji = EMOJIS[index % EMOJIS.length];

  return (
    <motion.div
      animate={
        speaking
          ? {
              scale: [1, 1.15, 1],
              borderColor: ['#4ade80', '#22c55e', '#4ade80'],
            }
          : {}
      }
      transition={{ duration: 0.5, repeat: speaking ? Infinity : 0 }}
      className={`w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 transition-colors ${
        !connected
          ? 'border-gray-300 opacity-40 grayscale'
          : speaking
          ? 'border-green-500 bg-green-100 shadow-lg shadow-green-200'
          : 'border-cheese-300 bg-cheese-50'
      }`}
      title={`${nickname}${speaking ? ' - 正在说话' : ''}${!connected ? ' - 未连接' : ''}`}
    >
      {emoji}
    </motion.div>
  );
}
