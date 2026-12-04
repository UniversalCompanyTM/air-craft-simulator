/**
 * Flight-completion hook — called when the player lands (or completes a
 * scenario). Records the flight to Firestore (hours, XP, credits, skills)
 * and updates the local auth profile. No-op in guest mode.
 */

import { useAuthStore } from '../store/auth.store';
import { recordFlight } from './progression';
import type { SkillKey } from '@aircraft/shared';

export interface FlightResult {
  /** Duration of the session, seconds. */
  flightSeconds: number;
  /** Landings completed. */
  landings: number;
  /** XP earned. */
  xp: number;
  /** Credits earned. */
  credits: number;
  /** Skills demonstrated. */
  skills: SkillKey[];
}

export async function onFlightCompleted(result: FlightResult): Promise<void> {
  const { profile, user, isDemoMode } = useAuthStore.getState();
  if (isDemoMode || !user) {
    // Guest / demo: just update the in-memory demo profile so the UI reacts.
    if (profile) {
      useAuthStore.setState({
        profile: {
          ...profile,
          totalFlightHours: profile.totalFlightHours + result.flightSeconds,
          totalLandings: profile.totalLandings + result.landings,
          totalFlights: profile.totalFlights + 1,
          xp: profile.xp + result.xp,
          credits: profile.credits + result.credits,
          earnedSkills: [...new Set([...profile.earnedSkills, ...result.skills])],
        },
      });
    }
    return;
  }
  const updated = await recordFlight(user.uid, result);
  if (updated) useAuthStore.setState({ profile: updated });
}
