// Bundled Quran text, kept in app memory (no network needed).
//
// Arabic: Tanzil Uthmani text (tanzil.net), via the alquran.cloud export.
//   Tanzil license: may be copied and used freely, including commercially,
//   as long as the text is NOT modified and the source (tanzil.net) is credited.
//   The only processing done here: the leading Bismillah in ayah 1 of each
//   surah (except 1 and 9) was moved out so the app can show it as a header.
// English: Marmaduke Pickthall, "The Meaning of the Glorious Koran" (1930),
//   public domain.
//
// Format of quran-text.json: surahs[surah-1][ayah-1] = [arabic, english, page, juz, sajda(0|1)]
import { SURAHS } from '@/data/quran';

type Row = [string, string, number, number, 0 | 1];
export type Ayah = { n: number; ar: string; en: string; page: number; juz: number; sajda: boolean };

let cache: Row[][] | null = null;
const data = () => {
  // Lazy require so the 2 MB JSON is only parsed the first time the Quran is opened.
  if (!cache) cache = require('@/data/quran-text.json') as Row[][];
  return cache;
};

export function getAyahs(surah: number): Ayah[] {
  return data()[surah - 1].map(([ar, en, page, juz, sajda], i) => ({ n: i + 1, ar, en, page, juz, sajda: sajda === 1 }));
}

export function getAyah(surah: number, ayah: number): Ayah | undefined {
  return getAyahs(surah)[ayah - 1];
}

const OFFSETS = SURAHS.reduce<number[]>((acc, s, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + SURAHS[i - 1].ayahs);
  return acc;
}, []);

/** 1-based ayah number across the whole Quran (1…6236), used for audio files. */
export const globalAyahNumber = (surah: number, ayah: number) => OFFSETS[surah - 1] + ayah;

export const QURAN_TEXT_CREDIT =
  'Arabic text: Tanzil Project (tanzil.net), Uthmani script, unmodified. English: M. Pickthall (1930), public domain.';

let pageStarts: { surah: number; ayah: number }[] | null = null;
/** First ayah on each mushaf page (index = page − 1). */
const starts = () => {
  if (!pageStarts) {
    pageStarts = [];
    data().forEach((rows, s) => rows.forEach((r, a) => {
      if (!pageStarts![r[2] - 1]) pageStarts![r[2] - 1] = { surah: s + 1, ayah: a + 1 };
    }));
  }
  return pageStarts;
};

/** Mushaf page (1–604) of an ayah. */
export const pageOf = (surah: number, ayah: number) => data()[surah - 1]?.[ayah - 1]?.[2] ?? 1;

/** Where a mushaf page begins. */
export const pageStart = (page: number) => starts()[Math.max(1, Math.min(604, page)) - 1];

/** The ayah after this one, across surahs; undefined after An-Nas. */
export const nextAyah = (surah: number, ayah: number) =>
  ayah < SURAHS[surah - 1].ayahs ? { surah, ayah: ayah + 1 } : surah < 114 ? { surah: surah + 1, ayah: 1 } : undefined;
