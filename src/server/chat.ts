// Chats with friends through the server. Sending and reading history go over
// REST; live updates arrive on the socket (see chatSocket.ts), which is only
// open while Messages or a chat is on screen.
import { create } from 'zustand';
import { onSignOut } from './account';
import { api } from './api';

export type ChatMessage = { id: string; from: 'me' | 'them'; text: string; createdAt: string };
export type ChatSummary = { friend: { id: string; name: string; avatarUrl?: string | null; online: boolean }; lastMessage: ChatMessage | null; unread: number };

type State = {
  chats: ChatSummary[];
  messages: Record<string, ChatMessage[]>;
  /** when each friend last read your messages (from the "read" event) */
  seenAt: Record<string, string>;
  /** the chat on screen, so its new messages don't count as unread */
  openFriendId: string | null;
  error: string | null;
};
type Actions = {
  loadChats: () => Promise<void>;
  loadMessages: (friendId: string) => Promise<void>;
  send: (friendId: string, text: string) => Promise<void>;
  markRead: (friendId: string) => Promise<void>;
  setOpen: (friendId: string | null) => void;
  /** socket "message" event */
  received: (friendId: string, m: ChatMessage) => void;
  /** socket "read" event */
  seen: (friendId: string, at: string) => void;
  /** Drops a chat from this phone (after blocking them). */
  forget: (friendId: string) => void;
  clear: () => void;
};

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));
const addUnique = (list: ChatMessage[] = [], m: ChatMessage) => (list.some((x) => x.id === m.id) ? list : [...list, m]);

export const useChat = create<State & Actions>()((set, get) => ({
  chats: [],
  messages: {},
  seenAt: {},
  openFriendId: null,
  error: null,
  loadChats: async () => {
    try {
      set({ chats: await api<ChatSummary[]>('/chats'), error: null });
    } catch (e) {
      set({ error: msg(e) });
    }
  },
  loadMessages: async (friendId) => {
    try {
      const list = await api<ChatMessage[]>(`/chats/${friendId}/messages?limit=50`);
      set({ messages: { ...get().messages, [friendId]: list }, error: null });
    } catch (e) {
      set({ error: msg(e) });
    }
  },
  send: async (friendId, text) => {
    const m = await api<ChatMessage>(`/chats/${friendId}/messages`, { method: 'POST', body: { text } });
    get().received(friendId, m); // the socket echo is ignored by id
  },
  markRead: async (friendId) => {
    set({ chats: get().chats.map((c) => (c.friend.id === friendId ? { ...c, unread: 0 } : c)) });
    await api(`/chats/${friendId}/read`, { method: 'POST' }).catch(() => {});
  },
  setOpen: (openFriendId) => set({ openFriendId }),
  received: (friendId, m) => {
    const { chats, messages, openFriendId } = get();
    const known = chats.some((c) => c.friend.id === friendId);
    set({
      messages: { ...messages, [friendId]: addUnique(messages[friendId], m) },
      chats: known
        ? chats
            .map((c) => (c.friend.id === friendId ? { ...c, lastMessage: m, unread: c.unread + (m.from === 'them' && openFriendId !== friendId ? 1 : 0) } : c))
            .sort((a, b) => +new Date(b.lastMessage?.createdAt ?? 0) - +new Date(a.lastMessage?.createdAt ?? 0))
        : chats,
    });
    if (!known) get().loadChats(); // a first message from someone: fetch their name
    if (m.from === 'them' && openFriendId === friendId) get().markRead(friendId);
  },
  seen: (friendId, at) => set({ seenAt: { ...get().seenAt, [friendId]: at } }),
  forget: (friendId) => {
    const { [friendId]: _gone, ...messages } = get().messages;
    set({ messages, chats: get().chats.filter((c) => c.friend.id !== friendId) });
  },
  clear: () => set({ chats: [], messages: {}, seenAt: {}, openFriendId: null, error: null }),
}));

onSignOut.push(() => useChat.getState().clear());
