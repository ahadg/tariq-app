// Levels of Jannah (Darajat), Tariq+. Tracks "steps of striving": deeds that
// authentic sources say raise a person's rank. It never says where anyone is in
// Jannah. Only Allah knows that. Steps count effort, nothing more.
//
// Sources (please have a qualified scholar review before release):
// - 100 levels, Al-Firdaus the highest; ask Allah for it: Bukhari 2790.
// - "Allah will raise those who believe and those given knowledge by degrees": Quran 58:11.
// - Each prostration raises a degree: Muslim 488.
// - Wudu done well in hardship, many steps to the masjid, waiting for the next prayer: Muslim 251.
// - "Recite and rise": Abu Dawud 1464, Tirmidhi 2914 (hasan sahih).
// - A word pleasing to Allah raises degrees: Bukhari 6478.
// - A house in the highest part of Jannah for good character: Abu Dawud 4800 (hasan).
// - Caring for an orphan, near the Prophet ﷺ in Jannah: Bukhari 5304.
// Left out on purpose: Ibn Majah 3660 (child's istighfar), graded differently, weak per al-Albani.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { IconName } from '@/components/ui';
import { cancelReminder, canScheduleReminders, scheduleDaily } from '@/lib/dailyReminder';

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const LEVELS_HADITH = {
  text: 'In Paradise there are a hundred levels, between each two is like the distance between the heavens and the earth. So when you ask Allah, ask Him for Al-Firdaus, for it is the middle and highest part of Paradise. Above it is the Throne of the Most Merciful, and from it flow the rivers of Paradise.',
  source: 'Bukhari 2790',
};

export const FIRDAUS_DUA = {
  ar: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْفِرْدَوْسَ الْأَعْلَى',
  latin: 'Allahumma inni as’aluka al-Firdawsa al-A‘la',
  en: 'O Allah, I ask You for Al-Firdaus, the highest.',
  note: 'The Prophet (peace be upon him) told us to ask Allah for Al-Firdaus (Bukhari 2790). These are simple words to ask with; any sincere words are fine.',
};

export type RisingDeed = { id: string; title: string; why: string; source: string; icon: IconName; color: string };

/** Deeds you tick yourself. */
export const RISING_DEEDS: RisingDeed[] = [
  { id: 'sujood', title: 'Extra prostrations', why: 'Every sajdah for Allah raises you a degree and removes a sin. Pray a voluntary prayer.', source: 'Muslim 488', icon: 'human-handsdown', color: '#F5C869' },
  { id: 'wudu', title: 'Wudu done well when it’s hard', why: 'Among the things by which Allah raises ranks: wudu done well in hardship.', source: 'Muslim 251', icon: 'water-outline', color: '#60A5FA' },
  { id: 'masjid', title: 'Walked to the masjid', why: 'Many steps to the masjid raise ranks.', source: 'Muslim 251', icon: 'walk', color: '#2DD4BF' },
  { id: 'waiting', title: 'Waited for the next prayer', why: 'Waiting from one prayer to the next: “That is ribat.”', source: 'Muslim 251', icon: 'timer-sand', color: '#A78BFA' },
  { id: 'quran', title: 'Recited Quran', why: '“Recite and rise, for your rank is at the last verse you recite.” Counted automatically when you read in Tariq.', source: 'Abu Dawud 1464, Tirmidhi 2914', icon: 'book-open-page-variant', color: '#FDE68A' },
  { id: 'word', title: 'Said a good word', why: 'A word that pleases Allah, said without a second thought, can raise you degrees.', source: 'Bukhari 6478', icon: 'message-text-outline', color: '#4EDEA3' },
  { id: 'character', title: 'Good character', why: 'Left an argument even when right, or avoided lying even in jest: a house in the highest part of Jannah.', source: 'Abu Dawud 4800', icon: 'hand-heart-outline', color: '#F472B6' },
  { id: 'knowledge', title: 'Learned something of the deen', why: '“Allah will raise those who believe and those given knowledge by degrees.”', source: 'Quran 58:11', icon: 'school-outline', color: '#FB923C' },
  { id: 'orphan', title: 'Cared for an orphan', why: '“I and the one who cares for an orphan will be in Paradise like this,” and he joined two fingers.', source: 'Bukhari 5304', icon: 'account-child-outline', color: '#93C5FD' },
];

export const WEEKLY_GOALS = [35, 70, 105];

export type DuaReminder = { enabled: boolean; time: string; notificationId?: string };

type State = {
  /** dayKey -> deed ids ticked that day (includes 'firdaus' for the dua) */
  log: Record<string, string[]>;
  weeklyGoal: number;
  duaReminder: DuaReminder;
};

type Actions = {
  toggle: (deedId: string) => void;
  setGoal: (n: number) => void;
  setDuaReminder: (patch: Partial<Pick<DuaReminder, 'enabled' | 'time'>>, sound: boolean) => Promise<void>;
};

export const useDarajat = create<State & Actions>()(
  persist(
    (set, get) => ({
      log: {},
      weeklyGoal: 70,
      duaReminder: { enabled: false, time: '21:15' },
      toggle: (deedId) => {
        const k = dayKey();
        const today = get().log[k] ?? [];
        set({ log: { ...get().log, [k]: today.includes(deedId) ? today.filter((x) => x !== deedId) : [...today, deedId] } });
      },
      setGoal: (weeklyGoal) => set({ weeklyGoal }),
      setDuaReminder: async (patch, sound) => {
        const old = get().duaReminder;
        await cancelReminder(old.notificationId);
        const next: DuaReminder = { ...old, ...patch, notificationId: undefined };
        if (next.enabled) {
          next.notificationId = await scheduleDaily(next.time, { title: 'Ask Allah for Al-Firdaus 🤲', body: '“When you ask Allah, ask Him for Al-Firdaus.” (Bukhari 2790)', sound, route: '/jannah' });
          if (canScheduleReminders && !next.notificationId) next.enabled = false;
        }
        set({ duaReminder: next });
      },
    }),
    { name: 'tariq.darajat.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ log, weeklyGoal, duaReminder }) => ({ log, weeklyGoal, duaReminder }) },
  ),
);

/** What happened on one day, from your own ticks plus what Tariq already tracks. */
export type DaySteps = { prayers: number; tahajjud: boolean; quran: boolean; ticked: string[]; total: number };

export function stepsForDay(key: string, src: { prayers: Record<string, string[]>; nights: Record<string, number>; quranDays: string[]; log: Record<string, string[]> }): DaySteps {
  const prayers = src.prayers[key]?.length ?? 0;
  const tahajjud = (src.nights[key] ?? 0) > 0;
  const autoQuran = src.quranDays.includes(key);
  const ticked = src.log[key] ?? [];
  const quran = autoQuran || ticked.includes('quran');
  // One step per deed. Quran counts once whether read in Tariq or ticked by hand.
  const total = prayers + (tahajjud ? 1 : 0) + (quran ? 1 : 0) + ticked.filter((x) => x !== 'quran').length;
  return { prayers, tahajjud, quran, ticked, total };
}
