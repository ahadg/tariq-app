// What people are doing right now, from the server's live counts
// (src/server/live.ts). Nothing is shown until the server has answered.
import type { Href } from 'expo-router';
import type { IconName } from '@/components/ui';
import type { PrayerClock } from '@/lib/prayerClock';
import type { LiveSummary } from '@/server/live';

export type LiveActivity = {
  id: string;
  /** Reads after the number: "1,284 reciting azkar". */
  doing: string;
  title: string;
  count: number;
  icon: IconName;
  color: string;
  href: Href;
  action: string;
};

/** Tahajjud leads at night; the open prayer leads by day. */
export function liveActivities({ current, isNight }: PrayerClock, counts?: LiveSummary['counts']): LiveActivity[] {
  const n = (id: keyof LiveSummary['counts']) => counts?.[id] ?? 0;
  const all: LiveActivity[] = [
    { id: 'quran', doing: 'reading Quran', title: 'Reading Quran', count: n('quran'), icon: 'book-open-page-variant', color: '#60A5FA', href: '/quran', action: 'Join' },
    { id: 'tasbih', doing: 'doing tasbih', title: 'Doing tasbih', count: n('tasbih'), icon: 'dots-circle', color: '#F472B6', href: '/tasbih', action: 'Join' },
    { id: 'azkar', doing: 'reciting azkar', title: 'Reciting azkar', count: n('azkar'), icon: 'hands-pray', color: '#4EDEA3', href: '/azkar', action: 'Join' },
  ];
  if (current) all.unshift({ id: 'prayer', doing: `praying ${current.name}`, title: `Praying ${current.name}`, count: n('prayer'), icon: 'mosque', color: '#F5C869', href: '/prayer', action: 'Join' });
  if (isNight) all.unshift({ id: 'tahajjud', doing: 'up for Tahajjud', title: 'Up for Tahajjud', count: n('tahajjud'), icon: 'moon-waning-crescent', color: '#A78BFA', href: '/tahajjud', action: 'Join' });
  return all;
}
