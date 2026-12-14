// Live counts ("1,284 reciting azkar") and anonymous moments from the server.
// No socket here: screens that show them fetch GET /live when they come into view
// and once a minute while they're focused and the app is in front.
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { api } from './api';
import { useAccount } from './account';

export type LiveKind = 'prayer' | 'quran' | 'tasbih' | 'azkar' | 'tahajjud';
export type LiveSummary = { counts: Record<LiveKind, number>; moments: { activity: LiveKind; text: string; at: string }[]; at: string };

export const LIVE_POLL_MS = 60_000; // once a minute
const PRESENCE_MS = 60_000; // the server counts you for 3 minutes after each beat

type State = { data: LiveSummary | null; fetchedAt: number; fetch: (force?: boolean) => Promise<void> };

let inflight: Promise<void> | null = null;

export const useLive = create<State>()((set, get) => ({
  data: null,
  fetchedAt: 0,
  fetch: (force) => {
    if (!force && Date.now() - get().fetchedAt < LIVE_POLL_MS - 5_000) return Promise.resolve();
    inflight ??= api<LiveSummary>('/live', { auth: false })
      .then((data) => set({ data, fetchedAt: Date.now() }))
      .catch(() => set({ fetchedAt: Date.now() })) // offline or no server: keep the last numbers (or the sample)
      .finally(() => (inflight = null));
    return inflight;
  },
}));

/** Runs `tick` now and every `ms` while this screen is focused and the app is active. */
export function useFocusedInterval(tick: () => void, ms: number, stop?: () => void) {
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setInterval> | null = null;
      const start = () => {
        if (timer) return;
        tick();
        timer = setInterval(tick, ms);
      };
      const pause = () => {
        if (timer) clearInterval(timer);
        timer = null;
        stop?.();
      };
      if (AppState.currentState === 'active') start();
      const sub = AppState.addEventListener('change', (s) => (s === 'active' ? start() : pause()));
      return () => {
        sub.remove();
        pause();
      };
    }, [tick, ms, stop]),
  );
}

/** Live counts for a screen. Fetches fresh numbers as soon as the screen comes
 *  into view (e.g. back on Home after a tasbih), then polls while it stays focused. */
export function useLiveCounts() {
  const fetch = useLive((s) => s.fetch);
  useFocusedInterval(useCallback(() => void fetch(true), [fetch]), LIVE_POLL_MS);
  return useLive((s) => s.data);
}

/** "I'm doing this now": +1 on the server when the screen opens, a beat once a
 *  minute while it stays open, and -1 (active: false) when leaving it or when the
 *  app goes to the background. Signed in only. `enabled` lets a screen count you
 *  only part of the time (Tahajjud: while a session is running). */
export function usePresence(activity: LiveKind, enabled = true) {
  const on = !!useAccount((a) => a.userId) && enabled;
  const beat = useCallback(() => {
    if (on) api('/live/presence', { method: 'PUT', body: { activity } }).catch(() => {});
  }, [on, activity]);
  const leave = useCallback(() => {
    if (on) api('/live/presence', { method: 'PUT', body: { activity, active: false } }).catch(() => {});
  }, [on, activity]);
  useFocusedInterval(beat, PRESENCE_MS, leave);
}
