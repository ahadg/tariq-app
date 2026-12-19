import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AlarmLaunch } from '@/components/AlarmLaunch';
import { AnimatedSplash, SPLASH_BG } from '@/components/AnimatedSplash';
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
import * as SplashScreen from 'expo-splash-screen';
import { router, Stack } from 'expo-router';
import { PLUS_ON_SALE } from '@/config';
import { useCallback, useEffect, useState } from 'react';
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
import { usePurchasesSync } from '@/premium/purchases';
import { useAccount } from '@/server/account';
import { useOnboarding } from '@/data/onboarding';
import { ModerationSheet } from '@/components/ModerationSheet';
import { WidgetUpdater } from '@/widgets/WidgetUpdater';

// Keep the native splash up until the app, or on the first launch the animated intro, can be shown.
SplashScreen.preventAutoHideAsync().catch(() => {});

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
          : data?.type === 'salam'
            ? '/ummah?section=nearby' // someone sent salam: the requests are at the top of Find Members
            : data?.type === 'friendAccepted' && typeof data.friendId === 'string'
              ? `/member/${data.friendId}`
          : ['friendDone', 'atRisk', 'morning', 'streakRequest', 'streakAccepted'].includes(String(data?.type))
            ? '/buddies'
            : undefined);
      if (typeof route === 'string') router.push(route as never);
    };
    Notifications.getLastNotificationResponseAsync().then(go).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(go);
    return () => sub.remove();
  }, [ready]);
}

/** True once a persisted store (the saved account, onboarding seen) has been read from the phone. */
function useHydrated(store: { persist: { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void } }) {
  const [ready, setReady] = useState(store.persist.hasHydrated());
  useEffect(() => (ready ? undefined : store.persist.onFinishHydration(() => setReady(true))), [ready, store]);
  return ready;
}

/** The animated intro plays on the first launch only, ever. `null` while the phone is still being asked. */
const INTRO_KEY = 'tariq.introSeen.v1';
function useIntro() {
  const [seen, setSeen] = useState<boolean | null>(null);
  const [shown, setShown] = useState(false); // the first screen is drawn
  useEffect(() => {
    AsyncStorage.getItem(INTRO_KEY).then((v) => setSeen(v === '1')).catch(() => setSeen(true));
    // Safety net: never leave the native splash stuck.
    const id = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 4000);
    return () => clearTimeout(id);
  }, []);
  // Later launches: the native splash opens straight into the app.
  useEffect(() => {
    if (seen && shown) SplashScreen.hideAsync().catch(() => {});
  }, [seen, shown]);
  const onShown = useCallback(() => setShown(true), []);
  const finish = useCallback(() => {
    AsyncStorage.setItem(INTRO_KEY, '1').catch(() => {});
    setSeen(true);
  }, []);
  return { seen, finish, onShown };
}

/** Sits next to the navigator and reports once the first screen has been drawn, so the splash never opens onto an empty view. */
function FirstFrame({ onShown }: { onShown: () => void }) {
  useEffect(() => {
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(onShown);
    });
    return () => cancelAnimationFrame(id);
  }, [onShown]);
  return null;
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
  const accountReady = useHydrated(useAccount);
  const onboardingReady = useHydrated(useOnboarding);
  const seenOnboarding = useOnboarding((o) => o.seen);
  const signedIn = !!useAccount((a) => a.userId);
  const guest = useOnboarding((o) => o.guest);
  useEffect(() => {
    if (signedIn && guest) useOnboarding.getState().endGuest();
  }, [signedIn, guest]);
  useNotificationRoutes(loaded && (signedIn || guest));

  const ready = loaded && accountReady && onboardingReady;
  const intro = useIntro();

  return (
    <View style={{ flex: 1, backgroundColor: intro.seen && ready ? colors.void : SPLASH_BG }}>
      {ready ? <AppTree signedIn={signedIn} guest={guest} seenOnboarding={seenOnboarding} onShown={intro.onShown} /> : null}
      {intro.seen === false ? <AnimatedSplash ready={ready} onDone={intro.finish} /> : null}
    </View>
  );
}

/** Keeps the store subscription tied to the signed-in account. */
function PurchasesSync() {
  usePurchasesSync();
  return null;
}

function AppTree({ signedIn, guest, seenOnboarding, onShown }: { signedIn: boolean; guest: boolean; seenOnboarding: boolean; onShown: () => void }) {
  const inside = signedIn || guest;
  return (
    <SafeAreaProvider>
       <PrayerProvider>
       <SocialProvider>
       <DevotionProvider>
       <JannahProvider>
       <TahajjudProvider>
        {inside ? (
          <>
            <AlarmLaunch />
            <GoalReminderPlanner />
            <WidgetUpdater />
          </>
        ) : null}
        {signedIn ? (
          <>
            <BuddyStreakEngine />
            <ModerationSheet />
            <PurchasesSync />
          </>
        ) : null}
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.void } }}>
          {/* Opens once someone signs in or chooses to go on without an account. Parts that need an account show <SignInCard> to guests. */}
          <Stack.Protected guard={inside}>
            <Stack.Screen name="(tabs)" />
            {/* Paid (Tariq+) screens. Each one wraps itself in <PremiumGate>. */}
            <Stack.Screen name="jannah" />
            <Stack.Screen name="buddies" />
            <Stack.Screen name="tahajjud" />
            <Stack.Screen name="wake-task" options={{ gestureEnabled: false }} />
            <Stack.Screen name="prayer-setup" />
            <Stack.Screen name="garden" />
            <Stack.Screen name="goals/index" />
            <Stack.Screen name="goals/[id]" />
            <Stack.Screen name="learn" />
            <Stack.Screen name="levels" />
            <Stack.Screen name="qada" />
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
            <Stack.Screen name="blocked" />
            <Stack.Screen name="quran/index" />
            <Stack.Screen name="quran/setup" />
            <Stack.Screen name="reciters" />
            <Stack.Screen name="quran/khatam" />
            <Stack.Screen name="quran/[surah]" />
            <Stack.Screen name="azkar/index" />
            <Stack.Screen name="azkar/[id]" />
          </Stack.Protected>
          <Stack.Protected guard={signedIn && PLUS_ON_SALE}>
            <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          </Stack.Protected>
          {/* First launch only: what Tariq offers, then sign-in. Sign-in stays closed until onboarding is done,
              because Expo Router picks the signed-out fallback by route name, not by the order here. */}
          <Stack.Protected guard={!inside && !seenOnboarding}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>
          <Stack.Protected guard={!signedIn && seenOnboarding}>
            <Stack.Screen name="sign-in" />
          </Stack.Protected>
        </Stack>
        <FirstFrame onShown={onShown} />
       </TahajjudProvider>
       </JannahProvider>
       </DevotionProvider>
       </SocialProvider>
       </PrayerProvider>
    </SafeAreaProvider>
  );
}
