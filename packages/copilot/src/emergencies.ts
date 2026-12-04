/**
 * Emergency callout scripts — the "both pilots are down" scenario library.
 *
 * Each callout is a prioritized, read-aloud procedure a non-pilot can follow.
 * They are intentionally short and action-first, matching real emergency
 * memory items (runway-aware, weight-aware, terrain-aware).
 */

import type { EmergencyCallout, EmergencyKind } from './types';

export type { EmergencyCallout } from './types';

export const EMERGENCY_CALLS: Record<Exclude<EmergencyKind, 'none'>, EmergencyCallout> = {
  'dual-engine-failure': {
    kind: 'dual-engine-failure',
    priority: 4,
    say: 'Engines out — you will glide to a field. No panic: a clean airplane flies further than a slow, heavy one.',
    actions: [
      'Set flaps to best-glide (usually 10°) and hold Vg — best glide speed.',
      'Pick your landing field NOW and turn to it, staying above the ridge line.',
      'Runway check: can your weight land here? If overweight, you must divert.',
      'Gear down, full flaps for the final, slow to approach speed.',
    ],
  },
  'hydraulic-loss': {
    kind: 'hydraulic-loss',
    priority: 3,
    say: 'Hydraulics are degraded — controls are slow and heavy. Use small, steady inputs and expect drift.',
    actions: [
      'Expect sluggish aileron/elevator; counter-trim to hold wings level.',
      'Avoid big control moves — the actuators will lag.',
      'Plan an early, heavy landing at a long, clear runway.',
    ],
  },
  'pitot-icing': {
    kind: 'pitot-icing',
    priority: 3,
    say: 'Pitot-static is iced — your airspeed and altitude readouts may be wrong. Trust the air data you still have.',
    actions: [
      'Compare the two airspeed tapes; if one is frozen, use the live one.',
      'If both are suspect, hold a known-good speed and reference the ILS/glideslope.',
      'Turn on pitot heat and monitor for recovery.',
    ],
  },
  'wind-shear': {
    kind: 'wind-shear',
    priority: 4,
    say: 'Wind shear — expect a sudden speed loss or gain. Fight the instinct to pull up hard.',
    actions: [
      'Max thrust (or max collective).',
      'Fly the indicated airspeed — do NOT pitch up to avoid the speed loss.',
      'Keep wings level; go around if on final and you cannot stop the descent.',
    ],
  },
  'geofence': {
    kind: 'geofence',
    priority: 2,
    say: 'You are leaving the safe zone. Re-acquire the glide path and stay inside the protected corridor.',
    actions: [
      'Center the localizer and glideslope needles.',
      'Reduce turn rate; you are drifting off the approach centerline.',
    ],
  },
  'uncommanded-rollover': {
    kind: 'uncommanded-rollover',
    priority: 3,
    say: 'The aircraft is rolling on its own — level the wings before anything else.',
    actions: [
      'Aileron and rudder opposite the roll to bring it wings-level.',
      'Do not chase the heading until the roll stops.',
    ],
  },
};

/** Get a callout by kind, or null for 'none'. */
export function getEmergencyCall(kind: EmergencyKind): EmergencyCallout | null {
  if (kind === 'none') return null;
  return EMERGENCY_CALLS[kind] ?? null;
}
