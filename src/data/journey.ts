// The journey of the soul after death, stage by stage, and the deeds that the
// Quran and Sunnah tie to making each stage easier.
//
// References were compiled from well-known collections (Bukhari, Muslim, the
// Sunan) and from the Quran. Some narrations about the grave and the Day are
// long; the wording here summarises them. Please have these reviewed by a
// qualified scholar before release.
import type { IconName } from '@/components/ui';

export type Source = { text: string; ref: string };

export type Stage = {
  id: string;
  title: string;
  ar: string;
  icon: IconName;
  color: string;
  free: boolean;
  summary: string;
  sources: Source[];
  /** what helps at this stage */
  helps: Source[];
};

export const STAGES: Stage[] = [
  {
    id: 'death',
    title: 'Death',
    ar: 'المَوْت',
    icon: 'candle',
    color: '#F5C869',
    free: true,
    summary: 'The appointed moment that no one can delay. The angels come for the soul: gently for the believer, harshly for the one who denied.',
    sources: [
      { text: 'Every soul will taste death.', ref: 'Qur’an 3:185' },
      { text: 'And the stupor of death will come in truth: “That is what you were trying to avoid.”', ref: 'Qur’an 50:19' },
      { text: 'The believer’s soul leaves easily, flowing like a drop from a waterskin.', ref: 'Hadith of al-Bara’ ibn ‘Azib, Abu Dawud 4753, Ahmad' },
    ],
    helps: [
      { text: 'Whoever’s last words are “La ilaha illallah” will enter Paradise.', ref: 'Abu Dawud 3116' },
      { text: 'Remember often the destroyer of pleasures: death.', ref: 'Tirmidhi 2307' },
    ],
  },
  {
    id: 'grave',
    title: 'The Grave & the Questions',
    ar: 'القَبْر',
    icon: 'grave-stone',
    color: '#94A3B8',
    free: true,
    summary: 'Two angels sit the person up and ask three questions: Who is your Lord? What is your religion? Who is this man who was sent to you?',
    sources: [
      { text: 'The grave is the first of the stages of the Hereafter; whoever is saved from it, what comes after is easier.', ref: 'Tirmidhi 2308 (hasan)' },
      { text: 'Allah keeps firm those who believe with the firm word in this life and the Hereafter. (Revealed about the questioning in the grave.)', ref: 'Qur’an 14:27; Bukhari 1369' },
      { text: 'Two angels, Munkar and Nakir, come to question the deceased.', ref: 'Tirmidhi 1071' },
    ],
    helps: [
      { text: 'Surah Al-Mulk intercedes for its reader and protects from the punishment of the grave.', ref: 'Tirmidhi 2891 (hasan)' },
      { text: 'Seek refuge from the punishment of the grave in the last tashahhud of every prayer.', ref: 'Muslim 588' },
      { text: 'Two in their graves were punished for not guarding against urine and for carrying tales.', ref: 'Bukhari 216' },
    ],
  },
  {
    id: 'barzakh',
    title: 'Barzakh',
    ar: 'البَرْزَخ',
    icon: 'weather-night',
    color: '#818CF8',
    free: true,
    summary: 'The barrier between this world and the Day of Resurrection. The soul is shown its final abode morning and evening, and some deeds keep reaching it.',
    sources: [
      { text: 'Behind them is a barrier (barzakh) until the Day they are resurrected.', ref: 'Qur’an 23:100' },
      { text: 'When one of you dies, his seat is shown to him morning and evening: of Paradise if he is of its people, or of the Fire.', ref: 'Bukhari 1379' },
    ],
    helps: [
      { text: 'When a person dies, his deeds end except three: ongoing charity, beneficial knowledge, or a righteous child who prays for him.', ref: 'Muslim 1631' },
      { text: 'Make du’a for those who have died before you: “Our Lord, forgive us and our brothers who preceded us in faith.”', ref: 'Qur’an 59:10' },
    ],
  },
  {
    id: 'resurrection',
    title: 'The Trumpet & Resurrection',
    ar: 'البَعْث',
    icon: 'bullhorn-outline',
    color: '#FB923C',
    free: true,
    summary: 'The Trumpet is blown, everything perishes, then it is blown again and all of creation rises from the graves.',
    sources: [
      { text: 'The Trumpet will be blown, and all in the heavens and earth will fall dead, except whom Allah wills. Then it will be blown again, and at once they will be standing, looking on.', ref: 'Qur’an 39:68' },
      { text: '“Woe to us! Who has raised us from our sleeping place?” This is what the Most Merciful promised.', ref: 'Qur’an 36:52' },
      { text: 'People will be gathered barefoot, unclothed and uncircumcised.', ref: 'Bukhari 6527' },
    ],
    helps: [
      { text: 'My ummah will come on the Day of Resurrection with faces, hands and feet shining from the traces of wudu.', ref: 'Bukhari 136' },
      { text: 'Give glad tidings to those who walk to the mosques in darkness of complete light on the Day of Resurrection.', ref: 'Abu Dawud 561, Tirmidhi 223' },
    ],
  },
  {
    id: 'standing',
    title: 'The Great Standing',
    ar: 'المَوْقِف',
    icon: 'white-balance-sunny',
    color: '#EF4444',
    free: false,
    summary: 'All of humanity stands waiting. The sun is brought near, and people are drowning in sweat according to their deeds.',
    sources: [
      { text: 'A Day whose length is fifty thousand years.', ref: 'Qur’an 70:4' },
      { text: 'The sun will be brought close to the people, and they will be in sweat according to their deeds: some to the ankles, some to the knees, some to the waist, some bridled by it.', ref: 'Muslim 2864' },
    ],
    helps: [
      { text: 'Whoever relieves a believer of a hardship of this world, Allah will relieve him of a hardship of the Day of Resurrection.', ref: 'Muslim 2699' },
      { text: 'Whoever would like Allah to save him from the distress of the Day of Resurrection, let him give respite to one in difficulty or forgive the debt.', ref: 'Muslim 1563' },
      { text: 'Whoever conceals a Muslim’s fault, Allah will conceal his on the Day of Resurrection.', ref: 'Muslim 2699' },
    ],
  },
  {
    id: 'shade',
    title: 'The Shade of the Throne',
    ar: 'الظِّلّ',
    icon: 'umbrella-outline',
    color: '#4EDEA3',
    free: false,
    summary: 'On a Day when there is no shade but His, seven kinds of people are shaded by Allah.',
    sources: [
      { text: 'Seven will be shaded by Allah on the Day when there is no shade but His: a just ruler; a youth who grew up worshipping Allah; a man whose heart is attached to the mosques; two who love each other for Allah’s sake; a man called by a woman of beauty and status who says “I fear Allah”; one who gives charity so secretly his left hand does not know what his right gives; and one who remembers Allah in private and his eyes overflow.', ref: 'Bukhari 660, Muslim 1031' },
    ],
    helps: [
      { text: 'Whoever gives respite to one in difficulty or relieves him, Allah will shade him in His shade.', ref: 'Muslim 3006' },
    ],
  },
  {
    id: 'book',
    title: 'The Book of Deeds',
    ar: 'الكِتَاب',
    icon: 'book-open-page-variant-outline',
    color: '#60A5FA',
    free: false,
    summary: 'Each person is handed the record of everything they did. In the right hand is joy; in the left or behind the back is ruin.',
    sources: [
      { text: '“Read your record. Sufficient is yourself against you this Day as an accountant.”', ref: 'Qur’an 17:14' },
      { text: 'As for he who is given his record in his right hand, he will say: “Here, read my record!”', ref: 'Qur’an 69:19' },
    ],
    helps: [
      { text: 'Allah draws the believer near, covers him, and makes him admit his sins, then says: “I concealed them for you in the world, and I forgive them for you today.”', ref: 'Bukhari 2441' },
      { text: 'Glad tidings to the one who finds much istighfar in his record.', ref: 'Ibn Majah 3818' },
    ],
  },
  {
    id: 'scales',
    title: 'The Scales',
    ar: 'المِيزَان',
    icon: 'scale-balance',
    color: '#FFD56B',
    free: false,
    summary: 'Deeds are weighed with perfect justice. Not even a mustard seed’s weight is overlooked.',
    sources: [
      { text: 'We set up the just scales for the Day of Resurrection, so no soul will be wronged at all.', ref: 'Qur’an 21:47' },
    ],
    helps: [
      { text: 'Two words, light on the tongue, heavy on the Scale, beloved to the Most Merciful: SubhanAllahi wa bihamdihi, SubhanAllahil-‘Azim.', ref: 'Bukhari 6406' },
      { text: 'Nothing is heavier on the Scale than good character.', ref: 'Abu Dawud 4799, Tirmidhi 2002' },
      { text: '“Alhamdulillah” fills the Scale.', ref: 'Muslim 223' },
    ],
  },
  {
    id: 'hawd',
    title: 'The Pool of the Prophet',
    ar: 'الحَوْض',
    icon: 'cup-water',
    color: '#38BDF8',
    free: false,
    summary: 'The Prophet (peace be upon him) waits at his Pool. Its water is whiter than milk and sweeter than honey.',
    sources: [
      { text: 'My Pool is a month’s journey across; its water is whiter than milk, its scent better than musk; whoever drinks from it will never be thirsty again.', ref: 'Bukhari 6579' },
    ],
    helps: [
      { text: 'The closest of people to me on the Day of Resurrection are those who send the most salawat upon me.', ref: 'Tirmidhi 484 (hasan)' },
      { text: 'Whoever says the du’a after the adhan, my intercession becomes due for him on the Day of Resurrection.', ref: 'Bukhari 614' },
    ],
  },
  {
    id: 'sirat',
    title: 'The Bridge (As-Sirat)',
    ar: 'الصِّرَاط',
    icon: 'bridge',
    color: '#A78BFA',
    free: false,
    summary: 'A bridge set over Hell. People cross by their deeds: some like lightning, some like wind, some running, some crawling.',
    sources: [
      { text: 'The bridge is laid across Hell… the believers pass over it like the blink of an eye, like lightning, like wind, like birds, like swift horses.', ref: 'Bukhari 7439, Muslim 183' },
      { text: 'On the Day you see the believing men and women, their light running before them and on their right.', ref: 'Qur’an 57:12' },
    ],
    helps: [
      { text: 'The Quran will come as an intercessor for its companions; Al-Baqarah and Aal-i-Imran will come like two clouds shading them.', ref: 'Muslim 804' },
      { text: 'Fasting and the Quran will intercede for the servant on the Day of Resurrection.', ref: 'Ahmad 6626' },
    ],
  },
  {
    id: 'jannah',
    title: 'The Gates of Jannah',
    ar: 'الجَنَّة',
    icon: 'gate',
    color: '#4EDEA3',
    free: false,
    summary: 'The final home. The gates open, and the people of Jannah are greeted: “Peace be upon you, you have done well, so enter it to abide eternally.”',
    sources: [
      { text: 'Its keepers will say: “Peace be upon you; you have become pure, so enter it to abide eternally.”', ref: 'Qur’an 39:73' },
      { text: 'Seventy thousand of my ummah will enter Paradise without reckoning: those who put their trust in their Lord.', ref: 'Bukhari 5705, Muslim 220' },
    ],
    helps: [
      { text: 'Target a gate and do its deeds in the Gates of Jannah section.', ref: 'Tariq' },
    ],
  },
];

