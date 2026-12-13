// Qada ledger: missed obligatory prayers still owed, per prayer, and the ones made up.
// Saved on the device under "tariq.qada.v1" (the same key shape the backend's /sync uses).
// Every change is logged, so progress can be shown over time and the last step undone.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Prayer } from './mock';

export type QadaPrayer = Prayer['id'];
export const QADA_PRAYERS: QadaPrayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** One change: `added` missed prayers put on the ledger, or `madeUp` prayers repaid. */
export type QadaEntry = { at: number; prayer: QadaPrayer; added: number; madeUp: number };

type Counts = Record<QadaPrayer, number>;
const zero = (): Counts => ({ fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 });

type QadaState = {
  owed: Counts;
  madeUp: Counts;
  log: QadaEntry[];
  /** Put missed prayers on the ledger (e.g. +1 today, +30 for a month long ago). */
  add: (prayer: QadaPrayer, n?: number) => void;
  /** Mark one owed prayer as made up. */
  makeUp: (prayer: QadaPrayer, n?: number) => void;
  /** Take a wrongly added prayer off the ledger, without counting it as made up. */
  remove: (prayer: QadaPrayer, n?: number) => void;
  /** Undo the most recent change. */
  undo: () => void;
};

const MAX_LOG = 2000;

export const useQada = create<QadaState>()(
  persist(
    (set, get) => {
      const push = (e: QadaEntry) => {
        const { owed, madeUp, log } = get();
        set({
          owed: { ...owed, [e.prayer]: Math.max(0, owed[e.prayer] + e.added - e.madeUp) },
          madeUp: { ...madeUp, [e.prayer]: Math.max(0, madeUp[e.prayer] + e.madeUp) },
          log: [...log, e].slice(-MAX_LOG),
        });
      };
      return {
        owed: zero(),
        madeUp: zero(),
        log: [],
        add: (prayer, n = 1) => {
          if (n <= 0) return;
          Haptics.selectionAsync().catch(() => {});
          push({ at: Date.now(), prayer, added: n, madeUp: 0 });
        },
        makeUp: (prayer, n = 1) => {
          const k = Math.min(n, get().owed[prayer]);
          if (k <= 0) return;
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          push({ at: Date.now(), prayer, added: 0, madeUp: k });
        },
        remove: (prayer, n = 1) => {
          const k = Math.min(n, get().owed[prayer]);
          if (k <= 0) return;
          Haptics.selectionAsync().catch(() => {});
          push({ at: Date.now(), prayer, added: -k, madeUp: 0 });
        },
        undo: () => {
          const { owed, madeUp, log } = get();
          const e = log[log.length - 1];
          if (!e) return;
          set({
            owed: { ...owed, [e.prayer]: Math.max(0, owed[e.prayer] - e.added + e.madeUp) },
            madeUp: { ...madeUp, [e.prayer]: Math.max(0, madeUp[e.prayer] - e.madeUp) },
            log: log.slice(0, -1),
          });
        },
      };
    },
    { name: 'tariq.qada.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ owed, madeUp, log }) => ({ owed, madeUp, log }) },
  ),
);

export const sumCounts = (c: Counts) => QADA_PRAYERS.reduce((a, p) => a + c[p], 0);

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Prayers made up on each of the last `days` days, oldest first. */
export function madeUpByDay(log: QadaEntry[], days: number, now = new Date()) {
  const byDay: Record<string, number> = {};
  for (const e of log) if (e.madeUp) byDay[dayKey(new Date(e.at))] = (byDay[dayKey(new Date(e.at))] ?? 0) + e.madeUp;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i));
    return { key: dayKey(d), date: d, n: byDay[dayKey(d)] ?? 0 };
  });
}
