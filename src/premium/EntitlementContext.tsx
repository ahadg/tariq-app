import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { FEATURES, TRIAL_DAYS, type FeatureId } from './features';

/**
 * Entitlement state for the free / trial / premium tiers.
 *
 * This is a local stub with no real payments. To add billing later
 * (RevenueCat, StoreKit, Play Billing...), replace `startTrial`, `purchase`
 * and `restore` with calls to the provider and derive `status` from its
 * customer info. Screens only ever call `hasAccess(feature)`, so they
 * don't need to change.
 */

export type EntitlementStatus = 'free' | 'trial' | 'premium';

type StoredState = { trialEndsAt: number | null; premium: boolean };

type EntitlementValue = {
  status: EntitlementStatus;
  ready: boolean;
  trialEndsAt: number | null;
  trialDaysLeft: number;
  hasUsedTrial: boolean;
  hasAccess: (feature: FeatureId) => boolean;
  startTrial: () => Promise<void>;
  purchase: () => Promise<void>;
  restore: () => Promise<void>;
  /** Dev helper: back to the free tier. */
  reset: () => Promise<void>;
};

const STORAGE_KEY = 'tariq.entitlement.v1';
const DAY = 24 * 60 * 60 * 1000;

const EntitlementContext = createContext<EntitlementValue | null>(null);

export function EntitlementProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>({ trialEndsAt: null, premium: false });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw && setState(JSON.parse(raw)))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const persist = useCallback(async (next: StoredState) => {
    setState(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const value = useMemo<EntitlementValue>(() => {
    const now = Date.now();
    const trialActive = state.trialEndsAt != null && state.trialEndsAt > now;
    const status: EntitlementStatus = state.premium ? 'premium' : trialActive ? 'trial' : 'free';
    return {
      status,
      ready,
      trialEndsAt: state.trialEndsAt,
      trialDaysLeft: trialActive ? Math.ceil((state.trialEndsAt! - now) / DAY) : 0,
      hasUsedTrial: state.trialEndsAt != null,
      hasAccess: (feature) => FEATURES[feature].tier === 'free' || status !== 'free',
      startTrial: () => persist({ ...state, trialEndsAt: Date.now() + TRIAL_DAYS * DAY }),
      // TODO(payments): replace with a real purchase flow.
      purchase: () => persist({ ...state, premium: true }),
      // TODO(payments): replace with the provider's restore call.
      restore: async () => {},
      reset: () => persist({ trialEndsAt: null, premium: false }),
    };
  }, [state, ready, persist]);

  return <EntitlementContext.Provider value={value}>{children}</EntitlementContext.Provider>;
}

export function useEntitlement() {
  const ctx = useContext(EntitlementContext);
  if (!ctx) throw new Error('useEntitlement must be used inside EntitlementProvider');
  return ctx;
}
