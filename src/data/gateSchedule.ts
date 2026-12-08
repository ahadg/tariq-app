// When each Gates of Jannah deed is due, and the reminders that follow from it.
//
// Rules (please have a scholar review):
// - Daily deeds: every day.
// - Fast Monday or Thursday: due on Monday and Thursday, once a week. Fasted Monday → no
//   Thursday reminder that week.
// - White Days: 13, 14, 15 of each Hijri month. Not in Ramadan, and never 13 Dhul Hijjah
//   (a day of Tashreeq, when fasting is not allowed: Muslim 1141).
// - Day of Arafah: 9 Dhul Hijjah only.
// - Six days of Shawwal: from 2 Shawwal (never Eid day) until six are ticked that Shawwal.
// - No sunnah fast is due in Ramadan, on Eid al-Fitr, or on 10–13 Dhul Hijjah.
// - Fasting reminders come the evening before, so there is time for the intention and suhoor.
// - Weekly deeds: a nudge on Friday if not done since Monday.
// - Monthly deeds: a nudge on the first Friday of the Hijri month if not done that month.
//   Feeding a fasting person is nudged every Friday in Ramadan instead.
// - "When it's needed" deeds (e.g. seeking refuge when angry): never reminded.
//
// Reminders are planned for the next 14 days as one-off notifications and re-planned
// whenever a deed is ticked, the target or a setting changes, or the app opens, so
// they always reflect what is already done.
import { toHijri, type HijriDate, HIJRI_MONTHS } from '@/lib/hijri';
import type { GateDeed, JannahGate } from './gates';

export type DeedRule =
  | { kind: 'daily' }
  | { kind: 'monThu' }
  | { kind: 'whiteDays' }
  | { kind: 'arafah' }
  | { kind: 'shawwal'; count: number }
  | { kind: 'weekly' }
  | { kind: 'monthly'; ramadanWeekly?: boolean }
  | { kind: 'whenNeeded' };

const OVERRIDES: Record<string, DeedRule> = {
  'rayyan:mon-thu': { kind: 'monThu' },
  'rayyan:white-days': { kind: 'whiteDays' },
  'rayyan:arafah': { kind: 'arafah' },
  'rayyan:shawwal': { kind: 'shawwal', count: 6 },
  'rayyan:iftar': { kind: 'monthly', ramadanWeekly: true },
  'kazimin:audhu': { kind: 'whenNeeded' },
};

export function deedRule(gateId: string, deed: GateDeed): DeedRule {
  const o = OVERRIDES[`${gateId}:${deed.id}`];
  if (o) return o;
  return deed.frequency === 'daily' ? { kind: 'daily' } : deed.frequency === 'weekly' ? { kind: 'weekly' } : { kind: 'monthly' };
}

export const isFast = (r: DeedRule) => r.kind === 'monThu' || r.kind === 'whiteDays' || r.kind === 'arafah' || r.kind === 'shawwal';

/* ---------- dates ---------- */

export type DeedLog = Record<string, string[]>;
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() + n);
  return x;
};
/** Hijri date with the person's ±1 day adjustment for their local moon sighting. */
export const hijriOn = (d: Date, offset = 0) => toHijri(addDays(d, offset));

/** No voluntary fast: Ramadan (already fasting), Eid al-Fitr, Eid al-Adha and the days of Tashreeq. */
const noSunnahFast = (h: HijriDate) => h.month === 9 || (h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13);

const doneOn = (log: DeedLog, key: string, d: Date) => (log[dayKey(d)] ?? []).includes(key);
/** Done on any day from `from` up to, not including, `until`. */
const doneBetween = (log: DeedLog, key: string, from: Date, until: Date) => {
  for (let d = addDays(from, 0); dayKey(d) < dayKey(until); d = addDays(d, 1)) if (doneOn(log, key, d)) return true;
  return false;
};
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
/** Days ticked in the same Hijri month, before `d`. */
const doneInHijriMonth = (log: DeedLog, key: string, d: Date, offset: number) => {
  const h = hijriOn(d, offset);
  let n = 0;
  for (let i = 1; i < h.day; i++) if (doneOn(log, key, addDays(d, -i))) n++;
  return n;
};

/* ---------- due ---------- */

export type Ctx = { gateId: string; log: DeedLog; offset: number };

/** Is this deed part of the day's list on `d`? (Ticked or not.) */
export function isDue(rule: DeedRule, deedId: string, d: Date, c: Ctx): boolean {
  const key = `${c.gateId}:${deedId}`;
  const h = hijriOn(d, c.offset);
  if (isFast(rule) && noSunnahFast(h)) return false;
  switch (rule.kind) {
    case 'daily':
      return true;
    case 'monThu':
      return (d.getDay() === 1 || d.getDay() === 4) && !doneBetween(c.log, key, mondayOf(d), d);
    case 'whiteDays':
      return h.day >= 13 && h.day <= 15;
    case 'arafah':
      return h.month === 12 && h.day === 9;
    case 'shawwal':
      return h.month === 10 && h.day >= 2 && doneInHijriMonth(c.log, key, d, c.offset) < rule.count;
    case 'weekly':
      return !doneBetween(c.log, key, mondayOf(d), d);
    case 'monthly':
      return doneInHijriMonth(c.log, key, d, c.offset) === 0;
    case 'whenNeeded':
      return false;
  }
}

