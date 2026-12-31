import { Suspense, lazy, useCallback, useMemo, useRef, useState } from 'react';
import { Lock, Maximize2, Move3d, RotateCcw } from 'lucide-react';
import type {
  CaroBoardSize,
  CaroCoord,
  CaroMark,
  CaroMoveRecord,
  CaroRuleMode,
} from '../engine/caroGame';
import type { ChessTheme } from '../themes/chessThemes';
import type { BoardRenderMode } from './ChessBoard';
import { CaroBoard2DView } from './CaroBoard2DView';

const CaroCanvas3D = lazy(() => import('./three/CaroCanvas3D'));

export interface CaroBoardProps {
  board: (CaroMark | null)[][];
  boardSize: CaroBoardSize;
  ruleMode: CaroRuleMode;
  turn: CaroMark;
  theme: ChessTheme;
  boardRenderMode: BoardRenderMode;
  freeCameraOrbit: boolean;
  onToggleFreeOrbit: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  lastMove: CaroMoveRecord | null;
  winningLine: CaroCoord[];
  disabled: boolean;
  reducedMotion: boolean;
  lastMoveEventSeq: number;
  onCellClick: (row: number, col: number) => void;
}

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function CaroBoard({
  board,
  boardSize,
  ruleMode,
  turn,
  theme,
  boardRenderMode,
  freeCameraOrbit,
  onToggleFreeOrbit,
  isFullscreen,
  onToggleFullscreen,
  lastMove,
  winningLine,
  disabled,
  reducedMotion,
  lastMoveEventSeq,
  onCellClick,
}: CaroBoardProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [resetCameraSeq, setResetCameraSeq] = useState(0);
  const webglSupported = useMemo(() => detectWebGLSupport(), []);

  const use3D = boardRenderMode === '3d' && webglSupported;

  const handleShake2D = useCallback((cls: string) => {
    const el = wrapperRef.current;
    if (!el) return;
    el.classList.remove('shake-soft', 'shake-heavy', 'shake-king');
    void el.offsetWidth;
    el.classList.add(cls);
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={
        isFullscreen && use3D
          ? 'relative w-full h-full p-0 rounded-none'
          : 'relative rounded-2xl p-2 sm:p-2.5 transition-shadow duration-300'
      }
      style={
        isFullscreen && use3D
          ? { background: theme.materials3d.fogColor }
          : isFullscreen && !use3D
            ? {
                background: theme.board.border,
                boxShadow: theme.board.frameShadow,
                width: 'min(calc(100vw - 32px), calc(100vh - 44px))',
                height: 'min(calc(100vw - 32px), calc(100vh - 44px))',
              }
            : {
                background: theme.board.border,
                boxShadow: theme.board.frameShadow,
              }
      }
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) {
          e.currentTarget.classList.remove('shake-soft', 'shake-heavy', 'shake-king');
        }
      }}
    >
      <div
        data-testid="caro-board"
        data-board-mode={boardRenderMode}
        data-engine={boardRenderMode === '3d' ? 'threejs-r3f' : 'flat-2d'}
        data-board-size={String(boardSize)}
        data-rule-mode={ruleMode}
        data-free-orbit={freeCameraOrbit ? 'true' : 'false'}
        data-fullscreen={isFullscreen ? 'true' : 'false'}
        className={
          isFullscreen && use3D
            ? 'relative w-full h-full overflow-hidden rounded-none'
            : `relative w-full aspect-square rounded-xl ${
                use3D ? 'overflow-hidden' : 'overflow-visible'
              }`
        }
        style={{ backgroundColor: theme.materials3d.fogColor }}
      >
        {use3D ? (
          <>
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center text-xs font-semibold opacity-80">
                  Đang khởi tạo bàn cờ Ca Rô 3D…
                </div>
              }
            >
              <CaroCanvas3D
                board={board}
                boardSize={boardSize}
                turn={turn}
                theme={theme}
                freeCameraOrbit={freeCameraOrbit}
                lastMove={lastMove}
                winningLine={winningLine}
                disabled={disabled}
                reducedMotion={reducedMotion}
                lastMoveEventSeq={lastMoveEventSeq}
                resetCameraSeq={resetCameraSeq}
                isFullscreen={isFullscreen}
                onCellClick={onCellClick}
              />
            </Suspense>

            {!isFullscreen && (
              <>
                <button
                  type="button"
                  data-testid="btn-reset-camera"
                  onClick={() => setResetCameraSeq((s) => s + 1)}
                  className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold backdrop-blur-sm transition cursor-pointer hover:brightness-110"
                  style={{
                    background: 'rgba(10, 16, 28, 0.72)',
                    borderColor: theme.ui.surfaceBorder,
                    color: theme.ui.textPrimary,
                  }}
                >
                  <RotateCcw className="h-3 w-3" style={{ color: theme.ui.accent }} />
                  Đặt lại góc 3D
                </button>

                <button
                  type="button"
                  data-testid="board-free-orbit-toggle"
                  aria-pressed={freeCameraOrbit}
                  onClick={onToggleFreeOrbit}
                  className="absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold backdrop-blur-sm transition cursor-pointer hover:brightness-110"
                  style={{
                    background: freeCameraOrbit ? 'rgba(10, 16, 28, 0.78)' : 'rgba(15, 23, 42, 0.88)',
                    borderColor: freeCameraOrbit ? theme.ui.accent : theme.ui.surfaceBorder,
                    color: freeCameraOrbit ? theme.ui.badgeText : theme.ui.textSecondary,
                  }}
                >
                  {freeCameraOrbit ? (
                    <Move3d className="h-3 w-3" style={{ color: theme.ui.accent }} />
                  ) : (
                    <Lock className="h-3 w-3" />
                  )}
                  {freeCameraOrbit ? 'Xoay 3D tự do: BẬT' : 'Đã khóa góc 3D'}
                </button>

                <button
                  type="button"
                  data-testid="board-fullscreen-toggle"
                  onClick={onToggleFullscreen}
                  className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold backdrop-blur-sm transition cursor-pointer hover:brightness-110"
                  style={{
                    background: 'rgba(10, 16, 28, 0.72)',
                    borderColor: theme.ui.surfaceBorder,
                    color: theme.ui.textPrimary,
                  }}
                >
                  <Maximize2 className="h-3 w-3" style={{ color: theme.ui.accent }} />
                  Toàn màn hình
                </button>
              </>
            )}
          </>
        ) : (
          <CaroBoard2DView
            board={board}
            boardSize={boardSize}
            turn={turn}
            theme={theme}
            lastMove={lastMove}
            winningLine={winningLine}
            disabled={disabled}
            reducedMotion={reducedMotion}
            lastMoveEventSeq={lastMoveEventSeq}
            onCellClick={onCellClick}
            onShake={handleShake2D}
          />
        )}
      </div>
    </div>
  );
}
