/**
 * Vector3 — a lightweight, allocation-friendly 3D vector used throughout the
 * physics engine. Written to be fast on mobile devices (plain data, no classes
 * with heavy prototypes) while remaining ergonomic.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const vec3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });

export const add = (a: Vec3, b: Vec3, out: Vec3 = vec3()): Vec3 => {
  out.x = a.x + b.x;
  out.y = a.y + b.y;
  out.z = a.z + b.z;
  return out;
};

export const sub = (a: Vec3, b: Vec3, out: Vec3 = vec3()): Vec3 => {
  out.x = a.x - b.x;
  out.y = a.y - b.y;
  out.z = a.z - b.z;
  return out;
};

export const scale = (a: Vec3, s: number, out: Vec3 = vec3()): Vec3 => {
  out.x = a.x * s;
  out.y = a.y * s;
  out.z = a.z * s;
  return out;
};

export const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;

export const cross = (a: Vec3, b: Vec3, out: Vec3 = vec3()): Vec3 => {
  const x = a.y * b.z - a.z * b.y;
  const y = a.z * b.x - a.x * b.z;
  const z = a.x * b.y - a.y * b.x;
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
};

export const length = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);

export const lengthSq = (a: Vec3): number => a.x * a.x + a.y * a.y + a.z * a.z;

export const normalize = (a: Vec3, out: Vec3 = vec3()): Vec3 => {
  const len = length(a) || 1;
  out.x = a.x / len;
  out.y = a.y / len;
  out.z = a.z / len;
  return out;
};

/** Copy a into out. */
export const copy = (a: Vec3, out: Vec3 = vec3()): Vec3 => {
  out.x = a.x;
  out.y = a.y;
  out.z = a.z;
  return out;
};

export const approx = (a: Vec3, b: Vec3, eps = 1e-6): boolean =>
  Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps && Math.abs(a.z - b.z) < eps;
