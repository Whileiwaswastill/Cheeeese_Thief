import { motion } from 'framer-motion';
import { Role } from '../../types/game';

interface RoleRevealProps {
  role: Role;
}

const roleInfo: Record<Role, { emoji: string; name: string; description: string; color: string }> = {
  [Role.CHEESE_THIEF]: {
    emoji: '🧀',
    name: '奶酪大盗',
    description: '你的目标是混淆视线，让自己不被投票出局。夜晚醒来时必须偷走奶酪，所有人都能看到！',
    color: 'from-thief-400 to-red-500',
  },
  [Role.SLEEPY_MOUSE]: {
    emoji: '🐭',
    name: '贪睡鼠',
    description: '你的目标是找出奶酪大盗并投票出局。夜晚若独自醒来，可以偷偷查看一名玩家的骰子点数。',
    color: 'from-cheese-400 to-yellow-500',
  },
};

export function RoleReveal({ role }: RoleRevealProps) {
  const info = roleInfo[role];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ rotateY: 90, opacity: 0 }}
        animate={{ rotateY: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="card-cheese max-w-sm w-full mx-4 text-center"
      >
        <div className={`bg-gradient-to-br ${info.color} rounded-2xl p-6 -mt-12 mb-4 shadow-lg`}>
          <div className="text-5xl mb-2">{info.emoji}</div>
          <h1 className="text-3xl font-black text-white drop-shadow-lg">
            {info.name}
          </h1>
        </div>

        <p className="text-mouse-600 font-semibold leading-relaxed mb-4">
          {info.description}
        </p>

        <p className="text-sm text-mouse-400 font-semibold">
          记住你的身份，不要告诉任何人！
        </p>
      </motion.div>
    </div>
  );
}
