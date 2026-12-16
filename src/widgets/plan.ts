// Works out what Tariq's four widgets show over the next days (pure).
//   PrayerWidget  countdown to the next prayer, and today's five
//   TodayWidget   prayers logged today and days in a row with all five
//   BuddyWidget   streaks with friends
//   AyahWidget    an ayah each day
import { PRAYERS } from '@/data/mock';
import { timesFor } from '@/data/prayerSettings';
import { surahByNumber } from '@/data/quran';
import { ALL_REFLECTIONS } from '@/data/reflections';
import { getAyah } from '@/lib/quranText';
import { fmtDate } from '@/lib/timeFormat';
import type { ServerBuddy } from '@/server/buddies';
import type { WidgetEntry, WidgetPlan } from './types';

const DAYS = 8;
type Ids = string[];

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayAt = (d: Date, add: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add);
const at = (day: Date, minutes: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.round(minutes));

/** Days in a row with all five prayers logged, up to this day. An unfinished day doesn't break it yet. */
export function prayerStreak(history: Record<string, Ids>, day: Date) {
  let d = (history[key(day)]?.length ?? 0) >= 5 ? day : dayAt(day, -1);
  let n = 0;
  while ((history[key(d)]?.length ?? 0) >= 5) {
    n++;
    d = dayAt(d, -1);
  }
  return n;
}

// The short ayahs among Home's reflections: a widget has to show an ayah whole.
let short: { surah: number; n: number; ar: string; en: string; name: string }[] | null = null;
function ayahOf(day: Date) {
  short ??= ALL_REFLECTIONS.flatMap(({ ref: [s, from, to] }) => {
    const a = from === to ? getAyah(s, from) : undefined;
    return a && a.en.length <= 150 && a.ar.length <= 150 ? [{ surah: s, n: from, ar: a.ar, en: a.en, name: surahByNumber(s).name }] : [];
  });
  return short[Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000) % short.length];
}

export function planWidgets(x: { place: string; history: Record<string, Ids>; /** null until the server has answered: the widget keeps what it shows */ buddies: ServerBuddy[] | null }, now = new Date()): WidgetPlan {
  const prayer: WidgetEntry[] = [];
  const today: WidgetEntry[] = [];
  const buddy: WidgetEntry[] = [];
  const ayah: WidgetEntry[] = [];

  const events: { name: string | null; at: Date; items: WidgetEntry['items'] }[] = [];

  for (let i = -1; i <= DAYS; i++) {
    const day = dayAt(now, i);
    const t = timesFor(day);
    const starts = PRAYERS.map((p) => at(day, t[p.id]));
    const done = x.history[key(day)] ?? [];
    const items = (current?: string) => PRAYERS.map((p, k) => ({ name: p.name, time: fmtDate(starts[k]), done: done.includes(p.id), now: p.id === current }));

    events.push({ name: null, at: day, items: items() }); // midnight: the new day's five
    PRAYERS.forEach((p, k) => events.push({ name: p.name, at: starts[k], items: items(p.id) }));

    // The prayer day runs Fajr to Fajr, as in the app.
    const streak = prayerStreak(x.history, day);
    today.push({
      at: +starts[0],
      label: 'Today’s prayers',
      title: done.length >= 5 ? 'All five, alhamdulillah' : `${5 - done.length} still to log`,
      big: `${done.length} of 5`,
      short: `${done.length}/5`,
      progress: Math.min(1, done.length / 5),
      line: streak ? `${streak} ${streak === 1 ? 'day' : 'days'} in a row` : 'All five today starts a streak',
      items: items(),
      url: 'tariq://prayer',
    });

    const a = ayahOf(day);
    if (a) ayah.push({ at: +day, label: `Ayah of the day · ${a.name} ${a.surah}:${a.n}`, arabic: a.ar, body: a.en, url: `tariq://quran/${a.surah}?ayah=${a.n}` });
  }

  // Each entry runs from one prayer to the next, in the order of their times: a corrected
  // time can come after the next prayer, or past midnight.
  const inOrder = events.filter((e) => Number.isFinite(+e.at)).sort((a, b) => +a.at - +b.at);
  inOrder.forEach((e, k) => {
    const next = inOrder.slice(k + 1).find((n) => n.name);
    if (next?.name) prayer.push({ at: +e.at, from: +e.at, until: +next.at, label: 'Next prayer', title: next.name, line: `${fmtDate(next.at)} · ${x.place}`, items: e.items, url: 'tariq://prayer' });
  });

  // Friends: what the server last said, good for today. Tomorrow nobody has done theirs yet.
  const start = +dayAt(now, 0);
  const rows = (x.buddies ?? [])
    .map((b) => {
      const best = [...b.deeds].sort((p, q) => q.current - p.current)[0];
      return { name: b.friend.name.split(' ')[0], days: best?.current ?? 0, both: b.deeds.length > 0 && b.deeds.every((d) => d.meToday && d.friendToday), mine: b.deeds.every((d) => d.meToday) };
    })
    .sort((p, q) => q.days - p.days);
  if (!rows.length) buddy.push({ at: start, label: 'Buddy streaks', title: 'Keep a streak', line: 'with a friend, for the sake of Allah', url: 'tariq://buddies' });
  else {
    const top = rows[0];
    const view = (fresh: boolean): Omit<WidgetEntry, 'at'> => {
      const waiting = fresh ? rows.length : rows.filter((r) => !r.mine).length;
      return {
        label: 'Buddy streaks',
        title: `You and ${top.name}`,
        big: `${top.days} ${top.days === 1 ? 'day' : 'days'}`,
        short: String(top.days),
        line: waiting ? `Your part is open with ${waiting} ${waiting === 1 ? 'friend' : 'friends'}` : 'Your part is done today',
        items: rows.slice(0, 4).map((r) => ({ name: r.name, time: `${r.days} d`, done: !fresh && r.both, now: fresh || !r.mine })),
        url: 'tariq://buddies',
      };
    };
    buddy.push({ at: start, ...view(false) }, { at: +dayAt(now, 1), ...view(true) }, { at: +dayAt(now, 2), label: 'Buddy streaks', title: 'Open Tariq', line: 'to see your streaks now', url: 'tariq://buddies' });
  }

  const end = +dayAt(now, DAYS);
  const tidy = (list: WidgetEntry[], last = true) => {
    const ok = list.filter((e) => Number.isFinite(e.at) && (e.until === undefined || (Number.isFinite(e.until) && e.until > (e.from ?? e.at)))).sort((a, b) => a.at - b.at);
    const current = ok.findLastIndex((e) => e.at <= +now);
    const kept = ok.slice(Math.max(0, current));
    // After the last planned day the widget asks for the app instead of showing old times.
    return last ? [...kept.filter((e) => e.at < end), { at: end, label: 'Tariq', title: 'Open Tariq', line: 'to refresh this widget', url: 'tariq://' }] : kept;
  };
  return { PrayerWidget: tidy(prayer), TodayWidget: tidy(today), AyahWidget: tidy(ayah), ...(x.buddies ? { BuddyWidget: tidy(buddy, false) } : {}) };
}
