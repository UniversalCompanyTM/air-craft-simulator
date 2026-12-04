/**
 * Parametric 3D aircraft builder.
 *
 * Generates a Three.js Group representing any aircraft from the registry's
 * ModelDescriptor. Rather than shipping thousands of unique GLTF files, each
 * architecture is built procedurally from primitives at runtime, scaled by the
 * aircraft's real dimensions. This makes all ~123 registry aircraft genuinely
 * 3D and visually distinct without a massive asset pipeline.
 *
 * Later, unique high-detail GLTF models can replace any generated model by id.
 */

import * as THREE from 'three';
import type { ModelDescriptor } from '@aircraft/registry';

const bodyMat = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.25 });
const wingMat = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide });
const glassMat = () => new THREE.MeshStandardMaterial({ color: 0x203040, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.7 });

/** Create a box mesh with given size at position. */
const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** Create a tapered wing (trapezoid) as an extruded shape. */
function makeWing(span: number, chordRoot: number, chordTip: number, mat: THREE.Material, sweep = 0): THREE.Mesh {
  const half = span / 2;
  const shape = new THREE.Shape();
  shape.moveTo(0, -chordRoot / 2);
  shape.lineTo(half, -chordTip / 2 + sweep);
  shape.lineTo(half, chordTip / 2 + sweep);
  shape.lineTo(0, chordRoot / 2);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

/**
 * Build a 3D aircraft model from a registry descriptor.
 * Coordinate frame: +x = right wing, +y = up, +z = forward (nose).
 */
export function buildAircraftModel(desc: ModelDescriptor): THREE.Group {
  const group = new THREE.Group();
  const S = desc.spanM;
  const L = desc.lengthM;
  const H = desc.heightM;
  const scale = Math.min(1, 30 / Math.max(S, L)); // keep models in a reasonable render range
  const span = S * scale;
  const len = L * scale;
  const height = H * scale;

  const isRotor = ['single-main-tail-rotor', 'coaxial', 'tandem-rotor', 'synchropter', 'evtol'].includes(desc.kind);
  const isAirship = desc.kind === 'flying-boat' && /dirigible|airship/i.test(String(desc.kind));
  const isFlyingWing = desc.kind === 'flying-wing' || desc.kind === 'blended-wing-body';
  const isDelta = desc.kind === 'supersonic-delta' || desc.kind === 'lifting-body';

  // ---- Lighter-than-air: elongated ellipsoid envelope + gondola ----
  if (isAirship) {
    const env = new THREE.Mesh(
      new THREE.SphereGeometry(len * 0.5, 24, 16),
      bodyMat(0x9aa7b8),
    );
    env.scale.set(1, 0.35, 2.2);
    group.add(env);
    group.add(box(len * 0.25, height * 0.4, len * 0.18, bodyMat(0x39485c), 0, -len * 0.22, 0));
    return group;
  }

  // ---- Rotorcraft: fuselage + rotor disc(s) ----
  if (isRotor) {
    const body = box(len * 0.12, height * 0.5, len * 0.7, bodyMat(0xd7e2ef), 0, 0, 0);
    group.add(body);
    const rotorMast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, height * 0.4, 8), bodyMat(0x445));
    rotorMast.position.set(0, height * 0.45, 0);
    group.add(rotorMast);
    const blade = (x: number, z: number, rot: number) => {
      const b = box(span * 1.1, 0.03, len * 0.05, bodyMat(0x2a3441), x, height * 0.6, z);
      b.rotation.y = rot;
      return b;
    };
    group.add(blade(0, 0, 0));
    group.add(blade(0, 0, Math.PI / 2));
    if (desc.kind === 'tandem-rotor') {
      group.add(blade(0, len * 0.35, 0));
      group.add(blade(0, len * 0.35, Math.PI / 2));
    }
    if (desc.kind === 'evtol') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, height * 0.2, 6), bodyMat(0x333));
        r.position.set(sx * span * 0.45, height * 0.3, sz * len * 0.35);
        group.add(r);
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(span * 0.16, span * 0.16, 0.02, 16), wingMat(0x445566));
        disc.position.set(sx * span * 0.45, height * 0.42, sz * len * 0.35);
        group.add(disc);
      }
    } else {
      // tail rotor
      const tail = box(0.04, 0.04, len * 0.35, bodyMat(0xccd), 0, height * 0.1, -len * 0.45);
      group.add(tail);
      group.add(box(span * 0.25, 0.03, 0.03, bodyMat(0x2a3441), span * 0.02, height * 0.18, -len * 0.6));
    }
    group.add(box(len * 0.08, height * 0.25, len * 0.2, glassMat(), 0, height * 0.12, len * 0.28));
    return group;
  }

  // ---- Rocket / lifting body: slim fuselage + small fins ----
  if (desc.kind === 'rocket') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(len * 0.04, len * 0.06, len, 12), bodyMat(0xe8eef5));
    body.rotation.x = Math.PI / 2;
    group.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(len * 0.04, len * 0.15, 12), bodyMat(0xdd2222));
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = len * 0.55;
    group.add(nose);
    for (const r of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
      const fin = box(len * 0.02, span * 0.18, len * 0.15, bodyMat(0xcc4444), Math.sin(r) * len * 0.05, Math.cos(r) * len * 0.05, -len * 0.4);
      fin.rotation.z = r;
      group.add(fin);
    }
    return group;
  }

  // ---- Flying wing / delta: no fuselage, blended wing ----
  if (isFlyingWing || isDelta) {
    const sweep = isDelta ? span * 0.25 : span * 0.1;
    const wing = makeWing(span, len * 0.45, len * 0.08, wingMat(0x8e99a8), sweep);
    wing.position.z = 0;
    group.add(wing);
    if (!isFlyingWing) {
      group.add(box(len * 0.1, height * 0.3, len * 0.6, bodyMat(0x99a4b3), 0, 0, 0));
      group.add(box(len * 0.1, height * 0.2, len * 0.18, glassMat(), 0, height * 0.15, len * 0.25));
    } else {
      group.add(box(len * 0.2, height * 0.12, len * 0.25, glassMat(), 0, height * 0.05, len * 0.05));
    }
    return group;
  }

  // ---- Conventional / biplane / triplane / monoplane ----
  const wingCount = desc.wingCount;
  const fusColor = 0xd9e3f0;
  const wingColor = 0xe8eef7;

  // Fuselage
  const body = box(len * 0.1, height * 0.28, len * 0.85, bodyMat(fusColor), 0, 0, 0);
  // Smooth it a bit with a nose cone.
  const nose = new THREE.Mesh(new THREE.ConeGeometry(len * 0.05, len * 0.18, 10), bodyMat(fusColor));
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = len * 0.5;
  group.add(body, nose);

  // Wings (stacked for bi/triplane)
  const wingChord = len * 0.22;
  for (let w = 0; w < wingCount; w++) {
    const y = wingCount === 1 ? height * 0.12 : (w - (wingCount - 1) / 2) * height * 0.34 + height * 0.1;
    const chord = wingCount > 1 ? wingChord * 0.9 : wingChord;
    const wing = makeWing(span, chord, chord * 0.5, wingMat(wingColor));
    wing.position.set(0, y, 0);
    group.add(wing);
    // Struts between stacked wings
    if (w < wingCount - 1) {
      for (const sx of [-1, 1]) {
        group.add(box(0.04, height * 0.34, 0.04, bodyMat(0x888), sx * span * 0.28, y + height * 0.17, 0));
      }
    }
  }

  // Tailplane
  const tail = makeWing(span * 0.3, len * 0.12, len * 0.06, wingMat(wingColor));
  tail.position.set(0, height * 0.05, -len * 0.42);
  group.add(tail);
  const fin = box(len * 0.02, height * 0.3, len * 0.16, wingMat(wingColor), 0, height * 0.2, -len * 0.44);
  group.add(fin);

  // Canard (for early canard types) — small forward wing
  if (desc.kind === 'lifting-body') {
    const canard = makeWing(span * 0.3, len * 0.1, len * 0.05, wingMat(wingColor));
    canard.position.set(0, height * 0.1, len * 0.33);
    group.add(canard);
  }

  // Engines + propellers
  const engineCount = desc.engineCount;
  const propMat = bodyMat(0x333);
  for (let e = 0; e < engineCount; e++) {
    const x = engineCount === 1 ? 0 : (e - (engineCount - 1) / 2) * span * 0.22;
    const nac = box(len * 0.06, height * 0.12, len * 0.13, bodyMat(0x99a), x, height * 0.02, len * (desc.wheels ? 0.2 : 0.1));
    group.add(nac);
    const prop = box(0.04, len * 0.16, 0.03, propMat, x, height * 0.02, len * 0.3);
    group.add(prop);
  }

  // Cockpit glass
  group.add(box(len * 0.09, height * 0.18, len * 0.2, glassMat(), 0, height * 0.18, len * 0.12));

  // Landing gear / hull
  if (desc.hull) {
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(len * 0.08, len * 0.5, 4, 8), bodyMat(0x66788a));
    hull.rotation.x = Math.PI / 2;
    hull.position.y = -height * 0.25;
    group.add(hull);
  } else if (desc.wheels) {
    for (const sx of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.1, height * 0.1, 0.05, 12), bodyMat(0x1a1a1a));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx * len * 0.06, -height * 0.3, len * 0.1);
      group.add(wheel);
    }
  }

  return group;
}

/** Dispose all geometries/materials in a generated aircraft model. */
export function disposeModel(group: THREE.Group) {
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
  });
}
