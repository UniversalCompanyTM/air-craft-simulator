/**
 * High-detail "hero" 3D models for the most iconic aircraft.
 *
 * These are richer, aircraft-specific procedural builds (not generic class
 * models): distinctive wings, engine nacelles, canopy/framing, tail layout,
 * landing gear and propeller details. Each hero aircraft has its own builder.
 * They can later be replaced by unique GLTF assets by id without changing callers.
 */

import * as THREE from 'three';

const mat = (color: number, metalness = 0.3, roughness = 0.6) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });
const glass = () => new THREE.MeshStandardMaterial({
  color: 0x1b2b3a, metalness: 0.7, roughness: 0.08, transparent: true, opacity: 0.75,
});
const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  return o;
};
const cyl = (rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 12), m);
  o.position.set(x, y, z);
  return o;
};

/** Sleek tapered wing with sweep. */
function wing(span: number, root: number, tip: number, sweep: number, m: THREE.Material, dihedral = 0): THREE.Group {
  const g = new THREE.Group();
  const half = span / 2;
  const s = new THREE.Shape();
  s.moveTo(0, -root / 2);
  s.lineTo(half, -tip / 2 + sweep);
  s.lineTo(half, tip / 2 + sweep);
  s.lineTo(0, root / 2);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const left = new THREE.Mesh(geo, m);
  const right = new THREE.Mesh(geo, m);
  right.scale.x = -1;
  left.rotation.z = dihedral;
  right.rotation.z = -dihedral;
  g.add(left, right);
  return g;
}

/** Detailed propeller with spinner and 3 blades. */
function prop(radius: number, color: number, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.add(cyl(0.03, 0.03, 0.06, mat(color), x, y, z));
  for (let i = 0; i < 3; i++) {
    const b = box(radius, 0.02, radius * 0.12, mat(0x222222), x, y, z);
    b.rotation.z = (i * Math.PI * 2) / 3;
    g.add(b);
  }
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.12, radius * 0.3, 10), mat(color));
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.set(x, y, z + radius * 0.16);
  g.add(spinner);
  return g;
}

/** Tail assembly. */
function tail(span: number, len: number, h: number, m: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const t = wing(span * 0.3, len * 0.14, len * 0.07, 0, m);
  t.position.z = -len * 0.42;
  g.add(t);
  g.add(box(len * 0.02, h * 0.32, len * 0.16, m, 0, h * 0.2, -len * 0.44));
  return g;
}

