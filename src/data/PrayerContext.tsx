// Prayer log shared by Home and the Prayer tab. Status follows the clock, and the
// log is saved on the device per prayer day (Fajr to Fajr).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AdhanWhenOpen } from '@/components/AdhanWhenOpen';
import { detectPlace } from '@/lib/locate';
import { prayerClock, type PrayerClock } from '@/lib/prayerClock';
import { PRAYERS, type Prayer, type PrayerState } from './mock';
import { useHijriSetting } from './hijriSetting';
import { applyTimes, usePrayerSettings } from './prayerSettings';
import { useQada } from './qada';

type PrayerId = Prayer['id'];

type PrayerValue = {
  clock: PrayerClock;
  states: Record<PrayerId, PrayerState>;
  fulfilled: number;
  /** The prayer whose window is open and isn't logged yet. */
  active: Prayer | undefined;
  /** dayKey (YYYY-MM-DD, Fajr to Fajr) -> prayers logged that day */
  history: Record<string, PrayerId[]>;
  markPrayed: (id: PrayerId) => void;
  unmarkPrayed: (id: PrayerId) => void;
};

const KEY = 'tariq.prayers.v1';
const Ctx = createContext<PrayerValue | null>(null);

export function PrayerProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(() => new Date());
  const [log, setLog] = useState<Record<string, PrayerId[]>>({});
  const [logLoaded, setLogLoaded] = useState(false);
  const { place, method, asr, highLat, offsets } = usePrayerSettings();
  const hijriOffset = useHijriSetting((s) => s.offset); // Isha is later in Ramadan with the Makkah method
  const today = now.toDateString();

  // Today's real times go into PRAYERS before anything reads them.
  const timesKey = useMemo(() => {
    applyTimes(new Date(), { place, method, asr, highLat, offsets });
    return `${today}|${place?.lat},${place?.lng}|${method}|${asr}|${highLat}|${JSON.stringify(offsets)}|${hijriOffset}`;
  }, [today, place, method, asr, highLat, offsets, hijriOffset]);

  // First launch: find the place (and with it the regional method). Then plan
  // the prayer alerts again on each new day.
  useEffect(() => {
    const go = () => {
      const s = usePrayerSettings.getState();
      if (!s.place) detectPlace().then((p) => s.setPlace(p)).catch(() => {});
      else if (s.place.source === 'gps') {
        // Travelling: follow the phone once a day, without asking again.
        const was = s.place;
        detectPlace(false)
          .then((p) => (p.source === 'gps' && Math.hypot(p.lat - was.lat, p.lng - was.lng) > 0.1 ? s.setPlace(p) : s.replan()))
          .catch(() => s.replan());
      } else s.replan();
    };
    if (usePrayerSettings.persist.hasHydrated()) go();
    else return usePrayerSettings.persist.onFinishHydration(go);
  }, [today]);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setLog(JSON.parse(raw)))
      .catch(() => {})
      .finally(() => setLogLoaded(true));
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  const value = useMemo<PrayerValue>(() => {
    const clock = prayerClock(now);
    const done = log[clock.dayKey] ?? [];
    const states = Object.fromEntries(
      PRAYERS.map((p) => {
        const state: PrayerState = done.includes(p.id) ? 'done' : p.id === clock.current?.id ? 'active' : clock.started.includes(p.id) ? 'missed' : 'upcoming';
        return [p.id, state];
      }),
    ) as Record<PrayerId, PrayerState>;

    const save = (ids: PrayerId[]) => {
      const next = { ...log, [clock.dayKey]: ids };
      setLog(next);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    };

    return {
      clock,
      states,
      fulfilled: done.length,
      history: log,
      active: PRAYERS.find((p) => states[p.id] === 'active'),
      markPrayed: (id) => {
        if (done.includes(id)) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        save([...done, id]);
      },
      unmarkPrayed: (id) => save(done.filter((x) => x !== id)),
    };
  }, [now, log, timesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Qada: a prayer whose time ended without being logged goes on the ledger.
  const missedKey = PRAYERS.filter((p) => value.states[p.id] === 'missed').map((p) => p.id).join(',');
  useEffect(() => {
    if (!logLoaded || !place) return;
    const run = () => useQada.getState().syncMissed(log, value.clock.dayKey, PRAYERS.filter((p) => value.states[p.id] === 'missed').map((p) => p.id));
    if (useQada.persist.hasHydrated()) run();
    else return useQada.persist.onFinishHydration(run);
  }, [logLoaded, place, log, value.clock.dayKey, missedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Ctx.Provider value={value}>
      <AdhanWhenOpen />
      {children}
    </Ctx.Provider>
  );
}

export function usePrayers() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePrayers must be used inside PrayerProvider');
  return ctx;
}
