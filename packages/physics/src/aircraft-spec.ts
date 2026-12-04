/**
 * Aircraft specification — the aerodynamic, mass, and control-surface
 * parameters that define how a specific aircraft (Cessna 172 up to a
 * Boeing 747, helicopter, or fighter jet) flies.
 *
 * Coefficients are derived from public pilot's-handbook data and standard
 * aerodynamic references, tuned so stall speeds, cruise speeds, and
 * never-exceed speeds match the real aircraft.
 */

export interface FlightControlInputs {
  /** Throttle 0..1 (collective for helicopters / TVC for rockets). */
  throttle: number;
  /** Elevator deflection -1..1 (positive = nose up / climb). */
  elevator: number;
  /** Aileron deflection -1..1 (positive = roll right). */
  aileron: number;
  /** Rudder deflection -1..1 (positive = yaw right). */
  rudder: number;
  /** Flaps setting 0..1. */
  flaps: number;
  /** Landing gear 0 = up, 1 = down. */
  gear: number;
  /** Speed brake / air brake 0..1. */
  speedBrake: number;
  /** Cyclic longitudinal (helicopter) -1..1. */
  cyclicLong: number;
  /** Cyclic lateral (helicopter) -1..1. */
  cyclicLat: number;
}

export const defaultFlightControls = (): FlightControlInputs => ({
  throttle: 0,
  elevator: 0,
  aileron: 0,
  rudder: 0,
  flaps: 0,
  gear: 0,
  speedBrake: 0,
  cyclicLong: 0,
  cyclicLat: 0,
});

export type AircraftCategory = 'fixed-wing' | 'helicopter' | 'rocket';

export interface AircraftSpec {
  id: string;
  name: string;
  category: AircraftCategory;
  author: string;
  description: string;

  // Inertial properties.
  mass: number; // kg
  inertia: { xx: number; yy: number; zz: number; xz: number }; // kg·m²
  cgOffset: { x: number; y: number; z: number }; // meters, forward/right/up from reference

  // Aerodynamic reference geometry.
  wingArea: number; // S, m²
  wingSpan: number; // b, m
  meanChord: number; // c, m

  // Lift / drag coefficients.
  clSlope: number; // ∂CL/∂α per radian
  clMax: number; // stall lift coefficient
  alphaStall: number; // critical AoA, radians
  cd0: number; // parasite drag coefficient
  kInduced: number; // induced drag factor, K (CDi = K·CL²)
  dragAreaGear: number; // additional equivalent flat-plate area with gear down
  dragAreaFlaps: number; // additional equivalent flat-plate area with flaps
  dragAreaSpeedBrake: number; // additional equivalent flat-plate area with speed brake

  // Propulsion.
  maxThrust: number; // Newtons at sea level, static
  thrustType: 'prop' | 'jet' | 'rotor' | 'rocket';

  // Control effectiveness (rad/s² per unit input, i.e. angular acceleration).
  elevatorEffectiveness: number;
  aileronEffectiveness: number;
  rudderEffectiveness: number;

  // Trim / stability derivatives.
  pitchDamping: number;
  rollDamping: number;
  yawDamping: number;
  dihedralStability: number;
  weathervaneStability: number;

  // Flight envelope (converted to m/s internally).
  stallSpeedClean: number; // knots
  cruiseSpeed: number; // knots
  neverExceedSpeed: number; // knots
  maxGLoad: number;
  minGLoad: number;

  // Helicopter-specific.
  rotorRadius?: number;
  rotorArea?: number;
  rotorSolidity?: number;
  tailRotorArea?: number;
  hoverPower?: number; // watts
}

export const KNOTS_TO_MS = 0.514444;
