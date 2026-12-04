/**
 * @aircraft/copilot — the AI ATC copilot.
 *
 * Detects pilot stress from control-telemetry patterns and guides recovery
 * using the NLR "URP" (Unload–Roll–Power) startle-management technique, plus
 * standard emergency callouts. This is the "both pilots are down, you're in
 * the cockpit" preparation system.
 */

/** A slice of flight telemetry the copilot watches. */
export interface CopilotTelemetry {
  /** true airspeed, m/s. */
  tas: number;
  /** angle of attack, radians. */
  aoa: number;
  /** vertical speed, m/s (positive = climbing). */
  vSpeed: number;
  /** g-load, g. */
  gLoad: number;
  /** altitude, meters. */
  altitude: number;
  /** rate of change of the pilot's stick input (|Δinput|/Δt). */
  controlJitter: number;
  /** seconds since the pilot last moved a control. */
  inputIdleMs: number;
  /** is the stall warning active? */
  stallWarning: boolean;
}

export type PilotStressLevel = 'calm' | 'elevated' | 'startled' | 'tunneled';

export interface StressAssessment {
  level: PilotStressLevel;
  /** 0..1 overall stress index. */
  index: number;
  signals: string[];
}

export interface ResetPrompt {
  /** 'U' = Unload, 'R' = Roll, 'P' = Power. */
  step: 'U' | 'R' | 'P';
  heading: string;
  guidance: string;
  focusInstruments: Array<'airspeed' | 'attitude' | 'altitude'>;
}

export type EmergencyKind =
  | 'dual-engine-failure'
  | 'hydraulic-loss'
  | 'pitot-icing'
  | 'wind-shear'
  | 'geofence'
  | 'uncommanded-rollover'
  | 'none';

export interface EmergencyCallout {
  kind: EmergencyKind;
  /** Priority 0..4 (4 = immediate action). */
  priority: number;
  /** The first sentence the copilot says. */
  say: string;
  /** Follow-up action items, in order. */
  actions: string[];
}
