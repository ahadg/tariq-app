// Prayer settings: where you are, how times are calculated, minute corrections,
// and the Adhan for each prayer. Saved on the device with Zustand.
//
// On first launch the place is found automatically (see lib/locate.ts) and the
// calculation method and Asr school follow that country's norm, e.g. Karachi and
// Hanafi in Pakistan. Once the person picks a method or school themselves, a new
// place no longer changes it.
//
// Prayer alerts are one-off notifications planned 3 days ahead (5 a day keeps us
// well under iOS's 64 pending notifications), planned again on app open, on each
// new prayer day and whenever a setting changes.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { contentSound, soundChannel } from '@/lib/reminderSound';
import { useNotificationSound } from '@/data/notificationSound';
import { cancelReminder, canScheduleReminders } from '@/lib/dailyReminder';
import { computeTimes, minToHHMM, type AsrSchool, type DayTimes, type HighLatRule, type MethodId } from '@/lib/prayerCalc';
import { hijriCalendar } from '@/lib/hijri';
import { useHijriSetting } from './hijriSetting';
import { PRAYERS, type Prayer } from './mock';
import { placeFromTimezone, regionalDefaults, type Place } from './places';

export type PrayerId = Prayer['id'];
export type AlertKind = 'adhan' | 'notify' | 'off';
export type SavedPlace = Place & { source: 'gps' | 'city' | 'timezone' };

/* ---------- Adhan styles ---------- */

export type AdhanStyleId = 'madinah' | 'classic' | 'short' | 'barelvi' | 'shia' | 'tone';
export type AdhanVoice = 'madinah' | 'classic' | 'short' | 'shia';
export type AdhanLine = { ar: string; tr: string; en: string; times: number };

export type AdhanStyle = {
  id: AdhanStyleId;
  school: 'Sunni' | 'Barelvi' | 'Shia' | 'Tone';
  title: string;
  note: string;
  /** The recording it plays; none for the plain tone. */
  voice?: AdhanVoice;
};

/**
 * Recordings, all freely licensed on Wikimedia Commons (credits in assets/adhan/CREDITS.md).
 * `full` plays in the app (HE-AAC, about 4 KB a second). The notification sounds
 * are added by plugins/with-notification-sounds: on iPhone the first phrases (adhan_*.caf,
 * as iOS caps them at 30 seconds), on Android the full recording in res/raw. Don't
 * require() the .caf files here: next to the .m4a ones they stop Android release builds.
 */
export const ADHAN_VOICES: Record<AdhanVoice, { full: number; credit: string }> = {
  madinah: { full: require('../../assets/adhan/adhan_madinah.m4a'), credit: 'Recorded at Al-Masjid an-Nabawi by ejaz215 (Freesound), CC BY 3.0' },
  classic: { full: require('../../assets/adhan/adhan_classic.m4a'), credit: '“Beautiful adhan” by Adam-synagda, CC0 (public domain)' },
  short: { full: require('../../assets/adhan/adhan_short.m4a'), credit: 'Aaqib Azeez, shared by Atcovi, CC0 (public domain)' },
  shia: { full: require('../../assets/adhan/adhan_shia.m4a'), credit: 'Saeed Hatamzadeh-Varmazyar, in dastgah Mahur, CC BY-SA 4.0' },
};

export const ADHAN_STYLES: AdhanStyle[] = [
  { id: 'madinah', school: 'Sunni', title: 'Madinah', note: 'Recorded at the Prophet’s Masjid, calm and slow', voice: 'madinah' },
  { id: 'classic', school: 'Sunni', title: 'Classic', note: 'Melodic and full, about two and a half minutes', voice: 'classic' },
  { id: 'short', school: 'Sunni', title: 'Short and clear', note: 'A brisk Adhan, under a minute and a half', voice: 'short' },
  { id: 'barelvi', school: 'Barelvi', title: 'With Salat-o-Salam', note: 'Durood and salam on the Prophet, peace be upon him, then the Adhan (Classic voice)', voice: 'classic' },
  { id: 'shia', school: 'Shia', title: 'Ja’fari', note: 'With Hayya ‘ala khayr al-‘amal and its own ending, in Persian maqam', voice: 'shia' },
  { id: 'tone', school: 'Tone', title: 'Gentle tone', note: 'Your notification sound from Me, no voice' },
];

