// Tahajjud alarms and night log. Alarms are scheduled as daily local
// notifications (expo-notifications) on device; on web they are only saved.
//
// A night only counts after a prayer session: the person taps Start when they
// stand to pray, adds rak'ahs as they go, and can finish once a few minutes
// have passed. Around that:
//  - "Are you up?" nudges come 5 and 15 minutes after each alarm, unless a
//    session has started that night. (Phones don't tell apps when an alarm
//    notification is dismissed, so these are scheduled ahead for the next few
//    nights and re-planned each time the app opens.)
//  - "Are you done praying?" comes 8 minutes after the last tap (Start or a
//    rak'ah), and a last call at 25 minutes.
//  - A session with no tap for 30 minutes expires and the night doesn't count,
//    so tapping Start and going back to sleep doesn't keep the streak. Each
//    rak'ah tap restarts the 30 minutes, so a long night prayer is fine.
// This can't prove anything and isn't meant to. It's a help to stay honest
// with yourself; only Allah knows what was prayed.
//
// Note: a notification plays the system sound. Playing a Quran ayah as the alarm
// tone needs short audio files bundled with the app and the expo-notifications
// config plugin (`sounds`), plus a development build. The chosen ayah is stored
// on each alarm and plays in the app when the notification is opened.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { NATIVE_PREFIX, nativeAlarm, nativeAlarmReady } from '@/lib/nativeAlarm';
import { PRAYERS } from './mock';
import { AYAH_TONE, ayahAlarmSound } from '@/lib/alarmSound';
import { ALARM_SOUNDS, NIGHT, WAKE_MEANING, lastThird, minutesToTime, timeToMinutes } from './tahajjud';
import { useReportTahajjud } from '@/server/tahajjud';
import type { AlarmKind, WakeTaskChoice, WakeTaskFor, WakeTaskId, WakeTaskLevel } from './wakeTasks';

/** Two rak'ahs take a few minutes; finishing is possible after this. */
export const MIN_SESSION_MIN = 4;
const CHECK_AFTER_MIN = 8;
const LAST_CALL_MIN = 25;
/** Minutes without a tap before a session expires. */
export const SESSION_EXPIRES_MIN = 30;
const NUDGES_AFTER_MIN = [5, 15];
const NUDGE_NIGHTS = 4; // keeps us well under the phone's limit of pending notifications

export type NightSession = { night: string; startedAt: number; rakahs: number; /** last Start or rak'ah tap */ lastAt: number; checkIds?: string[] };
export const sessionExpiresAt = (ses: NightSession) => (ses.lastAt ?? ses.startedAt) + SESSION_EXPIRES_MIN * 60_000;
export type NightRecord = { startedAt: number; endedAt: number; rakahs: number };

export type TahajjudAlarm = {
  id: string;
  label: string;
  /** "HH:MM" 24h */
  time: string;
  soundId: string;
  enabled: boolean;
  notificationId?: string;
  /** A Tahajjud alarm (the default) or a Fajr alarm. */
  kind?: AlarmKind;
  /** Fajr alarms: minutes from Fajr (e.g. -10), so the alarm follows Fajr as it moves through the year. */
  fajrOffset?: number;
};

/** How the alarm sounds. */
export type AlarmStyle = {
  /** A Tariq tone id, or 'custom' for the person's own sound */
  tone: string;
  custom?: { uri: string; name: string };
  /** seconds to rise from a whisper to full volume */
  fadeSeconds: number;
  snoozeMinutes: number;
  vibrate: boolean;
  /** The language the wake-up ayah is heard in: 'ar' for the recitation, or a WAKE_VOICES id. */
  voice?: string;
  /** The wake-up task that stops the alarm ('off' for none). */
  task?: WakeTaskChoice;
  /** The task chosen before it was switched off, so switching back on restores it. */
  lastTask?: Exclude<WakeTaskChoice, 'off'>;
  taskLevel?: WakeTaskLevel;
  /** Which alarms ask for the task. */
  taskFor?: WakeTaskFor;
};
export type MeaningLang = 'off' | 'en' | 'ur';
export const DEFAULT_STYLE: AlarmStyle = { tone: 'tariq_gentle_chime', fadeSeconds: 30, snoozeMinutes: 5, vibrate: true, voice: 'ar' };

