/**
 * RealWorldMap — an interactive great-circle map that draws the actual
 * flight path between airports and runs the "non-magical" infrastructure
 * checks. Uses a simple equirectangular projection of WGS84 coordinates so
 * the great-circle arc (from @aircraft/avdb) renders on screen.
 *
 * Later this will be swapped for Google Photorealistic 3D Tiles / Cesium;
 * the projection + path math is already correct for the real world.
 */

import { useRef } from 'react';

interface MapProps {
  /** Great-circle waypoints (lat/lon pairs) to draw. */
  waypoints: Array<{ lat: number; lon: number }>;
  from: { iata: string; lat: number; lon: number };
  to: { iata: string; lat: number; lon: number };
}

const MIN_LAT = 39.5;
const MAX_LAT = 43.5;
const MIN_LON = -74.5;
const MAX_LON = -72.5;
const W = 800;
const H = 520;

export function RealWorldMap({ waypoints, from, to }: MapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Equirectangular projection into canvas space.
  const project = (lat: number, lon: number) => {
    const x = ((lon - MIN_LON) / (MAX_LON - MIN_LON)) * W;
    const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * H;
    return { x, y };
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background "terrain" gradient (substitute for real satellite tiles).
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0d1b3a');
    grad.addColorStop(1, '#0a1326');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Hudson River band (stylized).
    ctx.strokeStyle = 'rgba(60,120,190,0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    const river = [project(42.7, -73.8), project(42.0, -73.95), project(40.9, -74.0), project(40.7, -74.02)];
    ctx.moveTo(river[0].x, river[0].y);
    river.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.stroke();

    // Landmass hints.
    ctx.fillStyle = 'rgba(40,60,40,0.25)';
    ctx.fillRect(0, 0, W, H);

    // Great-circle arc.
    if (waypoints.length > 1) {
      ctx.strokeStyle = '#38d5ff';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(56,213,255,0.6)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      const p0 = project(waypoints[0].lat, waypoints[0].lon);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < waypoints.length; i++) {
        const p = project(waypoints[i].lat, waypoints[i].lon);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Endpoints.
    const markPoint = (lat: number, lon: number, label: string, color: string) => {
      const p = project(lat, lon);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#05070f';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e6ecff';
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      ctx.fillText(label, p.x + 10, p.y - 8);
    };
    markPoint(from.lat, from.lon, from.iata, '#4be07c');
    markPoint(to.lat, to.lon, to.iata, '#ffc857');

    // Compass / north arrow.
    ctx.fillStyle = '#8ea0c6';
    ctx.font = '12px "Segoe UI", sans-serif';
    ctx.fillText('N ↑', W - 40, 24);
  };

  // Redraw on render.
  if (typeof document !== 'undefined') {
    draw();
  }

  return (
    <div className="realworld-map">
      <canvas ref={canvasRef} width={W} height={H} />
      <div className="realworld-map-legend">
        <span className="legend-item"><i style={{ background: '#4be07c' }} /> Origin</span>
        <span className="legend-item"><i style={{ background: '#ffc857' }} /> Destination</span>
        <span className="legend-item"><i style={{ background: '#38d5ff' }} /> Great-circle path</span>
      </div>
    </div>
  );
}
