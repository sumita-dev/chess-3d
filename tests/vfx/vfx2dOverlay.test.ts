import { describe, expect, it } from 'vitest';
import type { MoveRecord } from '../../src/engine/chessGame';
import { getThemeById } from '../../src/themes/chessThemes';
import { buildVfxEventsForMove } from '../../src/vfx/pieceVfxConfig';
import { Vfx2DOverlayEngine } from '../../src/vfx/vfx2dOverlay';

function makeMockCtx() {
  return {
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    save: () => {},
    restore: () => {},
    clearRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    stroke: () => {},
    fill: () => {},
    arc: () => {},
    fillRect: () => {},
    translate: () => {},
    rotate: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
  } as unknown as CanvasRenderingContext2D;
}

describe('Vfx2DOverlayEngine', () => {
  it('emits lightning effect on capture, renders without throwing, and clears completely', () => {
    const engine = new Vfx2DOverlayEngine();
    const theme = getThemeById('renaissance-versailles');
    const move: MoveRecord = {
      from: 'e4',
      to: 'd5',
      piece: 'p',
      color: 'w',
      san: 'exd5',
      isCapture: true,
      captured: 'p',
      capturedSquare: 'd5',
      isEnPassant: false,
      isCastling: null,
      castlingRookMove: null,
      isPromotion: false,
      promotedTo: null,
      isCheck: false,
      isCheckmate: false,
      isDraw: false,
      checkSquare: null,
    };

    const events = buildVfxEventsForMove(move, theme, false, 600);
    engine.emit(events, theme);
    expect(engine.hasActiveEffects()).toBe(true);

    const ctx = makeMockCtx();
    let lightningStrokes = 0;
    ctx.stroke = () => {
      lightningStrokes++;
    };

    engine.step(16);
    engine.render(ctx, 600, 600);
    expect(lightningStrokes).toBeGreaterThanOrEqual(6);

    for (let i = 0; i < 60; i++) {
      engine.step(40);
    }
    expect(engine.hasActiveEffects()).toBe(false);
  });
});
