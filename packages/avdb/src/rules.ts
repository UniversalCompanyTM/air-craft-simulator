/**
 * Infrastructure Rule Engine — the "non-magical" gatekeeper.
 *
 * Given an aircraft's limits and a destination airport, it determines whether
 * the aircraft can legally and physically land there:
 *   1. LANDING WEIGHT — widebodies are too heavy for regional fields.
 *   2. RUNWAY LENGTH — required landing distance from Vref vs. available runway.
 *   3. RANGE — can the aircraft actually reach the destination with fuel margin?
 *
 * The required-landing-distance model approximates the dry, sea-level
 * landing distance and scales it by weight and density altitude.
 */

import type { AircraftLimits, Airport, Runway } from './schema';
import { haversineNm } from './great-circle';

export const KNOTS_TO_MS = 0.514444;
const DENSITY_ALTITUDE_FACTOR = 1.004; // per 100 ft above 1500 ft std

export interface LandingAssessment {
  feasible: boolean;
  reasons: string[];
  requiredRunwayFt: number;
  availableRunwayFt: number;
  bestRunwayId: string;
  weightViolation?: boolean;
  rangeViolation?: boolean;
}

/**
 * Estimate the required dry landing runway (ft) for a given approach speed and
 * landing weight.
 *
 *   dist = Vref * K_BASE * (weight / REF_WEIGHT)^1.5 * densityFactor
 *
 * Stopping energy scales with mass; the exponent 1.5 approximates the
 * combined kinetic-energy + brake-friction behaviour for jet transports.
 * REF_WEIGHT is ~70,000 lbs (a regional jet) which lands in a ~1.0 factor.
 */
export function requiredLandingRunwayFt(
  vRefKt: number,
  weightLbs: number,
  densityAltitudeFt = 0,
): number {
  const REF_WEIGHT = 70_000;
  const K_BASE = 9; // ft per knot at reference weight, dry
  const weightFactor = (weightLbs / REF_WEIGHT) ** 1.5;
  const densityFactor = 1 + Math.max(0, densityAltitudeFt - 1500) * DENSITY_ALTITUDE_FACTOR / 10_000;
  return vRefKt * K_BASE * weightFactor * densityFactor;
}

export function assessLanding(
  aircraft: AircraftLimits,
  airport: Airport,
  approachWeightLbs: number,
  originLat?: number,
  originLon?: number,
): LandingAssessment {
  const reasons: string[] = [];
  let weightViolation = false;

  // --- 1. Landing weight vs. airport limit ---
  if (approachWeightLbs > airport.maxLandingWeightLbs) {
    weightViolation = true;
    reasons.push(
      `Landing weight ${Math.round(approachWeightLbs / 1000)}t exceeds ${airport.name}'s ${Math.round(
        airport.maxLandingWeightLbs / 1000,
      )}t limit.`,
    );
  }

  // --- 2. Runway length ---
  // Pick the longest suitable runway; if a per-runway limit exists and we exceed
  // it, the airport's overall limit already caught it above.
  const bestRunway = [...airport.runways].sort((a, b) => b.lengthFt - a.lengthFt)[0] as Runway;
  const requiredRunwayFt = requiredLandingRunwayFt(aircraft.vRefKt, approachWeightLbs, airport.elevationFt);
  const runwayShort = requiredRunwayFt > bestRunway.lengthFt;
  if (runwayShort) {
    reasons.push(
      `Required ~${Math.round(requiredRunwayFt).toLocaleString()} ft vs. available ${bestRunway.lengthFt.toLocaleString()} ft (${bestRunway.id}).`,
    );
  }

  // --- 3. Range (if an origin was supplied) ---
  let rangeViolation = false;
  if (originLat !== undefined && originLon !== undefined) {
    const dist = haversineNm(originLat, originLon, airport.lat, airport.lon);
    const rangeToGo = aircraft.minRangeNm;
    if (dist > rangeToGo) {
      rangeViolation = true;
      reasons.push(
        `Route is ${Math.round(dist)} nm — exceeds the aircraft's ${Math.round(rangeToGo)} nm range.`,
      );
    }
  }

  const feasible = !weightViolation && !runwayShort && !rangeViolation;

  return {
    feasible,
    reasons,
    requiredRunwayFt,
    availableRunwayFt: bestRunway.lengthFt,
    bestRunwayId: bestRunway.id,
    weightViolation,
    rangeViolation,
  };
}

/** Human-readable advisory for the ATC AI copilot to read aloud. */
export function landingAdvisory(a: LandingAssessment, airport: Airport): string {
  if (a.feasible) {
    return `Cleared to land ${airport.iata} on runway ${a.bestRunwayId}. Weight and runway checks are good.`;
  }
  const parts: string[] = [];
  if (a.weightViolation) parts.push('you are overweight for this field');
  if (a.requiredRunwayFt > a.availableRunwayFt) parts.push('runway is too short for your approach speed');
  if (a.rangeViolation) parts.push('you cannot reach this airport on your remaining range');
  return `Do NOT land ${airport.iata}: ${parts.join(', ')}. Divert to a suitable field or declare an emergency.`;
}
