/**
 * Aircraft state — the full six-degrees-of-freedom dynamic state of a craft.
 *
 * The integrator advances this structure in time. Velocities and attitude
 * are expressed in the ECEF-like local tangent (ENU) frame for position, and
 * body-frame angular rates (p, q, r) for rotation.
 */

import type { Quat } from './quaternion';
import { quat, quatIdentity } from './quaternion';
import type { Vec3 } from './vec3';
import { vec3 } from './vec3';

export interface AircraftState {
  /** Position relative to the surface origin (East, North, Up), meters. */
  position: Vec3;
  /** Body-frame velocity relative to the air mass (u,v,w) = (forward, right, down), m/s. */
  velocityBody: Vec3;
  /** Body-frame angular rates (p, q, r) = (roll, pitch, yaw rate), rad/s. */
  angularRatesBody: Vec3;
  /** Attitude quaternion (body → world). */
  attitude: Quat;
  /** Current airspeed-sensitive telemetry (computed each step). */
  angleOfAttack: number; // radians
  sideslipBeta: number; // radians
  trueAirspeed: number; // m/s
  altitudeMSL: number; // meters
}

export const createAircraftState = (): AircraftState => ({
  position: vec3(0, 0, 0),
  velocityBody: vec3(0, 0, 0),
  angularRatesBody: vec3(0, 0, 0),
  attitude: quatIdentity(),
  angleOfAttack: 0,
  sideslipBeta: 0,
  trueAirspeed: 0,
  altitudeMSL: 0,
});
