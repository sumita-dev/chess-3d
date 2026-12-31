import { describe, expect, it } from 'vitest';
import {
  CARO_BOARD_WORLD_SPAN,
  caroCellToWorld3D,
  getCaroCellSize,
  worldToCaroCell,
} from '../../src/vfx/caro3dCoords';

describe('caro3dCoords', () => {
  it('centers 15x15 and 19x19 boards symmetrically at the origin', () => {
    for (const size of [15, 19] as const) {
      const mid = (size - 1) / 2;
      expect(caroCellToWorld3D(mid, mid, size, 0.25)).toEqual({ x: 0, y: 0.25, z: 0 });
      expect(getCaroCellSize(size)).toBeCloseTo(CARO_BOARD_WORLD_SPAN / size, 6);

      const topLeft = caroCellToWorld3D(0, 0, size, 0);
      const bottomRight = caroCellToWorld3D(size - 1, size - 1, size, 0);
      expect(topLeft.x).toBeCloseTo(-bottomRight.x, 6);
      expect(topLeft.z).toBeCloseTo(-bottomRight.z, 6);
      expect(topLeft.x).toBeLessThan(0);
      expect(topLeft.z).toBeLessThan(0);
    }
  });

  it('round-trips worldToCaroCell accurately and rejects out-of-bounds points', () => {
    for (const size of [15, 19] as const) {
      const samples = [
        { row: 0, col: 0 },
        { row: 0, col: size - 1 },
        { row: Math.floor(size / 2), col: Math.floor(size / 2) },
        { row: size - 1, col: 0 },
        { row: size - 1, col: size - 1 },
      ];
      for (const s of samples) {
        const pt = caroCellToWorld3D(s.row, s.col, size, 0);
        expect(worldToCaroCell(pt.x, pt.z, size)).toEqual(s);
      }

      const half = CARO_BOARD_WORLD_SPAN / 2;
      expect(worldToCaroCell(half + 0.5, 0, size)).toBeNull();
      expect(worldToCaroCell(0, -half - 0.5, size)).toBeNull();
    }
  });
});
