// The gates of Jannah and the deeds tied to each.
//
// Basis:
// - "Paradise has eight gates; among them is a gate called ar-Rayyan which only
//   those who fast will enter." (Bukhari 3257)
// - People of prayer, jihad, fasting (ar-Rayyan) and charity are called from
//   their gates; Abu Bakr asked whether anyone is called from all of them, and the
//   Prophet ﷺ said: yes, and I hope you are one of them. (Bukhari 1897, Muslim 1027)
// - The full list of eight is not named in one hadith. The other names below come
//   from other narrations or from scholars' commentary (e.g. Ibn Hajar, Fath
//   al-Bari on Bukhari 1897). Each gate is labelled `basis` accordingly.
//
// IMPORTANT: references were compiled from well-known collections and should be
// reviewed by a qualified scholar before release.
import type { IconName } from '@/components/ui';

export type Basis = 'sahih-named' | 'hadith-described' | 'scholarly';

export type GateDeed = {
  id: string;
  title: string;
  detail: string;
  source: string;
  /** daily deeds count toward today’s progress; occasional ones are shown as goals */
  frequency: 'daily' | 'weekly' | 'occasional';
};

export type JannahGate = {
  id: string;
  name: string;
  ar: string;
  meaning: string;
  icon: IconName;
  color: string;
  basis: Basis;
  hadith: { text: string; source: string };
  about: string;
  deeds: GateDeed[];
};

export const BASIS_LABEL: Record<Basis, string> = {
  'sahih-named': 'Named in Sahih hadith',
  'hadith-described': 'Described in hadith',
  scholarly: 'Named by scholars',
};