/** Unknown ids (from an older version) fall back to the first style. */
export const styleById = (id: AdhanStyleId) => ADHAN_STYLES.find((s) => s.id === id) ?? ADHAN_STYLES[0];

const L = (ar: string, tr: string, en: string, times: number): AdhanLine => ({ ar, tr, en, times });
const TAKBIR = (n: number) => L('اللهُ أَكْبَر', 'Allāhu akbar', 'Allah is the Greatest', n);
const TAWHID = L('أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا الله', 'Ash-hadu an lā ilāha illā-llāh', 'I bear witness that there is no god but Allah', 2);
const RISALA = L('أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ الله', 'Ash-hadu anna Muḥammadan rasūlu-llāh', 'I bear witness that Muhammad is the Messenger of Allah', 2);
const SALAH = L('حَيَّ عَلَى الصَّلَاة', 'Ḥayya ‘ala-ṣ-ṣalāh', 'Come to prayer', 2);
const FALAH = L('حَيَّ عَلَى الْفَلَاح', 'Ḥayya ‘ala-l-falāḥ', 'Come to success', 2);
const NAWM = L('الصَّلَاةُ خَيْرٌ مِنَ النَّوْم', 'Aṣ-ṣalātu khayrun mina-n-nawm', 'Prayer is better than sleep', 2);
const LAILAHA = (n: number) => L('لَا إِلٰهَ إِلَّا الله', 'Lā ilāha illā-llāh', 'There is no god but Allah', n);

/** The words of the Adhan for a style and prayer. `before` is said before the Adhan itself. */
export function adhanWords(style: AdhanStyleId, prayer: PrayerId): { before?: AdhanLine[]; lines: AdhanLine[]; note?: string } {
  if (style === 'shia') {
    return {
      lines: [
        TAKBIR(4), TAWHID, RISALA,
        L('أَشْهَدُ أَنَّ عَلِيًّا وَلِيُّ الله', 'Ash-hadu anna ‘Aliyyan waliyyu-llāh', 'I bear witness that Ali is the friend of Allah', 2),
        SALAH, FALAH,
        L('حَيَّ عَلَى خَيْرِ الْعَمَل', 'Ḥayya ‘alā khayri-l-‘amal', 'Come to the best of deeds', 2),
        TAKBIR(2), LAILAHA(2),
      ],
      note: 'Ja’fari scholars teach the witness to Ali as a recommended sign of faith, not a required part of the Adhan.',
    };
  }
  const lines = [TAKBIR(4), TAWHID, RISALA, SALAH, FALAH, ...(prayer === 'fajr' ? [NAWM] : []), TAKBIR(2), LAILAHA(1)];
  if (style === 'barelvi') {
    return {
      before: [
        L('الصَّلَاةُ وَالسَّلَامُ عَلَيْكَ يَا رَسُولَ الله', 'Aṣ-ṣalātu wa-s-salāmu ‘alayka yā Rasūla-llāh', 'Blessings and peace be upon you, O Messenger of Allah', 1),
        L('وَعَلٰى آلِكَ وَأَصْحَابِكَ يَا حَبِيبَ الله', 'Wa ‘alā ālika wa aṣḥābika yā Ḥabība-llāh', 'And upon your family and companions, O Beloved of Allah', 1),
      ],
      lines,
    };
  }
  return { lines };
}

/** Said after the Adhan (Sahih al-Bukhari 614). */
export const DUA_AFTER_ADHAN = {
  ar: 'اللّٰهُمَّ رَبَّ هٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
  en: 'O Allah, Lord of this perfect call and the prayer about to be established, grant Muhammad al-Wasilah and excellence, and raise him to the praised station You promised him.',
  ref: 'Sahih al-Bukhari 614',
};

