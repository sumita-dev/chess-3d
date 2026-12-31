import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Grid3X3, Lightbulb, Minimize2, Sparkles, Swords } from 'lucide-react';
import { ChessSoundEngine } from './audio/soundEngine';
import { CaroBoard } from './components/CaroBoard';
import { CaroControlPanel } from './components/CaroControlPanel';
import { CaroMarkSvg } from './components/CaroMarkSvg';
import { CaroPlayerBar } from './components/CaroPlayerBar';
import { ChessBoard, type BoardRenderMode, type BoardViewMode } from './components/ChessBoard';
import { ControlPanel } from './components/ControlPanel';
import { GameOverModal } from './components/GameOverModal';
import { PlayerBar } from './components/PlayerBar';
import { PromotionModal } from './components/PromotionModal';
import { ThemePicker } from './components/ThemePicker';
import {
  createCaroGame,
  getCaroSnapshot,
  placeCaroMark,
  resetCaroGame,
  undoCaroMove,
  type CaroBoardSize,
  type CaroDrawReason,
  type CaroMark,
  type CaroRuleMode,
  type CaroStatus,
} from './engine/caroGame';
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

type GameType = 'chess' | 'caro';

const PLAYER_NAMES_KEY = 'chess-vfx-player-names';
const FREE_ORBIT_KEY = 'chess-vfx-free-orbit';
const RENDER_MODE_KEY = 'chess-vfx-render-mode';
const ACTIVE_GAME_KEY = 'chess-vfx-active-game';

