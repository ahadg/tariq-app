// Goals (free: one active goal; Tariq+: unlimited). Pick a goal, choose 7, 21 or
// 40 days, and tick its daily deeds. A day counts when every deed is done.
// Replaces the old Garden of Istighfar (its counter lives on in the Tawbah goal).
//
// Sources are from the Quran and sahih/hasan hadith. Please have a qualified
// scholar review before release.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { IconName } from '@/components/ui';

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
};

export type GoalDeed = {
  id: string;
  title: string;
  detail?: string;
  source?: string;
  /** A counted deed, e.g. istighfar 100 times. */
  target?: number;
  /** Ticked automatically from data the app already has. */
  auto?: 'prayers5' | 'quranRead';
  /** The words a counted deed is said with (default: istighfar). */
  zikr?: { ar: string; latin: string; en: string };
};

export type GoalTemplate = {
  id: string;
  title: string;
  tagline: string;
  icon: IconName;
  colors: [string, string];
  why: { text: string; source: string };
  deeds: GoalDeed[];
};

export const ISTIGHFAR = { ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', latin: 'Astaghfirullaha wa atubu ilayh', en: 'I seek Allah’s forgiveness and turn to Him in repentance.' };

export const GOAL_TEMPLATES: GoalTemplate[] = [
  {
    id: 'tawbah',
    title: 'Tawbah',
    tagline: 'Turn back to Allah after a sin',
    icon: 'weather-sunset-up',
    colors: ['#FDBA74', '#F472B6'],
    why: { text: 'Say: O My servants who have wronged themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins.', source: 'Quran 39:53' },
    deeds: [
      { id: 'istighfar', title: 'Istighfar 100 times', detail: 'The Prophet (peace be upon him) said: “I seek Allah’s forgiveness a hundred times a day.”', source: 'Muslim 2702', target: 100 },
      { id: 'sayyid', title: 'Sayyid al-Istighfar', detail: 'Said with certainty in the morning or evening: whoever dies that day or night is among the people of Jannah.', source: 'Bukhari 6306' },
      { id: 'rakahs', title: 'Two rak’ahs of repentance', detail: 'Whoever sins, then purifies himself, prays and asks forgiveness, Allah forgives him.', source: 'Tirmidhi 406, Abu Dawud 1521' },
      { id: 'away', title: 'I stayed away from it today', detail: 'Part of tawbah is leaving the sin and resolving not to return.', source: 'Quran 3:135' },
    ],
  },
  {
    id: 'rizq',
    title: 'Seeking rizq',
    tagline: 'Ask Allah for provision, His way',
    icon: 'hand-coin-outline',
    colors: ['#6EE7B7', '#10B981'],
    why: { text: 'Whoever is mindful of Allah, He will make a way out for him and provide for him from where he does not expect. And whoever relies on Allah, He is sufficient for him.', source: 'Quran 65:2–3' },
    deeds: [
      { id: 'istighfar', title: 'Istighfar', detail: '“Ask forgiveness of your Lord… He will send rain upon you in abundance and give you wealth and children.”', source: 'Quran 71:10–12' },
      { id: 'shukr', title: 'Thanked Allah: Alhamdulillah', detail: '“If you are grateful, I will surely increase you.”', source: 'Quran 14:7' },
      { id: 'kin', title: 'Kept a family tie', detail: 'Whoever wants his provision expanded and his life lengthened should keep ties of kinship.', source: 'Bukhari 5986' },
      { id: 'sadaqah', title: 'Gave sadaqah', detail: 'Charity does not decrease wealth.', source: 'Muslim 2588' },
      { id: 'halal', title: 'Worked for halal earnings', detail: 'No one eats better food than what he earns with his own hands.', source: 'Bukhari 2072' },
      { id: 'tawakkul', title: 'Relied on Allah and made du’a', detail: 'If you relied on Allah as He deserves, He would provide for you as He provides for the birds.', source: 'Tirmidhi 2344' },
    ],
  },
  {
    id: 'prayer',
    title: 'Prayers on time',
    tagline: 'Guard all five, every day',
    icon: 'mosque',
    colors: ['#FDE68A', '#F59E0B'],
    why: { text: 'The most beloved deed to Allah is prayer at its proper time.', source: 'Bukhari 527' },
    deeds: [
      { id: 'five', title: 'All five prayers', detail: 'Ticked when you log all five in the Prayer tab.', source: 'Bukhari 527', auto: 'prayers5' },
      { id: 'rawatib', title: 'Sunnah prayers with them', detail: 'Twelve voluntary rak’ahs a day: a house is built in Jannah.', source: 'Muslim 728' },
    ],
  },
  {
    id: 'quran',
    title: 'Daily Quran',
    tagline: 'A little, every single day',
    icon: 'book-open-page-variant',
    colors: ['#FDE68A', '#60A5FA'],
    why: { text: 'The most beloved deeds to Allah are the most constant, even if small.', source: 'Bukhari 6464' },
    deeds: [
      { id: 'read', title: 'Read some Quran', detail: 'Ticked when you read in Tariq.', source: 'Abu Dawud 1464', auto: 'quranRead' },
      { id: 'reflect', title: 'Reflected on one ayah', detail: '“A blessed Book… that they may reflect upon its verses.”', source: 'Quran 38:29' },
    ],
  },
  {
    id: 'dhikr',
    title: 'Light on the tongue',
    tagline: 'Daily dhikr, heavy on the Scale',
    icon: 'star-four-points-outline',
    colors: ['#A7F3D0', '#2DD4BF'],
    why: { text: 'O you who believe, remember Allah with much remembrance, and glorify Him morning and evening.', source: 'Quran 33:41–42' },
    deeds: [
      { id: 'subhan', title: 'SubhanAllahi wa bihamdihi 100 times', detail: 'Whoever says it a hundred times in a day, his sins are wiped away even if they are like the foam of the sea.', source: 'Bukhari 6405', target: 100, zikr: { ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', latin: 'SubhanAllahi wa bihamdihi', en: 'Glory be to Allah and praise be to Him.' } },
      { id: 'tahlil', title: 'La ilaha illallah… 100 times', detail: 'Like freeing ten slaves; a hundred good deeds written, a hundred sins wiped away, and protection from Shaytan until evening.', source: 'Bukhari 3293', target: 100, zikr: { ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', latin: 'La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa ‘ala kulli shay’in qadir', en: 'None has the right to be worshipped but Allah alone, without partner. His is the dominion and His the praise, and He has power over all things.' } },
      { id: 'heavy', title: 'SubhanAllahi wa bihamdihi, SubhanAllahil ‘Azim', detail: 'Two words light on the tongue, heavy on the Scale, beloved to the Most Merciful.', source: 'Bukhari 6682' },
      { id: 'salawat', title: 'Salawat on the Prophet ﷺ', detail: 'Whoever sends blessings on me once, Allah sends blessings on him ten times.', source: 'Muslim 408' },
    ],
  },
  {
    id: 'kindness',
    title: 'Small kindnesses',
    tagline: 'Everyday sadaqah anyone can give',
    icon: 'hand-heart-outline',
    colors: ['#FBCFE8', '#F472B6'],
    why: { text: 'Every good deed is charity.', source: 'Bukhari 6021' },
    deeds: [
      { id: 'duha', title: 'Prayed Duha', detail: 'Each morning every joint of yours owes a charity… two rak’ahs of Duha suffice for it all.', source: 'Muslim 720' },
      { id: 'smile', title: 'Smiled at someone', detail: 'Your smile in the face of your brother is charity. Removing a stone, thorn or bone from the road is charity too.', source: 'Tirmidhi 1956' },
      { id: 'anger', title: 'Held back my anger', detail: 'Whoever restrains anger when able to act on it, Allah will call him before all creation on the Day of Resurrection.', source: 'Abu Dawud 4777' },
      { id: 'secret', title: 'Gave something in secret', detail: 'Among the seven in Allah’s shade: one who gives charity so secretly his left hand does not know what his right gave. Even a little counts.', source: 'Bukhari 1423' },
    ],
  },
  {
    id: 'habit',
    title: 'Leave a bad habit',
    tagline: 'One day at a time, with Allah’s help',
    icon: 'shield-check-outline',
    colors: ['#C4B5FD', '#7C3AED'],
    why: { text: 'Those who, when they do wrong, remember Allah and seek forgiveness… and do not persist in what they did while they know.', source: 'Quran 3:135' },
    deeds: [
      { id: 'away', title: 'I stayed away from it today' },
      { id: 'dhikr', title: 'Remembered Allah when the urge came', detail: 'SubhanAllahi wa bihamdihi, a hundred times a day: sins are wiped away even if like the foam of the sea.', source: 'Bukhari 6405' },
      { id: 'dua', title: 'Asked Allah for help', detail: '“You alone we worship and You alone we ask for help.”', source: 'Quran 1:5' },
    ],
  },
];

export const GOAL_LENGTHS = [7, 21, 40];
export const FREE_GOALS = 1;

export type Goal = {
  id: string;
  templateId: string; // 'custom' for your own
  title: string;
  icon: IconName;
  colors: [string, string];
  days: number;
  start: string; // dayKey
  deeds: GoalDeed[];
  /** dayKey -> deed ids done that day */
  log: Record<string, string[]>;
  /** dayKey -> count for counted deeds, keyed `${deedId}` */
  counts: Record<string, Record<string, number>>;
};

export const templateById = (id: string) => GOAL_TEMPLATES.find((t) => t.id === id);

type State = { goals: Goal[] };
type Actions = {
  start: (t: GoalTemplate | { title: string; deeds: string[] }, days: number) => string;
  remove: (id: string) => void;
  toggle: (goalId: string, deedId: string) => void;
  count: (goalId: string, deedId: string, target: number) => void;
};

export const useGoals = create<State & Actions>()(
  persist(
    (set, get) => {
      const patch = (id: string, fn: (g: Goal) => Goal) => set({ goals: get().goals.map((g) => (g.id === id ? fn(g) : g)) });
      return {
        goals: [],
        start: (t, days) => {
          const id = `g${Date.now()}`;
          const goal: Goal =
            'id' in t
              ? { id, templateId: t.id, title: t.title, icon: t.icon, colors: t.colors, days, start: dayKey(), deeds: t.deeds, log: {}, counts: {} }
              : { id, templateId: 'custom', title: t.title, icon: 'flag-variant-outline', colors: ['#93C5FD', '#2DD4BF'], days, start: dayKey(), deeds: t.deeds.map((title, i) => ({ id: `c${i}`, title })), log: {}, counts: {} };
          set({ goals: [goal, ...get().goals] });
          return id;
        },
        remove: (id) => set({ goals: get().goals.filter((g) => g.id !== id) }),
        toggle: (goalId, deedId) =>
          patch(goalId, (g) => {
            const k = dayKey();
            const today = g.log[k] ?? [];
            return { ...g, log: { ...g.log, [k]: today.includes(deedId) ? today.filter((x) => x !== deedId) : [...today, deedId] } };
          }),
        count: (goalId, deedId, target) =>
          patch(goalId, (g) => {
            const k = dayKey();
            const c = g.counts[k] ?? {};
            const n = Math.min(target, (c[deedId] ?? 0) + 1);
            const today = g.log[k] ?? [];
            const log = n >= target && !today.includes(deedId) ? { ...g.log, [k]: [...today, deedId] } : g.log;
            return { ...g, counts: { ...g.counts, [k]: { ...c, [deedId]: n } }, log };
          }),
      };
    },
    { name: 'tariq.goals.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ goals }) => ({ goals }) },
  ),
);

/** Auto deeds come from what the rest of the app tracks. */
export type AutoSource = { prayers: Record<string, string[]>; quranDays: string[] };

export function deedDone(g: Goal, deed: GoalDeed, key: string, auto: AutoSource) {
  if (deed.auto === 'prayers5') return (auto.prayers[key]?.length ?? 0) >= 5;
  if (deed.auto === 'quranRead') return auto.quranDays.includes(key);
  return (g.log[key] ?? []).includes(deed.id);
}

export const dayComplete = (g: Goal, key: string, auto: AutoSource) => g.deeds.every((d) => deedDone(g, d, key, auto));

export type GoalProgress = { day: number; done: number; streak: number; finished: boolean; days: { key: string; state: 'done' | 'missed' | 'today' | 'future' }[] };

export function goalProgress(g: Goal, auto: AutoSource): GoalProgress {
  const today = dayKey();
  const days = Array.from({ length: g.days }, (_, i) => {
    const key = addDays(g.start, i);
    const state: GoalProgress['days'][number]['state'] = key > today ? 'future' : dayComplete(g, key, auto) ? 'done' : key === today ? 'today' : 'missed';
    return { key, state };
  });
  const idx = days.findIndex((d) => d.key === today);
  let streak = 0;
  for (let i = (idx === -1 ? days.length : idx + 1) - 1; i >= 0; i--) {
    if (days[i].state === 'done') streak++;
    else if (days[i].state === 'today') continue;
    else break;
  }
  return { day: idx === -1 ? g.days : idx + 1, done: days.filter((d) => d.state === 'done').length, streak, finished: idx === -1 && today > g.start, days };
}
