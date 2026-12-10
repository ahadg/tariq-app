// The current user's streaks across the app, in one place.
// Prayer / tasbih / Quran / azkar history isn't persisted per day yet, so those
// use SAMPLE baselines plus today's real activity; Tahajjud and buddy streaks are real.
import type { IconName } from '@/components/ui';
import { useDevotion } from './DevotionContext';
import { usePrayers } from './PrayerContext';
import { buddySummary, useSocial } from './social';
import { useTahajjud } from './TahajjudContext';

export type MyStreak = { id: string; label: string; days: number; icon: IconName; color: string; doneToday: boolean };

const BASE = { prayer: 12, tasbih: 9, quran: 5, azkar: 4 }; // SAMPLE until daily history is stored

export function useMyStreaks() {
  const { fulfilled } = usePrayers();
  const t = useTahajjud();
  const d = useDevotion();
  const { buddies } = useSocial();

  const quranToday = !!d.lastRead && new Date(d.lastRead.at).toDateString() === new Date().toDateString();
  const azkarToday = Object.values(d.azkarCounts).some((n) => n > 0);

  const streaks: MyStreak[] = [
    // { id: 'prayer', label: 'Prayers', days: BASE.prayer + (fulfilled === 5 ? 1 : 0), icon: 'mosque', color: '#F5C869', doneToday: fulfilled === 5 },
    { id: 'tahajjud', label: 'Tahajjud', days: t.streak, icon: 'moon-waning-crescent', color: '#A78BFA', doneToday: t.prayedTonight > 0 },
    { id: 'tasbih', label: 'Tasbih', days: BASE.tasbih, icon: 'fingerprint', color: '#4EDEA3', doneToday: d.tasbihDay === new Date().toDateString() },
    { id: 'quran', label: 'Quran', days: BASE.quran + (quranToday ? 1 : 0), icon: 'book-open-page-variant', color: '#60A5FA', doneToday: quranToday },
    { id: 'azkar', label: 'Azkar', days: BASE.azkar + (azkarToday ? 1 : 0), icon: 'hands-pray', color: '#F472B6', doneToday: azkarToday },
  ];
  const best = buddies.reduce((m, b) => Math.max(m, buddySummary(b).days), 0);
  return { streaks, bestBuddy: best, total: streaks.reduce((a, s) => a + s.days, 0) };
}
