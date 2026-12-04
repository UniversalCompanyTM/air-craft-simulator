/**
 * Startle & cognitive-tunneling detection from control telemetry.
 *
 * Based on the research we surveyed: a "startled" pilot shows either
 * (a) high control jitter (aggressive, sweeping stick inputs) or
 * (b) prolonged input inactivity (freezing). Either is a sign the well-
 * trained response has collapsed, and is the cue to issue a URP reset.
 */

import type { CopilotTelemetry, PilotStressLevel, StressAssessment } from './types';

const JITTER_THRESHOLD = 0.55; // |Δinput|/Δt that counts as panic-level
const IDLE_THRESHOLD_MS = 4000; // 4s with no input = freezing

export function assessStress(t: CopilotTelemetry): StressAssessment {
  const signals: string[] = [];
  let index = 0;

  // Control jitter (rapid, sweeping inputs).
  if (t.controlJitter > JITTER_THRESHOLD) {
    index += 0.5;
    signals.push('high control jitter');
  }

  // Prolonged inactivity (freezing).
  if (t.inputIdleMs > IDLE_THRESHOLD_MS) {
    index += 0.4;
    signals.push('prolonged input inactivity (freezing)');
  }

  // High AoA near stall with no corrective input.
  if (t.stallWarning && t.inputIdleMs > 1500) {
    index += 0.3;
    signals.push('stall warning unaddressed');
  }

  // Overspeed / high-g with little control.
  if (t.gLoad > 4) {
    index += 0.2;
    signals.push('high g-load');
  }

  index = Math.min(1, index);

  let level: PilotStressLevel = 'calm';
  if (index >= 0.7) level = 'tunneled';
  else if (index >= 0.4) level = 'startled';
  else if (index >= 0.15) level = 'elevated';

  return { level, index, signals };
}
