import { Clock, Crown, Pencil } from 'lucide-react';
import { formatClockMs } from '../engine/chessClock';
import type { Color, PieceSymbol } from '../engine/chessGame';
import type { ChessTheme } from '../themes/chessThemes';
import { PieceSvg } from './PieceSvg';

export interface PlayerBarProps {
  color: Color;
  playerName: string;
  onRename: (name: string) => void;
  isActive: boolean;
  inCheck: boolean;
  capturedPieces: PieceSymbol[];
  materialAdvantage: number;
  clockMs: number | null;
  theme: ChessTheme;
  rotateForTabletop?: boolean;
}

export function PlayerBar({
  color,
  playerName,
  onRename,
  isActive,
  inCheck,
  capturedPieces,
  materialAdvantage,
  clockMs,
  theme,
  rotateForTabletop = false,
}: PlayerBarProps) {
  const isLowTime = clockMs !== null && clockMs <= 30_000 && clockMs > 0;
  const opponentColor: Color = color === 'w' ? 'b' : 'w';

  return (
    <div
      data-testid={`player-bar-${color}`}
      className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2 border transition-[border-color,box-shadow,background-color] duration-200 ${
        rotateForTabletop ? 'rotate-180' : ''
      }`}
      style={{
        background: theme.ui.surfaceBg,
        borderColor: inCheck ? '#ef4444' : isActive ? theme.ui.accent : theme.ui.surfaceBorder,
        boxShadow: isActive ? theme.ui.activePlayerRing : 'none',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
          style={{
            borderColor: theme.ui.surfaceBorder,
            background: color === 'w' ? 'rgba(248,250,252,0.16)' : 'rgba(15,23,42,0.32)',
          }}
        >
          <PieceSvg type="k" color={color} themeId={theme.id} className="w-7 h-7" />
          {isActive && (
            <span
              className="turn-dot-pulse absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: theme.ui.accent }}
            />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <label className="relative inline-flex items-center gap-1 min-w-0 rounded-md px-1 -ml-1 hover:bg-white/10 focus-within:ring-1" style={{ borderColor: theme.ui.accent }}>
              <input
                type="text"
                data-testid={`player-name-input-${color}`}
                aria-label={`Tên phe ${color === 'w' ? 'Trắng' : 'Đen'}`}
                value={playerName}
                size={Math.max(6, Math.min(22, playerName.length + 1))}
                maxLength={28}
                onChange={(e) => onRename(e.target.value)}
                onBlur={(e) => {
                  if (!e.target.value.trim()) {
                    onRename(color === 'w' ? 'Người chơi 1' : 'Người chơi 2');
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
              — {color === 'w' ? 'Trắng' : 'Đen'}
            </span>
            {inCheck && (
              <span className="inline-flex items-center gap-1 rounded-md bg-red-500/20 px-1.5 py-0.5 text-[11px] font-bold text-red-400">
                <Crown className="h-3 w-3" />
                CHIẾU!
              </span>
            )}
            {!inCheck && isActive && (
              <span
                className="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                style={{ backgroundColor: theme.ui.badgeBg, color: theme.ui.badgeText }}
              >
                Lượt đi
              </span>
            )}
          </div>

          <div className="mt-0.5 flex items-center gap-0.5 min-h-[20px] flex-wrap">
            {capturedPieces.map((piece, idx) => (
              <PieceSvg
                key={`${piece}-${idx}`}
                type={piece}
                color={opponentColor}
                themeId={theme.id}
                className="w-4 h-4 -mr-0.5"
              />
            ))}
            {materialAdvantage > 0 && (
              <span
                data-testid={`material-adv-${color}`}
                className="ml-1.5 rounded px-1 py-0.2 text-[11px] font-bold"
                style={{ backgroundColor: theme.ui.badgeBg, color: theme.ui.badgeText }}
              >
                +{materialAdvantage}
              </span>
            )}
            {capturedPieces.length === 0 && materialAdvantage <= 0 && (
              <span className="text-[11px]" style={{ color: theme.ui.textSecondary }}>
                Chưa ăn quân
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Chess clock */}
      <div
        data-testid={`clock-${color}`}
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
