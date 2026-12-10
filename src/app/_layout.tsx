import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';
import { AlarmLaunch } from '@/components/AlarmLaunch';
import { NotoSerif_400Regular, NotoSerif_400Regular_Italic } from '@expo-google-fonts/noto-serif';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_400Regular_Italic,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PrayerProvider } from '@/data/PrayerContext';
import { SocialProvider } from '@/data/social';
import { DevotionProvider } from '@/data/DevotionContext';
import { JannahProvider } from '@/data/JannahContext';
import { TahajjudProvider } from '@/data/TahajjudContext';
import { colors } from '@/theme/tokens';
import { GoalReminderPlanner } from '@/components/GoalSettings';
import { BuddyStreakEngine } from '@/components/BuddyStreaks';

// Opening a reminder or alarm takes you to its screen (e.g. /azkar/morning, /tahajjud).
function useNotificationRoutes(ready: boolean) {
  useEffect(() => {
    if (Platform.OS === 'web' || !ready) return;
    const go = (r?: Notifications.NotificationResponse | null) => {
      const data = r?.notification.request.content.data;
      // Friend streak pushes from the server carry a type instead of a route.
      const route =
        data?.route ??
        (data?.type === 'message' && typeof data.friendId === 'string'
          ? `/chat/${data.friendId}` // a chat message from a friend
          : ['friendDone', 'atRisk', 'morning'].includes(String(data?.type))
            ? '/buddies'
            : undefined);
      if (typeof route === 'string') router.push(route as never);
    };
    Notifications.getLastNotificationResponseAsync().then(go).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(go);
    return () => sub.remove();
  }, [ready]);
}

export default function RootLayout() {
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_400Regular_Italic,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    NotoSerif_400Regular,
    NotoSerif_400Regular_Italic,
    AmiriQuran_400Regular,
  });
  useNotificationRoutes(loaded);

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.void }} />;

  return (
    <SafeAreaProvider>
       <PrayerProvider>
       <SocialProvider>
       <DevotionProvider>
       <JannahProvider>
       <TahajjudProvider>
        <AlarmLaunch />
        <GoalReminderPlanner />
        <BuddyStreakEngine />
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.void } }}>
          <Stack.Screen name="(tabs)" />
          {/* Paid (Tariq+) screens. Each one wraps itself in <PremiumGate>. */}
          <Stack.Screen name="jannah" />
          <Stack.Screen name="buddies" />
          <Stack.Screen name="tahajjud" />
          <Stack.Screen name="garden" />
          <Stack.Screen name="goals/index" />
          <Stack.Screen name="goals/[id]" />
          <Stack.Screen name="learn" />
          <Stack.Screen name="levels" />
          <Stack.Screen name="suhbah" />
          <Stack.Screen name="companion/[id]" />
          {/* Free stack screens (Tasbih and Jannah open from Home's quick actions) */}
          <Stack.Screen name="tasbih" />
          <Stack.Screen name="akhirah" />
          <Stack.Screen name="journey" />
          <Stack.Screen name="sakinah" />
          <Stack.Screen name="calendar" />
          <Stack.Screen name="qibla" />
          <Stack.Screen name="live" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="member/[id]" />
          <Stack.Screen name="quran/index" />
          <Stack.Screen name="reciters" />
          <Stack.Screen name="quran/khatam" />
          <Stack.Screen name="quran/[surah]" />
          <Stack.Screen name="azkar/index" />
          <Stack.Screen name="azkar/[id]" />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
        </Stack>
       </TahajjudProvider>
       </JannahProvider>
       </DevotionProvider>
       </SocialProvider>
       </PrayerProvider>
    </SafeAreaProvider>
  );
}
