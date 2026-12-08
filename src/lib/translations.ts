// Ayah translations in many languages.
//
// English (Pickthall) is bundled with the app. Every other language comes from
// QuranEnc.com (King Fahd Complex / Rowwad translations, free to use with credit
// and without changing the text). A surah is fetched once, then kept in memory
// and, on the phone, saved on the device so it also works offline.
// Footnote markers like "[1]" are hidden; the wording itself is not changed.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getAyahs } from './quranText';

export type TranslationLang = { id: string; label: string; native: string; source: string; rtl?: boolean; key?: string };

export const TRANSLATION_LANGS: TranslationLang[] = [
  { id: 'en', label: 'English', native: 'English', source: 'Pickthall (bundled, works offline)' },
  { id: 'en.saheeh', label: 'English (Saheeh Intl.)', native: 'English', source: 'Saheeh International · QuranEnc', key: 'english_saheeh' },
  { id: 'ur', label: 'Urdu', native: 'اردو', source: 'Muhammad Junagarhi · QuranEnc', rtl: true, key: 'urdu_junagarhi' },
  { id: 'hi', label: 'Hindi', native: 'हिन्दी', source: 'Azizul Haq Al-Omari · QuranEnc', key: 'hindi_omari' },
  { id: 'bn', label: 'Bengali', native: 'বাংলা', source: 'Rowwad · QuranEnc', key: 'bengali_rwwad' },
  { id: 'id', label: 'Indonesian', native: 'Bahasa Indonesia', source: 'Ministry of Religious Affairs · QuranEnc', key: 'indonesian_affairs' },
  { id: 'tr', label: 'Turkish', native: 'Türkçe', source: 'Rowwad · QuranEnc', key: 'turkish_rwwad' },
  { id: 'fr', label: 'French', native: 'Français', source: 'Noor International · QuranEnc', key: 'french_montada' },
  { id: 'es', label: 'Spanish', native: 'Español', source: 'Isa Garcia · QuranEnc', key: 'spanish_garcia' },
  { id: 'de', label: 'German', native: 'Deutsch', source: 'Frank Bubenheim · QuranEnc', key: 'german_bubenheim' },
  { id: 'fa', label: 'Persian', native: 'فارسی', source: 'Rowwad · QuranEnc', rtl: true, key: 'persian_ih' },
  { id: 'ps', label: 'Pashto', native: 'پښتو', source: 'Rowwad · QuranEnc', rtl: true, key: 'pashto_rwwad' },
  { id: 'zh', label: 'Chinese', native: '中文', source: 'Muhammad Makeen · QuranEnc', key: 'chinese_makin' },
  { id: 'ml', label: 'Malayalam', native: 'മലയാളം', source: 'Abdul Hamid & Kunhi · QuranEnc', key: 'malayalam_kunhi' },
  { id: 'ta', label: 'Tamil', native: 'தமிழ்', source: 'Abdulhamid Baqawi · QuranEnc', key: 'tamil_baqavi' },
  { id: 'sw', label: 'Swahili', native: 'Kiswahili', source: 'Al-Barwani · QuranEnc', key: 'swahili_barawani' },
  { id: 'so', label: 'Somali', native: 'Soomaali', source: 'Abdullah Yaqoub · QuranEnc', key: 'somali_yacob' },
  { id: 'uz', label: 'Uzbek', native: 'Oʻzbek', source: 'Alaauddin Mansour · QuranEnc', key: 'uzbek_mansour' },
  { id: 'bs', label: 'Bosnian', native: 'Bosanski', source: 'Muhamed Mehanović · QuranEnc', key: 'bosnian_mihanovich' },
  { id: 'sq', label: 'Albanian', native: 'Shqip', source: 'Hassan Nahi · QuranEnc', key: 'albanian_nahi' },
];
export const langById = (id: string) => TRANSLATION_LANGS.find((l) => l.id === id) ?? TRANSLATION_LANGS[0];

/** The person's chosen translation language, shared by the players. */
export const useTranslationLang = create<{ lang: string; setLang: (id: string) => void }>()(
  persist((set) => ({ lang: 'en', setLang: (lang) => set({ lang }) }), { name: 'tariq.translationLang.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ lang }) => ({ lang }) }),
);

const native = Platform.OS !== 'web';
const memory = new Map<string, string[]>(); // `${key}:${surah}` -> text per ayah
const fileFor = (key: string, surah: number) => new File(new Directory(Paths.document, 'translations', key), `${surah}.json`);
const clean = (t: string) => t.replace(/\s*\[\d+\]/g, '').trim();

function readSaved(key: string, surah: number): string[] | undefined {
  if (!native) return undefined;
  try {
    const f = fileFor(key, surah);
    return f.exists ? (JSON.parse(f.textSync()) as string[]) : undefined;
  } catch {
    return undefined;
  }
}

/** Already available without the internet? */
export function hasTranslation(langId: string, surah: number) {
  const l = langById(langId);
  return !l.key || memory.has(`${l.key}:${surah}`) || !!readSaved(l.key, surah);
}

/** Translation of every ayah in a surah. Fetches once, then works offline on the phone. */
export async function surahTranslation(langId: string, surah: number): Promise<string[]> {
  const l = langById(langId);
  if (!l.key) return getAyahs(surah).map((a) => a.en);
  const id = `${l.key}:${surah}`;
  const cached = memory.get(id) ?? readSaved(l.key, surah);
  if (cached) {
    memory.set(id, cached);
    return cached;
  }
  const res = await fetch(`https://quranenc.com/api/v1/translation/sura/${l.key}/${surah}`);
  if (!res.ok) throw new Error(`Translation not available (${res.status})`);
  const json = (await res.json()) as { result: { aya: string; translation: string }[] };
  const list: string[] = [];
  for (const r of json.result) list[Number(r.aya) - 1] = clean(r.translation);
  memory.set(id, list);
  if (native) {
    try {
      const f = fileFor(l.key, surah);
      const dir = new Directory(Paths.document, 'translations', l.key);
      if (!dir.exists) dir.create({ intermediates: true });
      if (!f.exists) f.create();
      f.write(JSON.stringify(list));
    } catch {
      // keep it in memory only
    }
  }
  return list;
}
