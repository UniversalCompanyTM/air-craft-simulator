import type { Telemetry } from '../../store/simulation.store';

interface Props {
  telemetry: Telemetry | null;
}

/** Vertical altimeter tape + digital readout in feet (MSL). */
export function AltimeterTape({ telemetry }: Props) {
  const altFt = telemetry ? Math.round(telemetry.altitudeMSL * 3.28084) : 0; // m → ft

  return (
    <div className="instrument tape-instrument">
      <div className="tape-window">
        <div className="tape-track" style={{ transform: `translateY(${-(altFt - 1000) / 10}px)` }}>
          {Array.from({ length: 22 }).map((_, i) => {
            const v = i * 500;
            return (
              <div className="tape-tick" key={v}>
                <span>{v}</span>
              </div>
            );
          })}
        </div>
        <div className="tape-pointer" />
      </div>
      <div className="digital-readout">{altFt.toLocaleString()}</div>
      <span className="instrument-label">ALT (ft)</span>
    </div>
  );
}
