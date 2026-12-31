export type CaroMark = 'X' | 'O';
export type CaroBoardSize = 15 | 19;
export type CaroRuleMode = 'block-two-ends' | 'freestyle';
export type CaroStatus = 'playing' | 'win' | 'draw' | 'resigned' | 'timeout';
export type CaroDrawReason = 'board-full' | 'agreement' | null;

export interface CaroCoord {
  row: number;
  col: number;
}

export interface CaroMoveRecord {
  row: number;
  col: number;
  mark: CaroMark;
  coordLabel: string;
  moveNumber: number;
  isWin: boolean;
  isOpenFour: boolean;
  isDraw: boolean;
}

export interface CaroSnapshot {
  board: (CaroMark | null)[][];
  boardSize: CaroBoardSize;
  ruleMode: CaroRuleMode;
  turn: CaroMark;
  status: CaroStatus;
  winner: CaroMark | null;
  drawReason: CaroDrawReason;
  winningLine: CaroCoord[];
  lastMove: CaroMoveRecord | null;
  moveCount: number;
  xCount: number;
  oCount: number;
}

export interface CaroGameOptions {
  boardSize?: CaroBoardSize;
  ruleMode?: CaroRuleMode;
}

export interface CaroGameController {
  board: (CaroMark | null)[][];
  boardSize: CaroBoardSize;
  ruleMode: CaroRuleMode;
  turn: CaroMark;
  status: CaroStatus;
  winner: CaroMark | null;
  drawReason: CaroDrawReason;
  winningLine: CaroCoord[];
  history: CaroMoveRecord[];
}

const AXES: readonly [number, number][] = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // main diagonal (\)
  [1, -1], // anti-diagonal (/)
];

function createEmptyBoard(size: CaroBoardSize): (CaroMark | null)[][] {
  return Array.from({ length: size }, () => Array<CaroMark | null>(size).fill(null));
}

function inBounds(row: number, col: number, size: CaroBoardSize): boolean {
  return row >= 0 && row < size && col >= 0 && col < size;
}

export function formatCaroCoord(row: number, col: number, boardSize: CaroBoardSize): string {
  const file = String.fromCharCode(65 + col);
  const rank = boardSize - row;
  return `${file}${rank}`;
}

export function getCaroStarPoints(boardSize: CaroBoardSize): CaroCoord[] {
  if (boardSize === 19) {
    const pts = [3, 9, 15];
    const result: CaroCoord[] = [];
    for (const row of pts) {
      for (const col of pts) {
        result.push({ row, col });
      }
    }
    return result;
  }
  return [
    { row: 3, col: 3 },
    { row: 3, col: 11 },
    { row: 7, col: 7 },
    { row: 11, col: 3 },
    { row: 11, col: 11 },
  ];
}

export function createCaroGame(options: CaroGameOptions = {}): CaroGameController {
  const boardSize: CaroBoardSize = options.boardSize === 19 ? 19 : 15;
  const ruleMode: CaroRuleMode = options.ruleMode === 'freestyle' ? 'freestyle' : 'block-two-ends';
  return {
    board: createEmptyBoard(boardSize),
    boardSize,
    ruleMode,
    turn: 'X',
    status: 'playing',
    winner: null,
    drawReason: null,
    winningLine: [],
    history: [],
  };
}

export function getCaroSnapshot(game: CaroGameController): CaroSnapshot {
  let xCount = 0;
  let oCount = 0;
  for (const m of game.history) {
    if (m.mark === 'X') xCount++;
    else oCount++;
  }
  return {
    board: game.board.map((r) => [...r]),
    boardSize: game.boardSize,
    ruleMode: game.ruleMode,
    turn: game.turn,
    status: game.status,
    winner: game.winner,
    drawReason: game.drawReason,
    winningLine: game.winningLine.map((c) => ({ ...c })),
    lastMove: game.history.length > 0 ? { ...game.history[game.history.length - 1] } : null,
    moveCount: game.history.length,
    xCount,
    oCount,
  };
}

