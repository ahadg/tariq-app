// Whether this phone has seen the first-launch onboarding, and whether the person
// chose to use Tariq without an account. Kept on the phone, not the account, so
// signing out later goes straight to sign-in.
// `startMode` is only in memory: it tells sign-in which form to open right
// after onboarding ("Create my account" or "Sign in").
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type Mode = 'signin' | 'signup';
type State = {
  seen: boolean;
  /** Using Tariq without an account: everything on the phone works, friends and posts ask for sign-in. */
  guest: boolean;
  startMode: Mode;
  finish: (mode: Mode) => void;
  continueAsGuest: () => void;
  /** Signed in: signing out later shows the sign-in screen again. */
  endGuest: () => void;
};

export const useOnboarding = create<State>()(
  persist(
    (set) => ({
      seen: false,
      guest: false,
      startMode: 'signin',
      finish: (startMode) => set({ seen: true, startMode }),
      continueAsGuest: () => set({ seen: true, guest: true }),
      endGuest: () => set({ guest: false }),
    }),
    {
      name: 'tariq.onboarding.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ seen, guest }) => ({ seen, guest }),
    },
  ),
);
