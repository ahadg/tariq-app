// Ayah translations in many languages.
//
// English (Pickthall) is bundled with the app. Every other language is a
// QuranEnc.com translation (King Fahd Complex / Rowwad, free to use with credit,
// the version shown, and without changing the text), served from the Tariq
// server's own copy, which it keeps at QuranEnc's latest version. A surah is
// saved on the phone and fetched again after 7 days so updates arrive; when the
// phone is offline the saved copy keeps working.
// Footnote markers like "[1]" are hidden; the wording itself is not changed.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { api } from '@/server/api';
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
/** Saved copies older than this are fetched again when the phone is online. */
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
type Saved = { savedAt: number; version?: string; list: string[] };
const memory = new Map<string, Saved>(); // `${key}:${surah}`
const fileFor = (key: string, surah: number) => new File(new Directory(Paths.document, 'translations', key), `${surah}.json`);
const clean = (t: string) => t.replace(/\s*\[\d+\]/g, '').trim();

function readSaved(key: string, surah: number): Saved | undefined {
  if (!native) return undefined;
  try {
    const f = fileFor(key, surah);
    if (!f.exists) return undefined;
    const data = JSON.parse(f.textSync()) as Saved | string[];
    // Copies saved by older versions were a bare array: treat them as due for a refresh.
    return Array.isArray(data) ? { savedAt: 0, list: data } : data;
  } catch {
    return undefined;
  }
}

/** Already available without the internet? */
export function hasTranslation(langId: string, surah: number) {
  const l = langById(langId);
  return !l.key || memory.has(`${l.key}:${surah}`) || !!readSaved(l.key, surah);
}

/** "Urdu: Muhammad Junagarhi · QuranEnc.com, version 1.1.0" once a surah has loaded. */
export function translationCredit(langId: string, surah: number): string | undefined {
  const l = langById(langId);
  if (!l.key) return undefined;
  const v = memory.get(`${l.key}:${surah}`)?.version;
  return `${l.label} translation: ${l.source.replace(' · QuranEnc', '')} · QuranEnc.com${v ? `, version ${v}` : ''}.`;
}

/** Translation of every ayah in a surah. Saved on the phone, refreshed weekly. */
export async function surahTranslation(langId: string, surah: number): Promise<string[]> {
  const l = langById(langId);
  if (!l.key) return getAyahs(surah).map((a) => a.en);
  const id = `${l.key}:${surah}`;
  const cached = memory.get(id) ?? readSaved(l.key, surah);
  if (cached) memory.set(id, cached);
  if (cached && Date.now() - cached.savedAt < REFRESH_MS) return cached.list;
  let saved: Saved;
  try {
    const res = await api<{ version: string; ayahs: string[] }>(`/quran/translations/${l.key}/${surah}`);
    saved = { savedAt: Date.now(), version: res.version, list: res.ayahs.map((t) => clean(t ?? '')) };
  } catch (e) {
    if (cached) return cached.list; // offline or server down: the saved copy still works
    throw e;
  }
  memory.set(id, saved);
  if (native) {
    try {
      const f = fileFor(l.key, surah);
      const dir = new Directory(Paths.document, 'translations', l.key);
      if (!dir.exists) dir.create({ intermediates: true });
      if (!f.exists) f.create();
      f.write(JSON.stringify(saved));
    } catch {
      // keep it in memory only
    }
  }
  return saved.list;
}
