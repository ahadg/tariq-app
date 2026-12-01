// Quran index (all 114 surahs + 30 juz) and sample text for a few short surahs.
// TODO(content): load the full verified Mushaf text and translation from a
// licensed source (e.g. Tanzil for Arabic) before release.

export type Surah = { n: number; name: string; ar: string; ayahs: number; type: 'Meccan' | 'Medinan'; juz: number };

const RAW: [string, string, number, 'M' | 'D'][] = [
  ['Al-Fatihah', 'الفاتحة', 7, 'M'], ['Al-Baqarah', 'البقرة', 286, 'D'], ['Aal-i-Imran', 'آل عمران', 200, 'D'], ['An-Nisa', 'النساء', 176, 'D'],
  ['Al-Ma’idah', 'المائدة', 120, 'D'], ['Al-An’am', 'الأنعام', 165, 'M'], ['Al-A’raf', 'الأعراف', 206, 'M'], ['Al-Anfal', 'الأنفال', 75, 'D'],
  ['At-Tawbah', 'التوبة', 129, 'D'], ['Yunus', 'يونس', 109, 'M'], ['Hud', 'هود', 123, 'M'], ['Yusuf', 'يوسف', 111, 'M'],
  ['Ar-Ra’d', 'الرعد', 43, 'D'], ['Ibrahim', 'إبراهيم', 52, 'M'], ['Al-Hijr', 'الحجر', 99, 'M'], ['An-Nahl', 'النحل', 128, 'M'],
  ['Al-Isra', 'الإسراء', 111, 'M'], ['Al-Kahf', 'الكهف', 110, 'M'], ['Maryam', 'مريم', 98, 'M'], ['Ta-Ha', 'طه', 135, 'M'],
  ['Al-Anbiya', 'الأنبياء', 112, 'M'], ['Al-Hajj', 'الحج', 78, 'D'], ['Al-Mu’minun', 'المؤمنون', 118, 'M'], ['An-Nur', 'النور', 64, 'D'],
  ['Al-Furqan', 'الفرقان', 77, 'M'], ['Ash-Shu’ara', 'الشعراء', 227, 'M'], ['An-Naml', 'النمل', 93, 'M'], ['Al-Qasas', 'القصص', 88, 'M'],
  ['Al-Ankabut', 'العنكبوت', 69, 'M'], ['Ar-Rum', 'الروم', 60, 'M'], ['Luqman', 'لقمان', 34, 'M'], ['As-Sajdah', 'السجدة', 30, 'M'],
  ['Al-Ahzab', 'الأحزاب', 73, 'D'], ['Saba', 'سبأ', 54, 'M'], ['Fatir', 'فاطر', 45, 'M'], ['Ya-Sin', 'يس', 83, 'M'],
  ['As-Saffat', 'الصافات', 182, 'M'], ['Sad', 'ص', 88, 'M'], ['Az-Zumar', 'الزمر', 75, 'M'], ['Ghafir', 'غافر', 85, 'M'],
  ['Fussilat', 'فصلت', 54, 'M'], ['Ash-Shura', 'الشورى', 53, 'M'], ['Az-Zukhruf', 'الزخرف', 89, 'M'], ['Ad-Dukhan', 'الدخان', 59, 'M'],
  ['Al-Jathiyah', 'الجاثية', 37, 'M'], ['Al-Ahqaf', 'الأحقاف', 35, 'M'], ['Muhammad', 'محمد', 38, 'D'], ['Al-Fath', 'الفتح', 29, 'D'],
  ['Al-Hujurat', 'الحجرات', 18, 'D'], ['Qaf', 'ق', 45, 'M'], ['Adh-Dhariyat', 'الذاريات', 60, 'M'], ['At-Tur', 'الطور', 49, 'M'],
  ['An-Najm', 'النجم', 62, 'M'], ['Al-Qamar', 'القمر', 55, 'M'], ['Ar-Rahman', 'الرحمن', 78, 'D'], ['Al-Waqi’ah', 'الواقعة', 96, 'M'],
  ['Al-Hadid', 'الحديد', 29, 'D'], ['Al-Mujadilah', 'المجادلة', 22, 'D'], ['Al-Hashr', 'الحشر', 24, 'D'], ['Al-Mumtahanah', 'الممتحنة', 13, 'D'],
  ['As-Saff', 'الصف', 14, 'D'], ['Al-Jumu’ah', 'الجمعة', 11, 'D'], ['Al-Munafiqun', 'المنافقون', 11, 'D'], ['At-Taghabun', 'التغابن', 18, 'D'],
  ['At-Talaq', 'الطلاق', 12, 'D'], ['At-Tahrim', 'التحريم', 12, 'D'], ['Al-Mulk', 'الملك', 30, 'M'], ['Al-Qalam', 'القلم', 52, 'M'],
  ['Al-Haqqah', 'الحاقة', 52, 'M'], ['Al-Ma’arij', 'المعارج', 44, 'M'], ['Nuh', 'نوح', 28, 'M'], ['Al-Jinn', 'الجن', 28, 'M'],
  ['Al-Muzzammil', 'المزمل', 20, 'M'], ['Al-Muddaththir', 'المدثر', 56, 'M'], ['Al-Qiyamah', 'القيامة', 40, 'M'], ['Al-Insan', 'الإنسان', 31, 'D'],
  ['Al-Mursalat', 'المرسلات', 50, 'M'], ['An-Naba', 'النبأ', 40, 'M'], ['An-Nazi’at', 'النازعات', 46, 'M'], ['Abasa', 'عبس', 42, 'M'],
  ['At-Takwir', 'التكوير', 29, 'M'], ['Al-Infitar', 'الانفطار', 19, 'M'], ['Al-Mutaffifin', 'المطففين', 36, 'M'], ['Al-Inshiqaq', 'الانشقاق', 25, 'M'],
  ['Al-Buruj', 'البروج', 22, 'M'], ['At-Tariq', 'الطارق', 17, 'M'], ['Al-A’la', 'الأعلى', 19, 'M'], ['Al-Ghashiyah', 'الغاشية', 26, 'M'],
  ['Al-Fajr', 'الفجر', 30, 'M'], ['Al-Balad', 'البلد', 20, 'M'], ['Ash-Shams', 'الشمس', 15, 'M'], ['Al-Layl', 'الليل', 21, 'M'],
  ['Ad-Duha', 'الضحى', 11, 'M'], ['Ash-Sharh', 'الشرح', 8, 'M'], ['At-Tin', 'التين', 8, 'M'], ['Al-Alaq', 'العلق', 19, 'M'],
  ['Al-Qadr', 'القدر', 5, 'M'], ['Al-Bayyinah', 'البينة', 8, 'D'], ['Az-Zalzalah', 'الزلزلة', 8, 'D'], ['Al-Adiyat', 'العاديات', 11, 'M'],
  ['Al-Qari’ah', 'القارعة', 11, 'M'], ['At-Takathur', 'التكاثر', 8, 'M'], ['Al-Asr', 'العصر', 3, 'M'], ['Al-Humazah', 'الهمزة', 9, 'M'],
  ['Al-Fil', 'الفيل', 5, 'M'], ['Quraysh', 'قريش', 4, 'M'], ['Al-Ma’un', 'الماعون', 7, 'M'], ['Al-Kawthar', 'الكوثر', 3, 'M'],
  ['Al-Kafirun', 'الكافرون', 6, 'M'], ['An-Nasr', 'النصر', 3, 'D'], ['Al-Masad', 'المسد', 5, 'M'], ['Al-Ikhlas', 'الإخلاص', 4, 'M'],
  ['Al-Falaq', 'الفلق', 5, 'M'], ['An-Nas', 'الناس', 6, 'M'],
];

