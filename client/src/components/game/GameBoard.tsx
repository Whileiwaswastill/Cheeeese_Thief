import { useState, useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { RoleReveal } from './RoleReveal';
import { DiceCup } from './DiceCup';
import { NightPhase } from './NightPhase';
import { DayPhase } from './DayPhase';
import { VotePanel } from './VotePanel';
import { GameResult } from './GameResult';

export function GameBoard() {
  const { phase, myRole, myDice } = useGameStore();
  const [showRole, setShowRole] = useState(true);
  const [showDice, setShowDice] = useState(false);

  // 阶段流转
  useEffect(() => {
    if (phase === 'setup' && myRole) {
      setShowRole(true);
      // 5秒后自动进入骰子阶段
      const timer = setTimeout(() => {
        setShowRole(false);
        setShowDice(true);
      }, 5000);
      return () => clearTimeout(timer);
    }

    if (phase === 'night') {
      setShowRole(false);
      setShowDice(false);
    }
  }, [phase, myRole]);

  // 加载中
  if (!phase) {
    return (
      <div className="page-container">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce-slow">🧀</div>
          <p className="text-xl font-bold text-mouse-600">等待游戏开始...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* 身份揭晓阶段 */}
      {phase === 'setup' && showRole && myRole && (
        <RoleReveal role={myRole} />
      )}

      {/* 骰子阶段 */}
      {phase === 'setup' && showDice && myDice !== null && (
        <DiceCup diceValue={myDice} />
      )}

      {/* 夜晚阶段 */}
      {phase === 'night' && <NightPhase />}

      {/* 白天阶段 */}
      {phase === 'day' && <DayPhase />}

      {/* 投票阶段 */}
      {phase === 'vote' && <VotePanel />}

      {/* 结果阶段 */}
      {phase === 'result' && <GameResult />}
    </div>
  );
}
