// The sound of Tariq's reminders, chosen in Me. The Adhan and the wake-up alarms have their own.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { getInfoAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type NotificationSoundId = 'chime' | 'warm' | 'bright' | 'tap' | 'phone';

/**
 * `file` is the sound inside the native app (plugins/with-notification-sounds), so a new one
 * needs a new build. `preview` plays in the app. All made by scripts/make-reminder-sounds.py.
 */
export const NOTIFICATION_SOUNDS: { id: NotificationSoundId; title: string; note: string; file?: string; preview?: number }[] = [
  { id: 'chime', title: 'Tariq chime', note: 'Four soft bells, rising', file: 'tariq_chime.wav', preview: require('../../assets/sounds/tariq_chime.wav') },
  { id: 'warm', title: 'Warm bells', note: 'Three low, slow bells', file: 'tariq_warm.wav', preview: require('../../assets/sounds/tariq_warm.wav') },
  { id: 'bright', title: 'Bright bells', note: 'Three light, high bells', file: 'tariq_bright.wav', preview: require('../../assets/sounds/tariq_bright.wav') },
  { id: 'tap', title: 'Soft tap', note: 'Two short notes', file: 'tariq_tap.wav', preview: require('../../assets/sounds/tariq_tap.wav') },
  { id: 'phone', title: 'Phone’s own sound', note: 'The one your phone uses for other apps' },
];

type State = {
  sound: NotificationSoundId;
  /** The sound the planned reminders have now (see lib/reminderSound). */
  applied?: string;
  set: (sound: NotificationSoundId) => void;
};

export const useNotificationSound = create<State>()(
  persist((set) => ({ sound: 'chime', set: (sound) => set({ sound }) }), {
    name: 'tariq.notificationSound.v1',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ sound, applied }) => ({ sound, applied }),
  }),
);

const soundById = (id: NotificationSoundId) => NOTIFICATION_SOUNDS.find((s) => s.id === id) ?? NOTIFICATION_SOUNDS[0];
export const useChosenSound = () => soundById(useNotificationSound((s) => s.sound));

const inBuild = new Map<string, Promise<boolean>>();
/** Whether this native build has the sound: a build from before it was added doesn't, until the app is rebuilt. */
function hasSound(file: string) {
  let found = inBuild.get(file);
  if (!found) {
    found = (async () => {
      if (Platform.OS === 'ios') return new File(Paths.bundle, file).exists;
      // Without a scheme, Android looks the name up in res/raw.
      if (Platform.OS === 'android') return (await getInfoAsync(file.replace(/\.\w+$/, ''))).exists;
      return true;
    })().catch(() => false);
    inBuild.set(file, found);
  }
  return found;
}

/** The sound to use now: the chosen one, once the saved choice has loaded, or the phone's own if this build doesn't have it. */
export async function chosenSound() {
  if (!useNotificationSound.persist.hasHydrated()) await new Promise<void>((ok) => { const off = useNotificationSound.persist.onFinishHydration(() => { off(); ok(); }); });
  return usable(useNotificationSound.getState().sound);
}

export async function usable(id: NotificationSoundId) {
  const s = soundById(id);
  return s.file && !(await hasSound(s.file)) ? soundById('phone') : s;
}
