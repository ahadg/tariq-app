// Messages tab: conversations with friends (free).
import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { MessagesList } from '@/components/MessagesList';
import { AppHeader, IconButton, Screen } from '@/components/ui';
import { useChatSocket } from '@/server/chatSocket';

export default function MessagesTab() {
  useChatSocket(); // open only while Messages is on screen
  return (
    <Screen>
      <AppHeader
        subtitle="Messages"
        left={<Pressable onPress={() => router.navigate('/profile')}><Avatar name="The Traveler" size={40} /></Pressable>}
        right={<IconButton icon="account-search-outline" onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'nearby' } })} />}
      />
      <MessagesList />
    </Screen>
  );
}
