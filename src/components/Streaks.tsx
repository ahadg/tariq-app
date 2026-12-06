// Streak UI: a flickering flame, a compact streak bar for Home / Me, a buddy
// streak pill, and a milestone celebration burst.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, View } from 'react-native';
import { useMyStreaks } from '@/data/useMyStreaks';
import { BUDDY_MILESTONES } from '@/data/social';
import { colors, fonts, radius } from '@/theme/tokens';
import { GoldButton, Icon, Row, T } from './ui';

export function Flame({ size = 18, active = true, color = '#FB923C' }: { size?: number; active?: boolean; color?: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 520, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, v]);
  return (
    <Animated.View
      style={{
        transform: [
          { scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] }) },
        ],
      }}
    >
      <Icon name="fire" size={size} color={active ? color : 'rgba(255,255,255,0.25)'} />
    </Animated.View>
  );
}

/** Horizontal strip of the user's streaks. */
export function StreakBar({ onPress }: { onPress?: () => void }) {
  const { streaks, bestBuddy } = useMyStreaks();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {streaks.map((s) => (
        <Pressable key={s.id} onPress={onPress}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: radius.full,
              borderWidth: 1,
              borderColor: s.doneToday ? `${s.color}99` : colors.glassStroke,
              backgroundColor: s.doneToday ? `${s.color}1F` : colors.glass1,
            }}
          >
            <Flame size={16} active={s.days > 0} color={s.doneToday ? '#FB923C' : '#9A6B3B'} />
            <T v="bodyMd" style={{ fontFamily: fonts.bold }}>{s.days}</T>
            <Icon name={s.icon} size={14} color={s.color} />
            <T v="labelMd" color={colors.textMuted}>{s.label}</T>
          </View>
        </Pressable>
      ))}
      {/* <Pressable onPress={() => router.navigate('/messages')}>
        <LinearGradient colors={['#BE185D', '#F59E0B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full }}>
          <Icon name="account-heart" size={14} color="#fff" />
          <T v="bodyMd" color="#fff" style={{ fontFamily: fonts.bold }}>{bestBuddy}</T>
          <T v="labelMd" color="#fff">Buddy</T>
        </LinearGradient>
      </Pressable> */}
    </ScrollView>
  );
}

/** Small pill showing a buddy streak count with a flame. */
export function BuddyStreakPill({ days, warn }: { days: number; warn?: boolean }) {
  return (
    <Row gap={3} style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, backgroundColor: warn ? 'rgba(239,68,68,0.15)' : 'rgba(251,146,60,0.15)' }}>
      <Flame size={13} />
      <T v="labelMd" color={warn ? colors.ember : '#FDBA74'}>{days}</T>
      {warn ? <Icon name="timer-sand" size={12} color={colors.ember} /> : null}
    </Row>
  );
}

/** Full-screen celebration when a buddy streak hits a milestone. */
export function MilestoneCelebration({ milestone, name, onClose }: { milestone: (typeof BUDDY_MILESTONES)[number] | null; name: string; onClose: () => void }) {
  const pop = useRef(new Animated.Value(0)).current;
  const rays = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!milestone) return;
    pop.setValue(0);
    rays.setValue(0);
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
      Animated.loop(Animated.timing(rays, { toValue: 1, duration: 6000, easing: Easing.linear, useNativeDriver: true })),
    ]).start();
  }, [milestone, pop, rays]);
  if (!milestone) return null;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(5,7,15,0.88)', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <View style={{ width: 220, height: 220, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={{ position: 'absolute', transform: [{ rotate: rays.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <View key={i} style={{ position: 'absolute', left: -2, top: -30, width: 4, height: 60, borderRadius: 2, backgroundColor: milestone.color, opacity: 0.5, transform: [{ rotate: `${i * 30}deg` }, { translateY: -85 }] }} />
            ))}
          </Animated.View>
          <Animated.View style={{ transform: [{ scale: pop }] }}>
            <LinearGradient colors={[milestone.color, '#0B1120']} style={{ width: 140, height: 140, borderRadius: 70, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: milestone.color }}>
              <Icon name={milestone.icon} size={56} color="#fff" />
              <T v="headlineMd" color="#fff">{milestone.days} days</T>
            </LinearGradient>
          </Animated.View>
        </View>
        <T v="headlineLg" style={{ textAlign: 'center' }}>{milestone.title}!</T>
        <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>
          You and {name} kept your light going for {milestone.days} days. +{milestone.noor} Noor for both of you.
        </T>
        <T v="quote" color={colors.gold} style={{ textAlign: 'center' }}>
          “Two who love each other for Allah’s sake” are among the seven shaded on the Day. (Bukhari 660)
        </T>
        <GoldButton label="Alhamdulillah" icon="check" onPress={onClose} style={{ alignSelf: 'stretch' }} />
      </View>
    </Modal>
  );
}
