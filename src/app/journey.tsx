// Journey of the Soul: from death, through the grave and Barzakh, to the Day of
// Resurrection and the gates of Jannah. Compact layout: a stage stepper at the
// top, one stage card at a time (swipe or tap next), and Provisions in its own tab.
// First four stages are free; the rest and the full tracker are Tariq+.
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import { BreathingOrb, GlowOrbs, Stars } from '@/components/Ambient';
import { AppHeader, GoldButton, Icon, IconButton, Pill, Row, Screen, T } from '@/components/ui';
import { PROVISIONS, STAGES, type Stage } from '@/data/journey';
import { useJannah } from '@/data/JannahContext';
import { useEntitlement } from '@/premium/EntitlementContext';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const NODE = 40;
const STEP = 58; // node + gap in the stepper

function PulseRing({ color }: { color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: NODE,
        height: NODE,
        borderRadius: NODE / 2,
        borderWidth: 2,
        borderColor: color,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] }) }],
      }}
    />
  );
}

/** Horizontal stepper: 11 nodes on a glowing path; the current one pulses. */
function Stepper({ index, premium, onSelect }: { index: number; premium: boolean; onSelect: (i: number) => void }) {
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ x: Math.max(0, index * STEP - 120), animated: true });
  }, [index]);
  return (
    <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6, paddingHorizontal: 4 }}>
      {STAGES.map((s, i) => {
        const locked = !s.free && !premium;
        const active = i === index;
        const passed = i < index;
        return (
          <Row key={s.id} gap={0}>
            <Pressable onPress={() => onSelect(i)} style={{ alignItems: 'center', width: NODE }}>
              <View style={{ width: NODE, height: NODE, alignItems: 'center', justifyContent: 'center' }}>
                {active ? <PulseRing color={s.color} /> : null}
                <LinearGradient
                  colors={active || passed ? [s.color, `${s.color}66`] : ['#1F2937', '#111827']}
                  style={{ width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: active ? s.color : colors.glassStroke }}
                >
                  <Icon name={locked ? 'lock' : s.icon} size={18} color={active || passed ? '#0B1120' : locked ? colors.textFaint : s.color} />
                </LinearGradient>
              </View>
              <T v="labelXs" color={active ? s.color : colors.textFaint} style={{ fontSize: 8, marginTop: 4 }}>{i + 1}</T>
            </Pressable>
            {i < STAGES.length - 1 ? (
              <View style={{ width: STEP - NODE, height: 2, marginBottom: 14, backgroundColor: passed ? s.color : 'rgba(255,255,255,0.12)' }} />
            ) : null}
          </Row>
        );
      })}
    </ScrollView>
  );
}

