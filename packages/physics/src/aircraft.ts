/**
 * Six-degrees-of-freedom equations of motion and force model.
 *
 * Resolves aerodynamic (lift, drag), propulsion (thrust), and gravity forces
 * into body-frame force/moment totals, then integrates translational and
 * rotational accelerations using a 4th-order Runge-Kutta scheme for numerical
 * stability at low frame rates (important on mobile).
 *
 * The aerodynamic model follows the standard drag polar:
 *
 *   CL = CL_slope * α          (linear, clipped at CL_max for stall)
 *   CD = CD0 + K * CL²
 *   L  = ½ ρ v² S CL
 *   D  = ½ ρ v² S CD
 */

import { atmosphere, type Atmosphere } from './atmosphere';
import type { AircraftSpec, FlightControlInputs } from './aircraft-spec';
import { KNOTS_TO_MS } from './aircraft-spec';
import { quat, quatMultiply, quatNormalize, quatRotateVec, type Quat } from './quaternion';
import type { AircraftState } from './state';
import { createAircraftState } from './state';
import type { Vec3 } from './vec3';
import { add, cross, dot, length, scale, sub, vec3 } from './vec3';

const GRAVITY = 9.80665;

/** A small reuse-able scratch vector pool to avoid GC pressure per step. */
const scratch = {
  force: vec3(),
  moment: vec3(),
  accel: vec3(),
  angAccel: vec3(),
  worldVel: vec3(),
  lift: vec3(),
  drag: vec3(),
  thrust: vec3(),
  gravity: vec3(),
  tmp: vec3(),
  tmp2: vec3(),
  tmp3: vec3(),
};

export interface SimulationOptions {
  /** Integration time step, seconds. Use a fixed dt for determinism. */
  dt: number;
  /** Ambient wind vector in world frame (East, North, Up), m/s. */
  wind: Vec3;
  /** Turbulence intensity 0..1. */
  turbulence: number;
  /** Ground altitude (MSL) at origin, meters (for ground effect / collision). */
  groundElevation: number;
}

export const defaultOptions = (): SimulationOptions => ({
  dt: 1 / 120,
  wind: vec3(0, 0, 0),
  turbulence: 0,
  groundElevation: 0,
});

/**
 * Aircraft — an instantiated, stateful flight model for one craft.
 */
export class Aircraft {
  spec: AircraftSpec;
  controls: FlightControlInputs;
  state: AircraftState;
  options: SimulationOptions;

  // Derived, cached per step.
  atmosphere: Atmosphere;
  groundContact: boolean = false;

  constructor(spec: AircraftSpec, controls: FlightControlInputs, options?: Partial<SimulationOptions>) {
    this.spec = spec;
    this.controls = controls;
    this.state = createAircraftState();
    this.options = { ...defaultOptions(), ...options };
    this.atmosphere = atmosphere(0);

    // Start at a sensible altitude and initial airspeed.
    this.state.altitudeMSL = this.options.groundElevation;
    this.state.position = vec3(0, 0, this.state.altitudeMSL);
    this.state.velocityBody = vec3(0, 0, 0);
  }

  /** Advance the simulation by one fixed time step using RK4. */
  step(): void {
    const dt = this.options.dt;
    // RK4 on translational + rotational state. Attitude quaternion is
    // integrated using a specialized quaternion exponent step.
    const k1 = this.derivative(this.state);
    const k2 = this.derivative(this.advance(this.state, k1, dt * 0.5));
    const k3 = this.derivative(this.advance(this.state, k2, dt * 0.5));
    const k4 = this.derivative(this.advance(this.state, k3, dt));

    const s = this.state;
    // Weighted average derivative.
    const w = 1 / 6;

    s.velocityBody.x += (k1.vel[0] + 2 * k2.vel[0] + 2 * k3.vel[0] + k4.vel[0]) * w * dt;
    s.velocityBody.y += (k1.vel[1] + 2 * k2.vel[1] + 2 * k3.vel[1] + k4.vel[1]) * w * dt;
    s.velocityBody.z += (k1.vel[2] + 2 * k2.vel[2] + 2 * k3.vel[2] + k4.vel[2]) * w * dt;

    s.angularRatesBody.x += (k1.ang[0] + 2 * k2.ang[0] + 2 * k3.ang[0] + k4.ang[0]) * w * dt;
    s.angularRatesBody.y += (k1.ang[1] + 2 * k2.ang[1] + 2 * k3.ang[1] + k4.ang[1]) * w * dt;
    s.angularRatesBody.z += (k1.ang[2] + 2 * k2.ang[2] + 2 * k3.ang[2] + k4.ang[2]) * w * dt;

    // Integrate attitude from angular rates (quaternion kinematics).
    const [p, q, r] = [s.angularRatesBody.x, s.angularRatesBody.y, s.angularRatesBody.z];
    const omegaQuat = quat(p, q, r, 0);
    const dq = quatMultiply(omegaQuat, s.attitude, quat());
    s.attitude.x += dq.x * 0.5 * dt;
    s.attitude.y += dq.y * 0.5 * dt;
    s.attitude.z += dq.z * 0.5 * dt;
    s.attitude.w += dq.w * 0.5 * dt;
    quatNormalize(s.attitude, s.attitude);

    // Integrate position from world-frame velocity.
    const worldVel = scratch.worldVel;
    quatRotateVec(s.attitude, s.velocityBody, worldVel);
    s.position.x += worldVel.x * dt;
    s.position.y += worldVel.y * dt;
    s.position.z += worldVel.z * dt;

    // Refresh derived telemetry.
    this.updateTelemetry();
  }

