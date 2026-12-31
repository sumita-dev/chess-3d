import { Clock, Pencil } from 'lucide-react';
import { formatClockMs } from '../engine/chessClock';
import type { CaroMark } from '../engine/caroGame';
import type { ChessTheme } from '../themes/chessThemes';
import { CaroMarkSvg } from './CaroMarkSvg';

export interface CaroPlayerBarProps {
  mark: CaroMark;
  playerName: string;
  onRename: (name: string) => void;
  isActive: boolean;
  stoneCount: number;
  clockMs: number | null;
  theme: ChessTheme;
}

export function CaroPlayerBar({
  mark,
  playerName,
  onRename,
  isActive,
  stoneCount,
  clockMs,
  theme,
}: CaroPlayerBarProps) {
  const isLowTime = clockMs !== null && clockMs <= 30_000 && clockMs > 0;
  const fallbackName = mark === 'X' ? 'Người chơi 1' : 'Người chơi 2';

  return (
    <div
      data-testid={`caro-player-bar-${mark}`}
      className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2 border transition-[border-color,box-shadow,background-color] duration-200"
      style={{
        background: theme.ui.surfaceBg,
        borderColor: isActive ? theme.ui.accent : theme.ui.surfaceBorder,
        boxShadow: isActive ? theme.ui.activePlayerRing : 'none',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border p-1.5"
          style={{
            borderColor: theme.ui.surfaceBorder,
            background: theme.board.light,
          }}
        >
          <CaroMarkSvg mark={mark} theme={theme} className="w-full h-full" />
          {isActive && (
            <span
              className="turn-dot-pulse absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: theme.ui.accent }}
            />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <label
              className="relative inline-flex items-center gap-1 min-w-0 rounded-md px-1 -ml-1 hover:bg-white/10 focus-within:ring-1"
              style={{ borderColor: theme.ui.accent }}
            >
              <input
                type="text"
                data-testid={`caro-player-name-input-${mark}`}
                aria-label={`Tên phe ${mark}`}
                value={playerName}
                size={Math.max(6, Math.min(22, playerName.length + 1))}
                maxLength={28}
                onChange={(e) => onRename(e.target.value)}
                onBlur={(e) => {
                  if (!e.target.value.trim()) {
                    onRename(fallbackName);
                  }
                }}
                className="min-w-[54px] max-w-[200px] bg-transparent text-sm font-bold outline-none"
                style={{ color: theme.ui.textPrimary }}
              />
              <Pencil className="h-3 w-3 shrink-0 opacity-50" style={{ color: theme.ui.textSecondary }} />
            </label>
            <span
              className="text-[11px] font-medium shrink-0 hidden sm:inline"
              style={{ color: theme.ui.textSecondary }}
            >
              — Quân {mark}
            </span>
            {isActive && (
              <span
                className="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                style={{ backgroundColor: theme.ui.badgeBg, color: theme.ui.badgeText }}
              >
                Lượt đi
              </span>
            )}
          </div>

          <div className="mt-0.5 text-[11px]" style={{ color: theme.ui.textSecondary }}>
            Đã đánh: {stoneCount} quân
          </div>
        </div>
      </div>

      <div
        data-testid={`caro-clock-${mark}`}
        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold border ${
          isLowTime ? 'animate-pulse text-red-400 border-red-500/60 bg-red-500/10' : ''
        }`}
        style={
          !isLowTime
            ? {
                borderColor: isActive ? theme.ui.accent : theme.ui.surfaceBorder,
                color: isActive ? theme.ui.textPrimary : theme.ui.textSecondary,
                background: isActive ? theme.ui.badgeBg : 'transparent',
              }
            : undefined
        }
      >
        <Clock className="h-3.5 w-3.5 opacity-80" />
        <span>{formatClockMs(clockMs)}</span>
      </div>
    </div>
  );
}
