/**
 * Terrain configuration for the web app.
 *
 * Reads the Google Maps key from the environment (VITE_GOOGLE_MAPS_API_KEY).
 * When a key is present, the renderer streams real-world Google Map tiles
 * ("the real world" layer). Without a key, it falls back to procedural
 * elevation terrain so the sim still runs offline.
 */

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

export const hasGoogleMapsKey = Boolean(GOOGLE_MAPS_KEY && !GOOGLE_MAPS_KEY.startsWith('REPLACE_'));

export interface TerrainConfig {
  mode: 'google-tiles' | 'procedural';
  googleMapsKey: string;
  /** Region to seed the terrain around (New York metro by default). */
  center: { lat: number; lon: number };
  zoom: number;
}

export const TERRAIN_CONFIG: TerrainConfig = {
  mode: hasGoogleMapsKey ? 'google-tiles' : 'procedural',
  googleMapsKey: GOOGLE_MAPS_KEY,
  // Default to the New York metro (JFK area).
  center: { lat: 40.7, lon: -73.7 },
  zoom: 14,
};