/** True when this kind of alarm only stops after a wake-up task. */
export const taskOn = (style: AlarmStyle | undefined, kind: AlarmKind = 'tahajjud') =>
  !!style?.task && style.task !== 'off' && (style.taskFor ?? 'both') !== (kind === 'fajr' ? 'tahajjud' : 'fajr');

/** What a Fajr alarm says under the title. */
export const FAJR_BODY = 'الصَّلَاةُ خَيْرٌ مِنَ النَّوْمِ\nPrayer is better than sleep. Get up for Fajr.';

/** The written meaning that matches the chosen language (Urdu or English); none for Arabic. */
export const meaningFor = (voice?: string): MeaningLang => (voice === 'ur.khan' ? 'ur' : voice && voice !== 'ar' ? 'en' : 'off');

/** What the alarm screen says under the title: the Arabic, its meaning in your language, and the reference. */
export function alarmBody(soundId: string, meaning: MeaningLang = 'off') {
  const ayah = ALARM_SOUNDS.find((s) => s.id === soundId);
  if (!ayah) return 'Your Lord is calling in the last third of the night.';
  const ref = ayah.note.split(' · ')[0];
  const m = meaning === 'off' ? undefined : WAKE_MEANING[ayah.id]?.[meaning];
  return m ? `${ayah.ar}\n${m}\n${ref}` : `${ayah.ar}\n“${ayah.title}” · ${ref}`;
}

type Stored = {
  style?: AlarmStyle;
  alarms: TahajjudAlarm[];
  defaultSound: string;
  /** dateKey (YYYY-MM-DD) -> rak'ahs prayed */
  nights: Record<string, number>;
  /** Nights finished through a session, with when it started and ended. */
  records?: Record<string, NightRecord>;
  /** The session in progress, if any. */
  session?: NightSession;
  /** The night whose session expired unfinished, to explain it on the card. */
  expiredNight?: string;
  /** Scheduled "Are you up?" nudges, so they can be re-planned. */
  nudgeIds?: string[];
  /** Wake-ups from an alarm: day key -> when, and which task stopped the alarm. Fajr uses the day, Tahajjud the night. */
  wakes?: Record<string, Partial<Record<AlarmKind, WakeRecord>>>;
};
export type WakeRecord = { at: number; task?: WakeTaskId; level?: WakeTaskLevel; seconds?: number };

const KEY = 'tariq.tahajjud.v1';
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const seed = (): Stored => {
  const nights: Record<string, number> = {};
  for (const back of [1, 2, 4]) {
    const d = new Date();
    d.setDate(d.getDate() - back);
    nights[dayKey(d)] = 4;
  }
  return {
    alarms: [{ id: 'a1', label: 'Last third of the night', time: lastThird().start, soundId: 'muzzammil', enabled: false }],
    defaultSound: 'muzzammil',
    nights,
  };
};

const canSchedule = Platform.OS !== 'web';

if (canSchedule) {
  Notifications.setNotificationHandler({
    // With Tariq open, a prayer alert's Adhan plays in full in the app (AdhanWhenOpen), not as the short notification sound.
    handleNotification: async (n) => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: !n.request.content.data?.adhan, shouldSetBadge: false }),
  });
}

