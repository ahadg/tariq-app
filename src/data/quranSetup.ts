// Quran setup: the choices made the first time the Quran opens (daily goal,
// reading time, reminders), plus today's progress toward the daily goal.
// Display, size and voice choices live in the reader settings; this keeps the rest.
//
// Reminders are repeating local notifications:
// - "Time to read": every day at the reading time,
// - "Still time today": an evening nudge, skipped for today once the goal is met,
// - "Surah Al-Kahf": Friday morning.
// Nothing is scheduled on the web preview, and nothing until notifications are allowed.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { cancelReminder, canScheduleReminders } from '@/lib/dailyReminder';
import { minutesToTime, timeToMinutes } from './tahajjud';
import { dayKey } from './buddyStreaks';
import { PRAYERS } from './mock';

export type ReadingSlot = 'fajr' | 'midday' | 'work' | 'night' | 'custom';

/** About how long one ayah takes to read slowly, in seconds (for "≈ N minutes a day"). */
const SECONDS_PER_AYAH = 25;
export const TOTAL_AYAHS = 6236;
export const GOAL_PRESETS = [3, 5, 10, 20, 50];
export const minutesFor = (ayahs: number) => Math.max(1, Math.round((ayahs * SECONDS_PER_AYAH) / 60));
export const daysToFinish = (ayahs: number) => Math.ceil(TOTAL_AYAHS / Math.max(1, ayahs));

const prayerTime = (id: string) => PRAYERS.find((p) => p.id === id)?.time ?? '05:00';
const after = (time: string, min: number) => minutesToTime(timeToMinutes(time) + min);

/** The quick choices for when to read. Prayer-based ones follow today's prayer times. */
export function readingSlots(): { id: Exclude<ReadingSlot, 'custom'>; label: string; sub: string; icon: 'weather-sunset-up' | 'white-balance-sunny' | 'briefcase-outline' | 'weather-night'; time: string }[] {
  return [
    { id: 'fajr', label: 'After Fajr', sub: 'Begin the day with it', icon: 'weather-sunset-up', time: after(prayerTime('fajr'), 20) },
    { id: 'midday', label: 'Around midday', sub: 'After Dhuhr', icon: 'white-balance-sunny', time: after(prayerTime('dhuhr'), 15) },
    { id: 'work', label: 'After work', sub: 'A calm evening start', icon: 'briefcase-outline', time: '18:00' },
    { id: 'night', label: 'Before sleep', sub: 'After Isha', icon: 'weather-night', time: after(prayerTime('isha'), 30) },
  ];
}

type Reminder = { enabled: boolean; time: string };
type State = {
  /** The setup was finished or skipped. */
  done: boolean;
  dailyAyahs: number;
  slot: ReadingSlot;
  time: string;
  reminder: boolean;
  nudge: Reminder;
  kahf: boolean;
  sound: boolean;
  /** Ayahs read today ("surah:ayah"), for the daily goal. */
  today: { day: string; ayahs: string[] };
  plannedIds: string[];
};
type Actions = {
  set: (patch: Partial<Omit<State, 'today' | 'plannedIds'>>) => void;
  /** Count ayahs from..to of a surah as read today. */
  markRead: (surah: number, from: number, to?: number) => void;
  /** Ask for notification permission. Turns the reminders off if refused. */
  askPermission: () => Promise<boolean>;
  replan: () => Promise<void>;
};

export const useQuranSetup = create<State & Actions>()(
  persist(
    (set, get) => {
      let planning = Promise.resolve();
      return {
        done: false,
        dailyAyahs: 10,
        slot: 'fajr',
        time: '05:30',
        reminder: true,
        nudge: { enabled: true, time: '21:00' },
        kahf: true,
        sound: true,
        today: { day: '', ayahs: [] },
        plannedIds: [],
        set: (patch) => set(patch),
        markRead: (surah, from, to = from) => {
          const day = dayKey();
          const cur = get().today;
          const seen = new Set(cur.day === day ? cur.ayahs : []);
          const before = seen.size;
          for (let a = Math.min(from, to); a <= Math.max(from, to); a++) seen.add(`${surah}:${a}`);
          if (seen.size === before && cur.day === day) return;
          const wasDone = before >= get().dailyAyahs && cur.day === day;
          set({ today: { day, ayahs: [...seen] } });
          // Goal reached today: the evening nudge is planned again so today's is skipped.
          if (!wasDone && seen.size >= get().dailyAyahs && get().nudge.enabled) get().replan();
        },
        askPermission: async () => {
          if (!canScheduleReminders) return true;
          const perm = await Notifications.requestPermissionsAsync().catch(() => null);
          if (!perm?.granted) {
            set({ reminder: false, nudge: { ...get().nudge, enabled: false }, kahf: false });
            return false;
          }
          return true;
        },
        replan: () => {
          planning = planning.then(async () => {
            if (!canScheduleReminders) return;
            if (!useQuranSetup.persist.hasHydrated()) await new Promise<void>((ok) => { const off = useQuranSetup.persist.onFinishHydration(() => { off(); ok(); }); });
            await Promise.all(get().plannedIds.map((id) => cancelReminder(id)));
            set({ plannedIds: [] });
            const perm = await Notifications.getPermissionsAsync().catch(() => null);
            if (!perm?.granted) return;
            const { reminder, nudge, kahf, sound, time, dailyAyahs, today } = get();
            const content = (title: string, body: string) => ({ title, body, sound, data: { route: '/quran' } });
            const daily = (t: string) => {
              const m = timeToMinutes(t);
              return { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(m / 60), minute: m % 60 } as const;
            };
            const ids: (string | undefined)[] = [];
            if (reminder)
              ids.push(await Notifications.scheduleNotificationAsync({ content: content('Time for your Quran 📖', `${dailyAyahs} ayahs today, about ${minutesFor(dailyAyahs)} minutes. Your heart’s daily light.`), trigger: daily(time) }).catch(() => undefined));
            if (nudge.enabled) {
              // One-off nudges for the next week, skipping today once the goal is met.
              const metToday = today.day === dayKey() && today.ayahs.length >= dailyAyahs;
              const m = timeToMinutes(nudge.time);
              const now = new Date();
              for (let i = 0; i < 7; i++) {
                const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, Math.floor(m / 60), m % 60);
                if (at <= now || (i === 0 && metToday)) continue;
                ids.push(await Notifications.scheduleNotificationAsync({ content: content('Still time for today’s Quran', `Even a few ayahs before sleep keep your streak alive.`), trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at } }).catch(() => undefined));
              }
            }
            if (kahf)
              ids.push(await Notifications.scheduleNotificationAsync({ content: { ...content('It’s Friday: Surah Al-Kahf ✨', 'Whoever reads Al-Kahf on Friday, a light shines for them until the next Friday.'), data: { route: '/quran/18' } }, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 6, hour: 9, minute: 0 } }).catch(() => undefined));
            set({ plannedIds: ids.filter((x): x is string => !!x) });
          });
          return planning;
        },
      };
    },
    {
      name: 'tariq.quranSetup.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ set: _s, markRead: _m, askPermission: _a, replan: _r, ...rest }) => rest,
    },
  ),
);

/** Ayahs read today toward the daily goal. */
export const useReadToday = () => useQuranSetup((s) => (s.today.day === dayKey() ? s.today.ayahs.length : 0));
