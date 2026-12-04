/**
 * Research Dossier — deep per-aircraft documentation for all 398 registry entries.
 *
 * A dossier combines three layers:
 *   1. ARCHETYPE knowledge (class-level structures, operations, handling…)
 *   2. ERA technology profile (materials, propulsion, avionics of the year)
 *   3. AIRCRAFT-SPECIFIC facts (curated for iconic models + the registry milestone)
 *
 * The result is a complete, structured "treatise-style" record for every ship.
 */

import type { RegistryTuple } from './fleet1903';
import { SPECIFICS_398 } from './specifics398';
import { archetypeFor, type Archetype } from './archetypes';
import type { DerivedAircraft } from './derive';

export interface EraTech {
  label: string;
  materials: string;
  propulsion: string;
  avionics: string;
  navigation: string;
  defaultSystems: string[];
  defaultBarriers: string[];
}

/** Technology context by era — refines every dossier with period-correct facts. */
export const ERA_TECH: Record<string, EraTech> = {
  pioneer: {
    label: 'Pioneer Era (1903–1918)',
    materials: 'Wood, fabric, wire bracing, and early sheet aluminum; structural stiffness from bracing, not monocoque.',
    propulsion: 'Piston engines (often water-cooled inline or rotary), 20–200 hp; propeller efficiency poorly understood.',
    avionics: 'None. Flying by visual reference, seat-of-the-pants feel, and stopwatch.',
    navigation: 'Visual ground reference, compass, and dead reckoning; no radio.',
    defaultSystems: ['basic flight controls', 'open cockpit', 'engine gauges (oil/pressure)'],
    defaultBarriers: ['no instruments', 'weather grounded most flying', 'fragile structures', 'short endurance'],
  },
  interwar: {
    label: 'Interwar (1919–1939)',
    materials: 'Mixed wood/fabric and stressed-skin aluminum; corrugated duralumin; cantilever wings replace bracing.',
    propulsion: 'Reliable air-cooled radials and liquid-cooled inline engines, 100–1,500 hp; superchargers for altitude.',
    avionics: 'Steam gauges, radio direction finder, artificial horizon and turn indicator; basic autopilots by late 1930s.',
    navigation: 'Radio beacons, VOR precursors, celestial navigation for long overwater flights.',
    defaultSystems: ['radio receiver/transmitter', 'steam gauges', 'flaps', 'retractable gear (later)'],
    defaultBarriers: ['limited instrument flying', 'weather', 'runway length', 'engine reliability'],
  },
  ww2: {
    label: 'World War II (1940–1945)',
    materials: 'All-metal stressed-skin construction, pressurized cabins on high-altitude types; some composite experiments.',
    propulsion: 'High-power radials and inlines (1,000–3,500 hp); first turbojets and rockets; superchargers/turbochargers.',
    avionics: 'Gyro instruments, ILS precursors, radar (airborne intercept and ground control), Norden bombsight.',
    navigation: 'Radio navigation, dead reckoning, celestial for ocean crossings, GEE/LORAN.',
    defaultSystems: ['gyro instrument panel', 'radio navigation', 'IFF transponder', 'oxygen (high altitude)'],
    defaultBarriers: ['combat damage', 'high workload', 'weather minima', 'fuel range'],
  },
  postwar: {
    label: 'Post-War (1946–1959)',
    materials: 'Aluminum alloys, swept wings, pressurized fuselages; metal fatigue understood after Comet failures.',
    propulsion: 'Turbojets and turboprops replace pistons on airliners and fighters; afterburners; reciprocating still common.',
    avionics: 'Full instrument panels, VOR/ILS, autopilot, radar, early flight-data systems.',
    navigation: 'VOR/DME airways, ILS approaches, radar vectoring.',
    defaultSystems: ['VOR/ILS', 'autopilot', 'pressurization', 'radar (larger types)'],
    defaultBarriers: ['jet fuel burn', 'high approach speeds', 'airport noise limits', 'metal fatigue'],
  },
  jetAge: {
    label: 'Jet Age (1960–1979)',
    materials: 'High-strength aluminum, titanium for Mach 3, bonded structures; swept and delta wings standard.',
    propulsion: 'High-bypass turbofans for airliners, low-bypass turbojets for fighters; reliable and long-lived.',
    avionics: 'Analog flight directors, inertial navigation, autoland, warning systems, early digital computers.',
    navigation: 'INS, VOR/DME, ILS CAT II/III, transponders with modes.',
    defaultSystems: ['autoland (major types)', 'INS', 'TCAS precursor', 'fly-by-wire (fighters)'],
    defaultBarriers: ['sonic boom overland', 'wake turbulence', 'airport gate/weight limits', 'high fuel cost'],
  },
  modern: {
    label: 'Modern (1980–Present)',
    materials: 'Aluminum-lithium, carbon-fiber composites (787/A350), stealth coatings and RAM on military types.',
    propulsion: 'High-bypass turbofans (GE90/Trent), FADEC, thrust vectoring and stealth inlets on fighters.',
    avionics: 'Glass cockpits, EFIS, fly-by-wire with envelope protection, FMS, GPS/WAAS, ADS-B, TCAS II.',
    navigation: 'GPS/RNAV, LPV approaches, RNP, datalink (ACARS/CPDLC).',
    defaultSystems: ['fly-by-wire', 'FMS', 'PFD/ND glass displays', 'GPS/ADS-B', 'autoland'],
    defaultBarriers: ['envelope-protection law degradation', 'software complexity', 'high acquisition cost', 'wake category'],
  },
  nextGen: {
    label: 'Next-Gen / Experimental (2020+)',
    materials: 'Carbon composites, additive-manufactured parts, low-observable advanced materials, electric batteries.',
    propulsion: 'Geared turbofans, adaptive engines, electric distributed propulsion, quiet supersonic inlets.',
    avionics: 'Integrated modular avionics, data fusion, autonomous/teaming functions, health monitoring.',
    navigation: 'GNSS-based navigation, performance-based navigation, autonomous systems.',
    defaultSystems: ['distributed electric propulsion', 'digital twin health monitoring', 'autonomy features'],
    defaultBarriers: ['battery energy density', 'certification path', 'thermal management', 'infrastructure readiness'],
  },
};

