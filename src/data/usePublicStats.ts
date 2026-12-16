// The numbers other members can see on your profile, from what this phone has
// really saved. The server drops the ones you don't share.
import { dayKey } from './buddyStreaks';
import { useJannah } from './JannahContext';
import { useAnalytics } from './useAnalytics';
import { useMyStreaks } from './useMyStreaks';

export function usePublicStats(): Record<string, number> {
  const { streaks } = useMyStreaks();
  const prayerStreak = useAnalytics(30).streak;
  const { log } = useJannah().sched;
  const days = (id: string) => streaks.find((s) => s.id === id)?.days ?? 0;
  let deedsThisWeek = 0;
  for (let back = 0; back < 7; back++) {
    const d = new Date();
    d.setDate(d.getDate() - back);
    deedsThisWeek += log[dayKey(d)]?.length ?? 0;
  }
  return { prayerStreak, tahajjudStreak: days('tahajjud'), tasbihStreak: days('tasbih'), quranStreak: days('quran'), deedsThisWeek };
}
