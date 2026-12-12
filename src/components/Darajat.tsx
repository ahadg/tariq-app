// Levels of Jannah (Darajat) tab on the Gates of Jannah screen (Tariq+).
// A tower of terraces rising to Al-Firdaus. The lantern shows this week's
// striving against a weekly aim, and resets each week. It never shows a "level":
// only Allah knows anyone's rank.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { FIRDAUS_DUA, LEVELS_HADITH, RISING_DEEDS, WEEKLY_GOALS, dayKey, stepsForDay, useDarajat, type RisingDeed } from '@/data/darajat';
import { useDevotion } from '@/data/DevotionContext';
import { usePrayers } from '@/data/PrayerContext';
import { useTahajjud } from '@/data/TahajjudContext';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { Icon, Quote, Row, SectionHeader, T } from './ui';
import { fmtTime } from '@/lib/timeFormat';

const TERRACES = 10; // each terrace stands for ten of the hundred levels
const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};

/** Steps of striving for today, the past 7 days and all time. */
export function useDarajatSteps() {
  const { history } = usePrayers();
  const { nights } = useTahajjud();
  const { quranDays = [] } = useDevotion();
  const { log } = useDarajat();
  return useMemo(() => {
    const src = { prayers: history as Record<string, string[]>, nights, quranDays, log };
    const today = stepsForDay(dayKey(), src);
    let week = 0;
    let streak = 0;
    let counting = true;
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      week += stepsForDay(dayKey(d), src).total;
    }
    for (let i = 0; i < 400 && counting; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const n = stepsForDay(dayKey(d), src).total;
      if (n > 0) streak++;
      else if (i > 0) counting = false; // today may still be empty
    }
    const days = new Set([...Object.keys(history), ...Object.keys(nights), ...quranDays, ...Object.keys(log)]);
    const all = [...days].reduce((a, k) => a + stepsForDay(k, src).total, 0);
    return { today, week, all, streak };
  }, [history, nights, quranDays, log]);
}

