// Friend streaks from the server: streak requests, buddies and their shared
// deeds, done marks and reminder settings. Plus only, on both sides.
import { create } from 'zustand';
import type { StreakDeed } from '@/data/buddyStreaks';
import { api } from './api';

export type ServerDeed = { deed: StreakDeed; current: number; best: number; meToday: boolean; friendToday: boolean };
export type ServerBuddy = { id: string; friend: { id: string; name: string; avatarUrl?: string | null }; deeds: ServerDeed[] };
export type Invite = { code: string; deeds: StreakDeed[]; expiresAt: string };
/** "Keep a streak with me" on these deeds. */
export type StreakRequest = { id: string; deeds: StreakDeed[]; createdAt: string; person: { id: string; name: string; avatarUrl?: string | null } };
export type ServerNotificationSettings = { friendDone: boolean; atRisk: boolean; atRiskTime: string; morning: boolean; morningTime: string; sound: boolean; shareMode: 'ask' | 'auto' };

type State = {
  today: string | null;
  buddies: ServerBuddy[];
  loading: boolean;
  error: string | null;
  /** "deed:day" already sent this session, so a deed is sent once a day */
  sent: Record<string, boolean>;
  requests: { received: StreakRequest[]; sent: StreakRequest[] };
};
type Actions = {
  refresh: () => Promise<void>;
  invite: (deeds: StreakDeed[]) => Promise<Invite>;
  accept: (code: string) => Promise<ServerBuddy>;
  loadRequests: () => Promise<void>;
  /** Asks a friend to keep streaks on these deeds. 'started' when they had already asked you. */
  requestStreak: (friendId: string, deeds: StreakDeed[]) => Promise<'sent' | 'started'>;
  acceptRequest: (id: string) => Promise<ServerBuddy>;
  removeRequest: (id: string) => Promise<void>;
  setDeeds: (id: string, deeds: StreakDeed[]) => Promise<void>;
  remove: (id: string) => Promise<void>;
  mark: (deed: StreakDeed, day: string, done?: boolean) => Promise<void>;
  clear: () => void;
};

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

export const useServerBuddies = create<State & Actions>()((set, get) => ({
  today: null,
  buddies: [],
  loading: false,
  error: null,
  sent: {},
  requests: { received: [], sent: [] },
  loadRequests: async () => {
    const r = await api<{ received: StreakRequest[]; sent: StreakRequest[] }>('/buddies/requests').catch(() => null);
    if (r) set({ requests: r });
  },
  requestStreak: async (friendId, deeds) => {
    const r = await api<{ status: 'sent' | 'started' }>('/buddies/requests', { method: 'POST', body: { friendId, deeds } });
    await Promise.all([get().loadRequests(), r.status === 'started' ? get().refresh() : null]);
    return r.status;
  },
  acceptRequest: async (id) => {
    const b = await api<ServerBuddy>(`/buddies/requests/${id}/accept`, { method: 'POST' });
    await Promise.all([get().loadRequests(), get().refresh()]);
    return b;
  },
  removeRequest: async (id) => {
    await api(`/buddies/requests/${id}`, { method: 'DELETE' });
    const { received, sent } = get().requests;
    set({ requests: { received: received.filter((r) => r.id !== id), sent: sent.filter((r) => r.id !== id) } });
  },
  refresh: async () => {
    set({ loading: true });
    try {
      const r = await api<{ today: string; buddies: ServerBuddy[] }>('/buddies');
      set({ today: r.today, buddies: r.buddies, error: null });
    } catch (e) {
      set({ error: msg(e) });
    } finally {
      set({ loading: false });
    }
  },
  invite: (deeds) => api<Invite>('/buddies/invites', { method: 'POST', body: { deeds } }),
  accept: async (code) => {
    const b = await api<ServerBuddy>(`/buddies/invites/${encodeURIComponent(code.trim().toUpperCase())}/accept`, { method: 'POST' });
    await get().refresh();
    return b;
  },
  setDeeds: async (id, deeds) => {
    await api(`/buddies/${id}`, { method: 'PATCH', body: { deeds } });
    await get().refresh();
  },
  remove: async (id) => {
    await api(`/buddies/${id}`, { method: 'DELETE' });
    set({ buddies: get().buddies.filter((b) => b.id !== id) });
  },
  mark: async (deed, day, done = true) => {
    const key = `${deed}:${day}:${done}`;
    if (get().sent[key]) return;
    set({ sent: { ...get().sent, [key]: true } });
    try {
      await api('/deeds', { method: 'PUT', body: { deed, done, day } });
      await get().refresh();
    } catch (e) {
      set({ sent: { ...get().sent, [key]: false }, error: msg(e) }); // try again next time
    }
  },
  clear: () => set({ today: null, buddies: [], error: null, sent: {}, requests: { received: [], sent: [] } }),
}));

export const saveNotificationSettings = (s: Partial<ServerNotificationSettings>) => api('/me/notifications', { method: 'PUT', body: s });
export const sendTestPush = (kind: 'friendDone' | 'atRisk' | 'morning') => api<{ sent?: boolean }>('/me/notifications/test', { method: 'POST', body: { kind } });
