// Live counts ("1,284 reciting azkar") and anonymous moments from the server.
// No socket here: screens that show them poll GET /live every 2.5 minutes while
// they're focused and the app is in front. Pushes cover the rest.
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { api } from './api';
import { useAccount } from './account';

export type LiveKind = 'prayer' | 'quran' | 'tasbih' | 'azkar' | 'tahajjud';
export type LiveSummary = { counts: Record<LiveKind, number>; moments: { activity: LiveKind; text: string; at: string }[]; at: string };

export const LIVE_POLL_MS = 150_000; // 2.5 minutes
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
function useFocusedInterval(tick: () => void, ms: number, stop?: () => void) {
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

/** Live counts for a screen. Polls only while the screen is focused. */
export function useLiveCounts() {
  const fetch = useLive((s) => s.fetch);
  useFocusedInterval(useCallback(() => void fetch(), [fetch]), LIVE_POLL_MS);
  return useLive((s) => s.data);
}

/** "I'm doing this now", once a minute while on the screen (signed in only),
 *  and active: false when leaving it, so you count in the live numbers. */
export function usePresence(activity: LiveKind) {
  const signedIn = !!useAccount((a) => a.userId);
  const beat = useCallback(() => {
    if (signedIn) api('/live/presence', { method: 'PUT', body: { activity } }).catch(() => {});
  }, [signedIn, activity]);
  const leave = useCallback(() => {
    if (signedIn) api('/live/presence', { method: 'PUT', body: { activity, active: false } }).catch(() => {});
  }, [signedIn, activity]);
  useFocusedInterval(beat, PRESENCE_MS, leave);
}
