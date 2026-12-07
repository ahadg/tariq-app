// TEMPORARY test mode for trying features on a phone (e.g. ring the Tahajjud
// alarm on demand). Only shown in development builds. Remove before release.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const useTestMode = create<{ on: boolean; set: (on: boolean) => void }>()(
  persist((set) => ({ on: false, set: (on) => set({ on }) }), { name: 'tariq.testMode.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ on }) => ({ on }) }),
);
