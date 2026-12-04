// What people are doing right now.
// SAMPLE numbers and events until there is a server. When real counts are connected,
// set LIVE_IS_SAMPLE to false and every "demo" label in the app becomes "live".
import type { Href } from 'expo-router';
import type { IconName } from '@/components/ui';
import type { PrayerClock } from '@/lib/prayerClock';
import { COMMUNITY_SAMPLE } from './tahajjud';

export const LIVE_IS_SAMPLE = true;
export const LIVE_LABEL = LIVE_IS_SAMPLE ? 'Live demo' : 'Live';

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
export function liveActivities({ current, isNight }: PrayerClock): LiveActivity[] {
  const prayer: LiveActivity[] = current
    ? [{ id: 'prayer', doing: `praying ${current.name}`, title: `Praying ${current.name}`, count: 3412, icon: 'mosque', color: '#F5C869', href: '/prayer', action: 'Join' }]
    : [];
  const tahajjud: LiveActivity = isNight
    ? { id: 'tahajjud', doing: 'up for Tahajjud', title: 'Up for Tahajjud', count: COMMUNITY_SAMPLE.awakeNow, icon: 'moon-waning-crescent', color: '#A78BFA', href: '/tahajjud', action: 'Join' }
    : { id: 'tahajjud', doing: 'set Tahajjud alarms', title: 'Tahajjud alarms tonight', count: COMMUNITY_SAMPLE.alarmsTonight, icon: 'alarm', color: '#A78BFA', href: '/tahajjud', action: 'Set mine', later: true };
  const rest: LiveActivity[] = [
    { id: 'quran', doing: 'reading Quran', title: 'Reading Quran', count: 2730, icon: 'book-open-page-variant', color: '#60A5FA', href: '/quran', action: 'Join' },
    { id: 'tasbih', doing: 'doing tasbih', title: 'Doing tasbih', count: 1906, icon: 'dots-circle', color: '#F472B6', href: '/tasbih', action: 'Join' },
    { id: 'azkar', doing: 'reciting azkar', title: 'Reciting azkar', count: AZKAR_NOW, icon: 'hands-pray', color: '#4EDEA3', href: '/azkar', action: 'Join' },
  ];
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
