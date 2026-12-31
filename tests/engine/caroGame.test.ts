import { describe, expect, it } from 'vitest';
import {
  createCaroGame,
  formatCaroCoord,
  getCaroSnapshot,
  getCaroStarPoints,
  placeCaroMark,
  resetCaroGame,
  undoCaroMove,
} from '../../src/engine/caroGame';

describe('caroGame engine', () => {
  it('initializes a 15x15 empty board with block-two-ends rule and X to move', () => {
    const game = createCaroGame();
    const snap = getCaroSnapshot(game);

    expect(snap.boardSize).toBe(15);
    expect(snap.ruleMode).toBe('block-two-ends');
    expect(snap.turn).toBe('X');
    expect(snap.status).toBe('playing');
    expect(snap.winner).toBeNull();
    expect(snap.drawReason).toBeNull();
    expect(snap.winningLine).toEqual([]);
    expect(snap.lastMove).toBeNull();
    expect(snap.moveCount).toBe(0);
    expect(snap.xCount).toBe(0);
    expect(snap.oCount).toBe(0);
    expect(snap.board).toHaveLength(15);
    expect(snap.board.every((row) => row.length === 15 && row.every((cell) => cell === null))).toBe(true);
  });

  it('formats board coordinates accurately for 15x15 and 19x19', () => {
    expect(formatCaroCoord(0, 0, 15)).toBe('A15');
    expect(formatCaroCoord(7, 7, 15)).toBe('H8');
    expect(formatCaroCoord(14, 14, 15)).toBe('O1');
    expect(formatCaroCoord(0, 18, 19)).toBe('S19');
    expect(formatCaroCoord(18, 0, 19)).toBe('A1');
  });

  it('returns standard star points for 15x15 and 19x19', () => {
    expect(getCaroStarPoints(15)).toEqual([
      { row: 3, col: 3 },
      { row: 3, col: 11 },
      { row: 7, col: 7 },
      { row: 11, col: 3 },
      { row: 11, col: 11 },
    ]);
    expect(getCaroStarPoints(19)).toEqual([
      { row: 3, col: 3 },
      { row: 3, col: 9 },
      { row: 3, col: 15 },
      { row: 9, col: 3 },
      { row: 9, col: 9 },
      { row: 9, col: 15 },
      { row: 15, col: 3 },
      { row: 15, col: 9 },
      { row: 15, col: 15 },
    ]);
  });

  it('alternates turns and rejects occupied or out-of-bounds moves', () => {
    const game = createCaroGame();

    const first = placeCaroMark(game, 7, 7);
    expect(first).not.toBeNull();
    expect(first?.mark).toBe('X');
    expect(first?.coordLabel).toBe('H8');
    expect(placeCaroMark(game, 7, 7)).toBeNull();
    expect(placeCaroMark(game, -1, 0)).toBeNull();
    expect(placeCaroMark(game, 0, 15)).toBeNull();

    const second = placeCaroMark(game, 7, 8);
    expect(second?.mark).toBe('O');

    const snap = getCaroSnapshot(game);
    expect(snap.turn).toBe('X');
    expect(snap.moveCount).toBe(2);
    expect(snap.xCount).toBe(1);
    expect(snap.oCount).toBe(1);
  });

  it('detects 5-in-a-row win on all four axes and rejects moves after win', () => {
    // Horizontal
    const hGame = createCaroGame();
    for (let i = 0; i < 4; i++) {
      placeCaroMark(hGame, 7, 3 + i); // X
      placeCaroMark(hGame, 8, 3 + i); // O
    }
    const hWin = placeCaroMark(hGame, 7, 7);
    expect(hWin?.isWin).toBe(true);
    let snap = getCaroSnapshot(hGame);
    expect(snap.status).toBe('win');
    expect(snap.winner).toBe('X');
    expect(snap.winningLine).toEqual([
      { row: 7, col: 3 },
      { row: 7, col: 4 },
      { row: 7, col: 5 },
      { row: 7, col: 6 },
      { row: 7, col: 7 },
    ]);
    expect(placeCaroMark(hGame, 0, 0)).toBeNull();

    // Vertical
    const vGame = createCaroGame();
    for (let i = 0; i < 4; i++) {
      placeCaroMark(vGame, 2 + i, 5); // X
      placeCaroMark(vGame, 2 + i, 6); // O
    }
    placeCaroMark(vGame, 6, 5);
    snap = getCaroSnapshot(vGame);
    expect(snap.winner).toBe('X');
    expect(snap.winningLine).toHaveLength(5);

    // Main diagonal (\)
    const d1Game = createCaroGame();
    for (let i = 0; i < 4; i++) {
      placeCaroMark(d1Game, 2 + i, 2 + i); // X
      placeCaroMark(d1Game, 2 + i, 10); // O
    }
    placeCaroMark(d1Game, 6, 6);
    snap = getCaroSnapshot(d1Game);
    expect(snap.winner).toBe('X');
    expect(snap.winningLine).toEqual([
      { row: 2, col: 2 },
      { row: 3, col: 3 },
      { row: 4, col: 4 },
      { row: 5, col: 5 },
      { row: 6, col: 6 },
    ]);

    // Anti-diagonal (/)
    const d2Game = createCaroGame();
    for (let i = 0; i < 4; i++) {
      placeCaroMark(d2Game, 2 + i, 8 - i); // X
      placeCaroMark(d2Game, 2 + i, 0); // O
    }
    placeCaroMark(d2Game, 6, 4);
    snap = getCaroSnapshot(d2Game);
    expect(snap.winner).toBe('X');
    expect(snap.winningLine).toEqual([
      { row: 2, col: 8 },
      { row: 3, col: 7 },
      { row: 4, col: 6 },
      { row: 5, col: 5 },
      { row: 6, col: 4 },
    ]);
  });

  it('enforces Vietnamese block-two-ends rule: OXXXXX O does not win', () => {
    const game = createCaroGame({ boardSize: 15, ruleMode: 'block-two-ends' });
    // X: (7,3..7), O blocks (7,2) and (7,8)
    placeCaroMark(game, 7, 3); // X
    placeCaroMark(game, 7, 2); // O (left block)
    placeCaroMark(game, 7, 4); // X
    placeCaroMark(game, 7, 8); // O (right block)
    placeCaroMark(game, 7, 5); // X
    placeCaroMark(game, 0, 0); // O
    placeCaroMark(game, 7, 6); // X
    placeCaroMark(game, 0, 1); // O
    const move = placeCaroMark(game, 7, 7); // X completes 5 sandwiched by O

    expect(move?.isWin).toBe(false);
    const snap = getCaroSnapshot(game);
    expect(snap.status).toBe('playing');
    expect(snap.winner).toBeNull();
    expect(snap.winningLine).toEqual([]);
  });

  it('counts board edge as NOT blocked in block-two-ends rule (|XXXXXO wins)', () => {
    const game = createCaroGame({ boardSize: 15, ruleMode: 'block-two-ends' });
    // X: (7,0..4), O blocks only (7,5)
    placeCaroMark(game, 7, 0); // X
    placeCaroMark(game, 7, 5); // O (right block)
    placeCaroMark(game, 7, 1); // X
    placeCaroMark(game, 0, 0); // O
    placeCaroMark(game, 7, 2); // X
    placeCaroMark(game, 0, 1); // O
    placeCaroMark(game, 7, 3); // X
    placeCaroMark(game, 0, 2); // O
    const move = placeCaroMark(game, 7, 4); // X completes 5 touching left edge

    expect(move?.isWin).toBe(true);
    const snap = getCaroSnapshot(game);
    expect(snap.status).toBe('win');
    expect(snap.winner).toBe('X');
  });

  it('allows win when only one end is blocked (.XXXXXO)', () => {
    const game = createCaroGame({ boardSize: 15, ruleMode: 'block-two-ends' });
    placeCaroMark(game, 7, 3); // X
    placeCaroMark(game, 7, 8); // O (right block only)
    placeCaroMark(game, 7, 4); // X
    placeCaroMark(game, 0, 0); // O
    placeCaroMark(game, 7, 5); // X
    placeCaroMark(game, 0, 1); // O
    placeCaroMark(game, 7, 6); // X
    placeCaroMark(game, 0, 2); // O
    const move = placeCaroMark(game, 7, 7); // X

    expect(move?.isWin).toBe(true);
    expect(getCaroSnapshot(game).winner).toBe('X');
  });

  it('handles 6-in-a-row correctly in block-two-ends rule', () => {
    // Sandwiched 6-in-a-row does NOT win
    const blocked = createCaroGame({ boardSize: 15, ruleMode: 'block-two-ends' });
    placeCaroMark(blocked, 7, 3); // X
    placeCaroMark(blocked, 7, 2); // O
    placeCaroMark(blocked, 7, 4); // X
    placeCaroMark(blocked, 7, 9); // O
    placeCaroMark(blocked, 7, 5); // X
    placeCaroMark(blocked, 0, 0); // O
    placeCaroMark(blocked, 7, 7); // X
    placeCaroMark(blocked, 0, 1); // O
    placeCaroMark(blocked, 7, 8); // X
    placeCaroMark(blocked, 0, 2); // O
    const move = placeCaroMark(blocked, 7, 6); // X connects 6 sandwiched by O

    expect(move?.isWin).toBe(false);
    expect(getCaroSnapshot(blocked).status).toBe('playing');

    // Unblocked 6-in-a-row DOES win
    const unblocked = createCaroGame({ boardSize: 15, ruleMode: 'block-two-ends' });
    placeCaroMark(unblocked, 7, 3); // X
    placeCaroMark(unblocked, 0, 0); // O
    placeCaroMark(unblocked, 7, 4); // X
    placeCaroMark(unblocked, 1, 2); // O
    placeCaroMark(unblocked, 7, 5); // X
    placeCaroMark(unblocked, 2, 4); // O
    placeCaroMark(unblocked, 7, 7); // X
    placeCaroMark(unblocked, 3, 6); // O
    placeCaroMark(unblocked, 7, 8); // X
    placeCaroMark(unblocked, 4, 8); // O
    const winMove = placeCaroMark(unblocked, 7, 6); // X connects 6 unblocked

    expect(winMove?.isWin).toBe(true);
    expect(getCaroSnapshot(unblocked).winner).toBe('X');
    expect(getCaroSnapshot(unblocked).winningLine).toHaveLength(6);
  });

  it('wins immediately on OXXXXXO in freestyle rule', () => {
    const game = createCaroGame({ boardSize: 15, ruleMode: 'freestyle' });
    placeCaroMark(game, 7, 3); // X
    placeCaroMark(game, 7, 2); // O
    placeCaroMark(game, 7, 4); // X
    placeCaroMark(game, 7, 8); // O
    placeCaroMark(game, 7, 5); // X
    placeCaroMark(game, 0, 0); // O
    placeCaroMark(game, 7, 6); // X
    placeCaroMark(game, 0, 1); // O
    const move = placeCaroMark(game, 7, 7); // X

    expect(move?.isWin).toBe(true);
    const snap = getCaroSnapshot(game);
    expect(snap.status).toBe('win');
    expect(snap.winner).toBe('X');
  });

  it('detects open-four threat when forming 4 contiguous marks with both ends open', () => {
    const game = createCaroGame();
    placeCaroMark(game, 7, 4); // X
    placeCaroMark(game, 0, 0); // O
    placeCaroMark(game, 7, 5); // X
    placeCaroMark(game, 0, 1); // O
    placeCaroMark(game, 7, 6); // X
    placeCaroMark(game, 0, 2); // O
    const openFourMove = placeCaroMark(game, 7, 7); // X -> .XXXX.

    expect(openFourMove?.isWin).toBe(false);
    expect(openFourMove?.isOpenFour).toBe(true);

    // Closed four (blocked on one end) is NOT open-four
    const blockedFour = createCaroGame();
    placeCaroMark(blockedFour, 7, 4); // X
    placeCaroMark(blockedFour, 7, 3); // O blocks left
    placeCaroMark(blockedFour, 7, 5); // X
    placeCaroMark(blockedFour, 0, 1); // O
    placeCaroMark(blockedFour, 7, 6); // X
    placeCaroMark(blockedFour, 0, 2); // O
    const move = placeCaroMark(blockedFour, 7, 7); // X -> OXXXX.
    expect(move?.isOpenFour).toBe(false);
  });

  it('detects board-full draw when all cells are filled without a winner', () => {
    const game = createCaroGame({ boardSize: 15, ruleMode: 'freestyle' });
    // Deterministic 2x2 staggered pattern that never creates 5-in-a-row on any axis
    const board: ('X' | 'O')[][] = [];
    for (let r = 0; r < 15; r++) {
      const row: ('X' | 'O')[] = [];
      for (let c = 0; c < 15; c++) {
        // Flip every 2 rows in alternating pairs, shifted by 1 every row pair
        const block = (Math.floor(c / 2) + r) % 2;
        const val = block === 0 ? 'X' : 'O';
        row.push(val);
      }
      board.push(row);
    }
    // Wait: column pattern with block = (Math.floor(c/2) + r) % 2 alternates X/O vertically every row!
    // Horizontal runs are at most length 2!
    // Diagonal (\): (floor((c+1)/2) + r + 1) % 2 -> max run length <= 4!
    // Actually compute X and O counts carefully so we can place strictly alternating turns:
    const xs: { row: number; col: number }[] = [];
    const os: { row: number; col: number }[] = [];
    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        const mark = board[r][c];
        if (mark === 'X') xs.push({ row: r, col: c });
        else os.push({ row: r, col: c });
      }
    }
    // Ensure |xs| - |os| === 1 by adjusting last cell if needed
    expect(xs.length - os.length === 1 || os.length - xs.length === 1).toBe(true);
    const firstList = xs.length > os.length ? xs : os;
    const secondList = xs.length > os.length ? os : xs;

    for (let i = 0; i < secondList.length; i++) {
      expect(placeCaroMark(game, firstList[i].row, firstList[i].col)).not.toBeNull();
      expect(placeCaroMark(game, secondList[i].row, secondList[i].col)).not.toBeNull();
    }
    const last = placeCaroMark(game, firstList[firstList.length - 1].row, firstList[firstList.length - 1].col);
    expect(last).not.toBeNull();

    const snap = getCaroSnapshot(game);
    expect(snap.status).toBe('draw');
    expect(snap.drawReason).toBe('board-full');
    expect(snap.winner).toBeNull();
    expect(snap.moveCount).toBe(225);
  });

  it('supports undoing moves even after a win and resets cleanly with new config', () => {
    const game = createCaroGame();
    for (let i = 0; i < 4; i++) {
      placeCaroMark(game, 7, 3 + i); // X
      placeCaroMark(game, 8, 3 + i); // O
    }
    placeCaroMark(game, 7, 7); // X wins
    expect(getCaroSnapshot(game).status).toBe('win');

    const undone = undoCaroMove(game);
    expect(undone?.mark).toBe('X');
    expect(undone?.row).toBe(7);
    expect(undone?.col).toBe(7);

    const afterUndo = getCaroSnapshot(game);
    expect(afterUndo.status).toBe('playing');
    expect(afterUndo.winner).toBeNull();
    expect(afterUndo.winningLine).toEqual([]);
    expect(afterUndo.turn).toBe('X');
    expect(afterUndo.board[7][7]).toBeNull();

    resetCaroGame(game, { boardSize: 19, ruleMode: 'freestyle' });
    const resetSnap = getCaroSnapshot(game);
    expect(resetSnap.boardSize).toBe(19);
    expect(resetSnap.ruleMode).toBe('freestyle');
    expect(resetSnap.board).toHaveLength(19);
    expect(resetSnap.moveCount).toBe(0);
    expect(resetSnap.turn).toBe('X');
    expect(undoCaroMove(game)).toBeNull();
  });
});
