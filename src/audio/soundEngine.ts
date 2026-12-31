import type { MoveRecord, PieceSymbol } from '../engine/chessGame';

const PIECE_BASE_FREQ: Record<PieceSymbol, number> = {
  p: 310,
  n: 215,
  b: 440,
  r: 132,
  q: 523.25,
  k: 196,
};

export class ChessSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private outputNode: AudioNode | null = null;
  private muted = false;
  private volume = 1;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 1));
    this.volume = clamped;
    if (this.masterGain) {
      this.masterGain.gain.value = clamped;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = this.volume;

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-10, ctx.currentTime);
        compressor.knee.setValueAtTime(12, ctx.currentTime);
        compressor.ratio.setValueAtTime(6, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.14, ctx.currentTime);

        master.connect(compressor);
        compressor.connect(ctx.destination);

        this.ctx = ctx;
        this.masterGain = master;
        this.outputNode = master;
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx && this.outputNode ? { ctx: this.ctx, out: this.outputNode } : null;
  }

  public playLift(piece: PieceSymbol): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const base = PIECE_BASE_FREQ[piece];

    switch (piece) {
      case 'p':
        this.playTone(ctx, out, now, 'triangle', base * 0.9, base * 1.45, 0.085, 0.30);
        this.playNoiseBurst(ctx, out, now, 0.04, 1900, 0.14);
        break;
      case 'n':
        this.playTone(ctx, out, now, 'triangle', 175, 290, 0.08, 0.34);
        this.playTone(ctx, out, now + 0.045, 'sine', 240, 390, 0.09, 0.24);
        break;
      case 'b':
        this.playTone(ctx, out, now, 'sine', base * 1.1, base * 1.65, 0.13, 0.30);
        this.playTone(ctx, out, now + 0.02, 'triangle', base * 1.5, base * 2.2, 0.10, 0.18);
        break;
      case 'r':
        this.playTone(ctx, out, now, 'sawtooth', 92, 148, 0.11, 0.28);
        this.playNoiseBurst(ctx, out, now, 0.09, 520, 0.22);
        break;
      case 'q':
        this.playTone(ctx, out, now, 'sine', 523.25, 659.25, 0.13, 0.26);
        this.playTone(ctx, out, now + 0.035, 'sine', 659.25, 987.77, 0.15, 0.24);
        break;
      case 'k':
        this.playTone(ctx, out, now, 'triangle', 146.83, 220, 0.14, 0.34);
        this.playTone(ctx, out, now + 0.025, 'sine', 293.66, 392, 0.14, 0.22);
        break;
    }
  }

  public playThemeSwitch(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    this.playTone(ctx, out, now, 'sine', 392, 523.25, 0.11, 0.26);
    this.playTone(ctx, out, now + 0.055, 'triangle', 587.33, 783.99, 0.16, 0.28);
    this.playTone(ctx, out, now + 0.11, 'sine', 1046.5, 1174.66, 0.20, 0.20);
  }

  public playUndo(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    this.playTone(ctx, out, now, 'triangle', 460, 310, 0.09, 0.30);
    this.playTone(ctx, out, now + 0.06, 'sine', 310, 200, 0.11, 0.28);
  }

  public playCaroPlace(mark: 'X' | 'O', isOpenFour = false): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (mark === 'X') {
      // Crisp carved-stone click with warm wood transient
      this.playTone(ctx, out, now, 'triangle', 520, 210, 0.075, 0.38);
      this.playNoiseBurst(ctx, out, now, 0.04, 1850, 0.26);
    } else {
      // Smooth jade/porcelain chime tap
      this.playTone(ctx, out, now, 'sine', 392, 260, 0.09, 0.36);
      this.playNoiseBurst(ctx, out, now, 0.035, 2400, 0.20);
    }

    if (isOpenFour) {
      // Dramatic rising warning interval when forming open-4 threat
      this.playTone(ctx, out, now + 0.06, 'triangle', 659.25, 880, 0.12, 0.28);
      this.playTone(ctx, out, now + 0.14, 'sine', 880, 1174.66, 0.18, 0.26);
    }
  }

  public playCaroWin(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.playLightningStrike('heavy');
    this.playTone(ctx, out, now + 0.04, 'triangle', 261.63, 261.63, 0.42, 0.30);
    this.playTone(ctx, out, now + 0.12, 'triangle', 329.63, 329.63, 0.46, 0.32);
    this.playTone(ctx, out, now + 0.20, 'triangle', 392.0, 392.0, 0.50, 0.34);
    this.playTone(ctx, out, now + 0.28, 'sine', 523.25, 523.25, 0.72, 0.42);
  }

  public playLightningStrike(intensity: 'light' | 'medium' | 'heavy'): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const gainScale = intensity === 'heavy' ? 1 : intensity === 'medium' ? 0.85 : 0.68;

    // 1. High-voltage electric crack
    this.playNoiseBurst(ctx, out, now, 0.09, 3200, 0.36 * gainScale);
    this.playTone(ctx, out, now, 'sawtooth', 1650, 220, 0.11, 0.28 * gainScale);

    // 2. Main thunder clap + deep rolling rumble
    this.playNoiseBurst(ctx, out, now + 0.055, intensity === 'heavy' ? 0.42 : 0.28, 180, 0.56 * gainScale);
    this.playTone(ctx, out, now + 0.06, 'sine', 96, 34, intensity === 'heavy' ? 0.46 : 0.32, 0.60 * gainScale);
  }

  public playMove(move: MoveRecord): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    if (move.isCapture) {
      this.playCaptureSignature(ctx, out, now, move.piece);
      const boltIntensity =
        move.isCheckmate || move.piece === 'q' || move.piece === 'k'
          ? 'heavy'
          : move.piece === 'p'
            ? 'light'
            : 'medium';
      this.playLightningStrike(boltIntensity);
    } else {
      this.playMoveSignature(ctx, out, now, move.piece);
      if (move.isCheckmate) {
        this.playLightningStrike('heavy');
      }
    }

    if (move.isEnPassant) {
      this.playNoiseBurst(ctx, out, now + 0.03, 0.11, 2800, 0.32);
      this.playTone(ctx, out, now + 0.04, 'sawtooth', 760, 240, 0.12, 0.24);
    }

    if (move.isCastling) {
      // Double royal wood/stone slam for King + Rook swap
      this.playTone(ctx, out, now + 0.12, 'triangle', 165, 82, 0.15, 0.42);
      this.playNoiseBurst(ctx, out, now + 0.12, 0.08, 700, 0.30);
      this.playTone(ctx, out, now + 0.18, 'sine', 330, 440, 0.18, 0.24);
    }

    if (move.isPromotion) {
      // Bright 4-note brass/fanfare arpeggio
      this.playTone(ctx, out, now + 0.04, 'triangle', 523.25, 523.25, 0.18, 0.34);
      this.playTone(ctx, out, now + 0.12, 'triangle', 659.25, 659.25, 0.18, 0.34);
      this.playTone(ctx, out, now + 0.20, 'triangle', 783.99, 783.99, 0.18, 0.36);
      this.playTone(ctx, out, now + 0.28, 'sine', 1046.5, 1174.66, 0.36, 0.40);
    }

    if (move.isCheckmate) {
      // Dramatic 5-note victory chord + timpani strike
      this.playTone(ctx, out, now + 0.02, 'sine', 110, 52, 0.42, 0.62);
      this.playNoiseBurst(ctx, out, now + 0.02, 0.20, 420, 0.38);
      this.playTone(ctx, out, now + 0.10, 'sawtooth', 261.63, 261.63, 0.45, 0.22);
      this.playTone(ctx, out, now + 0.18, 'triangle', 329.63, 329.63, 0.48, 0.28);
      this.playTone(ctx, out, now + 0.26, 'triangle', 392.0, 392.0, 0.52, 0.30);
      this.playTone(ctx, out, now + 0.34, 'sine', 523.25, 523.25, 0.72, 0.38);
    } else if (move.isCheck) {
      // Crisp double alert bell
      this.playTone(ctx, out, now + 0.05, 'square', 740, 555, 0.13, 0.26);
      this.playTone(ctx, out, now + 0.16, 'square', 988, 740, 0.19, 0.30);
      this.playTone(ctx, out, now + 0.16, 'sine', 1480, 1175, 0.19, 0.18);
    }
  }

  private playMoveSignature(
    ctx: AudioContext,
    out: AudioNode,
    now: number,
    piece: PieceSymbol
  ): void {
    switch (piece) {
      case 'p':
        // Crisp wooden tap
        this.playTone(ctx, out, now, 'triangle', 340, 155, 0.09, 0.40);
        this.playNoiseBurst(ctx, out, now, 0.045, 1300, 0.24);
        break;
      case 'n':
        // Distinct 3-beat horse gallop + landing thud
        this.playTone(ctx, out, now, 'triangle', 260, 165, 0.06, 0.34);
        this.playTone(ctx, out, now + 0.065, 'triangle', 300, 180, 0.06, 0.36);
        this.playTone(ctx, out, now + 0.13, 'sine', 170, 80, 0.12, 0.48);
        this.playNoiseBurst(ctx, out, now + 0.13, 0.06, 820, 0.26);
        break;
      case 'b':
        // Shimmering crystal slide chime
        this.playTone(ctx, out, now, 'sine', 520, 740, 0.12, 0.30);
        this.playTone(ctx, out, now + 0.03, 'triangle', 780, 1040, 0.14, 0.22);
        this.playNoiseBurst(ctx, out, now, 0.06, 3000, 0.12);
        break;
      case 'r':
        // Heavy stone fortress rumble
        this.playTone(ctx, out, now, 'sawtooth', 120, 62, 0.17, 0.32);
        this.playTone(ctx, out, now, 'triangle', 180, 88, 0.16, 0.42);
        this.playNoiseBurst(ctx, out, now, 0.13, 460, 0.32);
        break;
      case 'q':
        // Radiant royal chord glide
        this.playTone(ctx, out, now, 'sine', 440, 659.25, 0.18, 0.30);
        this.playTone(ctx, out, now + 0.03, 'triangle', 554.37, 880, 0.18, 0.28);
        this.playTone(ctx, out, now + 0.06, 'sine', 659.25, 1174.66, 0.18, 0.22);
        break;
      case 'k':
        // Deep bronze sovereign step
        this.playTone(ctx, out, now, 'triangle', 196, 110, 0.18, 0.44);
        this.playTone(ctx, out, now + 0.02, 'sine', 293.66, 196, 0.22, 0.28);
        this.playNoiseBurst(ctx, out, now, 0.055, 680, 0.22);
        break;
    }
  }

  private playCaptureSignature(
    ctx: AudioContext,
    out: AudioNode,
    now: number,
    piece: PieceSymbol
  ): void {
    switch (piece) {
      case 'p':
        // Sharp blade slash
        this.playNoiseBurst(ctx, out, now, 0.11, 2600, 0.42);
        this.playTone(ctx, out, now, 'sawtooth', 920, 220, 0.13, 0.34);
        this.playTone(ctx, out, now + 0.02, 'triangle', 260, 95, 0.14, 0.42);
        break;
      case 'n':
        // Meteor stomp with heavy sub-bass
        this.playTone(ctx, out, now, 'sine', 165, 42, 0.28, 0.65);
        this.playTone(ctx, out, now + 0.02, 'sawtooth', 260, 72, 0.18, 0.34);
        this.playNoiseBurst(ctx, out, now, 0.16, 620, 0.48);
        break;
      case 'b':
        // Prism beam + crystal shatter
        this.playTone(ctx, out, now, 'sawtooth', 1200, 380, 0.16, 0.28);
        this.playTone(ctx, out, now + 0.03, 'sine', 1680, 980, 0.18, 0.26);
        this.playTone(ctx, out, now + 0.07, 'triangle', 2200, 1400, 0.14, 0.22);
        this.playNoiseBurst(ctx, out, now + 0.02, 0.14, 3400, 0.34);
        break;
      case 'r':
        // Battering ram fortress impact
        this.playTone(ctx, out, now, 'sawtooth', 140, 38, 0.26, 0.56);
        this.playTone(ctx, out, now + 0.015, 'square', 220, 58, 0.18, 0.36);
        this.playNoiseBurst(ctx, out, now, 0.22, 420, 0.56);
        break;
      case 'q':
        // Sovereign nova multi-layer burst
        this.playTone(ctx, out, now, 'sine', 180, 46, 0.30, 0.62);
        this.playTone(ctx, out, now + 0.02, 'sawtooth', 523.25, 196, 0.22, 0.30);
        this.playTone(ctx, out, now + 0.04, 'triangle', 783.99, 1046.5, 0.26, 0.30);
        this.playTone(ctx, out, now + 0.08, 'sine', 1174.66, 1567.98, 0.26, 0.22);
        this.playNoiseBurst(ctx, out, now, 0.18, 1600, 0.44);
        break;
      case 'k':
        // Thunderous judgment gong
        this.playTone(ctx, out, now, 'sine', 146.83, 48, 0.36, 0.64);
        this.playTone(ctx, out, now + 0.01, 'triangle', 220, 130.81, 0.32, 0.40);
        this.playTone(ctx, out, now + 0.05, 'sawtooth', 440, 196, 0.24, 0.26);
        this.playNoiseBurst(ctx, out, now, 0.20, 900, 0.42);
        break;
    }
  }

  private playTone(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainPeak: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(36, endFreq), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playNoiseBurst(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    duration: number,
    centerFreq: number,
    gainPeak: number
  ): void {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    source.start(startTime);
    source.stop(startTime + duration + 0.02);
  }
}
