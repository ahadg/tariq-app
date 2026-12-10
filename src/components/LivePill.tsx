// Live indicator for the top of Home: a pulsing dot and what people are doing right
// now, one activity at a time. Opens the Live screen.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { liveActivities, liveLabel } from '@/data/live';
import { useLiveCounts } from '@/server/live';
import { usePrayers } from '@/data/PrayerContext';
import { colors, fonts, radius } from '@/theme/tokens';
import { T } from './ui';

export function PulseDot({ color, size = 8 }: { color: string; size?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1500, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  const dot = { width: size, height: size, borderRadius: size / 2, backgroundColor: color };
  return (
    <View style={dot}>
      <Animated.View style={[dot, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.8] }) }] }]} />
    </View>
  );
}

export function LivePill() {
  const real = useLiveCounts(); // polls every 2.5 min while Home is in front
  const LIVE_LABEL = liveLabel(real);
  const activities = liveActivities(usePrayers().clock, real);
  const [i, setI] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const t = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => {
        setI((n) => n + 1);
        Animated.timing(fade, { toValue: 1, duration: 320, useNativeDriver: true }).start();
      });
    }, 3800);
    return () => clearInterval(t);
  }, [fade]);
  const a = activities[i % activities.length];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${LIVE_LABEL}: ${a.count.toLocaleString()} ${a.doing}`}
      onPress={() => router.push('/live')}
      style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, marginHorizontal: 8, paddingLeft: 12, paddingRight: 4, borderRadius: radius.full, borderWidth: 1, borderColor: `${a.color}66`, backgroundColor: `${a.color}1A`, opacity: pressed ? 0.75 : 1 })}
    >
      <PulseDot color="#EF4444" />
      <View style={{ flex: 1 }}>
        <T v="labelXs" color="#FCA5A5" style={{ fontSize: 9 }}>{LIVE_LABEL}</T>
        <Animated.View style={{ opacity: fade }}>
          <T v="bodySm" numberOfLines={1} style={{ fontSize: 11.5, lineHeight: 16, letterSpacing: -0.2 }}>
            <T v="bodySm" color={a.color} style={{ fontSize: 11.5, letterSpacing: -0.2, fontFamily: fonts.bold }}>{a.count.toLocaleString()}</T> {a.doing}
          </T>
        </Animated.View>
      </View>
    </Pressable>
  );
}