/** A high-detail hero model, or null if the id has no hero builder. */
export function buildHeroModel(id: string): THREE.Group | null {
  switch (id) {
    // Wright Flyer — canard biplane, twin pusher props, hip-cradle look.
    case 'wright-flyer-i': {
      const g = new THREE.Group();
      const fabric = mat(0xd8d2c4, 0, 0.9), wood = mat(0x8b6b42);
      const span = 12.3, len = 10;
      const w1 = wing(span, 2.2, 2.2, 0, fabric); w1.position.set(0, 0.4, 0);
      const w2 = wing(span, 2.2, 2.2, 0, fabric); w2.position.set(0, 1.7, 0);
      g.add(w1, w2, tail(span, len, 2, fabric));
      for (const sx of [-1, 1]) for (const sz of [-0.8, 0.8]) {
        g.add(box(0.08, 1.3, 0.08, wood, sx * 3, 1.05, sz));
      }
      // canard
      const canard = wing(3.6, 0.9, 0.6, 0, fabric);
      canard.position.set(0, 0.5, 3.6);
      g.add(canard);
      // skids + engine + twin pusher props
      g.add(box(0.1, 0.1, 7, wood, -1, -0.2, 0), box(0.1, 0.1, 7, wood, 1, -0.2, 0));
      g.add(box(0.5, 0.4, 0.8, mat(0x444), 0, 0.3, -0.5));
      g.add(prop(1.0, 0x888, -1.2, 0.3, -1.0), prop(1.0, 0x888, 1.2, 0.3, -1.0));
      return g;
    }
    // Spitfire — elliptical wing, Merlin nose, classic tail.
    case 'supermarine-spitfire': {
      const g = new THREE.Group();
      const body = mat(0x6b7f8c, 0.35, 0.5);
      g.add(cyl(0.45, 0.55, 8, body, 0, 0.3, 0));
      const win = wing(11.2, 2.4, 0.9, 0.2, body, 0.05); g.add(win);
      g.add(tail(11.2, 8, 2.2, body));
      g.add(box(0.5, 0.5, 1.8, glass(), 0, 0.75, 1.6));
      g.add(prop(1.6, 0x333, 0, 0.3, 4.2));
      for (const sx of [-1, 1]) g.add(box(0.08, 0.08, 0.5, mat(0x222), sx * 0.6, -0.5, 1.2));
      return g;
    }
    // B-17 — four radials, heavy fuselage, twin tail.
    case 'boeing-b-17-flying-fortress': {
      const g = new THREE.Group();
      const body = mat(0x9aa6b2), wingM = mat(0xb4bec8);
      g.add(cyl(0.9, 1.1, 20, body, 0, 0, 0));
      const w = wing(31, 5.5, 2.0, 0.6, wingM); g.add(w);
      g.add(tail(31, 20, 4, wingM));
      for (const sx of [-1, 1]) for (const sz of [-2.6, 2.6]) {
        const x = sx * 5.5;
        g.add(cyl(0.7, 0.7, 2.2, mat(0x555), x, 0.2, sz));
        g.add(prop(1.7, 0x999, x, 0.2, sz + 1.3));
      }
      g.add(box(0.9, 0.9, 3, glass(), 0, 0.8, 7));
      return g;
    }
    // SR-71 — long sharp fuselage, delta wing, twin J58 nacelles.
    case 'lockheed-sr-71-blackbird': {
      const g = new THREE.Group();
      const dark = mat(0x222a33, 0.6, 0.35);
      const body = cyl(0.6, 1.1, 32, dark); body.rotation.x = Math.PI / 2; g.add(body);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.6, 6, 12), dark);
      nose.rotation.x = -Math.PI / 2; nose.position.z = 18; g.add(nose);
      const w = wing(16.8, 8, 1.5, 4.2, dark); g.add(w);
      for (const sx of [-1, 1]) g.add(cyl(1.1, 1.3, 12, mat(0x333b44), sx * 3.2, -0.2, 1));
      const fin1 = box(0.15, 2.2, 4, dark, -2.4, 1.2, -8), fin2 = box(0.15, 2.2, 4, dark, 2.4, 1.2, -8);
      g.add(fin1, fin2);
      return g;
    }
    // 747 — hump, four turbofans, wide span.
    case 'boeing-747': {
      const g = new THREE.Group();
      const body = mat(0xdfe6ee), wm = mat(0xe8eef5);
      g.add(cyl(1.8, 2.0, 65, body));
      g.add(box(1.8, 1.2, 12, body, 0, 2.0, 6)); // upper deck hump
      const w = wing(64, 11, 2.6, 5, wm, 0.06); g.add(w);
      g.add(tail(64, 65, 9, wm));
      for (const sx of [-1, 1]) for (const sz of [-6, 3]) {
        const x = sx * 11;
        g.add(cyl(1.5, 1.5, 5, mat(0x99a), x, -1.4, sz));
      }
      g.add(box(2.4, 1.2, 4, glass(), 0, 2.0, 28));
      return g;
    }
    // A380 — double deck, four engines, huge span.
    case 'airbus-a380': {
      const g = new THREE.Group();
      const body = mat(0xe6ecf2), wm = mat(0xf0f4f8);
      g.add(cyl(2.2, 2.4, 70, body));
      g.add(box(2.6, 0.9, 55, body, 0, 2.2, 0)); // full upper deck
      const w = wing(79, 13, 3.0, 6, wm, 0.07); g.add(w);
      g.add(tail(79, 70, 10, wm));
      for (const sx of [-1, 1]) for (const sz of [-7, 4]) g.add(cyl(1.7, 1.7, 5, mat(0x9aa), sx * 13, -1.8, sz));
      return g;
    }
    // B-2 — flying wing, 4 buried engines, W-shape trailing edge.
    case 'northrop-b-2-spirit': {
      const g = new THREE.Group();
      const dark = mat(0x323942, 0.5, 0.5);
      const s = new THREE.Shape();
      s.moveTo(-26, -6); s.lineTo(-10, 10); s.lineTo(10, 10); s.lineTo(26, -6);
      s.lineTo(12, -14); s.lineTo(0, -8); s.lineTo(-12, -14); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      g.add(new THREE.Mesh(geo, dark));
      g.add(box(3, 1.2, 5, glass(), 0, 1.2, 6));
      for (const sx of [-1, 1]) g.add(box(2.4, 0.5, 3, mat(0x222), sx * 7, 0.8, -2));
      return g;
    }
    // X-59 — long quiet nose, delta wing, single engine.
    case 'nasa-x-59-quess': {
      const g = new THREE.Group();
      const body = mat(0xe8ecf0);
      const fuse = cyl(0.6, 0.9, 30, body); fuse.rotation.x = Math.PI / 2; g.add(fuse);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.6, 12, 12), body);
      nose.rotation.x = -Math.PI / 2; nose.position.z = 21; g.add(nose);
      const w = wing(10, 6, 1.2, 3, body); g.add(w);
      g.add(box(0.15, 1.8, 3.5, body, 0, 1.2, -10));
      return g;
    }
    // F-35 — stealth multirole, internal bay, single engine.
    case 'lockheed-martin-f-35a': {
      const g = new THREE.Group();
      const body = mat(0x8d96a3, 0.5, 0.45);
      const fuse = cyl(0.7, 0.9, 15, body); fuse.rotation.x = Math.PI / 2; g.add(fuse);
      const w = wing(10.2, 4.5, 1.2, 2.2, body, 0.05); g.add(w);
      g.add(box(0.15, 1.6, 3, body, 0, 1.0, -6));
      g.add(box(0.7, 0.6, 2.2, glass(), 0, 0.7, 3));
      const nozzle = cyl(0.8, 1.0, 1.5, mat(0x333), 0, 0, -8); nozzle.rotation.x = Math.PI / 2; g.add(nozzle);
      return g;
    }
    default:
      return null;
  }
}

export const HERO_IDS = [
  'wright-flyer-i', 'supermarine-spitfire', 'boeing-b-17-flying-fortress',
  'lockheed-sr-71-blackbird', 'boeing-747', 'airbus-a380',
  'northrop-b-2-spirit', 'nasa-x-59-quess', 'lockheed-martin-f-35a',
];

export const isHeroAircraft = (id: string) => HERO_IDS.includes(id);
