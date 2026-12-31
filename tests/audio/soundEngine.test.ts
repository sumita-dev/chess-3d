import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ChessSoundEngine } from '../../src/audio/soundEngine';
import type { MoveRecord, PieceSymbol } from '../../src/engine/chessGame';

interface RecordedGain {
  peak: number;
}

class FakeAudioContext {
  public currentTime = 0;
  public state: AudioContextState = 'running';
  public sampleRate = 44100;
  public destination = {};
  public oscillatorsCreated = 0;
  public buffersCreated = 0;
  public compressorsCreated = 0;
  public gains: RecordedGain[] = [];
  public masterGainValues: number[] = [];

  public resume() {
    this.state = 'running';
    return Promise.resolve();
  }

  public createCompressor() {
    this.compressorsCreated++;
    return {
      threshold: { setValueAtTime: () => {}, value: 0 },
      knee: { setValueAtTime: () => {}, value: 0 },
      ratio: { setValueAtTime: () => {}, value: 0 },
      attack: { setValueAtTime: () => {}, value: 0 },
      release: { setValueAtTime: () => {}, value: 0 },
      connect: () => {},
    };
  }

  public createDynamicsCompressor() {
    return this.createCompressor();
  }

  public createGain() {
    const rec: RecordedGain = { peak: 0 };
    this.gains.push(rec);
    const ctx = this;
    const node = {
      gain: {
        _val: 1,
        get value() {
          return this._val;
        },
        set value(v: number) {
          this._val = v;
          ctx.masterGainValues.push(v);
        },
        setValueAtTime: (v: number) => {
          rec.peak = Math.max(rec.peak, v);
        },
        linearRampToValueAtTime: (v: number) => {
          rec.peak = Math.max(rec.peak, v);
        },
        exponentialRampToValueAtTime: (v: number) => {
          rec.peak = Math.max(rec.peak, v);
        },
      },
      connect: () => {},
    };
    return node;
  }

  public createOscillator() {
    this.oscillatorsCreated++;
    return {
      type: 'sine',
      frequency: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
      },
      connect: () => {},
      start: () => {},
      stop: () => {},
    };
  }

  public createBuffer(_ch: number, len: number, _rate: number) {
    return {
      getChannelData: () => new Float32Array(len),
    };
  }

  public createBufferSource() {
    this.buffersCreated++;
    return {
      buffer: null,
      connect: () => {},
      start: () => {},
      stop: () => {},
    };
  }

  public createBiquadFilter() {
    return {
      type: 'bandpass',
      frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
      Q: { value: 1 },
      connect: () => {},
    };
  }
}

function makeMove(piece: PieceSymbol, isCapture: boolean, extra?: Partial<MoveRecord>): MoveRecord {
  return {
    from: 'd2',
    to: 'd5',
    piece,
    color: 'w',
    san: piece.toUpperCase(),
    isCapture,
    captured: isCapture ? 'p' : null,
    capturedSquare: isCapture ? 'd5' : null,
    isEnPassant: false,
    isCastling: null,
    castlingRookMove: null,
    isPromotion: false,
    promotedTo: null,
    isCheck: false,
    isCheckmate: false,
    isDraw: false,
    checkSquare: null,
    ...extra,
  };
}

