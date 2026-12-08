// Recitation audio: stream from the configured server, or play from a
// per-surah offline download (one mp3 per ayah, stored in the documents dir).
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { ayahAudioUrl } from '@/config';
import { SURAHS } from '@/data/quran';
import { globalAyahNumber } from './quranText';

export const offlineSupported = Platform.OS !== 'web';

const surahDir = (reciterId: string, surah: number) => new Directory(Paths.document, 'recitations', reciterId, String(surah));
const ayahFile = (reciterId: string, surah: number, ayah: number) => new File(surahDir(reciterId, surah), `${ayah}.mp3`);

/** Local file URI if this ayah is downloaded, otherwise the streaming URL. */
export function ayahSource(reciterId: string, surah: number, ayah: number): string {
  if (offlineSupported) {
    try {
      const f = ayahFile(reciterId, surah, ayah);
      if (f.exists) return f.uri;
    } catch {
      // fall back to streaming
    }
  }
  return ayahAudioUrl(reciterId, globalAyahNumber(surah, ayah));
}

export function isSurahDownloaded(reciterId: string, surah: number): boolean {
  if (!offlineSupported) return false;
  try {
    const count = SURAHS[surah - 1].ayahs;
    return ayahFile(reciterId, surah, 1).exists && ayahFile(reciterId, surah, count).exists;
  } catch {
    return false;
  }
}

/** Downloads every ayah of a surah. Calls onProgress(done, total). */
export async function downloadSurah(reciterId: string, surah: number, onProgress?: (done: number, total: number) => void) {
  if (!offlineSupported) throw new Error('Offline download is not available on web');
  const total = SURAHS[surah - 1].ayahs;
  const dir = surahDir(reciterId, surah);
  if (!dir.exists) dir.create({ intermediates: true });
  for (let a = 1; a <= total; a++) {
    const f = ayahFile(reciterId, surah, a);
    if (!f.exists) await File.downloadFileAsync(ayahAudioUrl(reciterId, globalAyahNumber(surah, a)), f);
    onProgress?.(a, total);
  }
}

export function deleteSurahDownload(reciterId: string, surah: number) {
  if (!offlineSupported) return;
  const dir = surahDir(reciterId, surah);
  if (dir.exists) dir.delete();
}

export type AyahRef = { surah: number; ayah: number };

/** How many of these ayat are saved on the device for this reciter. */
export function countDownloaded(reciterId: string, items: AyahRef[]): number {
  if (!offlineSupported) return 0;
  let n = 0;
  for (const it of items) {
    try {
      if (ayahFile(reciterId, it.surah, it.ayah).exists) n++;
    } catch {
      // not downloaded
    }
  }
  return n;
}

/** Downloads a list of ayat (e.g. a Sakinah track). Calls onProgress(done, total). */
export async function downloadAyahs(reciterId: string, items: AyahRef[], onProgress?: (done: number, total: number) => void) {
  if (!offlineSupported) throw new Error('Offline download is not available on web');
  let done = 0;
  for (const it of items) {
    const dir = surahDir(reciterId, it.surah);
    if (!dir.exists) dir.create({ intermediates: true });
    const f = ayahFile(reciterId, it.surah, it.ayah);
    if (!f.exists) await File.downloadFileAsync(ayahAudioUrl(reciterId, globalAyahNumber(it.surah, it.ayah)), f);
    onProgress?.(++done, items.length);
  }
}

/** Removes these ayat from the device (other ayat of the same surah stay). */
export function deleteAyahs(reciterId: string, items: AyahRef[]) {
  if (!offlineSupported) return;
  for (const it of items) {
    try {
      const f = ayahFile(reciterId, it.surah, it.ayah);
      if (f.exists) f.delete();
    } catch {
      // already gone
    }
  }
}