/** Start of each juz: [surah, ayah, mushaf page]. */
export const JUZ: { n: number; surah: number; ayah: number; page: number }[] = [
  [1, 1, 1], [2, 142, 22], [2, 253, 42], [3, 93, 62], [4, 24, 82], [4, 148, 102], [5, 82, 121], [6, 111, 142], [7, 88, 162], [8, 41, 182],
  [9, 93, 201], [11, 6, 222], [12, 53, 242], [15, 1, 262], [17, 1, 282], [18, 75, 302], [21, 1, 322], [23, 1, 342], [25, 21, 362], [27, 56, 382],
  [29, 46, 402], [33, 31, 422], [36, 28, 442], [39, 32, 462], [41, 47, 482], [46, 1, 502], [51, 31, 522], [58, 1, 542], [67, 1, 562], [78, 1, 582],
].map(([surah, ayah, page], i) => ({ n: i + 1, surah, ayah, page }));

export const TOTAL_PAGES = 604;

const juzOf = (surah: number) => {
  let j = 1;
  for (const z of JUZ) if (z.surah < surah || (z.surah === surah && z.ayah === 1)) j = z.n;
  return j;
};

export const SURAHS: Surah[] = RAW.map(([name, ar, ayahs, t], i) => ({
  n: i + 1,
  name,
  ar,
  ayahs,
  type: t === 'M' ? 'Meccan' : 'Medinan',
  juz: juzOf(i + 1),
}));

