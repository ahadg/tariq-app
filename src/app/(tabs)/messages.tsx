// Messages tab: conversations with friends (free).
import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { MessagesList } from '@/components/MessagesList';
import { AppHeader, IconButton, Screen } from '@/components/ui';

export default function MessagesTab() {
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
