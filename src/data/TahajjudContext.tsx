// Tahajjud alarms and night log. Alarms are scheduled as daily local
// notifications (expo-notifications) on device; on web they are only saved.
//
// Note: a notification plays the system sound. Playing a Quran ayah as the alarm
// tone needs short audio files bundled with the app and the expo-notifications
// config plugin (`sounds`), plus a development build. The chosen ayah is stored
// on each alarm and plays in the app when the notification is opened.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { ALARM_SOUNDS, lastThird, timeToMinutes } from './tahajjud';

export type TahajjudAlarm = {
  id: string;
  label: string;
  /** "HH:MM" 24h */
  time: string;
  soundId: string;
  enabled: boolean;
  notificationId?: string;
};

type Stored = {
  alarms: TahajjudAlarm[];
  defaultSound: string;
  /** dateKey (YYYY-MM-DD) -> rak'ahs prayed */
  nights: Record<string, number>;
};

const KEY = 'tariq.tahajjud.v1';
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const seed = (): Stored => {
  const nights: Record<string, number> = {};
  for (const back of [1, 2, 4]) {
    const d = new Date();
    d.setDate(d.getDate() - back);
    nights[dayKey(d)] = 4;
  }
  return {
    alarms: [{ id: 'a1', label: 'Last third of the night', time: lastThird().start, soundId: 'muzzammil', enabled: false }],
    defaultSound: 'muzzammil',
    nights,
  };
};

const canSchedule = Platform.OS !== 'web';

if (canSchedule) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

async function schedule(alarm: TahajjudAlarm): Promise<string | undefined> {
  if (!canSchedule || !alarm.enabled) return undefined;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return undefined;
  const sound = ALARM_SOUNDS.find((s) => s.id === alarm.soundId);
  const mins = timeToMinutes(alarm.time);
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Time for Tahajjud 🌙',
      body: sound ? `“${sound.title}” · ${sound.note.split(' · ')[0]}` : 'Your Lord is calling in the last third of the night.',
      sound: true,
      data: { route: '/tahajjud', soundId: alarm.soundId },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(mins / 60), minute: mins % 60 },
  });
}

async function unschedule(alarm: TahajjudAlarm) {
  if (canSchedule && alarm.notificationId) await Notifications.cancelScheduledNotificationAsync(alarm.notificationId).catch(() => {});
}

type Value = Stored & {
  addAlarm: (a: Omit<TahajjudAlarm, 'id' | 'enabled'>) => Promise<void>;
  updateAlarm: (id: string, patch: Partial<TahajjudAlarm>) => Promise<void>;
  removeAlarm: (id: string) => Promise<void>;
  setDefaultSound: (id: string) => void;
  logNight: (rakahs: number) => void;
  prayedTonight: number;
  streak: number;
  last7: { key: string; rakahs: number }[];
  canSchedule: boolean;
};

const Ctx = createContext<Value | null>(null);

export function TahajjudProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Stored>(seed);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Stored;
        // An alarm only shows as on if the phone really has it scheduled.
        setS({ ...saved, alarms: saved.alarms.map((a) => ({ ...a, enabled: a.enabled && (!canSchedule || !!a.notificationId) })) });
      })
      .catch(() => {});
  }, []);

  const save = (next: Stored) => {
    setS(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };

  const value = useMemo<Value>(() => {
    // A night that starts after midnight still counts for the previous evening's date.
    const now = new Date();
    const nightDate = new Date(now);
    if (now.getHours() < 12) nightDate.setDate(nightDate.getDate() - 1);
    const tonight = dayKey(nightDate);

    let streak = 0;
    const c = new Date(nightDate);
    if (!s.nights[dayKey(c)]) c.setDate(c.getDate() - 1);
    while (s.nights[dayKey(c)]) {
      streak++;
      c.setDate(c.getDate() - 1);
    }
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(nightDate);
      d.setDate(d.getDate() - (6 - i));
      const key = dayKey(d);
      return { key, rakahs: s.nights[key] ?? 0 };
    });

    return {
      ...s,
      canSchedule,
      prayedTonight: s.nights[tonight] ?? 0,
      streak,
      last7,
      addAlarm: async (a) => {
        const alarm: TahajjudAlarm = { ...a, id: `a${Date.now()}`, enabled: true };
        alarm.notificationId = await schedule(alarm);
        save({ ...s, alarms: [...s.alarms, alarm].sort((x, y) => x.time.localeCompare(y.time)) });
      },
      updateAlarm: async (id, patch) => {
        const old = s.alarms.find((a) => a.id === id);
        if (!old) return;
        await unschedule(old);
        const next = { ...old, ...patch };
        next.notificationId = await schedule(next);
        save({ ...s, alarms: s.alarms.map((a) => (a.id === id ? next : a)).sort((x, y) => x.time.localeCompare(y.time)) });
      },
      removeAlarm: async (id) => {
        const old = s.alarms.find((a) => a.id === id);
        if (old) await unschedule(old);
        save({ ...s, alarms: s.alarms.filter((a) => a.id !== id) });
      },
      setDefaultSound: (id) => save({ ...s, defaultSound: id }),
      logNight: (rakahs) => save({ ...s, nights: { ...s.nights, [tonight]: rakahs } }),
    };
  }, [s]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTahajjud() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTahajjud must be used inside TahajjudProvider');
  return ctx;
}
