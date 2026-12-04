/**
 * Aircraft registry schema — a rich, treatise-informed record for every
 * aircraft in the Air Craft fleet.
 *
 * The classification vocabulary mirrors Chapter 1 of the MIT/FAA/ICAO
 * "Complete Aviation Treatise": regulatory category, lift mechanism, and
 * airframe architecture. Each entry also carries era + milestone metadata so
 * the Hangar can render a true historical timeline from 1903 to the present.
 */

export type RegulatoryCategory =
  | 'airplane'
  | 'rotorcraft'
  | 'glider'
  | 'lighter-than-air'
  | 'powered-lift'
  | 'powered'
  | 'rocket-plane';

export type Architecture =
  | 'tube-and-wing'
  | 'double-deck-widebody'
  | 'canard-pusher'
  | 'flying-wing'
  | 'blended-wing-body'
  | 'twin-boom'
  | 'biplane'
  | 'triplane'
  | 'flying-boat'
  | 'supersonic-delta'
  | 'lifting-body'
  | 'single-main-tail-rotor'
  | 'tandem-rotor'
  | 'coaxial'
  | 'synchropter'
  | 'notar'
  | 'tiltrotor'
  | 'evtol'
  | 'rocket'
  | 'pioneering-biplane';

export type Propulsion =
  | 'piston'
  | 'turboprop'
  | 'turbojet'
  | 'turbofan'
  | 'turboramjet'
  | 'rocket'
  | 'rotor'
  | 'electric'
  | 'hybrid-electric'
  | 'unpowered';

export type Era =
  | 'pioneer' // 1903–1918
  | 'interwar' // 1919–1939
  | 'ww2' // 1940–1945
  | 'postwar' // 1946–1959
  | 'jet-age' // 1960–1979
  | 'modern' // 1980–present;
  | 'next-gen'; // experimental / future

export type Mission =
  | 'trainer'
  | 'civil-transport'
  | 'short-haul'
  | 'long-haul'
  | 'regional'
  | 'cargo'
  | 'fighter'
  | 'interceptor'
  | 'bomber'
  | 'attack'
  | 'recon'
  | 'transport-helicopter'
  | 'utility-helicopter'
  | 'record'
  | 'research'
  | 'pioneer';

/** A rich, display-oriented aircraft record (independent of the physics spec). */
export interface AircraftRecord {
  /** Stable slug id. */
  id: string;
  /** Display name (e.g., "Wright Flyer I"). */
  name: string;
  /** Manufacturer / designer. */
  maker: string;
  /** Year of first flight / production start. */
  year: number;
  era: Era;
  category: RegulatoryCategory;
  architecture: Architecture;
  propulsion: Propulsion;
  mission: Mission[];
  /** Short, evocative description. */
  blurb: string;
  /** Key spec figures for the Hangar card. */
  specs: {
    wingSpanM?: number;
    lengthM?: number;
    crew?: number;
    engines?: string;
    topSpeedKmh?: number;
    rangeKm?: number;
    ceilingM?: number;
  };
  /** Systems present in this airframe (for the "interior/systems" view). */
  systems: string[];
  /** Notable abilities / roles (for the "abilities" view). */
  abilities: string[];
  /** Milestone flag (e.g., "first powered flight"). */
  milestone?: string;
  /** The physics spec id in @aircraft/physics catalog this maps to (if any). */
  physicsSpecId?: string;
}

/** Group a record list by era, ordered. */
export type EraGroup = { era: Era; label: string; records: AircraftRecord[] };

export const ERA_LABELS: Record<Era, string> = {
  pioneer: 'Pioneer Era (1903–1918)',
  interwar: 'Interwar (1919–1939)',
  ww2: 'World War II (1940–1945)',
  postwar: 'Post-War (1946–1959)',
  'jet-age': 'Jet Age (1960–1979)',
  modern: 'Modern (1980–Present)',
  'next-gen': 'Next-Gen / Experimental',
};

export function groupByEra(records: AircraftRecord[]): EraGroup[] {
  const order: Era[] = [
    'pioneer',
    'interwar',
    'ww2',
    'postwar',
    'jet-age',
    'modern',
    'next-gen',
  ];
  return order.map((era) => ({
    era,
    label: ERA_LABELS[era],
    records: records
      .filter((r) => r.era === era)
      .sort((a, b) => a.year - b.year),
  }));
}

export function searchRecords(records: AircraftRecord[], query: string): AircraftRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return records;
  return records.filter((r) =>
    [
      r.name,
      r.maker,
      r.id,
      r.blurb,
      ...r.mission,
      ...r.systems,
      ...r.abilities,
      r.architecture,
      r.category,
      r.propulsion,
      r.milestone ?? '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
}
