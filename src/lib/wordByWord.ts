// Word-by-word meanings: each Arabic word of an ayah with its meaning under it.
//
// Words and their meanings come from the Quran.com API (quran.com, free to use
// with credit). A surah is fetched once, then kept in memory and, on the phone,
// saved on the device so it also works offline. Word meanings exist in fewer
// languages than full translations; other languages show English word meanings.
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export type Word = { ar: string; meaning: string };

/** Translation language id → Quran.com word-by-word language code. */
const WBW_LANGS: Record<string, string> = {
  en: 'en',
  'en.saheeh': 'en',
  ur: 'ur',
  hi: 'hi',
  bn: 'bn',
  id: 'id',
  tr: 'tr',
  fa: 'fa',
  ta: 'ta',
};

/** The language word meanings are shown in for a chosen translation language. */
export const wordLangFor = (langId: string) => WBW_LANGS[langId] ?? 'en';
/** True when word meanings come in this translation language (otherwise English). */
export const hasWordMeanings = (langId: string) => langId in WBW_LANGS;

export const WORD_BY_WORD_CREDIT = 'Word-by-word meanings: Quran.com.';

const native = Platform.OS !== 'web';
const memory = new Map<string, Word[][]>(); // `${lang}:${surah}` -> words per ayah
const dirFor = (lang: string) => new Directory(Paths.document, 'wbw', lang);

function readSaved(lang: string, surah: number): Word[][] | undefined {
  if (!native) return undefined;
  try {
    const f = new File(dirFor(lang), `${surah}.json`);
    return f.exists ? (JSON.parse(f.textSync()) as Word[][]) : undefined;
  } catch {
    return undefined;
  }
}

type ApiWord = { char_type_name: string; text_uthmani?: string; translation?: { text?: string } };
type ApiPage = { verses: { verse_number: number; words: ApiWord[] }[]; pagination: { next_page: number | null } };

/** Words of every ayah in a surah (index = ayah − 1), in the chosen language. */
export async function surahWords(langId: string, surah: number): Promise<Word[][]> {
  const lang = wordLangFor(langId);
  const id = `${lang}:${surah}`;
  const cached = memory.get(id) ?? readSaved(lang, surah);
  if (cached) {
    memory.set(id, cached);
    return cached;
  }
  const out: Word[][] = [];
  let page: number | null = 1;
  while (page) {
    const res = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${surah}?words=true&language=${lang}&word_fields=text_uthmani&per_page=50&page=${page}`);
    if (!res.ok) throw new Error(`Word meanings not available (${res.status})`);
    const json = (await res.json()) as ApiPage;
    for (const v of json.verses)
      out[v.verse_number - 1] = v.words.filter((w) => w.char_type_name === 'word').map((w) => ({ ar: w.text_uthmani ?? '', meaning: w.translation?.text ?? '' }));
    page = json.pagination?.next_page ?? null;
  }
  memory.set(id, out);
  if (native) {
    try {
      const dir = dirFor(lang);
      if (!dir.exists) dir.create({ intermediates: true });
      const f = new File(dir, `${surah}.json`);
      if (!f.exists) f.create();
      f.write(JSON.stringify(out));
    } catch {
      // keep it in memory only
    }
  }
  return out;
}
