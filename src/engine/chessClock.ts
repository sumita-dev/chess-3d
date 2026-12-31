import type { Color } from './chessGame';

export type ClockPresetId = 'unlimited' | 'blitz-5' | 'rapid-10' | 'rapid-15-10';

export interface ClockPreset {
  id: ClockPresetId;
  label: string;
  initialMs: number | null;
  incrementMs: number;
}

export const CLOCK_PRESETS: readonly ClockPreset[] = [
  { id: 'unlimited', label: 'Không giới hạn', initialMs: null, incrementMs: 0 },
  { id: 'blitz-5', label: '5+0', initialMs: 5 * 60 * 1000, incrementMs: 0 },
  { id: 'rapid-10', label: '10+0', initialMs: 10 * 60 * 1000, incrementMs: 0 },
  { id: 'rapid-15-10', label: '15+10', initialMs: 15 * 60 * 1000, incrementMs: 10 * 1000 },
] as const;

export interface ClockState {
  presetId: ClockPresetId;
  wMs: number | null;
  bMs: number | null;
  incrementMs: number;
  activeColor: Color | null;
  running: boolean;
  timedOutColor: Color | null;
}

export function getClockPreset(presetId: ClockPresetId): ClockPreset {
  return CLOCK_PRESETS.find((p) => p.id === presetId) ?? CLOCK_PRESETS[0];
}

export function createClockState(presetId: ClockPresetId): ClockState {
  const preset = getClockPreset(presetId);
  return {
    presetId: preset.id,
    wMs: preset.initialMs,
    bMs: preset.initialMs,
    incrementMs: preset.incrementMs,
    activeColor: 'w',
    running: false,
    timedOutColor: null,
  };
}

export function tickClock(state: ClockState, elapsedMs: number): ClockState {
  if (!state.running || !state.activeColor || state.timedOutColor) {
    return state;
  }
  if (state.wMs === null || state.bMs === null) {
    return state;
  }
  const delta = Math.max(0, elapsedMs);
  if (delta === 0) return state;

  if (state.activeColor === 'w') {
    const nextW = Math.max(0, state.wMs - delta);
    if (nextW === 0) {
      return {
        ...state,
        wMs: 0,
        running: false,
        timedOutColor: 'w',
      };
    }
    return { ...state, wMs: nextW };
  }

  const nextB = Math.max(0, state.bMs - delta);
  if (nextB === 0) {
    return {
      ...state,
      bMs: 0,
      running: false,
      timedOutColor: 'b',
    };
  }
  return { ...state, bMs: nextB };
}

export function switchClockTurn(state: ClockState, justMovedColor: Color): ClockState {
  if (state.presetId === 'unlimited' || state.wMs === null || state.bMs === null) {
    return {
      ...state,
      activeColor: justMovedColor === 'w' ? 'b' : 'w',
    };
  }
  if (state.timedOutColor) return state;

  const wMs = justMovedColor === 'w' && state.running ? state.wMs + state.incrementMs : state.wMs;
  const bMs = justMovedColor === 'b' && state.running ? state.bMs + state.incrementMs : state.bMs;

  return {
    ...state,
    wMs,
    bMs,
    activeColor: justMovedColor === 'w' ? 'b' : 'w',
    running: true,
  };
}

export function formatClockMs(ms: number | null): string {
  if (ms === null) return '∞';
  const totalSeconds = Math.ceil(ms / 1000);
  const clamped = Math.max(0, totalSeconds);
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
