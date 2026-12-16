// Azkar (daily remembrances) by category. Sample content from well-known
// adhkar; review wording with a scholar / verified source before release.
import type { IconName } from '@/components/ui';

/** `quran` marks a dhikr that is whole ayat, so it can be played as recitation. */
export type Dhikr = { id: string; ar: string; latin?: string; en: string; repeat: number; source: string; quran?: { surah: number; from: number; to: number } };
export type AzkarCategory = { id: string; title: string; ar: string; icon: IconName; when: string; items: Dhikr[] };

const kursi: Dhikr = {
  id: 'kursi',
  ar: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ...',
  latin: 'Ayat al-Kursi (Al-Baqarah 2:255)',
  en: 'Allah, there is no god but Him, the Ever-Living, the Sustainer of all. Neither drowsiness nor sleep overtakes Him...',
  repeat: 1,
  source: 'An-Nasa’i',
  quran: { surah: 2, from: 255, to: 255 },
};
const ikhlas: Dhikr = { id: 'ikhlas', ar: 'قُلْ هُوَ اللَّهُ أَحَدٌ ...', latin: 'Surah Al-Ikhlas', en: 'Say: He is Allah, the One...', repeat: 3, source: 'Abu Dawud, Tirmidhi', quran: { surah: 112, from: 1, to: 4 } };
const falaq: Dhikr = { id: 'falaq', ar: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ...', latin: 'Surah Al-Falaq', en: 'Say: I seek refuge in the Lord of daybreak...', repeat: 3, source: 'Abu Dawud, Tirmidhi', quran: { surah: 113, from: 1, to: 5 } };
const nas: Dhikr = { id: 'nas', ar: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ...', latin: 'Surah An-Nas', en: 'Say: I seek refuge in the Lord of mankind...', repeat: 3, source: 'Abu Dawud, Tirmidhi', quran: { surah: 114, from: 1, to: 6 } };
const sayyid: Dhikr = {
  id: 'sayyid',
  ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ ...',
  latin: 'Sayyid al-Istighfar',
  en: 'O Allah, You are my Lord, there is no god but You. You created me and I am Your servant, and I keep Your covenant as best I can...',
  repeat: 1,
  source: 'Bukhari',
};
const bismillah: Dhikr = {
  id: 'bismillah',
  ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
  latin: 'Bismillahil-ladhi la yadurru ma‘asmihi shay’un...',
  en: 'In the name of Allah, with whose name nothing on earth or in the heavens can cause harm, and He is the All-Hearing, the All-Knowing.',
  repeat: 3,
  source: 'Abu Dawud, Tirmidhi',
};
const radhitu: Dhikr = {
  id: 'radhitu',
  ar: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا',
  latin: 'Radhitu billahi rabba, wa bil-islami dina, wa bi-Muhammadin nabiyya',
  en: 'I am pleased with Allah as my Lord, Islam as my religion and Muhammad ﷺ as my Prophet.',
  repeat: 3,
  source: 'Abu Dawud',
};
const subhan100: Dhikr = { id: 'subhan100', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', latin: 'SubhanAllahi wa bihamdihi', en: 'Glory be to Allah and praise be to Him.', repeat: 100, source: 'Muslim' };
const hasbi: Dhikr = { id: 'hasbi', ar: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ', latin: 'Hasbiyallahu la ilaha illa huwa...', en: 'Allah is sufficient for me; there is no god but Him. In Him I trust, and He is Lord of the Mighty Throne.', repeat: 7, source: 'Abu Dawud' };

export const AZKAR: AzkarCategory[] = [
  {
    id: 'morning',
    title: 'Morning Azkar',
    ar: 'أذكار الصباح',
    icon: 'weather-sunset-up',
    when: 'After Fajr until sunrise',
    items: [
      kursi,
      { id: 'asbahna', ar: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', latin: 'Asbahna wa asbahal-mulku lillah...', en: 'We have entered the morning and all sovereignty belongs to Allah. Praise be to Allah; there is no god but Allah alone, without partner.', repeat: 1, source: 'Muslim' },
      ikhlas, falaq, nas, sayyid, bismillah, radhitu, hasbi, subhan100,
    ],
  },
  {
    id: 'evening',
    title: 'Evening Azkar',
    ar: 'أذكار المساء',
    icon: 'weather-sunset-down',
    when: 'After Asr until Maghrib',
    items: [
      kursi,
      { id: 'amsayna', ar: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', latin: 'Amsayna wa amsal-mulku lillah...', en: 'We have entered the evening and all sovereignty belongs to Allah. Praise be to Allah; there is no god but Allah alone, without partner.', repeat: 1, source: 'Muslim' },
      ikhlas, falaq, nas, sayyid, bismillah, radhitu, hasbi,
      { id: 'audhu', ar: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', latin: 'A‘udhu bi kalimatillahit-tammati min sharri ma khalaq', en: 'I seek refuge in the perfect words of Allah from the evil of what He has created.', repeat: 3, source: 'Muslim' },
    ],
  },
  {
    id: 'sleep',
    title: 'Before Sleeping',
    ar: 'أذكار النوم',
    icon: 'bed-outline',
    when: 'When lying down to sleep',
    items: [
      { id: 'bismikallahumma', ar: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', latin: 'Bismika Allahumma amutu wa ahya', en: 'In Your name, O Allah, I die and I live.', repeat: 1, source: 'Bukhari' },
      kursi, ikhlas, falaq, nas,
      { id: 'tasbih33', ar: 'سُبْحَانَ اللَّهِ (٣٣) الْحَمْدُ لِلَّهِ (٣٣) اللَّهُ أَكْبَرُ (٣٤)', latin: 'SubhanAllah 33 · Alhamdulillah 33 · Allahu Akbar 34', en: 'Glory be to Allah, praise be to Allah, Allah is the Greatest.', repeat: 1, source: 'Bukhari, Muslim' },
    ],
  },
  {
    id: 'waking',
    title: 'Waking Up',
    ar: 'أذكار الاستيقاظ',
    icon: 'alarm',
    when: 'When you wake up',
    items: [
      { id: 'ahyana', ar: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', latin: 'Alhamdu lillahil-ladhi ahyana ba‘da ma amatana wa ilayhin-nushur', en: 'Praise be to Allah who gave us life after He caused us to die, and to Him is the return.', repeat: 1, source: 'Bukhari' },
    ],
  },
  {
    id: 'afterPrayer',
    title: 'After Prayer',
    ar: 'أذكار بعد الصلاة',
    icon: 'hands-pray',
    when: 'After each obligatory prayer',
    items: [
      { id: 'istighfar3', ar: 'أَسْتَغْفِرُ اللَّهَ', latin: 'Astaghfirullah', en: 'I seek Allah’s forgiveness.', repeat: 3, source: 'Muslim' },
      { id: 'antassalam', ar: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', latin: 'Allahumma antas-salam wa minkas-salam...', en: 'O Allah, You are Peace and from You comes peace. Blessed are You, Owner of majesty and honour.', repeat: 1, source: 'Muslim' },
      { id: 'subhanallah33', ar: 'سُبْحَانَ اللَّهِ', latin: 'SubhanAllah', en: 'Glory be to Allah.', repeat: 33, source: 'Muslim' },
      { id: 'alhamdulillah33', ar: 'الْحَمْدُ لِلَّهِ', latin: 'Alhamdulillah', en: 'Praise be to Allah.', repeat: 33, source: 'Muslim' },
      { id: 'allahuakbar33', ar: 'اللَّهُ أَكْبَرُ', latin: 'Allahu Akbar', en: 'Allah is the Greatest.', repeat: 33, source: 'Muslim' },
      kursi,
    ],
  },
  {
    id: 'opening',
    title: 'After the Opening Takbeer',
    ar: 'دعاء الاستفتاح',
    icon: 'mosque',
    when: 'At the start of prayer',
    items: [
      { id: 'subhanakallahumma', ar: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَىٰ جَدُّكَ، وَلَا إِلَٰهَ غَيْرُكَ', latin: 'Subhanakallahumma wa bihamdika...', en: 'Glory be to You, O Allah, and praise. Blessed is Your name, exalted is Your majesty, and there is no god but You.', repeat: 1, source: 'Abu Dawud, Tirmidhi' },
    ],
  },
  {
    id: 'home',
    title: 'Leaving the Home',
    ar: 'دعاء الخروج من المنزل',
    icon: 'door-open',
    when: 'When stepping out',
    items: [
      { id: 'tawakkaltu', ar: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', latin: 'Bismillah, tawakkaltu ‘alallah, wa la hawla wa la quwwata illa billah', en: 'In the name of Allah, I place my trust in Allah, and there is no might nor power except with Allah.', repeat: 1, source: 'Abu Dawud, Tirmidhi' },
    ],
  },
  {
    id: 'distress',
    title: 'In Distress & Anxiety',
    ar: 'أدعية الكرب',
    icon: 'heart-pulse',
    when: 'Whenever the heart is heavy',
    items: [
      { id: 'yunus', ar: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', latin: 'La ilaha illa anta subhanaka inni kuntu minaz-zalimin', en: 'There is no god but You, glory be to You; indeed I have been among the wrongdoers. (The du’a of Yunus)', repeat: 1, source: 'Tirmidhi' },
      { id: 'hasbunallah', ar: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', latin: 'Hasbunallahu wa ni‘mal wakil', en: 'Allah is sufficient for us, and He is the best Disposer of affairs.', repeat: 1, source: 'Bukhari' },
    ],
  },
];

export const azkarCategory = (id: string) => AZKAR.find((c) => c.id === id);

/** The set that fits the time of day, by the latest prayer that began. */
const FOR_PRAYER: Record<string, string> = { fajr: 'morning', dhuhr: 'afterPrayer', asr: 'evening', maghrib: 'evening', isha: 'sleep' };
export const azkarForNow = ({ latest }: { latest: string }) => FOR_PRAYER[latest] ?? 'morning';
