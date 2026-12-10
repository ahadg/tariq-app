// Prayer times from the sun's position, with no network and no package.
//
// The sun's declination and the equation of time use the standard low-precision
// formulas (US Naval Observatory "approximate solar coordinates"), good to about a
// minute between 1950 and 2050. Each method is a set of published sun angles
// (or fixed minutes after Maghrib for Isha). Asr is when an object's shadow is its
// length plus noon shadow (1, Shafi'i/Maliki/Hanbali/Ja'fari) or twice it (2, Hanafi).
//
// Times come out in the phone's own time zone for the given day, so notifications
// line up with the clock the person sees.

export type MethodId =
  | 'karachi' | 'mwl' | 'isna' | 'egypt' | 'makkah' | 'dubai' | 'kuwait' | 'qatar' | 'gulf'
  | 'singapore' | 'turkey' | 'france' | 'russia' | 'morocco' | 'tehran' | 'jafari';

export type AsrSchool = 'standard' | 'hanafi';
export type HighLatRule = 'angle' | 'middle' | 'seventh' | 'none';

export type Method = {
  id: MethodId;
  name: string;
  /** Who uses it, in a few words. */
  region: string;
  fajr: number;
  /** Degrees below the horizon, or minutes after Maghrib. */
  isha: { angle: number } | { minutes: number; ramadan?: number };
  /** Ja'fari methods wait until the redness in the east has gone (degrees). */
  maghribAngle?: number;
  shia?: boolean;
};

export const METHODS: Method[] = [
  { id: 'karachi', name: 'University of Islamic Sciences, Karachi', region: 'Pakistan, India, Bangladesh, Afghanistan', fajr: 18, isha: { angle: 18 } },
  { id: 'mwl', name: 'Muslim World League', region: 'Europe, the Far East, much of the world', fajr: 18, isha: { angle: 17 } },
  { id: 'isna', name: 'ISNA (North America)', region: 'USA and Canada', fajr: 15, isha: { angle: 15 } },
  { id: 'egypt', name: 'Egyptian General Authority of Survey', region: 'Egypt, Sudan, Syria, Lebanon, Iraq', fajr: 19.5, isha: { angle: 17.5 } },
  { id: 'makkah', name: 'Umm al-Qura, Makkah', region: 'Saudi Arabia, Yemen', fajr: 18.5, isha: { minutes: 90, ramadan: 120 } },
  { id: 'dubai', name: 'Dubai (IACAD)', region: 'United Arab Emirates', fajr: 18.2, isha: { angle: 18.2 } },
  { id: 'kuwait', name: 'Kuwait', region: 'Kuwait', fajr: 18, isha: { angle: 17.5 } },
  { id: 'qatar', name: 'Qatar', region: 'Qatar', fajr: 18, isha: { minutes: 90 } },
  { id: 'gulf', name: 'Gulf region', region: 'Bahrain, Oman', fajr: 19.5, isha: { minutes: 90 } },
  { id: 'singapore', name: 'MUIS / JAKIM / Kemenag', region: 'Singapore, Malaysia, Indonesia, Brunei', fajr: 20, isha: { angle: 18 } },
  { id: 'turkey', name: 'Diyanet (Turkey)', region: 'Turkey, Azerbaijan, Balkans', fajr: 18, isha: { angle: 17 } },
  { id: 'france', name: 'UOIF (France)', region: 'France', fajr: 12, isha: { angle: 12 } },
  { id: 'russia', name: 'Spiritual Administration of Muslims of Russia', region: 'Russia', fajr: 16, isha: { angle: 15 } },
  { id: 'morocco', name: 'Morocco', region: 'Morocco, Algeria, Tunisia', fajr: 19, isha: { angle: 17 } },
  { id: 'tehran', name: 'Institute of Geophysics, Tehran', region: 'Shia (Ja’fari), Iran', fajr: 17.7, isha: { angle: 14 }, maghribAngle: 4.5, shia: true },
  { id: 'jafari', name: 'Shia Ithna Ashari (Leva, Qum)', region: 'Shia (Ja’fari), worldwide', fajr: 16, isha: { angle: 14 }, maghribAngle: 4, shia: true },
];

export const methodById = (id: MethodId) => METHODS.find((m) => m.id === id) ?? METHODS[1];