function Tower({ fraction }: { fraction: number }) {
  const lit = Math.min(TERRACES, Math.round(fraction * TERRACES));
  const bob = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [bob]);
  useEffect(() => {
    Animated.spring(rise, { toValue: fraction, friction: 7, useNativeDriver: false }).start();
  }, [fraction, rise]);

  const H = 22;
  const GAP = 5;
  const towerH = TERRACES * (H + GAP);

  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      {/* Al-Firdaus crown */}
      <View style={{ alignItems: 'center' }}>
        <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>Above it, the Throne of the Most Merciful</T>
        <LinearGradient colors={['#FFF3C4', colors.goldBright, '#C9952F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginTop: 6, paddingHorizontal: 18, paddingVertical: 8, borderRadius: radius.full, alignItems: 'center', shadowColor: colors.gold, shadowOpacity: 0.8, shadowRadius: 18 }}>
          <T v="arabic" color={colors.onGold} style={{ fontSize: 18, lineHeight: 28 }}>الفردوس الأعلى</T>
          <T v="labelXs" color={colors.onGold} style={{ fontSize: 9 }}>Al-Firdaus · the highest</T>
        </LinearGradient>
      </View>

      <View style={{ width: '100%', height: towerH, flexDirection: 'row', alignItems: 'flex-end' }}>
        {/* Lantern track: this week's striving */}
        <View style={{ width: 36, height: towerH, alignItems: 'center' }}>
          <View style={{ position: 'absolute', top: 0, bottom: 0, width: 2, borderRadius: 1, backgroundColor: colors.glassStroke }} />
          <Animated.View style={{ position: 'absolute', bottom: 0, width: 2, borderRadius: 1, backgroundColor: colors.gold, height: rise.interpolate({ inputRange: [0, 1], outputRange: [0, towerH], extrapolate: 'clamp' }) }} />
          {/* Outer view climbs (JS driver, layout prop); inner view bobs (native driver).
              Keeping them on separate views stops the two drivers from mixing. */}
          <Animated.View style={{ position: 'absolute', bottom: rise.interpolate({ inputRange: [0, 1], outputRange: [-6, towerH - 30], extrapolate: 'clamp' }) }}>
            <Animated.View
              style={{
                transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
                width: 30,
                height: 30,
                borderRadius: 15,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,213,107,0.2)',
                shadowColor: colors.goldBright,
                shadowOpacity: 0.9,
                shadowRadius: 12,
              }}
            >
              <Icon name="lightbulb-on" size={18} color={colors.goldBright} />
            </Animated.View>
          </Animated.View>
        </View>

        {/* Terraces, widest at the bottom */}
        <View style={{ flex: 1, height: towerH, justifyContent: 'flex-end', alignItems: 'center', gap: GAP }}>
          {Array.from({ length: TERRACES }, (_, i) => TERRACES - 1 - i).map((level) => {
            const t = level / (TERRACES - 1);
            const on = level < lit;
            const c1 = mix('#10B981', '#F5C869', t);
            const c2 = mix('#065F46', '#B8862B', t);
            return (
              <View key={level} style={{ width: `${100 - t * 55}%`, height: H, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: on ? `${c1}CC` : colors.glassStroke, opacity: on ? 1 : 0.45 }}>
                <LinearGradient colors={on ? [`${c1}AA`, `${c2}88`] : ['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  {Array.from({ length: 5 }, (_, w) => (
                    <View key={w} style={{ width: 6, height: 9, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: on ? 'rgba(255,243,196,0.55)' : 'rgba(255,255,255,0.08)' }} />
                  ))}
                </LinearGradient>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function Check({ on, color, locked }: { on: boolean; color: string; locked?: boolean }) {
  return (
    <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: on ? color : colors.glassStrokeStrong, backgroundColor: on ? color : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on ? <Icon name="check" size={16} color={colors.onGold} /> : locked ? <Icon name="lock" size={12} color={colors.textFaint} /> : null}
    </View>
  );
}

function DeedRow({ deed, done, auto, locked, onPress }: { deed: RisingDeed; done: boolean; auto?: string; locked: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={deed.title} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
      <View style={{ flexDirection: 'row', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: done ? `${deed.color}88` : colors.glassStroke, backgroundColor: done ? `${deed.color}1A` : colors.glass1 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: `${deed.color}26` }}>
          <Icon name={deed.icon} size={20} color={deed.color} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{deed.title}</T>
          <T v="bodySm" color={colors.textMuted}>{deed.why}</T>
          <Row gap={6}>
            <T v="labelMd" color={deed.color}>{deed.source}</T>
            {auto ? <T v="labelMd" color={colors.emeraldBright}>· {auto}</T> : null}
          </Row>
        </View>
        <Check on={done} color={deed.color} locked={locked} />
      </View>
    </Pressable>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.glass1, borderWidth: 1, borderColor: colors.glassStroke }}>
      <T v="headlineSm" color={colors.goldBright} style={{ fontVariant: ['tabular-nums'] }}>{value}</T>
      <T v="labelXs" color={colors.textMuted} style={{ fontSize: 9 }}>{label}</T>
    </View>
  );
}

export function DarajatView({ locked, onOpenSettings }: { locked: boolean; onOpenSettings: () => void }) {
  const steps = useDarajatSteps();
  const d = useDarajat();
  const dua = d.duaReminder;
  const askedToday = steps.today.ticked.includes('firdaus');
  const fraction = Math.min(1, steps.week / d.weeklyGoal);
  const guard = (fn: () => void) => (locked ? openPaywall('jannah') : fn());

  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: 6 }}>
        <T v="headlineLg" color={colors.gold}>Levels of Jannah</T>
        <Quote text={LEVELS_HADITH.text} source={LEVELS_HADITH.source} />
      </View>

      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['#1F2A44', '#0E1729', colors.void]} style={{ padding: space.lg, gap: space.md }}>
          <Tower fraction={fraction} />
          <View style={{ alignItems: 'center', gap: 2 }}>
            <T v="headlineSm">This week: {steps.week} of {d.weeklyGoal} steps</T>
            <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Your lantern rises with this week’s striving, then starts again each week.</T>
          </View>
          <Row gap={6} style={{ justifyContent: 'center' }}>
            <T v="labelMd" color={colors.textMuted}>Weekly aim</T>
            {WEEKLY_GOALS.map((g) => {
              const on = g === d.weeklyGoal;
              return (
                <Pressable key={g} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`Weekly aim ${g} steps`} onPress={() => guard(() => d.setGoal(g))} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : 'transparent' }}>
                  <T v="labelMd" color={on ? colors.gold : colors.textMuted}>{g}</T>
                </Pressable>
              );
            })}
          </Row>
          <Row gap={8}>
            <Stat value={steps.today.total} label="Today" />
            <Stat value={steps.streak} label="Days striving" />
            <Stat value={steps.all} label="All steps" />
          </Row>
        </LinearGradient>
      </View>

      {/* The honest framing, always visible */}
      <View style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
        <Icon name="information-outline" size={18} color={colors.gold} />
        <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }}>
          Only Allah knows anyone’s rank in Jannah. Steps count your striving, one per deed. They aren’t a level, a score of reward, or a promise. Keep your intention for Allah alone.
        </T>
      </View>

      {/* Ask for Al-Firdaus */}
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['rgba(245,200,105,0.18)', 'rgba(16,27,49,0.9)']} style={{ padding: space.md + 2, gap: 8 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="labelXs" color={colors.gold}>Ask for Al-Firdaus</T>
            <Pressable accessibilityRole="button" accessibilityLabel="Dua reminder settings" onPress={() => guard(onOpenSettings)} hitSlop={8}>
              <Row gap={4}>
                <Icon name={dua.enabled ? 'bell-ring' : 'bell-plus-outline'} size={14} color={colors.gold} />
                <T v="labelMd" color={colors.gold}>{dua.enabled ? `Daily ${fmtTime(dua.time)}` : 'Remind me'}</T>
              </Row>
            </Pressable>
          </Row>
          <T v="arabic" color={colors.goldBright} style={{ fontSize: 24, lineHeight: 48, paddingTop: 10, textAlign: 'center' }}>{FIRDAUS_DUA.ar}</T>
          <T v="bodySm" color={colors.gold} style={{ textAlign: 'center', fontFamily: fonts.semibold }}>{FIRDAUS_DUA.latin}</T>
          <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>{FIRDAUS_DUA.en}</T>
          <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>{FIRDAUS_DUA.note}</T>
          <Pressable accessibilityRole="button" onPress={() => guard(() => d.toggle('firdaus'))} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: askedToday ? colors.emerald : colors.gold }}>
            <Icon name={askedToday ? 'check' : 'hands-pray'} size={16} color={colors.onGold} />
            <T v="labelMd" color={colors.onGold}>{askedToday ? 'Asked today' : 'I asked today'}</T>
          </Pressable>
        </LinearGradient>
      </View>

      <SectionHeader title="Deeds that raise ranks" subtitle="From the Quran and sahih hadith. Tap what you did today." />

      {/* Counted automatically from the rest of the app */}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: steps.today.prayers ? colors.emeraldStroke : colors.glassStroke, backgroundColor: steps.today.prayers ? colors.emeraldSoft : colors.glass1 }}>
          <Icon name="mosque" size={18} color={colors.emeraldBright} />
          <View style={{ flex: 1 }}>
            <T v="bodySm" style={{ fontFamily: fonts.semibold }}>Prayers {steps.today.prayers}/5</T>
            <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>Every sajdah · Muslim 488</T>
          </View>
        </View>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: steps.today.tahajjud ? 'rgba(167,139,250,0.5)' : colors.glassStroke, backgroundColor: steps.today.tahajjud ? 'rgba(167,139,250,0.14)' : colors.glass1 }}>
          <Icon name="moon-waning-crescent" size={18} color="#A78BFA" />
          <View style={{ flex: 1 }}>
            <T v="bodySm" style={{ fontFamily: fonts.semibold }}>Tahajjud {steps.today.tahajjud ? '✓' : '·'}</T>
            <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>From Tahajjud Station</T>
          </View>
        </View>
      </View>
      <T v="bodySm" color={colors.textFaint}>Prayers and Tahajjud are counted from what you log elsewhere in Tariq.</T>

      <View style={{ gap: 8 }}>
        {RISING_DEEDS.map((deed) => {
          const autoQuran = deed.id === 'quran' && steps.today.quran && !steps.today.ticked.includes('quran');
          return (
            <DeedRow
              key={deed.id}
              deed={deed}
              done={deed.id === 'quran' ? steps.today.quran : steps.today.ticked.includes(deed.id)}
              auto={autoQuran ? 'read in Tariq today' : undefined}
              locked={locked}
              onPress={() => guard(() => (autoQuran ? undefined : d.toggle(deed.id)))}
            />
          );
        })}
      </View>
    </View>
  );
}
