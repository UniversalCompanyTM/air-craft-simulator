/**
 * Copilot orchestrator — the brain that decides what the AI should say and do
 * given the current flight state and any active emergency.
 */

import { assessStress } from './startle';
import { getEmergencyCall, type EmergencyCallout } from './emergencies';
import { nextResetStep, urpSequence, type ResetPrompt } from './urp';
import type { CopilotTelemetry, EmergencyKind } from './types';

export interface CopilotOutput {
  /** The line the copilot speaks/announces right now. */
  say: string;
  /** Optional URP reset step to surface. */
  reset: ResetPrompt | null;
  /** The active emergency callout (null if none). */
  emergency: EmergencyCallout | null;
  /** Which instruments to highlight on the HUD. */
  focusInstruments: Array<'airspeed' | 'attitude' | 'altitude'>;
}

export class Copilot {
  private resetIndex = 0;

  /**
   * Produce the copilot output for the current telemetry + emergency state.
   *
   * Priority order:
   *   1. Active emergency → announce the top action (highest priority).
   *   2. Startle/tunneling detected → issue the next URP reset step.
   *   3. Otherwise → quiet (no output, or a gentle "all normal").
   */
  update(t: CopilotTelemetry, emergency: EmergencyKind): CopilotOutput {
    const call = getEmergencyCall(emergency);
    const stress = assessStress(t);

    // 1. Active emergency dominates.
    if (call && call.priority >= 3) {
      const focus: CopilotOutput['focusInstruments'] =
        call.kind === 'dual-engine-failure'
          ? ['airspeed', 'attitude']
          : call.kind === 'wind-shear'
            ? ['airspeed']
            : ['attitude'];
      return {
        say: call.say,
        reset: null,
        emergency: call,
        focusInstruments: focus,
      };
    }

    // 2. Startle / tunneling → walk through URP.
    if (stress.level === 'startled' || stress.level === 'tunneled') {
      const step = nextResetStep(this.resetIndex);
      if (step) {
        this.resetIndex++;
        return {
          say: `${step.heading}: ${step.guidance}`,
          reset: step,
          emergency: call,
          focusInstruments: step.focusInstruments,
        };
      }
      this.resetIndex = 0;
      if (call) return { say: call.say, reset: null, emergency: call, focusInstruments: ['attitude'] };
      return {
        say: 'You are level again. Steady now. Scan all your instruments.',
        reset: null,
        emergency: null,
        focusInstruments: [],
      };
    }

    // 3. Calm / elevated → quiet.
    return {
      say: stress.level === 'elevated' ? 'Stay smooth with the stick. No need to rush.' : '',
      reset: null,
      emergency: call,
      focusInstruments: [],
    };
  }

  /** Total number of URP steps available (for UI progress). */
  get urpSteps(): number {
    return urpSequence().length;
  }

  /** Reset the URP counter (e.g., when a new startle event begins). */
  resetUrp(): void {
    this.resetIndex = 0;
  }
}
