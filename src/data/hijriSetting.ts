// The Hijri date shift for the local moon sighting, used everywhere in the app.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { hijriCalendar, type HijriOffset } from '@/lib/hijri';

type State = { offset: HijriOffset; set: (offset: HijriOffset) => void };

export const useHijriSetting = create<State>()(
  persist((set) => ({ offset: 0, set: (offset) => set({ offset }) }), {
    name: 'tariq.hijri.v1',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ offset }) => ({ offset }),
  }),
);

/** The Hijri calendar with the person's shift. */
export function useHijri() {
  const offset = useHijriSetting((s) => s.offset);
  return useMemo(() => hijriCalendar(offset), [offset]);
}
