import * as Haptics from 'expo-haptics';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { INITIAL_PRAYER_STATE, PRAYERS, type Prayer, type PrayerState } from './mock';

type PrayerValue = {
  states: Record<Prayer['id'], PrayerState>;
  fulfilled: number;
  active: Prayer | undefined;
  markPrayed: (id: Prayer['id']) => void;
};

const Ctx = createContext<PrayerValue | null>(null);

/** In-memory prayer log shared by Home and Prayer tabs. Swap for persisted storage later. */
export function PrayerProvider({ children }: { children: ReactNode }) {
  const [states, setStates] = useState(INITIAL_PRAYER_STATE);

  const value = useMemo<PrayerValue>(() => {
    const fulfilled = Object.values(states).filter((s) => s === 'done').length;
    return {
      states,
      fulfilled,
      active: PRAYERS.find((p) => states[p.id] === 'active'),
      markPrayed: (id) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setStates((prev) => {
          const next = { ...prev, [id]: 'done' as const };
          // Move "active" to the next upcoming prayer.
          if (prev[id] === 'active') {
            const nextUp = PRAYERS.find((p) => next[p.id] === 'upcoming');
            if (nextUp) next[nextUp.id] = 'active';
          }
          return next;
        });
      },
    };
  }, [states]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrayers() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePrayers must be used inside PrayerProvider');
  return ctx;
}
