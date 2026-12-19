// App configuration. Recitation audio is streamed from a server/CDN; point
// EXPO_PUBLIC_QURAN_AUDIO_BASE_URL at your own server later (same path layout:
// `<base>/<bitrate>/<reciterId>/<globalAyahNumber>.mp3`).

import { Platform } from 'react-native';

export const QURAN_AUDIO_BASE_URL =
  process.env.EXPO_PUBLIC_QURAN_AUDIO_BASE_URL ?? 'https://cdn.islamic.network/quran/audio';

/** Is Tariq+ sold in this version? Version 1 is free: everything is open, and no paywall,
 *  price or "Tariq+" label shows. To sell it, build with EXPO_PUBLIC_TARIQ_PLUS=on (eas.json)
 *  and turn off PLUS_FOR_EVERYONE on the server once most people have that version. */
export const PLUS_ON_SALE = process.env.EXPO_PUBLIC_TARIQ_PLUS === 'on';

/** Both stores want these two on the subscription screen. Apple's standard terms are
 *  used on iPhone until EXPO_PUBLIC_TERMS_URL is set; a link without an address is hidden. */
export const TERMS_URL: string | undefined =
  process.env.EXPO_PUBLIC_TERMS_URL ?? (Platform.OS === 'ios' ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/' : undefined);
export const PRIVACY_URL: string | undefined = process.env.EXPO_PUBLIC_PRIVACY_URL;

export type Reciter = {
  id: string;
  name: string;
  bitrate: number;
  /** Shown under the name: the Arabic name, or who reads the translation. */
  note: string;
  translation?: boolean;
};

export const RECITERS: Reciter[] = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', bitrate: 128, note: 'مشاري العفاسي' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdur-Rahman As-Sudais', bitrate: 64, note: 'عبدالرحمن السديس' },
  { id: 'ar.saoodshuraym', name: 'Saud Ash-Shuraim', bitrate: 64, note: 'سعود الشريم' },
  { id: 'ar.mahermuaiqly', name: 'Maher Al-Muaiqly', bitrate: 128, note: 'ماهر المعيقلي' },
  { id: 'ar.abdulsamad', name: 'Abdul Basit Abdus-Samad', bitrate: 64, note: 'عبدالباسط عبدالصمد' },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', bitrate: 128, note: 'محمود خليل الحصري' },
  { id: 'ar.husarymujawwad', name: 'Al-Husary (melodic)', bitrate: 64, note: 'الحصري (المجود)' },
  { id: 'ar.minshawi', name: 'Mohamed Siddiq Al-Minshawi', bitrate: 128, note: 'محمد صديق المنشاوي' },
  { id: 'ar.minshawimujawwad', name: 'Al-Minshawi (melodic)', bitrate: 64, note: 'المنشاوي (المجود)' },
  { id: 'ar.shaatree', name: 'Abu Bakr Ash-Shatri', bitrate: 128, note: 'أبو بكر الشاطري' },
  { id: 'ar.ahmedajamy', name: 'Ahmed Al-Ajmi', bitrate: 128, note: 'أحمد بن علي العجمي' },
  { id: 'ar.hanirifai', name: 'Hani Ar-Rifai', bitrate: 64, note: 'هاني الرفاعي' },
  { id: 'ar.hudhaify', name: 'Ali Al-Hudhaify', bitrate: 128, note: 'علي بن عبدالرحمن الحذيفي' },
  { id: 'ar.muhammadayyoub', name: 'Muhammad Ayyub', bitrate: 128, note: 'محمد أيوب' },
  { id: 'ar.muhammadjibreel', name: 'Muhammad Jibreel', bitrate: 128, note: 'محمد جبريل' },
  { id: 'ar.abdullahbasfar', name: 'Abdullah Basfar', bitrate: 64, note: 'عبد الله بصفر' },
  { id: 'ar.ibrahimakhbar', name: 'Ibrahim Al-Akhdar', bitrate: 32, note: 'إبراهيم الأخضر' },
  { id: 'ar.aymanswoaid', name: 'Ayman Suwaid', bitrate: 64, note: 'أيمن سويد' },
  { id: 'ar.parhizgar', name: 'Shahriar Parhizgar', bitrate: 48, note: 'شهریار پرهیزگار' },

  { id: 'ur.khan', name: 'Urdu', bitrate: 64, note: 'Shamshad Ali Khan', translation: true },
  { id: 'en.walk', name: 'English', bitrate: 192, note: 'Ibrahim Walk', translation: true },
  { id: 'fr.leclerc', name: 'French', bitrate: 128, note: 'Youssouf Leclerc', translation: true },
  { id: 'ru.kuliev-audio', name: 'Russian', bitrate: 128, note: 'Elmir Kuliev', translation: true },
  { id: 'zh.chinese', name: 'Chinese', bitrate: 128, note: '中文', translation: true },
  { id: 'kk.khalifahaltai-audio', name: 'Kazakh', bitrate: 128, note: 'Khalifah Altai', translation: true },
  { id: 'uz.sodik-audio', name: 'Uzbek', bitrate: 128, note: 'Muhammad Sodik', translation: true },
];

export const reciterById = (id: string) => RECITERS.find((r) => r.id === id) ?? RECITERS[0];
/** "Maher Al-Muaiqly", or "Urdu translation" for a spoken translation. */
export const reciterLabel = (r: Reciter) => (r.translation ? `${r.name} translation` : r.name);

export const DEFAULT_RECITER = RECITERS[0].id;

export const ayahAudioUrl = (reciterId: string, globalAyah: number) => {
  const r = reciterById(reciterId);
  return `${QURAN_AUDIO_BASE_URL}/${r.bitrate}/${r.id}/${globalAyah}.mp3`;
};
