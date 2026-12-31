import type { MoveRecord, Square } from '../engine/chessGame';
import type { ChessTheme } from '../themes/chessThemes';
import { squareToWorld3D, type WorldPoint3D } from './board3dCoords';
import { generateLightningBoltSet, generateLightningPolyline } from './lightningGeometry';

export const MAX_PARTICLES_3D = 300;
export const LIGHTNING_CORE_COLOR = '#fffbeb';
export const LIGHTNING_GLOW_COLOR = '#38bdf8';

export type LightningPhase = 'tether' | 'strike' | 'afterglow';

export interface LightningBolt3D {
  id: number;
  phase: LightningPhase;
  paths: WorldPoint3D[][];
  branches: WorldPoint3D[][];
  coreColor: string;
  glowColor: string;
  coreRadius: number;
  glowRadius: number;
  from: WorldPoint3D;
  to: WorldPoint3D;
  delay: number;
  life: number;
  maxLife: number;
  reseedTimer: number;
  segments: number;
  displacement: number;
  branchCount: number;
  doubleBolt: boolean;
}

export type ParticleKind3D = 'sphere' | 'octahedron' | 'shard';

export interface Particle3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  vrx: number;
  vry: number;
  size: number;
  color: string;
  kind: ParticleKind3D;
  life: number;
  maxLife: number;
  gravity: number;
}

export type Effect3DKind = 'ring' | 'beam' | 'pillar' | 'slash' | 'nova';

export interface Effect3D {
  id: number;
  kind: Effect3DKind;
  from: WorldPoint3D;
  to: WorldPoint3D;
  color: string;
  secondaryColor: string;
  startScale: number;
  endScale: number;
  life: number;
  maxLife: number;
}

export interface FlashLight3D {
  x: number;
  y: number;
  z: number;
  color: string;
  intensity: number;
  life: number;
  maxLife: number;
}

export interface Vfx3DSimOptions {
  reducedMotion?: boolean;
}

export class Vfx3DSimulation {
  public particles: Particle3D[] = [];
  public effects: Effect3D[] = [];
  public flashes: FlashLight3D[] = [];
  public lightningBolts: LightningBolt3D[] = [];

  private nextId = 1;
  private reducedMotion: boolean;
  private cameraShake = 0;

  constructor(options: Vfx3DSimOptions = {}) {
    this.reducedMotion = Boolean(options.reducedMotion);
  }