/** "Provisions for that Day": trackable deeds, grouped by what they bring. */
export type Provision = { id: string; title: string; benefit: string; ref: string; icon: IconName; color: string; free?: boolean };

export const PROVISIONS: Provision[] = [
  { id: 'mulk', title: 'Recite Surah Al-Mulk tonight', benefit: 'Protection in the grave', ref: 'Tirmidhi 2891', icon: 'grave-stone', color: '#94A3B8', free: true },
  { id: 'two-words', title: 'SubhanAllahi wa bihamdihi, SubhanAllahil-‘Azim', benefit: 'Heavy on the Scale', ref: 'Bukhari 6406', icon: 'scale-balance', color: '#FFD56B', free: true },
  { id: 'adhan-dua', title: 'Du’a after the adhan', benefit: 'The Prophet’s intercession', ref: 'Bukhari 614', icon: 'bullhorn-outline', color: '#38BDF8' },
  { id: 'salawat', title: 'Send salawat (10× or more)', benefit: 'Closeness to him on that Day', ref: 'Tirmidhi 484', icon: 'heart-outline', color: '#F472B6' },
  { id: 'ease', title: 'Ease someone’s hardship', benefit: 'Your hardship eased on that Day', ref: 'Muslim 2699', icon: 'hand-heart-outline', color: '#4EDEA3' },
  { id: 'conceal', title: 'Conceal someone’s fault', benefit: 'Your faults concealed', ref: 'Muslim 2699', icon: 'eye-off-outline', color: '#A78BFA' },
  { id: 'secret-charity', title: 'Give charity in secret', benefit: 'The shade of the Throne', ref: 'Bukhari 660', icon: 'umbrella-outline', color: '#4EDEA3' },
  { id: 'alone-dhikr', title: 'Remember Allah alone, sincerely', benefit: 'The shade of the Throne', ref: 'Bukhari 660', icon: 'weather-night', color: '#818CF8' },
  { id: 'walk-masjid', title: 'Walk to Fajr or Isha at the masjid', benefit: 'Complete light on that Day', ref: 'Abu Dawud 561', icon: 'lightbulb-on-outline', color: '#F5C869' },
  { id: 'character', title: 'Choose good character in one hard moment', benefit: 'Heaviest on the Scale', ref: 'Abu Dawud 4799', icon: 'emoticon-happy-outline', color: '#FB923C' },
  { id: 'quran', title: 'Recite from Al-Baqarah / Aal-i-Imran', benefit: 'Shade and intercession', ref: 'Muslim 804', icon: 'book-open-page-variant', color: '#60A5FA' },
];
