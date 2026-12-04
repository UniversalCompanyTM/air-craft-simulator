/**
 * Firestore progression service — records flight activity, awards XP/credits,
 * and checks certificate unlock conditions. Talks to the `aircraft` Firebase
 * project's Firestore `users/{uid}` document.
 *
 * All functions are no-ops (with a console note) when Firebase is not
 * configured yet, so the app keeps working in guest mode.
 */

import { doc, getDoc, updateDoc, arrayUnion, increment } from 'firebase/firestore';
import type { UserProfile } from '@aircraft/shared';
import { CERTIFICATE_TEMPLATES } from '@aircraft/shared';
import { getDbInstance, isFirebaseConfigured } from './firebase';
import type { SkillKey } from '@aircraft/shared';

/**
 * Record a completed flight (landings, hours, XP, credits) for the user.
 * Also checks every certificate template and unlocks any the user now meets.
 */
export async function recordFlight(
  uid: string,
  result: { flightSeconds: number; landings: number; xp: number; credits: number; skills: SkillKey[] },
): Promise<UserProfile | null> {
  if (!isFirebaseConfigured) {
    console.info('[aircraft] Firebase not configured — flight not persisted (guest mode).');
    return null;
  }
  const db = getDbInstance()!;
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);

  const base: UserProfile = snap.exists()
    ? { ...defaultProfile(uid), ...(snap.data() as Partial<UserProfile>) }
    : defaultProfile(uid);

  // Accumulate.
  base.totalFlightHours += result.flightSeconds;
  base.totalLandings += result.landings;
  base.totalFlights += 1;
  base.xp += result.xp;
  base.credits += result.credits;

  // Merge newly-earned skills.
  const earned = new Set([
    ...base.earnedSkills,
    ...result.skills,
  ]);
  base.earnedSkills = [...earned];

  // Check every certificate template.
  base.unlockedCertificates = CERTIFICATE_TEMPLATES.filter((t) =>
    certificateMet(base, t.id),
  ).map((t) => t.id);

  await updateDoc(ref, {
    totalFlightHours: base.totalFlightHours,
    totalLandings: base.totalLandings,
    totalFlights: base.totalFlights,
    xp: base.xp,
    credits: base.credits,
    earnedSkills: base.earnedSkills,
    unlockedCertificates: base.unlockedCertificates,
  } as Record<string, unknown>);

  return base;
}

/**
 * Award a credit amount (e.g., from a purchase or a bonus) without a full
 * flight record.
 */
export async function adjustCredits(uid: string, delta: number): Promise<void> {
  if (!isFirebaseConfigured) return;
  const db = getDbInstance()!;
  await updateDoc(doc(db, 'users', uid), {
    credits: increment(delta),
  });
}

/** Persist a certificate unlock to the user's profile. */
export async function markCertificateUnlocked(uid: string, certId: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  const db = getDbInstance()!;
  await updateDoc(doc(db, 'users', uid), {
    unlockedCertificates: arrayUnion(certId),
  });
}

/** Whether the user meets a certificate's requirements. */
function certificateMet(profile: UserProfile, templateId: string): boolean {
  const t = CERTIFICATE_TEMPLATES.find((c) => c.id === templateId);
  if (!t) return false;
  const hoursMet = profile.totalFlightHours >= t.requirements.minimumHoursSeconds;
  const skillsMet = t.requirements.requiredSkillKeys.every((s) =>
    profile.earnedSkills.includes(s),
  );
  return hoursMet && skillsMet;
}

/** The default shape of a brand-new pilot's profile. */
function defaultProfile(uid: string): UserProfile {
  return {
    uid,
    email: '',
    displayName: 'Pilot',
    createdAt: Date.now(),
    totalFlightHours: 0,
    totalFlights: 0,
    totalLandings: 0,
    xp: 0,
    credits: 1000,
    ownedAircraftIds: ['cessna-172'],
    unlockedCertificates: [],
    earnedSkills: [],
  };
}
