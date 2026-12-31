import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../../src/App';

function clickSquare(square: string) {
  const btn = screen.getByRole('button', { name: square });
  fireEvent.click(btn);
}

describe('Chess App 3D integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders 32 pieces on Three.js R3F board with default sculpture-3d theme', () => {
    render(<App />);
    const app = screen.getByTestId('chess-app');
    expect(app).toHaveAttribute('data-theme', 'sculpture-3d');

    const board = screen.getByTestId('chess-board');
    expect(board).toHaveAttribute('data-engine', 'threejs-r3f');
    const occupied = board.querySelectorAll('[data-piece-on-square]:not([data-piece-on-square=""])');
    expect(occupied).toHaveLength(32);

    expect(screen.getByTestId('player-bar-w')).toHaveTextContent('Lượt đi');
  });

  it('executes opening move e2 -> e4, switches turn to black, and logs SAN history', () => {
    render(<App />);
    clickSquare('e2');
    expect(screen.getByRole('button', { name: 'e4' })).toHaveAttribute('data-legal', 'true');

    clickSquare('e4');
    expect(screen.getByRole('button', { name: 'e4' })).toHaveAttribute('data-piece-on-square', 'wp');
    expect(screen.getByRole('button', { name: 'e2' })).toHaveAttribute('data-piece-on-square', '');
    expect(screen.queryByTestId('move-history')).not.toBeInTheDocument();
    expect(screen.queryByText(/Lịch sử nước đi/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('player-bar-b')).toHaveTextContent('Lượt đi');
    expect(screen.getByTestId('vfx-banner')).toHaveTextContent('e4');
  });

  it('switches across all 6 3D themes mid-game without losing board state (no 2D themes remain)', () => {
    render(<App />);
    clickSquare('e2');
    clickSquare('e4');

    expect(screen.getAllByTestId(/^theme-option-/)).toHaveLength(6);
    expect(screen.getAllByTestId('badge-3d')).toHaveLength(6);
    expect(screen.queryByTestId('theme-option-royal-obsidian')).not.toBeInTheDocument();
    expect(screen.queryByTestId('theme-filter-2d')).not.toBeInTheDocument();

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
      const e4Sq = screen.getByRole('button', { name: 'e4' });
      expect(e4Sq).toHaveAttribute('data-piece-on-square', 'wp');
      const pieceNode = e4Sq.querySelector('[data-piece-style]');
      expect(pieceNode).toHaveAttribute('data-piece-style', id);
    }
  });

  it('tracks capture material advantage and supports undo and new game', () => {
    render(<App />);
    clickSquare('e2');
    clickSquare('e4');
    clickSquare('d7');
    clickSquare('d5');
    clickSquare('e4');
    clickSquare('d5');

    expect(screen.getByTestId('material-adv-w')).toHaveTextContent('+1');

    fireEvent.click(screen.getByTestId('btn-undo'));
    expect(screen.getByRole('button', { name: 'd5' })).toHaveAttribute('data-piece-on-square', 'bp');
    expect(screen.getByRole('button', { name: 'e4' })).toHaveAttribute('data-piece-on-square', 'wp');

    fireEvent.click(screen.getByTestId('btn-new-game'));
    expect(screen.getByTestId('btn-undo')).toBeDisabled();
    expect(screen.queryByTestId('vfx-banner')).not.toBeInTheDocument();
    const board = screen.getByTestId('chess-board');
    expect(board.querySelectorAll('[data-piece-on-square]:not([data-piece-on-square=""])')).toHaveLength(32);
  });

  it('completes Scholar Mate and shows checkmate modal with white victory', () => {
    render(<App />);
    clickSquare('e2'); clickSquare('e4');
    clickSquare('e7'); clickSquare('e5');
    clickSquare('f1'); clickSquare('c4');
    clickSquare('b8'); clickSquare('c6');
    clickSquare('d1'); clickSquare('h5');
    clickSquare('g8'); clickSquare('f6');
    clickSquare('h5'); clickSquare('f7');

    const modal = screen.getByTestId('game-over-modal');
    expect(within(modal).getByText('Phe Trắng Chiến thắng!')).toBeInTheDocument();
    expect(within(modal).getByText('Chiếu hết tuyệt đối')).toBeInTheDocument();
  });

  it('enables tabletop view mode by rotating black pieces 180 degrees', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('view-mode-tabletop'));
    expect(screen.getByTestId('chess-board')).toHaveAttribute('data-view-mode', 'tabletop');
    expect(screen.getByRole('button', { name: 'e8' })).toHaveAttribute('data-rotated', 'true');
    expect(screen.getByRole('button', { name: 'e1' })).toHaveAttribute('data-rotated', 'false');
  });

  it('displays full editable Vietnamese player names behind both Kings without truncation', () => {
    render(<App />);
    expect(screen.getByTestId('king-nameplate-w')).toHaveTextContent('Người chơi 1');
    expect(screen.getByTestId('king-nameplate-b')).toHaveTextContent('Người chơi 2');

    fireEvent.change(screen.getByTestId('player-name-input-w'), {
      target: { value: 'Nguyễn Hoàng Trọng' },
    });
    fireEvent.change(screen.getByTestId('player-name-input-b'), {
      target: { value: 'Trần Minh Quân' },
    });

    const whitePlate = screen.getByTestId('king-nameplate-w');
    const blackPlate = screen.getByTestId('king-nameplate-b');
    expect(whitePlate).toHaveTextContent('Nguyễn Hoàng Trọng');
    expect(blackPlate).toHaveTextContent('Trần Minh Quân');
    expect(whitePlate.innerHTML).not.toContain('truncate');
    expect(blackPlate.innerHTML).not.toContain('truncate');
  });

  it('lifts selected knight, renders floating shadow, highlights legal squares, and shows beginner guide', () => {
    render(<App />);
    clickSquare('g1');

    const g1Btn = screen.getByRole('button', { name: 'g1' });
    const pieceWrap = g1Btn.querySelector('[data-lifted]');
    expect(pieceWrap).toHaveAttribute('data-lifted', 'true');
    expect(within(g1Btn).getByTestId('lifted-shadow')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'f3' })).toHaveAttribute('data-legal', 'true');
    expect(screen.getByRole('button', { name: 'h3' })).toHaveAttribute('data-legal', 'true');

    const guide = screen.getByTestId('beginner-guide');
    expect(guide).toHaveTextContent('Mã');
    expect(guide).toHaveTextContent('f3');
    expect(guide).toHaveTextContent('h3');
    expect(guide).toHaveTextContent('chữ L');
  });

  it('toggles free 3D camera orbit on/off via ControlPanel and persists in localStorage', () => {
    render(<App />);
    const board = screen.getByTestId('chess-board');
    const toggleBtn = screen.getByTestId('btn-free-orbit');

    expect(board).toHaveAttribute('data-free-orbit', 'true');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    expect(toggleBtn).toHaveTextContent('BẬT');

    fireEvent.click(toggleBtn);
    expect(board).toHaveAttribute('data-free-orbit', 'false');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    expect(toggleBtn).toHaveTextContent('TẮT');
    expect(localStorage.getItem('chess-vfx-free-orbit')).toBe('false');

    fireEvent.click(toggleBtn);
    expect(board).toHaveAttribute('data-free-orbit', 'true');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('chess-vfx-free-orbit')).toBe('true');
  });

  it('switches cleanly between 3D and 2D board modes mid-game while preserving state and persisting choice', () => {
    render(<App />);
    const board = screen.getByTestId('chess-board');
    const mode3dBtn = screen.getByTestId('board-mode-3d');
    const mode2dBtn = screen.getByTestId('board-mode-2d');

    expect(board).toHaveAttribute('data-board-mode', '3d');
    expect(mode3dBtn).toHaveAttribute('aria-pressed', 'true');
    expect(mode2dBtn).toHaveAttribute('aria-pressed', 'false');

    // Make a move in 3D mode
    clickSquare('e2');
    clickSquare('e4');

    // Switch to 2D board mode
    fireEvent.click(mode2dBtn);
    expect(board).toHaveAttribute('data-board-mode', '2d');
    expect(board).toHaveAttribute('data-engine', 'flat-2d');
    expect(mode2dBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByTestId('btn-free-orbit')).not.toBeInTheDocument();
    expect(localStorage.getItem('chess-vfx-render-mode')).toBe('2d');

    // Board state preserved
    expect(screen.getByRole('button', { name: 'e4' })).toHaveAttribute('data-piece-on-square', 'wp');
    expect(screen.getByTestId('king-nameplate-w')).toHaveTextContent('Người chơi 1');

    // Switch back to 3D mode
    fireEvent.click(mode3dBtn);
    expect(board).toHaveAttribute('data-board-mode', '3d');
    expect(board).toHaveAttribute('data-engine', 'threejs-r3f');
    expect(screen.getByTestId('btn-free-orbit')).toBeInTheDocument();
    expect(localStorage.getItem('chess-vfx-render-mode')).toBe('3d');
  });

  it('enters and exits fullscreen board-only mode via button and Escape key while preserving game state', () => {
    render(<App />);
    const app = screen.getByTestId('chess-app');
    const board = screen.getByTestId('chess-board');

    clickSquare('e2');
    clickSquare('e4');

    fireEvent.click(screen.getByTestId('btn-fullscreen-board'));
    expect(app).toHaveAttribute('data-fullscreen', 'true');
    expect(board).toHaveAttribute('data-fullscreen', 'true');
    expect(screen.getByTestId('btn-exit-fullscreen')).toBeInTheDocument();

    expect(screen.queryByTestId('player-bar-w')).not.toBeInTheDocument();
    expect(screen.queryByTestId('player-bar-b')).not.toBeInTheDocument();
    expect(screen.queryByTestId('btn-new-game')).not.toBeInTheDocument();
    expect(screen.queryByTestId('theme-option-sculpture-3d')).not.toBeInTheDocument();

    // Game remains interactive inside fullscreen mode
    clickSquare('e7');
    clickSquare('e5');
    expect(screen.getByRole('button', { name: 'e4' })).toHaveAttribute('data-piece-on-square', 'wp');
    expect(screen.getByRole('button', { name: 'e5' })).toHaveAttribute('data-piece-on-square', 'bp');

    // Exit via Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(app).toHaveAttribute('data-fullscreen', 'false');
    expect(screen.getByTestId('player-bar-w')).toBeInTheDocument();
    expect(screen.getByTestId('btn-new-game')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'e5' })).toHaveAttribute('data-piece-on-square', 'bp');

    // Enter again and exit via floating button
    fireEvent.click(screen.getByTestId('btn-fullscreen-board'));
    expect(app).toHaveAttribute('data-fullscreen', 'true');
    fireEvent.click(screen.getByTestId('btn-exit-fullscreen'));
    expect(app).toHaveAttribute('data-fullscreen', 'false');
  });
});
