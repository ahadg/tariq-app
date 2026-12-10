// Cities to pick from when location isn't available, and the regional defaults
// for prayer times. Defaults follow what each country's own authority uses; the
// person can change any of them in Prayer settings.
import type { AsrSchool, MethodId } from '@/lib/prayerCalc';

export type Place = { name: string; country: string; cc: string; lat: number; lng: number; tz: string };

export const PLACES: Place[] = [
  { name: 'Karachi', country: 'Pakistan', cc: 'PK', lat: 24.8607, lng: 67.0011, tz: 'Asia/Karachi' },
  { name: 'Lahore', country: 'Pakistan', cc: 'PK', lat: 31.5204, lng: 74.3587, tz: 'Asia/Karachi' },
  { name: 'Islamabad', country: 'Pakistan', cc: 'PK', lat: 33.6844, lng: 73.0479, tz: 'Asia/Karachi' },
  { name: 'Faisalabad', country: 'Pakistan', cc: 'PK', lat: 31.4504, lng: 73.135, tz: 'Asia/Karachi' },
  { name: 'Peshawar', country: 'Pakistan', cc: 'PK', lat: 34.0151, lng: 71.5249, tz: 'Asia/Karachi' },
  { name: 'Quetta', country: 'Pakistan', cc: 'PK', lat: 30.1798, lng: 66.975, tz: 'Asia/Karachi' },
  { name: 'Multan', country: 'Pakistan', cc: 'PK', lat: 30.1575, lng: 71.5249, tz: 'Asia/Karachi' },
  { name: 'Delhi', country: 'India', cc: 'IN', lat: 28.6139, lng: 77.209, tz: 'Asia/Kolkata' },
  { name: 'Mumbai', country: 'India', cc: 'IN', lat: 19.076, lng: 72.8777, tz: 'Asia/Kolkata' },
  { name: 'Hyderabad', country: 'India', cc: 'IN', lat: 17.385, lng: 78.4867, tz: 'Asia/Kolkata' },
  { name: 'Dhaka', country: 'Bangladesh', cc: 'BD', lat: 23.8103, lng: 90.4125, tz: 'Asia/Dhaka' },
  { name: 'Kabul', country: 'Afghanistan', cc: 'AF', lat: 34.5553, lng: 69.2075, tz: 'Asia/Kabul' },
  { name: 'Makkah', country: 'Saudi Arabia', cc: 'SA', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh' },
  { name: 'Madinah', country: 'Saudi Arabia', cc: 'SA', lat: 24.5247, lng: 39.5692, tz: 'Asia/Riyadh' },
  { name: 'Riyadh', country: 'Saudi Arabia', cc: 'SA', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh' },
  { name: 'Jeddah', country: 'Saudi Arabia', cc: 'SA', lat: 21.4858, lng: 39.1925, tz: 'Asia/Riyadh' },
  { name: 'Dubai', country: 'UAE', cc: 'AE', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai' },
  { name: 'Abu Dhabi', country: 'UAE', cc: 'AE', lat: 24.4539, lng: 54.3773, tz: 'Asia/Dubai' },
  { name: 'Doha', country: 'Qatar', cc: 'QA', lat: 25.2854, lng: 51.531, tz: 'Asia/Qatar' },
  { name: 'Kuwait City', country: 'Kuwait', cc: 'KW', lat: 29.3759, lng: 47.9774, tz: 'Asia/Kuwait' },
  { name: 'Manama', country: 'Bahrain', cc: 'BH', lat: 26.2285, lng: 50.586, tz: 'Asia/Bahrain' },
  { name: 'Muscat', country: 'Oman', cc: 'OM', lat: 23.588, lng: 58.3829, tz: 'Asia/Muscat' },
  { name: 'Cairo', country: 'Egypt', cc: 'EG', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
  { name: 'Baghdad', country: 'Iraq', cc: 'IQ', lat: 33.3152, lng: 44.3661, tz: 'Asia/Baghdad' },
  { name: 'Karbala', country: 'Iraq', cc: 'IQ', lat: 32.616, lng: 44.0249, tz: 'Asia/Baghdad' },
  { name: 'Najaf', country: 'Iraq', cc: 'IQ', lat: 32.0259, lng: 44.3462, tz: 'Asia/Baghdad' },
  { name: 'Tehran', country: 'Iran', cc: 'IR', lat: 35.6892, lng: 51.389, tz: 'Asia/Tehran' },
  { name: 'Mashhad', country: 'Iran', cc: 'IR', lat: 36.2605, lng: 59.6168, tz: 'Asia/Tehran' },
  { name: 'Qom', country: 'Iran', cc: 'IR', lat: 34.6416, lng: 50.8746, tz: 'Asia/Tehran' },
  { name: 'Beirut', country: 'Lebanon', cc: 'LB', lat: 33.8938, lng: 35.5018, tz: 'Asia/Beirut' },
  { name: 'Damascus', country: 'Syria', cc: 'SY', lat: 33.5138, lng: 36.2765, tz: 'Asia/Damascus' },
  { name: 'Amman', country: 'Jordan', cc: 'JO', lat: 31.9454, lng: 35.9284, tz: 'Asia/Amman' },
  { name: 'Jerusalem', country: 'Palestine', cc: 'PS', lat: 31.7683, lng: 35.2137, tz: 'Asia/Jerusalem' },
  { name: 'Istanbul', country: 'Turkey', cc: 'TR', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
  { name: 'Ankara', country: 'Turkey', cc: 'TR', lat: 39.9334, lng: 32.8597, tz: 'Europe/Istanbul' },
  { name: 'Baku', country: 'Azerbaijan', cc: 'AZ', lat: 40.4093, lng: 49.8671, tz: 'Asia/Baku' },
  { name: 'Tashkent', country: 'Uzbekistan', cc: 'UZ', lat: 41.2995, lng: 69.2401, tz: 'Asia/Tashkent' },
  { name: 'Almaty', country: 'Kazakhstan', cc: 'KZ', lat: 43.222, lng: 76.8512, tz: 'Asia/Almaty' },
  { name: 'Kuala Lumpur', country: 'Malaysia', cc: 'MY', lat: 3.139, lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
  { name: 'Singapore', country: 'Singapore', cc: 'SG', lat: 1.3521, lng: 103.8198, tz: 'Asia/Singapore' },
  { name: 'Jakarta', country: 'Indonesia', cc: 'ID', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta' },
  { name: 'Casablanca', country: 'Morocco', cc: 'MA', lat: 33.5731, lng: -7.5898, tz: 'Africa/Casablanca' },
  { name: 'Algiers', country: 'Algeria', cc: 'DZ', lat: 36.7538, lng: 3.0588, tz: 'Africa/Algiers' },
  { name: 'Tunis', country: 'Tunisia', cc: 'TN', lat: 36.8065, lng: 10.1815, tz: 'Africa/Tunis' },
  { name: 'Lagos', country: 'Nigeria', cc: 'NG', lat: 6.5244, lng: 3.3792, tz: 'Africa/Lagos' },
  { name: 'Nairobi', country: 'Kenya', cc: 'KE', lat: -1.2921, lng: 36.8219, tz: 'Africa/Nairobi' },
  { name: 'Johannesburg', country: 'South Africa', cc: 'ZA', lat: -26.2041, lng: 28.0473, tz: 'Africa/Johannesburg' },
  { name: 'London', country: 'United Kingdom', cc: 'GB', lat: 51.5074, lng: -0.1278, tz: 'Europe/London' },
  { name: 'Birmingham', country: 'United Kingdom', cc: 'GB', lat: 52.4862, lng: -1.8904, tz: 'Europe/London' },
  { name: 'Manchester', country: 'United Kingdom', cc: 'GB', lat: 53.4808, lng: -2.2426, tz: 'Europe/London' },
  { name: 'Paris', country: 'France', cc: 'FR', lat: 48.8566, lng: 2.3522, tz: 'Europe/Paris' },
  { name: 'Berlin', country: 'Germany', cc: 'DE', lat: 52.52, lng: 13.405, tz: 'Europe/Berlin' },
  { name: 'Amsterdam', country: 'Netherlands', cc: 'NL', lat: 52.3676, lng: 4.9041, tz: 'Europe/Amsterdam' },
  { name: 'Stockholm', country: 'Sweden', cc: 'SE', lat: 59.3293, lng: 18.0686, tz: 'Europe/Stockholm' },
  { name: 'Oslo', country: 'Norway', cc: 'NO', lat: 59.9139, lng: 10.7522, tz: 'Europe/Oslo' },
  { name: 'Moscow', country: 'Russia', cc: 'RU', lat: 55.7558, lng: 37.6173, tz: 'Europe/Moscow' },
  { name: 'Kazan', country: 'Russia', cc: 'RU', lat: 55.7887, lng: 49.1221, tz: 'Europe/Moscow' },
  { name: 'New York', country: 'USA', cc: 'US', lat: 40.7128, lng: -74.006, tz: 'America/New_York' },
  { name: 'Chicago', country: 'USA', cc: 'US', lat: 41.8781, lng: -87.6298, tz: 'America/Chicago' },
  { name: 'Houston', country: 'USA', cc: 'US', lat: 29.7604, lng: -95.3698, tz: 'America/Chicago' },
  { name: 'Los Angeles', country: 'USA', cc: 'US', lat: 34.0522, lng: -118.2437, tz: 'America/Los_Angeles' },
  { name: 'Toronto', country: 'Canada', cc: 'CA', lat: 43.6532, lng: -79.3832, tz: 'America/Toronto' },
  { name: 'Sydney', country: 'Australia', cc: 'AU', lat: -33.8688, lng: 151.2093, tz: 'Australia/Sydney' },
  { name: 'Melbourne', country: 'Australia', cc: 'AU', lat: -37.8136, lng: 144.9631, tz: 'Australia/Melbourne' },
];

const METHOD_BY_COUNTRY: Record<string, MethodId> = {
  PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi',
  SA: 'makkah', YE: 'makkah',
  AE: 'dubai', QA: 'qatar', KW: 'kuwait', BH: 'gulf', OM: 'gulf',
  EG: 'egypt', SD: 'egypt', SY: 'egypt', LB: 'egypt', IQ: 'egypt', JO: 'egypt', PS: 'egypt', LY: 'egypt',
  IR: 'tehran',
  TR: 'turkey', AZ: 'turkey', BA: 'turkey', AL: 'turkey', XK: 'turkey',
  MY: 'singapore', SG: 'singapore', ID: 'singapore', BN: 'singapore',
  MA: 'morocco', DZ: 'morocco', TN: 'morocco',
  US: 'isna', CA: 'isna',
  FR: 'france',
  RU: 'russia',
};

/** Hanafi Asr is the norm in South and Central Asia and Turkey. */
const HANAFI = new Set(['PK', 'IN', 'BD', 'AF', 'TR', 'UZ', 'KZ', 'KG', 'TJ', 'TM', 'AZ', 'BA', 'AL', 'XK']);

export function regionalDefaults(cc?: string): { method: MethodId; asr: AsrSchool } {
  const c = (cc ?? '').toUpperCase();
  return { method: METHOD_BY_COUNTRY[c] ?? 'mwl', asr: HANAFI.has(c) ? 'hanafi' : 'standard' };
}

/** A starting place from the phone's time zone, before any location is known. */
export function placeFromTimezone(): Place {
  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {}
  return PLACES.find((p) => p.tz === tz) ?? PLACES.find((p) => p.name === 'Makkah')!;
}
