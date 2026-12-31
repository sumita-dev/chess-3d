import type { ChessTheme, ParticleShape } from '../themes/chessThemes';
import { computeLightningFlicker } from './lightningGeometry';
import type { ShakeIntensity, VfxEvent } from './vfxTypes';

export const MAX_PARTICLES_2D = 300;

interface Particle2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  shape: ParticleShape;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  gravity: number;
}

type Effect2D =
  | { kind: 'ring'; x: number; y: number; startR: number; endR: number; lineWidth: number; color: string; life: number; maxLife: number }
  | { kind: 'beam'; x1: number; y1: number; x2: number; y2: number; width: number; color: string; secondary: string; life: number; maxLife: number }
  | { kind: 'slash'; x: number; y: number; angle: number; length: number; color: string; secondary: string; life: number; maxLife: number }
  | { kind: 'pillar'; x: number; y: number; width: number; height: number; color: string; secondary: string; life: number; maxLife: number }
  | { kind: 'starburst'; x: number; y: number; radius: number; rays: number; color: string; secondary: string; life: number; maxLife: number; rotation: number }
  | { kind: 'lightning'; x1: number; y1: number; x2: number; y2: number; color: string; glowColor: string; life: number; maxLife: number; points: { x: number; y: number }[]; branches: { x: number; y: number }[][] };

const SHAKE_PRIORITY: Record<ShakeIntensity, number> = {
  none: 0,
  soft: 1,
  heavy: 2,
  king: 3,
};

export class Vfx2DOverlayEngine {
  private particles: Particle2D[] = [];
  private effects: Effect2D[] = [];
  private reducedMotion = false;
  private glowBlend: 'lighter' | 'source-over' = 'lighter';

  public setReducedMotion(val: boolean): void {
    this.reducedMotion = val;
  }

  public clear(): void {
    this.particles = [];
    this.effects = [];
  }

  public hasActiveEffects(): boolean {
    return this.particles.length > 0 || this.effects.length > 0;
  }

