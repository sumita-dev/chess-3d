import { describe, expect, it } from 'vitest';
import {
  CLOCK_PRESETS,
  createClockState,
  formatClockMs,
  switchClockTurn,
  tickClock,
} from '../../src/engine/chessClock';

describe('chessClock', () => {
  it('defines all 4 required presets', () => {
    expect(CLOCK_PRESETS.map((p) => p.id)).toEqual([
      'unlimited',
      'blitz-5',
      'rapid-10',
      'rapid-15-10',
    ]);
  });

  it('does not decrement in unlimited mode', () => {
    const state = createClockState('unlimited');
    const next = tickClock(state, 5000);
    expect(next.wMs).toBeNull();
    expect(next.bMs).toBeNull();
    expect(next.timedOutColor).toBeNull();
  });

  it('decrements active color and detects timeout at zero', () => {
    const state = createClockState('blitz-5');
    const started = { ...state, running: true, activeColor: 'w' as const };
    const after10s = tickClock(started, 10_000);
    expect(after10s.wMs).toBe(290_000);
    expect(after10s.bMs).toBe(300_000);
    expect(after10s.timedOutColor).toBeNull();

    const expired = tickClock(after10s, 350_000);
    expect(expired.wMs).toBe(0);
    expect(expired.running).toBe(false);
    expect(expired.timedOutColor).toBe('w');
  });

  it('adds increment when switching turn', () => {
    const state = createClockState('rapid-15-10');
    const running = { ...state, wMs: 120_000, running: true, activeColor: 'w' as const };
    const switched = switchClockTurn(running, 'w');
    expect(switched.wMs).toBe(130_000);
    expect(switched.activeColor).toBe('b');
    expect(switched.running).toBe(true);
  });

  it('formats clock durations clearly', () => {
    expect(formatClockMs(null)).toBe('∞');
    expect(formatClockMs(300_000)).toBe('05:00');
    expect(formatClockMs(65_000)).toBe('01:05');
    expect(formatClockMs(0)).toBe('00:00');
  });
});
