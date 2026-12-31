import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crown } from 'lucide-react';
import type { Color, MoveRecord, PieceCell, PieceSymbol, Square } from '../engine/chessGame';
import type { LegalTarget } from '../engine/pieceGuide';
import type { ChessTheme } from '../themes/chessThemes';
import {
  PIECE_VFX_CONFIG,
  buildLiftVfxEvent,
  buildVfxEventsForMove,
  squareToCanvasPoint,
} from '../vfx/pieceVfxConfig';
import { Vfx2DOverlayEngine } from '../vfx/vfx2dOverlay';
import type { BoardViewMode } from './ChessBoard';
import { PieceSvg } from './PieceSvg';

interface FlyingPieceAnim {
  id: string;
  piece: PieceSymbol;
  color: Color;
  from: Square;
  to: Square;
  startTime: number;
  durationMs: number;
  arcHeight: number;
  peakScale: number;
}

export interface Board2DViewProps {
  board: (PieceCell | null)[][];
  turn: Color;
  theme: ChessTheme;
  playerNames: { w: string; b: string };
  viewMode: BoardViewMode;
  isBoardFlipped: boolean;
  selectedSquare: Square | null;
  legalTargets: LegalTarget[];
  lastMove: MoveRecord | null;
  checkSquare: Square | null;
  disabled: boolean;
  reducedMotion: boolean;
  lastMoveEventSeq: number;
  onSquareClick: (square: Square) => void;
  onPieceDrop: (from: Square, to: Square) => void;
  onShake?: (cls: string) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export function Board2DView({
  board,
  turn,
  theme,
  playerNames,
  viewMode,
  isBoardFlipped,
  selectedSquare,
  legalTargets,
  lastMove,
  checkSquare,
  disabled,
  reducedMotion,
  lastMoveEventSeq,
  onSquareClick,
  onPieceDrop,
  onShake,
}: Board2DViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const vfxRef = useRef(new Vfx2DOverlayEngine());
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const animSeqRef = useRef(0);
  const lastEmittedSeqRef = useRef(0);
  const prevSelectedRef = useRef<Square | null>(null);
  const flyingRef = useRef<FlyingPieceAnim[]>([]);
  const boardSizeRef = useRef(560);

  const [boardSize, setBoardSize] = useState(560);
  const [flyingAnims, setFlyingAnims] = useState<FlyingPieceAnim[]>([]);
  const [animNow, setAnimNow] = useState(0);
  const [dragFrom, setDragFrom] = useState<Square | null>(null);
  const [dragOver, setDragOver] = useState<Square | null>(null);

  flyingRef.current = flyingAnims;
  boardSizeRef.current = boardSize;

  useEffect(() => {
    vfxRef.current.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      const size = Math.max(240, Math.round(rect.width));
      setBoardSize(size);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const obs = new ResizeObserver(syncSize);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const clearCanvas2D = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, boardSizeRef.current, boardSizeRef.current);
    }
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    lastFrameRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(250, Math.max(1, now - lastFrameRef.current));
      lastFrameRef.current = now;
      vfxRef.current.step(dt);
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (vfxRef.current.hasActiveEffects()) {
            vfxRef.current.render(ctx, boardSizeRef.current, boardSizeRef.current);
          } else {
            ctx.clearRect(0, 0, boardSizeRef.current, boardSizeRef.current);
          }
        }
      }
      setAnimNow(now);
      setFlyingAnims((prev) => {
        if (prev.length === 0) return prev;
        const alive = prev.filter((a) => now - a.startTime < a.durationMs);
        return alive.length === prev.length ? prev : alive;
      });
      if (vfxRef.current.hasActiveEffects() || flyingRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const pieceAtSquare = useMemo(() => {
    const map = new Map<Square, PieceCell>();
    for (const row of board) {
      for (const cell of row) {
        if (cell) map.set(cell.square, cell);
      }
    }
    return map;
  }, [board]);

  useEffect(() => {
    if (selectedSquare === prevSelectedRef.current) return;
    prevSelectedRef.current = selectedSquare;
    if (!selectedSquare) return;
    const cell = pieceAtSquare.get(selectedSquare);
    if (!cell) return;
    const evt = buildLiftVfxEvent(selectedSquare, cell.type, cell.color, theme, isBoardFlipped, boardSize);
    vfxRef.current.emit([evt], theme);
    ensureLoop();
  }, [selectedSquare, pieceAtSquare, theme, isBoardFlipped, boardSize, ensureLoop]);

  useEffect(() => {
    if (lastMoveEventSeq === 0) {
      lastEmittedSeqRef.current = 0;
      prevSelectedRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      vfxRef.current.clear();
      clearCanvas2D();
      flyingRef.current = [];
      setFlyingAnims([]);
      return;
    }
    if (!lastMove || lastMoveEventSeq === lastEmittedSeqRef.current) return;
    lastEmittedSeqRef.current = lastMoveEventSeq;

    const now = performance.now();
    const profile = PIECE_VFX_CONFIG[lastMove.piece].motionProfile;
    const duration = reducedMotion ? Math.round(profile.durationMs * 0.55) : profile.durationMs;
    const newAnims: FlyingPieceAnim[] = [
      {
        id: `m-${++animSeqRef.current}`,
        piece: lastMove.isPromotion && lastMove.promotedTo ? lastMove.promotedTo : lastMove.piece,
        color: lastMove.color,
        from: lastMove.from,
        to: lastMove.to,
        startTime: now,
        durationMs: duration,
        arcHeight: reducedMotion ? 0 : profile.arcHeight,
        peakScale: reducedMotion ? 1.02 : profile.peakScale,
      },
    ];
    if (lastMove.isCastling && lastMove.castlingRookMove) {
      newAnims.push({
        id: `r-${++animSeqRef.current}`,
        piece: 'r',
        color: lastMove.color,
        from: lastMove.castlingRookMove.from,
        to: lastMove.castlingRookMove.to,
        startTime: now,
        durationMs: duration,
        arcHeight: 0,
        peakScale: 1.05,
      });
    }
    flyingRef.current = [...flyingRef.current, ...newAnims];
    setFlyingAnims(flyingRef.current);
    setAnimNow(now);

    const shake = vfxRef.current.emit(buildVfxEventsForMove(lastMove, theme, isBoardFlipped, boardSize), theme);
    if (shake !== 'none' && onShake) {
      onShake(shake === 'king' ? 'shake-king' : shake === 'heavy' ? 'shake-heavy' : 'shake-soft');
    }
    ensureLoop();
  }, [lastMoveEventSeq, lastMove, theme, isBoardFlipped, boardSize, reducedMotion, ensureLoop, clearCanvas2D, onShake]);

  const legalMap = useMemo(() => {
    const map = new Map<Square, LegalTarget>();
    for (const t of legalTargets) map.set(t.to, t);
    return map;
  }, [legalTargets]);

  const hiddenTargets = useMemo(() => new Set(flyingAnims.map((a) => a.to)), [flyingAnims]);
  const renderedRanks = isBoardFlipped ? [...RANKS].reverse() : RANKS;
  const renderedFiles = isBoardFlipped ? [...FILES].reverse() : FILES;
  const sqSize = boardSize / 8;

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full grid grid-cols-8 grid-rows-8 rounded-lg overflow-visible select-none ${theme.board.textureClass}`}
    >
      {renderedRanks.map((rank, rowIdx) =>
        renderedFiles.map((file, colIdx) => {
          const square = `${file}${rank}` as Square;
          const isLight = (FILES.indexOf(file) + Number(rank)) % 2 === 1;
          const cell = pieceAtSquare.get(square) ?? null;
          const isSelected = selectedSquare === square;
          const isLastMoveSq = lastMove !== null && (lastMove.from === square || lastMove.to === square);
          const legalInfo = legalMap.get(square);
          const isLegal = Boolean(legalInfo);
          const isCaptureTarget = legalInfo?.isCapture === true || legalInfo?.moveKind === 'en-passant';
          const isChecked = checkSquare === square;
          const isDragOver = dragOver === square;
          const hideForFlight = hiddenTargets.has(square);
          const shouldRotateBlack = viewMode === 'tabletop' && cell?.color === 'b';
          const isLifted = isSelected && Boolean(cell) && !hideForFlight;

          const cornerClass =
            rowIdx === 0 && colIdx === 0
              ? 'rounded-tl-lg'
              : rowIdx === 0 && colIdx === 7
                ? 'rounded-tr-lg'
                : rowIdx === 7 && colIdx === 0
                  ? 'rounded-bl-lg'
                  : rowIdx === 7 && colIdx === 7
                    ? 'rounded-br-lg'
                    : '';

          const liftClass = isLifted
            ? reducedMotion
              ? shouldRotateBlack
                ? 'piece-lifted-reduced-tabletop'
                : 'piece-lifted-reduced'
              : shouldRotateBlack
                ? 'piece-lifted-tabletop'
                : 'piece-lifted'
            : shouldRotateBlack
              ? 'rotate-180'
              : '';

          const isKingTopSide = cell?.color === 'b' ? !isBoardFlipped : isBoardFlipped;
          const horizAlign =
            colIdx === 0 ? 'left-0' : colIdx === 7 ? 'right-0' : 'left-1/2 -translate-x-1/2';
          const nameplatePosClass = isKingTopSide
            ? `-top-3 sm:-top-3.5 ${horizAlign}`
            : `-bottom-3 sm:-bottom-3.5 ${horizAlign}`;

          const specialLabel =
            legalInfo?.moveKind === 'en-passant'
              ? 'Qua đường'
              : legalInfo?.moveKind === 'castle'
                ? 'Nhập thành'
                : legalInfo?.moveKind === 'promotion'
                  ? 'Phong cấp'
                  : isCaptureTarget
                    ? 'Ăn'
                    : null;

          return (
            <button
              key={square}
              type="button"
              aria-label={square}
              data-square={square}
              data-piece-on-square={cell ? `${cell.color}${cell.type}` : ''}
              data-legal={isLegal ? 'true' : 'false'}
              data-move-kind={legalInfo?.moveKind ?? ''}
              data-rotated={shouldRotateBlack ? 'true' : 'false'}
              disabled={disabled}
              onClick={() => onSquareClick(square)}
              onDragOver={(e) => {
                if (disabled) return;
                e.preventDefault();
                if (dragOver !== square) setDragOver(square);
              }}
              onDragLeave={() => {
                if (dragOver === square) setDragOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const from = (e.dataTransfer.getData('text/plain') || dragFrom) as Square | null;
                setDragFrom(null);
                if (from && from !== square) onPieceDrop(from, square);
              }}
              className={`relative flex items-center justify-center p-0 m-0 border-0 outline-none focus-visible:z-30 focus-visible:ring-2 focus-visible:ring-yellow-400 transition-[filter] duration-150 ${cornerClass} ${
                isLifted ? 'z-30' : ''
              } ${disabled ? 'cursor-default' : 'cursor-pointer hover:brightness-110'} ${
                isChecked ? 'check-square-pulse' : ''
              }`}
              style={{ backgroundColor: isLight ? theme.board.light : theme.board.dark }}
            >
              {isLastMoveSq && (
                <span className={`pointer-events-none absolute inset-0 ${cornerClass}`} style={{ backgroundColor: theme.board.lastMoveOverlay }} />
              )}
              {isSelected && (
                <span
                  className={`pointer-events-none absolute inset-0 ${cornerClass}`}
                  style={{ backgroundColor: theme.board.selectedOverlay, boxShadow: `inset 0 0 0 2.5px ${theme.ui.accent}` }}
                />
              )}
              {isLegal && !isCaptureTarget && (
                <span
                  className={`pointer-events-none absolute inset-0 ${cornerClass}`}
                  style={{
                    background:
                      legalInfo?.moveKind === 'castle' || legalInfo?.moveKind === 'promotion'
                        ? 'rgba(56, 189, 248, 0.24)'
                        : 'rgba(250, 204, 21, 0.14)',
                  }}
                />
              )}
              {isDragOver && (
                <span
                  className={`pointer-events-none absolute inset-0 ${cornerClass}`}
                  style={{ boxShadow: `inset 0 0 0 3px ${theme.board.hintRing}` }}
                />
              )}
              {colIdx === 0 && (
                <span
                  className="pointer-events-none absolute top-0.5 left-1 text-[10px] sm:text-[11px] font-bold leading-none opacity-80"
                  style={{ color: isLight ? theme.board.coordLight : theme.board.coordDark }}
                >
                  {rank}
                </span>
              )}
              {rowIdx === 7 && (
                <span
                  className="pointer-events-none absolute bottom-0.5 right-1 text-[10px] sm:text-[11px] font-bold leading-none opacity-80"
                  style={{ color: isLight ? theme.board.coordLight : theme.board.coordDark }}
                >
                  {file}
                </span>
              )}
              {isLifted && (
                <span
                  data-testid="lifted-shadow"
                  className={`pointer-events-none absolute z-10 left-1/2 bottom-[10%] w-[62%] h-[20%] rounded-full bg-black/55 blur-[2px] ${
                    reducedMotion ? '-translate-x-1/2 scale-90 opacity-45' : 'piece-shadow-floating'
                  }`}
                />
              )}
              {cell?.type === 'k' && (
                <span
                  data-testid={`king-nameplate-${cell.color}`}
                  className={`pointer-events-none absolute z-[25] inline-flex w-max items-center gap-1 rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold leading-none shadow-lg border whitespace-nowrap ${nameplatePosClass} ${
                    shouldRotateBlack ? 'rotate-180' : ''
                  }`}
                  style={{
                    background: cell.color === 'w' ? 'rgba(248,250,252,0.96)' : 'rgba(15,23,42,0.96)',
                    color: cell.color === 'w' ? '#0f172a' : '#f8fafc',
                    borderColor: theme.ui.accent,
                  }}
                >
                  <Crown className="h-2.5 w-2.5 shrink-0" style={{ color: theme.ui.accent }} />
                  <span>{playerNames[cell.color]}</span>
                </span>
              )}
              {cell && (
                <div
                  data-lifted={isLifted ? 'true' : 'false'}
                  draggable={!disabled && cell.color === turn}
                  onDragStart={(e) => {
                    if (disabled || cell.color !== turn) {
                      e.preventDefault();
                      return;
                    }
                    setDragFrom(square);
                    e.dataTransfer.setData('text/plain', square);
                    e.dataTransfer.effectAllowed = 'move';
                    if (selectedSquare !== square) onSquareClick(square);
                  }}
                  onDragEnd={() => {
                    setDragFrom(null);
                    setDragOver(null);
                  }}
                  className={`relative z-20 w-[88%] h-[88%] flex items-center justify-center transition-transform duration-150 ${
                    hideForFlight ? 'opacity-0' : 'opacity-100'
                  } ${liftClass}`}
                >
                  <PieceSvg type={cell.type} color={cell.color} themeId={theme.id} />
                </div>
              )}
              {isLegal && !isCaptureTarget && (
                <span className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-0.5">
                  <span
                    className={`h-[30%] w-[30%] rounded-full shadow-md border-2 border-white/80 ${
                      reducedMotion ? '' : 'legal-beacon-pulse'
                    }`}
                    style={{ backgroundColor: theme.board.hintDot }}
                  />
                  <span
                    className="rounded px-1 py-0 text-[8px] sm:text-[9px] font-bold leading-tight text-white shadow"
                    style={{
                      backgroundColor:
                        legalInfo?.moveKind === 'castle' || legalInfo?.moveKind === 'promotion'
                          ? 'rgba(2, 132, 199, 0.9)'
                          : 'rgba(15, 23, 42, 0.78)',
                    }}
                  >
                    {specialLabel ?? square}
                  </span>
                </span>
              )}
              {isLegal && isCaptureTarget && (
                <span className="pointer-events-none absolute inset-0 z-30 flex items-end justify-center pb-0.5">
                  <span
                    className="absolute inset-[5%] rounded-lg border-[3px]"
                    style={{
                      borderColor: theme.vfx.palette.capture,
                      boxShadow: `inset 0 0 12px ${theme.vfx.palette.capture}55`,
                    }}
                  />
                  <span
                    className="relative rounded px-1 py-0 text-[8px] sm:text-[9px] font-extrabold leading-tight text-white shadow"
                    style={{ backgroundColor: theme.vfx.palette.capture }}
                  >
                    {specialLabel ?? 'Ăn'}
                  </span>
                </span>
              )}
            </button>
          );
        })
      )}

      {/* Flying piece animation layer */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-visible">
        {flyingAnims.map((anim) => {
          const p = Math.min(1, Math.max(0, (animNow - anim.startTime) / anim.durationMs));
          const ease = 1 - Math.pow(1 - p, 3);
          const fromPt = squareToCanvasPoint(anim.from, isBoardFlipped, boardSize);
          const toPt = squareToCanvasPoint(anim.to, isBoardFlipped, boardSize);
          const x = fromPt.x + (toPt.x - fromPt.x) * ease;
          const yBase = fromPt.y + (toPt.y - fromPt.y) * ease;
          const arcOffset = Math.sin(p * Math.PI) * anim.arcHeight;
          const scale = 1 + Math.sin(p * Math.PI) * (anim.peakScale - 1);
          const rotate = viewMode === 'tabletop' && anim.color === 'b' ? 180 : 0;
          return (
            <div key={anim.id}>
              {anim.arcHeight > 0 && (
                <div
                  className="absolute rounded-full bg-black/45 blur-[2px]"
                  style={{
                    width: sqSize * 0.56,
                    height: sqSize * 0.2,
                    left: x - sqSize * 0.28,
                    top: yBase + sqSize * 0.22,
                    transform: `scale(${1 - Math.sin(p * Math.PI) * 0.28})`,
                    opacity: 0.6 - Math.sin(p * Math.PI) * 0.25,
                  }}
                />
              )}
              <div
                className="absolute flex items-center justify-center"
                style={{
                  width: sqSize * 0.88,
                  height: sqSize * 0.88,
                  left: x - sqSize * 0.44,
                  top: yBase - arcOffset - sqSize * 0.44,
                  transform: `scale(${scale}) rotate(${rotate}deg)`,
                }}
              >
                <PieceSvg type={anim.piece} color={anim.color} themeId={theme.id} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Canvas 2D VFX overlay */}
      <canvas ref={canvasRef} data-testid="vfx-canvas-2d" className="pointer-events-none absolute inset-0 z-40 w-full h-full" />
    </div>
  );
}
