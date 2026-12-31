export type ChessThemeId =
  | 'sculpture-3d'
  | 'renaissance-medici'
  | 'renaissance-venice'
  | 'renaissance-davinci'
  | 'renaissance-versailles'
  | 'renaissance-vatican';

export type GeometryStyle3D =
  | 'sculpture'
  | 'medici'
  | 'venice'
  | 'davinci'
  | 'versailles'
  | 'vatican';

export type ParticleShape = 'circle' | 'square' | 'diamond' | 'spark';

export interface PieceMaterialConfig3D {
  color: string;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
}

export interface ChessTheme {
  id: ChessThemeId;
  name: string;
  subtitle: string;
  isLightUi: boolean;
  is3d: true;
  era?: 'renaissance';
  board: {
    light: string;
    dark: string;
    border: string;
    coordLight: string;
    coordDark: string;
    selectedOverlay: string;
    lastMoveOverlay: string;
    hintDot: string;
    hintRing: string;
    textureClass: string;
    frameShadow: string;
  };
  materials3d: {
    geometryStyle: GeometryStyle3D;
    whitePiece: PieceMaterialConfig3D;
    blackPiece: PieceMaterialConfig3D;
    trim: PieceMaterialConfig3D;
    accentGem: string;
    lightTile: string;
    darkTile: string;
    tileRoughness: number;
    frame: string;
    frameMetalness: number;
    frameRoughness: number;
    floorColor: string;
    keyLightColor: string;
    rimLightColor: string;
    fogColor: string;
  };
  ui: {
    pageBg: string;
    surfaceBg: string;
    surfaceBorder: string;
    surfaceHover: string;
    textPrimary: string;
    textSecondary: string;
    accent: string;
    accentText: string;
    activePlayerRing: string;
    badgeBg: string;
    badgeText: string;
  };
  vfx: {
    palette: {
      primary: string;
      secondary: string;
      capture: string;
      check: string;
      promotion: string;
      castling: string;
      dust: string;
      pieceWhite: string;
      pieceBlack: string;
    };
    particleShape: ParticleShape;
    glowBlend: 'lighter' | 'source-over';
  };
}

export const DEFAULT_THEME_ID: ChessThemeId = 'sculpture-3d';
const STORAGE_KEY = 'chess-vfx-theme';

