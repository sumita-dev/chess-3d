import type { Square } from '../engine/chessGame';

export const WORLD_TILE_SIZE = 1;

const FILES = 'abcdefgh';

export interface WorldPoint3D {
  x: number;
  y: number;
  z: number;
}

export function squareToWorld3D(square: Square, y = 0): WorldPoint3D {
  const fileIndex = FILES.indexOf(square[0]);
  const rankNumber = Number(square[1]);
  return {
    x: (fileIndex - 3.5) * WORLD_TILE_SIZE,
    y,
    z: (4.5 - rankNumber) * WORLD_TILE_SIZE,
  };
}
