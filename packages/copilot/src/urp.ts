/**
 * NLR "URP" (Unload – Roll – Power) reset-mode prompts.
 *
 * When startle/tunneling is detected, the copilot walks the pilot through the
 * three-step mental reset, mirroring the UPRT aircraft-recovery mnemonic.
 * Each step tells the pilot what to do and which instruments to look at.
 */

import type { ResetPrompt } from './types';

export type { ResetPrompt } from './types';

export function urpSequence(): ResetPrompt[] {
  return [
    {
      step: 'U',
      heading: 'Unload',
      guidance:
        'Stop reacting. Take one slow breath. Drop your hands off the stick and relax your shoulders for two seconds.',
      focusInstruments: [],
    },
    {
      step: 'R',
      heading: 'Roll',
      guidance:
        'Gather information. Say out loud what you see and hear: speed, altitude, attitude, and which warning lights are on.',
      focusInstruments: ['airspeed', 'attitude', 'altitude'],
    },
    {
      step: 'P',
      heading: 'Power',
      guidance:
        'Now act. Pick one action, execute it smoothly, and re-check the instruments before the next input.',
      focusInstruments: ['attitude'],
    },
  ];
}

/** Pick the next reset step given how many have already been delivered. */
export function nextResetStep(index: number): ResetPrompt | null {
  const seq = urpSequence();
  return index < seq.length ? seq[index] : null;
}
