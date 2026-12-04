/**
 * Google Photorealistic 3D Tiles adapter for Air Craft.
 *
 * This is the *upgrade path* for the tile imagery in `google-map-tiles.ts`.
 * Photorealistic 3D Tiles gives true 3D buildings and terrain (the "RAGE"
 * world), but requires the `@googlep/photorealistic-3d-tiles` renderer to be
 * added to the project.
 *
 * We define a minimal adapter contract here so the rest of the codebase and
 * the renderer don't depend on a specific SDK version. When you add the
 * official renderer, implement `TilesRendererAdapter` and register it with
 * `setTilesRendererAdapter`. Until then, `create3DTiles` returns a
 * placeholder that the app can detect and fall back to procedural terrain.
 */

import * as THREE from 'three';

export interface TilesOptions {
  /** Google Maps API key with Photorealistic 3D Tiles enabled. */
  apiKey: string;
  lat: number;
  lon: number;
  altMeters: number;
  /** Max concurrent tile meshes (lower on mobile). */
  maxMeshes?: number;
  quality?: 'low' | 'medium' | 'high';
}

/** Implemented by the real Photorealistic 3D Tiles renderer. */
export interface TilesRendererAdapter {
  init(three: typeof THREE, opts: TilesOptions): Promise<{
    group: THREE.Group;
    updateCamera: (lat: number, lon: number, altMeters: number) => void;
    dispose: () => void;
  }>;
}

let adapter: TilesRendererAdapter | null = null;

/** Register the concrete 3D Tiles renderer (the official SDK adapter). */
export function setTilesRendererAdapter(a: TilesRendererAdapter): void {
  adapter = a;
}

export const hasTilesAdapter = (): boolean => adapter !== null;

export interface LoadedTiles {
  group: THREE.Group;
  update: (lat: number, lon: number, altMeters: number) => void;
  dispose: () => void;
}

export async function loadGoogleTiles(
  three: typeof THREE,
  opts: TilesOptions,
): Promise<LoadedTiles> {
  if (!adapter) {
    throw new Error(
      'Photorealistic 3D Tiles adapter not registered. Add the official renderer and call setTilesRendererAdapter, or use procedural terrain.',
    );
  }
  const built = await adapter.init(three, opts);
  return {
    group: built.group,
    update: built.updateCamera,
    dispose: built.dispose,
  };
}