export const surahByNumber = (n: number) => SURAHS[n - 1];

export type Ayah = { n: number; ar: string; en: string };

/** Sample text (Arabic + plain English meaning) for short surahs. */
export const SAMPLE_TEXT: Record<number, Ayah[]> = {
  1: [
    { n: 1, ar: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', en: 'In the name of Allah, the Most Gracious, the Most Merciful.' },
    { n: 2, ar: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', en: 'All praise is for Allah, Lord of all the worlds.' },
    { n: 3, ar: 'الرَّحْمَٰنِ الرَّحِيمِ', en: 'The Most Gracious, the Most Merciful.' },
    { n: 4, ar: 'مَالِكِ يَوْمِ الدِّينِ', en: 'Master of the Day of Judgement.' },
    { n: 5, ar: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', en: 'You alone we worship, and You alone we ask for help.' },
    { n: 6, ar: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', en: 'Guide us to the straight path,' },
    { n: 7, ar: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', en: 'the path of those You have blessed, not of those who earned anger, nor of those who went astray.' },
  ],
  103: [
    { n: 1, ar: 'وَالْعَصْرِ', en: 'By time,' },
    { n: 2, ar: 'إِنَّ الْإِنسَانَ لَفِي خُسْرٍ', en: 'indeed, mankind is in loss,' },
    { n: 3, ar: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ', en: 'except those who believe, do good deeds, and urge one another to truth and to patience.' },
  ],
  108: [
    { n: 1, ar: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ', en: 'Indeed, We have granted you al-Kawthar.' },
    { n: 2, ar: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ', en: 'So pray to your Lord and sacrifice.' },
    { n: 3, ar: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ', en: 'Indeed, it is your enemy who is cut off.' },
  ],
  112: [
    { n: 1, ar: 'قُلْ هُوَ اللَّهُ أَحَدٌ', en: 'Say: He is Allah, the One.' },
    { n: 2, ar: 'اللَّهُ الصَّمَدُ', en: 'Allah, the Eternal Refuge.' },
    { n: 3, ar: 'لَمْ يَلِدْ وَلَمْ يُولَدْ', en: 'He neither begets nor is born,' },
    { n: 4, ar: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ', en: 'and there is none comparable to Him.' },
  ],
  113: [
    { n: 1, ar: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ', en: 'Say: I seek refuge in the Lord of daybreak,' },
    { n: 2, ar: 'مِن شَرِّ مَا خَلَقَ', en: 'from the evil of what He created,' },
    { n: 3, ar: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ', en: 'from the evil of darkness when it settles,' },
    { n: 4, ar: 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ', en: 'from the evil of those who blow on knots,' },
    { n: 5, ar: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ', en: 'and from the evil of an envier when he envies.' },
  ],
  114: [
    { n: 1, ar: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ', en: 'Say: I seek refuge in the Lord of mankind,' },
    { n: 2, ar: 'مَلِكِ النَّاسِ', en: 'the King of mankind,' },
    { n: 3, ar: 'إِلَٰهِ النَّاسِ', en: 'the God of mankind,' },
    { n: 4, ar: 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ', en: 'from the evil of the retreating whisperer,' },
    { n: 5, ar: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ', en: 'who whispers into the hearts of mankind,' },
    { n: 6, ar: 'مِنَ الْجِنَّةِ وَالنَّاسِ', en: 'from among jinn and mankind.' },
  ],
};
