import { describe, it, expect } from 'vitest';
import { generateTerrain, LON_DEG_TO_M, LAT_DEG_TO_M } from '../src/procedural';
import { lonToTileX, latToTileY } from '../src/google-map-tiles';

describe('Procedural terrain', () => {
  it('is deterministic for the same lat/lon', () => {
    const a = generateTerrain({ lat: 40.7, lon: -73.7 });
    const b = generateTerrain({ lat: 40.7, lon: -73.7 });
    // Same seed → same height samples.
    expect(a.heightAt(40.7, -73.7)).toBeCloseTo(b.heightAt(40.7, -73.7) ?? 0, 3);
    a.dispose();
    b.dispose();
  });

  it('samples finite heights inside the patch', () => {
    const t = generateTerrain({ lat: 40.7, lon: -73.7, sizeMeters: 8000 });
    const h = t.heightAt(40.7, -73.7);
    expect(h).not.toBeNull();
    expect(Number.isFinite(h!)).toBe(true);
    expect(h!).toBeGreaterThanOrEqual(0);
    t.dispose();
  });

  it('returns null far outside the patch', () => {
    const t = generateTerrain({ lat: 40.7, lon: -73.7, sizeMeters: 8000 });
    // 1 degree away (~111 km) is far beyond a 8 km patch.
    expect(t.heightAt(41.7, -73.7)).toBeNull();
    t.dispose();
  });

  it('degree-to-meter constants are sane', () => {
    expect(LON_DEG_TO_M).toBeGreaterThanOrEqual(110_000);
    expect(LAT_DEG_TO_M).toBeGreaterThanOrEqual(110_000);
  });
});

describe('Google map tile coordinate math', () => {
  it('maps the equator/prime-meridian to the tile center at z=0', () => {
    // At z=0 the world is one 360° tile (0,0).
    expect(lonToTileX(0, 0)).toBeCloseTo(0.5, 5);
    expect(latToTileY(0, 0)).toBeCloseTo(0.5, 3);
  });

  it('higher zoom increases tile resolution', () => {
    const xLow = lonToTileX(-73.7, 10);
    const xHigh = lonToTileX(-73.7, 14);
    // A 4-level zoom increase should multiply tile x by ~16.
    expect(xHigh).toBeCloseTo(xLow * 16, -3);
  });
});
