import type { ReactNode } from 'react';
import { Handshake, RefreshCw, Trophy } from 'lucide-react';
import type { Color, DrawReason, GameStatus } from '../engine/chessGame';
import type { ChessTheme } from '../themes/chessThemes';
import { PieceSvg } from './PieceSvg';

export interface GameOverModalProps {
  status: GameStatus;
  winner: Color | null;
  drawReason: DrawReason;
  moveCount: number;
  theme: ChessTheme;
  onNewGame: () => void;
  onClose: () => void;
  titleOverride?: string;
  subtitleOverride?: string;
  iconOverride?: ReactNode;
}

const DRAW_LABELS: Record<Exclude<DrawReason, null>, string> = {
  stalemate: 'Hòa Pat (không còn nước đi hợp lệ)',
  threefold: 'Hòa do lặp lại thế cờ 3 lần',
  'fifty-move': 'Hòa theo luật 50 nước',
  insufficient: 'Hòa do không đủ lực lượng chiếu hết',
  agreement: 'Hai bên đồng ý hòa cờ',
};

export function GameOverModal({
  status,
  winner,
  drawReason,
  moveCount,
  theme,
  onNewGame,
  onClose,
  titleOverride,
  subtitleOverride,
  iconOverride,
}: GameOverModalProps) {
  const isDraw = status === 'draw';
  const title =
    titleOverride ??
    (isDraw ? 'Ván đấu Hòa!' : `Phe ${winner === 'w' ? 'Trắng' : 'Đen'} Chiến thắng!`);

  let subtitle = subtitleOverride ?? '';
  if (!subtitleOverride) {
    if (status === 'checkmate') subtitle = 'Chiếu hết tuyệt đối';
    else if (status === 'resigned') subtitle = 'Đối thủ đã đầu hàng';
    else if (status === 'timeout') subtitle = 'Đối thủ đã hết thời gian';
    else if (isDraw && drawReason) subtitle = DRAW_LABELS[drawReason];
  }

  return (
    <div
      data-testid="game-over-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
    >
      <div
        className="w-full max-w-sm rounded-3xl border p-6 text-center shadow-2xl"
        style={{
          background: theme.ui.surfaceBg,
          borderColor: theme.ui.accent,
          boxShadow: `0 25px 70px rgba(0,0,0,0.6), ${theme.ui.activePlayerRing}`,
        }}
      >
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border mb-4"
          style={{
            background: theme.ui.badgeBg,
            borderColor: theme.ui.accent,
          }}
        >
          {iconOverride ? (
            iconOverride
          ) : isDraw ? (
            <Handshake className="h-8 w-8" style={{ color: theme.ui.accent }} />
          ) : winner ? (
            <PieceSvg type="k" color={winner} themeId={theme.id} className="w-12 h-12" />
          ) : (
            <Trophy className="h-8 w-8" style={{ color: theme.ui.accent }} />
          )}
        </div>

        <h2 className="text-xl font-extrabold" style={{ color: theme.ui.textPrimary }}>
          {title}
        </h2>
        <p className="mt-1.5 text-sm" style={{ color: theme.ui.textSecondary }}>
          {subtitle}
        </p>

        <div
          className="mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold"
          style={{ background: theme.ui.badgeBg, color: theme.ui.badgeText }}
        >
          Tổng số nước đi: {moveCount}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border px-4 py-2.5 text-sm font-semibold transition cursor-pointer"
            style={{
              borderColor: theme.ui.surfaceBorder,
              color: theme.ui.textPrimary,
            }}
          >
            Xem lại bàn cờ
          </button>
          <button
            type="button"
            data-testid="modal-new-game"
            onClick={onNewGame}
            className="flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition cursor-pointer hover:brightness-110"
            style={{
              background: theme.ui.accent,
              color: theme.ui.accentText,
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Ván mới
          </button>
        </div>
      </div>
    </div>
  );
}
