// Report and block, through the server. Both work without Tariq+, so nobody
// loses them when a subscription ends.
import { create } from 'zustand';
import { onSignOut } from './account';
import { api } from './api';
import { useServerBuddies } from './buddies';
import { useChat } from './chat';
import { useFriendRequests } from './people';
import { usePosts } from './posts';

export type ReportType = 'user' | 'post' | 'comment' | 'message';
export type BlockedPerson = { id: string; name: string; avatarUrl?: string | null; since: string };

/** What the Report and Block sheet is about. */
export type ModerationTarget = {
  type: ReportType;
  id: string;
  person: { id: string; name: string };
  /** The post a comment is under. */
  postId?: string;
};

type State = {
  target: ModerationTarget | null;
  open: (t: ModerationTarget) => void;
  close: () => void;
  blocked: BlockedPerson[] | null;
  loadBlocked: () => Promise<void>;
  /** Sends the report and hides the post or comment on this phone. */
  report: (t: ModerationTarget, reason: string) => Promise<void>;
  /** Also ends the friendship, the streaks and the chat with them. */
  block: (personId: string) => Promise<void>;
  unblock: (personId: string) => Promise<void>;
};

export const useModeration = create<State>()((set, get) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
  blocked: null,
  loadBlocked: async () => set({ blocked: await api<BlockedPerson[]>('/blocks') }),
  report: async (t, reason) => {
    await api('/reports', { method: 'POST', body: { targetType: t.type, targetId: t.id, reason } });
    if (t.type === 'post') usePosts.getState().hidePost(t.id);
    if (t.type === 'comment' && t.postId) usePosts.getState().hideComment(t.postId, t.id);
  },
  block: async (personId) => {
    await api(`/users/${personId}/block`, { method: 'POST' });
    set({ blocked: null });
    usePosts.getState().hidePerson(personId);
    useChat.getState().forget(personId);
    // Friends, streaks and requests with them are gone on the server.
    useServerBuddies.getState().refresh();
    useServerBuddies.getState().loadRequests();
    useFriendRequests.getState().load();
  },
  unblock: async (personId) => {
    await api(`/users/${personId}/block`, { method: 'DELETE' });
    set({ blocked: get().blocked?.filter((p) => p.id !== personId) ?? null });
  },
}));
onSignOut.push(() => useModeration.setState({ target: null, blocked: null }));
