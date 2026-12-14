// A small floating pill that takes the reader back to where they left off in the
// Quran: surah, ayah and juz, with a ring for how far into the surah they are.
// Shown only when there is a last-read position and the Quran isn't finished.
// The ✕ hides it until the reading position changes.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useDevotion } from '@/data/DevotionContext';
import { surahByNumber } from '@/data/quran';
import { getAyah } from '@/lib/quranText';
import { colors, fonts, radius } from '@/theme/tokens';
import { useTabBarInset } from './tabBarInset';
import { Icon, Ring, T } from './ui';

/** The position ("surah:ayah") the reader dismissed the pill at. */
const useResumeDismiss = create<{ dismissed: string | null; hydrated: boolean; dismiss: (key: string) => void }>()(
  persist(
    (set) => ({ dismissed: null, hydrated: false, dismiss: (key) => set({ dismissed: key }) }),
    {
      name: 'tariq.resumePill.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (x) => ({ dismissed: x.dismissed }),
      onRehydrateStorage: () => () => useResumeDismiss.setState({ hydrated: true }),
    },
  ),
);

/** Height of the pill, for screens that pad their content so the last row stays reachable. */
export const RESUME_PILL_HEIGHT = 56;

/** The last-read position worth resuming, or null when there is none. */
export function useResumePoint() {
  const last = useDevotion().lastRead;
  if (!last) return null;
  const s = surahByNumber(last.surah);
  if (!s) return null;
  // Read to the very last ayah of the Quran: nothing to resume.
  if (s.n === 114 && last.ayah >= s.ayahs) return null;
  const ayah = Math.min(Math.max(1, last.ayah), s.ayahs);
  return { key: `${s.n}:${ayah}`, surah: s, ayah, juz: getAyah(s.n, ayah)?.juz ?? s.juz, progress: ayah / s.ayahs };
}

/** True when the pill will show: there is a position and it wasn't dismissed there. */
export function useResumePillVisible() {
  const point = useResumePoint();
  const { dismissed, hydrated } = useResumeDismiss();
  return !!point && hydrated && dismissed !== point.key;
}

/**
 * Floating resume pill, pinned to the bottom right. On a tab screen it sits just
 * above the floating tab bar; `bottom` (from the screen's bottom edge) overrides.
 */
export function ResumeReadingPill({ bottom }: { bottom?: number }) {
  const point = useResumePoint();
  const visible = useResumePillVisible();
  const dismiss = useResumeDismiss((x) => x.dismiss);
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
  const pos = bottom ?? (tabInset ? tabInset + 4 : insets.bottom + 20);
  const enter = useRef(new Animated.Value(0)).current;
  const sheen = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);
  const key = visible && point ? point.key : '';

  // Rise and settle in whenever the position changes, then let a soft gold
  // sheen pass over now and then.
  useEffect(() => {
    if (!key) return;
    enter.setValue(0);
    sheen.setValue(0);
    const intro = Animated.spring(enter, { toValue: 1, delay: 280, damping: 14, stiffness: 140, mass: 0.9, useNativeDriver: true });
    const shine = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        Animated.timing(sheen, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(sheen, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.delay(6000),
      ]),
    );
    intro.start();
    shine.start();
    return () => {
      intro.stop();
      shine.stop();
    };
  }, [key, enter, sheen]);

  if (!visible || !point) return null;
  const { surah, ayah, juz, progress } = point;
  const close = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Animated.timing(enter, { toValue: 0, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => dismiss(point.key));
  };

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', right: 20, bottom: pos }}>
      <Animated.View
        style={{
          opacity: enter.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
          transform: [
            { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) },
            { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) },
          ],
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Resume reading ${surah.name}, ayah ${ayah}, juz ${juz}`}
          onPress={() => router.push({ pathname: '/quran/[surah]', params: { surah: String(surah.n), ayah: String(ayah) } })}
          style={({ pressed }) => ({
            transform: [{ scale: pressed ? 0.95 : 1 }],
            borderRadius: radius.full,
            shadowColor: colors.gold,
            shadowOpacity: 0.3,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 10,
          })}
        >
          <LinearGradient
            colors={['rgba(32,40,62,0.97)', 'rgba(11,17,32,0.97)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            onLayout={(e) => setW(e.nativeEvent.layout.width)}
            style={{ height: RESUME_PILL_HEIGHT, maxWidth: 250, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 7, paddingRight: 12, borderRadius: radius.full, borderWidth: 1, borderColor: colors.goldStroke, overflow: 'hidden' }}
          >
            {/* Gold sheen that sweeps across the pill */}
            {w ? (
              <Animated.View
                pointerEvents="none"
                style={{ position: 'absolute', top: 0, bottom: 0, width: 70, transform: [{ translateX: sheen.interpolate({ inputRange: [0, 1], outputRange: [-80, w + 10] }) }, { skewX: '-18deg' }] }}
              >
                <LinearGradient colors={['rgba(245,200,105,0)', 'rgba(245,200,105,0.16)', 'rgba(245,200,105,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
              </Animated.View>
            ) : null}

            {/* How far into the surah, around an open book */}
            <Ring value={progress} size={42} stroke={3}>
              <LinearGradient colors={[colors.goldBright, '#C9952F']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="book-open-page-variant" size={16} color={colors.onGold} />
              </LinearGradient>
            </Ring>

            <View style={{ flexShrink: 1 }}>
              <T v="bodyMd" numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18, letterSpacing: -0.2 }}>
                {surah.name}
              </T>
              <T v="bodySm" numberOfLines={1} color={colors.textMuted} style={{ fontSize: 11.5, lineHeight: 15 }}>
                <T v="bodySm" color={colors.gold} style={{ fontSize: 11.5, lineHeight: 15, fontFamily: fonts.semibold }}>Ayah {ayah}</T>
                {'  ·  '}Juz {juz}
              </T>
            </View>

            <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.goldSoft, marginLeft: 2 }}>
              <Icon name="play" size={14} color={colors.gold} />
            </View>
          </LinearGradient>
        </Pressable>

        {/* Dismiss: hidden until the reading position changes */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hide resume reading"
          onPress={close}
          hitSlop={10}
          style={({ pressed }) => ({ position: 'absolute', top: -7, left: -5, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.void, borderWidth: 1, borderColor: colors.goldStroke, opacity: pressed ? 0.6 : 1 })}
        >
          <Icon name="close" size={12} color={colors.textMuted} />
        </Pressable>
      </Animated.View>
    </View>
  );
}
