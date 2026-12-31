import type { CaroMark } from '../engine/caroGame';
import type { ChessTheme } from '../themes/chessThemes';

export interface CaroMarkSvgProps {
  mark: CaroMark;
  theme: ChessTheme;
  className?: string;
  isWinning?: boolean;
}

export function CaroMarkSvg({
  mark,
  theme,
  className = 'w-full h-full',
  isWinning = false,
}: CaroMarkSvgProps) {
  const gold = theme.ui.accent;

  if (mark === 'X') {
    return (
      <svg
        viewBox="0 0 64 64"
        className={className}
        aria-hidden="true"
        data-caro-mark-svg="X"
        style={{
          filter: isWinning
            ? `drop-shadow(0 0 6px ${gold})`
            : 'drop-shadow(0 1.5px 1.5px rgba(0,0,0,0.28))',
        }}
      >
        <defs>
          <linearGradient id={`caro-x-${theme.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="55%" stopColor="#b91c1c" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
        </defs>
        {isWinning && (
          <circle cx="32" cy="32" r="27" fill="none" stroke={gold} strokeWidth="3" opacity="0.92" />
        )}
        <path
          d="M17 17 L47 47 M47 17 L17 47"
          stroke="#450a0a"
          strokeWidth="12.5"
          strokeLinecap="round"
        />
        <path
          d="M17 17 L47 47 M47 17 L17 47"
          stroke={`url(#caro-x-${theme.id})`}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M17 17 L47 47 M47 17 L17 47"
          stroke={isWinning ? gold : '#fecaca'}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.72"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      data-caro-mark-svg="O"
      style={{
        filter: isWinning
          ? `drop-shadow(0 0 6px ${gold})`
          : 'drop-shadow(0 1.5px 1.5px rgba(0,0,0,0.28))',
      }}
    >
      <defs>
        <linearGradient id={`caro-o-${theme.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="52%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0c4a6e" />
        </linearGradient>
      </defs>
      {isWinning && (
        <circle cx="32" cy="32" r="28.5" fill="none" stroke={gold} strokeWidth="2.6" opacity="0.92" />
      )}
      <circle cx="32" cy="32" r="18.5" fill="none" stroke="#082f49" strokeWidth="12" />
      <circle
        cx="32"
        cy="32"
        r="18.5"
        fill="none"
        stroke={`url(#caro-o-${theme.id})`}
        strokeWidth="8.5"
      />
      <circle
        cx="32"
        cy="32"
        r="18.5"
        fill="none"
        stroke={isWinning ? gold : '#bae6fd'}
        strokeWidth="1.9"
        opacity="0.75"
      />
    </svg>
  );
}
