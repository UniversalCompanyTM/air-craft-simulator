import { create } from 'zustand';
import type { AircraftSpec } from '@aircraft/physics';

export interface Telemetry {
  position: { x: number; y: number; z: number };
  velocityBody: { x: number; y: number; z: number };
  angularRatesBody: { x: number; y: number; z: number };
  attitude: { x: number; y: number; z: number; w: number };
  angleOfAttack: number;
  sideslipBeta: number;
  trueAirspeed: number;
  altitudeMSL: number;
  groundContact: boolean;
  atmosphere: {
    density: number;
    pressure: number;
    temperature: number;
    speedOfSound: number;
  };
}

export interface SimulationState {
  worker: Worker | null;
  ready: boolean;
  activeSpecId: string;
  telemetry: Telemetry | null;
  paused: boolean;
  init: (specId: string, spec?: AircraftSpec) => void;
  setControls: (controls: Record<string, number>) => void;
  reset: () => void;
  togglePause: () => void;
}

function makeWorker(): Worker {
  return new Worker(new URL('../workers/physics.worker.ts', import.meta.url), { type: 'module' });
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  worker: null,
  ready: false,
  activeSpecId: '',
  telemetry: null,
  paused: false,

  init: (specId: string, spec?: AircraftSpec) => {
    const existing = get().worker;
    if (existing) existing.terminate();

    const worker = makeWorker();
    worker.onmessage = (ev: MessageEvent) => {
      const msg = ev.data;
      if (msg.type === 'ready') {
        set({ ready: true, activeSpecId: msg.specId });
      } else if (msg.type === 'telemetry') {
        set({ telemetry: msg as Telemetry });
      } else if (msg.type === 'error') {
        console.error('[physics]', msg.message);
      }
    };
    worker.postMessage({ type: 'init', specId, spec });

    // Kick off the fixed-timestep loop driven from the main thread's rAF.
    const loop = () => {
      const { paused, worker: w } = get();
      if (!paused && w) {
        w.postMessage({ type: 'step', dt: 1 / 60 });
      }
      requestAnimationFrame(loop);
    };
    loop();

    set({ worker, ready: false, telemetry: null, paused: false });
  },

  setControls: (controls) => {
    const w = get().worker;
    if (w) w.postMessage({ type: 'controls', controls });
  },

  reset: () => {
    const w = get().worker;
    if (w) w.postMessage({ type: 'reset' });
  },

  togglePause: () => set((s) => ({ paused: !s.paused })),
}));
