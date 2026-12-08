// Khatam Quran (Tariq+): plan maths, reminder planning and settings.
//
// A plan spreads the 604 mushaf pages over N days, skipping any rest days the
// person picks. Today's target adapts: what is left divided by the reading days
// left, so a missed day spreads over the rest instead of piling up.
//
// Reminders are one-off notifications for the next 7 days, re-planned whenever
// pages are logged or a setting changes. A day already read gets no reminder.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { cancelReminder, canScheduleReminders } from '@/lib/dailyReminder';
import { pageOf, pageStart } from '@/lib/quranText';
import { JUZ, TOTAL_PAGES } from './quran';

export type KhatamPlan = {
  days: number;
  startedAt: number;
  pagesRead: number;
  /** pages logged per day (YYYY-MM-DD) */
  log?: Record<string, number>;
  /** weekdays with no reading (0 = Sunday) */
  restDays?: number[];
  /** Exact place to continue from, set when marking "read to here" in the reader. */
  at?: { surah: number; ayah: number };
};

export const PLAN_PRESETS = [7, 15, 30, 60, 90];
export const MIN_DAYS = 3;
export const MAX_DAYS = 365;
/** Roughly 2 minutes a page for an average reader. */
export const MINUTES_PER_PAGE = 2;
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const midday = (d: Date | number, add = 0) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() + add);
  return x;
};
const daysBetween = (a: Date, b: Date) => Math.round((midday(b).getTime() - midday(a).getTime()) / 86400000);

/** Reading days from `from` to `to`, both included, skipping rest days. */
export function readingDays(from: Date, to: Date, rest: number[] = []) {
  let n = 0;
  for (let d = midday(from); d <= midday(to); d = midday(d, 1)) if (!rest.includes(d.getDay())) n++;
  return n;
}

export const endDate = (p: KhatamPlan) => midday(p.startedAt, p.days - 1);
/** Pages a day if the plan were spread evenly over its reading days. */
export const basePerDay = (days: number, rest: number[] = [], start = new Date()) => Math.ceil(TOTAL_PAGES / Math.max(1, readingDays(start, midday(start, days - 1), rest)));

export type KhatamStatus = {
  day: number;
  readToday: number;
  /** Pages for today, adapted to what is left. 0 on a rest day. */
  target: number;
  leftToday: number;
  isRestDay: boolean;
  /** Pages ahead (+) or behind (−) of an even pace, up to yesterday. */
  pace: number;
  daysLeft: number;
  /** Next page to read (1–604), and its juz. */
  page: number;
  juz: number;
  streak: number;
  done: boolean;
  overdue: boolean;
};

export function khatamStatus(p: KhatamPlan, now = new Date()): KhatamStatus {
  const rest = p.restDays ?? [];
  const log = p.log ?? {};
  const today = dayKey(now);
  const readToday = log[today] ?? 0;
  const end = endDate(p);
  const isRestDay = rest.includes(now.getDay());
  const overdue = midday(now) > end;
  const before = p.pagesRead - readToday;
  const left = Math.max(0, TOTAL_PAGES - before);
  const daysLeftIncl = overdue ? 1 : readingDays(now, end, rest);
  const target = isRestDay && !overdue ? 0 : Math.min(left, Math.ceil(left / Math.max(1, daysLeftIncl)));
  const start = new Date(p.startedAt);
  const elapsed = readingDays(start, midday(now, -1), rest);
  const total = readingDays(start, end, rest);
  const expected = Math.min(TOTAL_PAGES, Math.round((TOTAL_PAGES * elapsed) / Math.max(1, total)));
  // Streak: reading days in a row with pages logged; rest days don't break it, an unread today doesn't yet.
  let streak = 0;
  for (let d = midday(now, readToday ? 0 : -1); d >= midday(start); d = midday(d, -1)) {
    if (rest.includes(d.getDay())) continue;
    if ((log[dayKey(d)] ?? 0) > 0) streak++;
    else break;
  }
  const page = Math.min(TOTAL_PAGES, p.pagesRead + 1);
  return {
    day: Math.min(p.days, daysBetween(start, now) + 1),
    readToday,
    target,
    leftToday: Math.max(0, target - readToday),
    isRestDay,
    pace: before - expected,
    daysLeft: Math.max(0, daysBetween(now, end) + 1),
    page,
    juz: juzOfPage(page),
    streak,
    done: p.pagesRead >= TOTAL_PAGES,
    overdue,
  };
}

export const juzOfPage = (page: number) => [...JUZ].reverse().find((j) => j.page <= page)?.n ?? 1;

/** Where to open the reader for a page: the start of its juz (the reader works by surah and ayah). */
export const juzStart = (page: number) => JUZ[juzOfPage(page) - 1];

/** Where to continue: the exact ayah saved in the reader, or the start of the next page. */
export function resumeAt(p: KhatamPlan) {
  const next = Math.min(TOTAL_PAGES, p.pagesRead + 1);
  if (p.at && pageOf(p.at.surah, p.at.ayah) === next) return p.at;
  return pageStart(next);
}

export const formatDate = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

/* ---------- reminders ---------- */

