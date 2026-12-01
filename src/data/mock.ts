// Placeholder data copied from the Stitch designs. Replace with real
// prayer-time calculation and persisted user data later.

export type PrayerState = 'done' | 'active' | 'upcoming' | 'missed';

export type Prayer = {
  id: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  name: string;
  arabic: string;
  time: string;
  tag: string;
  lantern: string;
  noor: number;
};

export const PRAYERS: Prayer[] = [
  { id: 'fajr', name: 'Fajr', arabic: 'الفجر', time: '04:48', tag: 'Dawn Torch', lantern: 'Guards your head with radiant recitation of Quran', noor: 100 },
  { id: 'dhuhr', name: 'Dhuhr', arabic: 'الظهر', time: '12:35', tag: 'Zenith Mercy', lantern: 'Shades your right side with heavenly mercy', noor: 100 },
  { id: 'asr', name: 'Asr', arabic: 'العصر', time: '15:42', tag: 'Golden Hour', lantern: 'The Middle Prayer. Protects the heart & deeds', noor: 120 },
  { id: 'maghrib', name: 'Maghrib', arabic: 'المغرب', time: '18:24', tag: 'Sunset Portal', lantern: 'Guards the left station of the resting place', noor: 80 },
  { id: 'isha', name: 'Isha', arabic: 'العشاء', time: '20:05', tag: 'Night Bastion', lantern: 'The final bastion against the night’s desolation', noor: 100 },
];

export const INITIAL_PRAYER_STATE: Record<Prayer['id'], PrayerState> = {
  fajr: 'done',
  dhuhr: 'done',
  asr: 'active',
  maghrib: 'upcoming',
  isha: 'upcoming',
};

export const USER = {
  name: 'The Traveler',
  age: 30,
  daysWalked: 10950,
  lifespanPct: 0.493,
  noorToday: 840,
  hijri: '14 Shawwal 1445 AH',
  city: 'Cairo, Al-Qahirah',
  prayersRecorded: 4820,
  onTimeRate: 0.92,
  dhikrBeads: 98400,
};

export type Gate = {
  id: string;
  name: string;
  arabic: string;
  meaning: string;
  icon: import('@/components/ui').IconName;
  progress: number;
  note: string;
};

export const GATES: Gate[] = [
  { id: 'salat', name: 'Bab As-Salat', arabic: 'بَابُ الصَّلَاة', meaning: 'The Gate of Prayer', icon: 'clock-outline', progress: 0.84, note: 'Fajr, Dhuhr, Asr, Maghrib, Isha fulfilled · 5 day streak' },
  { id: 'rayyan', name: 'Bab Ar-Rayyan', arabic: 'بَابُ الرَّيَّان', meaning: 'Gate of Fasting', icon: 'weather-night', progress: 0.62, note: 'Next voluntary: Thursday 04:42 AM' },
  { id: 'sadaqah', name: 'Bab As-Sadaqah', arabic: 'بَابُ الصَّدَقَة', meaning: 'Gate of Charity', icon: 'hand-heart-outline', progress: 0.75, note: 'Micro-sadaqah logged today: clean water well share' },
  { id: 'jihad', name: 'Bab Al-Jihad', arabic: 'بَابُ الجِهَاد', meaning: 'Striving against Nafs', icon: 'shield-outline', progress: 0.5, note: 'Fortified' },
  { id: 'hajj', name: 'Bab Al-Hajj', arabic: 'بَابُ الحَجّ', meaning: 'Pilgrimage Calling', icon: 'mosque', progress: 0.1, note: 'Horizon goal · in niyyah' },
  { id: 'kazimeen', name: 'Bab Al-Kazimeen Al-Ghaiz', arabic: 'بَابُ الكَاظِمِين', meaning: 'Suppressing Anger & Pardoning Others', icon: 'heart-outline', progress: 0.9, note: '“Those who restrain anger and pardon people. Allah loves the doers of good.”' },
  { id: 'iman', name: 'Bab Al-Iman', arabic: 'بَابُ الإِيمَان', meaning: 'Unwavering Faith & Pure Tawheed', icon: 'star-four-points-outline', progress: 0.7, note: 'Steadfast · unbroken' },
  { id: 'dhikr', name: 'Bab Adh-Dhikr', arabic: 'بَابُ الذِّكْر', meaning: 'Perpetual Remembrance', icon: 'fingerprint', progress: 0.64, note: 'Every bead plants a date palm in the gardens beneath which rivers flow.' },
];

export type Companion = {
  id: string;
  name: string;
  age: number;
  station: string;
  noor: number;
  badge: string;
  fajrStreak: string;
  beads: string;
  gates: string;
  focus: string;
  bio: string;
};

export const COMPANIONS: Companion[] = [
  {
    id: 'zayd',
    name: 'Zayd Al-Ansari',
    age: 31,
    station: 'Steadfast Traveler',
    noor: 2840,
    badge: 'Bab As-Salat Master',
    fajrStreak: '99.2%',
    beads: '1,200',
    gates: '7 / 8',
    focus: '100x Astaghfirullah at Fajr & daily Rawatib 12 Rak’ahs',
    bio: 'Striving for Bab As-Salat and rawdat al-jannah. Seeking companions who remind of Allah and wake up for Tahajjud.',
  },
  {
    id: 'maryam',
    name: 'Maryam Bint Tariq',
    age: 28,
    station: 'Seeker of Sakinah',
    noor: 1920,
    badge: 'Tahajjud Vigilant',
    fajrStreak: '100%',
    beads: '3,450',
    gates: '6 / 8',
    focus: 'Monday & Thursday fasts, Rayyan active',
    bio: 'Building a habit of Qiyam al-layl, one night at a time.',
  },
  {
    id: 'ibrahim',
    name: 'Ibrahim Nu’man',
    age: 34,
    station: 'Humble Servant',
    noor: 1450,
    badge: 'Bab Al-Kazimeen',
    fajrStreak: '86%',
    beads: '900',
    gates: '4 / 5',
    focus: '14-day secret sadaqah streak',
    bio: 'Quiet deeds, steady heart.',
  },
];
