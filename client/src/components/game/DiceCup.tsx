import { useState } from 'react';
import { motion } from 'framer-motion';

interface DiceCupProps {
  diceValue: number;
}

const diceFaces: Record<number, string> = {
  1: '●',
  2: '●\n●',
  3: '●\n ●\n  ●',
  4: '● ●\n● ●',
  5: '● ●\n ●\n● ●',
  6: '● ●\n● ●\n● ●',
};

export function DiceCup({ diceValue }: DiceCupProps) {
  const [shaking, setShaking] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const handleShake = () => {
    if (revealed) return;
    setShaking(true);
    setTimeout(() => {
      setShaking(false);
      setRevealed(true);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center"
      >
        {!revealed ? (
          <>
            <p className="text-white text-xl font-bold mb-8">
              点击骰盅摇动骰子！
            </p>
            <motion.div
              animate={shaking ? {
                x: [0, -20, 20, -15, 15, -8, 8, 0],
                rotate: [0, -15, 15, -10, 10, -5, 5, 0],
              } : {
                y: [0, -5, 0],
              }}
              transition={shaking ? { duration: 0.8 } : { duration: 2, repeat: Infinity }}
              onClick={handleShake}
              className="cursor-pointer inline-block"
            >
              <div className="w-40 h-40 bg-gradient-to-b from-cheese-400 to-cheese-600 rounded-3xl shadow-2xl flex items-center justify-center">
                <span className="text-6xl">🎲</span>
              </div>
            </motion.div>
            <p className="text-white/70 text-sm mt-4 font-semibold">
              👆 点击摇动
            </p>
          </>
        ) : (
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            <p className="text-white text-xl font-bold mb-4">
              你的骰子点数：
            </p>
            <div className="w-40 h-40 bg-white rounded-3xl shadow-2xl flex items-center justify-center mx-auto mb-4">
              <div className="text-6xl font-black text-mouse-800 whitespace-pre-line leading-none text-center">
                {diceFaces[diceValue]}
              </div>
            </div>
            <p className="text-cheese-400 text-3xl font-black">
              {diceValue}
            </p>
            <p className="text-white/60 text-sm mt-2">
              记住你的点数，不要告诉别人！
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
