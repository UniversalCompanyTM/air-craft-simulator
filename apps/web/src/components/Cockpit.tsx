import { useEffect, useRef, useState } from 'react';
import { CATALOG } from '@aircraft/physics';
import { DERIVED_FLEET } from '@aircraft/registry';
import type { EmergencyKind, CopilotTelemetry } from '@aircraft/copilot';
import { useSimulationStore } from '../store/simulation.store';
import { FlightScene } from '../render/FlightScene';
import { specFor } from '../render/specFor';
import { AttitudeIndicator } from './instruments/AttitudeIndicator';
import { AirspeedTape } from './instruments/AirspeedTape';
import { AltimeterTape } from './instruments/AltimeterTape';
import { CopilotPanel } from './CopilotPanel';
import { WorldView } from './WorldView';
import type { PeerState } from '../lib/airspace';
import { useAuthStore } from '../store/auth.store';

const SCENARIOS: Array<{ id: EmergencyKind; label: string }> = [
  { id: 'none', label: 'Clean air' },
  { id: 'dual-engine-failure', label: 'Dual engine out' },
  { id: 'wind-shear', label: 'Wind shear' },
  { id: 'hydraulic-loss', label: 'Hydraulic loss' },
];

interface CockpitProps {
  specId: string;
  onBack: () => void;
}

