import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Sparkles, Swords } from 'lucide-react';
import { ChessSoundEngine } from './audio/soundEngine';
import { ChessBoard, type BoardRenderMode, type BoardViewMode } from './components/ChessBoard';
import { ControlPanel } from './components/ControlPanel';
import { GameOverModal } from './components/GameOverModal';
import { PlayerBar } from './components/PlayerBar';
import { PromotionModal } from './components/PromotionModal';
import { ThemePicker } from './components/ThemePicker';
import {
  createClockState,
  switchClockTurn,
  tickClock,
  type ClockPresetId,
  type ClockState,
} from './engine/chessClock';
import {
  createChessGame,
  getBoardSnapshot,
  getLegalMoves,
  isPromotionMove,
  makeMove,
  resetGame,
  undoMove,
  type Color,
  type DrawReason,
  type GameStatus,
  type PieceSymbol,
  type Square,
} from './engine/chessGame';
import {
  PIECE_BEGINNER_GUIDE,
  classifyLegalMove,
  type LegalTarget,
} from './engine/pieceGuide';
import {
  getThemeById,
  loadSavedThemeId,
  saveThemeId,
  type ChessThemeId,
} from './themes/chessThemes';
import { PIECE_VFX_CONFIG } from './vfx/pieceVfxConfig';

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'Tốt',
  n: 'Mã',
  b: 'Tượng',
  r: 'Xe',
  q: 'Hậu',
  k: 'Vua',
};

const PLAYER_NAMES_KEY = 'chess-vfx-player-names';
const FREE_ORBIT_KEY = 'chess-vfx-free-orbit';
const RENDER_MODE_KEY = 'chess-vfx-render-mode';

function loadBoardRenderMode(): BoardRenderMode {
  try {
    return localStorage.getItem(RENDER_MODE_KEY) === '2d' ? '2d' : '3d';
  } catch {
    return '3d';
  }
}