/** Hand-researched specifics for landmark aircraft (these take precedence). */
export const CURATED_ICONIC: Record<string, Partial<DossierSections>> = {
  'wright-flyer-i': {
    designNotes: 'Wing-warping linked to the hip cradle; 12 hp four-cylinder engine built in the Wright bicycle shop; chains drove two pusher propellers.',
    records: 'First sustained, controlled powered flight: 12 seconds, 120 ft (36.5 m) at Kitty Hawk, 17 Dec 1903.',
    operationsDetail: 'Lying prone on the lower wing; pilot moved the hip cradle to warp wings and simultaneously steered the front rudder.',
  },
  'blériot-xi': {
    designNotes: 'Steel-tube fuselage with fabric covering and a taildragger undercarriage; 25 hp Anzani radial.',
    records: 'First heavier-than-air crossing of the English Channel, 25 Jul 1909, 36 min 30 s.',
  },
  'supermarine-spitfire': {
    designNotes: 'R.J. Mitchell\'s thin elliptical wing with flush rivets housed the landing gear and eight .303 Brownings; Merlin inline engine.',
    records: '20,351+ built; Battle of Britain backbone; continuous production throughout WWII.',
  },
  'boeing-b-17-flying-fortress': {
    designNotes: 'Four turbocharged Wright R-1820 radials, 13 defensive guns, self-sealing tanks; Norden bombsight in the nose.',
    records: '12,731 built; famous for surviving catastrophic battle damage and returning safely.',
  },
  'lockheed-sr-71-blackbird': {
    designNotes: 'Titanium structure (85% of airframe) to survive 300°C skin temperatures; J58 turboramjets transition to ramjet above Mach 2; chines for lift and stealth.',
    records: 'Mach 3.3 and 85,000 ft; fastest air-breathing crewed aircraft; FAI speed record 1976.',
  },
  'boeing-747': {
    designNotes: 'First widebody with a distinctive upper-deck hump; four high-bypass JT9D turbofans; twin-aisle cabin.',
    records: 'First jumbo jet, 1,574 built; revolutionised mass air travel.',
  },
  'airbus-a380': {
    designNotes: 'Full-length double deck, four Trent 900 turbofans, fly-by-wire, and composite wing ribs; 853 certified seats.',
    records: 'World\'s largest passenger airliner by capacity and dimensions.',
  },
  'northrop-b-2-spirit': {
    designNotes: 'All-wing flying-wing planform with buried engines above the wing, S-duct inlets, and radar-absorbent material; inherently unstable, requiring fly-by-wire.',
    records: 'First operational stealth bomber; 21 built; global strike capability.',
  },
  'lockheed-martin-f-22-raptor': {
    designNotes: 'Supercruise without afterburner, thrust-vectoring nozzles, S-duct inlets, internal weapons bays and all-aspect stealth.',
    records: 'First 5th-generation fighter; 195 built.',
  },
  'airbus-a350-xwb': {
    designNotes: 'Carbon-fiber composite fuselage and wings, curved sharklets, Trent XWB engines; ultra-long-range 900ULR variant.',
    records: 'World\'s longest nonstop passenger route (Sydney–New York, ~19 h).',
  },
  'nasa-x-59-quess': {
    designNotes: 'Long pointed nose and tailored wing shape to spread shock waves into a quiet thump rather than a sonic boom.',
    records: 'First flight 2025; Mach 1.1 quiet-overflight validation 2026.',
  },
};

