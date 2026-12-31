import { describe, expect, it } from 'vitest';
import {
  createChessGame,
  getBoardSnapshot,
  getCapturedSummary,
  getLegalMoves,
  isPromotionMove,
  makeMove,
  resetGame,
  undoMove,
} from '../../src/engine/chessGame';

describe('chessGame engine', () => {
  it('initializes with 32 pieces, white turn, and empty history', () => {
    const game = createChessGame();
    const snap = getBoardSnapshot(game);

    const pieces = snap.board.flat().filter(Boolean);
    expect(pieces).toHaveLength(32);
    expect(snap.turn).toBe('w');
    expect(snap.history).toHaveLength(0);
    expect(snap.status).toBe('playing');
    expect(snap.winner).toBeNull();
    expect(snap.drawReason).toBeNull();
    expect(snap.checkSquare).toBeNull();
  });

  it('returns legal moves for pawn at e2', () => {
    const game = createChessGame();
    const moves = getLegalMoves(game, 'e2');
    expect(moves.map((m) => m.to).sort()).toEqual(['e3', 'e4']);
  });

  it('records standard move metadata accurately', () => {
    const game = createChessGame();
    const move = makeMove(game, 'e2', 'e4');
    expect(move).not.toBeNull();
    expect(move).toMatchObject({
      from: 'e2',
      to: 'e4',
      piece: 'p',
      color: 'w',
      san: 'e4',
      isCapture: false,
      captured: null,
      capturedSquare: null,
      isEnPassant: false,
      isCastling: null,
      castlingRookMove: null,
      isPromotion: false,
      promotedTo: null,
      isCheck: false,
      isCheckmate: false,
      isDraw: false,
    });
  });

  it('detects en passant capture with capturedSquare different from destination square', () => {
    const game = createChessGame();
    expect(makeMove(game, 'e2', 'e4')).not.toBeNull();
    expect(makeMove(game, 'a7', 'a6')).not.toBeNull();
    expect(makeMove(game, 'e4', 'e5')).not.toBeNull();
    expect(makeMove(game, 'd7', 'd5')).not.toBeNull();

    const ep = makeMove(game, 'e5', 'd6');
    expect(ep).not.toBeNull();
    expect(ep?.isEnPassant).toBe(true);
    expect(ep?.isCapture).toBe(true);
    expect(ep?.captured).toBe('p');
    expect(ep?.to).toBe('d6');
    expect(ep?.capturedSquare).toBe('d5');
  });

  it('detects kingside and queenside castling with rook move metadata', () => {
    const kingsideGame = createChessGame(
      'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'
    );
    const castleK = makeMove(kingsideGame, 'e1', 'g1');
    expect(castleK?.isCastling).toBe('kingside');
    expect(castleK?.castlingRookMove).toEqual({ from: 'h1', to: 'f1' });

    const queensideGame = createChessGame(
      'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1'
    );
    const castleQ = makeMove(queensideGame, 'e1', 'c1');
    expect(castleQ?.isCastling).toBe('queenside');
    expect(castleQ?.castlingRookMove).toEqual({ from: 'a1', to: 'd1' });
  });

  it('detects and executes pawn promotion', () => {
    const game = createChessGame('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    expect(isPromotionMove(game, 'a7', 'a8')).toBe(true);
    expect(isPromotionMove(game, 'e1', 'e2')).toBe(false);

    const promo = makeMove(game, 'a7', 'a8', 'q');
    expect(promo?.isPromotion).toBe(true);
    expect(promo?.promotedTo).toBe('q');
    expect(promo?.piece).toBe('p');
  });

  it('detects Scholar Mate checkmate with winner white', () => {
    const game = createChessGame();
    makeMove(game, 'e2', 'e4');
    makeMove(game, 'e7', 'e5');
    makeMove(game, 'f1', 'c4');
    makeMove(game, 'b8', 'c6');
    makeMove(game, 'd1', 'h5');
    makeMove(game, 'g8', 'f6');
    const mate = makeMove(game, 'h5', 'f7');

    expect(mate?.isCheck).toBe(true);
    expect(mate?.isCheckmate).toBe(true);

    const snap = getBoardSnapshot(game);
    expect(snap.status).toBe('checkmate');
    expect(snap.winner).toBe('w');
    expect(snap.checkSquare).toBe('e8');
  });

  it('detects stalemate draw accurately', () => {
    const game = createChessGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    const snap = getBoardSnapshot(game);
    expect(snap.status).toBe('draw');
    expect(snap.drawReason).toBe('stalemate');
    expect(snap.winner).toBeNull();
  });

  it('tracks captured pieces and material advantage', () => {
    const game = createChessGame();
    makeMove(game, 'e2', 'e4');
    makeMove(game, 'd7', 'd5');
    makeMove(game, 'e4', 'd5'); // white captures black pawn (+1)
    makeMove(game, 'd8', 'd5'); // black captures white pawn (0)
    makeMove(game, 'b1', 'c3');
    makeMove(game, 'd5', 'd4');
    makeMove(game, 'g1', 'f3');
    makeMove(game, 'e7', 'e5');
    makeMove(game, 'f3', 'd4'); // white captures black queen (+9)

    const summary = getCapturedSummary(game);
    expect(summary.whiteCaptured).toEqual(['q', 'p']);
    expect(summary.blackCaptured).toEqual(['p']);
    expect(summary.materialDiff).toBe(9);
  });

  it('supports undo and reset cleanly', () => {
    const game = createChessGame();
    makeMove(game, 'e2', 'e4');
    makeMove(game, 'e7', 'e5');
    expect(getBoardSnapshot(game).history).toHaveLength(2);

    const undone = undoMove(game);
    expect(undone?.san).toBe('e5');
    expect(getBoardSnapshot(game).turn).toBe('b');
    expect(getBoardSnapshot(game).history).toHaveLength(1);

    resetGame(game);
    const snap = getBoardSnapshot(game);
    expect(snap.turn).toBe('w');
    expect(snap.history).toHaveLength(0);
    expect(snap.board.flat().filter(Boolean)).toHaveLength(32);
  });
});
