import {
  Flag,
  Handshake,
  Lock,
  Maximize2,
  Move3d,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CLOCK_PRESETS, type ClockPresetId } from '../engine/chessClock';
import type { CaroBoardSize, CaroRuleMode } from '../engine/caroGame';
import type { ChessTheme } from '../themes/chessThemes';
import type { BoardRenderMode } from './ChessBoard';

export interface CaroControlPanelProps {
  theme: ChessTheme;
  boardSize: CaroBoardSize;
  onChangeBoardSize: (size: CaroBoardSize) => void;
  ruleMode: CaroRuleMode;
  onChangeRuleMode: (mode: CaroRuleMode) => void;
  boardRenderMode: BoardRenderMode;
  onChangeBoardRenderMode: (mode: BoardRenderMode) => void;
  freeCameraOrbit: boolean;
  onToggleFreeOrbit: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  clockPresetId: ClockPresetId;
  onChangeClockPreset: (presetId: ClockPresetId) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  muted: boolean;
  onToggleMute: () => void;
  canUndo: boolean;
  isPlaying: boolean;
  onUndo: () => void;
  onOfferDraw: () => void;
  onResign: () => void;
  onNewGame: () => void;
}

export function CaroControlPanel({
  theme,
  boardSize,
  onChangeBoardSize,
  ruleMode,
  onChangeRuleMode,
  boardRenderMode,
  onChangeBoardRenderMode,
  freeCameraOrbit,
  onToggleFreeOrbit,
  isFullscreen,
  onToggleFullscreen,
  clockPresetId,
  onChangeClockPreset,
  reducedMotion,
  onToggleReducedMotion,
  muted,
  onToggleMute,
  canUndo,
  isPlaying,
  onUndo,
  onOfferDraw,
  onResign,
  onNewGame,
}: CaroControlPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <div
        className="rounded-2xl border p-3.5 flex flex-col gap-3"
        style={{
          background: theme.ui.surfaceBg,
          borderColor: theme.ui.surfaceBorder,
        }}
      >
        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="caro-btn-undo"
            disabled={!canUndo}
            onClick={onUndo}
            className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              borderColor: theme.ui.surfaceBorder,
              color: theme.ui.textPrimary,
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Hoàn tác
          </button>

          <button
            type="button"
            data-testid="caro-btn-new-game"
            onClick={onNewGame}
            className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer hover:brightness-110"
            style={{
              background: theme.ui.accent,
              color: theme.ui.accentText,
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Ván mới
          </button>

          <button
            type="button"
            data-testid="caro-btn-draw"
            disabled={!isPlaying}
            onClick={onOfferDraw}
            className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              borderColor: theme.ui.surfaceBorder,
              color: theme.ui.textPrimary,
            }}
          >
            <Handshake className="h-3.5 w-3.5" />
            Hòa cờ
          </button>

          <button
            type="button"
            data-testid="caro-btn-resign"
            disabled={!isPlaying}
            onClick={onResign}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/35 px-3 py-2 text-xs font-semibold text-red-400 transition cursor-pointer hover:bg-red-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Flag className="h-3.5 w-3.5" />
            Đầu hàng
          </button>
        </div>

        {/* Board size */}
        <div>
          <span
            className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider"
            style={{ color: theme.ui.textSecondary }}
          >
            Kích thước bàn
          </span>
          <div className="grid grid-cols-2 gap-1 rounded-xl p-1 border" style={{ borderColor: theme.ui.surfaceBorder }}>
            {([15, 19] as const).map((sz) => {
              const active = boardSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  data-testid={`caro-size-${sz}`}
                  aria-pressed={active}
                  onClick={() => onChangeBoardSize(sz)}
                  className="rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer"
                  style={{
                    background: active ? theme.ui.accent : 'transparent',
                    color: active ? theme.ui.accentText : theme.ui.textSecondary,
                  }}
                >
                  {sz}×{sz}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rule mode */}
        <div>
          <span
            className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider"
            style={{ color: theme.ui.textSecondary }}
          >
            Luật thắng
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            {(
              [
                { id: 'block-two-ends', label: 'Chặn 2 đầu (VN)' },
                { id: 'freestyle', label: '5 quân tự do' },
              ] as const
            ).map((rule) => {
              const active = ruleMode === rule.id;
              return (
                <button
                  key={rule.id}
                  type="button"
                  data-testid={`caro-rule-${rule.id}`}
                  aria-pressed={active}
                  onClick={() => onChangeRuleMode(rule.id)}
                  className="rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer text-left"
                  style={{
                    background: active ? theme.ui.badgeBg : 'transparent',
                    borderColor: active ? theme.ui.accent : theme.ui.surfaceBorder,
                    color: active ? theme.ui.badgeText : theme.ui.textSecondary,
                  }}
                >
                  {rule.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Board render mode: 3D vs 2D */}
        <div>
          <span
            className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider"
            style={{ color: theme.ui.textSecondary }}
          >
            Chế độ bàn cờ
          </span>
          <div className="grid grid-cols-2 gap-1 rounded-xl p-1 border" style={{ borderColor: theme.ui.surfaceBorder }}>
            {(
              [
                { id: '3d', label: 'Bàn cờ 3D' },
                { id: '2d', label: 'Bàn cờ 2D' },
              ] as const
            ).map((opt) => {
              const active = boardRenderMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`caro-board-mode-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => onChangeBoardRenderMode(opt.id)}
                  className="rounded-lg py-1.5 text-[11px] font-bold transition cursor-pointer"
                  style={{
                    background: active ? theme.ui.accent : 'transparent',
                    color: active ? theme.ui.accentText : theme.ui.textSecondary,
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            data-testid="caro-btn-fullscreen-board"
            aria-pressed={isFullscreen}
            onClick={onToggleFullscreen}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer hover:brightness-110"
            style={{
              background: theme.ui.badgeBg,
              borderColor: theme.ui.accent,
              color: theme.ui.badgeText,
            }}
          >
            <Maximize2 className="h-3.5 w-3.5" style={{ color: theme.ui.accent }} />
            Toàn màn hình bàn cờ
          </button>

          {boardRenderMode === '3d' && (
            <button
              type="button"
              data-testid="caro-btn-free-orbit"
              aria-pressed={freeCameraOrbit}
              onClick={onToggleFreeOrbit}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer hover:brightness-110"
              style={{
                background: freeCameraOrbit ? theme.ui.badgeBg : 'transparent',
                borderColor: freeCameraOrbit ? theme.ui.accent : theme.ui.surfaceBorder,
                color: freeCameraOrbit ? theme.ui.badgeText : theme.ui.textSecondary,
              }}
            >
              {freeCameraOrbit ? (
                <Move3d className="h-3.5 w-3.5" style={{ color: theme.ui.accent }} />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              Xoay 3D tự do: {freeCameraOrbit ? 'BẬT' : 'TẮT'}
            </button>
          )}
        </div>

        {/* Clock presets */}
        <div>
          <div
            className="mb-1.5 text-[11px] font-bold uppercase tracking-wider"
            style={{ color: theme.ui.textSecondary }}
          >
            Đồng hồ thi đấu
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {CLOCK_PRESETS.map((preset) => {
              const active = clockPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`caro-clock-preset-${preset.id}`}
                  onClick={() => onChangeClockPreset(preset.id)}
                  className="rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer"
                  style={{
                    background: active ? theme.ui.badgeBg : 'transparent',
                    borderColor: active ? theme.ui.accent : theme.ui.surfaceBorder,
                    color: active ? theme.ui.badgeText : theme.ui.textSecondary,
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* VFX & Sound toggles */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="caro-btn-vfx-mode"
            onClick={onToggleReducedMotion}
            className="flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer"
            style={{
              background: !reducedMotion ? theme.ui.badgeBg : 'transparent',
              borderColor: !reducedMotion ? theme.ui.accent : theme.ui.surfaceBorder,
              color: !reducedMotion ? theme.ui.badgeText : theme.ui.textSecondary,
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            VFX: {reducedMotion ? 'Nhẹ' : 'Đầy đủ'}
          </button>

          <button
            type="button"
            data-testid="caro-btn-sound"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer"
            style={{
              background: !muted ? theme.ui.badgeBg : 'transparent',
              borderColor: !muted ? theme.ui.accent : theme.ui.surfaceBorder,
              color: !muted ? theme.ui.badgeText : theme.ui.textSecondary,
            }}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {muted ? 'Đã tắt tiếng' : 'Âm thanh'}
          </button>
        </div>
      </div>
    </div>
  );
}
