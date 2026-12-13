// The Me tab's analytics, built from what the app has actually saved on this device:
// the prayer log, Quran reading days, Khatam pages, Tahajjud nights, tasbih count and
// the Qada ledger. Nothing here is sample data.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { useDevotion } from './DevotionContext';
import { usePrayers } from './PrayerContext';
import { sumCounts, useQada } from './qada';
import { useTahajjud } from './TahajjudContext';

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export type HeatDay = { key: string; date: Date; prayed: number; /** before the first day anything was logged */ before: boolean; today: boolean };

/** Beads counted on the tasbih (kept by the tasbih screen under its own key). */
function useTasbihTotal() {
  const [total, setTotal] = useState(0);
  useEffect(() => {
    AsyncStorage.getItem('tariq.tasbih.v1')
      .then((raw) => setTotal(raw ? Number(JSON.parse(raw).total) || 0 : 0))
      .catch(() => {});
  }, []);
  return total;
}

export function useAnalytics(days = 30) {
  const { history, clock } = usePrayers();
  const devotion = useDevotion();
  const tahajjud = useTahajjud();
  const qada = useQada();
  const tasbihTotal = useTasbihTotal();
  const todayKey = clock.dayKey;

  return useMemo(() => {
    const logged = Object.keys(history).filter((k) => (history[k]?.length ?? 0) > 0).sort();
    const first = logged[0];
    const [ty, tm, td] = todayKey.split('-').map(Number);
    const heat: HeatDay[] = Array.from({ length: days }, (_, i) => {
      const date = new Date(ty, tm - 1, td - (days - 1 - i));
      const key = dayKey(date);
      return { key, date, prayed: history[key]?.length ?? 0, before: !first || key < first, today: key === todayKey };
    });

    // Fulfilment counts only days since tracking began, and today only for prayers already due.
    const tracked = heat.filter((d) => !d.before && !d.today);
    const possible = tracked.length * 5;
    const prayedInWindow = tracked.reduce((a, d) => a + d.prayed, 0);
    const fulfilment = possible ? prayedInWindow / possible : null;
    const fullDays = tracked.filter((d) => d.prayed >= 5).length;

    // All-five streak: consecutive complete days ending today (or yesterday, if today isn't finished).
    let streak = 0;
    const c = new Date(ty, tm - 1, td);
    if ((history[todayKey]?.length ?? 0) < 5) c.setDate(c.getDate() - 1);
    while ((history[dayKey(c)]?.length ?? 0) >= 5) {
      streak++;
      c.setDate(c.getDate() - 1);
    }
    let best = 0;
    let run = 0;
    let prev: string | null = null;
    for (const k of logged) {
      if ((history[k]?.length ?? 0) < 5) {
        run = 0;
        prev = k;
        continue;
      }
      const [y, m, d] = k.split('-').map(Number);
      run = prev && dayKey(new Date(y, m - 1, d - 1)) === prev && run > 0 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = k;
    }

    const prayersTotal = logged.reduce((a, k) => a + (history[k]?.length ?? 0), 0);
    const perPrayer = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
    for (const d of tracked) for (const id of history[d.key] ?? []) perPrayer[id]++;

    const windowStart = heat[0].key;
    const quranDays = (devotion.quranDays ?? []).filter((k) => k >= windowStart).length;
    const pagesInWindow = Object.entries(devotion.plan?.log ?? {}).reduce((a, [k, n]) => (k >= windowStart ? a + Math.max(0, n) : a), 0);
    const tahajjudNights = Object.keys(tahajjud.nights ?? {}).filter((k) => k >= windowStart).length;
    const since = heat[0].date.getTime();
    const qadaMadeUp = qada.log.reduce((a, e) => (e.at >= since ? a + e.madeUp : a), 0);

    return {
      heat,
      trackedDays: tracked.length,
      fulfilment,
      fullDays,
      streak,
      best: Math.max(best, streak),
      prayersTotal,
      prayersThisWeek: heat.slice(-7).reduce((a, d) => a + d.prayed, 0),
      perPrayer,
      quranDays,
      pagesInWindow,
      khatamPages: devotion.plan?.pagesRead ?? null,
      tahajjudNights,
      tahajjudStreak: tahajjud.streak,
      tasbihTotal,
      qadaOwed: sumCounts(qada.owed),
      qadaMadeUp,
    };
  }, [history, todayKey, days, devotion.quranDays, devotion.plan, tahajjud.nights, tahajjud.streak, qada.log, qada.owed, tasbihTotal]);
}
