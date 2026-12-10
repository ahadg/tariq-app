// What people are doing right now.
// Real counts come from the server (src/server/live.ts) once it answers; until
// then, and whenever it can't be reached, these SAMPLE numbers are shown and
// labelled "Live demo".
import type { Href } from 'expo-router';
import type { IconName } from '@/components/ui';
import type { PrayerClock } from '@/lib/prayerClock';
import { COMMUNITY_SAMPLE } from './tahajjud';

import type { LiveSummary } from '@/server/live';

export const liveLabel = (real: LiveSummary | null) => (real ? 'Live' : 'Live demo');

export const AZKAR_NOW = 1284;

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
  /** Planned for tonight, not happening this minute. */
  later?: boolean;
};

/** Tahajjud leads at night; the open prayer leads by day. */
export function liveActivities({ current, isNight }: PrayerClock, real: LiveSummary | null = null): LiveActivity[] {
  const n = (id: keyof LiveSummary['counts'], sample: number) => (real ? real.counts[id] ?? 0 : sample);
  const prayer: LiveActivity[] = current
    ? [{ id: 'prayer', doing: `praying ${current.name}`, title: `Praying ${current.name}`, count: n('prayer', 3412), icon: 'mosque', color: '#F5C869', href: '/prayer', action: 'Join' }]
    : [];
  const tahajjud: LiveActivity = isNight
    ? { id: 'tahajjud', doing: 'up for Tahajjud', title: 'Up for Tahajjud', count: n('tahajjud', COMMUNITY_SAMPLE.awakeNow), icon: 'moon-waning-crescent', color: '#A78BFA', href: '/tahajjud', action: 'Join' }
    : { id: 'tahajjud', doing: 'Tahajjud alarms', title: 'Tahajjud alarms tonight', count: COMMUNITY_SAMPLE.alarmsTonight, icon: 'alarm', color: '#A78BFA', href: '/tahajjud', action: 'Set mine', later: true };
  const rest: LiveActivity[] = [
    { id: 'quran', doing: 'reading Quran', title: 'Reading Quran', count: n('quran', 2730), icon: 'book-open-page-variant', color: '#60A5FA', href: '/quran', action: 'Join' },
    { id: 'tasbih', doing: 'doing tasbih', title: 'Doing tasbih', count: n('tasbih', 1906), icon: 'dots-circle', color: '#F472B6', href: '/tasbih', action: 'Join' },
    { id: 'azkar', doing: 'reciting azkar', title: 'Reciting azkar', count: n('azkar', AZKAR_NOW), icon: 'hands-pray', color: '#4EDEA3', href: '/azkar', action: 'Join' },
  ];
  // The server has no count of alarms set, so the daytime alarm item only shows with the sample.
  if (!isNight && real) return [...prayer, ...rest];
  return isNight ? [tahajjud, ...prayer, ...rest] : [...prayer, ...rest, tahajjud];
}

/** No names: good deeds stay between a person and Allah. */
export const LIVE_MOMENTS: { text: string; activity: string }[] = [
  { text: 'Someone in Lahore finished 33 tasbih', activity: 'tasbih' },
  { text: 'Someone in Cairo opened Surah Ya-Sin', activity: 'quran' },
  { text: 'Someone in Istanbul finished their azkar', activity: 'azkar' },
  { text: 'Someone in Jakarta just prayed', activity: 'prayer' },
  { text: 'Someone in Multan set a Tahajjud alarm', activity: 'tahajjud' },
  { text: 'Someone in London finished a juz', activity: 'quran' },
];
