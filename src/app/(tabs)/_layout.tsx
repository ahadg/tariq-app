import { Tabs } from 'expo-router/js-tabs';
import { Icon, type IconName } from '@/components/ui';
import { useSocial } from '@/data/social';
import { colors, fonts } from '@/theme/tokens';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-variant-outline' },
  { name: 'prayer', title: 'Prayer', icon: 'clock-outline' },
  { name: 'ummah', title: 'Ummah', icon: 'account-group-outline' },
  { name: 'messages', title: 'Messages', icon: 'message-text-outline' },
  { name: 'profile', title: 'Me', icon: 'account-circle-outline' },
];

export default function TabsLayout() {
  const { threads } = useSocial();
  const unread = threads.reduce((a, t) => a + t.unread, 0);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: {
          backgroundColor: 'rgba(7, 11, 20, 0.96)',
          borderTopColor: colors.glassStroke,
        },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarBadgeStyle: { backgroundColor: colors.ember, fontSize: 10 },
        sceneStyle: { backgroundColor: colors.void },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color }) => <Icon name={t.icon} size={22} color={color as string} />,
            tabBarBadge: t.name === 'messages' && unread ? unread : undefined,
          }}
        />
      ))}
    </Tabs>
  );
}
