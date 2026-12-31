import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../../src/App';

function openCaro() {
  fireEvent.click(screen.getByTestId('game-tab-caro'));
}

function clickCell(row: number, col: number) {
  const board = screen.getByTestId('caro-board');
  const btn = board.querySelector(`[data-cell="${row}-${col}"]`);
  if (!btn) {
    throw new Error(`Cell ${row}-${col} not found`);
  }
  fireEvent.click(btn);
}

describe('Caro App integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('switches from Chess to Caro 15x15 with block-two-ends rule and X active', () => {
    render(<App />);
    expect(screen.getByTestId('chess-board')).toBeInTheDocument();

    openCaro();
    const board = screen.getByTestId('caro-board');
    expect(board).toHaveAttribute('data-board-size', '15');
    expect(board).toHaveAttribute('data-rule-mode', 'block-two-ends');
    expect(board).toHaveAttribute('data-board-mode', '3d');
    expect(board).toHaveAttribute('data-engine', 'threejs-r3f');
    expect(board.querySelectorAll('[data-cell]')).toHaveLength(225);

    expect(screen.getByTestId('caro-player-bar-X')).toHaveTextContent('Lượt đi');
    expect(screen.getByTestId('caro-status-banner')).toHaveTextContent('Chặn 2 đầu (VN)');
    expect(screen.getByTestId('caro-status-banner')).toHaveTextContent('15×15');
  });

  it('places alternating X/O marks, updates counts and banner, and supports undo/new game', () => {
    render(<App />);
    openCaro();

    clickCell(7, 7); // X -> H8
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-7"]')).toHaveAttribute('data-mark', 'X');
    expect(screen.getByTestId('caro-player-bar-X')).toHaveTextContent('Đã đánh: 1 quân');
    expect(screen.getByTestId('caro-player-bar-O')).toHaveTextContent('Lượt đi');
    expect(screen.getByTestId('caro-status-banner')).toHaveTextContent('H8');

    clickCell(7, 8); // O -> I8
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-8"]')).toHaveAttribute('data-mark', 'O');
    expect(screen.getByTestId('caro-player-bar-O')).toHaveTextContent('Đã đánh: 1 quân');
    expect(screen.getByTestId('caro-player-bar-X')).toHaveTextContent('Lượt đi');

    fireEvent.click(screen.getByTestId('caro-btn-undo'));
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-8"]')).toHaveAttribute('data-mark', '');
    expect(screen.getByTestId('caro-player-bar-O')).toHaveTextContent('Đã đánh: 0 quân');
    expect(screen.getByTestId('caro-player-bar-O')).toHaveTextContent('Lượt đi');

    fireEvent.click(screen.getByTestId('caro-btn-new-game'));
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-7"]')).toHaveAttribute('data-mark', '');
    expect(screen.getByTestId('caro-btn-undo')).toBeDisabled();
    expect(screen.getByTestId('caro-player-bar-X')).toHaveTextContent('Lượt đi');
  });

  it('enforces Vietnamese block-two-ends rule and triggers victory modal on unblocked 5-in-a-row', () => {
    render(<App />);
    openCaro();

    // Form O X X X X X O -> must NOT end game
    clickCell(7, 3); // X
    clickCell(7, 2); // O left block
    clickCell(7, 4); // X
    clickCell(7, 8); // O right block
    clickCell(7, 5); // X
    clickCell(0, 0); // O
    clickCell(7, 6); // X
    clickCell(1, 0); // O
    clickCell(7, 7); // X sandwiched 5
    expect(screen.queryByTestId('game-over-modal')).not.toBeInTheDocument();

    // Start fresh and form unblocked 5-in-a-row
    fireEvent.click(screen.getByTestId('caro-btn-new-game'));
    clickCell(7, 3); // X
    clickCell(8, 3); // O
    clickCell(7, 4); // X
    clickCell(8, 4); // O
    clickCell(7, 5); // X
    clickCell(8, 5); // O
    clickCell(7, 6); // X
    clickCell(8, 6); // O
    clickCell(7, 7); // X wins!

    const modal = screen.getByTestId('game-over-modal');
    expect(within(modal).getByText('Người chơi 1 (X) Chiến thắng!')).toBeInTheDocument();
    expect(within(modal).getByText(/không bị chặn 2 đầu/i)).toBeInTheDocument();

    // Can dismiss modal and inspect board, then start new game
    fireEvent.click(within(modal).getByText('Xem lại bàn cờ'));
    expect(screen.queryByTestId('game-over-modal')).not.toBeInTheDocument();
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-7"]')).toHaveAttribute('data-winning', 'true');

    fireEvent.click(screen.getByTestId('caro-btn-new-game'));
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-7"]')).toHaveAttribute('data-mark', '');
  });

  it('switches to 19x19 board and freestyle rule (OXXXXXO wins immediately)', () => {
    render(<App />);
    openCaro();

    fireEvent.click(screen.getByTestId('caro-size-19'));
    let board = screen.getByTestId('caro-board');
    expect(board).toHaveAttribute('data-board-size', '19');
    expect(board.querySelectorAll('[data-cell]')).toHaveLength(361);

    fireEvent.click(screen.getByTestId('caro-rule-freestyle'));
    board = screen.getByTestId('caro-board');
    expect(board).toHaveAttribute('data-rule-mode', 'freestyle');

    clickCell(7, 3); // X
    clickCell(7, 2); // O left block
    clickCell(7, 4); // X
    clickCell(7, 8); // O right block
    clickCell(7, 5); // X
    clickCell(0, 0); // O
    clickCell(7, 6); // X
    clickCell(1, 0); // O
    clickCell(7, 7); // X wins in freestyle even when blocked on both ends!

    expect(screen.getByTestId('game-over-modal')).toBeInTheDocument();
    expect(within(screen.getByTestId('game-over-modal')).getByText('Người chơi 1 (X) Chiến thắng!')).toBeInTheDocument();
  });

  it('preserves both Chess and Caro game states independently when switching tabs mid-game', () => {
    render(<App />);

    // Play e2->e4 in Chess
    fireEvent.click(screen.getByRole('button', { name: 'e2' }));
    fireEvent.click(screen.getByRole('button', { name: 'e4' }));
    expect(screen.getByRole('button', { name: 'e4' })).toHaveAttribute('data-piece-on-square', 'wp');

    // Switch to Caro and play H8, I8
    openCaro();
    clickCell(7, 7);
    clickCell(7, 8);
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-7"]')).toHaveAttribute('data-mark', 'X');
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-8"]')).toHaveAttribute('data-mark', 'O');

    // Switch back to Chess -> e4 preserved!
    fireEvent.click(screen.getByTestId('game-tab-chess'));
    expect(screen.getByRole('button', { name: 'e4' })).toHaveAttribute('data-piece-on-square', 'wp');
    expect(screen.getByRole('button', { name: 'e2' })).toHaveAttribute('data-piece-on-square', '');

    // Switch back to Caro -> H8/I8 preserved!
    openCaro();
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-7"]')).toHaveAttribute('data-mark', 'X');
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-8"]')).toHaveAttribute('data-mark', 'O');
  });

  it('supports all 6 Renaissance themes, 3D/2D toggle, free orbit, player rename, and fullscreen Escape exit', () => {
    render(<App />);
    openCaro();
    clickCell(7, 7);

    // Rename players
    fireEvent.change(screen.getByTestId('caro-player-name-input-X'), {
      target: { value: 'Minh Anh' },
    });
    expect(screen.getByTestId('caro-player-name-input-X')).toHaveValue('Minh Anh');

    // Switch across all 6 themes
    const themeIds = [
      'renaissance-medici',
      'renaissance-venice',
      'renaissance-davinci',
      'renaissance-versailles',
      'renaissance-vatican',
      'sculpture-3d',
    ] as const;
    for (const id of themeIds) {
      fireEvent.click(screen.getByTestId(`theme-option-${id}`));
      expect(screen.getByTestId('chess-app')).toHaveAttribute('data-theme', id);
      expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-7"]')).toHaveAttribute('data-mark', 'X');
    }

    // Toggle 3D free orbit
    const orbitBtn = screen.getByTestId('caro-btn-free-orbit');
    expect(orbitBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(orbitBtn);
    expect(orbitBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('caro-board')).toHaveAttribute('data-free-orbit', 'false');

    // Toggle 3D -> 2D
    fireEvent.click(screen.getByTestId('caro-board-mode-2d'));
    expect(screen.getByTestId('caro-board')).toHaveAttribute('data-board-mode', '2d');
    expect(screen.getByTestId('caro-board')).toHaveAttribute('data-engine', 'flat-2d');
    expect(screen.queryByTestId('caro-btn-free-orbit')).not.toBeInTheDocument();

    // Enter fullscreen and exit via Escape while preserving board state
    fireEvent.click(screen.getByTestId('caro-btn-fullscreen-board'));
    expect(screen.getByTestId('chess-app')).toHaveAttribute('data-fullscreen', 'true');
    expect(screen.queryByTestId('caro-player-bar-X')).not.toBeInTheDocument();

    clickCell(7, 8);
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-8"]')).toHaveAttribute('data-mark', 'O');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByTestId('chess-app')).toHaveAttribute('data-fullscreen', 'false');
    expect(screen.getByTestId('caro-player-bar-X')).toBeInTheDocument();
    expect(screen.getByTestId('caro-board').querySelector('[data-cell="7-8"]')).toHaveAttribute('data-mark', 'O');
  });
});