  private derivative(state: AircraftState) {
    const { force, moment, gravity, lift, drag, thrust } = this.computeForcesAndMoments(state);
    const spec = this.spec;

    // Linear acceleration (body frame): a = F/m - ω × v.
    const omega = state.angularRatesBody;
    const vel = state.velocityBody;
    const accel = scratch.accel;
    accel.x = force.x / spec.mass - (omega.y * vel.z - omega.z * vel.y);
    accel.y = force.y / spec.mass - (omega.z * vel.x - omega.x * vel.z);
    accel.z = force.z / spec.mass - (omega.x * vel.y - omega.y * vel.x);

    // Angular acceleration: I⁻¹ (M - ω × (I ω)).
    const I = spec.inertia;
    const H = scratch.tmp; // angular momentum
    H.x = I.xx * omega.x - I.xz * omega.z;
    H.y = I.yy * omega.y;
    H.z = I.zz * omega.z - I.xz * omega.x;
    const omegaCrossH = scratch.tmp2;
    cross(omega, H, omegaCrossH);
    const residual = scratch.tmp3;
    residual.x = moment.x - omegaCrossH.x;
    residual.y = moment.y - omegaCrossH.y;
    residual.z = moment.z - omegaCrossH.z;
    const angAccel = scratch.angAccel;
    angAccel.x = residual.x / I.xx;
    angAccel.y = residual.y / I.yy;
    angAccel.z = residual.z / I.zz;

    return {
      vel: [accel.x, accel.y, accel.z] as [number, number, number],
      ang: [angAccel.x, angAccel.y, angAccel.z] as [number, number, number],
    };
  }

  private advance(state: AircraftState, d: { vel: [number, number, number]; ang: [number, number, number] }, dt: number): AircraftState {
    // Build a temporary, progressively perturbed state (never mutates real state).
    const tmp: AircraftState = {
      position: vec3(state.position.x, state.position.y, state.position.z),
      velocityBody: vec3(
        state.velocityBody.x + d.vel[0] * dt,
        state.velocityBody.y + d.vel[1] * dt,
        state.velocityBody.z + d.vel[2] * dt,
      ),
      angularRatesBody: vec3(
        state.angularRatesBody.x + d.ang[0] * dt,
        state.angularRatesBody.y + d.ang[1] * dt,
        state.angularRatesBody.z + d.ang[2] * dt,
      ),
      attitude: state.attitude,
      angleOfAttack: state.angleOfAttack,
      sideslipBeta: state.sideslipBeta,
      trueAirspeed: state.trueAirspeed,
      altitudeMSL: state.altitudeMSL,
    };
    return tmp;
  }