export const GATES_OF_JANNAH: JannahGate[] = [
  {
    id: 'salah',
    name: 'Bab as-Salah',
    ar: 'بَابُ الصَّلَاةِ',
    meaning: 'The Gate of Prayer',
    icon: 'mosque',
    color: '#F5C869',
    basis: 'sahih-named',
    hadith: { text: 'Whoever was among the people of prayer will be called from the gate of prayer.', source: 'Bukhari 1897, Muslim 1027' },
    about: 'For those whose lives are anchored in salah: on time, with presence, and beyond the obligatory.',
    deeds: [
      { id: 'five-on-time', title: 'All five prayers on time', detail: 'The most beloved deed to Allah is prayer at its proper time.', source: 'Bukhari 527', frequency: 'daily' },
      { id: 'rawatib', title: '12 sunnah rak’ahs', detail: 'Whoever prays twelve voluntary rak’ahs a day, Allah builds for him a house in Paradise.', source: 'Muslim 728', frequency: 'daily' },
      { id: 'wudu-dua', title: 'Shahadah after wudu', detail: 'Perfect your wudu, then testify: the eight gates of Paradise are opened for you to enter by whichever you wish.', source: 'Muslim 234', frequency: 'daily' },
      { id: 'duha', title: 'Duha prayer', detail: 'Two rak’ahs of Duha suffice for the charity due on every joint of the body.', source: 'Muslim 720', frequency: 'daily' },
      { id: 'witr', title: 'Witr / night prayer', detail: 'The best prayer after the obligatory is the prayer at night.', source: 'Muslim 1163', frequency: 'daily' },
    ],
  },
  {
    id: 'rayyan',
    name: 'Bab ar-Rayyan',
    ar: 'بَابُ الرَّيَّانِ',
    meaning: 'The Gate of Fasting',
    icon: 'weather-night',
    color: '#60A5FA',
    basis: 'sahih-named',
    hadith: { text: 'In Paradise there is a gate called ar-Rayyan; those who fast will enter through it, and none but them.', source: 'Bukhari 1896, Muslim 1152' },
    about: 'Reserved for those who fast. Build the habit beyond Ramadan with the sunnah fasts.',
    deeds: [
      { id: 'mon-thu', title: 'Fast Monday or Thursday', detail: 'Deeds are presented on Monday and Thursday, and I love my deeds to be presented while I am fasting.', source: 'Tirmidhi 747', frequency: 'weekly' },
      { id: 'white-days', title: 'White Days (13–15)', detail: 'Fasting three days each month is like fasting the whole year.', source: 'Bukhari 1979', frequency: 'occasional' },
      { id: 'arafah', title: 'Day of Arafah', detail: 'It expiates the sins of the previous year and the coming year.', source: 'Muslim 1162', frequency: 'occasional' },
      { id: 'shawwal', title: 'Six days of Shawwal', detail: 'Ramadan followed by six of Shawwal is like fasting for a lifetime.', source: 'Muslim 1164', frequency: 'occasional' },
      { id: 'iftar', title: 'Feed someone breaking fast', detail: 'Whoever gives iftar to a fasting person has a reward like his.', source: 'Tirmidhi 807', frequency: 'occasional' },
    ],
  },
  {
    id: 'sadaqah',
    name: 'Bab as-Sadaqah',
    ar: 'بَابُ الصَّدَقَةِ',
    meaning: 'The Gate of Charity',
    icon: 'hand-heart-outline',
    color: '#4EDEA3',
    basis: 'sahih-named',
    hadith: { text: 'Whoever was among the people of charity will be called from the gate of charity.', source: 'Bukhari 1897, Muslim 1027' },
    about: 'Small, constant giving counts. A smile, a date, a shared meal, a hidden gift.',
    deeds: [
      { id: 'daily-sadaqah', title: 'Give something today', detail: 'Protect yourselves from the Fire, even with half a date.', source: 'Bukhari 1417', frequency: 'daily' },
      { id: 'secret', title: 'Secret charity', detail: 'Among the seven shaded: one who gives so secretly that his left hand does not know what his right gives.', source: 'Bukhari 1423', frequency: 'weekly' },
      { id: 'smile', title: 'Smile at your brother/sister', detail: 'Your smile in the face of your brother is charity.', source: 'Tirmidhi 1956', frequency: 'daily' },
      { id: 'jariyah', title: 'Ongoing charity (jariyah)', detail: 'When a person dies, his deeds end except three: ongoing charity, beneficial knowledge, a righteous child who prays for him.', source: 'Muslim 1631', frequency: 'occasional' },
    ],
  },
  {
    id: 'jihad',
    name: 'Bab al-Jihad',
    ar: 'بَابُ الجِهَادِ',
    meaning: 'The Gate of Striving',
    icon: 'shield-half-full',
    color: '#FB923C',
    basis: 'sahih-named',
    hadith: { text: 'Whoever was among the people of jihad will be called from the gate of jihad.', source: 'Bukhari 1897, Muslim 1027' },
    about: 'Named in hadith for those who strive in the path of Allah. In daily life, Tariq focuses on striving against the self (jihad an-nafs).',
    deeds: [
      { id: 'nafs', title: 'Strive against one habit', detail: 'The mujahid is the one who strives against himself in obedience to Allah.', source: 'Tirmidhi 1621', frequency: 'daily' },
      { id: 'lower-gaze', title: 'Guard the gaze and tongue', detail: 'Whoever guarantees what is between his jaws and between his legs, I guarantee him Paradise.', source: 'Bukhari 6474', frequency: 'daily' },
      { id: 'truth', title: 'Speak the truth kindly', detail: 'Truthfulness leads to righteousness, and righteousness leads to Paradise.', source: 'Bukhari 6094', frequency: 'daily' },
    ],
  },
  {
    id: 'ayman',
    name: 'Al-Bab al-Ayman',
    ar: 'البَابُ الأَيْمَنُ',
    meaning: 'The Right Gate (without reckoning)',
    icon: 'arrow-right-bold-circle-outline',
    color: '#A78BFA',
    basis: 'hadith-described',
    hadith: { text: 'O Muhammad, admit those of your ummah who have no reckoning through the right gate of the gates of Paradise.', source: 'Bukhari 4712, Muslim 194' },
    about: 'Linked to the 70,000 who enter without reckoning: people of deep trust in Allah.',
    deeds: [
      { id: 'tawakkul', title: 'Renew tawakkul', detail: 'They do not ask for ruqyah, do not believe in bad omens, do not use cauterisation, and put their trust in their Lord.', source: 'Bukhari 5705, Muslim 220', frequency: 'daily' },
      { id: 'hasbunallah', title: 'Hasbunallahu wa ni’mal wakeel', detail: 'Ibrahim said it when thrown into the fire; the believers said it when warned of the enemy.', source: 'Bukhari 4563', frequency: 'daily' },
      { id: 'no-omens', title: 'Reject superstition', detail: 'There is no contagion (by itself) and no bad omen; I like optimism, a good word.', source: 'Bukhari 5776', frequency: 'daily' },
    ],
  },
  {
    id: 'walid',
    name: 'Bab al-Walid',
    ar: 'بَابُ الوَالِدِ',
    meaning: 'The Gate of Parents',
    icon: 'account-heart-outline',
    color: '#F472B6',
    basis: 'hadith-described',
    hadith: { text: 'The parent is the middle gate of Paradise; so keep to it or lose it.', source: 'Tirmidhi 1900 (graded sahih)' },
    about: 'Honouring your parents, in life and after death, is described as the middle gate.',
    deeds: [
      { id: 'call-parents', title: 'Call or visit your parents', detail: 'Paradise lies at the feet of mothers.', source: 'Nasa’i 3104', frequency: 'daily' },
      { id: 'dua-parents', title: 'Du’a for your parents', detail: '“My Lord, have mercy on them as they raised me when I was small.”', source: 'Qur’an 17:24', frequency: 'daily' },
      { id: 'serve-parents', title: 'Serve them with a task', detail: 'Lowering to them the wing of humility out of mercy.', source: 'Qur’an 17:24', frequency: 'weekly' },
      { id: 'parents-friends', title: 'Honour their friends', detail: 'The finest act of righteousness is to keep ties with those your father loved.', source: 'Muslim 2552', frequency: 'occasional' },
    ],
  },
  {
    id: 'kazimin',
    name: 'Bab al-Kazimin al-Ghayz',
    ar: 'بَابُ الكَاظِمِينَ الغَيْظَ',
    meaning: 'Restraining Anger & Pardoning',
    icon: 'heart-outline',
    color: '#2DD4BF',
    basis: 'scholarly',
    hadith: { text: 'Whoever restrains his anger while able to act on it, Allah will call him before all creation on the Day of Resurrection to choose whichever of the hur he wishes.', source: 'Abu Dawud 4777, Tirmidhi 2021 (hasan)' },
    about: 'Gate named by scholars from Qur’an 3:133–134, describing Paradise prepared for those who restrain anger and pardon people.',
    deeds: [
      { id: 'pause-anger', title: 'Pause when angry', detail: 'If one of you becomes angry while standing, let him sit; if it leaves, good, otherwise let him lie down.', source: 'Abu Dawud 4782', frequency: 'daily' },
      { id: 'pardon', title: 'Pardon someone today', detail: 'Let them pardon and overlook. Would you not love that Allah should forgive you?', source: 'Qur’an 24:22', frequency: 'daily' },
      { id: 'audhu', title: 'Seek refuge when angry', detail: '“A‘udhu billahi min ash-shaytan ar-rajim” removes anger.', source: 'Bukhari 3282', frequency: 'occasional' },
    ],
  },
  {
    id: 'hajj',
    name: 'Bab al-Hajj',
    ar: 'بَابُ الحَجِّ',
    meaning: 'The Gate of Pilgrimage',
    icon: 'compass-rose',
    color: '#FFD56B',
    basis: 'scholarly',
    hadith: { text: 'An accepted Hajj has no reward except Paradise.', source: 'Bukhari 1773, Muslim 1349' },
    about: 'Mentioned by scholars among the gates. Prepare the intention, the savings, and the daily deeds that carry the reward of Hajj.',
    deeds: [
      { id: 'fajr-sunrise', title: 'Sit after Fajr until sunrise, then pray 2', detail: 'Whoever prays Fajr in congregation, sits remembering Allah until sunrise, then prays two rak’ahs, has the reward of a complete Hajj and ‘Umrah.', source: 'Tirmidhi 586 (hasan)', frequency: 'daily' },
      { id: 'hajj-fund', title: 'Add to your Hajj fund', detail: 'Make the intention sincere and prepare the provision.', source: 'Qur’an 2:197', frequency: 'weekly' },
      { id: 'umrah', title: 'Plan an ‘Umrah', detail: '‘Umrah to ‘Umrah expiates what is between them.', source: 'Bukhari 1773', frequency: 'occasional' },
    ],
  },
];

export const gateById = (id: string) => GATES_OF_JANNAH.find((g) => g.id === id);

export const ALL_GATES_KEY = {
  ar: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
  text: 'Whoever performs wudu well, then says: “Ash-hadu an la ilaha illallahu wahdahu la sharika lah, wa ash-hadu anna Muhammadan ‘abduhu wa rasuluh”, the eight gates of Paradise are opened for him, and he may enter through whichever he wishes.',
  source: 'Muslim 234',
};
