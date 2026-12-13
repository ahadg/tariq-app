// One unread number for the Home bell and the Messages tab: unread chat messages
// plus salam (friend) and streak requests waiting for you, all from the server.
// Signed out there is nothing real to count, so it is 0 and no badge shows.
import { useAccount } from './account';
import { useServerBuddies } from './buddies';
import { useChat } from './chat';
import { useFriendRequests } from './people';

export function useUnreadCount() {
  const signedIn = !!useAccount((a) => a.userId);
  const chats = useChat((c) => c.chats.reduce((n, x) => n + x.unread, 0));
  const salams = useFriendRequests((r) => r.received.length);
  const streakAsks = useServerBuddies((b) => b.requests.received.length);
  return signedIn ? chats + salams + streakAsks : 0;
}