function loadActiveGame(): GameType {
  try {
    return localStorage.getItem(ACTIVE_GAME_KEY) === 'caro' ? 'caro' : 'chess';
  } catch {
    return 'chess';
  }
}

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
  const caroGameRef = useRef(createCaroGame());
  const soundRef = useRef(new ChessSoundEngine());
  const nativeFullscreenActiveRef = useRef(false);

  const [activeGame, setActiveGame] = useState<GameType>(() => loadActiveGame());
  const [snapshot, setSnapshot] = useState(() => getBoardSnapshot(gameRef.current));
  const [caroSnapshot, setCaroSnapshot] = useState(() => getCaroSnapshot(caroGameRef.current));
  const [themeId, setThemeId] = useState<ChessThemeId>(() => loadSavedThemeId());
  const [playerNames, setPlayerNames] = useState<{ w: string; b: string }>(() => loadPlayerNames());
  const [boardRenderMode, setBoardRenderMode] = useState<BoardRenderMode>(() => loadBoardRenderMode());
  const [viewMode, setViewMode] = useState<BoardViewMode>('fixed');
  const [manualFlip, setManualFlip] = useState(false);
  const [freeCameraOrbit, setFreeCameraOrbit] = useState<boolean>(() => loadFreeCameraOrbit());
  const [isBoardFullscreen, setIsBoardFullscreen] = useState(false);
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

  // Caro-specific UI & clock state (mapped 'X' <-> 'w', 'O' <-> 'b' to reuse chessClock)
  const [caroClockPresetId, setCaroClockPresetId] = useState<ClockPresetId>('unlimited');
  const [caroClock, setCaroClock] = useState<ClockState>(() => createClockState('unlimited'));
  const [caroOverrideStatus, setCaroOverrideStatus] = useState<{
    status: CaroStatus;
    winner: CaroMark | null;
    drawReason: CaroDrawReason;
  } | null>(null);
  const [caroModalDismissed, setCaroModalDismissed] = useState(false);
  const [caroMoveEventSeq, setCaroMoveEventSeq] = useState(0);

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

  const effectiveCaroStatus: CaroStatus = caroOverrideStatus
    ? caroOverrideStatus.status
    : caroClock.timedOutColor
      ? 'timeout'
      : caroSnapshot.status;

  const effectiveCaroWinner: CaroMark | null = caroOverrideStatus
    ? caroOverrideStatus.winner
    : caroClock.timedOutColor
      ? caroClock.timedOutColor === 'w'
        ? 'O'
        : 'X'
      : caroSnapshot.winner;

  const effectiveCaroDrawReason: CaroDrawReason = caroOverrideStatus
    ? caroOverrideStatus.drawReason
    : caroSnapshot.drawReason;

  const isCaroPlaying = effectiveCaroStatus === 'playing';

  const handleSelectGame = useCallback((next: GameType) => {
    setActiveGame(next);
    try {
      localStorage.setItem(ACTIVE_GAME_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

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

  const handleEnterFullscreen = useCallback(() => {
    setIsBoardFullscreen(true);
    try {
      const req = document.documentElement.requestFullscreen?.();
      if (req && typeof req.then === 'function') {
        req
          .then(() => {
            nativeFullscreenActiveRef.current = true;
          })
          .catch(() => {});
      }
    } catch {
      // Viewport fullscreen fallback stays active
    }
  }, []);

  const handleExitFullscreen = useCallback(() => {
    setIsBoardFullscreen(false);
    try {
      if (document.fullscreenElement) {
        const exit = document.exitFullscreen?.();
        if (exit && typeof exit.catch === 'function') {
          exit.catch(() => {});
        }
      }
    } catch {
      // Ignore fullscreen exit errors
    }
    nativeFullscreenActiveRef.current = false;
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (isBoardFullscreen) {
      handleExitFullscreen();
    } else {
      handleEnterFullscreen();
    }
  }, [isBoardFullscreen, handleEnterFullscreen, handleExitFullscreen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (document.fullscreenElement) {
        nativeFullscreenActiveRef.current = true;
      } else if (nativeFullscreenActiveRef.current) {
        nativeFullscreenActiveRef.current = false;
        setIsBoardFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isBoardFullscreen) {
        handleExitFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isBoardFullscreen, handleExitFullscreen]);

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

  // Clock interval (Chess)
  useEffect(() => {
    if (activeGame !== 'chess' || !clock.running || !isPlaying) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - last;
      last = now;
      setClock((prev) => tickClock(prev, elapsed));
    }, 100);
    return () => window.clearInterval(timer);
  }, [activeGame, clock.running, isPlaying]);

  // Clock interval (Caro)
  useEffect(() => {
    if (activeGame !== 'caro' || !caroClock.running || !isCaroPlaying) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - last;
      last = now;
      setCaroClock((prev) => tickClock(prev, elapsed));
    }, 100);
    return () => window.clearInterval(timer);
  }, [activeGame, caroClock.running, isCaroPlaying]);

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

  // Caro handlers
  const handleCaroCellClick = useCallback(
    (row: number, col: number) => {
      if (!isCaroPlaying) return;
      const record = placeCaroMark(caroGameRef.current, row, col);
      if (!record) return;

      const nextSnap = getCaroSnapshot(caroGameRef.current);
      setCaroSnapshot(nextSnap);
      setCaroModalDismissed(false);
      setCaroMoveEventSeq((s) => s + 1);

      if (record.isWin) {
        soundRef.current.playCaroWin();
      } else {
        soundRef.current.playCaroPlace(record.mark, record.isOpenFour);
      }

      if (nextSnap.status === 'playing') {
        setCaroClock((prev) => switchClockTurn(prev, record.mark === 'X' ? 'w' : 'b'));
      } else {
        setCaroClock((prev) => ({ ...prev, running: false }));
      }
    },
    [isCaroPlaying]
  );

  const handleCaroUndo = useCallback(() => {
    const undone = undoCaroMove(caroGameRef.current);
    if (!undone) return;
    soundRef.current.playUndo();
    setCaroSnapshot(getCaroSnapshot(caroGameRef.current));
    setCaroOverrideStatus(null);
    setCaroModalDismissed(false);
    setCaroClock((prev) => ({
      ...prev,
      activeColor: undone.mark === 'X' ? 'w' : 'b',
      timedOutColor: null,
      running: prev.presetId !== 'unlimited' && caroGameRef.current.history.length > 0,
    }));
  }, []);

  const handleCaroNewGame = useCallback(
    (opts?: { boardSize?: CaroBoardSize; ruleMode?: CaroRuleMode; preset?: ClockPresetId }) => {
      const nextPreset = opts?.preset ?? caroClockPresetId;
      resetCaroGame(caroGameRef.current, {
        boardSize: opts?.boardSize,
        ruleMode: opts?.ruleMode,
      });
      setCaroSnapshot(getCaroSnapshot(caroGameRef.current));
      setCaroOverrideStatus(null);
      setCaroModalDismissed(false);
      setCaroMoveEventSeq(0);
      setCaroClockPresetId(nextPreset);
      setCaroClock(createClockState(nextPreset));
    },
    [caroClockPresetId]
  );

  const handleCaroOfferDraw = useCallback(() => {
    if (!isCaroPlaying) return;
    setCaroOverrideStatus({ status: 'draw', winner: null, drawReason: 'agreement' });
    setCaroClock((prev) => ({ ...prev, running: false }));
    setCaroModalDismissed(false);
  }, [isCaroPlaying]);

  const handleCaroResign = useCallback(() => {
    if (!isCaroPlaying) return;
    const winner: CaroMark = caroSnapshot.turn === 'X' ? 'O' : 'X';
    setCaroOverrideStatus({ status: 'resigned', winner, drawReason: null });
    setCaroClock((prev) => ({ ...prev, running: false }));
    setCaroModalDismissed(false);
  }, [isCaroPlaying, caroSnapshot.turn]);

  const caroStatusBannerText = useMemo(() => {
    const lm = caroSnapshot.lastMove;
    if (lm) {
      if (lm.isWin) return `${lm.mark} thắng tại ${lm.coordLabel} • Đủ 5 quân!`;
      if (lm.isOpenFour) return `${lm.mark} đánh ${lm.coordLabel} • Đe dọa 4 quân mở!`;
      return `${lm.mark} đánh ${lm.coordLabel} • Nước thứ ${lm.moveNumber}`;
    }
    const ruleLabel =
      caroSnapshot.ruleMode === 'block-two-ends' ? 'Luật Chặn 2 đầu (VN)' : 'Luật 5 quân tự do';
    return `${ruleLabel} • Bàn ${caroSnapshot.boardSize}×${caroSnapshot.boardSize}`;
  }, [caroSnapshot.lastMove, caroSnapshot.ruleMode, caroSnapshot.boardSize]);

  const caroModalCopy = useMemo(() => {
    const isDraw = effectiveCaroStatus === 'draw';
    const winnerName = effectiveCaroWinner
      ? `${playerNames[effectiveCaroWinner === 'X' ? 'w' : 'b']} (${effectiveCaroWinner})`
      : '';
    const title = isDraw ? 'Ván đấu Hòa!' : `${winnerName} Chiến thắng!`;
    let subtitle = '';
    if (effectiveCaroStatus === 'win') {
      subtitle =
        caroSnapshot.ruleMode === 'block-two-ends'
          ? 'Đủ 5 quân liên tiếp (không bị chặn 2 đầu)'
          : 'Đủ 5 quân liên tiếp';
    } else if (effectiveCaroStatus === 'resigned') {
      subtitle = 'Đối thủ đã đầu hàng';
    } else if (effectiveCaroStatus === 'timeout') {
      subtitle = 'Đối thủ đã hết thời gian';
    } else if (isDraw) {
      subtitle =
        effectiveCaroDrawReason === 'board-full'
          ? 'Bàn cờ đã kín ô — Hòa cờ'
          : 'Hai bên đồng ý hòa cờ';
    }
    return { title, subtitle };
  }, [effectiveCaroStatus, effectiveCaroWinner, effectiveCaroDrawReason, caroSnapshot.ruleMode, playerNames]);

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
      data-fullscreen={isBoardFullscreen ? 'true' : 'false'}
      className={
        isBoardFullscreen
          ? 'fixed inset-0 h-screen w-screen overflow-hidden p-0 transition-colors duration-300'
          : 'min-h-screen w-full transition-colors duration-300 px-3 py-4 sm:px-5 sm:py-5'
      }
      style={{
        background: theme.ui.pageBg,
        color: theme.ui.textPrimary,
      }}
    >
      <div
        className={
          isBoardFullscreen
            ? 'h-full w-full'
            : 'mx-auto max-w-[1380px] flex flex-col gap-4'
        }
      >
        {/* Compact header */}
        {!isBoardFullscreen && (
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl border"
                  style={{
                    background: theme.ui.badgeBg,
                    borderColor: theme.ui.accent,
                  }}
                >
                  {activeGame === 'chess' ? (
                    <Swords className="h-5 w-5" style={{ color: theme.ui.accent }} />
                  ) : (
                    <Grid3X3 className="h-5 w-5" style={{ color: theme.ui.accent }} />
                  )}
                </div>
                <div>
                  <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">
                    {activeGame === 'chess' ? 'Cờ Vua 2 Người' : 'Cờ Ca Rô 2 Người'}
                  </h1>
                  <p className="text-xs" style={{ color: theme.ui.textSecondary }}>
                    6 chủ đề 3D Phục Hưng • Three.js 3D VFX & Âm thanh sống động
                  </p>
                </div>
              </div>

              {/* Game switcher */}
              <nav
                data-testid="game-switcher"
                aria-label="Chọn trò chơi"
                className="inline-flex items-center gap-1 rounded-xl border p-1"
                style={{
                  background: theme.ui.surfaceBg,
                  borderColor: theme.ui.surfaceBorder,
                }}
              >
                <button
                  type="button"
                  data-testid="game-tab-chess"
                  aria-pressed={activeGame === 'chess'}
                  onClick={() => handleSelectGame('chess')}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                  style={{
                    background: activeGame === 'chess' ? theme.ui.accent : 'transparent',
                    color: activeGame === 'chess' ? theme.ui.accentText : theme.ui.textSecondary,
                  }}
                >
                  <Swords className="h-3.5 w-3.5" />
                  Cờ Vua
                </button>
                <button
                  type="button"
                  data-testid="game-tab-caro"
                  aria-pressed={activeGame === 'caro'}
                  onClick={() => handleSelectGame('caro')}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                  style={{
                    background: activeGame === 'caro' ? theme.ui.accent : 'transparent',
                    color: activeGame === 'caro' ? theme.ui.accentText : theme.ui.textSecondary,
                  }}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  Cờ Ca Rô
                </button>
              </nav>
            </div>

            {activeGame === 'chess' ? (
              selectedPieceGuide ? (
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
              ) : null
            ) : (
              <div
                data-testid="caro-status-banner"
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold"
                style={{
                  background: theme.ui.surfaceBg,
                  borderColor: caroSnapshot.lastMove?.isOpenFour
                    ? '#ef4444'
                    : theme.ui.surfaceBorder,
                  color: caroSnapshot.lastMove?.isOpenFour ? '#fca5a5' : theme.ui.badgeText,
                }}
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: theme.ui.accent }} />
                <span>{caroStatusBannerText}</span>
              </div>
            )}
          </header>
        )}

        {/* Main 3-column responsive stage (or max-screen board-only stage in fullscreen) */}
        <main
          className={
            isBoardFullscreen
              ? 'h-full w-full flex items-center justify-center'
              : 'grid grid-cols-1 lg:grid-cols-[268px_minmax(0,620px)_280px] xl:grid-cols-[288px_minmax(0,620px)_300px] items-start justify-center gap-4'
          }
        >
          {/* Left: 6 Graphical Themes */}
          {!isBoardFullscreen && (
            <aside className="order-2 lg:order-1">
              <ThemePicker activeTheme={theme} onSelectTheme={handleSelectTheme} />
            </aside>
          )}

          {/* Center: Top PlayerBar + Board + Bottom PlayerBar */}
          {activeGame === 'chess' ? (
            <section
              key="board-stage"
              className={
                isBoardFullscreen
                  ? boardRenderMode === '3d'
                    ? 'w-full h-full flex items-center justify-center'
                    : 'w-full h-full flex items-center justify-center p-4 sm:p-5'
                  : 'order-1 lg:order-2 flex flex-col gap-2 w-full mx-auto'
              }
              style={
                isBoardFullscreen
                  ? undefined
                  : { maxWidth: 'min(100%, 620px, calc(100vh - 205px))' }
              }
            >
              {!isBoardFullscreen && renderPlayerBar(topColor, true)}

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
                isFullscreen={isBoardFullscreen}
                onToggleFullscreen={handleToggleFullscreen}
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

              {!isBoardFullscreen && renderPlayerBar(bottomColor, false)}
            </section>
          ) : (
            <section
              key="caro-stage"
              className={
                isBoardFullscreen
                  ? boardRenderMode === '3d'
                    ? 'w-full h-full flex items-center justify-center'
                    : 'w-full h-full flex items-center justify-center p-4 sm:p-5'
                  : 'order-1 lg:order-2 flex flex-col gap-2 w-full mx-auto'
              }
              style={
                isBoardFullscreen
                  ? undefined
                  : { maxWidth: 'min(100%, 620px, calc(100vh - 205px))' }
              }
            >
              {!isBoardFullscreen && (
                <CaroPlayerBar
                  mark="O"
                  playerName={playerNames.b}
                  onRename={(next) => handleRenamePlayer('b', next)}
                  isActive={isCaroPlaying && caroSnapshot.turn === 'O'}
                  stoneCount={caroSnapshot.oCount}
                  clockMs={caroClock.bMs}
                  theme={theme}
                />
              )}

              <CaroBoard
                board={caroSnapshot.board}
                boardSize={caroSnapshot.boardSize}
                ruleMode={caroSnapshot.ruleMode}
                turn={caroSnapshot.turn}
                theme={theme}
                boardRenderMode={boardRenderMode}
                freeCameraOrbit={freeCameraOrbit}
                onToggleFreeOrbit={handleToggleFreeOrbit}
                isFullscreen={isBoardFullscreen}
                onToggleFullscreen={handleToggleFullscreen}
                lastMove={caroSnapshot.lastMove}
                winningLine={caroSnapshot.winningLine}
                disabled={!isCaroPlaying}
                reducedMotion={reducedMotion}
                lastMoveEventSeq={caroMoveEventSeq}
                onCellClick={handleCaroCellClick}
              />

              {!isBoardFullscreen && (
                <CaroPlayerBar
                  mark="X"
                  playerName={playerNames.w}
                  onRename={(next) => handleRenamePlayer('w', next)}
                  isActive={isCaroPlaying && caroSnapshot.turn === 'X'}
                  stoneCount={caroSnapshot.xCount}
                  clockMs={caroClock.wMs}
                  theme={theme}
                />
              )}
            </section>
          )}

          {/* Right: Controls */}
          {!isBoardFullscreen && (
            <aside className="order-3">
              {activeGame === 'chess' ? (
                <ControlPanel
                  theme={theme}
                  boardRenderMode={boardRenderMode}
                  onChangeBoardRenderMode={handleChangeBoardRenderMode}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  onManualFlip={() => setManualFlip((f) => !f)}
                  freeCameraOrbit={freeCameraOrbit}
                  onToggleFreeOrbit={handleToggleFreeOrbit}
                  isFullscreen={isBoardFullscreen}
                  onToggleFullscreen={handleToggleFullscreen}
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
              ) : (
                <CaroControlPanel
                  theme={theme}
                  boardSize={caroSnapshot.boardSize}
                  onChangeBoardSize={(size) => handleCaroNewGame({ boardSize: size })}
                  ruleMode={caroSnapshot.ruleMode}
                  onChangeRuleMode={(mode) => handleCaroNewGame({ ruleMode: mode })}
                  boardRenderMode={boardRenderMode}
                  onChangeBoardRenderMode={handleChangeBoardRenderMode}
                  freeCameraOrbit={freeCameraOrbit}
                  onToggleFreeOrbit={handleToggleFreeOrbit}
                  isFullscreen={isBoardFullscreen}
                  onToggleFullscreen={handleToggleFullscreen}
                  clockPresetId={caroClockPresetId}
                  onChangeClockPreset={(preset) => handleCaroNewGame({ preset })}
                  reducedMotion={reducedMotion}
                  onToggleReducedMotion={() => setReducedMotion((r) => !r)}
                  muted={muted}
                  onToggleMute={() => setMuted((m) => !m)}
                  canUndo={caroSnapshot.moveCount > 0}
                  isPlaying={isCaroPlaying}
                  onUndo={handleCaroUndo}
                  onOfferDraw={handleCaroOfferDraw}
                  onResign={handleCaroResign}
                  onNewGame={() => handleCaroNewGame()}
                />
              )}
            </aside>
          )}
        </main>
      </div>

      {isBoardFullscreen && (
        <button
          type="button"
          data-testid="btn-exit-fullscreen"
          onClick={handleExitFullscreen}
          className="fixed top-3 right-3 z-50 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold backdrop-blur-md transition cursor-pointer opacity-75 hover:opacity-100"
          style={{
            background: 'rgba(10, 16, 28, 0.72)',
            borderColor: theme.ui.surfaceBorder,
            color: theme.ui.textPrimary,
          }}
        >
          <Minimize2 className="h-3.5 w-3.5" style={{ color: theme.ui.accent }} />
          Thoát (Esc)
        </button>
      )}

      {activeGame === 'chess' && pendingPromotion && (
        <PromotionModal
          color={pendingPromotion.color}
          theme={theme}
          onSelect={(piece) => executeMove(pendingPromotion.from, pendingPromotion.to, piece)}
          onCancel={() => setPendingPromotion(null)}
        />
      )}

      {activeGame === 'chess' && effectiveStatus !== 'playing' && !modalDismissed && (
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

      {activeGame === 'caro' && effectiveCaroStatus !== 'playing' && !caroModalDismissed && (
        <GameOverModal
          status={effectiveCaroStatus === 'win' ? 'checkmate' : effectiveCaroStatus}
          winner={effectiveCaroWinner ? (effectiveCaroWinner === 'X' ? 'w' : 'b') : null}
          drawReason={effectiveCaroDrawReason === 'agreement' ? 'agreement' : null}
          moveCount={caroSnapshot.moveCount}
          theme={theme}
          onNewGame={() => handleCaroNewGame()}
          onClose={() => setCaroModalDismissed(true)}
          titleOverride={caroModalCopy.title}
          subtitleOverride={caroModalCopy.subtitle}
          iconOverride={
            effectiveCaroWinner ? (
              <CaroMarkSvg mark={effectiveCaroWinner} theme={theme} isWinning className="w-12 h-12" />
            ) : undefined
          }
        />
      )}
    </div>
  );
}

export default App;
