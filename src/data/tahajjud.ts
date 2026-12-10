// Tahajjud Station content: alarm sounds (Quran ayat about night prayer),
// motivation from Quran & hadith, and SAMPLE community numbers.
//
// Community stats are placeholders until there is a backend. Hadith references
// were compiled from well-known collections and should be reviewed by a scholar.
import type { IconName } from '@/components/ui';
import { PRAYERS } from './mock';

export type AlarmSound = {
  id: string;
  title: string;
  ar: string;
  /** [surah, fromAyah, toAyah] */
  ref: [number, number, number];
  /** Short recitation bundled in the app (Mishary Alafasy), so previews play instantly offline. */
  clip: number;
  note: string;
  /** SAMPLE popularity share (0..1) until real usage data exists */
  popularity: number;
};

export const ALARM_SOUNDS: AlarmSound[] = [
  { id: 'muzzammil', clip: require('../../assets/wake-ayat/muzzammil.m4a'), title: 'O you wrapped in garments', ar: 'يَا أَيُّهَا الْمُزَّمِّلُ', ref: [73, 1, 4], note: 'Al-Muzzammil 73:1–4 · “Arise in the night, except a little”', popularity: 0.31 },
  { id: 'isra', clip: require('../../assets/wake-ayat/isra.m4a'), title: 'And from the night, pray Tahajjud', ar: 'وَمِنَ اللَّيْلِ فَتَهَجَّدْ بِهِ', ref: [17, 79, 79], note: 'Al-Isra 17:79 · “a praiseworthy station”', popularity: 0.24 },
  { id: 'sajdah', clip: require('../../assets/wake-ayat/sajdah.m4a'), title: 'Their sides forsake their beds', ar: 'تَتَجَافَىٰ جُنُوبُهُمْ', ref: [32, 16, 17], note: 'As-Sajdah 32:16–17 · hidden joy awaits', popularity: 0.17 },
  { id: 'dhariyat', clip: require('../../assets/wake-ayat/dhariyat.m4a'), title: 'They slept but little at night', ar: 'كَانُوا قَلِيلًا مِّنَ اللَّيْلِ', ref: [51, 17, 18], note: 'Adh-Dhariyat 51:17–18 · istighfar before dawn', popularity: 0.12 },
  { id: 'imran', clip: require('../../assets/wake-ayat/imran.m4a'), title: 'Signs for people of understanding', ar: 'إِنَّ فِي خَلْقِ السَّمَاوَاتِ', ref: [3, 190, 191], note: 'Aal-i-Imran 3:190–191 · the Prophet recited these on waking', popularity: 0.1 },
  { id: 'furqan', clip: require('../../assets/wake-ayat/furqan.m4a'), title: 'Servants of the Most Merciful', ar: 'وَالَّذِينَ يَبِيتُونَ لِرَبِّهِمْ', ref: [25, 63, 64], note: 'Al-Furqan 25:63–64 · prostrating and standing at night', popularity: 0.06 },
];

/**
 * The meaning of each wake-up ayah, shown under the Arabic on the alarm screen.
 * English: Marmaduke Pickthall (public domain, the translation used across Tariq).
 * Urdu: Muhammad Ibrahim Junagarhi, from QuranEnc.com (Rowwad Translation Center),
 * shown unmodified with the source credited. Please have a scholar review before release.
 */
