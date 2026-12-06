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
import { PRAYERS } from './mock';
import { ALARM_SOUNDS, NIGHT, lastThird, timeToMinutes } from './tahajjud';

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
};

type Stored = {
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
};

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
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

async function schedule(alarm: TahajjudAlarm): Promise<string | undefined> {
  if (!canSchedule || !alarm.enabled) return undefined;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return undefined;
  const sound = ALARM_SOUNDS.find((s) => s.id === alarm.soundId);
  const mins = timeToMinutes(alarm.time);
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Time for Tahajjud 🌙',
      body: sound ? `“${sound.title}” · ${sound.note.split(' · ')[0]}` : 'Your Lord is calling in the last third of the night.',
      sound: true,
      data: { route: '/tahajjud?wake=1', soundId: alarm.soundId },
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
export const ISHA_TIME = PRAYERS.find((p) => p.id === 'isha')!.time;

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
  for (const alarm of s.alarms.filter((a) => a.enabled)) {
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
          i === 0 ? 'If you’re up, tap to start your prayer. Your Lord is calling in the last third.' : 'Two rak’ahs is enough. Tap to start.',
          '/tahajjud?wake=1',
        );
        if (id) ids.push(id);
      }
    }
  }
  return ids;
}

async function unschedule(alarm: TahajjudAlarm) {
  if (canSchedule && alarm.notificationId) await Notifications.cancelScheduledNotificationAsync(alarm.notificationId).catch(() => {});
}

type Value = Stored & {
  addAlarm: (a: Omit<TahajjudAlarm, 'id' | 'enabled'>) => Promise<void>;
  updateAlarm: (id: string, patch: Partial<TahajjudAlarm>) => Promise<void>;
  removeAlarm: (id: string) => Promise<void>;
  setDefaultSound: (id: string) => void;
  startSession: () => void;
  addRakahs: (n: number) => void;
  finishSession: () => void;
  cancelSession: () => void;
  expireSession: () => void;
  tonight: string;
  prayedTonight: number;
  streak: number;
  last7: { key: string; rakahs: number }[];
  canSchedule: boolean;
};

const Ctx = createContext<Value | null>(null);

export function TahajjudProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Stored>(seed);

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
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
        scheduleAt(new Date(from + CHECK_AFTER_MIN * 60_000), 'Are you done praying? 🤲', 'Tap to finish and count tonight’s Tahajjud.', '/tahajjud'),
        scheduleAt(new Date(from + LAST_CALL_MIN * 60_000), 'Last call: 5 minutes to confirm', 'Tonight’s Tahajjud won’t count unless you finish it.', '/tahajjud'),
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
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(nightDate);
      d.setDate(d.getDate() - (6 - i));
      const key = dayKey(d);
      return { key, rakahs: s.nights[key] ?? 0 };
    });

    return {
      ...s,
      canSchedule,
      tonight,
      prayedTonight: s.nights[tonight] ?? 0,
      streak,
      last7,
      addAlarm: async (a) => {
        const alarm: TahajjudAlarm = { ...a, id: `a${Date.now()}`, enabled: true };
        alarm.notificationId = await schedule(alarm);
        saveAndPlan({ ...s, alarms: [...s.alarms, alarm].sort((x, y) => x.time.localeCompare(y.time)) });
      },
      updateAlarm: async (id, patch) => {
        const old = s.alarms.find((a) => a.id === id);
        if (!old) return;
        await unschedule(old);
        const next = { ...old, ...patch };
        next.notificationId = await schedule(next);
        saveAndPlan({ ...s, alarms: s.alarms.map((a) => (a.id === id ? next : a)).sort((x, y) => x.time.localeCompare(y.time)) });
      },
      removeAlarm: async (id) => {
        const old = s.alarms.find((a) => a.id === id);
        if (old) await unschedule(old);
        saveAndPlan({ ...s, alarms: s.alarms.filter((a) => a.id !== id) });
      },
      setDefaultSound: (id) => save({ ...s, defaultSound: id }),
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
  }, [s]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTahajjud() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTahajjud must be used inside TahajjudProvider');
  return ctx;
}
