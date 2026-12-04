/**
 * Robust parser for the 398-entry registry. Handles:
 *  - wrapped lines (continuations joined to the previous data line)
 *  - two origin formats: bare "USA" and parenthesized "(UK)"
 *  - model / type / maker splitting via a broad type vocabulary
 */
import { readFileSync, writeFileSync } from 'node:fs';

const text = readFileSync('C:\\Users\\USER\\aircraft\\global-aircraft-registry-complete.txt', 'utf8');
const MONTHS = new Set(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']);

const COUNTRY_WORDS = 'USA|USSR|UK|France|Germany|Italy|Russia|Japan|Canada|Brazil|Romania|Netherlands|Spain|Sweden|Switzerland|Poland|Czechoslovakia|Austria|Belgium|China|Europe|International|Australia|India|Israel|South Africa|Argentina|Finland|Norway|Denmark|Greece|Turkey|Mexico|Chile|Portugal|Ireland|Hungary|Yugoslavia|South Korea|New Zealand|Ukraine|FR/DE|US/IT|US/CA/KR|FR|DE|SE|IT|US|CA|KR|UA';
const ParenCountry = new RegExp(`\\((${COUNTRY_WORDS})\\)`);
const BareCountry = new RegExp(`\\b(${COUNTRY_WORDS})\\b`);

// Broad type vocabulary (longest first).
const TYPES = [
  'Quad-Rotor Experimental','Twin-Rotor Helicopter','Tandem-Rotor Helicopter','Single-Main-Tail-Rotor Helicopter',
  'Powered Canard Biplane','Powered Biplane','Powered Monoplane',
  'Rigid Dirigible Airship','Semi-Rigid Airship','Non-Rigid Airship','Tetrahedral Glider/Kite',
  'Long-Range Monoplane','High-Wing Monoplane','Low-Wing Monoplane','Cantilever High-Wing',
  'Carrier-Capable Fighter','Long-Range Escort Fighter','Pressurized Heavy Bomber','Strategic Heavy Bomber',
  '4-Engine Heavy Bomber','Twin-Engine Heavy Bomber','Giant Multi-Engine Bomber','Heavy Military Transport',
  'Experimental Turbojet','Twin-Jet Fighter-Bomber','Supersonic Rocket Plane','Mach 3.2+ Recon Jet',
  'Commercial Jet Airliner','Rear-Engine Jet Airliner','Pressurized 4-Eng Airliner','Turboprop Airliner',
  'Transoceanic Flying Boat','4-Engine Flying Boat','Corrugated Metal Airliner','Trimotor All-Metal Airliner',
  'Twin-Engine Airliner','Wide-Body Quadjet','Twin-Engine Widebody','Folding-Wingtip Widebody',
  'Narrow-Body Twinjet','Fly-By-Wire Narrowbody','Composite Twin Widebody','Composite Long-Haul Twin',
  'Double-Deck Superjumbo','5th-Gen Stealth Fighter','Multirole Stealth Fighter','Stealth Flying Wing',
  'Military Tiltrotor','6th-Gen Stealth Bomber','Civil Supersonic Testbed','Quiet Supersonic',
  'Electric VTOL','Biplane Flying Boat Airliner','Biplane Flying Boat','Pusher Biplane','Tractor Biplane',
  'Canard Biplane','Canard Monoplane','Tractor Monoplane','Sesquiplane Fighter','Sesquiplane Scout',
  'Triplane Fighter','Single-Seat Biplane Fighter','Single-Seat Biplane Scout','Two-Seat Tractor Biplane',
  'Two-Seat Biplane','Cantilever Fighter','All-Metal Pursuit Fighter','Elliptical-Wing Fighter',
  'Inline Fighter','Synchronized-Gun Monoplane','Pusher Fighter','Parasol Fighter','Monoplane Bomber',
  'Airliner/Medium Bomber','14-Seat Twin Transport','Cabin Airliner','Cabin Touring Monoplane',
  'Enclosed Monoplane','Racing Monoplane','Twin Long-Range Racer','Ultralight Monoplane',
  'Canard Floatplane','Floatplane','Autogyro','Glider/Kite','High-Altitude Recon','Strategic Jet Bomber',
  'Medium Bomber','Fighter-Bomber','Interceptor','Carrier Fighter','Scout','Trainer','Mailplane','Racer',
  'Airliner','Transport','Biplane','Monoplane','Fighter','Bomber','Helicopter','Seaplane','UAV','Drone',
  'Supersonic Airliner','Widebody','Airship','Glider','Amphibian','VTOL','Experimental','Record Plane',
  'Transonic Jet Fighter','Jet Fighter','Jet Airliner','Jet Bomber','Turboprop Airlifter','STOL Utility Bush Plane',
  'Utility / ASW Helicopter','Turbine Utility Helicopter','Turbine Light Helicopter','Utility Helicopter',
  'General Aviation / Trainer','Twin-Engine GA','Short-Haul Airliner','Piston Airliner','Prototype Jet / Tanker',
  'Regional Jet','Business Jet','Airlifter','Recon','Observations','Sport Plane','Racing Aircraft',
].sort((a, b) => b.length - a.length);

// 1. Join wrapped lines into logical records.
const logical = [];
for (const raw of text.split('\n')) {
  const line = raw.trim().replace(/\s{2,}/g, ' ');
  if (!line) continue;
  if (/^={3,} PAGE BREAK/.test(line) || /^Page \d+ of/.test(line)) continue;
  if (/^\d{4}\s/.test(line) && !/^\d{4}\s+\(\d+\)/.test(line)) {
    logical.push(line);
  } else if (logical.length > 0 && !/^Era |^Year \/ Date|^Pg \d+|^COMPLETE|^Comprehensive|^1903|^All |^35 |^105 |^One |^Canard |^Page /.test(line)) {
    logical[logical.length - 1] += ' ' + line;
  }
}

const results = [];
const failures = [];
for (const line of logical) {
  const year = parseInt(line.slice(0, 4), 10);
  let rest = line.slice(4).trim();
  const f = rest.split(/\s+/)[0];
  if (MONTHS.has(f)) { rest = rest.slice(f.length).trim(); const s = rest.split(/\s+/)[0]; if (/^\d{1,2}$/.test(s)) rest = rest.slice(s.length).trim(); }

  // Origin: prefer parenthesized.
  let origin, oIdx, oLen;
  const pm = rest.match(ParenCountry);
  if (pm && pm.index > 0) { origin = pm[1]; oIdx = pm.index; oLen = pm[0].length; }
  else {
    const bm = rest.match(BareCountry);
    if (!bm || bm.index <= 0) { failures.push(line); continue; }
    origin = bm[1]; oIdx = bm.index; oLen = bm[0].length;
  }

  const before = rest.slice(0, oIdx).trim();
  const milestone = rest.slice(oIdx + oLen).trim().replace(/^[\s–—-]+/, '');

  // Find type: LONGEST vocabulary phrase in `before` (avoids "Biplane" beating
  // "Powered Canard Biplane" just because it starts later).
  let type = null, tIdx = -1, tLen = 0;
  const lower = before.toLowerCase();
  for (const t of TYPES) {
    const idx = lower.indexOf(t.toLowerCase());
    if (idx >= 0 && t.length > tLen) { tIdx = idx; tLen = t.length; type = t; }
  }
  let name, maker = '';
  if (type) {
    name = before.slice(0, tIdx).trim();
    maker = before.slice(tIdx + type.length).trim();
  } else {
    name = before;
    type = 'Airplane';
  }
  if (!name) { name = before; }
  results.push([year, name, type || 'Airplane', origin, milestone]);
}

writeFileSync('C:\\Users\\USER\\aircraft\\scripts\\parsed-registry.json', JSON.stringify(results, null, 2), 'utf8');
// Manually add the 3 entries whose origin field is a maker name with no country token.
const manual = [
  [1991, 'Boeing C-17 Globemaster III', 'Strategic Airlifter', 'USA', '4-engine transport carrying heavy cargo into short austere strips.'],
  [1995, 'Learjet 45', 'Business Jet', 'USA', 'First clean-sheet Learjet since Model 23, built to FAR Part 25.'],
  [2013, 'Airbus A220 (CS100)', 'Narrowbody Airliner', 'Europe', 'Clean-sheet geared-turbofan single-aisle jetliner.'],
];
for (const m of manual) if (!results.some(r => r[1] === m[1])) results.push(m);
results.sort((a, b) => a[0] - b[0]);
writeFileSync('C:\\Users\\USER\\aircraft\\scripts\\parsed-registry.json', JSON.stringify(results, null, 2), 'utf8');
console.log('Parsed:', results.length);
console.log('Failures:', failures.length);
if (failures.length) console.log(failures.slice(0, 10).join('\n'));
console.log('Sample:', JSON.stringify(results.slice(0, 3)));
console.log('Sample late:', JSON.stringify(results.find(r => r[0] === 1952)));
