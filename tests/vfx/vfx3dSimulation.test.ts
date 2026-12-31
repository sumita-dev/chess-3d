import { describe, expect, it } from 'vitest';
import type { MoveRecord } from '../../src/engine/chessGame';
import { getThemeById } from '../../src/themes/chessThemes';
import { squareToWorld3D } from '../../src/vfx/board3dCoords';
import { MAX_PARTICLES_3D, Vfx3DSimulation } from '../../src/vfx/vfx3dSimulation';

function makeMove(piece: MoveRecord['piece'], isCapture: boolean, extra?: Partial<MoveRecord>): MoveRecord {
  return {
    from: 'd2',
    to: 'd5',
    piece,
    color: 'w',
    san: piece.toUpperCase(),
    isCapture,
    captured: isCapture ? 'n' : null,
    capturedSquare: isCapture ? 'd5' : null,
    isEnPassant: false,
    isCastling: null,
    castlingRookMove: null,
    isPromotion: false,
    promotedTo: null,
    isCheck: false,
    isCheckmate: false,
    isDraw: false,
    checkSquare: null,
    ...extra,
  };
}

describe('board3dCoords', () => {
  it('maps board squares accurately to centered 3D world coordinates', () => {
    expect(squareToWorld3D('a1')).toEqual({ x: -3.5, y: 0, z: 3.5 });
    expect(squareToWorld3D('h8')).toEqual({ x: 3.5, y: 0, z: -3.5 });
    expect(squareToWorld3D('e4')).toEqual({ x: 0.5, y: 0, z: 0.5 });
    expect(squareToWorld3D('e1')).toEqual({ x: 0.5, y: 0, z: 3.5 });
  });
});

describe('Vfx3DSimulation', () => {
  it('spawns 3D effects and particles for all 6 pieces and cleans them up over time', () => {
    const sim = new Vfx3DSimulation();
    const theme = getThemeById('sculpture-3d');

    for (const piece of ['p', 'n', 'b', 'r', 'q', 'k'] as const) {
      sim.emitMove(makeMove(piece, true), theme);
    }
    sim.emitLift('g1', theme);

    const stats = sim.getStats();
    expect(stats.particles).toBeGreaterThan(0);
    expect(stats.effects).toBeGreaterThan(0);
    expect(sim.getCameraShake()).toBeGreaterThan(0);

    for (let i = 0; i < 60; i++) {
      sim.step(0.05);
    }
    expect(sim.getStats().particles).toBe(0);
    expect(sim.getStats().effects).toBe(0);
    expect(sim.getCameraShake()).toBe(0);
  });

  it('caps 3D particle pool strictly at MAX_PARTICLES_3D (300)', () => {
    const sim = new Vfx3DSimulation();
    const theme = getThemeById('renaissance-versailles');

    for (let i = 0; i < 20; i++) {
      sim.emitMove(
        makeMove('q', true, {
          isCheck: true,
          isCheckmate: true,
          checkSquare: 'e8',
        }),
        theme
      );
    }
    expect(sim.getStats().particles).toBeLessThanOrEqual(MAX_PARTICLES_3D);
  });

  it('supports castling, promotion, en passant and disables shake in reducedMotion mode', () => {
    const fullSim = new Vfx3DSimulation({ reducedMotion: false });
    const lightSim = new Vfx3DSimulation({ reducedMotion: true });
    const theme = getThemeById('renaissance-venice');

    fullSim.emitMove(
      makeMove('k', true, {
        isCastling: 'kingside',
        castlingRookMove: { from: 'h1', to: 'f1' },
        isPromotion: true,
        promotedTo: 'q',
      }),
      theme
    );
    lightSim.emitMove(makeMove('r', true), theme);

    expect(fullSim.getCameraShake()).toBeGreaterThan(0);
    expect(lightSim.getCameraShake()).toBe(0);
    expect(lightSim.getStats().particles).toBeLessThan(fullSim.getStats().particles);
  });

  it('emits 3-phase branching lightning bolts and captured-piece colored shards on capture', () => {
    const sim = new Vfx3DSimulation();
    const theme = getThemeById('renaissance-versailles');

    sim.emitMove(makeMove('q', true, { color: 'w', captured: 'r' }), theme);

    const phases = sim.lightningBolts.map((b) => b.phase);
    expect(phases).toContain('tether');
    expect(phases).toContain('strike');
    expect(phases).toContain('afterglow');

    const strike = sim.lightningBolts.find((b) => b.phase === 'strike')!;
    expect(strike.paths).toHaveLength(2);
    expect(strike.branches.length).toBeGreaterThanOrEqual(6);
    expect(strike.coreColor).toBe('#fffbeb');
    expect(strike.glowColor).toBe('#38bdf8');
    expect(strike.coreRadius).toBeGreaterThanOrEqual(0.075);
    expect(strike.glowRadius).toBeGreaterThanOrEqual(0.2);
    expect(sim.flashes.some((f) => f.intensity >= 25)).toBe(true);

    expect(sim.particles.some((p) => p.color === theme.materials3d.blackPiece.color)).toBe(true);

    for (let i = 0; i < 40; i++) {
      sim.step(0.05);
    }
    expect(sim.lightningBolts).toHaveLength(0);
    expect(sim.getStats().bolts).toBe(0);
  });

  it('reduces lightning bolts cleanly in reducedMotion mode', () => {
    const full = new Vfx3DSimulation({ reducedMotion: false });
    const light = new Vfx3DSimulation({ reducedMotion: true });
    const theme = getThemeById('sculpture-3d');

    full.emitMove(makeMove('n', true), theme);
    light.emitMove(makeMove('n', true), theme);

    const fullStrike = full.lightningBolts.find((b) => b.phase === 'strike')!;
    const lightStrike = light.lightningBolts.find((b) => b.phase === 'strike')!;
    expect(lightStrike.branches.length).toBeLessThan(fullStrike.branches.length);
  });

  it('emits Caro placement, open-four alert, and victory lightning VFX respecting reducedMotion', () => {
    const sim = new Vfx3DSimulation();
    const theme = getThemeById('sculpture-3d');

    sim.emitCaroMove({ x: 0, y: 0.1, z: 0 }, 'X', false, theme);
    const afterNormal = sim.getStats();
    expect(afterNormal.effects).toBeGreaterThanOrEqual(1);
    expect(afterNormal.particles).toBeGreaterThan(0);

    sim.clear();
    sim.emitCaroMove({ x: 0, y: 0.1, z: 0 }, 'O', true, theme);
    const afterOpenFour = sim.getStats();
    expect(afterOpenFour.effects).toBeGreaterThanOrEqual(2);
    expect(afterOpenFour.flashes).toBeGreaterThanOrEqual(1);

    sim.clear();
    sim.emitCaroWin(
      [
        { x: -1.4, y: 0.2, z: 0 },
        { x: -0.7, y: 0.2, z: 0 },
        { x: 0, y: 0.2, z: 0 },
        { x: 0.7, y: 0.2, z: 0 },
        { x: 1.4, y: 0.2, z: 0 },
      ],
      theme
    );
    expect(sim.getStats().bolts).toBeGreaterThanOrEqual(1);
    expect(sim.getStats().effects).toBeGreaterThanOrEqual(2);
    expect(sim.getCameraShake()).toBeGreaterThan(0);

    const lightSim = new Vfx3DSimulation({ reducedMotion: true });
    lightSim.emitCaroWin(
      [
        { x: -1, y: 0.2, z: 0 },
        { x: 1, y: 0.2, z: 0 },
      ],
      theme
    );
    expect(lightSim.getCameraShake()).toBe(0);
  });
});
