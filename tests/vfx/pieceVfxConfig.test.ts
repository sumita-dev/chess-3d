import { describe, expect, it } from 'vitest';
import type { MoveRecord } from '../../src/engine/chessGame';
import { getThemeById } from '../../src/themes/chessThemes';
import {
  PIECE_VFX_CONFIG,
  buildLiftVfxEvent,
  buildVfxEventsForMove,
  squareToCanvasPoint,
} from '../../src/vfx/pieceVfxConfig';

const PIECE_TYPES = ['p', 'n', 'b', 'r', 'q', 'k'] as const;

describe('pieceVfxConfig', () => {
  it('assigns distinct move and capture effects to every piece type', () => {
    const moveEffects = PIECE_TYPES.map((t) => PIECE_VFX_CONFIG[t].moveEffect);
    const captureEffects = PIECE_TYPES.map((t) => PIECE_VFX_CONFIG[t].captureEffect);

    expect(new Set(moveEffects).size).toBe(6);
    expect(new Set(captureEffects).size).toBe(6);
    expect(PIECE_VFX_CONFIG.n.motionProfile.arcHeight).toBeGreaterThan(20);
    expect(PIECE_VFX_CONFIG.p.motionProfile.arcHeight).toBe(0);
  });

  it('maps squares to canvas coordinates correctly for both flipped and unflipped boards', () => {
    const boardSize = 800;
    expect(squareToCanvasPoint('a8', false, boardSize)).toEqual({ x: 50, y: 50 });
    expect(squareToCanvasPoint('h1', false, boardSize)).toEqual({ x: 750, y: 750 });
    expect(squareToCanvasPoint('e4', false, boardSize)).toEqual({ x: 450, y: 450 });

    expect(squareToCanvasPoint('a8', true, boardSize)).toEqual({ x: 750, y: 750 });
    expect(squareToCanvasPoint('h1', true, boardSize)).toEqual({ x: 50, y: 50 });
  });

  it('builds move, en passant capture, castling, promotion, check and checkmate VFX events', () => {
    const theme = getThemeById('renaissance-davinci');
    const epMove: MoveRecord = {
      from: 'e5',
      to: 'd6',
      piece: 'p',
      color: 'w',
      san: 'exd6',
      isCapture: true,
      captured: 'p',
      capturedSquare: 'd5',
      isEnPassant: true,
      isCastling: null,
      castlingRookMove: null,
      isPromotion: false,
      promotedTo: null,
      isCheck: false,
      isCheckmate: false,
      isDraw: false,
      checkSquare: null,
    };

    const epEvents = buildVfxEventsForMove(epMove, theme, false, 800);
    const captureEvt = epEvents.find((e) => e.kind === 'capture');
    expect(captureEvt).toBeDefined();
    expect(captureEvt?.toSquare).toBe('d5');

    const castleMove: MoveRecord = {
      ...epMove,
      from: 'e1',
      to: 'g1',
      piece: 'k',
      san: 'O-O',
      isCapture: false,
      captured: null,
      capturedSquare: null,
      isEnPassant: false,
      isCastling: 'kingside',
      castlingRookMove: { from: 'h1', to: 'f1' },
    };
    const castleEvents = buildVfxEventsForMove(castleMove, theme, false, 800);
    expect(castleEvents.some((e) => e.kind === 'castling')).toBe(true);

    const promoMateMove: MoveRecord = {
      ...epMove,
      from: 'a7',
      to: 'a8',
      isCapture: false,
      captured: null,
      capturedSquare: null,
      isEnPassant: false,
      isPromotion: true,
      promotedTo: 'q',
      isCheck: true,
      isCheckmate: true,
      checkSquare: 'e8',
    };
    const promoEvents = buildVfxEventsForMove(promoMateMove, theme, false, 800);
    expect(promoEvents.some((e) => e.kind === 'promotion')).toBe(true);
    expect(promoEvents.some((e) => e.kind === 'check')).toBe(true);
    expect(promoEvents.some((e) => e.kind === 'checkmate')).toBe(true);
  });

  it('builds a piece-lift VFX event at the selected square center', () => {
    const theme = getThemeById('sculpture-3d');
    const evt = buildLiftVfxEvent('g1', 'n', 'w', theme, false, 800);
    expect(evt.kind).toBe('lift');
    expect(evt.effectName).toBe('piece-lift');
    expect(evt.fromSquare).toBe('g1');
    expect(evt.toSquare).toBe('g1');
    expect(evt.from).toEqual({ x: 650, y: 750 });
    expect(evt.to).toEqual({ x: 650, y: 750 });
  });
});
