import type { Telemetry } from '../../store/simulation.store';

interface Props {
  telemetry: Telemetry | null;
}

/** Artificial horizon / attitude indicator (gyro-horizon). */
export function AttitudeIndicator({ telemetry }: Props) {
  const att = telemetry?.attitude;
  // Extract pitch/roll (radians) from attitude quaternion via a small helper.
  let roll = 0;
  let pitch = 0;
  if (att) {
    const { x, y, z, w } = att;
    const sinr = 2 * (w * x + y * z);
    const cosr = 1 - 2 * (x * x + y * y);
    roll = Math.atan2(sinr, cosr);
    const sinp = 2 * (w * y - z * x);
    pitch = Math.asin(Math.max(-1, Math.min(1, sinp)));
  }

  return (
    <div className="instrument attitude-instrument">
      <div className="attitude-face" style={{ transform: `rotate(${(-roll * 180) / Math.PI}deg)` }}>
        <div className="attitude-horizon" style={{ transform: `translateY(${(-pitch * 180) / Math.PI * 2}px)` }}>
          <div className="sky" />
          <div className="ground" />
          <div className="horizon-line" />
        </div>
        <div className="attitude-fixed">
          <span className="wing-left" />
          <span className="wing-right" />
          <span className="center-dot" />
        </div>
      </div>
      <span className="instrument-label">ATTITUDE</span>
    </div>
  );
}
