/**
 * Derive layer — turns a compact registry tuple + its archetype into:
 *   1. A full AircraftRecord (structures, operations, abilities, limits…)
 *   2. A physics profile (mass, wing area, V-speeds) for flight simulation
 *   3. A 3D model descriptor for procedural mesh generation
 */

import { archetypeFor, type Archetype } from './archetypes';
import type { AircraftRecord, Era, Architecture, Propulsion, Mission, RegulatoryCategory } from './schema';
import type { RegistryTuple } from './fleet1903';

export interface ModelDescriptor {
  /** Architecture family name, drives procedural 3D geometry. */
  kind: Architecture;
  /** Number of wings (1, 2, 3, or 9 for the Caproni). */
  wingCount: number;
  /** Propeller/engine count. */
  engineCount: number;
  /** Has landing wheels? */
  wheels: boolean;
  /** Has water hull / floats? */
  hull: boolean;
  /** Wingspan in metres (for proportions). */
  spanM: number;
  /** Length in metres. */
  lengthM: number;
  /** Approximate total height in metres. */
  heightM: number;
}

export interface DerivedAircraft {
  record: AircraftRecord;
  physics: Archetype['physics'];
  model: ModelDescriptor;
}

/** Infer a reasonable era from the year. */
function eraForYear(year: number): Era {
  if (year <= 1918) return 'pioneer';
  if (year <= 1939) return 'interwar';
  if (year <= 1945) return 'ww2';
  if (year <= 1959) return 'postwar';
  if (year <= 1979) return 'jet-age';
  if (year >= 2020) return 'next-gen';
  return 'modern';
}

/** Slugify a name into an id. */
function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

/** Estimate physical dimensions from the archetype + era. */
function dimensions(type: string, a: Archetype, year: number): { spanM: number; lengthM: number; heightM: number } {
  const base = a.physics;
  // Rough planform scaling: area ≈ span × mean chord. Assume AR by architecture.
  const arByArch: Partial<Record<Architecture, number>> = {
    'pioneering-biplane': 5,
    biplane: 6,
    triplane: 5,
    'tube-and-wing': year < 1946 ? 7 : year < 1970 ? 8 : 9,
    'double-deck-widebody': 8,
    'supersonic-delta': 2.2,
    'flying-wing': 5,
    'lifting-body': 3,
    'flying-boat': 6,
    'single-main-tail-rotor': 0,
    coaxial: 0,
    'tandem-rotor': 0,
    synchropter: 0,
    evtol: 0,
    rocket: 2,
  };
  const ar = arByArch[a.architecture] ?? 7;

  if (a.category === 'rotorcraft' || a.category === 'powered-lift') {
    const rotorDia = Math.sqrt(base.wingAreaM2 * 4 / Math.PI) * 1.2;
    return { spanM: a.architecture === 'tandem-rotor' ? rotorDia * 1.8 : rotorDia, lengthM: rotorDia * 1.1, heightM: rotorDia * 0.35 };
  }
  if (a.category === 'lighter-than-air') {
    return { spanM: 18 + Math.sqrt(base.wingAreaM2) * 0.6, lengthM: 40 + Math.sqrt(base.wingAreaM2) * 1.8, heightM: 20 };
  }
  const spanM = Math.sqrt(base.wingAreaM2 * ar);
  const lengthM = spanM * (a.architecture === 'supersonic-delta' ? 1.5 : a.architecture === 'lifting-body' ? 1.8 : 0.85);
  return {
    spanM: Math.round(spanM * 10) / 10,
    lengthM: Math.round(lengthM * 10) / 10,
    heightM: Math.round((lengthM * 0.28 + 2) * 10) / 10,
  };
}

export function derive(t: RegistryTuple): DerivedAircraft {
  const [year, name, type, origin, milestone] = t;
  const { key, profile } = archetypeFor(type);
  const dims = dimensions(type, profile, year);

  const record: AircraftRecord = {
    id: slug(name),
    name,
    maker: origin,
    year,
    era: eraForYear(year),
    category: profile.category as RegulatoryCategory,
    architecture: profile.architecture as Architecture,
    propulsion: profile.propulsion as Propulsion,
    mission: profile.mission as Mission[],
    blurb: milestone,
    specs: {
      wingSpanM: dims.spanM,
      lengthM: dims.lengthM,
      topSpeedKmh: Math.round(profile.physics.cruiseKt * 1.852 * 1.15),
      rangeKm: undefined,
    },
    systems: profile.systems,
    abilities: [...profile.abilities, profile.operations],
    milestone,
  };

  const model: ModelDescriptor = {
    kind: profile.architecture as Architecture,
    wingCount:
      /triplane|dreidecker|nine-wing/.test(type.toLowerCase()) ? 3 :
      /biplane|sesquiplane|flying boat|canard biplane/.test(type.toLowerCase()) ? 2 : 1,
    engineCount:
      /12-engine|8-engine|4-engine|quadjet|four/.test(type.toLowerCase()) ? 4 :
      /twin|trimotor|three/.test(type.toLowerCase()) ? 2 :
      /quad-rotor/.test(type.toLowerCase()) ? 4 : 1,
    wheels: !/flying boat|floatplane|hydravion|seaplane|dirigible|airship|glider/.test(type.toLowerCase()),
    hull: /flying boat|floatplane|hydravion|seaplane|amphibian|boat/.test(type.toLowerCase()),
    spanM: dims.spanM,
    lengthM: dims.lengthM,
    heightM: dims.heightM,
  };

  return { record, physics: profile.physics, model };
}
