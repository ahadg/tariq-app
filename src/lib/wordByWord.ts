// Word-by-word meanings: each Arabic word of an ayah with its meaning under it.
//
// Words and their meanings come from the Tariq server, which keeps a copy synced
// from Quran Foundation (quran.com). Their terms say a copy must be refreshed at
// least every 7 days and Quran Foundation must be credited. So a surah is saved
// on the phone with the time it was saved, used as-is for 7 days, then fetched
// again; when the phone is offline the saved copy keeps working.
// Word meanings exist in fewer languages than full translations; other
// languages show English word meanings.
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { api } from '@/server/api';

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

export const WORD_BY_WORD_CREDIT = 'Word-by-word meanings: Quran Foundation (quran.com).';

/** Saved copies older than this are fetched again when the phone is online. */
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;

const native = Platform.OS !== 'web';
type Saved = { savedAt: number; words: Word[][] };
const memory = new Map<string, Saved>(); // `${lang}:${surah}`
const dirFor = (lang: string) => new Directory(Paths.document, 'wbw', lang);

function readSaved(lang: string, surah: number): Saved | undefined {
  if (!native) return undefined;
  try {
    const f = new File(dirFor(lang), `${surah}.json`);
    if (!f.exists) return undefined;
    const data = JSON.parse(f.textSync()) as Saved | Word[][];
    // Copies saved by older versions were a bare array: treat them as due for a refresh.
    return Array.isArray(data) ? { savedAt: 0, words: data } : data;
  } catch {
    return undefined;
  }
}

function save(lang: string, surah: number, saved: Saved) {
  if (!native) return;
  try {
    const dir = dirFor(lang);
    if (!dir.exists) dir.create({ intermediates: true });
    const f = new File(dir, `${surah}.json`);
    if (!f.exists) f.create();
    f.write(JSON.stringify(saved));
  } catch {
    // keep it in memory only
  }
}

/** Words of every ayah in a surah (index = ayah − 1), in the chosen language. */
export async function surahWords(langId: string, surah: number): Promise<Word[][]> {
  const lang = wordLangFor(langId);
  const id = `${lang}:${surah}`;
  const cached = memory.get(id) ?? readSaved(lang, surah);
  if (cached) memory.set(id, cached);
  if (cached && Date.now() - cached.savedAt < REFRESH_MS) return cached.words;
  try {
    const res = await api<{ ayahs: Word[][] }>(`/quran/words/${surah}?lang=${encodeURIComponent(lang)}`);
    const saved = { savedAt: Date.now(), words: res.ayahs };
    memory.set(id, saved);
    save(lang, surah, saved);
    return saved.words;
  } catch (e) {
    if (cached) return cached.words; // offline or server down: the saved copy still works
    throw e;
  }
}
