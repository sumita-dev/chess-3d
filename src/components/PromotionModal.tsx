import type { Color, PieceSymbol } from '../engine/chessGame';
import type { ChessTheme } from '../themes/chessThemes';
import { PieceSvg } from './PieceSvg';

export interface PromotionModalProps {
  color: Color;
  theme: ChessTheme;
  onSelect: (piece: PieceSymbol) => void;
  onCancel: () => void;
}

const CHOICES: { type: PieceSymbol; label: string }[] = [
  { type: 'q', label: 'Hậu' },
  { type: 'r', label: 'Xe' },
  { type: 'b', label: 'Tượng' },
  { type: 'n', label: 'Mã' },
];

export function PromotionModal({ color, theme, onSelect, onCancel }: PromotionModalProps) {
  return (
    <div
      data-testid="promotion-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl border p-5 shadow-2xl"
        style={{
          background: theme.ui.surfaceBg,
          borderColor: theme.ui.accent,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          className="text-center text-base font-bold"
          style={{ color: theme.ui.textPrimary }}
        >
          Phong cấp quân Tốt
        </h3>
        <p
          className="mt-1 text-center text-xs"
          style={{ color: theme.ui.textSecondary }}
        >
          Chọn quân cờ thay thế cho phe {color === 'w' ? 'Trắng' : 'Đen'}
        </p>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {CHOICES.map((item) => (
            <button
              key={item.type}
              type="button"
              data-testid={`promote-${item.type}`}
              onClick={() => onSelect(item.type)}
              className="flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition cursor-pointer hover:scale-105"
              style={{
                borderColor: theme.ui.surfaceBorder,
                background: theme.ui.badgeBg,
              }}
            >
              <PieceSvg type={item.type} color={color} themeId={theme.id} className="w-11 h-11" />
              <span
                className="text-xs font-semibold"
                style={{ color: theme.ui.textPrimary }}
              >
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
