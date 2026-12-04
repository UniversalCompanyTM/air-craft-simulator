import { create } from 'zustand';
import type { UserProfile } from '@aircraft/shared';
import {
  isFirebaseConfigured,
  getAuthInstance,
  getDbInstance,
} from '../lib/firebase';
import {
  signInWithPopup,
  GoogleAuthProvider,
  signOut as fbSignOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  isDemoMode: boolean;
  initializing: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const DEMO_PROFILE: UserProfile = {
  uid: 'demo-user',
  email: 'demo@aircraft.sim',
  displayName: 'Demo Pilot',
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

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  isDemoMode: false,
  initializing: true,

  signInWithGoogle: async () => {
    if (!isFirebaseConfigured) {
      set({ profile: DEMO_PROFILE, isDemoMode: true });
      return;
    }
    const auth = getAuthInstance()!;
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  },

  signOut: async () => {
    if (get().isDemoMode) {
      set({ user: null, profile: null, isDemoMode: false });
      return;
    }
    const auth = getAuthInstance();
    if (auth) await fbSignOut(auth);
  },
}));

/**
 * Attach Firebase auth listener and hydrate profile. Called once at app boot.
 * Falls back to nothing (guest mode) when Firebase isn't configured.
 */
export function initAuth() {
  const set = useAuthStore.setState;
  if (!isFirebaseConfigured) {
    set({ initializing: false });
    return;
  }
  const auth = getAuthInstance()!;
  const db = getDbInstance()!;

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      set({ user: null, profile: null, isDemoMode: false, initializing: false });
      return;
    }
    set({ user, isDemoMode: false });
    // Hydrate or create the Firestore profile.
    try {
      const ref = doc(db, 'users', user.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        const fresh: UserProfile = {
          uid: user.uid,
          email: user.email ?? '',
          displayName: user.displayName ?? 'Pilot',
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
        await setDoc(ref, fresh);
        set({ profile: fresh, initializing: false });
      } else {
        set({ profile: snap.data() as UserProfile, initializing: false });
      }
    } catch (err) {
      console.error('Failed to hydrate profile', err);
      set({ initializing: false });
    }
  });
}