function loadFreeCameraOrbit(): boolean {
  try {
    const raw = localStorage.getItem(FREE_ORBIT_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

function loadPlayerNames(): { w: string; b: string } {
  try {
    const raw = localStorage.getItem(PLAYER_NAMES_KEY);
    if (!raw) return { w: 'Người chơi 1', b: 'Người chơi 2' };
    const parsed = JSON.parse(raw) as Partial<{ w: string; b: string }>;
    return {
      w: typeof parsed.w === 'string' && parsed.w.trim() ? parsed.w : 'Người chơi 1',
      b: typeof parsed.b === 'string' && parsed.b.trim() ? parsed.b : 'Người chơi 2',
    };
  } catch {
    return { w: 'Người chơi 1', b: 'Người chơi 2' };
  }
}

export function App() {
  const gameRef = useRef(createChessGame());
  const soundRef = useRef(new ChessSoundEngine());

  const [snapshot, setSnapshot] = useState(() => getBoardSnapshot(gameRef.current));
  const [themeId, setThemeId] = useState<ChessThemeId>(() => loadSavedThemeId());
  const [playerNames, setPlayerNames] = useState<{ w: string; b: string }>(() => loadPlayerNames());
  const [boardRenderMode, setBoardRenderMode] = useState<BoardRenderMode>(() => loadBoardRenderMode());
  const [viewMode, setViewMode] = useState<BoardViewMode>('fixed');
  const [manualFlip, setManualFlip] = useState(false);
  const [freeCameraOrbit, setFreeCameraOrbit] = useState<boolean>(() => loadFreeCameraOrbit());
  const [reducedMotion, setReducedMotion] = useState(false);
  const [muted, setMuted] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [clockPresetId, setClockPresetId] = useState<ClockPresetId>('unlimited');
  const [clock, setClock] = useState<ClockState>(() => createClockState('unlimited'));
  const [overrideStatus, setOverrideStatus] = useState<{
    status: GameStatus;
    winner: Color | null;
    drawReason: DrawReason;
  } | null>(null);
  const [modalDismissed, setModalDismissed] = useState(false);
  const [moveEventSeq, setMoveEventSeq] = useState(0);

  const theme = useMemo(() => getThemeById(themeId), [themeId]);

  const effectiveStatus: GameStatus = overrideStatus
    ? overrideStatus.status
    : clock.timedOutColor
      ? 'timeout'
      : snapshot.status;

  const effectiveWinner: Color | null = overrideStatus
    ? overrideStatus.winner
    : clock.timedOutColor
      ? clock.timedOutColor === 'w'
        ? 'b'
        : 'w'
      : snapshot.winner;

  const effectiveDrawReason: DrawReason = overrideStatus
    ? overrideStatus.drawReason
    : snapshot.drawReason;

  const isPlaying = effectiveStatus === 'playing';

  // Keep sound engine synced
  useEffect(() => {
    soundRef.current.setMuted(muted);
  }, [muted]);

  // Persist theme
  const handleSelectTheme = useCallback((id: ChessThemeId) => {
    setThemeId(id);
    saveThemeId(id);
    soundRef.current.playThemeSwitch();
  }, []);

  const handleChangeBoardRenderMode = useCallback((mode: BoardRenderMode) => {
    setBoardRenderMode(mode);
    try {
      localStorage.setItem(RENDER_MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleFreeOrbit = useCallback(() => {
    setFreeCameraOrbit((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FREE_ORBIT_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleRenamePlayer = useCallback((color: Color, nextName: string) => {
    setPlayerNames((prev) => {
      const updated = { ...prev, [color]: nextName };
      try {
        localStorage.setItem(PLAYER_NAMES_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  // Clock interval
  useEffect(() => {
    if (!clock.running || !isPlaying) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - last;
      last = now;
      setClock((prev) => tickClock(prev, elapsed));
    }, 100);
    return () => window.clearInterval(timer);
  }, [clock.running, isPlaying]);

  const legalTargets = useMemo<LegalTarget[]>(() => {
    if (!selectedSquare || !isPlaying) return [];
    const moves = getLegalMoves(gameRef.current, selectedSquare);
    return moves.map((m) => ({
      to: m.to,
      isCapture: Boolean(m.captured),
      moveKind: classifyLegalMove(m),
    }));
  }, [selectedSquare, snapshot.fen, isPlaying]);

  const selectedPieceGuide = useMemo(() => {
    if (!selectedSquare || !isPlaying) return null;
    const cell = gameRef.current.chess.get(selectedSquare);
    if (!cell) return null;
    const info = PIECE_BEGINNER_GUIDE[cell.type];
    const targetList = legalTargets.map((t) => t.to);
    return {
      name: info.name,
      square: selectedSquare,
      rule: info.rule,
      count: targetList.length,
      targetsText: targetList.slice(0, 8).join(', ') + (targetList.length > 8 ? '…' : ''),
    };
  }, [selectedSquare, snapshot.fen, isPlaying, legalTargets]);

  const executeMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const record = makeMove(gameRef.current, from, to, promotion);
      if (!record) return false;

      const nextSnap = getBoardSnapshot(gameRef.current);
      setSnapshot(nextSnap);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setModalDismissed(false);
      setMoveEventSeq((s) => s + 1);
      soundRef.current.playMove(record);

      if (nextSnap.status === 'playing') {
        setClock((prev) => switchClockTurn(prev, record.color));
      } else {
        setClock((prev) => ({ ...prev, running: false }));
      }
      return true;
    },
    []
  );

  const attemptMove = useCallback(
    (from: Square, to: Square) => {
      if (!isPlaying) return;
      if (isPromotionMove(gameRef.current, from, to)) {
        setPendingPromotion({ from, to, color: snapshot.turn });
        return;
      }
      executeMove(from, to);
    },
    [isPlaying, snapshot.turn, executeMove]
  );

  const handleSquareClick = useCallback(
    (square: Square) => {
      if (!isPlaying) return;
      const cell = gameRef.current.chess.get(square);

      if (selectedSquare) {
        if (selectedSquare === square) {
          setSelectedSquare(null);
          return;
        }
        const legal = getLegalMoves(gameRef.current, selectedSquare).some((m) => m.to === square);
        if (legal) {
          attemptMove(selectedSquare, square);
          return;
        }
      }

      if (cell && cell.color === snapshot.turn) {
        setSelectedSquare(square);
        soundRef.current.playLift(cell.type);
      } else {
        setSelectedSquare(null);
      }
    },
    [isPlaying, selectedSquare, snapshot.turn, attemptMove]
  );

  const handlePieceDrop = useCallback(
    (from: Square, to: Square) => {
      if (!isPlaying) return;
      const legal = getLegalMoves(gameRef.current, from).some((m) => m.to === to);
      if (legal) {
        attemptMove(from, to);
      }
    },
    [isPlaying, attemptMove]
  );

  const handleUndo = useCallback(() => {
    const undone = undoMove(gameRef.current);
    if (!undone) return;
    soundRef.current.playUndo();
    setSnapshot(getBoardSnapshot(gameRef.current));
    setSelectedSquare(null);
    setPendingPromotion(null);
    setOverrideStatus(null);
    setModalDismissed(false);
    setClock((prev) => ({
      ...prev,
      activeColor: undone.color,
      timedOutColor: null,
      running: prev.presetId !== 'unlimited' && gameRef.current.historyRecords.length > 0,
    }));
  }, []);

  const handleNewGame = useCallback(
    (nextPreset?: ClockPresetId) => {
      const targetPreset = nextPreset ?? clockPresetId;
      resetGame(gameRef.current);
      setSnapshot(getBoardSnapshot(gameRef.current));
      setSelectedSquare(null);
      setPendingPromotion(null);
      setOverrideStatus(null);
      setModalDismissed(false);
      setMoveEventSeq(0);
      setClockPresetId(targetPreset);
      setClock(createClockState(targetPreset));
    },
    [clockPresetId]
  );

  const handleOfferDraw = useCallback(() => {
    if (!isPlaying) return;
    setOverrideStatus({ status: 'draw', winner: null, drawReason: 'agreement' });
    setClock((prev) => ({ ...prev, running: false }));
    setModalDismissed(false);
  }, [isPlaying]);

  const handleResign = useCallback(() => {
    if (!isPlaying) return;
    const winner: Color = snapshot.turn === 'w' ? 'b' : 'w';
    setOverrideStatus({ status: 'resigned', winner, drawReason: null });
    setClock((prev) => ({ ...prev, running: false }));
    setModalDismissed(false);
  }, [isPlaying, snapshot.turn]);

  const isBoardFlipped =
    viewMode === 'auto-flip' ? snapshot.turn === 'b' : viewMode === 'fixed' ? manualFlip : false;

  const topColor: Color = isBoardFlipped ? 'w' : 'b';
  const bottomColor: Color = isBoardFlipped ? 'b' : 'w';

  const lastMoveVfxLabel = useMemo(() => {
    const lm = snapshot.lastMove;
    if (!lm) return null;
    const cfg = PIECE_VFX_CONFIG[lm.piece];
    return `${PIECE_NAMES[lm.piece]} ${lm.san} • ${lm.isCapture ? cfg.captureLabel : cfg.moveLabel}`;
  }, [snapshot.lastMove]);

  const renderPlayerBar = (color: Color, isTop: boolean) => {
    const advantage =
      color === 'w' ? snapshot.captured.materialDiff : -snapshot.captured.materialDiff;
    return (
      <PlayerBar
        color={color}
        playerName={playerNames[color]}
        onRename={(next) => handleRenamePlayer(color, next)}
        isActive={isPlaying && snapshot.turn === color}
        inCheck={isPlaying && snapshot.inCheck && snapshot.turn === color}
        capturedPieces={
          color === 'w' ? snapshot.captured.whiteCaptured : snapshot.captured.blackCaptured
        }
        materialAdvantage={advantage}
        clockMs={color === 'w' ? clock.wMs : clock.bMs}
        theme={theme}
        rotateForTabletop={viewMode === 'tabletop' && isTop && color === 'b'}
      />
    );
  };

  return (
    <div
      data-testid="chess-app"
      data-theme={theme.id}
      className="min-h-screen w-full transition-colors duration-300 px-3 py-4 sm:px-5 sm:py-5"
      style={{
        background: theme.ui.pageBg,
        color: theme.ui.textPrimary,
      }}
    >
      <div className="mx-auto max-w-[1380px] flex flex-col gap-4">
        {/* Compact header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{
                background: theme.ui.badgeBg,
                borderColor: theme.ui.accent,
              }}
            >
              <Swords className="h-5 w-5" style={{ color: theme.ui.accent }} />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">
                Cờ Vua 2 Người
              </h1>
              <p className="text-xs" style={{ color: theme.ui.textSecondary }}>
                6 chủ đề 3D Phục Hưng • Three.js 3D VFX & Âm thanh riêng từng quân cờ
              </p>
            </div>
          </div>

          {selectedPieceGuide ? (
            <div
              data-testid="beginner-guide"
              className="inline-flex max-w-[680px] items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold"
              style={{
                background: theme.ui.surfaceBg,
                borderColor: theme.ui.accent,
                color: theme.ui.textPrimary,
              }}
            >
              <Lightbulb className="h-3.5 w-3.5 shrink-0" style={{ color: theme.ui.accent }} />
              <span className="truncate">
                Đang nhấc {selectedPieceGuide.name} ({selectedPieceGuide.square}) •{' '}
                {selectedPieceGuide.count > 0
                  ? `${selectedPieceGuide.count} ô đi được: ${selectedPieceGuide.targetsText} — `
                  : 'Chưa có nước đi hợp lệ — '}
                {selectedPieceGuide.rule}
              </span>
            </div>
          ) : lastMoveVfxLabel ? (
            <div
              data-testid="vfx-banner"
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold"
              style={{
                background: theme.ui.surfaceBg,
                borderColor: theme.ui.surfaceBorder,
                color: theme.ui.badgeText,
              }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: theme.ui.accent }} />
              <span>{lastMoveVfxLabel}</span>
            </div>
          ) : null}
        </header>

        {/* Main 3-column responsive stage */}
        <main className="grid grid-cols-1 lg:grid-cols-[268px_minmax(0,620px)_280px] xl:grid-cols-[288px_minmax(0,620px)_300px] items-start justify-center gap-4">
          {/* Left: 5 Graphical Themes */}
          <aside className="order-2 lg:order-1">
            <ThemePicker activeTheme={theme} onSelectTheme={handleSelectTheme} />
          </aside>

          {/* Center: Top PlayerBar + ChessBoard + Bottom PlayerBar */}
          <section className="order-1 lg:order-2 flex flex-col gap-2 w-full mx-auto" style={{ maxWidth: 'min(100%, 620px, calc(100vh - 205px))' }}>
            {renderPlayerBar(topColor, true)}

            <ChessBoard
              board={snapshot.board}
              turn={snapshot.turn}
              theme={theme}
              playerNames={playerNames}
              boardRenderMode={boardRenderMode}
              viewMode={viewMode}
              manualFlip={manualFlip}
              freeCameraOrbit={freeCameraOrbit}
              onToggleFreeOrbit={handleToggleFreeOrbit}
              selectedSquare={selectedSquare}
              legalTargets={legalTargets}
              lastMove={snapshot.lastMove}
              checkSquare={isPlaying ? snapshot.checkSquare : null}
              disabled={!isPlaying || Boolean(pendingPromotion)}
              reducedMotion={reducedMotion}
              lastMoveEventSeq={moveEventSeq}
              onSquareClick={handleSquareClick}
              onPieceDrop={handlePieceDrop}
            />

            {renderPlayerBar(bottomColor, false)}
          </section>

          {/* Right: Controls */}
          <aside className="order-3">
            <ControlPanel
              theme={theme}
              boardRenderMode={boardRenderMode}
              onChangeBoardRenderMode={handleChangeBoardRenderMode}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              onManualFlip={() => setManualFlip((f) => !f)}
              freeCameraOrbit={freeCameraOrbit}
              onToggleFreeOrbit={handleToggleFreeOrbit}
              clockPresetId={clockPresetId}
              onChangeClockPreset={(preset) => handleNewGame(preset)}
              reducedMotion={reducedMotion}
              onToggleReducedMotion={() => setReducedMotion((r) => !r)}
              muted={muted}
              onToggleMute={() => setMuted((m) => !m)}
              canUndo={snapshot.history.length > 0 && !pendingPromotion}
              isPlaying={isPlaying}
              onUndo={handleUndo}
              onOfferDraw={handleOfferDraw}
              onResign={handleResign}
              onNewGame={() => handleNewGame()}
            />
          </aside>
        </main>
      </div>

      {pendingPromotion && (
        <PromotionModal
          color={pendingPromotion.color}
          theme={theme}
          onSelect={(piece) => executeMove(pendingPromotion.from, pendingPromotion.to, piece)}
          onCancel={() => setPendingPromotion(null)}
        />
      )}

      {effectiveStatus !== 'playing' && !modalDismissed && (
        <GameOverModal
          status={effectiveStatus}
          winner={effectiveWinner}
          drawReason={effectiveDrawReason}
          moveCount={snapshot.history.length}
          theme={theme}
          onNewGame={() => handleNewGame()}
          onClose={() => setModalDismissed(true)}
        />
      )}
    </div>
  );
}

export default App;
