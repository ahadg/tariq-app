// Wake-up tasks: a small task the person must finish before a Fajr or Tahajjud
// alarm stops ringing. Easy enough to do half asleep, hard enough to wake you.
//
// The alarm keeps ringing (on Android, quieter while you work on the task; on
// iPhone, in the app) until the task is done. Lines to type are short duas and
// ayat in plain English letters, so any keyboard can type them. The English
// meanings follow Pickthall (public domain), as elsewhere in Tariq.
import type { IconName } from '@/components/ui';

export type WakeTaskId = 'type' | 'shake' | 'math' | 'memory';
export type WakeTaskChoice = 'off' | WakeTaskId | 'random';
export type WakeTaskLevel = 1 | 2 | 3;
/** Which alarms ask for a task. */
export type WakeTaskFor = 'both' | 'fajr' | 'tahajjud';
export type AlarmKind = 'tahajjud' | 'fajr';

export const WAKE_TASKS: { id: WakeTaskId; title: string; note: string; icon: IconName }[] = [
  { id: 'type', title: 'Type a line', note: 'Type a dua or ayah exactly as shown', icon: 'keyboard-outline' },
  { id: 'shake', title: 'Shake the phone', note: 'Shake it hard, again and again', icon: 'cellphone-sound' },
  { id: 'math', title: 'Solve sums', note: 'A few small sums to wake the mind', icon: 'calculator-variant-outline' },
  { id: 'memory', title: 'Repeat the pattern', note: 'Watch the stars light up, then tap them in order', icon: 'star-four-points-outline' },
];

export const LEVELS: { id: WakeTaskLevel; label: string }[] = [
  { id: 1, label: 'Gentle' },
  { id: 2, label: 'Steady' },
  { id: 3, label: 'Firm' },
];

export const taskTitle = (id: WakeTaskChoice) => (id === 'off' ? 'No task' : id === 'random' ? 'Surprise me' : WAKE_TASKS.find((x) => x.id === id)!.title);

/** What each level asks for, in words for the settings screen. */
export function levelSummary(id: WakeTaskChoice, level: WakeTaskLevel): string {
  switch (id) {
    case 'type': return ['A short dhikr', 'The waking dua', 'A full ayah'][level - 1];
    case 'shake': return `${SHAKES[level]} shakes`;
    case 'math': return ['3 easy sums', '3 two-digit sums', '3 times-table sums'][level - 1];
    case 'memory': return `A pattern of ${PATTERN[level]} stars`;
    case 'random': return 'A different task each time';
    default: return 'The alarm stops with one tap';
  }
}

/* ---------- Type a line ---------- */

export type WakeLine = { text: string; ar?: string; ref: string };

const LINES: Record<WakeTaskLevel, WakeLine[]> = {
  1: [
    { text: 'Prayer is better than sleep', ar: 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ', ref: 'From the Fajr Adhan' },
    { text: 'SubhanAllah wa bihamdihi', ar: 'سُبْحَانَ اللهِ وَبِحَمْدِهِ', ref: 'Bukhari 6405' },
    { text: 'La hawla wa la quwwata illa billah', ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ', ref: 'Bukhari 6384' },
    { text: 'Alhamdulillah for another day', ref: 'A word of thanks' },
  ],
  2: [
    { text: 'All praise is for Allah who gave us life after He took it from us, and to Him is the return', ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', ref: 'The waking dua · Bukhari 6312' },
    { text: 'Alhamdu lillahil ladhi ahyana bada ma amatana wa ilayhin nushur', ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', ref: 'The waking dua · Bukhari 6312' },
    { text: 'And some part of the night awake for it, a largess for thee', ar: 'وَمِنَ اللَّيْلِ فَتَهَجَّدْ بِهِ نَافِلَةً لَّكَ', ref: 'Al-Isra 17:79' },
  ],
  3: [
    { text: 'They used to sleep but little of the night, and ere the dawning of each day would seek forgiveness', ar: 'كَانُوا قَلِيلًا مِّنَ اللَّيْلِ مَا يَهْجَعُونَ وَبِالْأَسْحَارِ هُمْ يَسْتَغْفِرُونَ', ref: 'Adh-Dhariyat 51:17–18' },
    { text: 'Who forsake their beds to cry unto their Lord in fear and hope, and spend of that We have bestowed on them', ar: 'تَتَجَافَىٰ جُنُوبُهُمْ عَنِ الْمَضَاجِعِ يَدْعُونَ رَبَّهُمْ خَوْفًا وَطَمَعًا', ref: 'As-Sajdah 32:16' },
    { text: 'Lo! In the creation of the heavens and the earth and the difference of night and day are tokens for men of understanding', ar: 'إِنَّ فِي خَلْقِ السَّمَاوَاتِ وَالْأَرْضِ وَاخْتِلَافِ اللَّيْلِ وَالنَّهَارِ لَآيَاتٍ لِّأُولِي الْأَلْبَابِ', ref: 'Aal-i-Imran 3:190' },
  ],
};

export const pickLine = (level: WakeTaskLevel): WakeLine => {
  const list = LINES[level];
  return list[Math.floor(Math.random() * list.length)];
};

/** Case, punctuation and extra spaces don't count; every word must match. */
export const normalizeLine = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();

/** How many characters of the target (normalized) the typed text matches so far. */
export function matchedPrefix(typed: string, target: string) {
  const a = normalizeLine(typed);
  const b = normalizeLine(target);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return { matched: i, total: b.length, wrong: i < a.length, done: a === b };
}

/* ---------- Shake ---------- */

export const SHAKES: Record<WakeTaskLevel, number> = { 1: 10, 2: 20, 3: 30 };
/** Acceleration (in g) a shake must pass. A firmer level needs a firmer shake. */
export const SHAKE_FORCE: Record<WakeTaskLevel, number> = { 1: 1.7, 2: 1.9, 3: 2.1 };

/* ---------- Sums ---------- */

export type Sum = { q: string; a: number };
const rnd = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

export function makeSums(level: WakeTaskLevel, count = 3): Sum[] {
  return Array.from({ length: count }, () => {
    if (level === 1) {
      const a = rnd(11, 49), b = rnd(3, 9);
      return { q: `${a} + ${b}`, a: a + b };
    }
    if (level === 2) {
      const a = rnd(23, 79), b = rnd(14, 59);
      return Math.random() < 0.5 || a < b ? { q: `${a} + ${b}`, a: a + b } : { q: `${a} − ${b}`, a: a - b };
    }
    const a = rnd(3, 9), b = rnd(6, 12), c = rnd(5, 25);
    return { q: `${a} × ${b} + ${c}`, a: a * b + c };
  });
}

/* ---------- Pattern ---------- */

export const PATTERN: Record<WakeTaskLevel, number> = { 1: 4, 2: 5, 3: 7 };
export const GRID = 9;

export function makePattern(level: WakeTaskLevel): number[] {
  const out: number[] = [];
  while (out.length < PATTERN[level]) {
    const n = rnd(0, GRID - 1);
    if (n !== out[out.length - 1]) out.push(n);
  }
  return out;
}

/** Turns "Surprise me" into a real task. */
export const resolveTask = (choice: WakeTaskChoice): WakeTaskId | null =>
  choice === 'off' ? null : choice === 'random' ? WAKE_TASKS[rnd(0, WAKE_TASKS.length - 1)].id : choice;

/** Set while the wake-up task screen is open, so the app doesn't open it twice. */
export const wakeTaskScreen = { open: false };
