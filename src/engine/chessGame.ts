import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

export type { Color, PieceSymbol, Square };

export type GameStatus = 'playing' | 'checkmate' | 'draw' | 'resigned' | 'timeout';

export type DrawReason =
  | 'stalemate'
  | 'threefold'
  | 'fifty-move'
  | 'insufficient'
  | 'agreement'
  | null;

export interface PieceCell {
  type: PieceSymbol;
  color: Color;
  square: Square;
}

export interface MoveRecord {
  from: Square;
  to: Square;
  piece: PieceSymbol;
  color: Color;
  san: string;
  isCapture: boolean;
  captured: PieceSymbol | null;
  capturedSquare: Square | null;
  isEnPassant: boolean;
  isCastling: 'kingside' | 'queenside' | null;
  castlingRookMove: { from: Square; to: Square } | null;
  isPromotion: boolean;
  promotedTo: PieceSymbol | null;
  isCheck: boolean;
  isCheckmate: boolean;
  isDraw: boolean;
  checkSquare: Square | null;
}

export interface CapturedSummary {
  whiteCaptured: PieceSymbol[];
  blackCaptured: PieceSymbol[];
  materialDiff: number;
}

export interface BoardSnapshot {
  fen: string;
  board: (PieceCell | null)[][];
  turn: Color;
  history: MoveRecord[];
  lastMove: MoveRecord | null;
  status: GameStatus;
  winner: Color | null;
  drawReason: DrawReason;
  checkSquare: Square | null;
  inCheck: boolean;
  captured: CapturedSummary;
}

export interface ChessGame {
  chess: Chess;
  historyRecords: MoveRecord[];
}

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const CAPTURE_SORT_ORDER: Record<PieceSymbol, number> = {
  q: 0,
  r: 1,
  b: 2,
  n: 3,
  p: 4,
  k: 5,
};

export function createChessGame(fen?: string): ChessGame {
  const chess = fen ? new Chess(fen) : new Chess();
  return {
    chess,
    historyRecords: [],
  };
}

export function findKingSquare(chess: Chess, color: Color): Square | null {
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.type === 'k' && cell.color === color) {
        return cell.square;
      }
    }
  }
  return null;
}

function getCastlingInfo(move: Move): {
  isCastling: 'kingside' | 'queenside' | null;
  castlingRookMove: { from: Square; to: Square } | null;
} {
  const rank = move.color === 'w' ? '1' : '8';
  if (move.flags.includes('k')) {
    return {
      isCastling: 'kingside',
      castlingRookMove: {
        from: `h${rank}` as Square,
        to: `f${rank}` as Square,
      },
    };
  }
  if (move.flags.includes('q')) {
    return {
      isCastling: 'queenside',
      castlingRookMove: {
        from: `a${rank}` as Square,
        to: `d${rank}` as Square,
      },
    };
  }
  return { isCastling: null, castlingRookMove: null };
}

function getCapturedSquare(move: Move): Square | null {
  if (!move.captured) return null;
  if (move.flags.includes('e')) {
    return `${move.to[0]}${move.from[1]}` as Square;
  }
  return move.to;
}

export function getLegalMoves(game: ChessGame, square: Square): Move[] {
  return game.chess.moves({ square, verbose: true });
}

export function isPromotionMove(game: ChessGame, from: Square, to: Square): boolean {
  const moves = game.chess.moves({ square: from, verbose: true });
  return moves.some((m) => m.to === to && Boolean(m.promotion));
}

export function makeMove(
  game: ChessGame,
  from: Square,
  to: Square,
  promotion?: PieceSymbol
): MoveRecord | null {
  try {
    const result = game.chess.move({
      from,
      to,
      promotion: promotion ?? (isPromotionMove(game, from, to) ? 'q' : undefined),
    });
    if (!result) return null;

    const isCheckmate = game.chess.isCheckmate();
    const isCheck = game.chess.inCheck();
    const isDraw = game.chess.isDraw();
    const isEnPassant = result.flags.includes('e');
    const isCapture = Boolean(result.captured);
    const { isCastling, castlingRookMove } = getCastlingInfo(result);
    const checkSquare = isCheck ? findKingSquare(game.chess, game.chess.turn()) : null;

    const record: MoveRecord = {
      from: result.from,
      to: result.to,
      piece: result.piece,
      color: result.color,
      san: result.san,
      isCapture,
      captured: result.captured ?? null,
      capturedSquare: getCapturedSquare(result),
      isEnPassant,
      isCastling,
      castlingRookMove,
      isPromotion: Boolean(result.promotion),
      promotedTo: result.promotion ?? null,
      isCheck,
      isCheckmate,
      isDraw,
      checkSquare,
    };

    game.historyRecords.push(record);
    return record;
  } catch {
    return null;
  }
}

export function undoMove(game: ChessGame): MoveRecord | null {
  const undone = game.chess.undo();
  if (!undone) return null;
  return game.historyRecords.pop() ?? null;
}

export function resetGame(game: ChessGame, fen?: string): void {
  if (fen) {
    game.chess.load(fen);
  } else {
    game.chess.reset();
  }
  game.historyRecords = [];
}

export function getCapturedSummary(game: ChessGame): CapturedSummary {
  const whiteCaptured: PieceSymbol[] = [];
  const blackCaptured: PieceSymbol[] = [];

  for (const record of game.historyRecords) {
    if (!record.captured) continue;
    if (record.color === 'w') {
      whiteCaptured.push(record.captured);
    } else {
      blackCaptured.push(record.captured);
    }
  }

  whiteCaptured.sort((a, b) => CAPTURE_SORT_ORDER[a] - CAPTURE_SORT_ORDER[b]);
  blackCaptured.sort((a, b) => CAPTURE_SORT_ORDER[a] - CAPTURE_SORT_ORDER[b]);

  const whiteScore = whiteCaptured.reduce((acc, p) => acc + PIECE_VALUES[p], 0);
  const blackScore = blackCaptured.reduce((acc, p) => acc + PIECE_VALUES[p], 0);

  return {
    whiteCaptured,
    blackCaptured,
    materialDiff: whiteScore - blackScore,
  };
}

export function getBoardSnapshot(game: ChessGame): BoardSnapshot {
  const rawBoard = game.chess.board();
  const board: (PieceCell | null)[][] = rawBoard.map((row) =>
    row.map((cell) =>
      cell
        ? {
            type: cell.type,
            color: cell.color,
            square: cell.square,
          }
        : null
    )
  );

  const turn = game.chess.turn();
  const inCheck = game.chess.inCheck();
  const checkSquare = inCheck ? findKingSquare(game.chess, turn) : null;

  let status: GameStatus = 'playing';
  let winner: Color | null = null;
  let drawReason: DrawReason = null;

  if (game.chess.isCheckmate()) {
    status = 'checkmate';
    winner = turn === 'w' ? 'b' : 'w';
  } else if (game.chess.isStalemate()) {
    status = 'draw';
    drawReason = 'stalemate';
  } else if (game.chess.isThreefoldRepetition()) {
    status = 'draw';
    drawReason = 'threefold';
  } else if (game.chess.isInsufficientMaterial()) {
    status = 'draw';
    drawReason = 'insufficient';
  } else if (game.chess.isDraw()) {
    status = 'draw';
    drawReason = 'fifty-move';
  }

  return {
    fen: game.chess.fen(),
    board,
    turn,
    history: [...game.historyRecords],
    lastMove: game.historyRecords.at(-1) ?? null,
    status,
    winner,
    drawReason,
    checkSquare,
    inCheck,
    captured: getCapturedSummary(game),
  };
}
