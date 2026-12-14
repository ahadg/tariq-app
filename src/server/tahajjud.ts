// Tahajjud Station and the server: the app reports whether a Tahajjud alarm is
// on and when you last finished Tahajjud (PUT /tahajjud/status), and the Ummah
// tab reads the community numbers and friends with an alarm set
// (GET /tahajjud/community, polled once a minute while the tab is open).
import { useCallback, useEffect } from 'react';
import { create } from 'zustand';
import type { NightRecord, TahajjudAlarm } from '@/data/TahajjudContext';
import { usePrayerSettings } from '@/data/prayerSettings';
import { api } from './api';
import { useAccount } from './account';
import { LIVE_POLL_MS, useFocusedInterval } from './live';

export type FriendNight = {
  id: string;
  name: string;
  avatarUrl: string | null;
  /** awake: up right now · prayed: finished Tahajjud tonight · alarm: alarm set */
  state: 'awake' | 'prayed' | 'alarm';
  alarmTime: string | null;
};
export type TahajjudCity = { city: string; country: string | null; awake: number; alarms: number };
export type TahajjudCommunity = {
  awakeNow: number;
  alarmsTonight: number;
  prayedLastNight: number;
  cities: TahajjudCity[];
  friends: FriendNight[];
  at: string;
};

type State = { data: TahajjudCommunity | null; fetch: () => Promise<void> };

let inflight: Promise<void> | null = null;

export const useTahajjudCommunity = create<State>()((set) => ({
  data: null,
  fetch: () => {
    inflight ??= api<TahajjudCommunity>('/tahajjud/community')
      .then((data) => set({ data }))
      .catch(() => {}) // offline or no server: keep the last numbers
      .finally(() => (inflight = null));
    return inflight;
  },
}));

/** The Ummah tab's numbers: fetched when the tab shows, then once a minute. Signed in only. */
export function useCommunityStats() {
  const signedIn = !!useAccount((a) => a.userId);
  const fetch = useTahajjudCommunity((s) => s.fetch);
  useFocusedInterval(useCallback(() => void (signedIn && fetch()), [signedIn, fetch]), LIVE_POLL_MS);
  const data = useTahajjudCommunity((s) => s.data);
  return signedIn ? data : null;
}

let lastSent = '';

/** Tells the server about your alarms and last night, whenever they change and
 *  once each time the app starts (alarms repeat daily, so that keeps them counted). */
export function useReportTahajjud(ready: boolean, alarms: TahajjudAlarm[], records: Record<string, NightRecord> | undefined) {
  const userId = useAccount((a) => a.userId);
  const place = usePrayerSettings((s) => s.place);
  const alarmTime =
    alarms
      .filter((a) => a.enabled && (a.kind ?? 'tahajjud') === 'tahajjud')
      .map((a) => a.time)
      .sort()[0] ?? null;
  const lastEnd = Math.max(0, ...Object.values(records ?? {}).map((r) => r.endedAt));
  const prayedAt = lastEnd ? new Date(lastEnd).toISOString() : undefined;
  const city = place && place.source !== 'timezone' ? place.name : undefined;
  const country = city ? place?.cc : undefined;

  useEffect(() => {
    if (!ready || !userId) return;
    const body = { alarmTime, prayedAt, city, country };
    const sig = `${userId}|${JSON.stringify(body)}`;
    if (sig === lastSent) return;
    lastSent = sig;
    api('/tahajjud/status', { method: 'PUT', body }).catch(() => {
      lastSent = ''; // try again on the next change or launch
    });
  }, [ready, userId, alarmTime, prayedAt, city, country]);
}