/** What a native alarm needs: time, words on the alarm screen, and how it sounds. */
export function alarmSpec(alarm: TahajjudAlarm, style: AlarmStyle) {
  const mins = timeToMinutes(alarm.time);
  const kind = alarm.kind ?? 'tahajjud';
  return {
    id: alarm.id,
    hour: Math.floor(mins / 60),
    minute: mins % 60,
    title: kind === 'fajr' ? 'Time for Fajr' : 'Time for Tahajjud',
    body: kind === 'fajr' ? FAJR_BODY : alarmBody(alarm.soundId, meaningFor(style.voice)),
    kind,
    task: taskOn(style, kind),
    sound: style.tone === 'custom' && style.custom ? style.custom.uri : style.tone === 'custom' || style.tone === AYAH_TONE ? DEFAULT_STYLE.tone : style.tone,
    fadeSeconds: style.fadeSeconds,
    snoozeMinutes: style.snoozeMinutes,
    vibrate: style.vibrate,
  };
}

/** alarmSpec, with the wake-up ayah turned into a file the alarm can play (falls back to the default tone). */
export async function nativeAlarmSpec(alarm: TahajjudAlarm, style: AlarmStyle) {
  const spec = alarmSpec(alarm, style);
  if (style.tone !== AYAH_TONE) return spec;
  try {
    return { ...spec, sound: await ayahAlarmSound(alarm.soundId, style.voice) };
  } catch {
    return spec;
  }
}

async function schedule(alarm: TahajjudAlarm, style: AlarmStyle = DEFAULT_STYLE): Promise<string | undefined> {
  if (!canSchedule || !alarm.enabled) return undefined;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted && !nativeAlarmReady) return undefined;
  if (nativeAlarmReady && nativeAlarm) {
    // The full-screen alarm. If it can't be set (e.g. alarms not allowed), fall back to a notification.
    try {
      return NATIVE_PREFIX + (await nativeAlarm.schedule(await nativeAlarmSpec(alarm, style)));
    } catch {
      if (!perm.granted) return undefined;
    }
  }
  const sound = ALARM_SOUNDS.find((s) => s.id === alarm.soundId);
  const mins = timeToMinutes(alarm.time);
  const kind = alarm.kind ?? 'tahajjud';
  const task = taskOn(style, kind);
  return Notifications.scheduleNotificationAsync({
    content: {
      title: kind === 'fajr' ? 'Time for Fajr ☀️' : 'Time for Tahajjud 🌙',
      body: task
        ? 'Tap here and finish your wake-up task to stop the alarm.'
        : kind === 'fajr'
          ? 'Prayer is better than sleep. Tap here to count your Fajr wake-up.'
          : `${sound ? `“${sound.title}” · ${sound.note.split(' · ')[0]}. ` : ''}To keep your streak, tap here and press Start Tahajjud when you stand to pray.`,
      sound: true,
      data: { route: task ? `/wake-task?kind=${kind}` : kind === 'fajr' ? '/wake-task?kind=fajr&skip=1' : '/tahajjud?wake=1', soundId: alarm.soundId },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(mins / 60), minute: mins % 60 },
  });
}

/** A night that starts after midnight still counts for the previous evening's date. */
export const nightKey = (d = new Date()) => {
  const n = new Date(d);
  if (n.getHours() < 12) n.setDate(n.getDate() - 1);
  return dayKey(n);
};

/** Sessions can start between Isha and Fajr. */
export function inNightWindow(d = new Date()) {
  const m = d.getHours() * 60 + d.getMinutes();
  const isha = timeToMinutes(PRAYERS.find((p) => p.id === 'isha')!.time);
  const fajr = timeToMinutes(NIGHT.fajr);
  return m >= isha || m < fajr;
}
/** Today's Isha time (PRAYERS follows the calculated times). */
export const ishaTime = () => PRAYERS.find((p) => p.id === 'isha')!.time;

async function scheduleAt(date: Date, title: string, body: string, route: string) {
  return Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true, data: { route } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
  }).catch(() => undefined);
}