  public setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
    if (value) {
      this.cameraShake = 0;
    }
  }

  public clear(): void {
    this.particles = [];
    this.effects = [];
    this.flashes = [];
    this.lightningBolts = [];
    this.cameraShake = 0;
  }

  public getStats(): { particles: number; effects: number; flashes: number; bolts: number } {
    return {
      particles: this.particles.length,
      effects: this.effects.length,
      flashes: this.flashes.length,
      bolts: this.lightningBolts.length,
    };
  }

  public getCameraShake(): number {
    return this.cameraShake;
  }

  public emitLift(square: Square, theme: ChessTheme): void {
    const pos = squareToWorld3D(square, 0.14);
    const count = this.reducedMotion ? 5 : 16;

    this.effects.push({
      id: this.nextId++,
      kind: 'ring',
      from: pos,
      to: pos,
      color: theme.vfx.palette.primary,
      secondaryColor: theme.vfx.palette.secondary,
      startScale: 0.25,
      endScale: 0.92,
      life: 0,
      maxLife: 0.42,
    });

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const radius = 0.22 + Math.random() * 0.24;
      this.particles.push({
        id: this.nextId++,
        x: pos.x + Math.cos(angle) * radius,
        y: pos.y + 0.05,
        z: pos.z + Math.sin(angle) * radius,
        vx: -Math.sin(angle) * 0.45,
        vy: 1.45 + Math.random() * 1.15,
        vz: Math.cos(angle) * 0.45,
        rx: 0,
        ry: angle,
        vrx: 3,
        vry: 5,
        size: 0.05 + Math.random() * 0.035,
        color: i % 2 === 0 ? theme.vfx.palette.primary : theme.vfx.palette.secondary,
        kind: 'octahedron',
        life: 0,
        maxLife: 0.55 + Math.random() * 0.22,
        gravity: 0.4,
      });
    }

    this.enforceCap();
  }

  public emitMove(move: MoveRecord, theme: ChessTheme): void {
    const from = squareToWorld3D(move.from, 0.35);
    const to = squareToWorld3D(move.to, 0.35);
    const capPos = move.capturedSquare ? squareToWorld3D(move.capturedSquare, 0.45) : to;
    const scale = this.reducedMotion ? 0.35 : 1;
    const sideColor =
      move.color === 'w' ? theme.vfx.palette.pieceWhite : theme.vfx.palette.pieceBlack;

    // 1. Movement signature per piece
    switch (move.piece) {
      case 'p':
        this.spawnBurst(from, Math.max(3, Math.round(10 * scale)), theme.vfx.palette.dust, 'sphere', 1.6, 1.1, 0.42, 4.5);
        break;
      case 'n':
        this.effects.push({
          id: this.nextId++,
          kind: 'ring',
          from: { ...to, y: 0.08 },
          to: { ...to, y: 0.08 },
          color: theme.vfx.palette.dust,
          secondaryColor: sideColor,
          startScale: 0.2,
          endScale: 1.15,
          life: 0,
          maxLife: 0.45,
        });
        this.spawnBurst(to, Math.max(4, Math.round(14 * scale)), theme.vfx.palette.dust, 'sphere', 2.4, 1.3, 0.5, 5.2);
        break;
      case 'b':
        this.effects.push({
          id: this.nextId++,
          kind: 'beam',
          from,
          to,
          color: sideColor,
          secondaryColor: theme.vfx.palette.secondary,
          startScale: 0.14,
          endScale: 0.01,
          life: 0,
          maxLife: 0.42,
        });
        this.spawnTrail(from, to, Math.max(3, Math.round(14 * scale)), theme.vfx.palette.secondary, 'octahedron', 0.45);
        break;
      case 'r':
        this.effects.push({
          id: this.nextId++,
          kind: 'beam',
          from: { ...from, y: 0.22 },
          to: { ...to, y: 0.22 },
          color: theme.vfx.palette.dust,
          secondaryColor: sideColor,
          startScale: 0.24,
          endScale: 0.02,
          life: 0,
          maxLife: 0.4,
        });
        this.spawnTrail(from, to, Math.max(4, Math.round(14 * scale)), theme.vfx.palette.dust, 'shard', 0.52);
        break;
      case 'q':
        this.effects.push({
          id: this.nextId++,
          kind: 'beam',
          from,
          to,
          color: theme.vfx.palette.primary,
          secondaryColor: theme.vfx.palette.secondary,
          startScale: 0.2,
          endScale: 0.01,
          life: 0,
          maxLife: 0.48,
        });
        this.spawnTrail(from, to, Math.max(5, Math.round(20 * scale)), theme.vfx.palette.primary, 'octahedron', 0.62);
        break;
      case 'k':
        this.effects.push({
          id: this.nextId++,
          kind: 'ring',
          from: { ...to, y: 0.1 },
          to: { ...to, y: 0.1 },
          color: theme.vfx.palette.primary,
          secondaryColor: sideColor,
          startScale: 0.2,
          endScale: 1.05,
          life: 0,
          maxLife: 0.46,
        });
        break;
    }

    // 2. Capture 3D signature per piece + 3-phase branching Lightning Strike!
    if (move.isCapture) {
      const capturedColor =
        move.color === 'w' ? theme.materials3d.blackPiece.color : theme.materials3d.whitePiece.color;
      this.emitLightningSequence(from, capPos, move.piece, Boolean(move.isCheckmate));
      this.spawnBurst(
        capPos,
        Math.max(6, Math.round(20 * scale)),
        capturedColor,
        'shard',
        4.4,
        3.6,
        0.92,
        8.6
      );
      this.addFlash(
        capPos,
        LIGHTNING_GLOW_COLOR,
        move.piece === 'q' || move.piece === 'k' || move.isCheckmate ? 56 : move.piece === 'p' ? 28 : 42,
        0.62
      );
      this.addFlash(
        { x: capPos.x, y: 3.4, z: capPos.z },
        LIGHTNING_CORE_COLOR,
        move.piece === 'q' || move.piece === 'k' ? 38 : 24,
        0.48
      );
      this.addFlash(capPos, theme.vfx.palette.capture, 7.5, 0.45);

      if (move.piece === 'p') {
        this.effects.push({
          id: this.nextId++,
          kind: 'slash',
          from: capPos,
          to: capPos,
          color: theme.vfx.palette.capture,
          secondaryColor: theme.vfx.palette.primary,
          startScale: 0.35,
          endScale: 1.45,
          life: 0,
          maxLife: 0.42,
        });
        this.spawnBurst(capPos, Math.max(6, Math.round(22 * scale)), theme.vfx.palette.capture, 'shard', 3.4, 2.8, 0.65, 7.5);
        this.bumpShake(0.12);
      } else if (move.piece === 'n') {
        this.effects.push(
          {
            id: this.nextId++,
            kind: 'ring',
            from: { ...capPos, y: 0.12 },
            to: { ...capPos, y: 0.12 },
            color: theme.vfx.palette.capture,
            secondaryColor: theme.vfx.palette.primary,
            startScale: 0.25,
            endScale: 2.35,
            life: 0,
            maxLife: 0.58,
          },
          {
            id: this.nextId++,
            kind: 'ring',
            from: { ...capPos, y: 0.18 },
            to: { ...capPos, y: 0.18 },
            color: theme.vfx.palette.primary,
            secondaryColor: theme.vfx.palette.capture,
            startScale: 0.18,
            endScale: 1.65,
            life: 0,
            maxLife: 0.42,
          }
        );
        this.spawnBurst(capPos, Math.max(8, Math.round(32 * scale)), theme.vfx.palette.capture, 'shard', 4.6, 4.1, 0.85, 8.8);
        this.bumpShake(0.28);
      } else if (move.piece === 'b') {
        this.effects.push({
          id: this.nextId++,
          kind: 'beam',
          from,
          to: capPos,
          color: theme.vfx.palette.secondary,
          secondaryColor: theme.vfx.palette.primary,
          startScale: 0.26,
          endScale: 0.02,
          life: 0,
          maxLife: 0.5,
        });
        this.spawnBurst(capPos, Math.max(8, Math.round(30 * scale)), theme.vfx.palette.secondary, 'octahedron', 4.0, 3.4, 0.78, 5.2);
        this.bumpShake(0.18);
      } else if (move.piece === 'r') {
        this.effects.push(
          {
            id: this.nextId++,
            kind: 'beam',
            from: { ...from, y: 0.35 },
            to: { ...capPos, y: 0.35 },
            color: theme.vfx.palette.capture,
            secondaryColor: theme.vfx.palette.primary,
            startScale: 0.32,
            endScale: 0.03,
            life: 0,
            maxLife: 0.46,
          },
          {
            id: this.nextId++,
            kind: 'ring',
            from: { ...capPos, y: 0.12 },
            to: { ...capPos, y: 0.12 },
            color: theme.vfx.palette.capture,
            secondaryColor: theme.vfx.palette.primary,
            startScale: 0.3,
            endScale: 2.1,
            life: 0,
            maxLife: 0.52,
          }
        );
        this.spawnBurst(capPos, Math.max(10, Math.round(36 * scale)), theme.vfx.palette.capture, 'shard', 5.2, 3.6, 0.88, 9.2);
        this.bumpShake(0.32);
      } else if (move.piece === 'q') {
        this.effects.push({
          id: this.nextId++,
          kind: 'nova',
          from: { ...capPos, y: 0.65 },
          to: { ...capPos, y: 0.65 },
          color: theme.vfx.palette.primary,
          secondaryColor: theme.vfx.palette.secondary,
          startScale: 0.25,
          endScale: 2.45,
          life: 0,
          maxLife: 0.74,
        });
        this.spawnBurst(capPos, Math.max(12, Math.round(44 * scale)), theme.vfx.palette.primary, 'octahedron', 5.2, 4.6, 0.95, 4.2);
        this.bumpShake(0.34);
      } else {
        this.effects.push({
          id: this.nextId++,
          kind: 'pillar',
          from: { ...capPos, y: 0 },
          to: { ...capPos, y: 6.5 },
          color: theme.vfx.palette.primary,
          secondaryColor: theme.vfx.palette.capture,
          startScale: 0.75,
          endScale: 0.05,
          life: 0,
          maxLife: 0.72,
        });
        this.spawnBurst(capPos, Math.max(10, Math.round(38 * scale)), theme.vfx.palette.primary, 'octahedron', 4.4, 4.2, 0.9, 3.5);
        this.bumpShake(0.38);
      }
    }

    // 3. Castling glowing light bridge
    if (move.isCastling && move.castlingRookMove) {
      const rookFrom = squareToWorld3D(move.castlingRookMove.from, 0.4);
      this.effects.push({
        id: this.nextId++,
        kind: 'beam',
        from,
        to: rookFrom,
        color: theme.vfx.palette.castling,
        secondaryColor: theme.vfx.palette.primary,
        startScale: 0.24,
        endScale: 0.02,
        life: 0,
        maxLife: 0.65,
      });
      this.spawnTrail(from, rookFrom, Math.max(6, Math.round(20 * scale)), theme.vfx.palette.castling, 'sphere', 0.6);
    }

    // 4. Promotion ascending light pillar
    if (move.isPromotion) {
      this.effects.push({
        id: this.nextId++,
        kind: 'pillar',
        from: { ...to, y: 0 },
        to: { ...to, y: 7.2 },
        color: theme.vfx.palette.promotion,
        secondaryColor: theme.vfx.palette.secondary,
        startScale: 0.85,
        endScale: 0.05,
        life: 0,
        maxLife: 0.9,
      });
      this.spawnBurst(to, Math.max(8, Math.round(30 * scale)), theme.vfx.palette.promotion, 'octahedron', 3.4, 5.2, 0.9, 2.2);
    }

    // 5. Check alert ring
    if (move.isCheck && move.checkSquare) {
      const checkPos = squareToWorld3D(move.checkSquare, 0.16);
      this.effects.push({
        id: this.nextId++,
        kind: 'ring',
        from: checkPos,
        to: checkPos,
        color: theme.vfx.palette.check,
        secondaryColor: theme.vfx.palette.capture,
        startScale: 0.3,
        endScale: 2.1,
        life: 0,
        maxLife: 0.72,
      });
      this.addFlash(checkPos, theme.vfx.palette.check, 3.6, 0.48);
    }

    // 6. Checkmate royal fireworks + pillar + double lightning judgment
    if (move.isCheckmate && move.checkSquare) {
      const matePos = squareToWorld3D(move.checkSquare, 0.5);
      this.emitLightningSequence(to, matePos, 'k', true);
      this.effects.push(
        {
          id: this.nextId++,
          kind: 'pillar',
          from: { ...matePos, y: 0 },
          to: { ...matePos, y: 9 },
          color: theme.vfx.palette.primary,
          secondaryColor: theme.vfx.palette.check,
          startScale: 1.05,
          endScale: 0.08,
          life: 0,
          maxLife: 1.25,
        },
        {
          id: this.nextId++,
          kind: 'nova',
          from: { ...matePos, y: 1.2 },
          to: { ...matePos, y: 1.2 },
          color: theme.vfx.palette.primary,
          secondaryColor: theme.vfx.palette.check,
          startScale: 0.3,
          endScale: 3.4,
          life: 0,
          maxLife: 1.15,
        }
      );
      this.spawnBurst(matePos, Math.max(16, Math.round(64 * scale)), theme.vfx.palette.primary, 'octahedron', 6.2, 6.4, 1.35, 5.2);
      this.addFlash({ ...matePos, y: 1.4 }, theme.vfx.palette.primary, 7, 0.85);
      this.bumpShake(0.45);
    }

    this.enforceCap();
  }

  public emitCaroMove(
    pos: WorldPoint3D,
    mark: 'X' | 'O',
    isOpenFour: boolean,
    theme: ChessTheme
  ): void {
    const scale = this.reducedMotion ? 0.35 : 1;
    const primary = mark === 'X' ? '#ef4444' : '#38bdf8';
    const secondary = theme.vfx.palette.primary;

    this.effects.push({
      id: this.nextId++,
      kind: 'ring',
      from: { ...pos, y: 0.1 },
      to: { ...pos, y: 0.1 },
      color: primary,
      secondaryColor: secondary,
      startScale: 0.14,
      endScale: isOpenFour ? 1.55 : 0.72,
      life: 0,
      maxLife: isOpenFour ? 0.62 : 0.38,
    });

    this.spawnBurst(
      pos,
      Math.max(4, Math.round((isOpenFour ? 18 : 10) * scale)),
      primary,
      mark === 'X' ? 'shard' : 'octahedron',
      isOpenFour ? 2.6 : 1.65,
      isOpenFour ? 2.2 : 1.35,
      isOpenFour ? 0.62 : 0.42,
      4.5
    );

    if (isOpenFour) {
      this.effects.push({
        id: this.nextId++,
        kind: 'ring',
        from: { ...pos, y: 0.14 },
        to: { ...pos, y: 0.14 },
        color: theme.vfx.palette.check,
        secondaryColor: secondary,
        startScale: 0.2,
        endScale: 2.05,
        life: 0,
        maxLife: 0.72,
      });
      this.addFlash(pos, primary, 8, 0.38);
      this.bumpShake(0.14);
    }

    this.enforceCap();
  }

  public emitCaroWin(linePositions: WorldPoint3D[], theme: ChessTheme): void {
    if (linePositions.length === 0) return;
    const scale = this.reducedMotion ? 0.35 : 1;
    const start = linePositions[0];
    const end = linePositions[linePositions.length - 1];
    const mid: WorldPoint3D = {
      x: (start.x + end.x) / 2,
      y: Math.max(start.y, end.y) + 0.25,
      z: (start.z + end.z) / 2,
    };

    this.emitLightningSequence(start, end, 'q', true);
    this.effects.push(
      {
        id: this.nextId++,
        kind: 'beam',
        from: { ...start, y: 0.24 },
        to: { ...end, y: 0.24 },
        color: theme.vfx.palette.primary,
        secondaryColor: '#fef08a',
        startScale: 0.28,
        endScale: 0.08,
        life: 0,
        maxLife: 1.25,
      },
      {
        id: this.nextId++,
        kind: 'nova',
        from: { ...mid, y: 0.9 },
        to: { ...mid, y: 0.9 },
        color: theme.vfx.palette.primary,
        secondaryColor: theme.vfx.palette.secondary,
        startScale: 0.3,
        endScale: 3.1,
        life: 0,
        maxLife: 1.15,
      },
      {
        id: this.nextId++,
        kind: 'pillar',
        from: { ...mid, y: 0 },
        to: { ...mid, y: 8.2 },
        color: theme.vfx.palette.primary,
        secondaryColor: '#fef08a',
        startScale: 0.95,
        endScale: 0.06,
        life: 0,
        maxLife: 1.2,
      }
    );

    for (const pt of linePositions) {
      this.spawnBurst(
        pt,
        Math.max(4, Math.round(14 * scale)),
        theme.vfx.palette.primary,
        'octahedron',
        3.8,
        4.6,
        1.1,
        4.8
      );
    }

    this.addFlash({ ...mid, y: 1.4 }, theme.vfx.palette.primary, 24, 0.85);
    this.bumpShake(0.42);
    this.enforceCap();
  }

  public step(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0, dtSec));

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.45);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.05) {
        p.y = 0.05;
        p.vy = Math.abs(p.vy) * 0.42;
        p.vx *= 0.72;
        p.vz *= 0.72;
      }
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.life += dt;
      if (ef.life >= ef.maxLife) {
        this.effects.splice(i, 1);
      }
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const fl = this.flashes[i];
      fl.life += dt;
      if (fl.life >= fl.maxLife) {
        this.flashes.splice(i, 1);
      }
    }

    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      const bolt = this.lightningBolts[i];
      if (bolt.delay > 0) {
        bolt.delay = Math.max(0, bolt.delay - dt);
        continue;
      }
      bolt.life += dt;
      if (bolt.life >= bolt.maxLife) {
        this.lightningBolts.splice(i, 1);
        continue;
      }
      if (bolt.phase === 'tether' || bolt.phase === 'afterglow') {
        bolt.reseedTimer += dt;
        if (bolt.reseedTimer >= 0.038) {
          bolt.reseedTimer = 0;
          const regen = generateLightningBoltSet(bolt.from, bolt.to, {
            segments: bolt.segments,
            displacement: bolt.displacement,
            branchCount: bolt.branchCount,
            doubleBolt: bolt.doubleBolt,
          });
          bolt.paths = regen.mainPaths;
          bolt.branches = regen.branches;
        }
      }
    }
  }

  private emitLightningSequence(
    attackerPos: WorldPoint3D,
    targetPos: WorldPoint3D,
    piece: MoveRecord['piece'],
    isCheckmate: boolean
  ): void {
    const isHeavy = isCheckmate || piece === 'q' || piece === 'k';
    const isPawn = piece === 'p' && !isCheckmate;
    const baseBranchCount = isHeavy ? 6 : isPawn ? 3 : 4;
    const branchCount = this.reducedMotion ? Math.max(1, Math.floor(baseBranchCount / 2)) : baseBranchCount;
    const doubleBolt = isHeavy && !this.reducedMotion;

    // Phase 1: Clash & Electric Tether Arcs (0 - 240ms)
    const tetherFrom = { ...attackerPos, y: 0.62 };
    const tetherTo = { ...targetPos, y: 0.62 };
    const tetherPaths = [
      generateLightningPolyline(tetherFrom, tetherTo, 7, 0.38),
      ...(this.reducedMotion ? [] : [generateLightningPolyline(tetherFrom, tetherTo, 6, 0.38)]),
    ];
    this.lightningBolts.push({
      id: this.nextId++,
      phase: 'tether',
      paths: tetherPaths,
      branches: [],
      coreColor: LIGHTNING_CORE_COLOR,
      glowColor: LIGHTNING_GLOW_COLOR,
      coreRadius: 0.048,
      glowRadius: 0.145,
      from: tetherFrom,
      to: tetherTo,
      delay: 0,
      life: 0,
      maxLife: 0.24,
      reseedTimer: 0,
      segments: 7,
      displacement: 0.38,
      branchCount: 0,
      doubleBolt: !this.reducedMotion,
    });

    // Phase 2: Main Branching Sky-to-Board Lightning Strike (angled for clear camera framing)
    const lateralSign = targetPos.x >= 0 ? -1 : 1;
    const skyOrigin: WorldPoint3D = isPawn
      ? { x: targetPos.x + lateralSign * 1.15, y: 6.4, z: targetPos.z - 0.85 }
      : isHeavy
        ? { x: targetPos.x + lateralSign * 1.65, y: 8.4, z: targetPos.z - 1.25 }
        : { x: targetPos.x + lateralSign * 1.45, y: 7.6, z: targetPos.z - 1.1 };
    const groundTarget: WorldPoint3D = { x: targetPos.x, y: 0.18, z: targetPos.z };
    const strikeDisplacement = isHeavy ? 1.05 : isPawn ? 0.68 : 0.88;
    const strikeSet = generateLightningBoltSet(skyOrigin, groundTarget, {
      segments: isHeavy ? 14 : 12,
      displacement: strikeDisplacement,
      branchCount,
      doubleBolt,
    });
    this.lightningBolts.push({
      id: this.nextId++,
      phase: 'strike',
      paths: strikeSet.mainPaths,
      branches: strikeSet.branches,
      coreColor: LIGHTNING_CORE_COLOR,
      glowColor: LIGHTNING_GLOW_COLOR,
      coreRadius: isHeavy ? 0.115 : isPawn ? 0.078 : 0.095,
      glowRadius: isHeavy ? 0.31 : isPawn ? 0.21 : 0.26,
      from: skyOrigin,
      to: groundTarget,
      delay: 0.02,
      life: 0,
      maxLife: isHeavy ? 0.78 : isPawn ? 0.56 : 0.66,
      reseedTimer: 0,
      segments: isHeavy ? 14 : 12,
      displacement: strikeDisplacement,
      branchCount,
      doubleBolt,
    });

    // Phase 3: Residual Crackling Static Around Victorious Piece (360ms - 800ms)
    if (!this.reducedMotion) {
      const arcStart = { x: targetPos.x - 0.28, y: 0.18, z: targetPos.z + 0.22 };
      const arcEnd = { x: targetPos.x + 0.28, y: 1.55, z: targetPos.z - 0.22 };
      const afterSet = generateLightningBoltSet(arcStart, arcEnd, {
        segments: 6,
        displacement: 0.32,
        branchCount: 1,
        doubleBolt: true,
      });
      this.lightningBolts.push({
        id: this.nextId++,
        phase: 'afterglow',
        paths: afterSet.mainPaths,
        branches: afterSet.branches,
        coreColor: LIGHTNING_CORE_COLOR,
        glowColor: LIGHTNING_GLOW_COLOR,
        coreRadius: 0.036,
        glowRadius: 0.11,
        from: arcStart,
        to: arcEnd,
        delay: 0.36,
        life: 0,
        maxLife: 0.44,
        reseedTimer: 0,
        segments: 6,
        displacement: 0.32,
        branchCount: 1,
        doubleBolt: true,
      });
    }
  }

  private bumpShake(amount: number): void {
    if (this.reducedMotion) return;
    this.cameraShake = Math.min(0.55, Math.max(this.cameraShake, amount));
  }

  private addFlash(pos: WorldPoint3D, color: string, intensity: number, maxLife: number): void {
    if (this.reducedMotion) return;
    this.flashes.push({
      x: pos.x,
      y: pos.y + 0.5,
      z: pos.z,
      color,
      intensity,
      life: 0,
      maxLife,
    });
  }

  private spawnBurst(
    origin: WorldPoint3D,
    count: number,
    color: string,
    kind: ParticleKind3D,
    speedXZ: number,
    speedY: number,
    maxLife: number,
    gravity: number
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speedXZ * (0.45 + Math.random() * 0.75);
      this.particles.push({
        id: this.nextId++,
        x: origin.x,
        y: origin.y,
        z: origin.z,
        vx: Math.cos(angle) * spd,
        vy: speedY * (0.55 + Math.random() * 0.7),
        vz: Math.sin(angle) * spd,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        vrx: (Math.random() - 0.5) * 12,
        vry: (Math.random() - 0.5) * 12,
        size: kind === 'shard' ? 0.08 + Math.random() * 0.05 : 0.065 + Math.random() * 0.04,
        color,
        kind,
        life: 0,
        maxLife: maxLife * (0.7 + Math.random() * 0.5),
        gravity,
      });
    }
  }

  private spawnTrail(
    from: WorldPoint3D,
    to: WorldPoint3D,
    count: number,
    color: string,
    kind: ParticleKind3D,
    maxLife: number
  ): void {
    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 0.5 : i / (count - 1);
      this.particles.push({
        id: this.nextId++,
        x: from.x + (to.x - from.x) * t + (Math.random() - 0.5) * 0.18,
        y: from.y + (to.y - from.y) * t + 0.15,
        z: from.z + (to.z - from.z) * t + (Math.random() - 0.5) * 0.18,
        vx: (Math.random() - 0.5) * 0.7,
        vy: 0.6 + Math.random() * 1.1,
        vz: (Math.random() - 0.5) * 0.7,
        rx: 0,
        ry: Math.random() * Math.PI,
        vrx: 4,
        vry: 5,
        size: 0.055 + Math.random() * 0.035,
        color,
        kind,
        life: 0,
        maxLife: maxLife * (0.65 + Math.random() * 0.55),
        gravity: 1.8,
      });
    }
  }

  private enforceCap(): void {
    if (this.particles.length > MAX_PARTICLES_3D) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES_3D);
    }
  }
}