function collectRun(
  board: (CaroMark | null)[][],
  boardSize: CaroBoardSize,
  row: number,
  col: number,
  dr: number,
  dc: number,
  mark: CaroMark
): { line: CaroCoord[]; before: CaroCoord; after: CaroCoord } {
  let startR = row;
  let startC = col;
  while (inBounds(startR - dr, startC - dc, boardSize) && board[startR - dr][startC - dc] === mark) {
    startR -= dr;
    startC -= dc;
  }

  const line: CaroCoord[] = [];
  let r = startR;
  let c = startC;
  while (inBounds(r, c, boardSize) && board[r][c] === mark) {
    line.push({ row: r, col: c });
    r += dr;
    c += dc;
  }

  return {
    line,
    before: { row: startR - dr, col: startC - dc },
    after: { row: r, col: c },
  };
}

function isBlockedByOpponent(
  board: (CaroMark | null)[][],
  boardSize: CaroBoardSize,
  coord: CaroCoord,
  opponent: CaroMark
): boolean {
  if (!inBounds(coord.row, coord.col, boardSize)) return false;
  return board[coord.row][coord.col] === opponent;
}

function isOpenCell(
  board: (CaroMark | null)[][],
  boardSize: CaroBoardSize,
  coord: CaroCoord
): boolean {
  return inBounds(coord.row, coord.col, boardSize) && board[coord.row][coord.col] === null;
}

export function placeCaroMark(
  game: CaroGameController,
  row: number,
  col: number
): CaroMoveRecord | null {
  if (game.status !== 'playing') return null;
  if (!inBounds(row, col, game.boardSize)) return null;
  if (game.board[row][col] !== null) return null;

  const mark = game.turn;
  const opponent: CaroMark = mark === 'X' ? 'O' : 'X';
  game.board[row][col] = mark;

  let winningLine: CaroCoord[] = [];
  let isOpenFour = false;

  for (const [dr, dc] of AXES) {
    const { line, before, after } = collectRun(
      game.board,
      game.boardSize,
      row,
      col,
      dr,
      dc,
      mark
    );

    if (line.length >= 5) {
      if (game.ruleMode === 'freestyle') {
        winningLine = line;
        break;
      }
      const blockedBefore = isBlockedByOpponent(game.board, game.boardSize, before, opponent);
      const blockedAfter = isBlockedByOpponent(game.board, game.boardSize, after, opponent);
      if (!(blockedBefore && blockedAfter)) {
        winningLine = line;
        break;
      }
    } else if (line.length === 4) {
      if (isOpenCell(game.board, game.boardSize, before) && isOpenCell(game.board, game.boardSize, after)) {
        isOpenFour = true;
      }
    }
  }

  const isWin = winningLine.length >= 5;
  const nextCount = game.history.length + 1;
  const isDraw = !isWin && nextCount >= game.boardSize * game.boardSize;

  const record: CaroMoveRecord = {
    row,
    col,
    mark,
    coordLabel: formatCaroCoord(row, col, game.boardSize),
    moveNumber: nextCount,
    isWin,
    isOpenFour: !isWin && isOpenFour,
    isDraw,
  };

  game.history.push(record);

  if (isWin) {
    game.status = 'win';
    game.winner = mark;
    game.drawReason = null;
    game.winningLine = winningLine;
  } else if (isDraw) {
    game.status = 'draw';
    game.winner = null;
    game.drawReason = 'board-full';
    game.winningLine = [];
  } else {
    game.turn = opponent;
  }

  return { ...record };
}

export function undoCaroMove(game: CaroGameController): CaroMoveRecord | null {
  const last = game.history.pop();
  if (!last) return null;

  game.board[last.row][last.col] = null;
  game.turn = last.mark;
  game.status = 'playing';
  game.winner = null;
  game.drawReason = null;
  game.winningLine = [];
  return { ...last };
}

export function resetCaroGame(
  game: CaroGameController,
  options: CaroGameOptions = {}
): void {
  const nextSize: CaroBoardSize = options.boardSize ?? game.boardSize;
  const nextRule: CaroRuleMode = options.ruleMode ?? game.ruleMode;
  game.boardSize = nextSize;
  game.ruleMode = nextRule;
  game.board = createEmptyBoard(nextSize);
  game.turn = 'X';
  game.status = 'playing';
  game.winner = null;
  game.drawReason = null;
  game.winningLine = [];
  game.history = [];
}
