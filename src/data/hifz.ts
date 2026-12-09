// Hifz progress (memorised ayat per surah) and the daily revision reminder.
// Saved on the device with Zustand.
//
// The reminder is one daily notification. Its text names the memorised surah
// revised longest ago, and it is rescheduled whenever that changes, so each
// day points to the next surah to revise.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { surahByNumber } from './quran';
import { cancelReminder, scheduleDaily } from '@/lib/dailyReminder';

export const REVISION_TIMES = ['05:30', '13:30', '20:30', '22:00'];

type State = {
  /** surah number -> memorised ayah numbers (sorted) */
  memorised: Record<string, number[]>;
  /** surah number -> last revised (ms) */
  revised: Record<string, number>;
  reminder: { enabled: boolean; time: string; id?: string };
};
type Actions = {
  toggle: (surah: number, ayah: number) => void;
  markRange: (surah: number, from: number, to: number) => void;
  markRevised: (surah: number) => void;
  setReminder: (patch: Partial<Omit<State['reminder'], 'id'>>) => void;
  /** Reschedules the reminder from the current progress. */
  replan: () => Promise<void>;
};

export const useHifz = create<State & Actions>()(
  persist(
    (set, get) => {
      const changed = () => void get().replan();
      return {
        memorised: {},
        revised: {},
        reminder: { enabled: false, time: '20:30' },
        toggle: (surah, ayah) => {
          const cur = get().memorised[surah] ?? [];
          const next = cur.includes(ayah) ? cur.filter((x) => x !== ayah) : [...cur, ayah].sort((a, b) => a - b);
          set({ memorised: { ...get().memorised, [surah]: next } });
          changed();
        },
        markRange: (surah, from, to) => {
          const all = new Set(get().memorised[surah] ?? []);
          for (let a = from; a <= to; a++) all.add(a);
          set({ memorised: { ...get().memorised, [surah]: [...all].sort((a, b) => a - b) }, revised: { ...get().revised, [surah]: Date.now() } });
          changed();
        },
        markRevised: (surah) => {
          set({ revised: { ...get().revised, [surah]: Date.now() } });
          changed();
        },
        setReminder: (patch) => {
          set({ reminder: { ...get().reminder, ...patch } });
          changed();
        },
        replan: async () => {
          const { reminder } = get();
          await cancelReminder(reminder.id);
          const next = nextToRevise(get());
          let id: string | undefined;
          if (reminder.enabled && next) {
            const s = surahByNumber(next.surah);
            id = await scheduleDaily(reminder.time, {
              title: 'Time to revise your Hifz',
              body: `Revise ${s.name}, ${rangeLabel(next.ayat)}. A few minutes keeps it firm in your heart.`,
              sound: true,
              route: `/quran/${next.surah}?ayah=${next.ayat[0]}`,
            });
          }
          set({ reminder: { ...get().reminder, id } });
        },
      };
    },
    { name: 'tariq.hifz.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ memorised, revised, reminder }) => ({ memorised, revised, reminder }) },
  ),
);

/** The memorised surah revised longest ago. */
export function nextToRevise(s: Pick<State, 'memorised' | 'revised'>): { surah: number; ayat: number[] } | null {
  const surahs = Object.entries(s.memorised).filter(([, a]) => a.length).map(([k, a]) => ({ surah: Number(k), ayat: a }));
  if (!surahs.length) return null;
  return surahs.sort((a, b) => (s.revised[a.surah] ?? 0) - (s.revised[b.surah] ?? 0))[0];
}

/** "ayat 1–4", "ayah 7", "ayat 1–3, 5". */
export function rangeLabel(ayat: number[]): string {
  const parts: string[] = [];
  for (let i = 0; i < ayat.length; ) {
    let j = i;
    while (j + 1 < ayat.length && ayat[j + 1] === ayat[j] + 1) j++;
    parts.push(i === j ? `${ayat[i]}` : `${ayat[i]}–${ayat[j]}`);
    i = j + 1;
  }
  return `${ayat.length === 1 ? 'ayah' : 'ayat'} ${parts.join(', ')}`;
}

export const memorisedCount = (s: Pick<State, 'memorised'>) => Object.values(s.memorised).reduce((n, a) => n + a.length, 0);