  public emit(events: VfxEvent[], theme: ChessTheme): ShakeIntensity {
    this.glowBlend = theme.vfx.glowBlend;
    let strongest: ShakeIntensity = 'none';

    for (const evt of events) {
      if (!this.reducedMotion && SHAKE_PRIORITY[evt.shake] > SHAKE_PRIORITY[strongest]) {
        strongest = evt.shake;
      }

      const scale = this.reducedMotion ? 0.35 : 1;
      const count = Math.max(2, Math.round(evt.particleCount * scale));
      const sq = Math.max(24, evt.boardSize / 8);

      switch (evt.effectName) {
        case 'piece-lift':
          this.effects.push({
            kind: 'ring',
            x: evt.to.x,
            y: evt.to.y + sq * 0.08,
            startR: sq * 0.12,
            endR: sq * 0.62,
            lineWidth: 3.5,
            color: evt.accentColor,
            life: 0,
            maxLife: 360,
          });
          for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            const r = sq * (0.14 + Math.random() * 0.24);
            this.particles.push({
              x: evt.to.x + Math.cos(angle) * r,
              y: evt.to.y + Math.sin(angle) * r * 0.55 + sq * 0.1,
              vx: Math.cos(angle) * 18,
              vy: -(65 + Math.random() * 90),
              size: 2.8 + Math.random() * 2,
              color: i % 2 === 0 ? evt.accentColor : evt.secondaryColor,
              shape: evt.particleShape,
              life: 0,
              maxLife: 380 + Math.random() * 180,
              rotation: angle,
              vRot: (Math.random() - 0.5) * 6,
              gravity: -150,
            });
          }
          break;
        case 'pawn-dust':
          this.spawnRadial(evt.from.x, evt.from.y, count, 28, 70, 3.2, theme.vfx.palette.dust, evt.particleShape, 360, 0);
          break;
        case 'pawn-slash': {
          const angle = Math.atan2(evt.to.y - evt.from.y, evt.to.x - evt.from.x);
          this.effects.push({ kind: 'slash', x: evt.to.x, y: evt.to.y, angle, length: sq * 1.15, color: evt.accentColor, secondary: evt.secondaryColor, life: 0, maxLife: 340 });
          this.spawnLightning2D(evt.to.x, Math.max(0, evt.to.y - sq * 2.2), evt.to.x, evt.to.y, 2);
          this.spawnRadial(evt.to.x, evt.to.y, count, 90, 230, 4, evt.accentColor, evt.particleShape, 420, 90);
          break;
        }
        case 'knight-leap':
          this.effects.push({ kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.14, endR: sq * 0.62, lineWidth: 3, color: theme.vfx.palette.dust, life: 0, maxLife: 340 });
          this.spawnRadial(evt.to.x, evt.to.y, count, 55, 130, 4, theme.vfx.palette.dust, evt.particleShape, 420, 40);
          break;
        case 'knight-meteor':
          this.effects.push(
            { kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.1, endR: sq * 1.35, lineWidth: 6, color: evt.accentColor, life: 0, maxLife: 480 },
            { kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.08, endR: sq * 0.9, lineWidth: 3, color: evt.secondaryColor, life: 0, maxLife: 340 }
          );
          this.spawnLightning2D(evt.to.x, 0, evt.to.x, evt.to.y, 4);
          this.spawnRadial(evt.to.x, evt.to.y, count, 110, 290, 5.2, evt.accentColor, evt.particleShape, 520, 120);
          break;
        case 'bishop-prism':
        case 'bishop-beam':
          this.effects.push({ kind: 'beam', x1: evt.from.x, y1: evt.from.y, x2: evt.to.x, y2: evt.to.y, width: sq * (evt.kind === 'capture' ? 0.36 : 0.24), color: evt.accentColor, secondary: evt.secondaryColor, life: 0, maxLife: 380 });
          if (evt.kind === 'capture') this.spawnLightning2D(evt.to.x, 0, evt.to.x, evt.to.y, 3);
          this.spawnRadial(evt.to.x, evt.to.y, count, 75, 220, 4.5, evt.secondaryColor, 'diamond', 440, 0);
          break;
        case 'rook-rumble':
        case 'rook-ram':
          this.effects.push({ kind: 'beam', x1: evt.from.x, y1: evt.from.y, x2: evt.to.x, y2: evt.to.y, width: sq * 0.4, color: evt.accentColor, secondary: evt.secondaryColor, life: 0, maxLife: 360 });
          if (evt.kind === 'capture') {
            this.effects.push({ kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.14, endR: sq * 1.15, lineWidth: 7, color: evt.accentColor, life: 0, maxLife: 420 });
            this.spawnLightning2D(evt.to.x, 0, evt.to.x, evt.to.y, 4);
          }
          this.spawnRadial(evt.to.x, evt.to.y, count, 100, 280, 5.4, evt.accentColor, 'square', 480, 90);
          break;
        case 'queen-aura':
          this.effects.push({ kind: 'beam', x1: evt.from.x, y1: evt.from.y, x2: evt.to.x, y2: evt.to.y, width: sq * 0.3, color: theme.vfx.palette.primary, secondary: theme.vfx.palette.secondary, life: 0, maxLife: 380 });
          this.spawnRadial(evt.to.x, evt.to.y, count, 40, 140, 4.2, theme.vfx.palette.primary, evt.particleShape, 460, -15);
          break;
        case 'queen-nova':
          this.effects.push(
            { kind: 'starburst', x: evt.to.x, y: evt.to.y, radius: sq * 1.4, rays: 8, color: theme.vfx.palette.primary, secondary: theme.vfx.palette.secondary, life: 0, maxLife: 540, rotation: 0 },
            { kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.08, endR: sq * 1.5, lineWidth: 5, color: theme.vfx.palette.secondary, life: 0, maxLife: 520 }
          );
          this.spawnLightning2D(evt.to.x - 18, 0, evt.to.x, evt.to.y, 4);
          this.spawnLightning2D(evt.to.x + 18, 0, evt.to.x, evt.to.y, 3);
          this.spawnRadial(evt.to.x, evt.to.y, count, 100, 310, 5.2, theme.vfx.palette.primary, evt.particleShape, 600, -20);
          break;
        case 'king-halo':
          this.effects.push({ kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.16, endR: sq * 0.68, lineWidth: 3.5, color: theme.vfx.palette.primary, life: 0, maxLife: 380 });
          this.spawnRadial(evt.to.x, evt.to.y, count, 30, 80, 3.6, theme.vfx.palette.primary, evt.particleShape, 440, -25);
          break;
        case 'king-judgment':
        case 'promotion':
          this.effects.push(
            { kind: 'pillar', x: evt.to.x, y: evt.to.y, width: sq * 0.78, height: evt.boardSize * 0.68, color: evt.accentColor, secondary: evt.secondaryColor, life: 0, maxLife: 620 },
            { kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.12, endR: sq * 1.3, lineWidth: 6, color: evt.accentColor, life: 0, maxLife: 500 }
          );
          if (evt.effectName === 'king-judgment') this.spawnLightning2D(evt.to.x, 0, evt.to.x, evt.to.y, 4);
          this.spawnRadial(evt.to.x, evt.to.y, count, 80, 240, 5, evt.accentColor, evt.particleShape, 600, -40);
          break;
        case 'castling':
          this.effects.push({ kind: 'beam', x1: evt.from.x, y1: evt.from.y, x2: evt.rookFrom?.x ?? evt.to.x, y2: evt.rookFrom?.y ?? evt.to.y, width: sq * 0.28, color: evt.accentColor, secondary: evt.secondaryColor, life: 0, maxLife: 480 });
          break;
        case 'check':
          this.effects.push({ kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.24, endR: sq * 1.45, lineWidth: 5, color: theme.vfx.palette.check, life: 0, maxLife: 560 });
          break;
        case 'checkmate':
          this.effects.push(
            { kind: 'starburst', x: evt.to.x, y: evt.to.y, radius: sq * 2.0, rays: 12, color: theme.vfx.palette.primary, secondary: theme.vfx.palette.check, life: 0, maxLife: 900, rotation: 0 },
            { kind: 'ring', x: evt.to.x, y: evt.to.y, startR: sq * 0.15, endR: sq * 2.5, lineWidth: 7, color: theme.vfx.palette.primary, life: 0, maxLife: 880 }
          );
          this.spawnLightning2D(evt.to.x - 24, 0, evt.to.x, evt.to.y, 5);
          this.spawnLightning2D(evt.to.x + 24, 0, evt.to.x, evt.to.y, 4);
          this.spawnRadial(evt.to.x, evt.to.y, count, 110, 360, 6, theme.vfx.palette.primary, evt.particleShape, 960, 80);
          break;
      }
    }

