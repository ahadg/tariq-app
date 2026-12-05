// Target gate + deed log for the Gates of Jannah feature. Persisted locally.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GATES_OF_JANNAH, gateById } from './gates';
import { useJannahSettings } from './jannahSettings';

const buzz = (fn: () => Promise<void>) => {
  if (useJannahSettings.getState().haptics) fn().catch(() => {});
};

type Stored = {
  targetGate: string | null;
  /** dateKey (YYYY-MM-DD) -> list of "gateId:deedId" done that day */
  log: Record<string, string[]>;
};

const KEY = 'tariq.jannah.v1';
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Seed a little history so the screen isn't empty on first open. */
const seed = (): Stored => {
  const log: Record<string, string[]> = {};
  for (let i = 1; i <= 4; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    log[dayKey(d)] = ['salah:five-on-time', 'salah:wudu-dua', 'sadaqah:smile'];
  }
  return { targetGate: null, log };
};

export type GateStats = { todayDone: number; todayTotal: number; daysActive: number; streak: number; totalDeeds: number };

type Value = {
  targetGate: string | null;
  setTargetGate: (id: string | null) => void;
  isDone: (gateId: string, deedId: string) => boolean;
  toggleDeed: (gateId: string, deedId: string) => void;
  stats: (gateId: string) => GateStats;
};

const Ctx = createContext<Value | null>(null);

export function JannahProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Stored>(seed);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setS(JSON.parse(raw)))
      .catch(() => {});
  }, []);

  const save = (next: Stored) => {
    setS(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };

  const value = useMemo<Value>(() => {
    const today = dayKey();
    const todays = s.log[today] ?? [];
    const stats = (gateId: string): GateStats => {
      const gate = gateById(gateId);
      // Today's ring tracks the daily deeds; gates without daily deeds (e.g. fasting) track all of them.
      const dailyOnly = gate?.deeds.filter((d) => d.frequency === 'daily') ?? [];
      const daily = dailyOnly.length ? dailyOnly : gate?.deeds ?? [];
      const prefix = `${gateId}:`;
      const days = Object.keys(s.log).filter((k) => s.log[k].some((x) => x.startsWith(prefix)));
      let streak = 0;
      const cursor = new Date();
      if (!(s.log[dayKey(cursor)] ?? []).some((x) => x.startsWith(prefix))) cursor.setDate(cursor.getDate() - 1);
      while ((s.log[dayKey(cursor)] ?? []).some((x) => x.startsWith(prefix))) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      }
      return {
        todayDone: daily.filter((d) => todays.includes(`${gateId}:${d.id}`)).length,
        todayTotal: daily.length,
        daysActive: days.length,
        streak,
        totalDeeds: Object.values(s.log).reduce((a, list) => a + list.filter((x) => x.startsWith(prefix)).length, 0),
      };
    };
    return {
      targetGate: s.targetGate,
      setTargetGate: (id) => {
        buzz(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
        save({ ...s, targetGate: id });
        useJannahSettings.getState().onTargetChanged(id);
      },
      isDone: (g, d) => todays.includes(`${g}:${d}`),
      toggleDeed: (g, d) => {
        const k = `${g}:${d}`;
        const has = todays.includes(k);
        buzz(() => Haptics.impactAsync(has ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium));
        save({ ...s, log: { ...s.log, [today]: has ? todays.filter((x) => x !== k) : [...todays, k] } });
      },
      stats,
    };
  }, [s]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useJannah() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useJannah must be used inside JannahProvider');
  return ctx;
}

export const ALL_GATE_IDS = GATES_OF_JANNAH.map((g) => g.id);