/** Should a reminder mention this deed on `d`? Weekly and monthly deeds only nudge on certain Fridays. */
function nudges(rule: DeedRule, deedId: string, d: Date, c: Ctx) {
  if (!isDue(rule, deedId, d, c)) return false;
  const h = hijriOn(d, c.offset);
  if (rule.kind === 'weekly') return d.getDay() === 5;
  if (rule.kind === 'monthly') return d.getDay() === 5 && (h.day <= 7 || (rule.ramadanWeekly === true && h.month === 9));
  return true;
}

export function dueDeeds(gate: JannahGate, d: Date, c: Omit<Ctx, 'gateId'>) {
  const ctx = { ...c, gateId: gate.id };
  return gate.deeds.filter((x) => isDue(deedRule(gate.id, x), x.id, d, ctx));
}

/** The next day (from `d`, within a year) this deed is due. */
export function nextDue(gate: JannahGate, deed: GateDeed, d: Date, c: Omit<Ctx, 'gateId'>) {
  const rule = deedRule(gate.id, deed);
  if (rule.kind === 'whenNeeded') return undefined;
  const ctx = { ...c, gateId: gate.id };
  for (let i = 0; i < 390; i++) {
    const x = addDays(d, i);
    if (isDue(rule, deed.id, x, ctx)) return x;
  }
  return undefined;
}

/** A short label of when the deed is due, e.g. "13–15 of each Hijri month · next in 5 days". */
export function scheduleLabel(gate: JannahGate, deed: GateDeed, d: Date, c: Omit<Ctx, 'gateId'>) {
  const rule = deedRule(gate.id, deed);
  const base: Record<DeedRule['kind'], string> = {
    daily: 'Daily',
    monThu: 'Monday or Thursday, once a week',
    whiteDays: '13–15 of each Hijri month',
    arafah: '9 Dhul Hijjah',
    shawwal: 'Six days in Shawwal',
    weekly: 'Once a week',
    monthly: rule.kind === 'monthly' && rule.ramadanWeekly ? 'Once a month, weekly in Ramadan' : 'Once a month',
    whenNeeded: 'When it’s needed',
  };
  let label = base[rule.kind];
  const key = `${gate.id}:${deed.id}`;
  if (!doneOn(c.log, key, d)) {
    if ((rule.kind === 'monThu' || rule.kind === 'weekly') && doneBetween(c.log, key, mondayOf(d), d)) return `${label} · done this week`;
    if (rule.kind === 'monthly' && doneInHijriMonth(c.log, key, d, c.offset) > 0) return `${label} · done this month`;
  }
  if (rule.kind === 'shawwal') {
    const h = hijriOn(d, c.offset);
    if (h.month === 10) label += ` · ${doneInHijriMonth(c.log, `${gate.id}:${deed.id}`, addDays(d, 1), c.offset)}/${rule.count} done`;
  }
  if (rule.kind === 'whiteDays' || rule.kind === 'arafah' || rule.kind === 'shawwal' || rule.kind === 'monThu') {
    const next = nextDue(gate, deed, d, c);
    if (next) {
      const days = Math.round((addDays(next, 0).getTime() - addDays(d, 0).getTime()) / 86400000);
      if (days === 0) label += ' · today';
      else if (days === 1) label += ' · tomorrow';
      else if (rule.kind !== 'monThu') label += ` · in ${days} days`;
    }
  }
  return label;
}

/** Fasts can only be ticked on their own day; other deeds any day. */
export function canTick(gate: JannahGate, deed: GateDeed, d: Date, c: Omit<Ctx, 'gateId'>) {
  const rule = deedRule(gate.id, deed);
  return !isFast(rule) || doneOn(c.log, `${gate.id}:${deed.id}`, d) || isDue(rule, deed.id, d, { ...c, gateId: gate.id });
}

/* ---------- reminders ---------- */

export type PlannedReminder = { at: Date; kind: 'intention' | 'checkin'; title: string; body: string; route: string };
const atTime = (d: Date, time: string) => {
  const [hh, mm] = time.split(':').map(Number);
  const x = new Date(d);
  x.setHours(hh, mm, 0, 0);
  return x;
};
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const fastName = (deed: GateDeed, d: Date, offset: number) => {
  const h = hijriOn(d, offset);
  if (deed.id === 'white-days') return `the White Days fast (${h.day} ${HIJRI_MONTHS[h.month - 1].en})`;
  if (deed.id === 'arafah') return 'the fast of Arafah';
  if (deed.id === 'shawwal') return 'a Shawwal fast';
  return `the ${d.getDay() === 1 ? 'Monday' : 'Thursday'} fast`;
};

