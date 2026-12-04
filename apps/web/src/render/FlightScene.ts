/**
 * Three.js scene renderer for the cockpit view.
 *
 * Renders a simple but clean outdoor scene (sky gradient, ground plane,
 * a procedurally-built aircraft marker, and a runway line) and updates it
 * from the physics telemetry each frame. This is the foundation that will
 * later stream Google Photorealistic 3D Tiles / Cesium terrain.
 */

import * as THREE from 'three';
import type { Telemetry } from '../store/simulation.store';
import { buildAircraftModel, disposeModel } from './AircraftModel';
import type { ModelDescriptor } from '@aircraft/registry';
import {
  createProceduralTerrain,
  createTileTerrain,
  type TerrainLayer,
} from '@aircraft/terrain';
import * as threeNS from 'three';
import { TERRAIN_CONFIG } from '../lib/terrain-config';

export class FlightScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private aircraftGroup: THREE.Group;
  private terrainLayer: TerrainLayer | null = null;
  private rafId = 0;
  private lastTelemetry: Telemetry | null = null;

  constructor(canvas: HTMLCanvasElement, model?: ModelDescriptor) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a1930);
    this.scene.fog = new THREE.Fog(0x0a1930, 400, 6000);

    this.camera = new THREE.PerspectiveCamera(
      70,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      20000,
    );
    // Camera looks forward (+x) in body frame; positioned at the pilot's eye.
    this.camera.position.set(0, 1.6, 0);

    // Lights.
    const sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
    sun.position.set(500, 800, 300);
    sun.castShadow = true;
    this.scene.add(sun);
    this.scene.add(new THREE.AmbientLight(0x8899cc, 1.2));

    // Terrain: real-world Google Map tiles when a key is configured, otherwise
    // procedural elevation heightfield. This is Part 1 of the "RAGE" pipeline.
    this.buildTerrain();

    // Runway marker (strip of light planes in the distance).
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 3000),
      new THREE.MeshStandardMaterial({ color: 0x333a44, roughness: 0.9 }),
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(0, 0.01, -1400);
    this.scene.add(runway);

    // Aircraft placeholder — a simple stylized airframe to orient the pilot.
    this.aircraftGroup = model ? buildAircraftModel(model) : this.buildAircraft();
    this.scene.add(this.aircraftGroup);

    this.rafId = requestAnimationFrame(this.loop);
  }

  private buildAircraft(): THREE.Group {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xdfe8f5, metalness: 0.4, roughness: 0.5 });

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.0, 10, 12), mat);
    fuselage.rotation.z = Math.PI / 2;
    group.add(fuselage);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.15, 12), mat);
    wing.position.x = -0.5;
    group.add(wing);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.5, 0.15), mat);
    tail.position.x = -4;
    group.add(tail);

    return group;
  }

  private loop = () => {
    this.rafId = requestAnimationFrame(this.loop);

    const t = this.lastTelemetry;
    if (t) {
      const { attitude } = t;
      // Apply orientation from quaternion (y-up world → three.js).
      this.aircraftGroup.quaternion.set(-attitude.x, attitude.y, -attitude.z, attitude.w);
      // Keep the camera following the aircraft with a chase offset.
      this.camera.position.set(t.position.x - 25, t.position.y + 6, t.position.z + 0);
      this.camera.lookAt(t.position.x, t.position.y, t.position.z);
      // Stream the real-world terrain layer to follow the camera.
      if (this.terrainLayer) {
        const lat = TERRAIN_CONFIG.center.lat;
        const lon = TERRAIN_CONFIG.center.lon;
        this.terrainLayer.update(lat, lon, t.altitudeMSL);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  private buildTerrain() {
    if (TERRAIN_CONFIG.mode === 'google-tiles') {
      this.terrainLayer = createTileTerrain(threeNS, {
        apiKey: TERRAIN_CONFIG.googleMapsKey,
        lat: TERRAIN_CONFIG.center.lat,
        lon: TERRAIN_CONFIG.center.lon,
        zoom: TERRAIN_CONFIG.zoom,
        layer: 'hybrid',
      });
    } else {
      this.terrainLayer = createProceduralTerrain({
        lat: TERRAIN_CONFIG.center.lat,
        lon: TERRAIN_CONFIG.center.lon,
        segments: 96,
        sizeMeters: 8000,
        maxHeightMeters: 140,
      });
    }
    this.scene.add(this.terrainLayer.group);
  }

  /**
   * Ground height (m) at a lat/lon for collision detection. Returns the
   * terrain layer's sample, or null (caller uses the flight-model floor).
   */
  groundHeightAt(lat: number, lon: number): number | null {
    return this.terrainLayer?.heightAt(lat, lon) ?? null;
  }

  /** Feed the latest physics telemetry into the renderer. */
  update(telemetry: Telemetry) {
    this.lastTelemetry = telemetry;
  }

  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    this.renderer.dispose();
    this.terrainLayer?.dispose();
    this.scene.traverse((o) => {
      if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m) m.dispose();
    });
  }
}
