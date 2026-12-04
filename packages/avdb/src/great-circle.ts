/**
 * Great Circle routing engine.
 *
 * Converts real-world lat/lon coordinates into distances, bearings, and
 * intermediate waypoints along a great-circle arc. This is what draws the
 * actual flight path on the map and what the autopilot follows — not a
 * straight Euclidean line on a flat map.
 */

import type { Airport } from './schema';

const EARTH_RADIUS_NM = 3440.065; // mean Earth radius in nautical miles
const DEG = Math.PI / 180;

export function haversineNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * DEG;
  const dLon = (lon2 - lon1) * DEG;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_NM * Math.asin(Math.sqrt(a));
}

export function initialBearingDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const φ1 = lat1 * DEG;
  const φ2 = lat2 * DEG;
  const Δλ = (lon2 - lon1) * DEG;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (Math.atan2(y, x) / DEG + 360) % 360;
}

/**
 * A point on the great-circle arc from p1 to p2 at fraction f (0..1).
 * Uses slerp on the unit-sphere position vectors.
 */
export function pointAlongArc(
  p1: { lat: number; lon: number },
  p2: { lat: number; lon: number },
  f: number,
): { lat: number; lon: number } {
  const φ1 = p1.lat * DEG;
  const λ1 = p1.lon * DEG;
  const φ2 = p2.lat * DEG;
  const λ2 = p2.lon * DEG;

  const x1 = Math.cos(φ1) * Math.cos(λ1);
  const y1 = Math.cos(φ1) * Math.sin(λ1);
  const z1 = Math.sin(φ1);
  const x2 = Math.cos(φ2) * Math.cos(λ2);
  const y2 = Math.cos(φ2) * Math.sin(λ2);
  const z2 = Math.sin(φ2);

  const ω = Math.acos(Math.min(1, Math.max(-1, x1 * x2 + y1 * y2 + z1 * z2)));
  if (ω < 1e-12) return p1;

  const A = Math.sin((1 - f) * ω) / Math.sin(ω);
  const B = Math.sin(f * ω) / Math.sin(ω);

  const x = A * x1 + B * x2;
  const y = A * y1 + B * y2;
  const z = A * z1 + B * z2;

  return {
    lat: Math.atan2(z, Math.hypot(x, y)) / DEG,
    lon: Math.atan2(y, x) / DEG,
  };
}

/** Sample N evenly-spaced waypoints along the arc from airport A to B. */
export function greatCircleWaypoints(a: Airport, b: Airport, n = 24): Array<{ lat: number; lon: number }> {
  const points: Array<{ lat: number; lon: number }> = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    points.push(pointAlongArc({ lat: a.lat, lon: a.lon }, { lat: b.lat, lon: b.lon }, f));
  }
  return points;
}

export function routeSummary(a: Airport, b: Airport) {
  const distanceNm = haversineNm(a.lat, a.lon, b.lat, b.lon);
  return {
    fromIata: a.iata,
    toIata: b.iata,
    distanceNm,
    distanceKm: distanceNm * 1.852,
    initialBearingDeg: initialBearingDeg(a.lat, a.lon, b.lat, b.lon),
    waypoints: greatCircleWaypoints(a, b),
  };
}