export const CHESS_THEMES: readonly ChessTheme[] = [
  {
    id: 'sculpture-3d',
    name: 'Tượng 3D Hoàng Kim',
    subtitle: 'Điêu khắc 3D • Cẩm thạch',
    isLightUi: false,
    is3d: true,
    board: {
      light: '#e2e8f0',
      dark: '#3b4d63',
      border: 'linear-gradient(145deg, #c9a24c 0%, #6b4e16 55%, #3d2c0b 100%)',
      coordLight: '#1e293b',
      coordDark: '#e2e8f0',
      selectedOverlay: 'rgba(251, 191, 36, 0.44)',
      lastMoveOverlay: 'rgba(56, 189, 248, 0.28)',
      hintDot: 'rgba(14, 165, 233, 0.72)',
      hintRing: 'rgba(251, 191, 36, 0.94)',
      textureClass: 'board-3d-slab',
      frameShadow:
        '0 14px 0 #2e2108, 0 22px 44px rgba(0, 0, 0, 0.68), inset 0 2px 3px rgba(254, 240, 138, 0.42)',
    },
    materials3d: {
      geometryStyle: 'sculpture',
      whitePiece: { color: '#f1f5f9', metalness: 0.14, roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.12 },
      blackPiece: { color: '#1e293b', metalness: 0.55, roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.15 },
      trim: { color: '#f0b940', metalness: 0.9, roughness: 0.2, emissive: '#784c05', emissiveIntensity: 0.14 },
      accentGem: '#38bdf8',
      lightTile: '#dbe4ef',
      darkTile: '#2d3f54',
      tileRoughness: 0.28,
      frame: '#8f6920',
      frameMetalness: 0.75,
      frameRoughness: 0.28,
      floorColor: '#0c1320',
      keyLightColor: '#fff6e0',
      rimLightColor: '#7dd3fc',
      fogColor: '#0a101d',
    },
    ui: {
      pageBg: 'radial-gradient(circle at top, #1f2b3f 0%, #0d1421 55%, #070b14 100%)',
      surfaceBg: 'rgba(17, 26, 42, 0.88)',
      surfaceBorder: 'rgba(217, 179, 86, 0.30)',
      surfaceHover: 'rgba(30, 44, 68, 0.94)',
      textPrimary: '#f8fafc',
      textSecondary: '#b6c4d6',
      accent: '#f5b942',
      accentText: '#1a1204',
      activePlayerRing: '0 0 0 2px #f5b942, 0 0 24px rgba(245, 185, 66, 0.32)',
      badgeBg: 'rgba(245, 185, 66, 0.18)',
      badgeText: '#fde68a',
    },
    vfx: {
      palette: {
        primary: '#fbbf24',
        secondary: '#38bdf8',
        capture: '#f97316',
        check: '#ef4444',
        promotion: '#fef08a',
        castling: '#7dd3fc',
        dust: '#e2e8f0',
        pieceWhite: '#fef9c3',
        pieceBlack: '#60a5fa',
      },
      particleShape: 'spark',
      glowBlend: 'lighter',
    },
  },
  {
    id: 'renaissance-medici',
    name: 'Phục Hưng Medici',
    subtitle: 'Florence • Cẩm thạch Carrara',
    isLightUi: false,
    is3d: true,
    era: 'renaissance',
    board: {
      light: '#f3efe6',
      dark: '#1f4d3f',
      border: 'linear-gradient(145deg, #d4af37 0%, #6e4e18 52%, #29463b 100%)',
      coordLight: '#1f4d3f',
      coordDark: '#f3efe6',
      selectedOverlay: 'rgba(212, 175, 55, 0.45)',
      lastMoveOverlay: 'rgba(52, 211, 153, 0.28)',
      hintDot: 'rgba(16, 185, 129, 0.80)',
      hintRing: 'rgba(212, 175, 55, 0.96)',
      textureClass: 'board-3d-slab',
      frameShadow:
        '0 14px 0 #143229, 0 22px 46px rgba(0,0,0,0.68), inset 0 2px 3px rgba(254,240,138,0.38)',
    },
    materials3d: {
      geometryStyle: 'medici',
      whitePiece: { color: '#f6f2e8', metalness: 0.08, roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.1 },
      blackPiece: { color: '#1b5744', metalness: 0.36, roughness: 0.22, clearcoat: 0.82, clearcoatRoughness: 0.14 },
      trim: { color: '#d4af37', metalness: 0.92, roughness: 0.22, emissive: '#6e4f0e', emissiveIntensity: 0.16 },
      accentGem: '#e11d48',
      lightTile: '#ede7da',
      darkTile: '#1d4c3e',
      tileRoughness: 0.22,
      frame: '#7d5f1f',
      frameMetalness: 0.72,
      frameRoughness: 0.3,
      floorColor: '#0b1915',
      keyLightColor: '#fff4d6',
      rimLightColor: '#6ee7b7',
      fogColor: '#091612',
    },
    ui: {
      pageBg: 'radial-gradient(circle at top, #1b3a30 0%, #0d1f1a 56%, #07110e 100%)',
      surfaceBg: 'rgba(14, 31, 26, 0.88)',
      surfaceBorder: 'rgba(212, 175, 55, 0.30)',
      surfaceHover: 'rgba(23, 52, 43, 0.95)',
      textPrimary: '#fdfbf5',
      textSecondary: '#b7cfc6',
      accent: '#d4af37',
      accentText: '#112620',
      activePlayerRing: '0 0 0 2px #d4af37, 0 0 24px rgba(212, 175, 55, 0.32)',
      badgeBg: 'rgba(212, 175, 55, 0.18)',
      badgeText: '#fde68a',
    },
    vfx: {
      palette: {
        primary: '#e5c158',
        secondary: '#34d399',
        capture: '#e11d48',
        check: '#ef4444',
        promotion: '#fef08a',
        castling: '#6ee7b7',
        dust: '#e7e2d5',
        pieceWhite: '#fef9c3',
        pieceBlack: '#10b981',
      },
      particleShape: 'spark',
      glowBlend: 'lighter',
    },
  },
  {
    id: 'renaissance-venice',
    name: 'Phục Hưng Venice',
    subtitle: 'Murano • Đỏ ruby & vàng 24K',
    isLightUi: false,
    is3d: true,
    era: 'renaissance',
    board: {
      light: '#f7e9e3',
      dark: '#6e1d2f',
      border: 'linear-gradient(145deg, #f3c969 0%, #8c2339 54%, #3d0c18 100%)',
      coordLight: '#6e1d2f',
      coordDark: '#fce7f3',
      selectedOverlay: 'rgba(243, 201, 105, 0.45)',
      lastMoveOverlay: 'rgba(251, 113, 133, 0.28)',
      hintDot: 'rgba(244, 63, 94, 0.80)',
      hintRing: 'rgba(250, 204, 21, 0.96)',
      textureClass: 'board-3d-slab',
      frameShadow:
        '0 14px 0 #3a0d17, 0 22px 46px rgba(0,0,0,0.68), inset 0 2px 3px rgba(254,240,138,0.40)',
    },
    materials3d: {
      geometryStyle: 'venice',
      whitePiece: { color: '#fff1f2', metalness: 0.12, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.06 },
      blackPiece: { color: '#8f1333', metalness: 0.42, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.08, emissive: '#380412', emissiveIntensity: 0.25 },
      trim: { color: '#f3c969', metalness: 0.94, roughness: 0.16, emissive: '#78500a', emissiveIntensity: 0.2 },
      accentGem: '#fb7185',
      lightTile: '#f5e4de',
      darkTile: '#681a2b',
      tileRoughness: 0.18,
      frame: '#9b6b1e',
      frameMetalness: 0.8,
      frameRoughness: 0.24,
      floorColor: '#1a080d',
      keyLightColor: '#ffecc7',
      rimLightColor: '#fda4af',
      fogColor: '#16060b',
    },
    ui: {
      pageBg: 'radial-gradient(circle at top, #4a1523 0%, #200910 56%, #110408 100%)',
      surfaceBg: 'rgba(38, 12, 20, 0.88)',
      surfaceBorder: 'rgba(243, 201, 105, 0.30)',
      surfaceHover: 'rgba(66, 20, 34, 0.95)',
      textPrimary: '#fff7f4',
      textSecondary: '#e5b8c2',
      accent: '#f3c969',
      accentText: '#2c0a12',
      activePlayerRing: '0 0 0 2px #f3c969, 0 0 24px rgba(243, 201, 105, 0.34)',
      badgeBg: 'rgba(243, 201, 105, 0.18)',
      badgeText: '#fde68a',
    },
    vfx: {
      palette: {
        primary: '#f3c969',
        secondary: '#fb7185',
        capture: '#f43f5e',
        check: '#ff2e63',
        promotion: '#fef08a',
        castling: '#fda4af',
        dust: '#f7dfd7',
        pieceWhite: '#fff1f2',
        pieceBlack: '#fb7185',
      },
      particleShape: 'diamond',
      glowBlend: 'lighter',
    },
  },
  {
    id: 'renaissance-davinci',
    name: 'Phục Hưng Da Vinci',
    subtitle: 'Xưởng Leonardo • Đồng thiên văn',
    isLightUi: false,
    is3d: true,
    era: 'renaissance',
    board: {
      light: '#e8d7b8',
      dark: '#4a3d31',
      border: 'linear-gradient(145deg, #d89b45 0%, #6d471d 52%, #2c2015 100%)',
      coordLight: '#4a3d31',
      coordDark: '#f5e7cb',
      selectedOverlay: 'rgba(245, 158, 11, 0.45)',
      lastMoveOverlay: 'rgba(217, 119, 6, 0.30)',
      hintDot: 'rgba(180, 83, 9, 0.80)',
      hintRing: 'rgba(251, 191, 36, 0.96)',
      textureClass: 'board-3d-slab board-wood-grain',
      frameShadow:
        '0 14px 0 #261b12, 0 22px 46px rgba(0,0,0,0.70), inset 0 2px 3px rgba(253,230,138,0.34)',
    },
    materials3d: {
      geometryStyle: 'davinci',
      whitePiece: { color: '#e6b868', metalness: 0.78, roughness: 0.24, clearcoat: 0.5 },
      blackPiece: { color: '#3b2d22', metalness: 0.82, roughness: 0.32, clearcoat: 0.4 },
      trim: { color: '#f5b041', metalness: 0.92, roughness: 0.2, emissive: '#6e3d05', emissiveIntensity: 0.18 },
      accentGem: '#93c5fd',
      lightTile: '#e3cfa9',
      darkTile: '#47392c',
      tileRoughness: 0.42,
      frame: '#6d471d',
      frameMetalness: 0.7,
      frameRoughness: 0.35,
      floorColor: '#140e09',
      keyLightColor: '#ffdfb0',
      rimLightColor: '#93c5fd',
      fogColor: '#120c08',
    },
    ui: {
      pageBg: 'radial-gradient(circle at top, #3b2c1e 0%, #19120c 56%, #0d0906 100%)',
      surfaceBg: 'rgba(30, 22, 16, 0.90)',
      surfaceBorder: 'rgba(216, 155, 69, 0.32)',
      surfaceHover: 'rgba(54, 40, 28, 0.95)',
      textPrimary: '#fef6e4',
      textSecondary: '#d6bfa0',
      accent: '#e09f3e',
      accentText: '#1c1207',
      activePlayerRing: '0 0 0 2px #e09f3e, 0 0 24px rgba(224, 159, 62, 0.32)',
      badgeBg: 'rgba(224, 159, 62, 0.20)',
      badgeText: '#fcd34d',
    },
    vfx: {
      palette: {
        primary: '#f5b041',
        secondary: '#93c5fd',
        capture: '#ea580c',
        check: '#ef4444',
        promotion: '#fde68a',
        castling: '#fbbf24',
        dust: '#e7d3b1',
        pieceWhite: '#fef3c7',
        pieceBlack: '#d97706',
      },
      particleShape: 'spark',
      glowBlend: 'lighter',
    },
  },
  {
    id: 'renaissance-versailles',
    name: 'Phục Hưng Versailles',
    subtitle: 'Sứ Sèvres • Xanh Cobalt',
    isLightUi: false,
    is3d: true,
    era: 'renaissance',
    board: {
      light: '#f1f5fb',
      dark: '#1e3a6d',
      border: 'linear-gradient(145deg, #f5d376 0%, #1b3668 55%, #102042 100%)',
      coordLight: '#1e3a6d',
      coordDark: '#e2ecff',
      selectedOverlay: 'rgba(250, 204, 21, 0.44)',
      lastMoveOverlay: 'rgba(96, 165, 250, 0.30)',
      hintDot: 'rgba(37, 99, 235, 0.80)',
      hintRing: 'rgba(250, 204, 21, 0.96)',
      textureClass: 'board-3d-slab',
      frameShadow:
        '0 14px 0 #0d1c3a, 0 22px 46px rgba(0,0,0,0.68), inset 0 2px 3px rgba(254,240,138,0.42)',
    },
    materials3d: {
      geometryStyle: 'versailles',
      whitePiece: { color: '#f8fbff', metalness: 0.08, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.08 },
      blackPiece: { color: '#1d4ed8', metalness: 0.45, roughness: 0.18, clearcoat: 0.95, clearcoatRoughness: 0.08, emissive: '#0c1f5e', emissiveIntensity: 0.2 },
      trim: { color: '#f5d376', metalness: 0.95, roughness: 0.16, emissive: '#78570e', emissiveIntensity: 0.18 },
      accentGem: '#60a5fa',
      lightTile: '#ecf2fa',
      darkTile: '#1b3566',
      tileRoughness: 0.2,
      frame: '#a8832c',
      frameMetalness: 0.82,
      frameRoughness: 0.24,
      floorColor: '#091224',
      keyLightColor: '#fff8e7',
      rimLightColor: '#93c5fd',
      fogColor: '#070e1d',
    },
    ui: {
      pageBg: 'radial-gradient(circle at top, #17305e 0%, #0b1630 56%, #050a18 100%)',
      surfaceBg: 'rgba(13, 27, 56, 0.88)',
      surfaceBorder: 'rgba(245, 211, 118, 0.32)',
      surfaceHover: 'rgba(22, 44, 88, 0.95)',
      textPrimary: '#f8fbff',
      textSecondary: '#b7c9e8',
      accent: '#f5d376',
      accentText: '#0c1b3a',
      activePlayerRing: '0 0 0 2px #f5d376, 0 0 24px rgba(245, 211, 118, 0.34)',
      badgeBg: 'rgba(245, 211, 118, 0.18)',
      badgeText: '#fef08a',
    },
    vfx: {
      palette: {
        primary: '#f5d376',
        secondary: '#60a5fa',
        capture: '#f97316',
        check: '#ef4444',
        promotion: '#fef9c3',
        castling: '#93c5fd',
        dust: '#dbeafe',
        pieceWhite: '#ffffff',
        pieceBlack: '#3b82f6',
      },
      particleShape: 'spark',
      glowBlend: 'lighter',
    },
  },
  {
    id: 'renaissance-vatican',
    name: 'Phục Hưng Vatican',
    subtitle: 'St. Peter • Travertine & Porphyry',
    isLightUi: false,
    is3d: true,
    era: 'renaissance',
    board: {
      light: '#efe6d5',
      dark: '#58293b',
      border: 'linear-gradient(145deg, #c9a66b 0%, #6d3a4b 54%, #2d141d 100%)',
      coordLight: '#58293b',
      coordDark: '#f5ede0',
      selectedOverlay: 'rgba(217, 179, 108, 0.45)',
      lastMoveOverlay: 'rgba(192, 132, 252, 0.28)',
      hintDot: 'rgba(147, 51, 234, 0.78)',
      hintRing: 'rgba(250, 204, 21, 0.95)',
      textureClass: 'board-3d-slab',
      frameShadow:
        '0 14px 0 #2b131b, 0 22px 46px rgba(0,0,0,0.70), inset 0 2px 3px rgba(254,243,199,0.36)',
    },
    materials3d: {
      geometryStyle: 'vatican',
      whitePiece: { color: '#f0e5d1', metalness: 0.08, roughness: 0.34, clearcoat: 0.5 },
      blackPiece: { color: '#6b2742', metalness: 0.32, roughness: 0.24, clearcoat: 0.85, clearcoatRoughness: 0.14 },
      trim: { color: '#d9b36c', metalness: 0.88, roughness: 0.24, emissive: '#5e4312', emissiveIntensity: 0.14 },
      accentGem: '#c084fc',
      lightTile: '#ede3d1',
      darkTile: '#552638',
      tileRoughness: 0.32,
      frame: '#805c2c',
      frameMetalness: 0.68,
      frameRoughness: 0.34,
      floorColor: '#14090e',
      keyLightColor: '#ffeed2',
      rimLightColor: '#d8b4fe',
      fogColor: '#12080c',
    },
    ui: {
      pageBg: 'radial-gradient(circle at top, #3b1c29 0%, #190c12 56%, #0d0609 100%)',
      surfaceBg: 'rgba(30, 14, 22, 0.90)',
      surfaceBorder: 'rgba(201, 166, 107, 0.30)',
      surfaceHover: 'rgba(54, 26, 38, 0.95)',
      textPrimary: '#fcf7ee',
      textSecondary: '#d4bdc6',
      accent: '#d9b36c',
      accentText: '#231018',
      activePlayerRing: '0 0 0 2px #d9b36c, 0 0 24px rgba(217, 179, 108, 0.32)',
      badgeBg: 'rgba(217, 179, 108, 0.18)',
      badgeText: '#fde68a',
    },
    vfx: {
      palette: {
        primary: '#e2c285',
        secondary: '#c084fc',
        capture: '#e11d48',
        check: '#ef4444',
        promotion: '#fef08a',
        castling: '#d8b4fe',
        dust: '#e8dfd0',
        pieceWhite: '#fef9c3',
        pieceBlack: '#c084fc',
      },
      particleShape: 'circle',
      glowBlend: 'lighter',
    },
  },
] as const;

export function getThemeById(id: string | null | undefined): ChessTheme {
  return CHESS_THEMES.find((t) => t.id === id) ?? CHESS_THEMES[0];
}

export function loadSavedThemeId(): ChessThemeId {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return getThemeById(raw).id;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function saveThemeId(id: ChessThemeId): void {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}
