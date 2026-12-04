/**
 * Build a flyable @aircraft/physics AircraftSpec from a derived registry entry.
 * This makes all ~123 aircraft actually flyable in the 6-DOF engine, not just
 * visually present.
 */

import type { AircraftSpec } from '@aircraft/physics';
import { KNOTS_TO_MS } from '@aircraft/physics';
import type { DerivedAircraft } from '@aircraft/registry';
import type { Propulsion } from '@aircraft/registry';

export function specFor(d: DerivedAircraft): AircraftSpec {
  const p = d.physics;
  const r = d.record;
  const mass = p.massKg;
  const wingArea = Math.max(4, p.wingAreaM2);
  const span = Math.max(4, r.specs.wingSpanM ?? Math.sqrt(wingArea * 7));

  // Propulsion type mapping.
  let thrustType: AircraftSpec['thrustType'] = 'jet';
  if (p.thrustN === 0 || r.propulsion === ('unpowered' as Propulsion)) thrustType = 'prop';
  else if (/piston|radial|inline|prop/.test(r.propulsion) || r.year < 1940) thrustType = 'prop';
  else if (/rotor|electric|tilt/.test(r.propulsion)) thrustType = 'rotor';
  else if (/rocket/.test(r.propulsion)) thrustType = 'rocket';
  else thrustType = 'jet';

  const clMax = Math.max(0.8, p.clMax);
  const stallMs = Math.max(12, p.stallKt * KNOTS_TO_MS);
  const cruiseMs = Math.max(stallMs + 5, p.cruiseKt * KNOTS_TO_MS);
  const vneMs = Math.max(cruiseMs + 10, p.neverExceedKt * KNOTS_TO_MS);

  return {
    id: r.id,
    name: r.name,
    category: r.category === 'rotorcraft' || r.category === 'powered-lift' ? 'helicopter' : 'fixed-wing',
    author: r.maker,
    description: r.blurb,

    mass,
    inertia: {
      xx: mass * span * span * 0.08,
      yy: mass * (r.specs.lengthM ?? span) * (r.specs.lengthM ?? span) * 0.1,
      zz: mass * span * span * 0.12,
      xz: 0,
    },
    cgOffset: { x: 0, y: 0, z: 0 },

    wingArea,
    wingSpan: span,
    meanChord: wingArea / span,

    clSlope: 5.5,
    clMax,
    alphaStall: (15 * Math.PI) / 180,
    cd0: Math.max(0.012, p.cd0),
    kInduced: 1 / (Math.PI * span * span / wingArea * 0.8), // 1/(π·e·AR)
    dragAreaGear: 0.3,
    dragAreaFlaps: 0.5,
    dragAreaSpeedBrake: 0,

    maxThrust: p.thrustN,
    thrustType,

    elevatorEffectiveness: 6 + 4 / (1 + mass / 10000),
    aileronEffectiveness: 7 + 3 / (1 + mass / 10000),
    rudderEffectiveness: 3 + 2 / (1 + mass / 10000),

    pitchDamping: 1.6,
    rollDamping: 2.0,
    yawDamping: 0.8,
    dihedralStability: 1.2,
    weathervaneStability: 1.8,

    stallSpeedClean: p.stallKt,
    cruiseSpeed: p.cruiseKt,
    neverExceedSpeed: p.neverExceedKt,
    maxGLoad: r.mission.includes('fighter') || r.mission.includes('interceptor') ? 9 : 3,
    minGLoad: -1.5,
  };
}
