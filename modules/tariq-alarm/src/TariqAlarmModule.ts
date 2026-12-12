import { NativeModule, requireOptionalNativeModule } from 'expo';
import type { AlarmSpec, AlarmStatus, RingingAlarm, SettingsKind } from './TariqAlarm.types';

declare class TariqAlarmModule extends NativeModule {
  isAvailable(): boolean;
  getStatus(): Promise<AlarmStatus>;
  requestAuthorization?(): Promise<boolean>;
  openSettings(kind: SettingsKind): void;
  schedule(spec: AlarmSpec): Promise<string>;
  cancel(id: string): Promise<void>;
  importSound(uri: string, name: string): Promise<string>;
  consumeLaunchAction(): string | null;
  test(spec: AlarmSpec, seconds: number): Promise<void>;
  /** The wake-up task is done: stop the ringing alarm, and on iPhone cancel its backup alarm. */
  stopRinging?(): Promise<void>;
  /** Android: ring quietly for this many seconds while the task is being done, then rise again. */
  quiet?(seconds: number): void;
  /** Android: the alarm ringing right now, if any. */
  ringing?(): RingingAlarm | null;
}

/** Null in Expo Go and on the web, where the native alarm isn't built in. */
export default requireOptionalNativeModule<TariqAlarmModule>('TariqAlarm');
