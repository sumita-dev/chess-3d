import { describe, expect, it } from 'vitest';
import { createChessGame, getLegalMoves } from '../../src/engine/chessGame';
import {
  PIECE_BEGINNER_GUIDE,
  classifyLegalMove,
} from '../../src/engine/pieceGuide';

describe('pieceGuide', () => {
  it('provides Vietnamese name and beginner movement rule for all 6 piece types', () => {
    for (const piece of ['p', 'n', 'b', 'r', 'q', 'k'] as const) {
      const entry = PIECE_BEGINNER_GUIDE[piece];
      expect(entry.name.length).toBeGreaterThan(1);
      expect(entry.rule.length).toBeGreaterThan(10);
    }
  });

  it('classifies normal, capture, en-passant, castle, and promotion moves accurately', () => {
    const start = createChessGame();
    const pawnMoves = getLegalMoves(start, 'e2');
    expect(classifyLegalMove(pawnMoves[0])).toBe('normal');

    const capGame = createChessGame('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1');
    const capMove = getLegalMoves(capGame, 'e4').find((m) => m.to === 'd5');
    expect(capMove).toBeDefined();
    expect(classifyLegalMove(capMove!)).toBe('capture');

    const epGame = createChessGame('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
    const epMove = getLegalMoves(epGame, 'e5').find((m) => m.to === 'd6');
    expect(epMove).toBeDefined();
    expect(classifyLegalMove(epMove!)).toBe('en-passant');

    const castleGame = createChessGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const castleMove = getLegalMoves(castleGame, 'e1').find((m) => m.to === 'g1');
    expect(castleMove).toBeDefined();
    expect(classifyLegalMove(castleMove!)).toBe('castle');

    const promoGame = createChessGame('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    const promoMove = getLegalMoves(promoGame, 'a7').find((m) => m.to === 'a8');
    expect(promoMove).toBeDefined();
    expect(classifyLegalMove(promoMove!)).toBe('promotion');
  });
});