/**
 * Full specifics map: generated aircraft-specific notes for all 398, with the
 * 10 hand-researched iconic entries overlaid on top.
 */
export const SPECIFICS: Record<string, Partial<DossierSections>> = {
  ...SPECIFICS_398,
  ...CURATED_ICONIC,
};

export interface DossierSections {
  designNotes: string;
  operationsDetail: string;
  records: string;
}

export interface ResearchDossier extends DossierSections {
  id: string;
  name: string;
  year: number;
  maker: string;
  /** Structurally what the aircraft is made of / how it is built. */
  structure: string;
  /** How the aircraft is flown and operated. */
  operations: string;
  /** Flight dynamics, handling and stability. */
  handling: string;
  /** Lift / thrust mechanism. */
  mechanism: string;
  /** Powerplant summary. */
  power: string;
  /** Systems fit. */
  systems: string[];
  /** Capabilities and roles. */
  abilities: string[];
  /** Barriers and operational limits. */
  barriers: string[];
  /** Period technology context. */
  eraContext: EraTech;
  /** Key physics numbers. */
  performance: {
    massKg: number;
    wingAreaM2: number;
    thrustN: number;
    stallKt: number;
    cruiseKt: number;
    vneKt: number;
  };
  /** Registry milestone. */
  milestone: string;
}

function eraKey(year: number): string {
  if (year <= 1918) return 'pioneer';
  if (year <= 1939) return 'interwar';
  if (year <= 1945) return 'ww2';
  if (year <= 1959) return 'postwar';
  if (year <= 1979) return 'jetAge';
  if (year >= 2020) return 'nextGen';
  return 'modern';
}

/** Build the full research dossier for one registry aircraft. */
export function buildDossier(t: RegistryTuple, derived: DerivedAircraft): ResearchDossier {
  const [year, name, type, origin, milestone] = t;
  const { profile } = archetypeFor(type);
  const ep = ERA_TECH[eraKey(year)];
  const spec = SPECIFICS[derived.record.id] ?? {};
  const a: Archetype = profile;

  return {
    id: derived.record.id,
    name,
    year,
    maker: origin,
    structure: `${a.structure} Era context: ${ep.materials}`,
    operations: `${a.operations} Navigation: ${ep.navigation}.`,
    handling: a.handling,
    mechanism: a.mechanism,
    power: `${ep.propulsion} Engine layout: ${a.abilities.find((x) => /engine|motor|power/i.test(x)) ?? derived.record.systems.find((s) => /engine|motor|radial|jet|prop/i.test(s)) ?? 'as listed in systems'}.`,
    systems: [...new Set([...a.systems, ...ep.defaultSystems, ...derived.record.systems])],
    abilities: [...new Set([...a.abilities, ...derived.record.abilities])],
    barriers: [...new Set([...a.limits, ...ep.defaultBarriers, ...derived.record.abilities.filter((x) => /limit|weather|range/i.test(x))])],
    eraContext: ep,
    performance: {
      massKg: derived.physics.massKg,
      wingAreaM2: derived.physics.wingAreaM2,
      thrustN: derived.physics.thrustN,
      stallKt: derived.physics.stallKt,
      cruiseKt: derived.physics.cruiseKt,
      vneKt: derived.physics.neverExceedKt,
    },
    milestone,
    designNotes: spec.designNotes ?? a.structure,
    operationsDetail: spec.operationsDetail ?? a.operations,
    records: spec.records ?? milestone,
  };
}