export type DayTimes = {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
};
/** Minutes after local midnight for each time; may be NaN where the sun never gets there. */

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const fix = (a: number, b: number) => ((a % b) + b) % b;

function julian(y: number, m: number, d: number) {
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sun(jd: number) {
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * D, 360);
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g)), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = fix(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15, 24);
  return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - RA };
}

/**
 * Times for one day at a place. `tz` is the UTC offset in hours on that day;
 * leave it out to use the phone's own.
 */
export function computeTimes(
  date: Date,
  lat: number,
  lng: number,
  opts: { method: MethodId; asr: AsrSchool; highLat?: HighLatRule; ramadan?: boolean; tz?: number },
): DayTimes {
  const m = methodById(opts.method);
  const tz = opts.tz ?? -new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTimezoneOffset() / 60;
  const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);

  const noon = (t: number) => fix(12 - sun(jd + t).eqt, 24);
  const angleTime = (angle: number, t: number, before: boolean) => {
    const { decl } = sun(jd + t);
    const c = (-Math.sin(rad(angle)) - Math.sin(rad(decl)) * Math.sin(rad(lat))) / (Math.cos(rad(decl)) * Math.cos(rad(lat)));
    if (c < -1 || c > 1) return NaN;
    const T = deg(Math.acos(c)) / 15;
    return noon(t) + (before ? -T : T);
  };
  const asrTime = (factor: number, t: number) => {
    const { decl } = sun(jd + t);
    const angle = -deg(Math.atan(1 / (factor + Math.tan(rad(Math.abs(lat - decl))))));
    return angleTime(angle, t, false);
  };

  // Two passes: the first guesses each time of day, the second uses the sun at that time.
  let h = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
  for (let pass = 0; pass < 2; pass++) {
    const p = Object.fromEntries(Object.entries(h).map(([k, v]) => [k, (Number.isNaN(v) ? 12 : v) / 24])) as typeof h;
    h = {
      fajr: angleTime(m.fajr, p.fajr, true),
      sunrise: angleTime(0.833, p.sunrise, true),
      dhuhr: noon(p.dhuhr),
      asr: asrTime(opts.asr === 'hanafi' ? 2 : 1, p.asr),
      sunset: angleTime(0.833, p.sunset, false),
      maghrib: m.maghribAngle ? angleTime(m.maghribAngle, p.maghrib, false) : angleTime(0.833, p.maghrib, false),
      isha: 'angle' in m.isha ? angleTime(m.isha.angle, p.isha, false) : NaN,
    };
  }
  if (!('angle' in m.isha)) h.isha = h.maghrib + ((opts.ramadan && m.isha.ramadan) || m.isha.minutes) / 60;

  // Far north or south the sky may never get dark enough in summer.
  const rule = opts.highLat ?? 'angle';
  if (rule !== 'none' && !Number.isNaN(h.sunrise) && !Number.isNaN(h.sunset)) {
    const night = fix(h.sunrise - h.sunset, 24);
    const portion = (angle: number) => (rule === 'middle' ? 0.5 : rule === 'seventh' ? 1 / 7 : angle / 60) * night;
    const fp = portion(m.fajr);
    if (Number.isNaN(h.fajr) || fix(h.sunrise - h.fajr, 24) > fp) h.fajr = h.sunrise - fp;
    if ('angle' in m.isha) {
      const ip = portion(m.isha.angle);
      if (Number.isNaN(h.isha) || fix(h.isha - h.sunset, 24) > ip) h.isha = h.sunset + ip;
    }
    if (m.maghribAngle) {
      const mp = portion(m.maghribAngle);
      if (Number.isNaN(h.maghrib) || fix(h.maghrib - h.sunset, 24) > mp) h.maghrib = h.sunset + mp;
    }
  }

  const toMin = (v: number) => (Number.isNaN(v) ? NaN : Math.round(fix((v + tz - lng / 15) * 60, 1440)));
  return { fajr: toMin(h.fajr), sunrise: toMin(h.sunrise), dhuhr: toMin(h.dhuhr), asr: toMin(h.asr), maghrib: toMin(h.maghrib), isha: toMin(h.isha) };
}

export const minToHHMM = (m: number) => {
  if (Number.isNaN(m)) return '--:--';
  const v = fix(Math.round(m), 1440);
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};
