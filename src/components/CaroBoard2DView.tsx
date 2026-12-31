import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatCaroCoord,
  getCaroStarPoints,
  type CaroBoardSize,
  type CaroCoord,
  type CaroMark,
  type CaroMoveRecord,
} from '../engine/caroGame';
import type { ChessTheme } from '../themes/chessThemes';
import { CaroMarkSvg } from './CaroMarkSvg';

export interface CaroBoard2DViewProps {
  board: (CaroMark | null)[][];
  boardSize: CaroBoardSize;
  turn: CaroMark;
  theme: ChessTheme;
  lastMove: CaroMoveRecord | null;
  winningLine: CaroCoord[];
  disabled: boolean;
  reducedMotion: boolean;
  lastMoveEventSeq: number;
  onCellClick: (row: number, col: number) => void;
  onShake?: (cls: string) => void;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export function CaroBoard2DView({
  board,
  boardSize,
  turn,
  theme,
  lastMove,
  winningLine,
  disabled,
  reducedMotion,
  lastMoveEventSeq,
  onCellClick,
  onShake,
}: CaroBoard2DViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastEmittedSeqRef = useRef(0);
  const [hoverCell, setHoverCell] = useState<string | null>(null);

  const starSet = useMemo(() => {
    const s = new Set<string>();
    for (const pt of getCaroStarPoints(boardSize)) {
      s.add(`${pt.row}-${pt.col}`);
    }
    return s;
  }, [boardSize]);

  const winSet = useMemo(() => {
    const s = new Set<string>();
    for (const pt of winningLine) {
      s.add(`${pt.row}-${pt.col}`);
    }
    return s;
  }, [winningLine]);

  const fileLabels = useMemo(
    () => Array.from({ length: boardSize }, (_, i) => String.fromCharCode(65 + i)),
    [boardSize]
  );
  const rankLabels = useMemo(
    () => Array.from({ length: boardSize }, (_, i) => String(boardSize - i)),
    [boardSize]
  );

  // Trigger lightweight 2D canvas burst on move / win
  useEffect(() => {
    if (lastMoveEventSeq === 0) {
      lastEmittedSeqRef.current = 0;
      return;
    }
    if (!lastMove || lastMoveEventSeq === lastEmittedSeqRef.current) return;
    lastEmittedSeqRef.current = lastMoveEventSeq;

    if (lastMove.isWin && !reducedMotion) {
      onShake?.('shake-king');
    } else if (lastMove.isOpenFour && !reducedMotion) {
      onShake?.('shake-soft');
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = container.getBoundingClientRect();
    const size = Math.max(200, Math.round(rect.width));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cellPx = size / boardSize;
    const cx = (lastMove.col + 0.5) * cellPx;
    const cy = (lastMove.row + 0.5) * cellPx;
    const count = lastMove.isWin ? (reducedMotion ? 16 : 44) : reducedMotion ? 6 : 16;
    const color = lastMove.isWin
      ? theme.vfx.palette.primary
      : lastMove.mark === 'X'
        ? '#ef4444'
        : '#38bdf8';

    const particles: BurstParticle[] = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = (lastMove.isWin ? 95 : 42) * (0.5 + Math.random() * 0.9);
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color: i % 3 === 0 ? theme.vfx.palette.primary : color,
        size: lastMove.isWin ? 3.5 + Math.random() * 2.5 : 2 + Math.random() * 1.6,
        life: 0,
        maxLife: lastMove.isWin ? 0.68 : 0.36,
      };
    });

    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      ctx.clearRect(0, 0, size, size);
      let alive = false;
      for (const p of particles) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        alive = true;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (alive) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, size, size);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [lastMoveEventSeq, lastMove, boardSize, theme, reducedMotion, onShake]);

  const winStart = winningLine.length >= 2 ? winningLine[0] : null;
  const winEnd = winningLine.length >= 2 ? winningLine[winningLine.length - 1] : null;

  return (
    <div
      className="relative flex h-full w-full flex-col select-none rounded-xl p-2 sm:p-3"
      style={{
        background: theme.board.light,
        color: theme.board.coordLight,
      }}
    >
      {/* Main board area with rank labels on left */}
      <div className="flex flex-1 min-h-0 gap-1">
        {/* Left rank coordinates */}
        <div
          className="grid shrink-0 w-4 sm:w-5 text-[9px] sm:text-[10px] font-bold opacity-70"
          style={{ gridTemplateRows: `repeat(${boardSize}, minmax(0, 1fr))` }}
        >
          {rankLabels.map((rank) => (
            <span key={rank} className="flex items-center justify-center leading-none">
              {rank}
            </span>
          ))}
        </div>

        {/* Grid container */}
        <div ref={containerRef} className="relative flex-1 min-w-0 min-h-0 aspect-square">
          <div
            className="grid h-full w-full border-t border-l"
            style={{
              gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${boardSize}, minmax(0, 1fr))`,
              borderColor: `${theme.board.dark}66`,
            }}
          >
            {board.map((rowCells, row) =>
              rowCells.map((mark, col) => {
                const key = `${row}-${col}`;
                const coordLabel = formatCaroCoord(row, col, boardSize);
                const isLastMove = lastMove?.row === row && lastMove?.col === col;
                const isWinning = winSet.has(key);
                const isStar = starSet.has(key);
                const isHovered = hoverCell === key && !mark && !disabled;

                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={coordLabel}
                    data-cell={key}
                    data-mark={mark ?? ''}
                    data-last-move={isLastMove ? 'true' : 'false'}
                    data-winning={isWinning ? 'true' : 'false'}
                    disabled={disabled}
                    onClick={() => onCellClick(row, col)}
                    onMouseEnter={() => setHoverCell(key)}
                    onMouseLeave={() => setHoverCell((prev) => (prev === key ? null : prev))}
                    className={`relative flex items-center justify-center border-r border-b p-[2px] transition-colors ${
                      disabled ? 'cursor-default' : mark ? 'cursor-default' : 'cursor-pointer'
                    }`}
                    style={{
                      borderColor: `${theme.board.dark}55`,
                      background: isWinning
                        ? `${theme.ui.accent}44`
                        : isLastMove
                          ? theme.board.selectedOverlay
                          : isHovered
                            ? `${theme.ui.accent}22`
                            : 'transparent',
                    }}
                  >
                    {!mark && isStar && (
                      <span
                        className="h-1.5 w-1.5 rounded-full opacity-55"
                        style={{ backgroundColor: theme.board.dark }}
                      />
                    )}

                    {mark && (
                      <CaroMarkSvg
                        mark={mark}
                        theme={theme}
                        isWinning={isWinning}
                        className="h-full w-full"
                      />
                    )}

                    {isHovered && (
                      <div className="pointer-events-none absolute inset-[2px] opacity-35">
                        <CaroMarkSvg mark={turn} theme={theme} className="h-full w-full" />
                      </div>
                    )}

                    {isLastMove && !isWinning && (
                      <span
                        className="pointer-events-none absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: theme.ui.accent }}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Winning strike-through line */}
          {winStart && winEnd && (
            <svg
              viewBox={`0 0 ${boardSize} ${boardSize}`}
              className="pointer-events-none absolute inset-0 h-full w-full z-10"
              aria-hidden="true"
            >
              <line
                x1={winStart.col + 0.5}
                y1={winStart.row + 0.5}
                x2={winEnd.col + 0.5}
                y2={winEnd.row + 0.5}
                stroke={theme.ui.accent}
                strokeWidth={0.28}
                strokeLinecap="round"
                opacity={0.9}
              />
              <line
                x1={winStart.col + 0.5}
                y1={winStart.row + 0.5}
                x2={winEnd.col + 0.5}
                y2={winEnd.row + 0.5}
                stroke="#fef9c3"
                strokeWidth={0.12}
                strokeLinecap="round"
                opacity={0.95}
              />
            </svg>
          )}

          {/* Burst VFX overlay canvas */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full z-20"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Bottom file coordinates */}
      <div className="mt-1 flex gap-1">
        <span className="w-4 sm:w-5 shrink-0" />
        <div
          className="grid flex-1 text-[9px] sm:text-[10px] font-bold opacity-70"
          style={{ gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))` }}
        >
          {fileLabels.map((file) => (
            <span key={file} className="flex items-center justify-center leading-none">
              {file}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
