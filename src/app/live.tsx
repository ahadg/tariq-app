// Live (free): everyone worshipping right now is a light, and together the lights form
// a crescent. The star beside it is you. It lights up once you've prayed, recited
// azkar or done tasbih today.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { PulseDot } from '@/components/LivePill';
import { AppHeader, Icon, Row, Screen, T } from '@/components/ui';
import { useDevotion } from '@/data/DevotionContext';
import { LIVE_MOMENTS, liveActivities, type LiveActivity } from '@/data/live';
import { useLiveCounts, type LiveSummary } from '@/server/live';
import { usePrayers } from '@/data/PrayerContext';
import { colors, fonts, radius, space } from '@/theme/tokens';

const SKY = { w: 320, h: 236 };
const MOON = { x: 140, y: 118, r: 106 };
const BITE = { x: 184, y: 104, r: 84 };
const STAR = { x: 200, y: 104 };
const GROUPS = 5;

type Light = { x: number; y: number; r: number; color: string; activity: string };

/** Evenly scattered lights inside the crescent, coloured by each activity's share. */
function crescent(activities: LiveActivity[]): Light[] {
  const total = activities.reduce((n, a) => n + a.count, 0);
  const lights: Light[] = [];
  for (let i = 1; lights.length < 230; i++) {
    const x = MOON.x - MOON.r + ((i * 0.7548777) % 1) * 2 * MOON.r;
    const y = MOON.y - MOON.r + ((i * 0.5698403) % 1) * 2 * MOON.r;
    if (Math.hypot(x - MOON.x, y - MOON.y) > MOON.r || Math.hypot(x - BITE.x, y - BITE.y) < BITE.r) continue;
    let pick = ((i * 0.6180339) % 1) * total;
    const a = activities.find((c) => (pick -= c.count) < 0) ?? activities[0];
    lights.push({ x, y, r: 1.7 + ((i * 0.37) % 1) * 2.5, color: a.color, activity: a.id });
  }
  return lights;
}

function useLoop(duration: number, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const ease = { duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true };
    const loop = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, ...ease }), Animated.timing(v, { toValue: 0, ...ease })]));
    const t = setTimeout(() => loop.start(), delay);
    return () => { clearTimeout(t); loop.stop(); };
  }, [v, duration, delay]);
  return v;
}

function Twinkle({ lights, group }: { lights: Light[]; group: number }) {
  const v = useLoop(1300 + group * 260, group * 330);
  return (
    <Animated.View style={{ position: 'absolute', opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }}>
      <Svg width={SKY.w} height={SKY.h}>
        {lights.map((l, i) => (i % GROUPS === group ? <Circle key={i} cx={l.x} cy={l.y} r={l.r} fill={l.color} /> : null))}
      </Svg>
    </Animated.View>
  );
}

function YourStar({ lit }: { lit: boolean }) {
  const v = useLoop(1600);
  return (
    <View style={{ position: 'absolute', left: STAR.x - 45, top: STAR.y - 26, width: 90, alignItems: 'center' }}>
      {lit ? <Animated.View style={{ position: 'absolute', top: -6, width: 60, height: 60, borderRadius: 30, backgroundColor: colors.gold, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.34] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.2] }) }] }} /> : null}
      <Icon name={lit ? 'star' : 'star-outline'} size={48} color={lit ? colors.goldBright : colors.textFaint} />
      <T v="labelMd" color={lit ? colors.goldBright : colors.textMuted}>You</T>
    </View>
  );
}

/** A moment from someone else: their light flares in the crescent as the text appears. */
function Moments({ lights, real }: { lights: Light[]; real: LiveSummary | null }) {
  const [i, setI] = useState(0);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    const t = setTimeout(() => setI((n) => n + 1), 4200);
    return () => clearTimeout(t);
  }, [i, v]);
  // Real moments when the server has some, else the sample ones.
  const source = real?.moments.length ? real.moments : LIVE_MOMENTS;
  const shown = source.filter((m) => lights.some((l) => l.activity === m.activity));
  if (!shown.length) return null;
  const moment = shown[i % shown.length];
  const matching = lights.filter((l) => l.activity === moment.activity);
  const light = matching[(i * 7) % matching.length];
  return (
    <>
      <Animated.View
        style={{ position: 'absolute', left: light.x - 10, top: light.y - 10, width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: light.color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 2.4] }) }] }}
      />
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: SKY.h + 4, opacity: v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1] }) }}>
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }} numberOfLines={1}>{moment.text}</T>
      </Animated.View>
    </>
  );
}

export default function LiveScreen() {
  const { clock, fulfilled } = usePrayers();
  const { azkarCounts, tasbihDay } = useDevotion();
  const real = useLiveCounts(); // polls every 2.5 min while this screen is open
  const key = `${clock.current?.id}-${clock.isNight}-${real?.at}`;
  const activities = useMemo(() => liveActivities(clock, real), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const lights = useMemo(() => crescent(activities.filter((a) => !a.later)), [activities]);
  const now = activities.filter((a) => !a.later).reduce((n, a) => n + a.count, 0);
  const lit = fulfilled > 0 || Object.values(azkarCounts).some((n) => n > 0) || tasbihDay === new Date().toDateString();

  return (
    <Screen>
      <AppHeader back subtitle="Live" right={<View />} />

      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.glassStrokeStrong }}>
        <LinearGradient colors={['#1E1B4B', '#0B1028']} style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 16, gap: 2 }}>
          <View style={{ width: SKY.w, height: SKY.h + 26 }}>
            {Array.from({ length: GROUPS }, (_, g) => <Twinkle key={g} lights={lights} group={g} />)}
            <YourStar lit={lit} />
            <Moments lights={lights} real={real} />
          </View>
          <Row gap={10}>
            <PulseDot color="#EF4444" />
            <T v="headlineLg">{now.toLocaleString()}</T>
            <T v="bodyMd" color={colors.textMuted}>worshipping now{real ? '' : ' (sample)'}</T>
          </Row>
          <T v="bodyMd" color={lit ? colors.goldBright : colors.text} style={{ fontFamily: fonts.semibold, textAlign: 'center' }}>
            {lit ? 'Your star is shining with them today' : 'Join in below to light your star'}
          </T>
        </LinearGradient>
      </View>

      <View style={{ gap: 8 }}>
        {activities.map((a) => (
          <Pressable
            key={a.id}
            accessibilityRole="button"
            accessibilityLabel={`${a.title}, ${a.count.toLocaleString()} people. ${a.action}`}
            onPress={() => router.push(a.href)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: `${a.color}55`, backgroundColor: `${a.color}14`, opacity: pressed ? 0.75 : 1 })}
          >
            <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: `${a.color}2E` }}>
              <Icon name={a.icon} size={22} color={a.color} />
            </View>
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: fonts.bold }}>{a.count.toLocaleString()}</T>
              <T v="bodySm" color={colors.textMuted}>{a.title}</T>
            </View>
            <View style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: a.color }}>
              <T v="labelMd" color={colors.onGold}>{a.action}</T>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
