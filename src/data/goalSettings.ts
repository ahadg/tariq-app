// Goals settings: reminders for your daily goal deeds (on by default).
//
// Reminders are planned a week ahead as one-off notifications, and planned again
// whenever you tick a deed or open the app, so:
// - a day you have already finished gets no reminder (if "Skip days I finish" is on),
// - each reminder names the goal, the day, and the deeds left,
// - the late "streak" nudge only comes while today is still unfinished.
// Nothing is scheduled on the web preview, and nothing until notifications are allowed.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { cancelReminder, canScheduleReminders } from '@/lib/dailyReminder';
import { timeToMinutes } from './tahajjud';
import { dayKey, deedDone, goalProgress, type AutoSource, type Goal } from './goals';

export type TimedReminder = { enabled: boolean; time: string };
type State = {
  daily: TimedReminder;
  nudge: TimedReminder;
  skipWhenDone: boolean;
  sound: boolean;
  plannedIds: string[];
};
type Actions = {
  set: (patch: Partial<Omit<State, 'plannedIds'>>) => void;
  replan: (goals: Goal[], auto: AutoSource) => Promise<void>;
};

export const DAILY_PRESETS = [
  { label: 'Morning', time: '08:00' },
  { label: 'After Asr', time: '16:30' },
  { label: 'Evening', time: '20:00' },
];
export const NUDGE_PRESETS = [
  { label: 'After Isha', time: '21:30' },
  { label: 'Before bed', time: '22:30' },
];

export type PlannedReminder = { at: Date; title: string; body: string; route: string };

const atTime = (base: Date, time: string, addDays: number) => {
  const m = timeToMinutes(time);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + addDays, Math.floor(m / 60), m % 60);
};

/** Today's state of each active goal. */
export function goalsToday(goals: Goal[], auto: AutoSource, key = dayKey()) {
  return goals
    .map((g) => {
      const p = goalProgress(g, auto);
      const left = g.deeds.filter((d) => !deedDone(g, d, key, auto)).length;
      return { g, p, left };
    })
    .filter((x) => !x.p.finished && x.p.days.some((d) => d.key === key));
}

/** The text of a reminder. `today` = we know what is left; later days just say what's waiting. */
export function reminderText(kind: 'daily' | 'nudge', goals: Goal[], auto: AutoSource, day: Date, today: boolean) {
  const key = dayKey(day);
  const active = goals
    .map((g) => {
      const p = goalProgress(g, auto);
      const idx = p.days.findIndex((d) => d.key === key);
      return { g, p, idx, left: today ? g.deeds.filter((d) => !deedDone(g, d, key, auto)).length : g.deeds.length };
    })
    .filter((x) => x.idx >= 0);
  if (!active.length) return null;
  const route = active.length === 1 ? `/goals/${active[0].g.id}` : '/goals';
  const one = active[0];
  if (kind === 'daily') {
    if (active.length === 1)
      return {
        title: `${one.g.title} · day ${one.idx + 1} of ${one.g.days}`,
        body: today && one.left === 0 ? 'All of today’s deeds are done. MashaAllah, see you tomorrow.' : today && one.left < one.g.deeds.length ? `${one.left} of ${one.g.deeds.length} deeds left today. You’re nearly there.` : `Your ${one.g.deeds.length} daily deeds are waiting. Small and constant is most beloved to Allah.`,
        route,
      };
    const left = active.reduce((n, x) => n + x.left, 0);
    return { title: `Your goals today`, body: `${active.map((x) => x.g.title).join(', ')}: ${left} deeds left.`, route };
  }
  const streak = today ? Math.max(...active.map((x) => x.p.streak)) : 0;
  return {
    title: streak > 0 ? `Keep your ${streak}-day streak` : 'Finish today’s goal deeds',
    body: `${active.length === 1 ? one.g.title : 'Your goals'}: ${today ? `${active.reduce((n, x) => n + x.left, 0)} deeds left` : 'today’s deeds'} before the day ends. Allah loves those who keep going.`,
    route,
  };
}

/** Reminders for the next 7 days (pure, so it can be tested). */
export function planGoalReminders(goals: Goal[], auto: AutoSource, s: Pick<State, 'daily' | 'nudge' | 'skipWhenDone'>, now = new Date()): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  const todayActive = goalsToday(goals, auto);
  const todayDone = todayActive.length > 0 && todayActive.every((x) => x.left === 0);
  for (let d = 0; d < 7; d++) {
    const day = atTime(now, '12:00', d);
    for (const kind of ['daily', 'nudge'] as const) {
      const r = s[kind];
      if (!r.enabled) continue;
      const at = atTime(now, r.time, d);
      if (at <= now) continue;
      if (d === 0 && todayDone && (kind === 'nudge' || s.skipWhenDone)) continue;
      const text = reminderText(kind, goals, auto, day, d === 0);
      if (text) out.push({ at, ...text });
    }
  }
  return out;
}

let planning = Promise.resolve();

export const useGoalSettings = create<State & Actions>()(
  persist(
    (set, get) => ({
      daily: { enabled: true, time: '20:00' },
      nudge: { enabled: true, time: '22:30' },
      skipWhenDone: true,
      sound: true,
      plannedIds: [],
      set: (patch) => set(patch),
      replan: (goals, auto) => {
        planning = planning.then(async () => {
          if (!canScheduleReminders) return;
          if (!useGoalSettings.persist.hasHydrated()) await new Promise<void>((ok) => { const off = useGoalSettings.persist.onFinishHydration(() => { off(); ok(); }); });
          await Promise.all(get().plannedIds.map((id) => cancelReminder(id)));
          set({ plannedIds: [] });
          const perm = await Notifications.getPermissionsAsync().catch(() => null);
          if (!perm?.granted) return;
          const ids: string[] = [];
          for (const r of planGoalReminders(goals, auto, get())) {
            const id = await Notifications.scheduleNotificationAsync({
              content: { title: r.title, body: r.body, sound: get().sound, data: { route: r.route } },
              trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
            }).catch(() => undefined);
            if (id) ids.push(id);
          }
          set({ plannedIds: ids });
        }).catch(() => undefined);
        return planning;
      },
    }),
    { name: 'tariq.goalSettings.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ set: _s, replan: _r, ...rest }) => rest },
  ),
);

/** Ask once for notification permission (when a goal starts or a reminder is turned on). */
export async function askGoalReminderPermission() {
  if (!canScheduleReminders) return false;
  const perm = await Notifications.requestPermissionsAsync().catch(() => null);
  return !!perm?.granted;
}
