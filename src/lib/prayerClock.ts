// Where "now" sits in the prayer day. Times come from PRAYERS, which
// data/prayerSettings.ts fills with today's calculated times.
import { PRAYERS, type Prayer } from '@/data/mock';
import { sunriseTime } from '@/data/prayerSettings';

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export type PrayerClock = {
  /** The prayer day runs Fajr to Fajr, so 2 AM still belongs to yesterday. */
  dayKey: string;
  /** Index in PRAYERS of the latest prayer whose time has come. */
  startedIndex: number;
  /** Prayer whose window is open now; none between sunrise and Dhuhr. */
  current?: Prayer;
  currentEndsIn: number;
  /** 0..1 of the open window already gone. */
  elapsed: number;
  next: Prayer;
  nextIn: number;
  /** Isha until Fajr. */
  isNight: boolean;
};

export function prayerClock(now: Date): PrayerClock {
  const starts = PRAYERS.map((p) => toMin(p.time));
  const nextFajr = starts[0] + 1440;
  const clock = now.getHours() * 60 + now.getMinutes();
  const beforeFajr = clock < starts[0];
  const t = beforeFajr ? clock + 1440 : clock;
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (beforeFajr ? 1 : 0));

  let i = 0;
  while (i < starts.length - 1 && t >= starts[i + 1]) i++;
  const end = i === 0 ? toMin(sunriseTime()) : (starts[i + 1] ?? nextFajr);

  return {
    dayKey: `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`,
    startedIndex: i,
    current: t < end ? PRAYERS[i] : undefined,
    currentEndsIn: Math.max(0, end - t),
    elapsed: Math.min(1, (t - starts[i]) / (end - starts[i])),
    next: PRAYERS[(i + 1) % PRAYERS.length],
    nextIn: (starts[i + 1] ?? nextFajr) - t,
    isNight: i === PRAYERS.length - 1,
  };
}

export const formatMinutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
