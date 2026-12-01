// App configuration. Recitation audio is streamed from a server/CDN; point
// EXPO_PUBLIC_QURAN_AUDIO_BASE_URL at your own server later (same path layout:
// `<base>/<bitrate>/<reciterId>/<globalAyahNumber>.mp3`).

export const QURAN_AUDIO_BASE_URL =
  process.env.EXPO_PUBLIC_QURAN_AUDIO_BASE_URL ?? 'https://cdn.islamic.network/quran/audio';

export type Reciter = { id: string; name: string; bitrate: number };

export const RECITERS: Reciter[] = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', bitrate: 128 },
  { id: 'ar.abdurrahmaansudais', name: 'Abdur-Rahman As-Sudais', bitrate: 64 },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', bitrate: 128 },
  { id: 'ar.minshawi', name: 'Mohamed Siddiq Al-Minshawi', bitrate: 128 },
];

export const DEFAULT_RECITER = RECITERS[0].id;

export const ayahAudioUrl = (reciterId: string, globalAyah: number) => {
  const r = RECITERS.find((x) => x.id === reciterId) ?? RECITERS[0];
  return `${QURAN_AUDIO_BASE_URL}/${r.bitrate}/${r.id}/${globalAyah}.mp3`;
};
