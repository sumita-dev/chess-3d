import type { CaroBoardSize, CaroCoord } from '../engine/caroGame';
import type { WorldPoint3D } from './board3dCoords';

export const CARO_BOARD_WORLD_SPAN = 10.5;

export function getCaroCellSize(boardSize: CaroBoardSize): number {
  return CARO_BOARD_WORLD_SPAN / boardSize;
}

export function caroCellToWorld3D(
  row: number,
  col: number,
  boardSize: CaroBoardSize,
  y = 0
): WorldPoint3D {
  const cellSize = getCaroCellSize(boardSize);
  const half = (boardSize - 1) / 2;
  return {
    x: (col - half) * cellSize,
    y,
    z: (row - half) * cellSize,
  };
}

export function worldToCaroCell(
  x: number,
  z: number,
  boardSize: CaroBoardSize
): CaroCoord | null {
  const cellSize = getCaroCellSize(boardSize);
  const half = CARO_BOARD_WORLD_SPAN / 2;
  if (x < -half || x >= half || z < -half || z >= half) {
    return null;
  }
  const col = Math.floor((x + half) / cellSize);
  const row = Math.floor((z + half) / cellSize);
  if (row < 0 || row >= boardSize || col < 0 || col >= boardSize) {
    return null;
  }
  return { row, col };
}
