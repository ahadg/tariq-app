// Friend (buddy) streaks, one per deed you keep together: Prayer, Tahajjud,
// Tasbih, Quran, Azkar. Your side counts by itself from what you do in the app;
// a day counts when BOTH of you did that deed. Friends only ever learn "done" or
// "not done", never how much or when.
// The pairs and their streaks live on the server (src/server/buddies.ts), which also
// sends the friend notifications; this file has the deeds, settings and test texts.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { IconName } from '@/components/ui';

export type StreakDeed = 'prayer' | 'tahajjud' | 'tasbih' | 'quran' | 'azkar';

export const STREAK_DEEDS: { id: StreakDeed; label: string; icon: IconName; color: string; did: string; todo: string }[] = [
  { id: 'prayer', label: 'Prayer', icon: 'mosque', color: '#F5C869', did: 'prayed all five', todo: 'pray all five' },
  { id: 'tahajjud', label: 'Tahajjud', icon: 'moon-waning-crescent', color: '#A78BFA', did: 'prayed Tahajjud', todo: 'pray Tahajjud' },
  { id: 'tasbih', label: 'Tasbih', icon: 'fingerprint', color: '#4EDEA3', did: 'finished their tasbih', todo: 'do your tasbih' },
  { id: 'quran', label: 'Quran', icon: 'book-open-page-variant', color: '#60A5FA', did: 'read Quran', todo: 'read some Quran' },
  { id: 'azkar', label: 'Azkar', icon: 'hands-pray', color: '#F472B6', did: 'said their azkar', todo: 'say your azkar' },
];
export const deedInfo = (id: StreakDeed) => STREAK_DEEDS.find((d) => d.id === id)!;

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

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
};
type Actions = {
  set: (patch: Partial<State>) => void;
};

export const RISK_PRESETS = [
  { label: 'After Isha', time: '21:30' },
  { label: 'Before bed', time: '22:30' },
];

export const useBuddySettings = create<State & Actions>()(
  persist(
    (set) => ({
      friendDid: { enabled: true },
      atRisk: { enabled: true, time: '21:30' },
      morning: { enabled: true },
      shareMode: 'ask',
      sound: true,
      prayerSharedOn: null,
      prayerAskedOn: null,
      celebrated: [],
      set: (patch) => set(patch),
    }),
    { name: 'tariq.buddySettings.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ set: _s, ...rest }) => rest },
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
