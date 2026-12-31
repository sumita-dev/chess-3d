import * as THREE from 'three';
import type { PieceSymbol } from '../../engine/chessGame';

const SEGMENTS = 32;

function latheFromPairs(pairs: [number, number][]): THREE.LatheGeometry {
  const pts = pairs.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, SEGMENTS);
  geo.computeVertexNormals();
  return geo;
}

function buildKnightHeadGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.22, 0.0);
  shape.quadraticCurveTo(-0.20, 0.24, -0.10, 0.36);
  shape.quadraticCurveTo(-0.24, 0.34, -0.28, 0.44);
  shape.quadraticCurveTo(-0.22, 0.56, -0.08, 0.66);
  shape.lineTo(-0.02, 0.78);
  shape.lineTo(0.07, 0.68);
  shape.quadraticCurveTo(0.24, 0.60, 0.24, 0.36);
  shape.quadraticCurveTo(0.22, 0.14, 0.22, 0.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.04,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.translate(0, 0, -0.11);
  // Rotate so knight faces toward -Z (white looking forward toward black)
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export interface PieceGeometrySet {
  baseRing: THREE.TorusGeometry;
  pawnBody: THREE.LatheGeometry;
  pawnHead: THREE.SphereGeometry;
  rookBody: THREE.LatheGeometry;
  rookTurret: THREE.CylinderGeometry;
  rookMerlon: THREE.BoxGeometry;
  knightBase: THREE.LatheGeometry;
  knightHead: THREE.ExtrudeGeometry;
  bishopBody: THREE.LatheGeometry;
  bishopMitre: THREE.LatheGeometry;
  queenBody: THREE.LatheGeometry;
  queenCrownPoint: THREE.ConeGeometry;
  kingBody: THREE.LatheGeometry;
  kingDome: THREE.SphereGeometry;
  smallOrb: THREE.SphereGeometry;
  gearTooth: THREE.BoxGeometry;
  thinRing: THREE.TorusGeometry;
  vfxSphere: THREE.SphereGeometry;
  vfxOcta: THREE.OctahedronGeometry;
  vfxShard: THREE.TetrahedronGeometry;
  vfxRing: THREE.TorusGeometry;
  vfxBeam: THREE.CylinderGeometry;
  vfxPillar: THREE.CylinderGeometry;
  vfxSlash: THREE.BoxGeometry;
}

let cached: PieceGeometrySet | null = null;

export function getPieceGeometries(): PieceGeometrySet {
  if (cached) return cached;

  cached = {
    baseRing: new THREE.TorusGeometry(0.32, 0.032, 12, 32),

    pawnBody: latheFromPairs([
      [0.34, 0.0],
      [0.34, 0.08],
      [0.27, 0.14],
      [0.25, 0.2],
      [0.14, 0.34],
      [0.11, 0.56],
      [0.18, 0.62],
      [0.12, 0.66],
    ]),
    pawnHead: new THREE.SphereGeometry(0.175, 24, 24),

    rookBody: latheFromPairs([
      [0.36, 0.0],
      [0.36, 0.09],
      [0.30, 0.16],
      [0.24, 0.24],
      [0.22, 0.72],
      [0.28, 0.78],
      [0.30, 0.88],
      [0.24, 0.90],
    ]),
    rookTurret: new THREE.CylinderGeometry(0.28, 0.31, 0.18, 24),
    rookMerlon: new THREE.BoxGeometry(0.11, 0.13, 0.11),

    knightBase: latheFromPairs([
      [0.36, 0.0],
      [0.36, 0.09],
      [0.30, 0.17],
      [0.24, 0.28],
    ]),
    knightHead: buildKnightHeadGeometry(),

    bishopBody: latheFromPairs([
      [0.35, 0.0],
      [0.35, 0.09],
      [0.29, 0.16],
      [0.22, 0.26],
      [0.13, 0.56],
      [0.20, 0.64],
      [0.13, 0.70],
    ]),
    bishopMitre: latheFromPairs([
      [0.10, 0.0],
      [0.19, 0.14],
      [0.17, 0.28],
      [0.09, 0.42],
      [0.01, 0.48],
    ]),

    queenBody: latheFromPairs([
      [0.38, 0.0],
      [0.38, 0.10],
      [0.31, 0.18],
      [0.24, 0.30],
      [0.15, 0.66],
      [0.16, 0.88],
      [0.24, 0.96],
      [0.16, 1.02],
      [0.25, 1.18],
      [0.12, 1.18],
    ]),
    queenCrownPoint: new THREE.ConeGeometry(0.055, 0.18, 12),

    kingBody: latheFromPairs([
      [0.40, 0.0],
      [0.40, 0.10],
      [0.33, 0.19],
      [0.26, 0.32],
      [0.16, 0.70],
      [0.18, 0.94],
      [0.27, 1.02],
      [0.18, 1.08],
      [0.28, 1.24],
      [0.14, 1.24],
    ]),
    kingDome: new THREE.SphereGeometry(0.22, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55),

    smallOrb: new THREE.SphereGeometry(0.055, 14, 14),
    gearTooth: new THREE.BoxGeometry(0.08, 0.08, 0.08),
    thinRing: new THREE.TorusGeometry(0.32, 0.02, 10, 32),

    vfxSphere: new THREE.SphereGeometry(1, 10, 10),
    vfxOcta: new THREE.OctahedronGeometry(1, 0),
    vfxShard: new THREE.TetrahedronGeometry(1, 0),
    vfxRing: new THREE.TorusGeometry(1, 0.045, 10, 36),
    vfxBeam: new THREE.CylinderGeometry(1, 1, 1, 14, 1, true),
    vfxPillar: new THREE.CylinderGeometry(0.65, 1, 1, 20, 1, true),
    vfxSlash: new THREE.BoxGeometry(1, 0.06, 0.18),
  };

  return cached;
}

export const PIECE_COLLIDER_HEIGHT: Record<PieceSymbol, number> = {
  p: 1.05,
  n: 1.2,
  b: 1.32,
  r: 1.25,
  q: 1.5,
  k: 1.65,
};
