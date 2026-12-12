// The full-screen Tahajjud alarm (modules/tariq-alarm): a real alarm on Android,
// and AlarmKit on iOS 26 and newer. In Expo Go, on the web and on older iPhones
// it isn't there, and Tahajjud alarms fall back to notifications.
import { Platform } from 'react-native';
import NativeAlarm, { type AlarmSpec, type AlarmStatus, type RingingAlarm, type SettingsKind } from '../../modules/tariq-alarm/src';

export type { AlarmSpec, AlarmStatus, RingingAlarm, SettingsKind };

export const nativeAlarm = NativeAlarm;
export const nativeAlarmReady = Platform.OS !== 'web' && !!NativeAlarm?.isAvailable();

/** Alarm sounds made for Tariq: each starts as a whisper and rises over about 20 seconds. */
export const ALARM_TONES = [
  { id: 'tariq_gentle_chime', title: 'Gentle chime', note: 'Soft bells that rise slowly', file: require('../../modules/tariq-alarm/ios/Sounds/tariq_gentle_chime.wav') },
  { id: 'tariq_soft_dawn', title: 'Soft dawn', note: 'A warm, breathing chord', file: require('../../modules/tariq-alarm/ios/Sounds/tariq_soft_dawn.wav') },
] as const;

/** Marks an alarm id as a native alarm rather than a notification. */
export const NATIVE_PREFIX = 'native:';
