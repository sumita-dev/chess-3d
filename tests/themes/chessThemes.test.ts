import { beforeEach, describe, expect, it } from 'vitest';
import {
  CHESS_THEMES,
  DEFAULT_THEME_ID,
  getThemeById,
  loadSavedThemeId,
  saveThemeId,
} from '../../src/themes/chessThemes';

describe('chessThemes (3D-only)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('provides exactly 6 unique 3D graphical themes with PBR materials3d config', () => {
    expect(CHESS_THEMES).toHaveLength(6);
    const ids = CHESS_THEMES.map((t) => t.id);
    expect(new Set(ids).size).toBe(6);
    expect(ids).toEqual([
      'sculpture-3d',
      'renaissance-medici',
      'renaissance-venice',
      'renaissance-davinci',
      'renaissance-versailles',
      'renaissance-vatican',
    ]);

    for (const theme of CHESS_THEMES) {
      expect(theme.is3d).toBe(true);
      expect(theme.name.length).toBeGreaterThan(2);
      expect(theme.materials3d.whitePiece.color).toBeTruthy();
      expect(theme.materials3d.blackPiece.color).toBeTruthy();
      expect(theme.materials3d.trim.color).toBeTruthy();
      expect(theme.materials3d.lightTile).toBeTruthy();
      expect(theme.materials3d.darkTile).toBeTruthy();
      expect(theme.materials3d.frame).toBeTruthy();
      expect(theme.materials3d.geometryStyle).toBeTruthy();
      expect(theme.vfx.palette.primary).toBeTruthy();
      expect(theme.vfx.palette.capture).toBeTruthy();
    }

    expect(CHESS_THEMES.filter((t) => t.era === 'renaissance')).toHaveLength(5);
  });

  it('defaults to sculpture-3d and falls back safely for removed 2D or unknown IDs', () => {
    expect(DEFAULT_THEME_ID).toBe('sculpture-3d');
    expect(getThemeById('renaissance-davinci').id).toBe('renaissance-davinci');
    expect(getThemeById('royal-obsidian').id).toBe('sculpture-3d');
    expect(getThemeById('pixel-arcade').id).toBe('sculpture-3d');
    expect(getThemeById('does-not-exist').id).toBe('sculpture-3d');
  });

  it('saves and loads selected 3D theme ID via localStorage safely', () => {
    expect(loadSavedThemeId()).toBe('sculpture-3d');
    saveThemeId('renaissance-versailles');
    expect(loadSavedThemeId()).toBe('renaissance-versailles');

    localStorage.setItem('chess-vfx-theme', 'cyber-neon');
    expect(loadSavedThemeId()).toBe('sculpture-3d');
  });
});
