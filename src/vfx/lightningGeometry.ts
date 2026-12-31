import type { WorldPoint3D } from './board3dCoords';

export interface LightningBoltSetOptions {
  segments?: number;
  displacement?: number;
  branchCount?: number;
  doubleBolt?: boolean;
}

export interface LightningBoltSet {
  mainPaths: WorldPoint3D[][];
  branches: WorldPoint3D[][];
}

function normalize(v: WorldPoint3D): WorldPoint3D {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cross(a: WorldPoint3D, b: WorldPoint3D): WorldPoint3D {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function buildBasis(from: WorldPoint3D, to: WorldPoint3D): { u: WorldPoint3D; v: WorldPoint3D } {
  const dir = normalize({ x: to.x - from.x, y: to.y - from.y, z: to.z - from.z });
  const ref = Math.abs(dir.y) > 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const u = normalize(cross(dir, ref));
  const v = normalize(cross(dir, u));
  return { u, v };
}

export function generateLightningPolyline(
  from: WorldPoint3D,
  to: WorldPoint3D,
  segments = 12,
  displacement = 0.72
): WorldPoint3D[] {
  const count = Math.max(2, Math.floor(segments));
  const { u, v } = buildBasis(from, to);
  const points: WorldPoint3D[] = [];

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const base = {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      z: from.z + (to.z - from.z) * t,
    };

    if (i === 0 || i === count) {
      points.push(i === 0 ? { ...from } : { ...to });
      continue;
    }

    // Envelope pins endpoints & alternating zig-zag polarity ensures iconic sharp bolt silhouette
    const envelope = Math.pow(Math.sin(t * Math.PI), 0.78);
    const zigSign = i % 2 === 0 ? 1 : -1;
    const jitterU = zigSign * (0.48 + Math.random() * 0.58) * displacement * envelope;
    const jitterV = (Math.random() * 2 - 1) * displacement * 0.42 * envelope;

    points.push({
      x: base.x + u.x * jitterU + v.x * jitterV,
      y: base.y + u.y * jitterU + v.y * jitterV,
      z: base.z + u.z * jitterU + v.z * jitterV,
    });
  }

  return points;
}

export function generateLightningBoltSet(
  from: WorldPoint3D,
  to: WorldPoint3D,
  options: LightningBoltSetOptions = {}
): LightningBoltSet {
  const segments = options.segments ?? 12;
  const displacement = options.displacement ?? 0.72;
  const branchCount = Math.max(0, options.branchCount ?? 4);
  const doubleBolt = Boolean(options.doubleBolt);

  const mainPaths: WorldPoint3D[][] = [
    generateLightningPolyline(from, to, segments, displacement),
  ];

  if (doubleBolt) {
    const offsetOrigin = {
      x: from.x + (Math.random() > 0.5 ? 1.15 : -1.15),
      y: from.y + 0.35,
      z: from.z + (Math.random() - 0.5) * 1.1,
    };
    mainPaths.push(generateLightningPolyline(offsetOrigin, to, segments, displacement * 1.08));
  }

  const branches: WorldPoint3D[][] = [];
  for (let i = 0; i < branchCount; i++) {
    const hostPath = mainPaths[i % mainPaths.length];
    const minIdx = 2;
    const maxIdx = Math.max(minIdx, hostPath.length - 3);
    const anchorIdx = minIdx + Math.floor(Math.random() * (maxIdx - minIdx + 1));
    const anchor = hostPath[anchorIdx];

    const angle = (Math.PI * 2 * i) / Math.max(1, branchCount) + (Math.random() - 0.5) * 0.6;
    const reach = 1.55 + Math.random() * 1.45;
    const drop = 1.15 + Math.random() * 1.9;

    const branchEnd: WorldPoint3D = {
      x: anchor.x + Math.cos(angle) * reach,
      y: Math.max(0.18, anchor.y - drop),
      z: anchor.z + Math.sin(angle) * reach,
    };

    branches.push(generateLightningPolyline(anchor, branchEnd, 6, displacement * 0.58));
  }

  return { mainPaths, branches };
}

export function computeLightningFlicker(progress: number): number {
  if (progress < 0 || progress >= 1) return 0;
  if (progress < 0.05) return progress / 0.05;
  if (progress < 0.26) return 1.0;
  if (progress < 0.36) return 0.52;
  if (progress < 0.56) return 0.96;
  const tail = 1 - (progress - 0.56) / 0.44;
  return Math.max(0, tail * tail);
}
