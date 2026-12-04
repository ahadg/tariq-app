// Tariq+ status for the whole app, in a Zustand store saved on the device.
//
// No real payments yet. To add billing later (RevenueCat, StoreKit, Play Billing...),
// replace `startTrial`, `purchase` and `restore` with calls to the provider. Screens
// only ever call `hasAccess(feature)`, so they don't need to change.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { FEATURES, TRIAL_DAYS, type FeatureId } from './features';

export type EntitlementStatus = 'free' | 'trial' | 'premium';

type EntitlementStore = {
  premium: boolean;
  trialEndsAt: number | null;
  /** False until the saved status has been read from the device. */
  ready: boolean;
  startTrial: () => void;
  purchase: () => void;
  restore: () => void;
  /** Testing only: back to the free tier, with the trial available again. */
  reset: () => void;
};

const DAY = 24 * 60 * 60 * 1000;

export const useEntitlementStore = create<EntitlementStore>()(
  persist(
    (set) => ({
      premium: false,
      trialEndsAt: null,
      ready: false,
      startTrial: () => set({ trialEndsAt: Date.now() + TRIAL_DAYS * DAY }),
      purchase: () => set({ premium: true }), // TODO(payments): real purchase flow
      restore: () => {}, // TODO(payments): ask the provider
      reset: () => set({ premium: false, trialEndsAt: null }),
    }),
    {
      name: 'tariq.entitlement.v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ premium, trialEndsAt }) => ({ premium, trialEndsAt }),
      onRehydrateStorage: () => () => useEntitlementStore.setState({ ready: true }),
    },
  ),
);

/** The store plus what follows from it: current status, days left and feature access. */
export function useEntitlement() {
  const store = useEntitlementStore();
  const left = (store.trialEndsAt ?? 0) - Date.now();
  const status: EntitlementStatus = store.premium ? 'premium' : left > 0 ? 'trial' : 'free';
  return {
    ...store,
    status,
    trialDaysLeft: Math.max(0, Math.ceil(left / DAY)),
    hasUsedTrial: store.trialEndsAt != null,
    hasAccess: (feature: FeatureId) => FEATURES[feature].tier === 'free' || status !== 'free',
  };
}