/* ---------- State ---------- */

type State = {
  place: SavedPlace | null;
  method: MethodId;
  asr: AsrSchool;
  highLat: HighLatRule;
  /** True once the person picked the method or school themselves. */
  customMethod: boolean;
  offsets: Record<PrayerId | 'sunrise', number>;
  alerts: Record<PrayerId, AlertKind>;
  style: AdhanStyleId;
  plannedIds: string[];
};
type Actions = {
  set: (patch: Partial<Omit<State, 'plannedIds'>>) => void;
  /** A new place; also moves the method and school to its defaults unless customised. */
  setPlace: (p: SavedPlace) => void;
  setOffset: (id: PrayerId | 'sunrise', minutes: number) => void;
  setAlert: (id: PrayerId, kind: AlertKind) => void;
  resetToRegion: () => void;
  replan: () => Promise<void>;
};

/** Any clock time can be reached: a correction past half a day comes round from the other side. */
const wrapOffset = (m: number) => ((((Math.round(m) + 720) % 1440) + 1440) % 1440) - 720;

const firstPlace: SavedPlace = { ...placeFromTimezone(), source: 'timezone' };

export const usePrayerSettings = create<State & Actions>()(
  persist(
    (set, get) => ({
      place: null,
      ...regionalDefaults(firstPlace.cc),
      highLat: 'angle',
      customMethod: false,
      offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      alerts: { fajr: 'adhan', dhuhr: 'adhan', asr: 'adhan', maghrib: 'adhan', isha: 'adhan' },
      style: firstPlace.cc === 'IR' ? 'shia' : 'madinah',
      plannedIds: [],
      set: (patch) => {
        set({ ...patch, ...('method' in patch || 'asr' in patch ? { customMethod: true } : {}) });
        get().replan();
      },
      setPlace: (place) => {
        set({ place, ...(get().customMethod ? {} : regionalDefaults(place.cc)) });
        get().replan();
      },
      setOffset: (id, minutes) => {
        set({ offsets: { ...get().offsets, [id]: wrapOffset(minutes) } });
        get().replan();
      },
      setAlert: (id, kind) => {
        set({ alerts: { ...get().alerts, [id]: kind } });
        get().replan();
      },
      resetToRegion: () => {
        set({ ...regionalDefaults(get().place?.cc), customMethod: false });
        get().replan();
      },
      replan: () => replan(),
    }),
    {
      name: 'tariq.prayerSettings.v1',
      storage: createJSONStorage(() => AsyncStorage),
      // v2: styles became real recordings; older style ids move to the nearest one.
      version: 2,
      migrate: (old) => {
        const o = old as Partial<State>;
        if (o.style && !ADHAN_STYLES.some((x) => x.id === o.style)) o.style = 'madinah';
        return o as State & Actions;
      },
      partialize: ({ set: _a, setPlace: _b, setOffset: _c, setAlert: _d, resetToRegion: _e, replan: _f, ...rest }) => rest,
    },
  ),
);

/** The place used for times right now (the time-zone guess until one is set). */
export const currentPlace = (s: Pick<State, 'place'> = usePrayerSettings.getState()): SavedPlace => s.place ?? firstPlace;

/* ---------- Times ---------- */

type Settings = Pick<State, 'place' | 'method' | 'asr' | 'highLat' | 'offsets'>;

/**
 * Today's times with the person's corrections, in minutes after midnight. They
 * belong to this day even when they fall outside it: an Isha after midnight is
 * more than 1440, and a Fajr moved to before midnight is below 0.
 */
export function timesFor(date: Date, s: Settings = usePrayerSettings.getState()): DayTimes {
  const p = currentPlace(s);
  const raw = computeTimes(date, p.lat, p.lng, { method: s.method, asr: s.asr, highLat: s.highLat, ramadan: hijriCalendar(useHijriSetting.getState().offset).toHijri(date).month === 9 });
  // Far north in summer the calculated Isha itself can come after midnight.
  if (raw.isha < raw.maghrib) raw.isha += 1440;
  const out = { ...raw };
  (Object.keys(out) as (keyof DayTimes)[]).forEach((k) => (out[k] = raw[k] + (s.offsets[k] ?? 0)));
  return out;
}

