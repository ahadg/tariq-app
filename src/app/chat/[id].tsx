// 1:1 chat with a friend, through the server.
import { useLocalSearchParams } from 'expo-router';
import { LiveChat } from '@/components/LiveChat';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LiveChat friendId={id} />;
}
