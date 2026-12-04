/**
 * Quaternion rotation math — zero-allocation where possible.
 *
 * The simulator uses quaternions for attitude to avoid gimbal lock during
 * aerobatics, steep climbs, and fully inverted flight. All rotations are
 * right-handed, body-fixed (xyz) convention.
 */

export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export const quat = (x = 0, y = 0, z = 0, w = 1): Quat => ({ x, y, z, w });

export const quatIdentity = (): Quat => quat(0, 0, 0, 1);

export const quatMultiply = (a: Quat, b: Quat, out: Quat = quat()): Quat => {
  const ax = a.x, ay = a.y, az = a.z, aw = a.w;
  const bx = b.x, by = b.y, bz = b.z, bw = b.w;
  out.x = ax * bw + aw * bx + ay * bz - az * by;
  out.y = ay * bw + aw * by + az * bx - ax * bz;
  out.z = az * bw + aw * bz + ax * by - ay * bx;
  out.w = aw * bw - ax * bx - ay * by - az * bz;
  return out;
};

export const quatNormalize = (q: Quat, out: Quat = quat()): Quat => {
  const len = Math.hypot(q.x, q.y, q.z, q.w) || 1;
  out.x = q.x / len; out.y = q.y / len; out.z = q.z / len; out.w = q.w / len;
  return out;
};

/** Build a quaternion from Euler angles (radians) in ZYX (yaw, pitch, roll) order. */
export const quatFromEuler = (yaw: number, pitch: number, roll: number, out: Quat = quat()): Quat => {
  const cy = Math.cos(yaw * 0.5), sy = Math.sin(yaw * 0.5);
  const cp = Math.cos(pitch * 0.5), sp = Math.sin(pitch * 0.5);
  const cr = Math.cos(roll * 0.5), sr = Math.sin(roll * 0.5);
  out.w = cr * cp * cy + sr * sp * sy;
  out.x = sr * cp * cy - cr * sp * sy;
  out.y = cr * sp * cy + sr * cp * sy;
  out.z = cr * cp * sy - sr * sp * cy;
  return out;
};

export const quatToEuler = (q: Quat, out = { yaw: 0, pitch: 0, roll: 0 }) => {
  const { x, y, z, w } = q;
  // Yaw (about z), pitch (about y), roll (about x) — roll positive to the right.
  const sinr_cosp = 2 * (w * x + y * z);
  const cosr_cosp = 1 - 2 * (x * x + y * y);
  out.roll = Math.atan2(sinr_cosp, cosr_cosp);

  const sinp = 2 * (w * y - z * x);
  out.pitch = Math.abs(sinp) >= 1 ? Math.sign(sinp) * Math.PI * 0.5 : Math.asin(sinp);

  const siny_cosp = 2 * (w * z + x * y);
  const cosy_cosp = 1 - 2 * (y * y + z * z);
  out.yaw = Math.atan2(siny_cosp, cosy_cosp);

  return out;
};

/** Rotate a vector by a quaternion (v' = q v q⁻¹). */
export const quatRotateVec = (q: Quat, v: { x: number; y: number; z: number }, out = { x: 0, y: 0, z: 0 }) => {
  const { x, y, z, w } = q;
  const { x: vx, y: vy, z: vz } = v;
  // t = 2 * q_vec × v
  const tx = 2 * (y * vz - z * vy);
  const ty = 2 * (z * vx - x * vz);
  const tz = 2 * (x * vy - y * vx);
  out.x = vx + w * tx + (y * tz - z * ty);
  out.y = vy + w * ty + (z * tx - x * tz);
  out.z = vz + w * tz + (x * ty - y * tx);
  return out;
};