export type PlannedKhatamReminder = { at: Date; title: string; body: string };
const atTime = (d: Date, time: string) => {
  const [hh, mm] = time.split(':').map(Number);
  const x = new Date(d);
  x.setHours(hh, mm, 0, 0);
  return x;
};

export function planKhatamReminders(p: KhatamPlan, times: { daily?: string; catchUp?: string }, now = new Date(), days = 7): PlannedKhatamReminder[] {
  const out: PlannedKhatamReminder[] = [];
  const st = khatamStatus(p, now);
  if (st.done) return out;
  const rest = p.restDays ?? [];
  const end = endDate(p);
  let assumed = p.pagesRead;
  for (let i = 0; i < days; i++) {
    const d = midday(now, i);
    if (d > end && i > 0) break;
    if (rest.includes(d.getDay())) continue;
    // Future days assume each earlier day's portion gets read; everything is re-planned on each log.
    const s = i === 0 ? st : khatamStatus({ ...p, pagesRead: assumed }, d);
    const pages = i === 0 ? s.leftToday : s.target;
    assumed = Math.min(TOTAL_PAGES, assumed + pages);
    if (!pages) continue;
    const where = `Page ${s.page}, Juz ${s.juz}`;
    if (times.daily) {
      const at = atTime(d, times.daily);
      if (at > now) out.push({ at, title: `Today’s Quran: ${pages} page${pages === 1 ? '' : 's'} 📖`, body: `${where}. About ${pages * MINUTES_PER_PAGE} minutes. Day ${s.day} of ${p.days}.` });
    }
    // The catch-up only goes out on today's plan: future days are re-planned when you log.
    if (times.catchUp && i === 0) {
      const at = atTime(d, times.catchUp);
      if (at > now) out.push({ at, title: `${pages} page${pages === 1 ? '' : 's'} left today`, body: `${where}. A few minutes before bed keeps your khatam on track.` });
    }
  }
  return out;
}

/** Ask for notification permission when a plan starts with the daily reminder on (it is on by default). */
export async function askReminderPermission() {
  const { daily, catchUp } = useKhatamSettings.getState();
  if (!canScheduleReminders || (!daily.enabled && !catchUp.enabled)) return;
  const perm = await Notifications.requestPermissionsAsync().catch(() => null);
  if (!perm?.granted) useKhatamSettings.setState({ daily: { ...daily, enabled: false }, catchUp: { ...catchUp, enabled: false } });
}

/* ---------- settings ---------- */

type Reminder = { enabled: boolean; time: string };
type State = {
  daily: Reminder;
  catchUp: Reminder;
  sound: boolean;
  completed: number;
  plannedIds: string[];
};
type Actions = {
  set: (patch: Partial<Pick<State, 'daily' | 'catchUp' | 'sound'>>) => Promise<void>;
  addCompleted: () => void;
  replan: (plan: KhatamPlan | null) => Promise<void>;
};

export const useKhatamSettings = create<State & Actions>()(
  persist(
    (set, get) => {
      let planning = Promise.resolve();
      return {
        daily: { enabled: true, time: '05:30' },
        catchUp: { enabled: false, time: '21:30' },
        sound: true,
        completed: 0,
        plannedIds: [],
        set: async (patch) => {
          const turningOn = (patch.daily?.enabled && !get().daily.enabled) || (patch.catchUp?.enabled && !get().catchUp.enabled);
          if (turningOn && canScheduleReminders) {
            const perm = await Notifications.requestPermissionsAsync().catch(() => null);
            if (!perm?.granted) {
              if (patch.daily) patch.daily = { ...patch.daily, enabled: false };
              if (patch.catchUp) patch.catchUp = { ...patch.catchUp, enabled: false };
            }
          }
          set(patch);
        },
        addCompleted: () => set((s) => ({ completed: s.completed + 1 })),
        replan: (plan) => {
          planning = planning.then(async () => {
            if (!canScheduleReminders) return;
            if (!useKhatamSettings.persist.hasHydrated()) await new Promise<void>((ok) => { const off = useKhatamSettings.persist.onFinishHydration(() => { off(); ok(); }); });
            await Promise.all(get().plannedIds.map((id) => cancelReminder(id)));
            set({ plannedIds: [] });
            if (!plan) return;
            const perm = await Notifications.getPermissionsAsync().catch(() => null);
            if (!perm?.granted) return;
            const { daily, catchUp, sound } = get();
            const ids: string[] = [];
            for (const r of planKhatamReminders(plan, { daily: daily.enabled ? daily.time : undefined, catchUp: catchUp.enabled ? catchUp.time : undefined })) {
              const id = await Notifications.scheduleNotificationAsync({
                content: { title: r.title, body: r.body, sound, data: { route: '/quran/khatam' } },
                trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
              }).catch(() => undefined);
              if (id) ids.push(id);
            }
            set({ plannedIds: ids });
          });
          return planning;
        },
      };
    },
    {
      name: 'tariq.khatam.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ daily, catchUp, sound, completed, plannedIds }) => ({ daily, catchUp, sound, completed, plannedIds }),
    },
  ),
);
