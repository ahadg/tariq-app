// Qada ledger: missed obligatory prayers still owed, per prayer, and the ones made up.
// Saved on the device under "tariq.qada.v1" (the same key shape the backend's /sync uses).
// Every change is logged, so progress can be shown over time and the last step undone.
// With auto on, a prayer whose time ends without being logged is added for you, and
// logging it later that day counts it as made up.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Prayer } from './mock';

export type QadaPrayer = Prayer['id'];
export const QADA_PRAYERS: QadaPrayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** One change: `added` missed prayers put on the ledger, or `madeUp` prayers repaid. */
export type QadaEntry = { at: number; prayer: QadaPrayer; added: number; madeUp: number; /** added or made up by the prayer log, not by hand */ auto?: boolean };

type Counts = Record<QadaPrayer, number>;
const zero = (): Counts => ({ fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 });

type QadaState = {
  owed: Counts;
  madeUp: Counts;
  log: QadaEntry[];
  /** Add prayers to the ledger automatically when their time ends unlogged. */
  auto: boolean;
  /** Prayers auto-added per prayer day (YYYY-MM-DD), so each is counted once. */
  autoCounted: Record<string, QadaPrayer[]>;
  /** Last prayer day the auto check ran for. */
  checkedDay: string | null;
  /** First prayer day auto counting applies to: the day after it was switched on,
   *  so prayers before you started using it (perhaps prayed, just not logged) don't count. */
  autoFrom: string | null;
  setAuto: (on: boolean) => void;
  /** Called by the prayer log: count unlogged prayers whose time has ended. */
  syncMissed: (history: Record<string, QadaPrayer[]>, today: string, missedToday: QadaPrayer[]) => void;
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
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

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
        auto: true,
        autoCounted: {},
        checkedDay: null,
        autoFrom: null,
        setAuto: (on) => set({ auto: on, checkedDay: null, autoFrom: null }),
        syncMissed: (history, today, missedToday) => {
          const s = get();
          if (!s.auto) return;
          if (!s.autoFrom) {
            const [y, m, d] = today.split('-').map(Number);
            set({ autoFrom: dayKey(new Date(y, m - 1, d + 1)), checkedDay: today });
            return;
          }
          const from = s.autoFrom;
          const counted = { ...s.autoCounted };
          const entries: QadaEntry[] = [];
          const owed = { ...s.owed };
          const madeUp = { ...s.madeUp };
          const at = Date.now();
          const count = (day: string, ids: QadaPrayer[]) => {
            if (day < from) return;
            for (const p of ids) {
              if (counted[day]?.includes(p)) continue;
              counted[day] = [...(counted[day] ?? []), p];
              owed[p]++;
              entries.push({ at, prayer: p, added: 1, madeUp: 0, auto: true });
            }
          };
          // Days since the last check, finished now. Only days you were using the log
          // count, so weeks away from the app don't fill the ledger.
          if (s.checkedDay && s.checkedDay < today) {
            const [y, m, d] = s.checkedDay.split('-').map(Number);
            for (let i = 0; i < 60; i++) {
              const day = dayKey(new Date(y, m - 1, d + i));
              if (day >= today) break;
              const logged = history[day] ?? [];
              if (logged.length || counted[day]?.length) count(day, QADA_PRAYERS.filter((p) => !logged.includes(p)));
            }
          }
          count(today, missedToday);
          // Logged late today after being counted: that's the prayer made up.
          for (const p of counted[today] ?? []) {
            if (!(history[today] ?? []).includes(p)) continue;
            counted[today] = counted[today].filter((x) => x !== p);
            if (owed[p] > 0) {
              owed[p]--;
              madeUp[p]++;
              entries.push({ at, prayer: p, added: 0, madeUp: 1, auto: true });
            }
          }
          const keep = Object.keys(counted).sort().slice(-90);
          set({
            owed,
            madeUp,
            log: entries.length ? [...s.log, ...entries].slice(-MAX_LOG) : s.log,
            autoCounted: Object.fromEntries(keep.map((k) => [k, counted[k]]).filter(([, v]) => (v as QadaPrayer[]).length)),
            checkedDay: today,
          });
        },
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
    { name: 'tariq.qada.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ owed, madeUp, log, auto, autoCounted, checkedDay, autoFrom }) => ({ owed, madeUp, log, auto, autoCounted, checkedDay, autoFrom }) },
  ),
);

export const sumCounts = (c: Counts) => QADA_PRAYERS.reduce((a, p) => a + c[p], 0);

/** Prayers made up on each of the last `days` days, oldest first. */
export function madeUpByDay(log: QadaEntry[], days: number, now = new Date()) {
  const byDay: Record<string, number> = {};
  for (const e of log) if (e.madeUp) byDay[dayKey(new Date(e.at))] = (byDay[dayKey(new Date(e.at))] ?? 0) + e.madeUp;
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i));
    return { key: dayKey(d), date: d, n: byDay[dayKey(d)] ?? 0 };
  });
}
