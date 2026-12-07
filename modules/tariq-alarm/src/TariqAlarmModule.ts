import { NativeModule, requireOptionalNativeModule } from 'expo';
import type { AlarmSpec, AlarmStatus, SettingsKind } from './TariqAlarm.types';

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
}

/** Null in Expo Go and on the web, where the native alarm isn't built in. */
export default requireOptionalNativeModule<TariqAlarmModule>('TariqAlarm');
