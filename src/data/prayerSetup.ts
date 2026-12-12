// Prayer setup: whether the first-time Prayer setup was finished or skipped.
// All the real choices live where the app already reads them (prayerSettings for
// place, method and Adhan; TahajjudContext for alarms and the wake-up task).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type State = { done: boolean; setDone: (done: boolean) => void };

export const usePrayerSetup = create<State>()(
  persist((set) => ({ done: false, setDone: (done) => set({ done }) }), {
    name: 'tariq.prayerSetup.v1',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ setDone: _s, ...rest }) => rest,
  }),
);
