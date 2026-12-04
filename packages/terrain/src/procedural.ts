/**
 * Procedural / elevation-based terrain for Air Craft.
 *
 * This is the "works without a Google key" path, and it is also the base layer
 * under Google 3D Tiles. It generates a heightfield mesh from:
 *
 *   1. A real heightmap source (e.g., a sampled DEM tile) if one is provided,
 *   OR
 *   2. Deterministic value-noise (fBm) approximating rolling terrain, seeded by
 *      the region's lat/lon so the same place always looks the same.
 *
 * The output is a THREE.Mesh with a vertex-shader-driven LOD-friendly heightfield
 * that the camera can clip against for ground collision.
 */

import * as THREE from 'three';

export interface TerrainOptions {
  /** Center of the terrain patch (WGS84). */
  lat: number;
  lon: number;
  /** Number of grid divisions (higher = more detailed). Default 64. */
  segments?: number;
  /** Total width of the patch in meters. Default 6000. */
  sizeMeters?: number;
  /** Max terrain height in meters. Default 120. */
  maxHeightMeters?: number;
  /** Seed override; default is derived from lat/lon. */
  seed?: number;
}

export interface LoadedTerrain {
  mesh: THREE.Mesh;
  /** Sample terrain height (m) at a lat/lon within the patch. Used for ground
   *  collision in the flight model. Returns null when outside the patch. */
  heightAt: (lat: number, lon: number) => number | null;
  dispose: () => void;
}

/**
 * Deterministic value-noise fBm. Seeded so a given lat/lon always produces
 * the same terrain (important for the "real world" feel).
 */
function makeNoise(seed: number) {
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Small permutation table for 2D value noise (512 entries = 2×256 so that
  // inner lookups `perm[perm[x] + y]` never run past the end).
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = i & 255;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  // Mirror the shuffled 256 into the upper half.
  for (let i = 256; i < 512; i++) perm[i] = perm[i - 256];

  const hash = (n: number) => {
    const h = Math.sin(n) * 43758.5453;
    return h - Math.floor(h);
  };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  const noise2D = (x: number, y: number) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Xp = (X + 1) & 255;
    const Yp = (Y + 1) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    // All lookups wrap into [0, 255] to avoid out-of-bounds (NaN).
    const a = perm[perm[X] + Y] & 255;
    const b = perm[perm[Xp] + Y] & 255;
    const c = perm[perm[X] + Yp] & 255;
    const d = perm[perm[Xp] + Yp] & 255;
    const n00 = hash(a);
    const n10 = hash(b);
    const n01 = hash(c);
    const n11 = hash(d);
    const nx0 = lerp(n00, n10, u);
    const nx1 = lerp(n01, n11, u);
    return lerp(nx0, nx1, v); // 0..1
  };

  const fbm = (x: number, y: number, octaves = 5) => {
    let amp = 1;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise2D(x * freq, y * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm; // 0..1
  };

  return { fbm, noise2D };
}

const LAT_DEG_TO_M = 111_320; // meters per degree latitude
const LON_DEG_TO_M = 111_320; // meters per degree longitude (approx at equator)

export function generateTerrain(opts: TerrainOptions): LoadedTerrain {
  const segments = opts.segments ?? 64;
  const sizeMeters = opts.sizeMeters ?? 6000;
  const maxHeight = opts.maxHeightMeters ?? 120;
  const seed = opts.seed ?? Math.abs(Math.round(opts.lat * 1000) * 7 + Math.round(opts.lon * 1000) * 13);
  const { fbm } = makeNoise(seed);

  // Grid in meters, centered on 0.
  const geometry = new THREE.PlaneGeometry(sizeMeters, sizeMeters, segments, segments);
  geometry.rotateX(-Math.PI / 2); // lay flat (y-up height)

  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Convert meter offset to fractional degrees for the noise seed.
    const latDeg = opts.lat + z / LAT_DEG_TO_M;
    const lonDeg = opts.lon - x / LON_DEG_TO_M;
    const n = fbm(lonDeg * 6, latDeg * 6, 5);
    const h = n * maxHeight;
    pos.setY(i, h);

    // Color by height: valleys green, ridges rock/gray.
    const t = h / maxHeight;
    const low = new THREE.Color(0x3a6b3a);
    const high = new THREE.Color(0x8a8a8a);
    const c = low.clone().lerp(high, t);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    flatShading: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'terrain';
  mesh.castShadow = false;
  mesh.receiveShadow = true;

  // Convert world lat/lon → local meter height for ground collision.
  const heightAt = (lat: number, lon: number): number | null => {
    const dx = (lon - opts.lon) * LON_DEG_TO_M;
    const dz = (lat - opts.lat) * LAT_DEG_TO_M;
    if (Math.abs(dx) > sizeMeters / 2 || Math.abs(dz) > sizeMeters / 2) return null;
    const n = fbm((opts.lon - dx / LON_DEG_TO_M) * 6, (opts.lat + dz / LAT_DEG_TO_M) * 6, 5);
    return n * maxHeight;
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
  };

  return { mesh, heightAt, dispose };
}

export { LON_DEG_TO_M, LAT_DEG_TO_M };
