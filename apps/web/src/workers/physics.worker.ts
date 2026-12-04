/**
 * Physics Web Worker — runs the flight model off the main thread so the
 * render loop stays smooth on mobile devices.
 *
 * Protocol (postMessage):
 *   in:  { type: 'init', specId: string }
 *   in:  { type: 'controls', controls: FlightControlInputs }
 *   in:  { type: 'step', dt: number }   (advance the model)
 *   in:  { type: 'reset' }
 *   out: { type: 'telemetry', ... }      (after each step)
 */

import { Aircraft, CATALOG, defaultFlightControls, type AircraftSpec, type FlightControlInputs } from '@aircraft/physics';

let aircraft: Aircraft | null = null;

self.onmessage = (event: MessageEvent) => {
  const msg = event.data;

  switch (msg.type) {
    case 'init': {
      // Accept either a catalog id OR a full spec (for registry aircraft).
      let spec: AircraftSpec | undefined = msg.spec as AircraftSpec | undefined;
      if (!spec && msg.specId) spec = CATALOG[msg.specId as string];
      if (!spec) {
        self.postMessage({ type: 'error', message: `Unknown aircraft spec: ${msg.specId}` });
        return;
      }
      aircraft = new Aircraft(spec, defaultFlightControls(), {
        dt: 1 / 120,
        groundElevation: msg.groundElevation ?? 0,
      });
      self.postMessage({ type: 'ready', specId: spec.id, name: spec.name });
      break;
    }

    case 'controls': {
      if (!aircraft) return;
      aircraft.controls = { ...aircraft.controls, ...(msg.controls as Partial<FlightControlInputs>) };
      break;
    }

    case 'step': {
      if (!aircraft) return;
      const iterations = Math.max(1, Math.round((msg.dt ?? 1 / 60) / (1 / 120)));
      for (let i = 0; i < iterations; i++) aircraft.step();
      const s = aircraft.state;
      self.postMessage({
        type: 'telemetry',
        position: { ...s.position },
        velocityBody: { ...s.velocityBody },
        angularRatesBody: { ...s.angularRatesBody },
        attitude: { ...s.attitude },
        angleOfAttack: s.angleOfAttack,
        sideslipBeta: s.sideslipBeta,
        trueAirspeed: s.trueAirspeed,
        altitudeMSL: s.altitudeMSL,
        groundContact: aircraft.groundContact,
        atmosphere: { ...aircraft.atmosphere },
      });
      break;
    }

    case 'reset': {
      if (aircraft) {
        const spec = aircraft.spec;
        aircraft = new Aircraft(spec, defaultFlightControls(), {
          dt: 1 / 120,
          groundElevation: msg.groundElevation ?? 0,
        });
      }
      break;
    }
  }
};

export {};
