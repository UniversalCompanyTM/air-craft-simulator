import { describe, it, expect } from 'vitest';
import {
  Copilot,
  assessStress,
  getEmergencyCall,
  urpSequence,
  type CopilotTelemetry,
} from '../src/index';

const calm: CopilotTelemetry = {
  tas: 30,
  aoa: 0.1,
  vSpeed: 0,
  gLoad: 1,
  altitude: 500,
  controlJitter: 0.05,
  inputIdleMs: 100,
  stallWarning: false,
};

const panicked: CopilotTelemetry = {
  ...calm,
  controlJitter: 0.9,
  inputIdleMs: 0,
};

const frozen: CopilotTelemetry = {
  ...calm,
  inputIdleMs: 6000,
  stallWarning: true,
};

describe('assessStress', () => {
  it('is calm for smooth inputs', () => {
    expect(assessStress(calm).level).toBe('calm');
  });

  it('detects high control jitter as stressed', () => {
    const a = assessStress(panicked);
    expect(a.level === 'startled' || a.level === 'tunneled').toBe(true);
    expect(a.signals).toContain('high control jitter');
  });

  it('detects freezing (idle) as stressed', () => {
    const a = assessStress(frozen);
    expect(a.level === 'startled' || a.level === 'tunneled').toBe(true);
    expect(a.signals.some((s) => s.includes('inactivity'))).toBe(true);
  });
});

describe('Copilot.update', () => {
  it('announces the dual-engine-failure procedure when active', () => {
    const c = new Copilot();
    const out = c.update(calm, 'dual-engine-failure');
    expect(out.emergency?.kind).toBe('dual-engine-failure');
    expect(out.say).toContain('glide');
    expect(out.focusInstruments).toContain('airspeed');
  });

  it('issues URP reset steps when the pilot is panicked (no emergency)', () => {
    const c = new Copilot();
    c.resetUrp();
    const out = c.update(panicked, 'none');
    expect(out.reset).not.toBeNull();
    expect(out.reset!.step).toBe('U');
    const out2 = c.update(panicked, 'none');
    expect(out2.reset!.step).toBe('R');
  });

  it('URP sequence has three steps', () => {
    expect(urpSequence().length).toBe(3);
  });
});

describe('Emergency library', () => {
  it('returns null for "none"', () => {
    expect(getEmergencyCall('none')).toBeNull();
  });

  it('includes wind shear and hydraulic loss procedures', () => {
    expect(getEmergencyCall('wind-shear')?.kind).toBe('wind-shear');
    expect(getEmergencyCall('hydraulic-loss')?.kind).toBe('hydraulic-loss');
  });
});
