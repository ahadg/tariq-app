// Who has Tariq+, for the whole app, saved on the device so it works offline.
//
// Two places can say yes: our server (a subscription it heard about from RevenueCat,
// see src/server/account.ts) and the store itself through RevenueCat (right after a
// purchase, see purchases.ts). Screens only ever call `hasAccess(feature)`.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { PLUS_ON_SALE } from '@/config';
import { FEATURES, type FeatureId } from './features';

export type EntitlementStatus = 'free' | 'trial' | 'premium';
/** expiresAt is an ISO date, or null when it doesn't end. */
export type Grant = { active: boolean; expiresAt: string | null };
export type StoreGrant = Grant & { trial: boolean; willRenew: boolean };

type EntitlementStore = {
  server: Grant | null;
  store: StoreGrant | null;
  /** Development builds only: forces Tariq+ on or off. Null follows the real status. */
  dev: boolean | null;
  /** False until the saved status has been read from the device. */
  ready: boolean;
  setServer: (g: Grant | null) => void;
  setStore: (g: StoreGrant | null) => void;
  setDev: (on: boolean | null) => void;
  /** Signing out: the next person starts from nothing. */
  clear: () => void;
};

const DAY = 24 * 60 * 60 * 1000;
/** Offline, the last known status still counts this long after it should have renewed. */
const OFFLINE_GRACE = 3 * DAY;

export const useEntitlementStore = create<EntitlementStore>()(
  persist(
    (set) => ({
      server: null,
      store: null,
      dev: null,
      ready: false,
      setServer: (server) => set({ server }),
      setStore: (store) => set({ store }),
      setDev: (dev) => set({ dev }),
      clear: () => set({ server: null, store: null, dev: null }),
    }),
    {
      // v3: earlier versions saved a made-up local trial and purchase, which must not carry over.
      name: 'tariq.entitlement.v3',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ server, store, dev }) => ({ server, store, dev }),
      onRehydrateStorage: () => () => useEntitlementStore.setState({ ready: true }),
    },
  ),
);

const live = (g: Grant | null, now: number) => !!g?.active && (!g.expiresAt || Date.parse(g.expiresAt) + OFFLINE_GRACE > now);

export function entitlementStatus(s: Pick<EntitlementStore, 'server' | 'store' | 'dev'>, now = Date.now()): EntitlementStatus {
  if (__DEV__ && s.dev !== null) return s.dev ? 'premium' : 'free';
  if (live(s.store, now)) return s.store!.trial ? 'trial' : 'premium';
  return live(s.server, now) ? 'premium' : 'free';
}

/** The current status and feature access. */
export function useEntitlement() {
  const s = useEntitlementStore();
  const status = entitlementStatus(s);
  const ends = s.store?.expiresAt ?? s.server?.expiresAt ?? null;
  return {
    ready: s.ready,
    status,
    /** When the trial or the paid period ends or renews, if known. */
    endsAt: status !== 'free' && ends ? new Date(ends) : null,
    /** False once the subscription was cancelled; null when only the server knows. */
    willRenew: s.store?.active ? s.store.willRenew : null,
    /** Everything is open while Tariq+ isn't sold. */
    hasAccess: (feature: FeatureId) => !PLUS_ON_SALE || FEATURES[feature].tier === 'free' || status !== 'free',
  };
}