    if (this.particles.length > MAX_PARTICLES_2D) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES_2D);
    }
    return strongest;
  }

  public step(dtMs: number): void {
    const dtSec = Math.min(0.064, Math.max(0, dtMs) / 1000);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtMs;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= 0.94;
      p.vy = p.vy * 0.94 + p.gravity * dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.rotation += p.vRot * dtSec;
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.life += dtMs;
      if (ef.life >= ef.maxLife) {
        this.effects.splice(i, 1);
      } else if (ef.kind === 'starburst') {
        ef.rotation += dtSec * 1.4;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.clearRect(0, 0, width, height);
    if (!this.hasActiveEffects()) return;

    ctx.save();
    ctx.globalCompositeOperation = this.glowBlend;

    for (const ef of this.effects) {
      const t = Math.min(1, ef.life / ef.maxLife);
      const easeOut = 1 - Math.pow(1 - t, 3);
      const alpha = 1 - t;
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;

      if (ef.kind === 'ring') {
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = Math.max(1, ef.lineWidth * (1 - t * 0.65));
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, ef.startR + (ef.endR - ef.startR) * easeOut, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ef.kind === 'beam') {
        ctx.lineCap = 'round';
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = Math.max(2, ef.width * (1 - t * 0.7));
        ctx.beginPath();
        ctx.moveTo(ef.x1, ef.y1);
        ctx.lineTo(ef.x2, ef.y2);
        ctx.stroke();
        ctx.strokeStyle = ef.secondary;
        ctx.lineWidth = Math.max(1, ef.width * 0.35 * (1 - t));
        ctx.beginPath();
        ctx.moveTo(ef.x1, ef.y1);
        ctx.lineTo(ef.x2, ef.y2);
        ctx.stroke();
      } else if (ef.kind === 'slash') {
        const half = (ef.length * (0.5 + 0.6 * easeOut)) / 2;
        ctx.translate(ef.x, ef.y);
        ctx.rotate(ef.angle + Math.PI / 4);
        ctx.fillStyle = ef.color;
        ctx.fillRect(-half, -4, half * 2, 8);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = ef.secondary;
        ctx.fillRect(-half * 0.75, -3, half * 1.5, 6);
      } else if (ef.kind === 'pillar') {
        const w = ef.width * (1 - t * 0.45);
        const grad = ctx.createLinearGradient(ef.x, ef.y - ef.height, ef.x, ef.y + 16);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.55, ef.secondary);
        grad.addColorStop(1, ef.color);
        ctx.fillStyle = grad;
        ctx.fillRect(ef.x - w / 2, ef.y - ef.height, w, ef.height + 16);
      } else if (ef.kind === 'starburst') {
        ctx.translate(ef.x, ef.y);
        ctx.rotate(ef.rotation);
        const outer = ef.radius * easeOut;
        const inner = outer * 0.22;
        ctx.fillStyle = ef.color;
        ctx.beginPath();
        for (let i = 0; i < ef.rays * 2; i++) {
          const r = i % 2 === 0 ? outer : inner;
          const a = (Math.PI * i) / ef.rays;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else if (ef.kind === 'lightning') {
        const flicker = computeLightningFlicker(t);
        if (flicker <= 0.02) {
          ctx.restore();
          continue;
        }
        if (typeof ctx.createRadialGradient === 'function') {
          const flashRadius = 64;
          const grad = ctx.createRadialGradient(ef.x2, ef.y2, 2, ef.x2, ef.y2, flashRadius);
          grad.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
          grad.addColorStop(0.35, 'rgba(56, 189, 248, 0.65)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.save();
          ctx.globalAlpha = flicker * 0.92;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(ef.x2, ef.y2, flashRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        const strokePoly = (pts: { x: number; y: number }[], width: number, stroke: string, alpha: number) => {
          if (pts.length < 2) return;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
        };
        ctx.shadowColor = ef.glowColor;
        ctx.shadowBlur = 18;
        strokePoly(ef.points, 18, '#0ea5e9', flicker * 0.48);
        strokePoly(ef.points, 9, ef.glowColor, flicker * 0.92);
        strokePoly(ef.points, 4.2, ef.color, Math.min(1, flicker * 1.15));
        for (const br of ef.branches) {
          strokePoly(br, 7, ef.glowColor, flicker * 0.72);
          strokePoly(br, 2.6, ef.color, flicker);
        }
      }
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      const size = Math.max(1, p.size * (0.45 + 0.55 * alpha));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'square') {
        ctx.fillRect(-size, -size, size * 2, size * 2);
      } else if (p.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -size * 1.25);
        ctx.lineTo(size, 0);
        ctx.lineTo(0, size * 1.25);
        ctx.lineTo(-size, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.fillRect(-size * 1.6, -size * 0.35, size * 3.2, size * 0.7);
        ctx.fillRect(-size * 0.35, -size * 1.1, size * 0.7, size * 2.2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private spawnRadial(
    x: number,
    y: number,
    count: number,
    minSpeed: number,
    maxSpeed: number,
    baseSize: number,
    color: string,
    shape: ParticleShape,
    maxLife: number,
    gravity: number
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: baseSize * (0.65 + Math.random() * 0.7),
        color,
        shape,
        life: 0,
        maxLife: maxLife * (0.7 + Math.random() * 0.5),
        rotation: angle,
        vRot: (Math.random() - 0.5) * 7,
        gravity,
      });
    }
  }

  private spawnLightning2D(x1: number, y1: number, x2: number, y2: number, branchCount: number): void {
    const segs = 11;
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const sign = i % 2 === 0 ? 1 : -1;
      const jitter = i === 0 || i === segs ? 0 : sign * (14 + Math.random() * 20) * Math.sin(t * Math.PI);
      points.push({ x: x1 + (x2 - x1) * t + jitter, y: y1 + (y2 - y1) * t });
    }
    const branches: { x: number; y: number }[][] = [];
    for (let b = 0; b < branchCount; b++) {
      const idx = 2 + Math.floor(Math.random() * Math.max(1, segs - 3));
      const a = points[idx];
      const dir = b % 2 === 0 ? 1 : -1;
      const mid1 = { x: a.x + dir * (22 + Math.random() * 20), y: a.y + 20 + Math.random() * 18 };
      const mid2 = { x: mid1.x + dir * (18 + Math.random() * 18) - dir * 8, y: mid1.y + 22 + Math.random() * 18 };
      const end = { x: mid2.x + dir * (20 + Math.random() * 22), y: mid2.y + 24 + Math.random() * 20 };
      branches.push(b % 2 === 0 ? [a, mid1, mid2, end] : [a, mid1, mid2]);
    }
    this.effects.push({
      kind: 'lightning',
      x1,
      y1,
      x2,
      y2,
      color: '#fffbeb',
      glowColor: '#38bdf8',
      life: 0,
      maxLife: 520,
      points,
      branches,
    });
  }
}
