// Hijri dates from the Umm al-Qura calendar of Saudi Arabia, worked out on the phone from
// the table below, so nothing needs the internet. It is calculated ahead, not sighted: where
// the month starts a day earlier or later, the person shifts it in settings (data/hijriSetting).
//
// Get dates from hijriCalendar(offset), or useHijri() in components, so that shift always counts.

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

/* ---------- Umm al-Qura, 1440 to 1500 AH (September 2018 to November 2077) ---------- */

const FIRST_YEAR = 1440;
/** 1 Muharram 1440 = 11 September 2018. */
const FIRST_JDN = 2458373;
/** One number per year: bit 0 is Muharram, and a set bit means a 30-day month (otherwise 29). */
// prettier-ignore
const YEARS = [
  0x2ba, 0x5b5, 0x5aa, 0xd55, 0xa9a, 0x92e, 0x26e, 0x55d, 0xada, 0x6d4,
  0x6a5, 0xb27, 0xa4d, 0x4ad, 0x56d, 0xb5a, 0x754, 0xf49, 0xe92, 0xd26,
  0xa56, 0x356, 0x6b5, 0xbaa, 0xb92, 0xb25, 0x68b, 0xa9b, 0x55a, 0xada,
  0x5b4, 0xda9, 0xb52, 0xa9a, 0x536, 0x276, 0x575, 0xaf2, 0x6d4, 0x6a9,
  0x555, 0x2ad, 0x4bd, 0x9ba, 0x574, 0xb69, 0xb52, 0xa95, 0x52d, 0xa5d,
  0x4da, 0xad9, 0x6b2, 0xe95, 0xe2a, 0xc96, 0x92e, 0xaad, 0x56a, 0xd65,
  0xd4a,
];
/** Julian day of the 1st of every month in the table, then of the day after it ends. */
const MONTH_STARTS = YEARS.reduce<number[]>((out, bits) => {
  for (let m = 0; m < 12; m++) out.push(out[out.length - 1] + 29 + ((bits >> m) & 1));
  return out;
}, [FIRST_JDN]);

/* ---------- Outside the table: the arithmetical calendar, about a day off ---------- */

const tabularJdn = (y: number, m: number, d: number) =>
  f((11 * y + 3) / 30) + 354 * y + 30 * m - f((m - 1) / 2) + d + 1948440 - 385;

function tabularHijri(jdn: number): HijriDate {
  let l = jdn - 1948440 + 10632;
  const n = f((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j = f((10985 - l) / 5316) * f((50 * l) / 17719) + f(l / 5670) * f((43 * l) / 15238);
  l = l - f((30 - j) / 15) * f((17719 * j) / 50) - f(j / 16) * f((15238 * j) / 43) + 29;
  const month = f((24 * l) / 709);
  return { year: 30 * n + j - 30, month, day: l - f((709 * month) / 24) };
}

/* ---------- Conversions, before the person's own shift ---------- */

const monthIndex = (year: number, month: number) => (year - FIRST_YEAR) * 12 + month - 1;

function hijriFromJdn(jdn: number): HijriDate {
  if (jdn < FIRST_JDN || jdn >= MONTH_STARTS[MONTH_STARTS.length - 1]) return tabularHijri(jdn);
  let i = Math.min(f((jdn - FIRST_JDN) / 29.5), MONTH_STARTS.length - 2);
  while (MONTH_STARTS[i] > jdn) i--;
  while (MONTH_STARTS[i + 1] <= jdn) i++;
  return { year: FIRST_YEAR + f(i / 12), month: (i % 12) + 1, day: jdn - MONTH_STARTS[i] + 1 };
}

/** Julian day of the 1st of a month. `month` 13 is the next year's Muharram. */
function monthStart(year: number, month: number) {
  const i = monthIndex(year, month);
  if (i >= 0 && i < MONTH_STARTS.length) return MONTH_STARTS[i];
  return month > 12 ? tabularJdn(year + 1, 1, 1) : tabularJdn(year, month, 1);
}

const monthLength = (year: number, month: number) => monthStart(year, month + 1) - monthStart(year, month);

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

/** Days when fasting is not allowed: both Eids and the days of Tashreeq (11 to 13 Dhul Hijjah). */
export const noFasting = (h: HijriDate) => (h.month === 10 && h.day === 1) || (h.month === 12 && h.day >= 10 && h.day <= 13);

/* ---------- The calendar ---------- */

/** Days added to the Hijri date: +1 where the month started a day before Umm al-Qura, -1 a day after. */
export type HijriOffset = -1 | 0 | 1;

/** The Hijri calendar, shifted by `offset` days to match the local moon sighting. */
export function hijriCalendar(offset: number) {
  const toHijri = (date: Date): HijriDate => hijriFromJdn(toJdn(date) + offset);
  const fromHijri = ({ year, month, day }: HijriDate) => fromJdn(monthStart(year, month) + day - 1 - offset);

  return {
    toHijri,
    fromHijri,
    monthLength,

    /** Next occurrence of every event from `from`, sorted soonest first. */
    upcomingEvents(from = new Date(), limit = EVENTS.length): UpcomingEvent[] {
      const today = toHijri(from);
      return EVENTS.map((e) => {
        let year = today.year;
        if (e.month < today.month || (e.month === today.month && e.day < today.day)) year += 1;
        const date = fromHijri({ year, month: e.month, day: e.day });
        return { ...e, date, inDays: daysBetween(from, date), hijriYear: year };
      })
        .sort((a, b) => a.inDays - b.inDays)
        .slice(0, limit);
    },

    eventsInMonth: (year: number, month: number) =>
      EVENTS.filter((e) => e.month === month).map((e) => ({ ...e, date: fromHijri({ year, month, day: e.day }) })),

    /** Sunnah fasting days (Mon/Thu, white days, Ashura, Arafah). */
    sunnahFast(date: Date): string | null {
      const h = toHijri(date);
      if (noFasting(h)) return null;
      if (h.month === 9) return 'Ramadan fast';
      if (h.month === 12 && h.day === 9) return 'Day of Arafah';
      if (h.month === 1 && (h.day === 9 || h.day === 10)) return 'Ashura';
      if (h.day >= 13 && h.day <= 15) return 'White Days (Ayyam al-Bid)';
      const wd = date.getDay();
      if (wd === 1) return 'Monday sunnah fast';
      if (wd === 4) return 'Thursday sunnah fast';
      return null;
    },
  };
}
