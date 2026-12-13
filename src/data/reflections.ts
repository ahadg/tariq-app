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
      { id: 'adorned', ref: [3, 14, 14], reminder: 'Desire for wealth, family and possessions has been made attractive to us. It is the enjoyment of this life, and with Allah is the best return.', prompt: 'Which attractive thing is quietly pulling my heart away from Allah?' },
      { id: 'amusement', ref: [6, 32, 32], reminder: 'The life of this world is play and amusement. The home of the Hereafter is better for those who are mindful of Allah.', prompt: 'Will I reason this through, or keep playing?' },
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
      { id: 'khalifah', ref: [2, 30, 30], reminder: 'Before we were created, Allah announced a successor on earth. You were given a trust and a role.', prompt: 'What trust has Allah placed in my hands right now?' },
      { id: 'stature', ref: [95, 4, 6], reminder: 'We were made in the best form. What lifts us above the lowest of the low is faith and good deeds.', prompt: 'Am I living up to the form Allah gave me?' },
      { id: 'asr', ref: [103, 1, 3], reminder: 'By time, all of humanity is in loss, except those who believe, do good, and urge each other to truth and patience.', prompt: 'Who reminds me of truth and patience, and whom do I remind?' },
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
      { id: 'favours', ref: [55, 13, 13], reminder: 'Which of the favours of your Lord will you deny? The question repeats so that we keep noticing.', prompt: 'Name five favours from today before you sleep.' },
      { id: 'count', ref: [16, 18, 18], reminder: 'If you tried to count the favours of Allah, you could never number them. He is Forgiving, Merciful.', prompt: 'Thank Allah for something you have never thanked Him for.' },
      { id: 'horizons', ref: [41, 53, 53], reminder: 'Allah shows His signs in the horizons and within ourselves until it becomes clear that it is the truth.', prompt: 'What sign of Allah did I see in myself this week?' },
      { id: 'camels', ref: [88, 17, 20], reminder: 'Do they not look at the camel, the sky raised high, the mountains set firm, the earth spread out?', prompt: 'Look closely at one ordinary thing today and ask who made it.' },
      { id: 'spouses', ref: [30, 21, 21], reminder: 'Among His signs: He created spouses for us to find tranquility in, and placed affection and mercy between us.', prompt: 'Show mercy to someone in your home today.' },
      { id: 'orbits', ref: [36, 38, 40], reminder: 'The sun runs its course, the moon has its phases, and each floats in its own orbit. Nothing is out of place.', prompt: 'If the heavens follow His order perfectly, where am I resisting it?' },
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
      { id: 'tasteall', ref: [21, 35, 35], reminder: 'Every soul tastes death, and we are tested with both hardship and ease. Then to Allah we return.', prompt: 'Is my ease today a test I am passing?' },
      { id: 'tomorrow', ref: [31, 34, 34], reminder: 'No soul knows what it will earn tomorrow, or in what land it will die. Only Allah knows.', prompt: 'What am I postponing as if tomorrow were promised?' },
      { id: 'sendback', ref: [23, 99, 100], reminder: 'When death comes, a person begs: my Lord, send me back so I may do good. But it is only a word he says.', prompt: 'Do now the good you would ask to come back for.' },
      { id: 'flee', ref: [80, 34, 36], reminder: 'On that Day a person will flee from his brother, his mother and father, his spouse and children.', prompt: 'Am I preparing for a Day when only my deeds stay with me?' },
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
      { id: 'hasten', ref: [3, 133, 133], reminder: 'Hasten to forgiveness from your Lord and to a Garden as wide as the heavens and earth.', prompt: 'What good deed can I hurry to before the day ends?' },
      { id: 'hidden', ref: [32, 17, 17], reminder: 'No soul knows what delight is kept hidden for them, as a reward for what they used to do.', prompt: 'Do one deed today that only Allah sees.' },
      { id: 'seekforgive', ref: [4, 110, 110], reminder: 'Whoever does wrong or wrongs himself, then seeks Allah’s forgiveness, will find Allah Forgiving and Merciful.', prompt: 'Make istighfar for one specific mistake.' },
      { id: 'replace', ref: [25, 70, 70], reminder: 'For those who repent, believe and do good, Allah replaces their bad deeds with good ones.', prompt: 'Turn one past regret into a good deed today.' },
      { id: 'nodespair', ref: [12, 87, 87], reminder: 'Never lose hope in the relief of Allah. Only those who disbelieve despair of it.', prompt: 'Make dua for the thing you stopped asking for.' },
      { id: 'encompass', ref: [7, 156, 156], reminder: 'Allah says: My mercy encompasses all things.', prompt: 'Show mercy to someone who doesn’t expect it.' },
    ],
  },
  {
    id: 'patience',
    title: 'Patience and trust',
    subtitle: 'Allah is with the patient',
    icon: 'hand-heart',
    colors: ['#2A1F3B', '#0B1528'],
    items: [
      { id: 'ease', ref: [94, 5, 6], reminder: 'With hardship comes ease. Allah says it twice, so it is certain.', prompt: 'What ease is already hidden inside my current hardship?' },
      { id: 'burden', ref: [2, 286, 286], reminder: 'Allah does not burden a soul beyond what it can bear.', prompt: 'Read the dua at the end of this ayah and make it yours.' },
      { id: 'sabrsalah', ref: [2, 153, 153], reminder: 'Seek help through patience and prayer. Allah is with the patient.', prompt: 'Bring today’s worry to your next salah.' },
      { id: 'tested', ref: [2, 155, 157], reminder: 'We will be tested with fear, hunger and loss. Good news to the patient who say: to Allah we belong and to Him we return.', prompt: 'Say Inna lillahi wa inna ilayhi raji’un for a loss you still carry.' },
      { id: 'sufficient', ref: [65, 3, 3], reminder: 'Whoever puts their trust in Allah, He is enough for them.', prompt: 'Hand one worry to Allah and stop rehearsing it.' },
      { id: 'hasbuna', ref: [3, 173, 173], reminder: 'Allah is sufficient for us, and He is the best disposer of affairs.', prompt: 'Say Hasbunallahu wa ni’mal wakeel 7 times.' },
      { id: 'dislike', ref: [2, 216, 216], reminder: 'You may dislike something that is good for you, and love something that is bad for you. Allah knows, and you do not.', prompt: 'What did I hate at first that turned out to be good?' },
      { id: 'rest', ref: [13, 28, 28], reminder: 'Truly, in the remembrance of Allah hearts find rest.', prompt: 'Give your heart five quiet minutes of dhikr.' },
    ],
  },
  {
    id: 'remembrance',
    title: 'He is near',
    subtitle: 'Dua, dhikr and gratitude',
    icon: 'hands-pray',
    colors: ['#0F2F3B', '#0B1528'],
    items: [
      { id: 'rememberme', ref: [2, 152, 152], reminder: 'Remember Me and I will remember you. Be grateful to Me and do not deny Me.', prompt: 'Remember Allah somewhere you usually forget Him.' },
      { id: 'near', ref: [2, 186, 186], reminder: 'When My servants ask about Me, I am near. I answer the call of the one who calls.', prompt: 'Make one dua in your own words, right now.' },
      { id: 'callme', ref: [40, 60, 60], reminder: 'Your Lord says: call upon Me, I will respond to you.', prompt: 'What have I not asked Allah for because it felt too big?' },
      { id: 'jugular', ref: [50, 16, 16], reminder: 'Allah knows what our souls whisper, and He is closer to us than our jugular vein.', prompt: 'Speak to Allah about what you have told no one.' },
      { id: 'grateful', ref: [14, 7, 7], reminder: 'If you are grateful, I will surely give you more.', prompt: 'Write down three things you are grateful for.' },
      { id: 'often', ref: [33, 41, 42], reminder: 'Remember Allah often, and glorify Him morning and evening.', prompt: 'Do your morning or evening azkar today.' },
      { id: 'prayer', ref: [29, 45, 45], reminder: 'Prayer restrains from shameful and evil deeds, and the remembrance of Allah is greater.', prompt: 'Pray your next salah slowly, as if it were your last.' },
    ],
  },
  {
    id: 'character',
    title: 'Character and people',
    subtitle: 'How we treat others',
    icon: 'account-heart-outline',
    colors: ['#3B2A12', '#0B1528'],
    items: [
      { id: 'repel', ref: [41, 34, 34], reminder: 'Good and evil are not equal. Repel evil with what is better, and an enemy may become a close friend.', prompt: 'Answer one unkindness today with kindness.' },
      { id: 'parents', ref: [17, 23, 24], reminder: 'Do not even say “uff” to your parents. Lower to them the wing of humility and pray: my Lord, have mercy on them.', prompt: 'Call or serve your parents today, or make dua for them.' },
      { id: 'justice', ref: [4, 135, 135], reminder: 'Stand firm for justice as witnesses for Allah, even against yourselves, your parents or relatives.', prompt: 'Where do I need to be fair even when it costs me?' },
      { id: 'best', ref: [17, 53, 53], reminder: 'Tell My servants to say what is best. Shaytan sows discord between people.', prompt: 'Choose your gentlest words in your next argument.' },
      { id: 'humble', ref: [31, 18, 19], reminder: 'Luqman’s advice: do not turn your cheek in pride, be moderate in your walk, and lower your voice.', prompt: 'Notice one moment of pride today and let it go.' },
      { id: 'brothers', ref: [49, 10, 10], reminder: 'The believers are brothers, so make peace between them.', prompt: 'Is there someone I need to reconcile with?' },
      { id: 'mock', ref: [49, 11, 11], reminder: 'Let no people mock another people; they may be better than them.', prompt: 'Speak well of someone you usually joke about.' },
      { id: 'backbite', ref: [49, 12, 12], reminder: 'Avoid much suspicion, do not spy, and do not backbite one another.', prompt: 'Leave a conversation that turns to backbiting.' },
      { id: 'pardon', ref: [24, 22, 22], reminder: 'Let them pardon and overlook. Do you not love that Allah should forgive you?', prompt: 'Forgive one person today, for Allah’s sake.' },
      { id: 'anger', ref: [3, 134, 134], reminder: 'Those who give in ease and hardship, hold back anger and pardon people: Allah loves those who do good.', prompt: 'Hold back your anger once today and pardon instead.' },
    ],
  },
];

export const ALL_REFLECTIONS = REFLECTION_THEMES.flatMap((t) => t.items.map((i) => ({ ...i, theme: t })));

/** Index of today's reflection: same all day, the next one tomorrow. */
export const reflectionIndexOfDay = (date = new Date()) =>
  Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) % ALL_REFLECTIONS.length;

/** Same reflection all day, a new one tomorrow. */
export const reflectionOfTheDay = (date = new Date()) => ALL_REFLECTIONS[reflectionIndexOfDay(date)];
