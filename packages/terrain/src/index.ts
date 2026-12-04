/**
 * @aircraft/terrain — real-world terrain streaming for Air Craft.
 *
 * Exposes a common `TerrainLayer` contract so the renderer can use either:
 *   - Google Map image-tiles (needs a Maps key) → `createTileTerrain`
 *   - Google Photorealistic 3D Tiles (needs a Maps key) → `create3DTiles`
 *   - Procedural elevation heightfield (no key) → `createProceduralTerrain`
 *
 * All return a group you add to the scene and a height sampler for collisions.
 */

import * as THREE from 'three';
import { generateTerrain, type TerrainOptions } from './procedural';
import { loadGoogleMapTiles, type TileMapOptions } from './google-map-tiles';
import { loadGoogleTiles } from './google-tiles';

export * from './procedural';
export * from './google-map-tiles';
export * from './google-tiles';

export interface TerrainLayer {
  /** Three.js group to add to the scene. */
  group: THREE.Group;
  /** Update the layer to follow the camera. */
  update: (lat: number, lon: number, altMeters: number) => void;
  /** Height (m) of the ground at a lat/lon, or null if the layer has no data
   *  there (caller should fall back to the flight model's ground floor). */
  heightAt: (lat: number, lon: number) => number | null;
  dispose: () => void;
}

export function createProceduralTerrain(opts: TerrainOptions): TerrainLayer {
  const { mesh, heightAt, dispose } = generateTerrain(opts);
  const group = new THREE.Group();
  group.add(mesh);
  group.position.y = 0;
  return {
    group,
    update: () => {
      /* Procedural patch is static; nothing to stream. */
    },
    heightAt,
    dispose,
  };
}

export function createTileTerrain(three: typeof THREE, opts: TileMapOptions): TerrainLayer {
  const { group, setCenter, dispose } = loadGoogleMapTiles(three, opts);
  return {
    group,
    update: (lat, lon) => setCenter(lat, lon),
    heightAt: () => null, // tile imagery is flat; collisions use flight-model ground floor
    dispose,
  };
}

/** Asynchronous: 3D Tiles streams in the background. Resolve when the group
 *  is attached to the scene. */
export async function create3DTiles(
  three: typeof THREE,
  opts: Parameters<typeof loadGoogleTiles>[1],
): Promise<TerrainLayer> {
  const r = await loadGoogleTiles(three, opts);
  return {
    group: r.group,
    update: r.update,
    heightAt: () => null,
    dispose: r.dispose,
  };
}
