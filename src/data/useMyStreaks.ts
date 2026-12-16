// The current user's streaks across the app, in one place.
// Quran counts the saved reading days and Tahajjud its saved nights. Tasbih and azkar
// history isn't kept per day yet, so those only show today (1 or 0), never a made-up number.
import type { IconName } from '@/components/ui';
import { dayKey } from './buddyStreaks';
import { useDevotion } from './DevotionContext';
import { buddySummary, useSocial } from './social';
import { useTahajjud } from './TahajjudContext';

export type MyStreak = { id: string; label: string; days: number; icon: IconName; color: string; doneToday: boolean };

/** Days in a row up to today, or up to yesterday while today isn't done. Days are "YYYY-MM-DD" keys. */
function daysInARow(days: string[]) {
  const done = new Set(days);
  const c = new Date();
  if (!done.has(dayKey(c))) c.setDate(c.getDate() - 1);
  let n = 0;
  while (done.has(dayKey(c))) {
    n++;
    c.setDate(c.getDate() - 1);
  }
  return n;
}

export function useMyStreaks() {
  const t = useTahajjud();
  const d = useDevotion();
  const { buddies } = useSocial();

  const quranToday = !!d.lastRead && new Date(d.lastRead.at).toDateString() === new Date().toDateString();
  const tasbihToday = d.tasbihDay === new Date().toDateString();
  const azkarToday = Object.values(d.azkarCounts).some((n) => n > 0);

  const streaks: MyStreak[] = [
    { id: 'tahajjud', label: 'Tahajjud', days: t.streak, icon: 'moon-waning-crescent', color: '#A78BFA', doneToday: t.prayedTonight > 0 },
    { id: 'tasbih', label: 'Tasbih', days: tasbihToday ? 1 : 0, icon: 'fingerprint', color: '#4EDEA3', doneToday: tasbihToday },
    { id: 'quran', label: 'Quran', days: daysInARow(d.quranDays ?? []), icon: 'book-open-page-variant', color: '#60A5FA', doneToday: quranToday },
    { id: 'azkar', label: 'Azkar', days: azkarToday ? 1 : 0, icon: 'hands-pray', color: '#F472B6', doneToday: azkarToday },
  ];
  const best = buddies.reduce((m, b) => Math.max(m, buddySummary(b).days), 0);
  return { streaks, bestBuddy: best, total: streaks.reduce((a, s) => a + s.days, 0) };
}
