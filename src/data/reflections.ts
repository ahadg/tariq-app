// "Dunya & Akhirah" reflections. Ayah text and meaning come from the bundled
// Quran (src/lib/quranText.ts); the reminder and prompt are Tariq's own words.
import type { IconName } from '@/components/ui';

export type Reflection = {
  id: string;
  /** [surah, fromAyah, toAyah] */
  ref: [number, number, number];
  reminder: string;
  prompt: string;
};

export type ReflectionTheme = {
  id: string;
  title: string;
  subtitle: string;
  icon: IconName;
  colors: [string, string];
  items: Reflection[];
};

export const REFLECTION_THEMES: ReflectionTheme[] = [
  {
    id: 'fleeting',
    title: 'The world is fleeting',
    subtitle: 'What the dunya really is',
    icon: 'sprout-outline',
    colors: ['#3B2F12', '#0B1528'],
    items: [
      { id: 'illusion', ref: [3, 185, 185], reminder: 'Every soul tastes death. The real win is being moved away from the Fire. Everything else is borrowed comfort.', prompt: 'What am I holding onto today that I will have to leave behind?' },
      { id: 'play', ref: [57, 20, 20], reminder: 'Play, show, boasting, competing in wealth and children: green after rain, then yellow, then straw. The dunya always ends the same way.', prompt: 'Which of these five am I chasing hardest right now?' },
      { id: 'pastime', ref: [29, 64, 64], reminder: 'This life is a pastime. The home of the Hereafter is the real life, if only we knew.', prompt: 'How would today look if I truly believed the next life is the real one?' },
      { id: 'rivalry', ref: [102, 1, 2], reminder: 'Competing for more keeps us busy until the very day we reach the graves.', prompt: 'What “more” am I competing for that won’t come with me?' },
      { id: 'water', ref: [18, 45, 46], reminder: 'Wealth and children are adornment. The good deeds that remain are better with your Lord, and better to hope for.', prompt: 'Which deed of mine will still be standing in 100 years?' },
    ],
  },
  {
    id: 'purpose',
    title: 'Why we were created',
    subtitle: 'You were not made in vain',
    icon: 'compass-rose',
    colors: ['#12303B', '#0B1528'],
    items: [
      { id: 'worship', ref: [51, 56, 56], reminder: 'Your purpose is not your job, your followers or your bank balance. It is worship, and every act can become worship with the right intention.', prompt: 'How can I turn one ordinary task today into worship?' },
      { id: 'test', ref: [67, 2, 2], reminder: 'Life and death were created to test who is best in deeds. Not most in deeds, but best.', prompt: 'What one deed can I do better, not just more?' },
      { id: 'vain', ref: [23, 115, 115], reminder: 'Did you think you were created for nothing, and that you won’t return to Him?', prompt: 'If I return to Allah tonight, what would I wish I had done today?' },
    ],
  },
  {
    id: 'signs',
    title: 'Signs in creation',
    subtitle: 'Look up, then look within',
    icon: 'weather-night',
    colors: ['#1E1B4B', '#0B1528'],
    items: [
      { id: 'heavens', ref: [3, 190, 191], reminder: 'The night sky, the turning of day and night: signs for people who remember Allah standing, sitting and lying down, and say “Our Lord, You did not create this in vain.”', prompt: 'Step outside tonight, look at the sky for one minute, and say: Subhanak.' },
    ],
  },
  {
    id: 'return',
    title: 'The return',
    subtitle: 'Death, the grave and what we send ahead',
    icon: 'timer-sand',
    colors: ['#3B1220', '#0B1528'],
    items: [
      { id: 'meet', ref: [62, 8, 8], reminder: 'The death we run from will meet us. Then we return to the One who knows the seen and unseen.', prompt: 'Is there anyone I need to forgive, or ask forgiveness from, before that day?' },
      { id: 'sendahead', ref: [59, 18, 18], reminder: 'Let every soul look at what it has sent ahead for tomorrow.', prompt: 'What have I sent ahead this week?' },
      { id: 'atom', ref: [99, 7, 8], reminder: 'Not even an atom’s weight of good or evil will be lost.', prompt: 'Do one small, hidden good deed in the next hour.' },
      { id: 'regret', ref: [89, 24, 24], reminder: 'On that day a person will say: if only I had sent ahead for my (real) life.', prompt: 'What would I regret not doing if today were my last?' },
    ],
  },
  {
    id: 'better',
    title: 'The Hereafter is better',
    subtitle: 'Hope, not just fear',
    icon: 'gate',
    colors: ['#0F3B30', '#0B1528'],
    items: [
      { id: 'lasting', ref: [87, 16, 17], reminder: 'We prefer this life, yet the Hereafter is better and more lasting.', prompt: 'Trade one minute of scrolling for one minute of dhikr right now.' },
      { id: 'later', ref: [93, 4, 4], reminder: 'What comes after is better for you than what came before.', prompt: 'Thank Allah for one hardship that later became good.' },
      { id: 'mercy', ref: [39, 53, 53], reminder: 'However far you have gone, do not despair of Allah’s mercy. He forgives all sins.', prompt: 'Say Astaghfirullah 3 times, and mean it.' },
    ],
  },
];

export const ALL_REFLECTIONS = REFLECTION_THEMES.flatMap((t) => t.items.map((i) => ({ ...i, theme: t })));

/** Same reflection all day, a new one tomorrow. */
export const reflectionOfTheDay = (date = new Date()) =>
  ALL_REFLECTIONS[Math.floor(new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / 86400000) % ALL_REFLECTIONS.length];