/** Plans "Are you up?" nudges after each enabled alarm for the next few nights. */
async function planNudges(s: Stored): Promise<string[]> {
  if (!canSchedule) return [];
  await Promise.all((s.nudgeIds ?? []).map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return [];
  const now = Date.now();
  const ids: string[] = [];
  for (const alarm of s.alarms.filter((a) => a.enabled && (a.kind ?? 'tahajjud') === 'tahajjud')) {
    const mins = timeToMinutes(alarm.time);
    for (let k = 0; k <= NUDGE_NIGHTS; k++) {
      for (const [i, after] of NUDGES_AFTER_MIN.entries()) {
        const at = new Date();
        at.setDate(at.getDate() + k);
        at.setHours(Math.floor(mins / 60), (mins % 60) + after, 0, 0);
        const night = nightKey(at);
        if (at.getTime() <= now || s.nights[night] || s.session?.night === night) continue;
        const id = await scheduleAt(
          at,
          i === 0 ? 'Are you up for Tahajjud? 🌙' : 'There is still time before Fajr',
          i === 0 ? 'Tap here and press Start Tahajjud to keep your streak. Your Lord is calling in the last third.' : 'Two rak’ahs is enough. Tap here and press Start Tahajjud to keep your streak.',
          '/tahajjud?wake=1',
        );
        if (id) ids.push(id);
      }
    }
  }
  return ids;
}

async function unschedule(alarm: TahajjudAlarm) {
  if (alarm.notificationId?.startsWith(NATIVE_PREFIX)) {
    await nativeAlarm?.cancel(alarm.notificationId.slice(NATIVE_PREFIX.length)).catch(() => {});
    return;
  }
  if (canSchedule && alarm.notificationId) await Notifications.cancelScheduledNotificationAsync(alarm.notificationId).catch(() => {});
}

type Value = Stored & {
  addAlarm: (a: Omit<TahajjudAlarm, 'id' | 'enabled'>) => Promise<void>;
  updateAlarm: (id: string, patch: Partial<TahajjudAlarm>) => Promise<void>;
  removeAlarm: (id: string) => Promise<void>;
  /** Sets the wake-up ayah for every alarm, optionally changing the sound style in the same save. */
  setDefaultSound: (id: string, stylePatch?: Partial<AlarmStyle>) => void;
  style: AlarmStyle;
  /** Change how alarms sound; every alarm that is on is set again. */
  setStyle: (patch: Partial<AlarmStyle>) => Promise<void>;
  startSession: () => void;
  addRakahs: (n: number) => void;
  finishSession: () => void;
  cancelSession: () => void;
  expireSession: () => void;
  /** Counts a wake-up from an alarm (after its task, if it has one). */
  recordWake: (kind: AlarmKind, w?: Omit<WakeRecord, 'at'>) => void;
  /** Days in a row you got up for your Fajr alarm. */
  fajrWakeStreak: number;
  tonight: string;
  ready: boolean;
  prayedTonight: number;
  streak: number;
  last7: { key: string; rakahs: number }[];
  canSchedule: boolean;
};

const Ctx = createContext<Value | null>(null);

export function TahajjudProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Stored>(seed);
  /** True once saved data has loaded, so nothing acts on the sample seed. */
  const [ready, setReady] = useState(false);
  // Alarm on/off and the last finished night go to the server for the Ummah tab.
  useReportTahajjud(ready, s.alarms, s.records);

  const save = (next: Stored) => {
    setS(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };
  /** Save, then re-plan the "Are you up?" nudges for the new state. */
  const saveAndPlan = (next: Stored) => {
    save(next);
    planNudges(next).then((nudgeIds) => setS((cur) => {
      const merged = { ...cur, nudgeIds };
      AsyncStorage.setItem(KEY, JSON.stringify(merged)).catch(() => {});
      return merged;
    })).catch(() => {});
  };

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Stored;
        // An alarm only shows as on if the phone really has it scheduled.
        let next: Stored = { ...saved, alarms: saved.alarms.map((a) => ({ ...a, enabled: a.enabled && (!canSchedule || !!a.notificationId) })) };
        // A session from an earlier night that was never finished doesn't carry over.
        if (next.session && next.session.night !== nightKey()) next.session = undefined;
        // Nor does one left untouched for too long: the night doesn't count.
        if (next.session && Date.now() > sessionExpiresAt(next.session)) next = { ...next, session: undefined, expiredNight: next.session.night };
        saveAndPlan(next);
        // On a build with the full-screen alarm, move alarms that were notifications over to it.
        if (nativeAlarmReady && next.alarms.some((a) => a.enabled && !a.notificationId?.startsWith(NATIVE_PREFIX))) {
          const style = next.style ?? DEFAULT_STYLE;
          Promise.all(
            next.alarms.map(async (a) => {
              if (!a.enabled || a.notificationId?.startsWith(NATIVE_PREFIX)) return a;
              await unschedule(a);
              return { ...a, notificationId: await schedule(a, style) };
            }),
          ).then((alarms) => setS((cur) => {
            const merged = { ...cur, alarms };
            AsyncStorage.setItem(KEY, JSON.stringify(merged)).catch(() => {});
            return merged;
          })).catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fajr moves a little every day: keep Fajr alarms at their place before (or after) Fajr.
  useEffect(() => {
    if (!ready) return;
    const fajr = timeToMinutes(NIGHT.fajr);
    const stale = s.alarms.filter((a) => a.kind === 'fajr' && a.fajrOffset != null && a.time !== minutesToTime(fajr + a.fajrOffset));
    if (!stale.length) return;
    (async () => {
      const style = s.style ?? DEFAULT_STYLE;
      const alarms = await Promise.all(
        s.alarms.map(async (a) => {
          if (!stale.includes(a)) return a;
          const next = { ...a, time: minutesToTime(fajr + (a.fajrOffset ?? 0)) };
          if (!a.enabled) return next;
          await unschedule(a);
          return { ...next, notificationId: await schedule(next, style) };
        }),
      );
      setS((cur) => {
        const merged = { ...cur, alarms: alarms.sort((x, y) => x.time.localeCompare(y.time)) };
        AsyncStorage.setItem(KEY, JSON.stringify(merged)).catch(() => {});
        return merged;
      });
    })().catch(() => {});
  }, [ready, NIGHT.fajr]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<Value>(() => {
    const now = new Date();
    const nightDate = new Date(now);
    if (now.getHours() < 12) nightDate.setDate(nightDate.getDate() - 1);
    const tonight = dayKey(nightDate);
    const cancelChecks = (ses?: NightSession) => {
      if (canSchedule) (ses?.checkIds ?? []).forEach((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {}));
    };
    /** "Are you done?" and a last call, counted from the latest tap. */
    const planChecks = async (from: number) => {
      if (!canSchedule) return [];
      const ids = await Promise.all([
        scheduleAt(new Date(from + CHECK_AFTER_MIN * 60_000), 'Are you done praying? 🤲', 'Tap here and press Finish to count tonight for your streak.', '/tahajjud'),
        scheduleAt(new Date(from + LAST_CALL_MIN * 60_000), 'Last call: 5 minutes to confirm', 'Tap here and press Finish, or tonight won’t count and your streak will reset.', '/tahajjud'),
      ]);
      return ids.filter((x): x is string => !!x);
    };

    let streak = 0;
    const c = new Date(nightDate);
    if (!s.nights[dayKey(c)]) c.setDate(c.getDate() - 1);
    while (s.nights[dayKey(c)]) {
      streak++;
      c.setDate(c.getDate() - 1);
    }
    let fajrWakeStreak = 0;
    const f = new Date(now);
    if (!s.wakes?.[dayKey(f)]?.fajr) f.setDate(f.getDate() - 1);
    while (s.wakes?.[dayKey(f)]?.fajr) {
      fajrWakeStreak++;
      f.setDate(f.getDate() - 1);
    }
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(nightDate);
      d.setDate(d.getDate() - (6 - i));
      const key = dayKey(d);
      return { key, rakahs: s.nights[key] ?? 0 };
    });

    return {
      ...s,
      canSchedule,
      ready,
      tonight,
      prayedTonight: s.nights[tonight] ?? 0,
      streak,
      fajrWakeStreak,
      recordWake: (kind, w) => {
        const key = kind === 'fajr' ? dayKey() : tonight;
        save({ ...s, wakes: { ...s.wakes, [key]: { ...s.wakes?.[key], [kind]: { at: Date.now(), ...w } } } });
      },
      last7,
      addAlarm: async (a) => {
        const alarm: TahajjudAlarm = { ...a, id: `a${Date.now()}`, enabled: true };
        alarm.notificationId = await schedule(alarm, s.style);
        saveAndPlan({ ...s, alarms: [...s.alarms, alarm].sort((x, y) => x.time.localeCompare(y.time)) });
      },
      updateAlarm: async (id, patch) => {
        const old = s.alarms.find((a) => a.id === id);
        if (!old) return;
        await unschedule(old);
        const next = { ...old, ...patch };
        next.notificationId = await schedule(next, s.style);
        saveAndPlan({ ...s, alarms: s.alarms.map((a) => (a.id === id ? next : a)).sort((x, y) => x.time.localeCompare(y.time)) });
      },
      removeAlarm: async (id) => {
        const old = s.alarms.find((a) => a.id === id);
        if (old) await unschedule(old);
        saveAndPlan({ ...s, alarms: s.alarms.filter((a) => a.id !== id) });
      },
      // The Sounds tab choice applies to every alarm (one alarm can still differ in the Alarms tab).
      setDefaultSound: async (id, stylePatch) => {
        const style = stylePatch ? { ...(s.style ?? DEFAULT_STYLE), ...stylePatch } : s.style;
        const alarms = await Promise.all(
          s.alarms.map(async (a) => {
            if (a.soundId === id && !stylePatch) return a;
            const next = { ...a, soundId: id };
            if (!a.enabled) return next;
            await unschedule(a);
            return { ...next, notificationId: await schedule(next, style) };
          }),
        );
        save({ ...s, defaultSound: id, style, alarms });
      },
      style: s.style ?? DEFAULT_STYLE,
      setStyle: async (patch) => {
        const style = { ...(s.style ?? DEFAULT_STYLE), ...patch };
        const alarms = await Promise.all(
          s.alarms.map(async (a) => {
            if (!a.enabled) return a;
            await unschedule(a);
            return { ...a, notificationId: await schedule(a, style) };
          }),
        );
        save({ ...s, style, alarms });
      },
      startSession: async () => {
        if (s.session || s.nights[tonight]) return;
        const at = Date.now();
        const session: NightSession = { night: tonight, startedAt: at, lastAt: at, rakahs: 0, checkIds: await planChecks(at) };
        saveAndPlan({ ...s, session, expiredNight: undefined });
      },
      addRakahs: async (n) => {
        if (!s.session) return;
        const at = Date.now();
        cancelChecks(s.session);
        save({ ...s, session: { ...s.session, rakahs: Math.max(0, s.session.rakahs + n), lastAt: at, checkIds: await planChecks(at) } });
      },
      finishSession: () => {
        const ses = s.session;
        if (!ses || ses.rakahs < 2 || Date.now() - ses.startedAt < MIN_SESSION_MIN * 60_000 || Date.now() > sessionExpiresAt(ses)) return;
        cancelChecks(ses);
        saveAndPlan({
          ...s,
          session: undefined,
          nights: { ...s.nights, [ses.night]: ses.rakahs },
          records: { ...s.records, [ses.night]: { startedAt: ses.startedAt, endedAt: Date.now(), rakahs: ses.rakahs } },
        });
      },
      expireSession: () => {
        if (!s.session) return;
        cancelChecks(s.session);
        saveAndPlan({ ...s, session: undefined, expiredNight: s.session.night });
      },
      cancelSession: () => {
        cancelChecks(s.session);
        saveAndPlan({ ...s, session: undefined });
      },
    };
  }, [s, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTahajjud() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTahajjud must be used inside TahajjudProvider');
  return ctx;
}
