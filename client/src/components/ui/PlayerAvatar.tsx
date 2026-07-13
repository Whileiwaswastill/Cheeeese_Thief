const MOUSE_EMOJIS = ['🐭', '🐹', '🐁', '🐀', '🐿️', '🦫', '🐰', '🐻'];

interface PlayerAvatarProps {
  nickname: string;
  isHost?: boolean;
  isConnected?: boolean;
  isVoted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  selected?: boolean;
  index?: number;
}

export function PlayerAvatar({
  nickname,
  isHost,
  isConnected = true,
  isVoted,
  size = 'md',
  onClick,
  selected,
  index = 0,
}: PlayerAvatarProps) {
  const sizeClasses = {
    sm: 'w-16 h-16 text-sm',
    md: 'w-24 h-24 text-base',
    lg: 'w-32 h-32 text-lg',
  };

  const emoji = MOUSE_EMOJIS[index % MOUSE_EMOJIS.length];

  return (
    <div
      className={`flex flex-col items-center gap-1 ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div
        className={`${sizeClasses[size]} rounded-full flex items-center justify-center
          ${selected ? 'ring-4 ring-cheese-500 ring-offset-2 bg-cheese-200 animate-pulse-glow' : 'bg-cheese-100 ring-2 ring-cheese-300'}
          ${!isConnected ? 'opacity-40 grayscale' : ''}
          transition-all duration-200 relative`}
      >
        <span className="text-3xl" role="img" aria-label={nickname}>
          {emoji}
        </span>

        {/* 房主标识 */}
        {isHost && (
          <span className="absolute -top-1 -right-1 text-sm" title="房主">
            👑
          </span>
        )}

        {/* 已投票标识 */}
        {isVoted && (
          <span className="absolute -bottom-1 -right-1 text-sm">✅</span>
        )}

        {/* 离线标识 */}
        {!isConnected && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full">
            <span className="text-xs font-bold text-white">离线</span>
          </div>
        )}
      </div>

      <span className={`font-bold ${size === 'sm' ? 'text-xs' : 'text-sm'} text-mouse-700 text-center max-w-[80px] truncate`}>
        {nickname}
      </span>
    </div>
  );
}
