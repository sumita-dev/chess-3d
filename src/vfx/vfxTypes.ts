import type { PieceSymbol, Square } from '../engine/chessGame';
import type { ParticleShape } from '../themes/chessThemes';

export type MoveEffectKind =
  | 'pawn-dust'
  | 'knight-leap'
  | 'bishop-prism'
  | 'rook-rumble'
  | 'queen-aura'
  | 'king-halo';

export type CaptureEffectKind =
  | 'pawn-slash'
  | 'knight-meteor'
  | 'bishop-beam'
  | 'rook-ram'
  | 'queen-nova'
  | 'king-judgment';

export type ShakeIntensity = 'none' | 'soft' | 'heavy' | 'king';

export interface PieceMotionProfile {
  durationMs: number;
  arcHeight: number;
  peakScale: number;
  easing: string;
}

export interface PieceVfxEntry {
  moveEffect: MoveEffectKind;
  captureEffect: CaptureEffectKind;
  moveLabel: string;
  captureLabel: string;
  moveParticleCount: number;
  captureParticleCount: number;
  shake: ShakeIntensity;
  hitStopMs: number;
  motionProfile: PieceMotionProfile;
}

export interface CanvasPoint {
  x: number;
  y: number;
}

export type VfxEventKind =
  | 'move'
  | 'capture'
  | 'castling'
  | 'promotion'
  | 'check'
  | 'checkmate'
  | 'lift';

export interface VfxEvent {
  kind: VfxEventKind;
  piece: PieceSymbol;
  color: 'w' | 'b';
  fromSquare: Square;
  toSquare: Square;
  from: CanvasPoint;
  to: CanvasPoint;
  boardSize: number;
  effectName: MoveEffectKind | CaptureEffectKind | VfxEventKind | 'piece-lift';
  accentColor: string;
  secondaryColor: string;
  particleShape: ParticleShape;
  particleCount: number;
  shake: ShakeIntensity;
  rookFrom?: CanvasPoint;
  rookTo?: CanvasPoint;
}
