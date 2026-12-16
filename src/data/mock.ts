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

/** End of the Fajr window. */
export const SUNRISE = '06:18';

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
