import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BAR_HEIGHT, FloatingTabBar, barBottom, type TabIcon } from '@/components/FloatingTabBar';
import { TabBarInset } from '@/components/tabBarInset';
import { useSocial } from '@/data/social';
import { colors } from '@/theme/tokens';
import { useAccount } from '@/server/account';
import { useChat } from '@/server/chat';
import { useFriendRequests } from '@/server/people';
import { useEffect } from 'react';
import { AppState } from 'react-native';

const TABS: { name: string; title: string; icon: TabIcon }[] = [
  { name: 'index', title: 'Home', icon: { outline: 'home-variant-outline', filled: 'home-variant' } },
  { name: 'prayer', title: 'Prayer', icon: { outline: 'clock-outline', filled: 'clock' } },
  { name: 'ummah', title: 'Ummah', icon: { outline: 'account-group-outline', filled: 'account-group' } },
  { name: 'messages', title: 'Messages', icon: { outline: 'message-text-outline', filled: 'message-text' } },
  { name: 'profile', title: 'Me', icon: { outline: 'account-circle-outline', filled: 'account-circle' } },
];
const ICONS = Object.fromEntries(TABS.map((t) => [t.name, t.icon]));

export default function TabsLayout() {
  const { threads } = useSocial();
  const signedIn = !!useAccount((a) => a.userId);
  const liveChats = useChat((c) => c.chats);
  // Signed in: unread counts come from the server (loaded on launch, on return to the app and with each message push).
  const salams = useFriendRequests((r) => r.received.length);
  // Salam requests count too, so a new one shows on the Messages tab.
  const unread = signedIn ? liveChats.reduce((a, c) => a + c.unread, 0) + salams : threads.reduce((a, t) => a + t.unread, 0);
  // Check for salam requests on launch and whenever the app comes back.
  useEffect(() => {
    if (!signedIn) return;
    useFriendRequests.getState().load();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && useFriendRequests.getState().load());
    return () => sub.remove();
  }, [signedIn]);
  const insets = useSafeAreaInsets();
  // Tab screens pad their content so nothing hides under the floating bar.
  const inset = BAR_HEIGHT + barBottom(insets.bottom) + 8;

  return (
    <TabBarInset.Provider value={inset}>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} icons={ICONS} badges={{ messages: unread || undefined }} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.void } }}
      >
        {TABS.map((t) => (
          <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />
        ))}
      </Tabs>
    </TabBarInset.Provider>
  );
}
