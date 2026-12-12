export type AlarmSpec = {
  id: string;
  hour: number;
  minute: number;
  title: string;
  body: string;
  /** "tariq_gentle_chime", "tariq_soft_dawn", or a file:// path from importSound */
  sound: string;
  /** Seconds to rise from a whisper to full volume (Android; on iPhone the fade is in the sound file). */
  fadeSeconds: number;
  snoozeMinutes: number;
  vibrate: boolean;
  /** "tahajjud" or "fajr": the words and buttons on the alarm screen. */
  kind: string;
  /** When true the alarm can't simply be stopped: it opens the app for a wake-up task. */
  task: boolean;
};

/** The alarm ringing right now (Android), so the app can open its wake-up task. */
export type RingingAlarm = { id: string; kind: string; task: boolean };

export type AlarmStatus = {
  /** iPhone: AlarmKit allowed. Android: notifications allowed. */
  authorized: boolean;
  /** Android: exact alarms allowed, so the alarm rings on the minute. */
  exactAlarms: boolean;
  /** Android 14+: allowed to show the alarm over the lock screen. */
  fullScreen: boolean;
};

export type SettingsKind = 'exactAlarms' | 'fullScreen' | 'notifications' | 'app';
