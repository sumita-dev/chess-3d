import type { MoveRecord, PieceSymbol, Square } from '../engine/chessGame';
import type { ChessTheme } from '../themes/chessThemes';
import type { CanvasPoint, PieceVfxEntry, VfxEvent } from './vfxTypes';

const FILES = 'abcdefgh';

export const PIECE_VFX_CONFIG: Record<PieceSymbol, PieceVfxEntry> = {
  p: {
    moveEffect: 'pawn-dust',
    captureEffect: 'pawn-slash',
    moveLabel: 'Bước tiến gọn + bụi nhẹ',
    captureLabel: 'Vết chém chéo sắc gọn',
    moveParticleCount: 10,
    captureParticleCount: 24,
    shake: 'soft',
    hitStopMs: 0,
    motionProfile: {
      durationMs: 220,
      arcHeight: 0,
      peakScale: 1.04,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    },
  },
  n: {
    moveEffect: 'knight-leap',
    captureEffect: 'knight-meteor',
    moveLabel: 'Nhảy vòng cung + bóng đổ',
    captureLabel: 'Cú giậm thiên thạch 360°',
    moveParticleCount: 16,
    captureParticleCount: 36,
    shake: 'heavy',
    hitStopMs: 40,
    motionProfile: {
      durationMs: 320,
      arcHeight: 42,
      peakScale: 1.24,
      easing: 'cubic-bezier(0.34, 1.32, 0.64, 1)',
    },
  },
  b: {
    moveEffect: 'bishop-prism',
    captureEffect: 'bishop-beam',
    moveLabel: 'Vệt sáng lăng kính chéo',
    captureLabel: 'Tia năng lượng xuyên chéo',
    moveParticleCount: 18,
    captureParticleCount: 34,
    shake: 'soft',
    hitStopMs: 30,
    motionProfile: {
      durationMs: 260,
      arcHeight: 0,
      peakScale: 1.08,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    },
  },
  r: {
    moveEffect: 'rook-rumble',
    captureEffect: 'rook-ram',
    moveLabel: 'Trượt nặng + dư ảnh rạn sàn',
    captureLabel: 'Cú húc phá thành',
    moveParticleCount: 18,
    captureParticleCount: 40,
    shake: 'heavy',
    hitStopMs: 50,
    motionProfile: {
      durationMs: 280,
      arcHeight: 0,
      peakScale: 1.06,
      easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
    },
  },
  q: {
    moveEffect: 'queen-aura',
    captureEffect: 'queen-nova',
    moveLabel: 'Dải hào quang sao vương miện',
    captureLabel: 'Bùng nổ hoàng gia 8 cánh',
    moveParticleCount: 24,
    captureParticleCount: 52,
    shake: 'heavy',
    hitStopMs: 60,
    motionProfile: {
      durationMs: 300,
      arcHeight: 10,
      peakScale: 1.14,
      easing: 'cubic-bezier(0.19, 1, 0.22, 1)',
    },
  },
  k: {
    moveEffect: 'king-halo',
    captureEffect: 'king-judgment',
    moveLabel: 'Vòng hào quang vương quyền',
    captureLabel: 'Cột sáng phán quyết',
    moveParticleCount: 14,
    captureParticleCount: 44,
    shake: 'king',
    hitStopMs: 55,
    motionProfile: {
      durationMs: 270,
      arcHeight: 0,
      peakScale: 1.1,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    },
  },
};

export function squareToCanvasPoint(
  square: Square,
  flipped: boolean,
  boardSize: number
): CanvasPoint {
  const fileIndex = FILES.indexOf(square[0]);
  const rankNumber = Number(square[1]);
  const col = flipped ? 7 - fileIndex : fileIndex;
  const row = flipped ? rankNumber - 1 : 8 - rankNumber;
  const sqSize = boardSize / 8;
  return {
    x: (col + 0.5) * sqSize,
    y: (row + 0.5) * sqSize,
  };
}