  /**
   * Compute total body-frame force and moment given current state.
   * Returns body-frame force (N) and moment (N·m) vectors.
   */
  private computeForcesAndMoments(state: AircraftState): {
    force: Vec3;
    moment: Vec3;
    gravity: Vec3;
    lift: Vec3;
    drag: Vec3;
    thrust: Vec3;
  } {
    const spec = this.spec;
    const ctrl = this.controls;
    const atm = atmosphere(Math.max(0, state.position.z + this.options.groundElevation));
    this.atmosphere = atm;
    const rho = atm.density;

    // --- Airspeed relative to the local wind ---
    // Wind is in world frame; transform into body frame and subtract.
    const windBody = scratch.tmp;
    const windWorld = this.options.wind;
    const invQuat: Quat = quat(-state.attitude.x, -state.attitude.y, -state.attitude.z, state.attitude.w);
    quatRotateVec(invQuat, windWorld, windBody);
    const airVelocity = scratch.tmp2;
    airVelocity.x = state.velocityBody.x - windBody.x;
    airVelocity.y = state.velocityBody.y - windBody.y;
    airVelocity.z = state.velocityBody.z - windBody.z;

    const vTrue = length(airVelocity);
    state.trueAirspeed = vTrue;

    // Angle of attack and sideslip.
    const [u, v, w] = [airVelocity.x, airVelocity.y, airVelocity.z];
    const alpha = u === 0 && w === 0 ? 0 : Math.atan2(w, u);
    const vHoriz = Math.hypot(u, v) || 1e-9;
    const beta = Math.atan2(v, Math.hypot(u, w)) || 0;
    state.angleOfAttack = alpha;
    state.sideslipBeta = beta;

    const dynamicPressure = 0.5 * rho * vTrue * vTrue * spec.wingArea;

    // --- Aerodynamic coefficients ---
    let CL = spec.clSlope * alpha;
    // Stall model: clamp beyond critical AoA with a post-stall drop.
    const alphaDeg = (alpha * 180) / Math.PI;
    CL = Math.max(-spec.clMax, Math.min(spec.clMax, CL));
    const stalled = alphaDeg > (spec.alphaStall * 180) / Math.PI;
    if (stalled) {
      // Post-stall: lift collapses and drag spikes.
      CL *= 0.55;
    }
    const CD = spec.cd0 + spec.kInduced * CL * CL;

    // Additional parasite drag from configuration.
    const qRef = 0.5 * rho * vTrue * vTrue;
    const extraDragArea =
      spec.dragAreaGear * ctrl.gear +
      spec.dragAreaFlaps * ctrl.flaps +
      spec.dragAreaSpeedBrake * ctrl.speedBrake;
    const CDTotal = CD + extraDragArea / Math.max(spec.wingArea, 1e-6);

    const liftMag = dynamicPressure * CL;
    const dragMag = dynamicPressure * CDTotal;

    // --- Orient lift & drag in the body frame ---
    // Lift is perpendicular to relative wind (rotated from drag direction by -90° about y).
    // Working in the body x-z stability axes for simplicity.
    const sinA = Math.sin(alpha);
    const cosA = Math.cos(alpha);
    const lift = scratch.lift;
    // Lift vector in stability frame: ( -sinA, 0, cosA ), drag: ( cosA, 0, sinA ) along -velocity.
    lift.x = -sinA * liftMag;
    lift.y = 0;
    lift.z = cosA * liftMag;

    const drag = scratch.drag;
    const dragDir = -(1 / (vTrue || 1));
    drag.x = airVelocity.x * dragDir * dragMag;
    drag.y = airVelocity.y * dragDir * dragMag;
    drag.z = airVelocity.z * dragDir * dragMag;

    // --- Thrust ---
    let thrustMag = spec.maxThrust * ctrl.throttle;
    if (spec.thrustType === 'prop' || spec.thrustType === 'rotor') {
      // Propeller thrust decays with airspeed and altitude; approximate with
      // a simple velocity term and density ratio.
      const densityRatio = rho / 1.225;
      thrustMag = spec.maxThrust * ctrl.throttle * densityRatio * (1 - Math.min(0.7, vTrue / (spec.neverExceedSpeed * KNOTS_TO_MS)));
    } else if (spec.thrustType === 'jet') {
      const densityRatio = rho / 1.225;
      thrustMag = spec.maxThrust * ctrl.throttle * (0.7 + 0.3 * densityRatio);
    }
    const thrust = scratch.thrust;
    thrust.x = thrustMag;
    thrust.y = 0;
    thrust.z = 0;

    // --- Gravity (body frame) ---
    const gravity = scratch.gravity;
    const invQ: Quat = quat(-state.attitude.x, -state.attitude.y, -state.attitude.z, state.attitude.w);
    quatRotateVec(invQ, vec3(0, 0, -GRAVITY), gravity);
    scale(gravity, spec.mass, gravity);

    // --- Total force ---
    const force = scratch.force;
    force.x = lift.x + drag.x + thrust.x + gravity.x;
    force.y = lift.y + drag.y + thrust.y + gravity.y;
    force.z = lift.z + drag.z + thrust.z + gravity.z;

    // --- Moments (control surface effectiveness + damping + stability) ---
    const moment = scratch.moment;
    const [p, q, r] = [state.angularRatesBody.x, state.angularRatesBody.y, state.angularRatesBody.z];
    const I = spec.inertia;

    // In the x-forward / y-right / z-down body frame, a positive pitch rate (q)
    // rotates the nose DOWN. For an intuitive "pull yoke back = climb" input we
    // invert the elevator sign so that a positive elevator input pitches the
    // nose up (negative q). Aileron: positive input = roll right (positive p).
    const Mroll =
      spec.aileronEffectiveness * ctrl.aileron * I.xx -
      spec.rollDamping * p -
      spec.dihedralStability * beta;
    const Mpitch =
      -spec.elevatorEffectiveness * ctrl.elevator * I.yy -
      spec.pitchDamping * q;
    const Myaw =
      -spec.rudderEffectiveness * ctrl.rudder * I.zz -
      spec.yawDamping * r +
      spec.weathervaneStability * beta;

    moment.x = Mroll;
    moment.y = Mpitch;
    moment.z = Myaw;

    return { force, moment, gravity, lift, drag, thrust };
  }

  private updateTelemetry(): void {
    this.state.altitudeMSL = this.state.position.z + this.options.groundElevation;
    // Ground contact detection (simple hard-deck).
    this.groundContact = this.state.position.z <= 0.001;
    if (this.groundContact) {
      this.state.position.z = 0;
      if (this.state.velocityBody.z > 0) this.state.velocityBody.z = 0;
    }
  }
}
