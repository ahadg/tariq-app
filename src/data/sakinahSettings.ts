// Sakinah player settings, saved on the device.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { RECITERS } from '@/config';

/** What you hear: the Arabic recitation, a spoken translation, or each ayah in Arabic then translated. */
export type VoiceMode = 'arabic' | 'translation' | 'both';

type State = {
  mode: VoiceMode;
  /** Arabic reciter for Sakinah; null follows the Quran reciter. */
  reciter: string | null;
  /** Spoken translation voice (a RECITERS id with translation: true). */
  speaker: string;
  /** Sleep timer a track starts with (minutes, 0 = off). */
  timer: number;
  /** Play the track again when it ends. */
  repeat: boolean;
  /** Open the full player (with translation) when a track starts. */
  autoOpen: boolean;
};
type Actions = { set: (patch: Partial<State>) => void };

export const ARABIC_RECITERS = RECITERS.filter((r) => !r.translation);
export const SPEAKERS = RECITERS.filter((r) => r.translation);

export const useSakinahSettings = create<State & Actions>()(
  persist(
    (set) => ({ mode: 'arabic', reciter: null, speaker: 'ur.khan', timer: 0, repeat: false, autoOpen: false, set: (patch) => set(patch) }),
    { name: 'tariq.sakinah.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ set: _s, ...rest }) => rest },
  ),
);

/** The voices to play for each ayah, in order. */
export function sakinahVoices(s: Pick<State, 'mode' | 'reciter' | 'speaker'>, quranReciter: string): string[] {
  const arabic = s.reciter ?? (RECITERS.find((r) => r.id === quranReciter && !r.translation)?.id ?? ARABIC_RECITERS[0].id);
  return s.mode === 'arabic' ? [arabic] : s.mode === 'translation' ? [s.speaker] : [arabic, s.speaker];
}
