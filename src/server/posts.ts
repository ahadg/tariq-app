// Daily posts through the server: the feed (friends or the whole Ummah),
// posting, reactions and comments. Tariq+ only, like the rest of the community.
import { create } from 'zustand';
import { onSignOut } from './account';
import { api } from './api';

export type PostKind = 'reflection' | 'dua' | 'milestone';
export type ReactionKind = 'ameen' | 'jazak' | 'mashallah';
export type FeedScope = 'ummah' | 'friends';
export type ServerPost = {
  id: string;
  author: { id: string; name: string; avatarUrl?: string | null };
  kind: PostKind;
  text: string;
  visibility: FeedScope;
  createdAt: string;
  reactions: Record<ReactionKind, number>;
  myReactions: ReactionKind[];
  comments: number;
  mine: boolean;
};
export type ServerComment = { id: string; author: { id: string; name: string; avatarUrl?: string | null }; text: string; createdAt: string; mine: boolean };

type State = {
  scope: FeedScope;
  posts: ServerPost[];
  loading: boolean;
  error: unknown;
  comments: Record<string, ServerComment[]>;
  setScope: (s: FeedScope) => void;
  load: () => Promise<void>;
  create: (kind: PostKind, text: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  react: (id: string, kind: ReactionKind) => Promise<void>;
  loadComments: (postId: string) => Promise<void>;
  comment: (postId: string, text: string) => Promise<void>;
  removeComment: (postId: string, commentId: string) => Promise<void>;
  /** Local only: after a report or a block. */
  hidePost: (id: string) => void;
  hideComment: (postId: string, commentId: string) => void;
  hidePerson: (personId: string) => void;
  clear: () => void;
};

const replace = (posts: ServerPost[], p: ServerPost) => posts.map((x) => (x.id === p.id ? p : x));

export const usePosts = create<State>()((set, get) => ({
  scope: 'ummah',
  posts: [],
  loading: false,
  error: null,
  comments: {},
  setScope: (scope) => {
    set({ scope, posts: [] });
    get().load();
  },
  load: async () => {
    set({ loading: true });
    try {
      const { posts } = await api<{ posts: ServerPost[] }>(`/posts?scope=${get().scope}&limit=30`);
      set({ posts, error: null });
    } catch (e) {
      set({ error: e });
    } finally {
      set({ loading: false });
    }
  },
  create: async (kind, text) => {
    // "Share with the Ummah": everyone sees it. Friends see it in both feeds.
    const p = await api<ServerPost>('/posts', { method: 'POST', body: { kind, text, visibility: 'ummah' } });
    set({ posts: [p, ...get().posts] });
  },
  remove: async (id) => {
    await api(`/posts/${id}`, { method: 'DELETE' });
    set({ posts: get().posts.filter((p) => p.id !== id) });
  },
  react: async (id, kind) => {
    // Show the tap at once, then take the server's counts.
    const before = get().posts;
    set({
      posts: before.map((p) => {
        if (p.id !== id) return p;
        const on = p.myReactions.includes(kind);
        return { ...p, myReactions: on ? p.myReactions.filter((k) => k !== kind) : [...p.myReactions, kind], reactions: { ...p.reactions, [kind]: p.reactions[kind] + (on ? -1 : 1) } };
      }),
    });
    try {
      const p = await api<ServerPost>(`/posts/${id}/reactions`, { method: 'POST', body: { kind } });
      set({ posts: replace(get().posts, p) });
    } catch (e) {
      set({ posts: before });
      throw e;
    }
  },
  loadComments: async (postId) => {
    const list = await api<ServerComment[]>(`/posts/${postId}/comments`);
    set({ comments: { ...get().comments, [postId]: list } });
  },
  comment: async (postId, text) => {
    const c = await api<ServerComment>(`/posts/${postId}/comments`, { method: 'POST', body: { text } });
    set({
      comments: { ...get().comments, [postId]: [...(get().comments[postId] ?? []), c] },
      posts: get().posts.map((p) => (p.id === postId ? { ...p, comments: p.comments + 1 } : p)),
    });
  },
  removeComment: async (postId, commentId) => {
    await api(`/comments/${commentId}`, { method: 'DELETE' });
    set({
      comments: { ...get().comments, [postId]: (get().comments[postId] ?? []).filter((c) => c.id !== commentId) },
      posts: get().posts.map((p) => (p.id === postId ? { ...p, comments: Math.max(0, p.comments - 1) } : p)),
    });
  },
  hidePost: (id) => set({ posts: get().posts.filter((p) => p.id !== id) }),
  hideComment: (postId, commentId) => set({ comments: { ...get().comments, [postId]: (get().comments[postId] ?? []).filter((c) => c.id !== commentId) } }),
  hidePerson: (personId) =>
    set({
      posts: get().posts.filter((p) => p.author.id !== personId),
      comments: Object.fromEntries(Object.entries(get().comments).map(([k, list]) => [k, list.filter((c) => c.author.id !== personId)])),
    }),
  clear: () => set({ posts: [], comments: {}, error: null }),
}));
onSignOut.push(() => usePosts.getState().clear());

/** "25m", "3h", "2d" */
export function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}
