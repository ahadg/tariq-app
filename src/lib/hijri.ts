// Tabular (arithmetical) Hijri calendar. Accurate to about ±1 day of the
// Umm al-Qura calendar; real dates depend on moon sighting. Swap for an
// Umm al-Qura table or an API later if exact dates are needed.

export type HijriDate = { year: number; month: number; day: number };

export const HIJRI_MONTHS = [
  { en: 'Muharram', ar: 'مُحَرَّم' },
  { en: 'Safar', ar: 'صَفَر' },
  { en: 'Rabi al-Awwal', ar: 'رَبِيع الأَوَّل' },
  { en: 'Rabi al-Thani', ar: 'رَبِيع الآخِر' },
  { en: 'Jumada al-Ula', ar: 'جُمَادَى الأُولَى' },
  { en: 'Jumada al-Akhirah', ar: 'جُمَادَى الآخِرَة' },
  { en: 'Rajab', ar: 'رَجَب' },
  { en: 'Sha’ban', ar: 'شَعْبَان' },
  { en: 'Ramadan', ar: 'رَمَضَان' },
  { en: 'Shawwal', ar: 'شَوَّال' },
  { en: 'Dhul Qa’dah', ar: 'ذُو القَعْدَة' },
  { en: 'Dhul Hijjah', ar: 'ذُو الحِجَّة' },
];

const f = Math.floor;
const DAY = 86400000;

/** Julian day number of a local calendar date. */
const toJdn = (date: Date) => f(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY) + 2440588;
const fromJdn = (jdn: number) => {
  const utc = new Date((jdn - 2440588) * DAY);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};

export function toHijri(date: Date): HijriDate {
  let l = toJdn(date) - 1948440 + 10632;
  const n = f((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j = f((10985 - l) / 5316) * f((50 * l) / 17719) + f(l / 5670) * f((43 * l) / 15238);
  l = l - f((30 - j) / 15) * f((17719 * j) / 50) - f(j / 16) * f((15238 * j) / 43) + 29;
  const month = f((24 * l) / 709);
  const day = l - f((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { year, month, day };
}

const hijriJdn = (y: number, m: number, d: number) =>
  f((11 * y + 3) / 30) + 354 * y + 30 * m - f((m - 1) / 2) + d + 1948440 - 385;

export function fromHijri({ year, month, day }: HijriDate): Date {
  return fromJdn(hijriJdn(year, month, day));
}

export function monthLength(year: number, month: number) {
  const next = month === 12 ? hijriJdn(year + 1, 1, 1) : hijriJdn(year, month + 1, 1);
  return next - hijriJdn(year, month, 1);
}

export const formatHijri = (h: HijriDate) => `${h.day} ${HIJRI_MONTHS[h.month - 1].en} ${h.year} AH`;

export const daysBetween = (a: Date, b: Date) => Math.round((toJdn(b) - toJdn(a)));

/* ---------- Islamic events ---------- */

export type IslamicEvent = {
  id: string;
  name: string;
  arabic: string;
  month: number;
  day: number;
  icon: import('@/components/ui').IconName;
  note: string;
  major?: boolean;
};

export const EVENTS: IslamicEvent[] = [
  { id: 'newyear', name: 'Islamic New Year', arabic: 'رَأْس السَّنَة', month: 1, day: 1, icon: 'calendar-star', note: 'A new Hijri year begins' },
  { id: 'ashura', name: 'Day of Ashura', arabic: 'عَاشُورَاء', month: 1, day: 10, icon: 'water-outline', note: 'Fast the 9th & 10th of Muharram' },
  { id: 'mawlid', name: 'Mawlid an-Nabi ﷺ', arabic: 'المَوْلِد النَّبَوِي', month: 3, day: 12, icon: 'star-crescent', note: 'Birth of the Prophet ﷺ (observed by many)' },
  { id: 'rajab', name: 'Start of Rajab', arabic: 'رَجَب', month: 7, day: 1, icon: 'moon-waxing-crescent', note: 'One of the four sacred months' },
  { id: 'israa', name: 'Isra & Mi’raj', arabic: 'الإِسْرَاء وَالمِعْرَاج', month: 7, day: 27, icon: 'weather-night', note: 'The Night Journey and Ascension' },
  { id: 'shaban', name: 'Mid-Sha’ban', arabic: 'نِصْف شَعْبَان', month: 8, day: 15, icon: 'moon-full', note: 'Laylat al-Bara’ah' },
  { id: 'ramadan', name: 'Ramadan begins', arabic: 'رَمَضَان', month: 9, day: 1, icon: 'moon-waning-crescent', note: 'The month of fasting and Quran', major: true },
  { id: 'lastten', name: 'Last 10 nights', arabic: 'العَشْر الأَوَاخِر', month: 9, day: 21, icon: 'weather-night', note: 'Seek Laylat al-Qadr in the odd nights' },
  { id: 'qadr', name: 'Laylat al-Qadr', arabic: 'لَيْلَة القَدْر', month: 9, day: 27, icon: 'star-four-points', note: 'Seek it in the last ten odd nights', major: true },
  { id: 'fitr', name: 'Eid al-Fitr', arabic: 'عِيد الفِطْر', month: 10, day: 1, icon: 'party-popper', note: 'Celebration after Ramadan', major: true },
  { id: 'dhulhijjah', name: 'First 10 of Dhul Hijjah', arabic: 'العَشْر الأَوَائِل', month: 12, day: 1, icon: 'sun-compass', note: 'The best days of the year' },
  { id: 'arafah', name: 'Day of Arafah', arabic: 'يَوْم عَرَفَة', month: 12, day: 9, icon: 'image-filter-hdr', note: 'Fasting expiates two years of sins', major: true },
  { id: 'tarwiyah', name: 'Day of Tarwiyah', arabic: 'يَوْم التَّرْوِيَة', month: 12, day: 8, icon: 'tent', note: 'Hajj begins: pilgrims head to Mina' },
  { id: 'adha', name: 'Eid al-Adha', arabic: 'عِيد الأَضْحَى', month: 12, day: 10, icon: 'party-popper', note: 'Festival of Sacrifice', major: true },
];

export type UpcomingEvent = IslamicEvent & { date: Date; inDays: number; hijriYear: number };

/** Next occurrence of every event from `from`, sorted soonest first. */
export function upcomingEvents(from = new Date(), limit = EVENTS.length): UpcomingEvent[] {
  const today = toHijri(from);
  return EVENTS.map((e) => {
    let year = today.year;
    if (e.month < today.month || (e.month === today.month && e.day < today.day)) year += 1;
    const date = fromHijri({ year, month: e.month, day: e.day });
    return { ...e, date, inDays: daysBetween(from, date), hijriYear: year };
  })
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, limit);
}

export function eventsInMonth(year: number, month: number) {
  return EVENTS.filter((e) => e.month === month).map((e) => ({ ...e, date: fromHijri({ year, month, day: e.day }) }));
}

/** Sunnah fasting days for a Hijri date (Mon/Thu, white days, Ashura, Arafah). */
export function sunnahFast(date: Date): string | null {
  const h = toHijri(date);
  if (h.month === 9) return 'Ramadan fast';
  if (h.month === 12 && h.day === 9) return 'Day of Arafah';
  if (h.month === 1 && (h.day === 9 || h.day === 10)) return 'Ashura';
  if (h.day >= 13 && h.day <= 15) return 'White Days (Ayyam al-Bid)';
  const wd = date.getDay();
  if (wd === 1) return 'Monday sunnah fast';
  if (wd === 4) return 'Thursday sunnah fast';
  return null;
}
