/**
 * @aircraft/registry — the year-by-year historical aircraft fleet.
 *
 * Classification vocabulary mirrors the MIT/FAA/ICAO treatise; each record
 * carries architecture, propulsion, systems, abilities, and a physics link.
 */

export * from './schema';
export * from './data';

import { AIRCRAFT } from './data';
import type { AircraftRecord } from './schema';

export function byYear(year: number): AircraftRecord[] {
  return AIRCRAFT.filter((r) => r.year === year);
}

export function byArchitecture(a: AircraftRecord['architecture']): AircraftRecord[] {
  return AIRCRAFT.filter((r) => r.architecture === a);
}

export function byCategory(c: AircraftRecord['category']): AircraftRecord[] {
  return AIRCRAFT.filter((r) => r.category === c);
}

export function milestones(): AircraftRecord[] {
  return AIRCRAFT.filter((r) => r.milestone);
}

export function sortedByYear(): AircraftRecord[] {
  return [...AIRCRAFT].sort((a, b) => a.year - b.year);
}

export const FIRST_FLIGHT_YEAR = Math.min(...AIRCRAFT.map((r) => r.year));
export const LATEST_YEAR = Math.max(...AIRCRAFT.map((r) => r.year));
