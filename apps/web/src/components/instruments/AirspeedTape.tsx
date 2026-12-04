import type { Telemetry } from '../../store/simulation.store';

interface Props {
  telemetry: Telemetry | null;
}

/** Vertical airspeed tape + digital readout in knots. */
export function AirspeedTape({ telemetry }: Props) {
  const ias = telemetry ? Math.round(telemetry.trueAirspeed * 1.94384) : 0; // m/s → kt

  return (
    <div className="instrument tape-instrument">
      <div className="tape-window">
        <div className="tape-track" style={{ transform: `translateY(${-(ias - 120) * 3}px)` }}>
          {Array.from({ length: 24 }).map((_, i) => {
            const v = 40 + i * 10;
            return (
              <div className="tape-tick" key={v}>
                <span>{v}</span>
              </div>
            );
          })}
        </div>
        <div className="tape-pointer" />
      </div>
      <div className="digital-readout">{ias}</div>
      <span className="instrument-label">AIRSPEED (kt)</span>
    </div>
  );
}
