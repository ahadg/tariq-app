// Sakinah: calming listening by mood. Quran tracks stream ayah-by-ayah from the
// configured recitation server (src/config.ts). Naats/nasheeds are voice-only and
// need licensed audio: they're listed as placeholders until you add a source URL.
import type { IconName } from '@/components/ui';

export type Track =
  | { id: string; kind: 'quran'; title: string; subtitle: string; /** [surah, fromAyah, toAyah] played in order */ segments: [number, number, number][]; free?: boolean; minutes: number }
  | { id: string; kind: 'naat'; title: string; subtitle: string; url?: string; free?: boolean; minutes: number };

export type Mood = {
  id: string;
  title: string;
  ar: string;
  blurb: string;
  icon: IconName;
  colors: [string, string, string];
  tracks: Track[];
};

export const MOODS: Mood[] = [
  {
    id: 'sleep',
    title: 'Sleep',
    ar: 'نَوْم',
    blurb: 'Recitations the Prophet (peace be upon him) read before sleep',
    icon: 'weather-night',
    colors: ['#1E1B4B', '#312E81', '#0B1528'],
    tracks: [
      { id: 'kursi', kind: 'quran', title: 'Ayat al-Kursi', subtitle: 'Al-Baqarah 2:255 · protection through the night', segments: [[2, 255, 255]], free: true, minutes: 1 },
      { id: 'mulk', kind: 'quran', title: 'Surah Al-Mulk', subtitle: 'The protector from the grave · Tirmidhi 2891', segments: [[67, 1, 30]], free: true, minutes: 9 },
      { id: 'baqarah-end', kind: 'quran', title: 'Last two ayat of Al-Baqarah', subtitle: '2:285–286 · “they will suffice him” · Bukhari 5009', segments: [[2, 285, 286]], minutes: 2 },
      { id: 'sajdah', kind: 'quran', title: 'Surah As-Sajdah', subtitle: 'Recited by the Prophet (pbuh) before sleeping', segments: [[32, 1, 30]], minutes: 12 },
      { id: 'quls', kind: 'quran', title: 'The three Quls', subtitle: 'Al-Ikhlas, Al-Falaq, An-Nas', segments: [[112, 1, 4], [113, 1, 5], [114, 1, 6]], minutes: 1 },
      { id: 'kafirun', kind: 'quran', title: 'Surah Al-Kafirun', subtitle: '“Recite it, then sleep at its end” · Abu Dawud 5055', segments: [[109, 1, 6]], free: true, minutes: 1 },
      { id: 'hashr-end', kind: 'quran', title: 'The beautiful names of Allah', subtitle: 'Al-Hashr 59:21–24', segments: [[59, 21, 24]], minutes: 2 },
      { id: 'isra-end', kind: 'quran', title: 'Close of Al-Isra', subtitle: '17:105–111 · the Prophet (pbuh) recited Al-Isra each night · Tirmidhi 3405', segments: [[17, 105, 111]], minutes: 2 },
    ],
  },
  {
    id: 'calm',
    title: 'Calm',
    ar: 'سَكِينَة',
    blurb: 'Slow, gentle recitation to settle the heart',
    icon: 'waves',
    colors: ['#0F3B30', '#115E59', '#0B1528'],
    tracks: [
      { id: 'rahman', kind: 'quran', title: 'Surah Ar-Rahman', subtitle: '“Which of the favours of your Lord will you deny?”', segments: [[55, 1, 78]], free: true, minutes: 14 },
      { id: 'raad28', kind: 'quran', title: 'Hearts find rest', subtitle: 'Ar-Ra’d 13:28', segments: [[13, 28, 29]], free: true, minutes: 1 },
      { id: 'maryam', kind: 'quran', title: 'Surah Maryam', subtitle: 'Mercy upon mercy', segments: [[19, 1, 40]], minutes: 10 },
      { id: 'yasin', kind: 'quran', title: 'Surah Ya-Sin', subtitle: 'The heart of the Quran', segments: [[36, 1, 83]], minutes: 18 },
      { id: 'sakinah-ayat', kind: 'quran', title: 'The ayat of Sakinah', subtitle: 'The six ayat where Allah sends down tranquillity · 2:248, 9:26, 9:40, 48:4, 48:18, 48:26', segments: [[2, 248, 248], [9, 26, 26], [9, 40, 40], [48, 4, 4], [48, 18, 18], [48, 26, 26]], free: true, minutes: 3 },
      { id: 'fajr-end', kind: 'quran', title: 'O reassured soul', subtitle: 'Al-Fajr 89:27–30', segments: [[89, 27, 30]], free: true, minutes: 1 },
      { id: 'taha', kind: 'quran', title: 'Ta-Ha: not to distress you', subtitle: 'Ta-Ha 20:1–16', segments: [[20, 1, 16]], minutes: 3 },
      { id: 'waqiah', kind: 'quran', title: 'Surah Al-Waqi’ah', subtitle: 'The Inevitable', segments: [[56, 1, 96]], minutes: 15 },
      { id: 'insan', kind: 'quran', title: 'Surah Al-Insan', subtitle: 'The gardens and the reward of patience', segments: [[76, 1, 31]], minutes: 7 },
    ],
  },
  {
    id: 'anxiety',
    title: 'Anxiety relief',
    ar: 'طُمَأْنِينَة',
    blurb: 'For when the chest feels tight',
    icon: 'heart-pulse',
    colors: ['#3B1220', '#7F1D1D', '#0B1528'],
    tracks: [
      { id: 'sharh', kind: 'quran', title: 'Surah Ash-Sharh', subtitle: '“With hardship comes ease”', segments: [[94, 1, 8]], free: true, minutes: 1 },
      { id: 'duha', kind: 'quran', title: 'Surah Ad-Duha', subtitle: '“Your Lord has not forsaken you”', segments: [[93, 1, 11]], free: true, minutes: 1 },
      { id: 'yunus-dua', kind: 'quran', title: 'Du’a of Yunus', subtitle: 'Al-Anbiya 21:87–88 · from the darkness', segments: [[21, 87, 88]], minutes: 1 },
      { id: 'talaq', kind: 'quran', title: 'He will make a way out', subtitle: 'At-Talaq 65:2–3', segments: [[65, 2, 3]], minutes: 1 },
      { id: 'baqarah-patience', kind: 'quran', title: 'Glad tidings to the patient', subtitle: 'Al-Baqarah 2:153–157', segments: [[2, 153, 157]], minutes: 2 },
      { id: 'hasbuna', kind: 'quran', title: 'Allah is sufficient for us', subtitle: 'Aal-i-Imran 3:173–174 · said by Ibrahim in the fire · Bukhari 4563', segments: [[3, 173, 174]], free: true, minutes: 1 },
      { id: 'tawbah40', kind: 'quran', title: 'Do not grieve, Allah is with us', subtitle: 'At-Tawbah 9:40', segments: [[9, 40, 40]], minutes: 1 },
      { id: 'yusuf86', kind: 'quran', title: 'I complain of my grief to Allah', subtitle: 'Yusuf 12:83–87 · never despair of His mercy', segments: [[12, 83, 87]], minutes: 2 },
      { id: 'ayyub', kind: 'quran', title: 'Du’a of Ayyub', subtitle: 'Al-Anbiya 21:83–84 · “harm has touched me”', segments: [[21, 83, 84]], minutes: 1 },
      { id: 'nahl127', kind: 'quran', title: 'Be patient, do not be distressed', subtitle: 'An-Nahl 16:127–128', segments: [[16, 127, 128]], minutes: 1 },
      { id: 'baqarah186', kind: 'quran', title: 'I am near', subtitle: 'Al-Baqarah 2:186 · He answers the one who calls', segments: [[2, 186, 186]], minutes: 1 },
    ],
  },
  {
    id: 'motivation',
    title: 'Motivation',
    ar: 'هِمَّة',
    blurb: 'Rise, strive, and don’t lose hope',
    icon: 'weather-sunset-up',
    colors: ['#3B2F12', '#92400E', '#0B1528'],
    tracks: [
      { id: 'zumar53', kind: 'quran', title: 'Do not despair', subtitle: 'Az-Zumar 39:53–54', segments: [[39, 53, 54]], free: true, minutes: 1 },
      { id: 'imran133', kind: 'quran', title: 'Race toward forgiveness', subtitle: 'Aal-i-Imran 3:133–136', segments: [[3, 133, 136]], free: true, minutes: 2 },
      { id: 'asr', kind: 'quran', title: 'Surah Al-Asr', subtitle: 'The whole of success in three ayat', segments: [[103, 1, 3]], minutes: 1 },
      { id: 'kahf-start', kind: 'quran', title: 'Al-Kahf: the youth of the cave', subtitle: '18:9–16 · courage in faith', segments: [[18, 9, 16]], minutes: 3 },
      { id: 'muminun', kind: 'quran', title: 'The successful believers', subtitle: 'Al-Mu’minun 23:1–11', segments: [[23, 1, 11]], minutes: 2 },
      { id: 'imran139', kind: 'quran', title: 'Do not weaken, do not grieve', subtitle: 'Aal-i-Imran 3:139 and 3:200', segments: [[3, 139, 139], [3, 200, 200]], minutes: 1 },
      { id: 'najm39', kind: 'quran', title: 'Nothing but what you strive for', subtitle: 'An-Najm 53:39–42', segments: [[53, 39, 42]], free: true, minutes: 1 },
      { id: 'ankabut', kind: 'quran', title: 'Tested, then guided', subtitle: 'Al-Ankabut 29:2–7 and 29:69', segments: [[29, 2, 7], [29, 69, 69]], minutes: 2 },
      { id: 'luqman', kind: 'quran', title: 'Luqman’s advice to his son', subtitle: 'Luqman 31:12–19', segments: [[31, 12, 19]], minutes: 3 },
    ],
  },
  {
    id: 'naat',
    title: 'Naat & Nasheed',
    ar: 'نَعْت',
    blurb: 'Voice-only praise of the Prophet (pbuh), no instruments',
    icon: 'microphone-variant',
    colors: ['#2A2140', '#4C1D95', '#0B1528'],
    tracks: [
      // TODO(content): add licensed, voice-only audio URLs (or your own recordings) before release.
      { id: 'naat-1', kind: 'naat', title: 'Tala’al Badru ‘Alayna', subtitle: 'Traditional · voice only', free: true, minutes: 3 },
      { id: 'naat-2', kind: 'naat', title: 'Salawat on the Prophet (pbuh)', subtitle: 'Gentle dhikr chant', minutes: 5 },
      { id: 'naat-3', kind: 'naat', title: 'Qasidah al-Burdah (excerpt)', subtitle: 'Classical praise', minutes: 6 },
      { id: 'naat-4', kind: 'naat', title: 'Urdu Naat', subtitle: 'Your licensed recording', minutes: 5 },
    ],
  },
];

export const moodById = (id: string) => MOODS.find((m) => m.id === id);

/** Breathing-with-dhikr pattern (free): inhale / hold / exhale seconds and words. */
export const BREATH = [
  { phase: 'Breathe in', word: 'Subhan Allah', seconds: 4 },
  { phase: 'Hold', word: 'Alhamdulillah', seconds: 4 },
  { phase: 'Breathe out', word: 'Allahu Akbar', seconds: 6 },
];