/** Morning reminder for `d`: what is due today and not done yet. */
export function morningReminder(gate: JannahGate, d: Date, c: Omit<Ctx, 'gateId'>): Omit<PlannedReminder, 'at'> | null {
  const ctx = { ...c, gateId: gate.id };
  const due = gate.deeds.filter((x) => nudges(deedRule(gate.id, x), x.id, d, ctx) && !doneOn(c.log, `${gate.id}:${x.id}`, d));
  if (!due.length) return null;
  const fasts = due.filter((x) => isFast(deedRule(gate.id, x)));
  const special = due.filter((x) => deedRule(gate.id, x).kind !== 'daily');
  const route = '/jannah?today=intention';
  if (fasts.length) return { kind: 'intention', title: `Today: ${list(fasts.map((x) => fastName(x, d, c.offset)))} 🌙`, body: 'If you are fasting, may Allah accept it from you. Tap to tick it when you break your fast.', route };
  if (special.length) return { kind: 'intention', title: `${gate.name}: ${special[0].title}`, body: `${special.length > 1 ? `And ${special.length - 1} more. ` : ''}Set your intention for today. Actions are judged by intentions.`, route };
  return { kind: 'intention', title: `Walking toward ${gate.name} 🌿`, body: `Set your intention for today’s ${due.length} deed${due.length === 1 ? '' : 's'}. Actions are judged by intentions.`, route };
}

/** Evening reminder for `d`: what is left today, and a heads-up for tomorrow's fast. */
export function eveningReminder(gate: JannahGate, d: Date, c: Omit<Ctx, 'gateId'>): Omit<PlannedReminder, 'at'> | null {
  const ctx = { ...c, gateId: gate.id };
  const left = gate.deeds.filter((x) => {
    const r = deedRule(gate.id, x);
    return r.kind !== 'whenNeeded' && nudges(r, x.id, d, ctx) && !doneOn(c.log, `${gate.id}:${x.id}`, d);
  });
  const tomorrow = addDays(d, 1);
  // Tomorrow's fast, judged as if today's ticks were in (so a Monday fast ticked today stops Thursday's).
  const fasts = gate.deeds.filter((x) => {
    const r = deedRule(gate.id, x);
    return isFast(r) && isDue(r, x.id, tomorrow, ctx);
  });
  const route = '/jannah?today=checkin';
  if (fasts.length) {
    const more = left.length ? ` You still have ${left.length} deed${left.length === 1 ? '' : 's'} to tick today.` : '';
    return { kind: 'checkin', title: `Tomorrow: ${list(fasts.map((x) => fastName(x, tomorrow, c.offset)))} 🌙`, body: `Make your intention tonight and wake for suhoor.${more}`, route };
  }
  if (!left.length) return null;
  const fastToday = left.find((x) => isFast(deedRule(gate.id, x)));
  if (fastToday) return { kind: 'checkin', title: `Did you keep ${fastName(fastToday, d, c.offset)} today?`, body: 'Tick it if you fasted, may Allah accept it.', route };
  return { kind: 'checkin', title: `${gate.name}: ${left.length} deed${left.length === 1 ? '' : 's'} left today`, body: 'Tick what you did today and keep your streak alive.', route };
}

/** Every reminder for the next `days` days, given which reminders are on and their times. */
export function planGateReminders(
  gate: JannahGate,
  c: Omit<Ctx, 'gateId'>,
  times: { intention?: string; checkin?: string },
  now = new Date(),
  days = 14,
): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  // Fasting heads-ups matter even if only the morning reminder is on: send them at 21:00 then.
  const eveningTime = times.checkin ?? (times.intention ? '21:00' : undefined);
  for (let i = 0; i < days; i++) {
    const d = addDays(now, i);
    if (times.intention) {
      const at = atTime(d, times.intention);
      const r = at > now ? morningReminder(gate, d, c) : null;
      if (r) out.push({ ...r, at });
    }
    if (eveningTime) {
      const at = atTime(d, eveningTime);
      let r = at > now ? eveningReminder(gate, d, c) : null;
      if (r && !times.checkin && !r.title.startsWith('Tomorrow')) r = null; // check-in itself is off
      if (r) out.push({ ...r, at });
    }
  }
  return out;
}

/** The next date (within ~13 months) whose Hijri day matches, for the test buttons. */
export function nextHijriDay(match: (h: HijriDate) => boolean, from = new Date(), offset = 0) {
  for (let i = 0; i < 400; i++) {
    const d = addDays(from, i);
    if (match(hijriOn(d, offset))) return d;
  }
  return undefined;
}
