// How clock times are shown: 24-hour (05:12, the default) or 12-hour (5:12 AM).
// Times are still stored as "HH:MM" everywhere; only what is shown changes.
// Use fmtTime() for a one-off label, or useFmtTime() in a component so it
// updates as soon as the setting changes.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type State = { h12: boolean; setH12: (h12: boolean) => void };

export const useClockFormat = create<State>()(
  persist((set) => ({ h12: false, setH12: (h12) => set({ h12 }) }), {
    name: 'tariq.clockFormat.v1',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ setH12: _s, ...rest }) => rest,
  }),
);

const pad = (n: number) => String(n).padStart(2, '0');

/** Minutes after midnight → "5:12 AM" (or "05:12"). */
export function fmtMinutes(min: number, h12 = useClockFormat.getState().h12) {
  if (!Number.isFinite(min)) return '--:--';
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (!h12) return `${pad(h)}:${pad(mm)}`;
  return `${h % 12 || 12}:${pad(mm)} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "HH:MM" → "5:12 AM" (or "05:12"). Anything that isn't a time is returned as it is. */
export function fmtTime(hhmm: string | undefined, h12 = useClockFormat.getState().h12) {
  if (!hhmm) return '';
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return hhmm;
  return fmtMinutes(Number(m[1]) * 60 + Number(m[2]), h12);
}

/** A Date's clock time. */
export const fmtDate = (d: Date, h12 = useClockFormat.getState().h12) => fmtMinutes(d.getHours() * 60 + d.getMinutes(), h12);

/** The formatters, re-rendering the component when the setting changes. */
export function useFmtTime() {
  const h12 = useClockFormat((s) => s.h12);
  return {
    h12,
    fmtTime: (hhmm: string | undefined) => fmtTime(hhmm, h12),
    fmtMinutes: (min: number) => fmtMinutes(min, h12),
    fmtDate: (d: Date) => fmtDate(d, h12),
  };
}