export function Cockpit({ specId, onBack }: CockpitProps) {
  const { init, setControls, reset, telemetry, ready } = useSimulationStore();
  const [throttle, setThrottle] = useState(0);
  const [touch, setTouch] = useState({ pitch: 0, roll: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<FlightScene | null>(null);
  const dragRef = useRef<{ startX: number; startY: number } | null>(null);

  // Look up this aircraft in the full 1903–2026 registry; derive a flyable
  // physics spec + parametric 3D model descriptor if found.
  const baseSpec = CATALOG[specId];
  const derived = DERIVED_FLEET.find((d) => d.record.id === specId);
  const flyableSpec = derived ? specFor(derived) : baseSpec;
  const modelDescriptor = derived?.model;

  useEffect(() => {
    if (flyableSpec) init(specId, flyableSpec);
  }, [specId, init, flyableSpec]);

  // Mount the 3D scene onto the canvas.
  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = new FlightScene(canvasRef.current, modelDescriptor, specId);
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [modelDescriptor]);

  // Forward telemetry + peer aircraft to the renderer each frame.
  useEffect(() => {
    if (sceneRef.current && telemetry) sceneRef.current.update(telemetry);
  }, [telemetry]);

  // Push throttle + touch controls into the physics worker.
  // Positive `pitch`/`elevator` = nose up (climb); positive `roll`/`aileron` = right.
  useEffect(() => {
    setControls({
      throttle,
      elevator: touch.pitch,
      aileron: touch.roll,
    });
  }, [throttle, touch, setControls]);

  // Drag-to-steer: translate a pointer drag into pitch/roll inputs.
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setTouch({
      pitch: Math.max(-1, Math.min(1, -dy / 220)),
      roll: Math.max(-1, Math.min(1, dx / 220)),
    });
  };

  const onPointerUp = () => {
    dragRef.current = null;
    // Spring back to neutral so the aircraft levels out when released.
    setTouch({ pitch: 0, roll: 0 });
  };

  const nudge = (field: 'pitch' | 'roll', delta: number) => {
    setTouch((t) => ({ ...t, [field]: Math.max(-1, Math.min(1, t[field] + delta)) }));
  };

  // Emergency scenario the copilot is reacting to.
  const [emergency, setEmergency] = useState<EmergencyKind>('none');
  const [showWorld, setShowWorld] = useState(false);
  const [peers, setPeers] = useState<PeerState[]>([]);
  const authProfile = useAuthStore((s) => s.profile);

  // Render other players' aircraft in the shared 3D sky.
  useEffect(() => {
    sceneRef.current?.setPeers(peers);
  }, [peers]);
  const uid = authProfile?.uid ?? 'guest-pilot';

  // Local state publisher for the shared world.
  const localStateForWorld = () => {
    if (!telemetry) return null;
    return {
      sessionId: 'world',
      aircraftId: specId,
      position: telemetry.position,
      attitude: telemetry.attitude,
      velocityBody: telemetry.velocityBody,
      trueAirspeed: telemetry.trueAirspeed,
      altitudeMSL: telemetry.altitudeMSL,
    };
  };
  const worldControls = {
    throttle,
    elevator: touch.pitch,
    aileron: touch.roll,
    rudder: 0,
    flaps: 0,
    gear: 0,
  };

  // Build a CopilotTelemetry from the live sim telemetry for the copilot.
  const copilotTelemetry: CopilotTelemetry | null = telemetry
    ? {
        tas: telemetry.trueAirspeed,
        aoa: telemetry.angleOfAttack,
        vSpeed: telemetry.velocityBody.z * -1, // body z is down → negative = climbing
        gLoad: 1,
        altitude: telemetry.altitudeMSL,
        controlJitter: Math.abs(touch.pitch) + Math.abs(touch.roll),
        inputIdleMs: 0,
        stallWarning: Math.abs(telemetry.angleOfAttack) > 0.25,
      }
    : null;

  const handleKey = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowUp':
      case 'w':
        nudge('pitch', 0.15);
        break;
      case 'ArrowDown':
      case 's':
        nudge('pitch', -0.15);
        break;
      case 'ArrowLeft':
      case 'a':
        nudge('roll', -0.15);
        break;
      case 'ArrowRight':
      case 'd':
        nudge('roll', 0.15);
        break;
    }
  };

  return (
    <section className="cockpit" tabIndex={0} onKeyDown={handleKey}>
      <canvas
        ref={canvasRef}
        className="cockpit-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      {!ready && <div className="cockpit-loading">Preparing {flyableSpec?.name}…</div>}

      <div className="hud">
        <AttitudeIndicator telemetry={telemetry} />
        <AirspeedTape telemetry={telemetry} />
        <AltimeterTape telemetry={telemetry} />

        <div className="hud-center">
          <span className="hud-label">THROTTLE</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={throttle}
            onChange={(e) => setThrottle(Number(e.target.value))}
            className="throttle-slider"
          />
        </div>

        {/* On-screen steering (mobile). */}
        <div className="steer-pad">
          <button className="steer-btn" onPointerDown={() => nudge('pitch', 0.2)} onPointerUp={() => nudge('pitch', 0)}>
            ↑
          </button>
          <button className="steer-btn" onPointerDown={() => nudge('roll', -0.2)} onPointerUp={() => nudge('roll', 0)}>
            ←
          </button>
          <button className="steer-btn" onPointerDown={() => nudge('pitch', -0.2)} onPointerUp={() => nudge('pitch', 0)}>
            ↓
          </button>
          <button className="steer-btn" onPointerDown={() => nudge('roll', 0.2)} onPointerUp={() => nudge('roll', 0)}>
            →
          </button>
        </div>
      </div>

      <div className="scenario-bar">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            className={emergency === s.id ? 'scenario-btn active' : 'scenario-btn'}
            onClick={() => setEmergency(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <CopilotPanel
        telemetry={copilotTelemetry}
        emergency={emergency}
        onSimulateStress={() => setTouch({ pitch: 0.9, roll: 0.9 })}
      />

      <div className="cockpit-controls">
        <button className="ctrl-btn" onClick={onBack}>◀ Back</button>
        <button className="ctrl-btn" onClick={reset}>Reset</button>
        <button className="ctrl-btn" onClick={() => setShowWorld((v) => !v)}>
          {showWorld ? 'Hide World' : 'Shared World'}
        </button>
      </div>

      <div className={showWorld ? 'world-panel' : 'world-panel hidden'}>
        <WorldView
          uid={uid}
          aircraftId={specId}
          role="pilot"
          localState={localStateForWorld}
          localControls={worldControls}
          onPeers={setPeers}
        />
      </div>

      <p className="cockpit-hint">
        Drag to steer · WASD/arrow keys · throttle · pick a scenario to test your emergency response
      </p>
    </section>
  );
}
