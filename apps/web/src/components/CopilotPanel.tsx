import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copilot,
  type CopilotOutput,
  type CopilotTelemetry,
  type EmergencyKind,
} from '@aircraft/copilot';

interface Props {
  /** Live flight telemetry, or null before the first frame. */
  telemetry: CopilotTelemetry | null;
  /** The active emergency scenario ('none' when in clean air). */
  emergency: EmergencyKind;
  /** Trigger a URP reset cycle on demand (e.g., a "panic" test button). */
  onSimulateStress?: () => void;
}

/**
 * CopilotPanel — the AI ATC copilot readout in the cockpit. Announces the
 * active emergency, walks through URP reset steps on startle, and highlights
 * which instruments to focus on.
 */
export function CopilotPanel({ telemetry, emergency, onSimulateStress }: Props) {
  const copilotRef = useRef(new Copilot());
  const [lastOutput, setLastOutput] = useState<CopilotOutput | null>(null);

  useEffect(() => {
    if (!telemetry) return;
    const out = copilotRef.current.update(telemetry, emergency);
    setLastOutput(out);
  }, [telemetry, emergency]);

  const focus = useMemo(() => lastOutput?.focusInstruments ?? [], [lastOutput]);

  return (
    <aside className="copilot-panel">
      <div className="copilot-head">
        <span className="copilot-pulse" aria-hidden />
        <span className="copilot-title">ATC Copilot</span>
      </div>

      <div className="copilot-body">
        {lastOutput?.emergency && (
          <div className="copilot-emergency">
            <span className="copilot-kind">{lastOutput.emergency.kind}</span>
            <p>{lastOutput.say}</p>
            <ol>
              {lastOutput.emergency.actions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ol>
          </div>
        )}

        {lastOutput?.reset && (
          <div className="copilot-reset">
            <span className="copilot-step">
              Reset {lastOutput.reset.step} ({lastOutput.reset.heading})
            </span>
            <p>{lastOutput.reset.guidance}</p>
          </div>
        )}

        {!lastOutput?.emergency && !lastOutput?.reset && (
          <p className="copilot-idle">
            {lastOutput?.say || 'Systems normal. You are the captain now — smooth inputs, steady hands.'}
          </p>
        )}
      </div>

      {focus.length > 0 && (
        <div className="copilot-focus">
          {focus.map((f) => (
            <span key={f} className="focus-chip">
              {f}
            </span>
          ))}
        </div>
      )}

      {onSimulateStress && (
        <button className="copilot-sim-btn" onClick={onSimulateStress}>
          Simulate startle
        </button>
      )}
    </aside>
  );
}
