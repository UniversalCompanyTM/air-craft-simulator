import { describe, it, expect } from 'vitest';
import { Aircraft, CESSNA_172_SKYHAWK, BELL_206_JETRANGER, atmosphere, defaultFlightControls } from '../src/index';

describe('Atmosphere (ISA)', () => {
  it('matches sea-level standard values', () => {
    const a = atmosphere(0);
    expect(a.temperature).toBeCloseTo(288.15, 0);
    expect(a.pressure).toBeCloseTo(101325, 0);
    expect(a.density).toBeCloseTo(1.225, 2);
    expect(a.speedOfSound).toBeCloseTo(340.3, 0);
  });

  it('density decreases with altitude', () => {
    const low = atmosphere(0);
    const high = atmosphere(10000);
    expect(high.density).toBeLessThan(low.density);
  });

  it('is colder at cruise altitude', () => {
    const a = atmosphere(11000);
    expect(a.temperature).toBeLessThan(250);
  });
});

describe('Flight model', () => {
  it('accelerates on the takeoff roll and reaches rotation speed', () => {
    const ctrl = defaultFlightControls();
    ctrl.throttle = 1;
    const ac = new Aircraft(CESSNA_172_SKYHAWK, ctrl, { dt: 1 / 120, groundElevation: 0 });
    // Takeoff roll: nose down a touch (negative elevator) to keep speed building
    // on the runway before rotating.
    ctrl.elevator = -0.03;

    // Build speed for ~5s, then lift off.
    for (let i = 0; i < 120 * 5; i++) ac.step();
    const rotationSpeed = ac.state.trueAirspeed;

    // After a full-throttle run the Cessna should be well past its 48 kt
    // (≈24.7 m/s) stall speed by the time we'd rotate.
    expect(rotationSpeed).toBeGreaterThan(26);
    expect(Number.isFinite(ac.state.position.x)).toBe(true);
    expect(Number.isFinite(ac.state.attitude.w)).toBe(true);
  });

  it('pitches nose-up (positive AoA) when the elevator is held positive', () => {
    const ctrl = defaultFlightControls();
    ctrl.throttle = 0.8;
    const ac = new Aircraft(CESSNA_172_SKYHAWK, ctrl, { dt: 1 / 120 });
    // Give it some forward speed first, then pull back (positive elevator = climb).
    for (let i = 0; i < 120 * 2; i++) ac.step();
    for (let i = 0; i < 120 * 2; i++) {
      ctrl.elevator = 0.6;
      ac.step();
    }
    expect(Number.isFinite(ac.state.angleOfAttack)).toBe(true);
    expect(ac.state.angleOfAttack).toBeGreaterThan(0);
  });

  it('instantiates a helicopter from the catalog', () => {
    const ctrl = defaultFlightControls();
    const ac = new Aircraft(BELL_206_JETRANGER, ctrl);
    expect(ac.spec.category).toBe('helicopter');
  });
});
