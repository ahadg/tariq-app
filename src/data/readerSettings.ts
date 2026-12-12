// Quran reader display settings, saved on the device.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { colors } from '@/theme/tokens';

export type ReaderMode = 'ayah' | 'mushaf';
export type LineSpacing = 'compact' | 'comfortable' | 'spacious';
export type TextTone = 'bright' | 'soft' | 'sepia';

export const ARABIC_SIZES = { min: 20, max: 48, step: 2, default: 28 };
export const TRANSLATION_SIZES = { min: 12, max: 24, step: 1, default: 15 };
export const LINE_SPACING: Record<LineSpacing, { label: string; factor: number }> = {
  compact: { label: 'Compact', factor: 1.65 },
  comfortable: { label: 'Comfortable', factor: 2 },
  spacious: { label: 'Spacious', factor: 2.4 },
};
export const TEXT_TONES: Record<TextTone, { label: string; color: string }> = {
  bright: { label: 'Bright', color: colors.text },
  soft: { label: 'Soft', color: '#C9CED8' },
  sepia: { label: 'Sepia', color: '#E9D8B4' },
};

type State = {
  mode: ReaderMode;
  arabicSize: number;
  spacing: LineSpacing;
  tone: TextTone;
  translation: boolean;
  translationSize: number;
  /** Show each Arabic word with its meaning under it (Ayah by ayah layout). */
  wordByWord: boolean;
  /** Recitation speed: 1 is normal. */
  rate: number;
  /** Scroll along with the recitation. */
  follow: boolean;
  /** Show the ayah number, bookmark and play buttons above each ayah (ayah mode). */
  tools: boolean;
  /** Keep the screen on while a surah is open. */
  keepAwake: boolean;
  /** What you hear: the recitation, the spoken meaning, or each ayah then its meaning. */
  listen: 'arabic' | 'translation' | 'both';
  /** Spoken translation voice (a RECITERS id with translation: true). */
  speaker: string;
  /** Hifz (memorising) preferences. rounds 0 = keep repeating until stopped. */
  hifz: HifzPrefs;
};
export type HifzPrefs = { each: number; rounds: number; pause: number; hide: boolean };
export const HIFZ_EACH = [1, 3, 5, 10];
export const HIFZ_ROUNDS = [1, 3, 5, 0];
export const HIFZ_PAUSE = [0, 2, 5, 10];
/** Recitation speeds offered in settings and in the Quran setup. */
export const RATES: { rate: number; label: string; note: string }[] = [
  { rate: 0.75, label: '0.75×', note: 'Slow, to follow along' },
  { rate: 1, label: '1×', note: 'As recited' },
  { rate: 1.25, label: '1.25×', note: 'A little faster' },
  { rate: 1.5, label: '1.5×', note: 'Fast review' },
];

/** How the Quran is shown: the three choices of the Quran setup. */
export type DisplayMode = 'arabic' | 'meaning' | 'words';
export const displayModeOf = (s: { translation: boolean; wordByWord: boolean }): DisplayMode => (s.wordByWord ? 'words' : s.translation ? 'meaning' : 'arabic');
/** The settings a display mode stands for. Word by word needs the Ayah by ayah layout. */
export const displayPatch = (m: DisplayMode): { translation: boolean; wordByWord: boolean; mode?: ReaderMode } =>
  m === 'arabic' ? { translation: false, wordByWord: false } : m === 'meaning' ? { translation: true, wordByWord: false } : { translation: true, wordByWord: true, mode: 'ayah' };

type Actions = { set: (patch: Partial<State>) => void; reset: () => void };

const DEFAULTS: State = {
  mode: 'ayah',
  arabicSize: ARABIC_SIZES.default,
  spacing: 'comfortable',
  tone: 'bright',
  translation: true,
  translationSize: TRANSLATION_SIZES.default,
  wordByWord: false,
  rate: 1,
  follow: true,
  tools: true,
  keepAwake: true,
  listen: 'arabic',
  speaker: 'ur.khan',
  hifz: { each: 3, rounds: 1, pause: 2, hide: false },
};

export const useReaderSettings = create<State & Actions>()(
  persist(
    (set) => ({ ...DEFAULTS, set: (patch) => set(patch), reset: () => set(DEFAULTS) }),
    { name: 'tariq.reader.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ set: _s, reset: _r, ...rest }) => rest },
  ),
);

/** Text styles for the Arabic, from the settings. */
export const arabicStyle = (s: Pick<State, 'arabicSize' | 'spacing' | 'tone'>) => ({
  fontSize: s.arabicSize,
  lineHeight: Math.round(s.arabicSize * LINE_SPACING[s.spacing].factor),
  color: TEXT_TONES[s.tone].color,
});
