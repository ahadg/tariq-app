// Tahajjud Station content: alarm sounds (Quran ayat about night prayer),
// motivation from Quran & hadith, and SAMPLE community numbers.
//
// Community stats are placeholders until there is a backend. Hadith references
// were compiled from well-known collections and should be reviewed by a scholar.
import type { IconName } from '@/components/ui';

export type AlarmSound = {
  id: string;
  title: string;
  ar: string;
  /** [surah, fromAyah, toAyah] streamed from the recitation server for preview */
  ref: [number, number, number];
  note: string;
  /** SAMPLE popularity share (0..1) until real usage data exists */
  popularity: number;
};

export const ALARM_SOUNDS: AlarmSound[] = [
  { id: 'muzzammil', title: 'O you wrapped in garments', ar: 'يَا أَيُّهَا الْمُزَّمِّلُ', ref: [73, 1, 4], note: 'Al-Muzzammil 73:1–4 · “Arise in the night, except a little”', popularity: 0.31 },
  { id: 'isra', title: 'And from the night, pray Tahajjud', ar: 'وَمِنَ اللَّيْلِ فَتَهَجَّدْ بِهِ', ref: [17, 79, 79], note: 'Al-Isra 17:79 · “a praiseworthy station”', popularity: 0.24 },
  { id: 'sajdah', title: 'Their sides forsake their beds', ar: 'تَتَجَافَىٰ جُنُوبُهُمْ', ref: [32, 16, 17], note: 'As-Sajdah 32:16–17 · hidden joy awaits', popularity: 0.17 },
  { id: 'dhariyat', title: 'They slept but little at night', ar: 'كَانُوا قَلِيلًا مِّنَ اللَّيْلِ', ref: [51, 17, 18], note: 'Adh-Dhariyat 51:17–18 · istighfar before dawn', popularity: 0.12 },
  { id: 'imran', title: 'Signs for people of understanding', ar: 'إِنَّ فِي خَلْقِ السَّمَاوَاتِ', ref: [3, 190, 194], note: 'Aal-i-Imran 3:190–194 · the Prophet recited these on waking', popularity: 0.1 },
  { id: 'furqan', title: 'Servants of the Most Merciful', ar: 'وَالَّذِينَ يَبِيتُونَ لِرَبِّهِمْ', ref: [25, 63, 64], note: 'Al-Furqan 25:63–64 · prostrating and standing at night', popularity: 0.06 },
];

export type Motivation = { text: string; ref: string; icon: IconName };

export const MOTIVATION: Motivation[] = [
  { text: 'Our Lord descends every night to the lowest heaven when the last third of the night remains and says: “Who is calling upon Me that I may answer him? Who is asking of Me that I may give him? Who is seeking My forgiveness that I may forgive him?”', ref: 'Bukhari 1145, Muslim 758', icon: 'weather-night' },
  { text: 'The best prayer after the obligatory prayers is the prayer at night.', ref: 'Muslim 1163', icon: 'star-four-points' },
  { text: 'And from the night, pray Tahajjud as extra worship for you; perhaps your Lord will raise you to a praiseworthy station.', ref: 'Qur’an 17:79', icon: 'book-open-variant' },
  { text: 'Their sides forsake their beds, calling upon their Lord in fear and hope… No soul knows what joy has been hidden for them.', ref: 'Qur’an 32:16–17', icon: 'bed-outline' },
  { text: 'They used to sleep but little of the night, and in the hours before dawn they would seek forgiveness.', ref: 'Qur’an 51:17–18', icon: 'weather-sunset-up' },
  { text: 'Shaytan ties three knots at the back of your head when you sleep. If you wake and remember Allah, one is undone; if you make wudu, the second; if you pray, all are undone and you wake energetic and in good spirits.', ref: 'Bukhari 1142', icon: 'link-variant-off' },
  { text: 'May Allah have mercy on a man who gets up at night to pray and wakes his wife, and a woman who gets up at night to pray and wakes her husband.', ref: 'Abu Dawud 1308', icon: 'account-heart-outline' },
  { text: 'Hold fast to the night prayer, for it was the practice of the righteous before you, it brings you closer to your Lord, expiates sins and keeps you from wrongdoing.', ref: 'Tirmidhi 3549', icon: 'shield-star-outline' },
];

/** SAMPLE community numbers (replace with live counts from your backend). */
export const COMMUNITY_SAMPLE = {
  awakeNow: 2148,
  alarmsTonight: 18920,
  prayedLastNight: 9431,
  topCities: [
    { city: 'Lahore', awake: 412 },
    { city: 'Cairo', awake: 365 },
    { city: 'Istanbul', awake: 291 },
    { city: 'Jakarta', awake: 248 },
  ],
};

/** Mock prayer times used to compute the night (Maghrib → Fajr). */
export const NIGHT = { maghrib: '18:24', fajr: '04:48' };

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const fmt = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** The night runs Maghrib → Fajr; the last third starts 1/3 of that length before Fajr. */
export function lastThird(maghrib = NIGHT.maghrib, fajr = NIGHT.fajr) {
  const start = toMin(maghrib);
  let end = toMin(fajr);
  if (end <= start) end += 1440;
  const length = end - start;
  const third = start + Math.round((length * 2) / 3);
  return { start: fmt(third), fajr: fmt(end), lengthMin: length, thirdMin: third % 1440 };
}

export const minutesToTime = fmt;
export const timeToMinutes = toMin;