describe('ChessSoundEngine', () => {
  let fakeCtx: FakeAudioContext;
  const origAudioContext = (window as unknown as { AudioContext?: unknown }).AudioContext;

  beforeEach(() => {
    fakeCtx = new FakeAudioContext();
    (window as unknown as { AudioContext: unknown }).AudioContext = function () {
      return fakeCtx;
    };
  });

  afterEach(() => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = origAudioContext;
  });

  it('initializes compressor + masterGain and supports volume control', () => {
    const engine = new ChessSoundEngine();
    expect(engine.getVolume()).toBe(1);
    engine.setVolume(0.5);
    expect(engine.getVolume()).toBe(0.5);
    engine.setVolume(2);
    expect(engine.getVolume()).toBe(1);

    engine.playLift('p');
    expect(fakeCtx.compressorsCreated).toBe(1);
    expect(fakeCtx.oscillatorsCreated).toBeGreaterThan(0);
  });

  it('plays loud, distinct audio layers for all 6 pieces on lift, move, and capture', () => {
    const engine = new ChessSoundEngine();
    const pieces: PieceSymbol[] = ['p', 'n', 'b', 'r', 'q', 'k'];

    for (const p of pieces) {
      fakeCtx.oscillatorsCreated = 0;
      fakeCtx.buffersCreated = 0;
      fakeCtx.gains = [];

      engine.playLift(p);
      engine.playMove(makeMove(p, false));
      engine.playMove(makeMove(p, true));

      const maxPeak = Math.max(...fakeCtx.gains.map((g) => g.peak));
      expect(maxPeak).toBeGreaterThanOrEqual(0.25);
      expect(fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated).toBeGreaterThanOrEqual(6);
    }

    // Knight move produces gallop rhythm (>= 3 tones/hits)
    fakeCtx.oscillatorsCreated = 0;
    fakeCtx.buffersCreated = 0;
    engine.playMove(makeMove('n', false));
    expect(fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated).toBeGreaterThanOrEqual(3);

    // Queen capture produces rich multi-layer burst
    fakeCtx.oscillatorsCreated = 0;
    fakeCtx.buffersCreated = 0;
    engine.playMove(makeMove('q', true));
    expect(fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated).toBeGreaterThanOrEqual(4);
  });

  it('supports playThemeSwitch, playUndo, special events, and mute silence', () => {
    const engine = new ChessSoundEngine();
    engine.playThemeSwitch();
    engine.playUndo();
    engine.playMove(
      makeMove('p', true, {
        isEnPassant: true,
        isPromotion: true,
        promotedTo: 'q',
        isCheck: true,
        isCheckmate: true,
      })
    );
    expect(fakeCtx.oscillatorsCreated).toBeGreaterThan(6);

    const beforeOsc = fakeCtx.oscillatorsCreated;
    const beforeBuf = fakeCtx.buffersCreated;
    engine.setMuted(true);
    engine.playLift('q');
    engine.playMove(makeMove('q', true));
    engine.playThemeSwitch();
    engine.playUndo();
    expect(fakeCtx.oscillatorsCreated).toBe(beforeOsc);
    expect(fakeCtx.buffersCreated).toBe(beforeBuf);
  });

  it('plays multi-layer thunder/lightning crackle with strong peak gain and respects mute', () => {
    const engine = new ChessSoundEngine();
    fakeCtx.oscillatorsCreated = 0;
    fakeCtx.buffersCreated = 0;
    fakeCtx.gains = [];

    engine.playLightningStrike('heavy');
    expect(fakeCtx.oscillatorsCreated).toBeGreaterThanOrEqual(2);
    expect(fakeCtx.buffersCreated).toBeGreaterThanOrEqual(2);
    expect(Math.max(...fakeCtx.gains.map((g) => g.peak))).toBeGreaterThanOrEqual(0.45);

    const oscBefore = fakeCtx.oscillatorsCreated;
    const bufBefore = fakeCtx.buffersCreated;
    engine.setMuted(true);
    engine.playLightningStrike('heavy');
    expect(fakeCtx.oscillatorsCreated).toBe(oscBefore);
    expect(fakeCtx.buffersCreated).toBe(bufBefore);
  });

  it('plays distinct Caro placement, open-four alert, and victory sounds and respects mute', () => {
    const engine = new ChessSoundEngine();
    fakeCtx.oscillatorsCreated = 0;
    fakeCtx.buffersCreated = 0;

    engine.playCaroPlace('X');
    expect(fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated).toBeGreaterThanOrEqual(2);

    const afterX = fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated;
    engine.playCaroPlace('O', true);
    expect(fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated).toBeGreaterThan(afterX + 1);

    const beforeWin = fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated;
    engine.playCaroWin();
    expect(fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated).toBeGreaterThan(beforeWin + 3);

    const beforeMuted = fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated;
    engine.setMuted(true);
    engine.playCaroPlace('X', true);
    engine.playCaroWin();
    expect(fakeCtx.oscillatorsCreated + fakeCtx.buffersCreated).toBe(beforeMuted);
  });
});
