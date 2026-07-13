import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSocket } from './hooks/useSocket';
import { useGameStore } from './store/gameStore';
import { LandingPage } from './components/lobby/LandingPage';
import { RoomWaiting } from './components/lobby/RoomWaiting';
import { GameBoard } from './components/game/GameBoard';
import { VoiceController } from './components/voice/VoiceController';

function SocketInit() {
  useSocket();
  return null;
}

function VoiceWrapper() {
  const playerId = useGameStore((s) => s.playerId);
  if (!playerId) return null;
  return <VoiceController />;
}

export default function App() {
  return (
    <BrowserRouter>
      <SocketInit />
      <VoiceWrapper />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/room/:roomCode" element={<RoomWaiting />} />
        <Route path="/game/:roomCode" element={<GameBoard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
