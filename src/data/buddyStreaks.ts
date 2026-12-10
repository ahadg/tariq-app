// Friend (buddy) streaks, one per deed you keep together: Prayer, Tahajjud,
// Tasbih, Quran, Azkar. Your side counts by itself from what you do in the app;
// a day counts when BOTH of you did that deed. Friends only ever learn "done" or
// "not done", never how much or when.
//
// Until the backend exists, friends' activity is SAMPLE data and the friend
// notifications ("Zayd did his tasbih", "your streak ends at midnight",
// morning update) are only shown through the test buttons. The backend will:
// store buddy pairs + shared deeds, receive "done" events, push notification 1 to
// the friend, and send 3 and 4 at each person's local time.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { IconName } from '@/components/ui';
import { cancelReminder, canScheduleReminders } from '@/lib/dailyReminder';
import { timeToMinutes } from './tahajjud';

export type StreakDeed = 'prayer' | 'tahajjud' | 'tasbih' | 'quran' | 'azkar';

export const STREAK_DEEDS: { id: StreakDeed; label: string; icon: IconName; color: string; did: string; todo: string }[] = [
  { id: 'prayer', label: 'Prayer', icon: 'mosque', color: '#F5C869', did: 'prayed all five', todo: 'pray all five' },
  { id: 'tahajjud', label: 'Tahajjud', icon: 'moon-waning-crescent', color: '#A78BFA', did: 'prayed Tahajjud', todo: 'pray Tahajjud' },
  { id: 'tasbih', label: 'Tasbih', icon: 'fingerprint', color: '#4EDEA3', did: 'finished their tasbih', todo: 'do your tasbih' },
  { id: 'quran', label: 'Quran', icon: 'book-open-page-variant', color: '#60A5FA', did: 'read Quran', todo: 'read some Quran' },
  { id: 'azkar', label: 'Azkar', icon: 'hands-pray', color: '#F472B6', did: 'said their azkar', todo: 'say your azkar' },
];
export const deedInfo = (id: StreakDeed) => STREAK_DEEDS.find((d) => d.id === id)!;

export type DeedStreak = {
  days: number;
  /** last day you both did it */
  lastBoth: string | null;
  mineLast: string | null;
  theirsLast: string | null;
};

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const yesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
};

/** The flame to show: it stays lit through today if you both did it yesterday. */
export const liveDays = (s: DeedStreak) => (s.lastBoth === dayKey() || s.lastBoth === yesterdayKey() ? s.days : 0);

/** Record one side doing the deed today; grows the streak once both have. */
export function markDone(s: DeedStreak, side: 'mine' | 'theirs'): DeedStreak {
  const today = dayKey();
  const next = { ...s, [side === 'mine' ? 'mineLast' : 'theirsLast']: today };
  if (next.mineLast === today && next.theirsLast === today && s.lastBoth !== today) {
    next.days = s.lastBoth === yesterdayKey() ? s.days + 1 : 1;
    next.lastBoth = today;
  }
  return next;
}

export const newDeedStreak = (): DeedStreak => ({ days: 0, lastBoth: null, mineLast: null, theirsLast: null });

/** Today's state of one shared deed, for labels and reminders. */
export function deedToday(s: DeedStreak) {
  const today = dayKey();
  const mine = s.mineLast === today;
  const theirs = s.theirsLast === today;
  return { mine, theirs, both: mine && theirs, atRisk: !(mine && theirs) && liveDays(s) > 0 };
}

/* ---------- settings ---------- */

export type ShareMode = 'ask' | 'auto';
type Toggle = { enabled: boolean };
type State = {
  friendDid: Toggle;
  atRisk: Toggle & { time: string };
  morning: Toggle;
  shareMode: ShareMode;
  sound: boolean;
  /** dayKey when prayers were shared (ask mode), so we ask only once a day */
  prayerSharedOn: string | null;
  prayerAskedOn: string | null;
  /** badges already celebrated (personId:deed:days:day) */
  celebrated: string[];
  riskId?: string;
};
type Actions = {
  set: (patch: Partial<State>) => void;
  /** Local "streak at risk" reminder for tonight, from your own side only. */
  planRisk: (risky: { name: string; deed: StreakDeed; days: number; theirs: boolean }[]) => Promise<void>;
};

export const RISK_PRESETS = [
  { label: 'After Isha', time: '21:30' },
  { label: 'Before bed', time: '22:30' },
];

let planning = Promise.resolve();

export const useBuddySettings = create<State & Actions>()(
  persist(
    (set, get) => ({
      friendDid: { enabled: true },
      atRisk: { enabled: true, time: '21:30' },
      morning: { enabled: true },
      shareMode: 'ask',
      sound: true,
      prayerSharedOn: null,
      prayerAskedOn: null,
      celebrated: [],
      set: (patch) => set(patch),
      planRisk: (risky) => {
        planning = planning
          .then(async () => {
            if (!canScheduleReminders) return;
            await cancelReminder(get().riskId);
            set({ riskId: undefined });
            const { atRisk, sound } = get();
            if (!atRisk.enabled || !risky.length) return;
            const perm = await Notifications.getPermissionsAsync().catch(() => null);
            if (!perm?.granted) return;
            const m = timeToMinutes(atRisk.time);
            const now = new Date();
            const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(m / 60), m % 60);
            if (at <= now) return;
            const text = riskText(risky);
            const id = await Notifications.scheduleNotificationAsync({
              content: { title: text.title, body: text.body, sound, data: { route: '/messages' } },
              trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
            }).catch(() => undefined);
            set({ riskId: id });
          })
          .catch(() => undefined);
        return planning;
      },
    }),
    { name: 'tariq.buddySettings.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ set: _s, planRisk: _p, ...rest }) => rest },
  ),
);

/* ---------- notification texts (used by the reminders and the test buttons) ---------- */

export function friendDidText(name: string, deed: StreakDeed, days: number) {
  const d = deedInfo(deed);
  return { title: `${name} ${d.did} 🔥`, body: days ? `Your turn: ${d.todo} to keep your ${days}-day ${d.label.toLowerCase()} streak.` : `Your turn: ${d.todo} and start a ${d.label.toLowerCase()} streak together.` };
}

export function shareText(names: string[]) {
  const who = names.length > 2 ? `${names.slice(0, 2).join(', ')} and others` : names.join(' and ');
  return { title: 'You prayed all five, alhamdulillah', body: `Let ${who} know? It keeps your prayer streak going together.` };
}

export function riskText(risky: { name: string; deed: StreakDeed; days: number; theirs: boolean }[]) {
  const r = risky.sort((a, b) => b.days - a.days)[0];
  const d = deedInfo(r.deed);
  const more = risky.length > 1 ? ` (+${risky.length - 1} more)` : '';
  return {
    title: `Your ${r.days}-day ${d.label.toLowerCase()} streak with ${r.name} ends at midnight`,
    body: r.theirs ? `${r.name} already did theirs. Now it’s on you: ${d.todo}.${more}` : `Neither of you has done it yet. ${d.todo[0].toUpperCase()}${d.todo.slice(1)} and remind ${r.name}.${more}`,
  };
}

export function morningText(name: string, deed: StreakDeed, days: number, kept: boolean) {
  const d = deedInfo(deed);
  return kept
    ? { title: `${days} days of ${d.label.toLowerCase()} with ${name}`, body: 'You both kept it yesterday. May Allah accept it from you both.' }
    : { title: `Your ${d.label.toLowerCase()} streak with ${name} ended`, body: 'Start again today. The most beloved deeds are the constant ones, even if small.' };
}
