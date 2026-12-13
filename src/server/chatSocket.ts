// The chat socket. It's open only while Messages or a chat is on screen, and
// closes when the app goes to the background; pushes cover everything else.
// Reconnecting on a bad network uses socket.io's own backoff (2 s growing to
// 30 s, with jitter), never a tight loop of our own.
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { api, apiBase, loadTokens } from './api';
import { onSignOut, useAccount } from './account';
import { useServerBuddies } from './buddies';
import { useChat, type ChatMessage } from './chat';
import { useFriendRequests } from './people';

let socket: Socket | null = null;
let users = 0; // screens on show that want the socket
let lastAuthRetry = 0;

function open() {
  if (socket || AppState.currentState !== 'active' || !useAccount.getState().userId) return;
  const s = io(apiBase(), {
    path: '/ws',
    transports: ['websocket'],
    // Read the token on every (re)connect, so a refreshed one is used.
    auth: (cb) => void loadTokens().then((t) => cb({ token: t?.accessToken ?? '' })),
    reconnection: true,
    reconnectionDelay: 2_000,
    reconnectionDelayMax: 30_000,
    randomizationFactor: 0.5,
  });
  s.on('message', (e: { friendId: string; message: ChatMessage }) => useChat.getState().received(e.friendId, e.message));
  s.on('read', (e: { friendId: string; at: string }) => useChat.getState().seen(e.friendId, e.at));
  // Someone sent you salam, or a salam was accepted: refresh requests and friends.
  s.on('salam', () => useFriendRequests.getState().load());
  // A friend asked to keep a streak, or accepted yours.
  s.on('streakRequest', () => useServerBuddies.getState().loadRequests());
  s.on('streakAccepted', () => {
    useServerBuddies.getState().loadRequests();
    useServerBuddies.getState().refresh();
  });
  s.on('friendAccepted', () => {
    useFriendRequests.getState().load();
    useServerBuddies.getState().loadRequests();
    useServerBuddies.getState().refresh();
    useChat.getState().loadChats();
  });
  // Catch up on anything that arrived while the socket was closed.
  s.on('connect', () => {
    const chat = useChat.getState();
    chat.loadChats();
    if (chat.openFriendId) chat.loadMessages(chat.openFriendId);
    useFriendRequests.getState().load();
  });
  // The server closes the socket when the access token has expired. Any REST
  // call refreshes it; then try once more, at most once a minute.
  s.on('error', (e: { code?: string }) => {
    if (e?.code !== 'UNAUTHORIZED' || Date.now() - lastAuthRetry < 60_000) return;
    lastAuthRetry = Date.now();
    api('/me')
      .then(() => socket === s && s.connect())
      .catch(() => {});
  });
  socket = s;
}

function close() {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = null;
}

AppState.addEventListener('change', (st) => {
  if (st === 'active') {
    if (users > 0) open();
  } else close(); // background: no socket, pushes take over
});
onSignOut.push(close);

/** Keeps the chat socket open while the calling screen is focused. */
export function useChatSocket() {
  const signedIn = !!useAccount((a) => a.userId);
  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      users++;
      useChat.getState().loadChats();
      open();
      return () => {
        users--;
        // Moving from Messages into a chat hands over without a reconnect.
        setTimeout(() => users === 0 && close(), 3_000);
      };
    }, [signedIn]),
  );
}