let sunrise = '06:18';
let starts: DayTimes = { fajr: 288, sunrise: 378, dhuhr: 755, asr: 942, maghrib: 1104, isha: 1205 };
/** Today's times in minutes, as from timesFor (see there for times outside the day). */
export const dayStarts = () => starts;
/** End of the Fajr window, today. */
export const sunriseTime = () => sunrise;

/**
 * Writes today's times into PRAYERS, so every screen and reminder that reads
 * PRAYERS[i].time follows the real times. Called by PrayerProvider on each new
 * day and whenever settings change.
 */
export function applyTimes(date = new Date(), s: Settings = usePrayerSettings.getState()) {
  const t = timesFor(date, s);
  for (const p of PRAYERS) p.time = minToHHMM(t[p.id]);
  sunrise = minToHHMM(t.sunrise);
  starts = t;
  return t;
}

const ORDER: { id: PrayerId | 'sunrise'; name: string }[] = [
  { id: 'fajr', name: 'Fajr' },
  { id: 'sunrise', name: 'Sunrise' },
  { id: 'dhuhr', name: 'Dhuhr' },
  { id: 'asr', name: 'Asr' },
  { id: 'maghrib', name: 'Maghrib' },
  { id: 'isha', name: 'Isha' },
];

/** Pairs that corrections have put out of order, e.g. Asr at or after Maghrib. */
export function crossedTimes(t: DayTimes): { early: string; earlyAt: number; late: string; lateAt: number }[] {
  const out = [];
  for (let i = 0; i < ORDER.length; i++) {
    const a = ORDER[i];
    const last = i === ORDER.length - 1;
    const b = ORDER[(i + 1) % ORDER.length];
    const bAt = t[b.id] + (last ? 1440 : 0);
    if (t[a.id] >= bAt) out.push({ early: a.name, earlyAt: t[a.id], late: last ? 'the next Fajr' : b.name, lateAt: bAt });
  }
  return out;
}

/* ---------- Alerts ---------- */

type Sounding = { sound: string | true; channelId?: string };

/**
 * How alerts sound now: `adhan` for the Adhan, `notify` for an alert without it (and for the
 * voiceless style), which is the notification sound chosen in Me. Makes Android's channels.
 */
async function alertSounds(style: AdhanStyle): Promise<{ adhan: Sounding; notify: Sounding }> {
  const notify = { sound: await contentSound(), channelId: await soundChannel('prayer', 'Prayer time (no Adhan)') };
  if (Platform.OS === 'android') await Promise.all(['prayer', 'adhan_tone'].map((id) => Notifications.deleteNotificationChannelAsync(id).catch(() => {}))); // from before sounds could be chosen
  if (!style.voice) return { adhan: notify, notify };
  // Both are bundled by plugins/with-notification-sounds. iPhone: the short .caf (iOS plays at most 30 s).
  if (Platform.OS !== 'android') return { adhan: { sound: `adhan_${style.voice}.caf` }, notify };
  // Android: the full recording in res/raw. It fixes a channel's sound when it's made, so each voice has its own.
  const channelId = `adhan_${style.voice}`;
  const sound = `adhan_${style.voice}.m4a`;
  await Notifications.setNotificationChannelAsync(channelId, {
    name: `Adhan · ${ADHAN_STYLES.find((x) => x.voice === style.voice)!.title}`,
    importance: Notifications.AndroidImportance.MAX,
    sound,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  }).catch(() => {});
  return { adhan: { sound, channelId }, notify };
}

export type PlannedAlert = { at: Date; prayer: Prayer; kind: Exclude<AlertKind, 'off'> };

/**
 * How many days of alerts to set ahead, so the Adhan keeps coming when Tariq isn't opened
 * for a while. An iPhone keeps only the 64 soonest alerts of an app; Android has room for more.
 */
const DAYS_AHEAD = Platform.OS === 'ios' ? 7 : 14;

