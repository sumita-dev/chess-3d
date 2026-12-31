import { describe, expect, it } from 'vitest';
import {
  computeLightningFlicker,
  generateLightningBoltSet,
  generateLightningPolyline,
} from '../../src/vfx/lightningGeometry';

describe('lightningGeometry', () => {
  it('generates a jagged 3D polyline starting and ending exactly at endpoints', () => {
    const from = { x: 0, y: 8.5, z: 0 };
    const to = { x: 0.5, y: 0.2, z: 0.5 };
    const pts = generateLightningPolyline(from, to, 12, 0.75);

    expect(pts).toHaveLength(13);
    expect(pts[0]).toEqual(from);
    expect(pts[12]).toEqual(to);

    const mid = pts[6];
    const straightMid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2 };
    const dist = Math.hypot(mid.x - straightMid.x, mid.y - straightMid.y, mid.z - straightMid.z);
    expect(dist).toBeGreaterThan(0);
  });

  it('builds main paths and branching forks anchored on main path points', () => {
    const single = generateLightningBoltSet(
      { x: 0, y: 8.5, z: 0 },
      { x: 0, y: 0.2, z: 0 },
      { segments: 12, displacement: 0.7, branchCount: 4, doubleBolt: false }
    );
    expect(single.mainPaths).toHaveLength(1);
    expect(single.branches).toHaveLength(4);
    for (const branch of single.branches) {
      expect(branch.length).toBeGreaterThanOrEqual(4);
      const anchor = branch[0];
      expect(single.mainPaths[0].some((p) => p.x === anchor.x && p.y === anchor.y && p.z === anchor.z)).toBe(true);
    }

    const doubleSet = generateLightningBoltSet(
      { x: 0, y: 9.2, z: 0 },
      { x: 0, y: 0.2, z: 0 },
      { segments: 12, displacement: 0.8, branchCount: 6, doubleBolt: true }
    );
    expect(doubleSet.mainPaths).toHaveLength(2);
    expect(doubleSet.branches).toHaveLength(6);
  });

  it('computes realistic flicker intensity peaking during strike and fading to 0', () => {
    expect(computeLightningFlicker(-0.1)).toBe(0);
    expect(computeLightningFlicker(1)).toBe(0);
    expect(computeLightningFlicker(1.5)).toBe(0);

    const earlyPeak = computeLightningFlicker(0.12);
    const dip = computeLightningFlicker(0.32);
    const secondFlash = computeLightningFlicker(0.45);
    const tail = computeLightningFlicker(0.95);

    expect(earlyPeak).toBeGreaterThan(0.8);
    expect(dip).toBeLessThan(earlyPeak);
    expect(secondFlash).toBeGreaterThan(dip);
    expect(tail).toBeLessThan(0.2);
  });
});
