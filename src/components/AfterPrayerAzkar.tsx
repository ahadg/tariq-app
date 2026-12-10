// After-prayer azkar on the Prayer tab: count the next dhikr right here, see what's
// left today, and open the full list. Grows to fill the free space on the screen.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { azkarCategory } from '@/data/azkar';
import { AZKAR_NOW } from '@/data/live';
import { useLive } from '@/server/live';
import { useDevotion } from '@/data/DevotionContext';
import { colors, fonts, radius } from '@/theme/tokens';
import { Icon, type IconName, Row, T } from './ui';

const CATEGORY = azkarCategory('afterPrayer')!;

function Stat({ icon, value, label, color }: { icon: IconName; value: string; label: string; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: radius.md, backgroundColor: 'rgba(7,11,20,0.35)' }}>
      <Row gap={5}>
        <Icon name={icon} size={14} color={color} />
        <T v="bodyMd" color="#fff" style={{ fontFamily: fonts.bold }}>{value}</T>
      </Row>
      <T v="bodySm" color="rgba(255,255,255,0.85)" style={{ fontSize: 11, lineHeight: 15 }}>{label}</T>
    </View>
  );
}

export function AfterPrayerAzkar() {
  const live = useLive((s) => s.data); // last polled counts, if the server answered
  const { dhikrCount, countDhikr, categoryProgress } = useDevotion();
  const { done, total } = categoryProgress(CATEGORY.id);
  const next = CATEGORY.items.find((i) => dhikrCount(CATEGORY.id, i.id) < i.repeat);
  const pop = useRef(new Animated.Value(1)).current;

  const count = () => {
    if (!next) return;
    countDhikr(CATEGORY.id, next.id, next.repeat);
    pop.setValue(0.85);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }).start();
  };

  return (
    <LinearGradient colors={['#047857', '#0F766E', '#1D4ED8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexGrow: 1, borderRadius: radius.xl, padding: 14, gap: 10 }}>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/azkar/[id]', params: { id: CATEGORY.id } })}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={8}>
            <Icon name="hands-pray" size={20} color={colors.goldBright} />
            <T v="headlineSm" color="#fff">After-prayer azkar</T>
          </Row>
          <Icon name="chevron-right" size={20} color="#fff" />
        </Row>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        disabled={!next}
        onPress={count}
        style={({ pressed }) => ({ flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 84, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.lg, backgroundColor: pressed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.14)' })}
      >
        {next ? (
          <>
            <View style={{ flex: 1 }}>
              <T v="arabic" color={colors.goldBright} numberOfLines={3} style={{ fontSize: next.ar.length > 40 ? 16 : 22, lineHeight: next.ar.length > 40 ? 32 : 44, textAlign: 'left' }}>{next.ar}</T>
              <T v="bodySm" color="#fff" numberOfLines={1}>{next.latin}</T>
            </View>
            <Animated.View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pop }] }}>
              <T v="headlineSm" color={colors.onGold} style={{ lineHeight: 20 }}>{dhikrCount(CATEGORY.id, next.id)}</T>
              <T v="bodySm" color={colors.onGold} style={{ fontSize: 11, lineHeight: 13 }}>of {next.repeat}</T>
            </Animated.View>
          </>
        ) : (
          <T v="headlineSm" color="#fff" style={{ flex: 1, textAlign: 'center' }}>All done today, alhamdulillah</T>
        )}
      </Pressable>

      <Row gap={8}>
        <Stat icon="check-circle" value={`${done}`} label="Done" color={colors.emeraldBright} />
        <Stat icon="timer-sand" value={`${total - done}`} label="Left" color={colors.goldBright} />
        <Stat icon="account-group" value={(live ? live.counts.azkar : AZKAR_NOW).toLocaleString()} label={live ? "Reciting now" : "People (sample)"} color="#93C5FD" />
      </Row>
    </LinearGradient>
  );
}