/** Alerts for the next `days` days (pure, so it can be tested). */
export function planPrayerAlerts(s: State, now = new Date(), days = DAYS_AHEAD): PlannedAlert[] {
  const out: PlannedAlert[] = [];
  // From yesterday, whose Isha can still be ahead just after midnight.
  for (let d = -1; d < days; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
    const t = timesFor(day, s);
    for (const p of PRAYERS) {
      const kind = s.alerts[p.id];
      if (kind === 'off' || Number.isNaN(t[p.id])) continue;
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, t[p.id]);
      if (at > now) out.push({ at, prayer: p, kind });
    }
  }
  return out;
}

function alertContent(prayer: Prayer, kind: 'adhan' | 'notify', style: AdhanStyle, sound: string | true) {
  return {
    title: `${prayer.name} · ${prayer.arabic}`,
    body: kind === 'adhan' ? `It’s time for ${prayer.name}. Hayya ‘ala-ṣ-ṣalāh, come to prayer.` : `It’s time for ${prayer.name}.`,
    sound,
    data: { route: '/prayer', ...(kind === 'adhan' && style.voice ? { adhan: style.voice } : {}) },
  };
}

let planning = Promise.resolve();
let asked = 0;

function replan() {
  const turn = ++asked;
  planning = planning
    .then(async () => {
      if (turn !== asked) return; // more changes came in (e.g. tapping + quickly): the last one plans for all
      if (!canScheduleReminders) return;
      if (!usePrayerSettings.persist.hasHydrated()) await new Promise<void>((ok) => { const off = usePrayerSettings.persist.onFinishHydration(() => { off(); ok(); }); });
      const s = usePrayerSettings.getState();
      await Promise.all(s.plannedIds.map((id) => cancelReminder(id)));
      usePrayerSettings.setState({ plannedIds: [] });
      const perm = await Notifications.getPermissionsAsync().catch(() => null);
      if (!perm?.granted) return;
      const style = styleById(s.style);
      const sounds = await alertSounds(style);
      const ids: string[] = [];
      for (const a of planPrayerAlerts(s)) {
        const { channelId, sound } = sounds[a.kind];
        const id = await Notifications.scheduleNotificationAsync({
          content: alertContent(a.prayer, a.kind, style, sound),
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.at, ...(channelId ? { channelId } : {}) },
        }).catch(() => undefined);
        if (id) ids.push(id);
      }
      usePrayerSettings.setState({ plannedIds: ids });
    })
    .catch(() => undefined);
  return planning;
}

/** Sends a sample prayer alert in 5 seconds, with the chosen style. */
export async function testAlert(prayer: PrayerId = 'fajr') {
  if (!canScheduleReminders) return false;
  const perm = await Notifications.requestPermissionsAsync().catch(() => null);
  if (!perm?.granted) return false;
  const style = styleById(usePrayerSettings.getState().style);
  const { channelId, sound } = (await alertSounds(style)).adhan;
  const p = PRAYERS.find((x) => x.id === prayer)!;
  const content = alertContent(p, 'adhan', style, sound);
  await Notifications.scheduleNotificationAsync({
    content: { ...content, title: `Test · ${content.title}` },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, ...(channelId ? { channelId } : {}) },
  });
  return true;
}

export const replanPrayerAlerts = () => replan();

// Alerts without the Adhan use the notification sound chosen in Me.
useNotificationSound.subscribe((now, before) => {
  if (now.sound !== before.sound) replan();
});

// Some methods move Isha in Ramadan, so its start matters here too.
useHijriSetting.subscribe((now, before) => {
  if (now.offset !== before.offset) replan();
});

export async function askPrayerAlertPermission() {
  if (!canScheduleReminders) return false;
  const perm = await Notifications.requestPermissionsAsync().catch(() => null);
  if (perm?.granted) replan();
  return !!perm?.granted;
}

// Fill PRAYERS straight away (time-zone guess), then again once saved settings load.
applyTimes();
usePrayerSettings.persist.onFinishHydration(() => applyTimes());
