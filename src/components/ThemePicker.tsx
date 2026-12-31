import { Box } from 'lucide-react';
import { CHESS_THEMES, type ChessTheme, type ChessThemeId } from '../themes/chessThemes';
import { PieceSvg } from './PieceSvg';

export interface ThemePickerProps {
  activeTheme: ChessTheme;
  onSelectTheme: (id: ChessThemeId) => void;
}

export function ThemePicker({ activeTheme, onSelectTheme }: ThemePickerProps) {
  return (
    <div
      className="rounded-2xl border p-3.5"
      style={{
        background: activeTheme.ui.surfaceBg,
        borderColor: activeTheme.ui.surfaceBorder,
      }}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Box className="h-4 w-4" style={{ color: activeTheme.ui.accent }} />
          <h2
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: activeTheme.ui.textPrimary }}
          >
            Chủ đề 3D ({CHESS_THEMES.length})
          </h2>
        </div>
        <span
          className="rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider"
          style={{
            backgroundColor: activeTheme.ui.badgeBg,
            color: activeTheme.ui.badgeText,
          }}
        >
          Three.js
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
        {CHESS_THEMES.map((theme) => {
          const isSelected = theme.id === activeTheme.id;
          return (
            <button
              key={theme.id}
              type="button"
              data-testid={`theme-option-${theme.id}`}
              aria-pressed={isSelected}
              onClick={() => onSelectTheme(theme.id)}
              className="group flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all duration-150 cursor-pointer"
              style={{
                background: isSelected ? activeTheme.ui.badgeBg : 'transparent',
                borderColor: isSelected ? activeTheme.ui.accent : activeTheme.ui.surfaceBorder,
              }}
            >
              {/* Mini 3D board swatch + sculpted Knight preview */}
              <div
                className="relative grid h-9 w-9 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-lg border"
                style={{
                  borderColor: theme.materials3d.frame,
                }}
              >
                <span style={{ backgroundColor: theme.materials3d.lightTile }} />
                <span style={{ backgroundColor: theme.materials3d.darkTile }} />
                <span style={{ backgroundColor: theme.materials3d.darkTile }} />
                <span style={{ backgroundColor: theme.materials3d.lightTile }} />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-0.5">
                  <PieceSvg type="n" color="w" themeId={theme.id} className="w-7 h-7" />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span
                    className="text-xs font-bold truncate"
                    style={{ color: activeTheme.ui.textPrimary }}
                  >
                    {theme.name}
                  </span>
                  <span
                    data-testid="badge-3d"
                    className="shrink-0 rounded px-1 py-0 text-[9px] font-black uppercase tracking-wider"
                    style={{
                      backgroundColor: activeTheme.ui.accent,
                      color: activeTheme.ui.accentText,
                    }}
                  >
                    3D
                  </span>
                </div>
                <div
                  className="text-[11px] truncate"
                  style={{ color: activeTheme.ui.textSecondary }}
                >
                  {theme.subtitle}
                </div>
              </div>

              {isSelected && (
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: activeTheme.ui.accent }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