function StageCard({ stage, index, locked }: { stage: Stage; index: number; locked: boolean }) {
  const [more, setMore] = useState(false);
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    setMore(false);
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [stage.id, enter]);

  const sources = more ? stage.sources : stage.sources.slice(0, 1);

  return (
    <Animated.View style={{ opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: `${stage.color}88` }}>
        <LinearGradient colors={[`${stage.color}33`, '#0F172A', '#0B1120']} style={{ padding: space.md, gap: 12 }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <T v="labelXs" color={stage.color}>Stage {index + 1} of {STAGES.length}</T>
              <T v="headlineMd">{stage.title}</T>
            </View>
            <T v="arabic" color={stage.color} style={{ fontSize: 22, lineHeight: 34 }}>{stage.ar}</T>
          </Row>
          <T v="bodyMd" color={colors.textMuted}>{stage.summary}</T>

          {sources.map((s) => (
            <View key={s.ref} style={{ borderLeftWidth: 2, borderLeftColor: stage.color, paddingLeft: 10, gap: 2 }}>
              <T v="quote" color={colors.text} numberOfLines={more ? undefined : 4}>“{s.text}”</T>
              <T v="labelMd" color={stage.color}>{s.ref}</T>
            </View>
          ))}
          {stage.sources.length > 1 ? (
            <Pressable onPress={() => setMore((m) => !m)}>
              <T v="labelMd" color={colors.textMuted}>{more ? 'Show less' : `+ ${stage.sources.length - 1} more source${stage.sources.length > 2 ? 's' : ''}`}</T>
            </Pressable>
          ) : null}

          <View style={{ padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(16,185,129,0.1)', gap: 8 }}>
            <Row gap={6}>
              <Icon name="shield-star-outline" size={16} color={colors.emeraldBright} />
              <T v="labelXs" color={colors.emeraldBright}>What makes it easier</T>
            </Row>
            {stage.helps.map((h) => (
              <Row key={h.ref + h.text} gap={8} style={{ alignItems: 'flex-start' }}>
                <Icon name="check-circle" size={16} color={colors.emeraldBright} />
                <T v="bodySm" style={{ flex: 1 }}>
                  {h.text} <T v="labelMd" color={colors.textFaint}>{h.ref}</T>
                </T>
              </Row>
            ))}
            {stage.id === 'jannah' ? (
              <Pressable onPress={() => router.push('/jannah')}>
                <T v="labelMd" color={colors.gold}>Open Gates of Jannah ›</T>
              </Pressable>
            ) : null}
          </View>
        </LinearGradient>

        {locked ? (
          <>
            <BlurView intensity={22} tint="dark" style={{ position: 'absolute', left: 0, right: 0, top: 70, bottom: 0 }} />
            <View style={{ position: 'absolute', left: space.md, right: space.md, bottom: space.md, gap: 8, alignItems: 'center' }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="lock" size={22} color={colors.gold} />
              </View>
              <T v="bodySm" color={colors.text} style={{ textAlign: 'center' }}>Continue the journey with Tariq+</T>
              <GoldButton label="Unlock all stages" icon="star-four-points" onPress={() => openPaywall('journeyFull')} style={{ alignSelf: 'stretch' }} />
            </View>
          </>
        ) : null}
      </View>
    </Animated.View>
  );
}

function Provisions({ premium }: { premium: boolean }) {
  const j = useJannah();
  const done = PROVISIONS.filter((p) => j.isDone('day', p.id)).length;
  const bar = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(bar, { toValue: done / PROVISIONS.length, useNativeDriver: false, friction: 8 }).start();
  }, [done, bar]);

  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="bodySm" color={colors.textMuted}>Small deeds today, ease on that Day</T>
        <Pill label={`${done}/${PROVISIONS.length} today`} tone="emerald" />
      </Row>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        <Animated.View style={{ height: '100%', width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}>
          <LinearGradient colors={[colors.gold, colors.emeraldBright]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>
      </View>
      {PROVISIONS.map((p) => {
        const locked = !p.free && !premium;
        const checked = j.isDone('day', p.id);
        return (
          <Pressable key={p.id} onPress={() => (locked ? openPaywall('journeyFull') : j.toggleDeed('day', p.id))}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingVertical: 9,
                paddingHorizontal: 10,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: checked ? `${p.color}99` : colors.glassStroke,
                backgroundColor: checked ? `${p.color}1A` : 'rgba(13,21,39,0.75)',
                opacity: locked ? 0.55 : 1,
              }}
            >
              <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: checked ? p.color : `${p.color}22` }}>
                <Icon name={locked ? 'lock' : checked ? 'check' : p.icon} size={16} color={checked ? '#0B1120' : locked ? colors.textFaint : p.color} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="bodySm" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{p.title}</T>
                <T v="labelMd" color={p.color} numberOfLines={1}>{p.benefit} · {p.ref}</T>
              </View>
              {p.free && !premium ? <Pill label="Free" tone="emerald" /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function JourneyScreen() {
  const { hasAccess } = useEntitlement();
  const premium = hasAccess('journeyFull');
  const [tab, setTab] = useState<'stages' | 'provisions'>('stages');
  const [index, setIndex] = useState(1);
  const stage = STAGES[index];
  const locked = !stage.free && !premium;

  return (
    <View style={{ flex: 1, backgroundColor: colors.void }}>
      <GlowOrbs colors={['#312E81', '#0F3B30']} />
      <Stars count={30} />
      <Screen transparent>
        <AppHeader back subtitle="Journey of the Soul" right={premium ? <Pill label="Tariq+" tone="gold" icon="star-four-points" /> : <View />} />

        {/* Compact hero */}
        <Row gap={12}>
          <BreathingOrb colors={['#F5C869', '#4EDEA3']} size={56} period={3600}>
            <T v="arabic" color="#0B1120" style={{ fontSize: 15, lineHeight: 22 }}>الرُّوح</T>
          </BreathingOrb>
          <View style={{ flex: 1 }}>
            <T v="headlineSm">What comes after</T>
            <T v="bodySm" color={colors.textMuted}>{STAGES.length} stages, and the deeds that make each one easier.</T>
          </View>
        </Row>

        {/* Tabs */}
        <Row style={{ backgroundColor: colors.glass1, borderRadius: radius.full, padding: 4, borderWidth: 1, borderColor: colors.glassStroke }}>
          {(['stages', 'provisions'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, paddingVertical: 9, borderRadius: radius.full, alignItems: 'center', backgroundColor: tab === t ? colors.gold : 'transparent' }}>
              <T v="labelMd" color={tab === t ? colors.onGold : colors.textMuted}>{t === 'stages' ? 'The Stages' : 'Provisions for that Day'}</T>
            </Pressable>
          ))}
        </Row>

        {tab === 'stages' ? (
          <>
            <Stepper index={index} premium={premium} onSelect={setIndex} />
            <StageCard stage={stage} index={index} locked={locked} />
            <Row style={{ justifyContent: 'space-between' }}>
              <IconButton icon="chevron-left" onPress={() => setIndex((i) => Math.max(0, i - 1))} />
              <T v="labelMd" color={colors.textMuted}>{index + 1} / {STAGES.length}</T>
              <IconButton icon="chevron-right" onPress={() => setIndex((i) => Math.min(STAGES.length - 1, i + 1))} />
            </Row>
          </>
        ) : (
          <Provisions premium={premium} />
        )}

        <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>
          Summaries of Quran and hadith compiled for reminder. Please confirm details with a qualified scholar.
        </T>
      </Screen>
    </View>
  );
}