export const WAKE_MEANING: Record<string, { en: string; ur: string }> = {
  muzzammil: { en: "O thou wrapped up in thy raiment! Keep vigil the night long, save a little - A half thereof, or abate a little thereof Or add (a little) thereto - and chant the Qur'an in measure", ur: "اے کپڑے میں لپٹنے والے. رات (کے وقت نماز) میں کھڑے ہوجاؤ مگر کم. آدھی رات یا اس سے بھی کچھ کم کرلے. یا اس پر بڑھا دے اور قرآن کو ٹھہر ٹھہر کر (صاف) پڑھا کر." },
  isra: { en: "And some part of the night awake for it, a largess for thee. It may be that thy Lord will raise thee to a praised estate.", ur: "رات کے کچھ حصے میں تہجد کی نماز میں قرآن کی تلاوت کریں یہ زیادتی آپ کے لئے ہے عنقریب آپ کا رب آپ کو مقام محمود میں کھڑا کرے گا." },
  sajdah: { en: "Who forsake their beds to cry unto their Lord in fear and hope, and spend of that We have bestowed on them. No soul knoweth what is kept hid for them of joy, as a reward for what they used to do.", ur: "ان کی کروٹیں اپنے بستروں سے الگ رہتی ہیں اپنے رب کو خوف اور امید کے ساتھ پکارتے ہیں اور جو کچھ ہم نے انہیں دے رکھا ہے وه خرچ کرتے ہیں. کوئی نفس نہیں جانتا جو کچھ ہم نے ان کی آنکھوں کی ٹھنڈک ان کے لئے پوشیده کر رکھی ہے ، جو کچھ کرتے تھے یہ اس کا بدلہ ہے." },
  dhariyat: { en: "They used to sleep but little of the night, And ere the dawning of each day would seek forgiveness", ur: "وه رات کو بہت کم سویا کرتے تھے. اور وقت سحر استغفار کیا کرتے تھے." },
  imran: { en: "Lo! In the creation of the heavens and the earth and (in) the difference of night and day are tokens (of His Sovereignty) for men of understanding, Such as remember Allah, standing, sitting, and reclining, and consider the creation of the heavens and the earth, (and say): Our Lord! Thou createdst not this in vain. Glory be to Thee! Preserve us from the doom of Fire.", ur: "آسمانوں اور زمین کی پیدائش میں اور رات دن کے ہیر پھیر میں یقیناً عقلمندوں کے لئے نشانیاں ہیں. جو اللہ تعالیٰ کا ذکر کھڑے اور بیٹھے اور اپنی کروٹوں پر لیٹے ہوئے کرتے ہیں اور آسمانوں وزمین کی پیدائش میں غوروفکر کرتے ہیں اور کہتے ہیں اے ہمارے پروردگار! تو نے یہ بے فائده نہیں بنایا، تو پاک ہے پس ہمیں آگ کے عذاب سے بچا لے." },
  furqan: { en: "The (faithful) slaves of the Beneficent are they who walk upon the earth modestly, and when the foolish ones address them answer: Peace; And who spend the night before their Lord, prostrate and standing", ur: "رحمٰن کے (سچے) بندے وه ہیں جو زمین پر فروتنی کے ساتھ چلتے ہیں اور جب بے علم لوگ ان سے باتیں کرنے لگتے ہیں تو وه کہہ دیتے ہیں کہ سلام ہے. اور جو اپنے رب کے سامنے سجدے اور قیام کرتے ہوئے راتیں گزار دیتے ہیں." },
};

/**
 * The language the wake-up ayah is heard in. Arabic is the recitation (Alafasy).
 * Urdu (Shamshad Ali Khan) and English (Ibrahim Walk) translations are saved in the app
 * (about 636 KB in all); other languages stream per ayah, so they need internet.
 */
export type WakeVoice = { id: string; label: string; bundled?: 'ur' | 'en' };
export const WAKE_VOICES: WakeVoice[] = [
  { id: 'ar', label: 'العربية' },
  { id: 'ur.khan', label: 'اردو', bundled: 'ur' },
  { id: 'en.walk', label: 'English', bundled: 'en' },
  { id: 'fr.leclerc', label: 'Français' },
  { id: 'ru.kuliev-audio', label: 'Русский' },
  { id: 'zh.chinese', label: '中文' },
  { id: 'kk.khalifahaltai-audio', label: 'Қазақша' },
  { id: 'uz.sodik-audio', label: 'Oʻzbekcha' },
];
export const WAKE_VOICE_CLIPS: Record<string, { ur: number; en: number }> = {
  muzzammil: { ur: require('../../assets/wake-ayat/translation/muzzammil_ur.m4a'), en: require('../../assets/wake-ayat/translation/muzzammil_en.m4a') },
  isra: { ur: require('../../assets/wake-ayat/translation/isra_ur.m4a'), en: require('../../assets/wake-ayat/translation/isra_en.m4a') },
  sajdah: { ur: require('../../assets/wake-ayat/translation/sajdah_ur.m4a'), en: require('../../assets/wake-ayat/translation/sajdah_en.m4a') },
  dhariyat: { ur: require('../../assets/wake-ayat/translation/dhariyat_ur.m4a'), en: require('../../assets/wake-ayat/translation/dhariyat_en.m4a') },
  imran: { ur: require('../../assets/wake-ayat/translation/imran_ur.m4a'), en: require('../../assets/wake-ayat/translation/imran_en.m4a') },
  furqan: { ur: require('../../assets/wake-ayat/translation/furqan_ur.m4a'), en: require('../../assets/wake-ayat/translation/furqan_en.m4a') },
};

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

/** Today's Maghrib and Fajr, for the night (Maghrib → Fajr). PRAYERS holds the calculated times. */
export const NIGHT = {
  get maghrib() { return PRAYERS.find((p) => p.id === 'maghrib')!.time; },
  get fajr() { return PRAYERS.find((p) => p.id === 'fajr')!.time; },
};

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
