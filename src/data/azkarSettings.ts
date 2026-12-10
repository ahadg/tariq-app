// Azkar settings (free): daily reminders for the timed azkar sets, plus reading
// and counting preferences. Saved on the device with Zustand.
//
// A set's reminder turns on by itself the first time the person starts that set,
// at a default time near the right prayer. Once they switch it off or change it
// themselves, we never turn it back on for them.
//
// Reminders are daily local notifications on the phone. On the web preview they
// are only saved.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { PRAYERS } from './mock';
import { sunriseTime } from './prayerSettings';
import { canScheduleReminders, cancelReminder, scheduleDaily } from '@/lib/dailyReminder';
import { minutesToTime, timeToMinutes } from './tahajjud';

export { canScheduleReminders };

const prayer = (id: string) => timeToMinutes(PRAYERS.find((p) => p.id === id)!.time);
const SUNRISE = timeToMinutes(sunriseTime());

export type ReminderPreset = { label: string; time: string };
export type ReminderSet = { id: string; title: string; body: string; defaultTime: string; presets: ReminderPreset[] };

/** The azkar sets that belong to a time of day, so a daily reminder makes sense. */
export const REMINDER_SETS: ReminderSet[] = [
  {
    id: 'morning',
    title: 'Morning Azkar',
    body: 'Start your day with remembrance, after Fajr until sunrise.',
    defaultTime: minutesToTime(prayer('fajr') + 20),
    presets: [
      { label: 'After Fajr', time: minutesToTime(prayer('fajr') + 20) },
      { label: 'Before sunrise', time: minutesToTime(SUNRISE - 30) },
    ],
  },
  {
    id: 'evening',
    title: 'Evening Azkar',
    body: 'Your evening remembrance, after Asr until Maghrib.',
    defaultTime: minutesToTime(prayer('asr') + 20),
    presets: [
      { label: 'After Asr', time: minutesToTime(prayer('asr') + 20) },
      { label: 'Before Maghrib', time: minutesToTime(prayer('maghrib') - 40) },
    ],
  },
  {
    id: 'sleep',
    title: 'Before Sleeping',
    body: 'Ayat al-Kursi and the last three surahs before you sleep.',
    defaultTime: '22:30',
    presets: [
      { label: 'After Isha', time: minutesToTime(prayer('isha') + 45) },
      { label: '22:30', time: '22:30' },
    ],
  },
];

export const reminderSet = (id: string) => REMINDER_SETS.find((r) => r.id === id);

export type Reminder = { enabled: boolean; time: string; /** the person changed it themselves */ touched: boolean; notificationId?: string };
export type ArabicSize = 'small' | 'medium' | 'large';
export const ARABIC_SIZES: Record<ArabicSize, { fontSize: number; lineHeight: number }> = {
  small: { fontSize: 20, lineHeight: 38 },
  medium: { fontSize: 24, lineHeight: 44 },
  large: { fontSize: 30, lineHeight: 54 },
};

type State = {
  reminders: Record<string, Reminder>;
  /** turn a set's reminder on the first time it is started */
  autoReminders: boolean;
  reminderSound: boolean;
  haptics: boolean;
  showTransliteration: boolean;
  showTranslation: boolean;
  arabicSize: ArabicSize;
};

type Actions = {
  reminder: (id: string) => Reminder;
  setReminder: (id: string, patch: Partial<Pick<Reminder, 'enabled' | 'time'>>) => Promise<void>;
  /** Called when the person counts a dhikr. Returns the reminder if it was just turned on. */
  onSetStarted: (id: string) => Promise<Reminder | null>;
  setPref: <K extends Exclude<keyof State, 'reminders'>>(key: K, value: State[K]) => void;
};

const schedule = (id: string, r: Reminder, sound: boolean) => {
  const set = reminderSet(id);
  if (!r.enabled || !set) return Promise.resolve(undefined);
  return scheduleDaily(r.time, { title: `${set.title} 🤲`, body: set.body, sound, route: `/azkar/${id}` });
};
const unschedule = (r?: Reminder) => cancelReminder(r?.notificationId);

const off = (id: string): Reminder => ({ enabled: false, time: reminderSet(id)?.defaultTime ?? '08:00', touched: false });

export const useAzkarSettings = create<State & Actions>()(
  persist(
    (set, get) => {
      const apply = async (id: string, next: Reminder) => {
        await unschedule(get().reminders[id]);
        next.notificationId = await schedule(id, next, get().reminderSound);
        // On the phone, if permission was refused, don't show a reminder as on.
        if (canScheduleReminders && next.enabled && !next.notificationId) next.enabled = false;
        set((s) => ({ reminders: { ...s.reminders, [id]: next } }));
        return next;
      };
      return {
        reminders: {},
        autoReminders: true,
        reminderSound: true,
        haptics: true,
        showTransliteration: true,
        showTranslation: true,
        arabicSize: 'medium',
        reminder: (id) => get().reminders[id] ?? off(id),
        setReminder: async (id, patch) => {
          await apply(id, { ...get().reminder(id), ...patch, touched: true, notificationId: undefined });
        },
        onSetStarted: async (id) => {
          const r = get().reminder(id);
          if (!reminderSet(id) || !get().autoReminders || r.touched || r.enabled) return null;
          const next = await apply(id, { ...r, enabled: true, touched: true });
          return next.enabled ? next : null;
        },
        setPref: (key, value) => {
          set({ [key]: value } as Partial<State>);
          // Re-schedule every reminder so the sound setting takes effect.
          if (key === 'reminderSound') {
            const { reminders } = get();
            Object.entries(reminders).forEach(([id, r]) => {
              if (r.enabled) apply(id, { ...r });
            });
          }
        },
      };
    },
    { name: 'tariq.azkarSettings.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ reminders, autoReminders, reminderSound, haptics, showTransliteration, showTranslation, arabicSize }) => ({ reminders, autoReminders, reminderSound, haptics, showTransliteration, showTranslation, arabicSize }) },
  ),
);
