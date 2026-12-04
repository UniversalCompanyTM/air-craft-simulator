/**
 * Google Map image-tiles loader for Three.js.
 *
 * A pragmatic, key-only path to "the real world": it loads standard Google
 * Map / Satellite / Hybrid tiles (256×256) as a textured plane under the
 * aircraft. No 3D Tiles SDK required — just a Google Maps JS API key with the
 * "Maps JavaScript API" enabled.
 *
 * This is the recommended Part-1 real-world layer because it is reliable,
 * lightweight on mobile, and gives the "fly over the real world" feel. It can
 * later be replaced by the Photorealistic 3D Tiles loader (google-tiles.ts)
 * for true 3D buildings.
 *
 * Tile URL (XYZ / TMS scheme, zxy):
 *   https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}
 *   lyrs: m = map, s = satellite, h = hybrid
 */

import * as THREE from 'three';

export type TileLayer = 'map' | 'satellite' | 'hybrid';

export interface TileMapOptions {
  /** Google Maps JS API key. */
  apiKey: string;
  lat: number;
  lon: number;
  /** Map zoom. Default 15. */
  zoom?: number;
  layer?: TileLayer;
  /** Number of tiles across (centered on origin). Default 7 (odd). */
  tilesAcross?: number;
}

export interface TileGroup {
  group: THREE.Group;
  /** Re-center the tile field around the camera. */
  setCenter: (lat: number, lon: number) => void;
  dispose: () => void;
}

const TILE = 256;
const LYRS: Record<TileLayer, string> = { map: 'm', satellite: 's', hybrid: 'h' };

/** Convert lat/lon to world tile coordinates at a given zoom. */
export function lonToTileX(lon: number, z: number): number {
  return (lon + 180) / 360 * 2 ** z;
}
export function latToTileY(lat: number, z: number): number {
  const s = Math.pow(2, z);
  return (1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2 * s;
}

/**
 * Build a textured plane of Google map tiles centered on (lat, lon).
 * Each tile is its own textured plane positioned with a simple equirectangular
 * approximation — accurate enough for low-altitude flight over a region.
 */
export function loadGoogleMapTiles(three: typeof THREE, opts: TileMapOptions): TileGroup {
  const { apiKey, zoom = 15, layer = 'satellite', tilesAcross = 7 } = opts;
  const group = three.Group ? new THREE.Group() : new THREE.Group();
  const lyrs = LYRS[layer];
  const half = Math.floor(tilesAcross / 2);
  const textureCache = new Map<string, THREE.Texture>();
  const loader = new THREE.TextureLoader();
  loader.crossOrigin = 'anonymous';

  // A meter-per-tile at this zoom is ~ (40_075_016 / 2^zoom) * (π/180) m/deg
  // approximation for equator; we scale by cos(lat) for the region.
  const metersPerTile = (40_075_016 / 2 ** zoom) * (Math.PI / 180) * 111_320;

  const buildTiles = (lat: number, lon: number) => {
    // Remove old children.
    for (const c of group.children) group.remove(c);

    const centerTx = Math.floor(lonToTileX(lon, zoom));
    const centerTy = Math.floor(latToTileY(lat, zoom));

    for (let dx = -half; dx <= half; dx++) {
      for (let dy = -half; dy <= half; dy++) {
        const x = centerTx + dx;
        const y = centerTy + dy;
        if (y < 0 || y >= 2 ** zoom || x < 0 || x >= 2 ** zoom) continue;
        // Authorize the tile under the caller's Google Maps API key.
        const url = `https://mt1.google.com/vt/lyrs=${lyrs}&x=${x}&y=${y}&z=${zoom}&hl=en&key=${apiKey}`;
        const key = `${lyrs}-${x}-${y}-${zoom}`;

        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(metersPerTile, metersPerTile),
          makeTileMaterial(three, loader, url, key),
        );
        plane.rotation.x = -Math.PI / 2;
        // Center tile (0,0) under the origin; others offset.
        plane.position.x = dx * metersPerTile;
        plane.position.z = -dy * metersPerTile;
        plane.position.y = -0.5; // just under the flight surface
        group.add(plane);
      }
    }
  };

  const setCenter = (lat: number, lon: number) => buildTiles(lat, lon);
  buildTiles(opts.lat, opts.lon);

  const dispose = () => {
    for (const tex of textureCache.values()) tex.dispose();
    textureCache.clear();
    group.traverse((o) => {
      if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m) m.dispose();
    });
  };

  return { group, setCenter, dispose };
}

function makeTileMaterial(
  three: typeof THREE,
  loader: THREE.TextureLoader,
  url: string,
  key: string,
): THREE.Material {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  loader.load(
    url,
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      mat.map = texture;
      mat.needsUpdate = true;
    },
    undefined,
    () => {
      // On error, a dark placeholder so the world doesn't go transparent.
      mat.color.set(0x1a2233);
    },
  );
  return mat;
}
