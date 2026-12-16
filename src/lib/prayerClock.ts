// Where "now" sits in the prayer day. Times come from PRAYERS, which
// data/prayerSettings.ts fills with today's calculated times.
import { PRAYERS, type Prayer } from '@/data/mock';
import { dayStarts } from '@/data/prayerSettings';

export type PrayerClock = {
  /** The prayer day runs Fajr to Fajr, so 2 AM still belongs to yesterday. */
  dayKey: string;
  /** The latest prayer whose time has come. */
  latest: Prayer['id'];
  /** Every prayer of this day whose time has come. */
  started: Prayer['id'][];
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

/**
 * Prayers are taken in the order of their times, not of their names, so this still
 * works when someone's corrections put one after another, or past midnight.
 */
export function prayerClock(now: Date): PrayerClock {
  const t = dayStarts();
  const clock = now.getHours() * 60 + now.getMinutes();
  const events = [-1, 0, 1, 2]
    .flatMap((day) => PRAYERS.map((prayer) => ({ day, prayer, at: t[prayer.id] + day * 1440 })))
    .filter((e) => !Number.isNaN(e.at))
    .sort((a, b) => a.at - b.at);
  const past = events.filter((e) => e.at <= clock);
  const day = past.length ? Math.max(...past.map((e) => e.day)) : 0;
  const started = past.filter((e) => e.day === day);
  const latest = started.at(-1) ?? events[0];
  const next = events.find((e) => e.at > clock) ?? events[0];
  // Fajr ends at sunrise; every other prayer when the next one begins.
  const end = latest.prayer.id === 'fajr' && t.sunrise + day * 1440 > latest.at ? Math.min(t.sunrise + day * 1440, next.at) : next.at;
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day);

  return {
    dayKey: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
    latest: latest.prayer.id,
    started: started.map((e) => e.prayer.id),
    current: clock < end ? latest.prayer : undefined,
    currentEndsIn: Math.max(0, end - clock),
    elapsed: Math.min(1, (clock - latest.at) / Math.max(1, end - latest.at)),
    next: next.prayer,
    nextIn: next.at - clock,
    isNight: latest.prayer.id === 'isha',
  };
}

export const formatMinutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