export function buildVfxEventsForMove(
  move: MoveRecord,
  theme: ChessTheme,
  flipped: boolean,
  boardSize: number
): VfxEvent[] {
  const config = PIECE_VFX_CONFIG[move.piece];
  const from = squareToCanvasPoint(move.from, flipped, boardSize);
  const to = squareToCanvasPoint(move.to, flipped, boardSize);
  const sideColor =
    move.color === 'w' ? theme.vfx.palette.pieceWhite : theme.vfx.palette.pieceBlack;

  const events: VfxEvent[] = [
    {
      kind: 'move',
      piece: move.piece,
      color: move.color,
      fromSquare: move.from,
      toSquare: move.to,
      from,
      to,
      boardSize,
      effectName: config.moveEffect,
      accentColor: move.piece === 'q' ? theme.vfx.palette.primary : sideColor,
      secondaryColor: theme.vfx.palette.secondary,
      particleShape: theme.vfx.particleShape,
      particleCount: config.moveParticleCount,
      shake: 'none',
    },
  ];

  if (move.isCapture && move.capturedSquare) {
    const capPoint = squareToCanvasPoint(move.capturedSquare, flipped, boardSize);
    events.push({
      kind: 'capture',
      piece: move.piece,
      color: move.color,
      fromSquare: move.from,
      toSquare: move.capturedSquare,
      from,
      to: capPoint,
      boardSize,
      effectName: config.captureEffect,
      accentColor: theme.vfx.palette.capture,
      secondaryColor: theme.vfx.palette.primary,
      particleShape: theme.vfx.particleShape,
      particleCount: config.captureParticleCount,
      shake: config.shake,
    });
  }

  if (move.isCastling && move.castlingRookMove) {
    events.push({
      kind: 'castling',
      piece: 'k',
      color: move.color,
      fromSquare: move.from,
      toSquare: move.to,
      from,
      to,
      boardSize,
      effectName: 'castling',
      accentColor: theme.vfx.palette.castling,
      secondaryColor: theme.vfx.palette.primary,
      particleShape: theme.vfx.particleShape,
      particleCount: 24,
      shake: 'soft',
      rookFrom: squareToCanvasPoint(move.castlingRookMove.from, flipped, boardSize),
      rookTo: squareToCanvasPoint(move.castlingRookMove.to, flipped, boardSize),
    });
  }

  if (move.isPromotion) {
    events.push({
      kind: 'promotion',
      piece: move.promotedTo ?? 'q',
      color: move.color,
      fromSquare: move.from,
      toSquare: move.to,
      from,
      to,
      boardSize,
      effectName: 'promotion',
      accentColor: theme.vfx.palette.promotion,
      secondaryColor: theme.vfx.palette.secondary,
      particleShape: theme.vfx.particleShape,
      particleCount: 40,
      shake: 'soft',
    });
  }

  if (move.isCheck && move.checkSquare) {
    const checkPoint = squareToCanvasPoint(move.checkSquare, flipped, boardSize);
    events.push({
      kind: 'check',
      piece: 'k',
      color: move.color === 'w' ? 'b' : 'w',
      fromSquare: move.to,
      toSquare: move.checkSquare,
      from: to,
      to: checkPoint,
      boardSize,
      effectName: 'check',
      accentColor: theme.vfx.palette.check,
      secondaryColor: theme.vfx.palette.capture,
      particleShape: theme.vfx.particleShape,
      particleCount: 18,
      shake: 'soft',
    });
  }

  if (move.isCheckmate && move.checkSquare) {
    const matePoint = squareToCanvasPoint(move.checkSquare, flipped, boardSize);
    events.push({
      kind: 'checkmate',
      piece: 'k',
      color: move.color,
      fromSquare: move.to,
      toSquare: move.checkSquare,
      from: to,
      to: matePoint,
      boardSize,
      effectName: 'checkmate',
      accentColor: theme.vfx.palette.primary,
      secondaryColor: theme.vfx.palette.check,
      particleShape: theme.vfx.particleShape,
      particleCount: 64,
      shake: 'king',
    });
  }

  return events;
}

export function buildLiftVfxEvent(
  square: Square,
  piece: PieceSymbol,
  color: 'w' | 'b',
  theme: ChessTheme,
  flipped: boolean,
  boardSize: number
): VfxEvent {
  const pt = squareToCanvasPoint(square, flipped, boardSize);
  return {
    kind: 'lift',
    piece,
    color,
    fromSquare: square,
    toSquare: square,
    from: pt,
    to: pt,
    boardSize,
    effectName: 'piece-lift',
    accentColor: theme.vfx.palette.primary,
    secondaryColor: theme.vfx.palette.secondary,
    particleShape: theme.vfx.particleShape,
    particleCount: 14,
    shake: 'none',
  };
}
