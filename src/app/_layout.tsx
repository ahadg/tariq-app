import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';
import { NotoSerif_400Regular, NotoSerif_400Regular_Italic } from '@expo-google-fonts/noto-serif';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_400Regular_Italic,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PrayerProvider } from '@/data/PrayerContext';
import { SocialProvider } from '@/data/social';
import { DevotionProvider } from '@/data/DevotionContext';
import { JannahProvider } from '@/data/JannahContext';
import { TahajjudProvider } from '@/data/TahajjudContext';
import { EntitlementProvider } from '@/premium/EntitlementContext';
import { colors } from '@/theme/tokens';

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

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.void }} />;

  return (
    <SafeAreaProvider>
      <EntitlementProvider>
       <PrayerProvider>
       <SocialProvider>
       <DevotionProvider>
       <JannahProvider>
       <TahajjudProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.void } }}>
          <Stack.Screen name="(tabs)" />
          {/* Paid (Tariq+) screens. Each one wraps itself in <PremiumGate>. */}
          <Stack.Screen name="jannah" />
          <Stack.Screen name="tahajjud" />
          <Stack.Screen name="deeds" />
          <Stack.Screen name="garden" />
          <Stack.Screen name="suhbah" />
          <Stack.Screen name="companion/[id]" />
          {/* Free stack screens (Tasbih and Jannah open from Home's quick actions) */}
          <Stack.Screen name="tasbih" />
          <Stack.Screen name="akhirah" />
          <Stack.Screen name="journey" />
          <Stack.Screen name="sakinah" />
          <Stack.Screen name="calendar" />
          <Stack.Screen name="qibla" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="member/[id]" />
          <Stack.Screen name="quran/index" />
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
      </EntitlementProvider>
    </SafeAreaProvider>
  );
}
