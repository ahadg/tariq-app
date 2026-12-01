import { Tabs } from 'expo-router/js-tabs';
import { Icon, type IconName } from '@/components/ui';
import { colors, fonts } from '@/theme/tokens';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Tariq', icon: 'compass-outline' },
  { name: 'prayer', title: 'Prayer', icon: 'clock-outline' },
  { name: 'tasbih', title: 'Tasbih', icon: 'fingerprint' },
  { name: 'jannah', title: 'Jannah', icon: 'mosque' },
  { name: 'profile', title: 'Profile', icon: 'account-outline' },
];

export default function TabsLayout() {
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
        sceneStyle: { backgroundColor: colors.void },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarIcon: ({ color }) => <Icon name={t.icon} size={22} color={color as string} /> }}
        />
      ))}
    </Tabs>
  );
}
