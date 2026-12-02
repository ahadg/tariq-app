// Journey of the Soul: an animated timeline from death, through the grave and
// Barzakh, to the Day of Resurrection and the gates of Jannah, with the deeds
// that make each stage easier, plus a daily "Provisions for that Day" tracker.
// First four stages are free; the rest and the full tracker are Tariq+.
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, Pressable, View } from 'react-native';
import { BreathingOrb, GlowOrbs, Stars } from '@/components/Ambient';
import { AppHeader, Card, Icon, Pill, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PROVISIONS, STAGES, type Stage } from '@/data/journey';
import { useJannah } from '@/data/JannahContext';
import { useEntitlement } from '@/premium/EntitlementContext';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const NODE = 44;

function PulseRing({ color, active }: { color: string; active: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => {
      loop.stop();
      v.setValue(0);
    };
  }, [active, v]);
  if (!active) return null;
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
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
      }}
    />
  );
}

function StageRow({ stage, index, last, open, locked, onToggle }: { stage: Stage; index: number; last: boolean; open: boolean; locked: boolean; onToggle: () => void }) {
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 500, delay: 120 + index * 90, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [enter, index]);

  return (
    <Animated.View style={{ flexDirection: 'row', gap: 14, opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] }}>
      {/* Node + connecting line */}
      <View style={{ width: NODE, alignItems: 'center' }}>
        <View style={{ width: NODE, height: NODE, alignItems: 'center', justifyContent: 'center' }}>
          <PulseRing color={stage.color} active={open} />
          <LinearGradient
            colors={locked ? ['#1F2937', '#111827'] : [stage.color, `${stage.color}66`]}
            style={{ width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: locked ? colors.glassStroke : stage.color }}
          >
            <Icon name={locked ? 'lock' : stage.icon} size={20} color={locked ? colors.textFaint : '#0B1120'} />
          </LinearGradient>
        </View>
        {!last ? <LinearGradient colors={[stage.color, `${STAGES[index + 1].color}`]} style={{ flex: 1, width: 2, opacity: locked ? 0.25 : 0.6, minHeight: 24 }} /> : null}
      </View>

      {/* Card */}
      <Pressable onPress={onToggle} style={{ flex: 1, paddingBottom: last ? 0 : space.md }}>
        <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: open ? stage.color : colors.glassStroke, backgroundColor: open ? `${stage.color}14` : 'rgba(13,21,39,0.75)', padding: 14, gap: 8, overflow: 'hidden' }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <T v="labelXs" color={colors.textFaint}>Stage {index + 1}</T>
              <T v="headlineSm">{stage.title}</T>
            </View>
            <T v="arabic" color={stage.color} style={{ fontSize: 18, lineHeight: 28 }}>{stage.ar}</T>
          </Row>
          <T v="bodySm" color={colors.textMuted} numberOfLines={open ? undefined : 2}>{stage.summary}</T>

          {open ? (
            <View style={{ gap: 10 }}>
              {stage.sources.map((s) => (
                <View key={s.ref} style={{ borderLeftWidth: 2, borderLeftColor: stage.color, paddingLeft: 10, gap: 2 }}>
                  <T v="quote" color={colors.text}>“{s.text}”</T>
                  <T v="labelMd" color={stage.color}>{s.ref}</T>
                </View>
              ))}
              <View style={{ padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(16,185,129,0.1)', gap: 8 }}>
                <Row gap={6}>
                  <Icon name="shield-star-outline" size={16} color={colors.emeraldBright} />
                  <T v="labelXs" color={colors.emeraldBright}>What makes it easier</T>
                </Row>
                {stage.helps.map((h) => (
                  <Row key={h.ref + h.text} gap={8} style={{ alignItems: 'flex-start' }}>
                    <Icon name="check-circle" size={16} color={colors.emeraldBright} />
                    <View style={{ flex: 1 }}>
                      <T v="bodySm">{h.text}</T>
                      <T v="labelMd" color={colors.textFaint}>{h.ref}</T>
                    </View>
                  </Row>
                ))}
                {stage.id === 'jannah' ? (
                  <Pressable onPress={() => router.push('/jannah')}>
                    <T v="labelMd" color={colors.gold}>Open Gates of Jannah ›</T>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : (
            <T v="labelMd" color={locked ? colors.gold : stage.color}>{locked ? 'Unlock with Tariq+ ›' : 'Tap to learn more ›'}</T>
          )}

          {locked ? <BlurView intensity={10} tint="dark" style={{ position: 'absolute', left: 0, right: 0, top: 54, bottom: 26 }} /> : null}
        </View>
      </Pressable>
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
    <View style={{ gap: 10 }}>
      <SectionHeader title="Provisions for that Day" subtitle="Small deeds today, ease on that Day" right={<Pill label={`${done}/${PROVISIONS.length} today`} tone="emerald" />} />
      <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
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
                gap: 12,
                padding: 12,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: checked ? `${p.color}99` : colors.glassStroke,
                backgroundColor: checked ? `${p.color}1A` : 'rgba(13,21,39,0.75)',
                opacity: locked ? 0.55 : 1,
              }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: checked ? p.color : `${p.color}22` }}>
                <Icon name={locked ? 'lock' : checked ? 'check' : p.icon} size={18} color={checked ? '#0B1120' : locked ? colors.textFaint : p.color} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.title}</T>
                <T v="bodySm" color={p.color}>{p.benefit} · <T v="bodySm" color={colors.textFaint}>{p.ref}</T></T>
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
  const [open, setOpen] = useState<string | null>('grave');

  const toggle = (s: Stage) => {
    if (!s.free && !premium) return openPaywall('journeyFull');
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => (o === s.id ? null : s.id));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.void }}>
      <GlowOrbs colors={['#312E81', '#0F3B30']} />
      <Stars count={30} />
      <Screen transparent>
        <AppHeader back subtitle="Journey of the Soul" right={premium ? <Pill label="Tariq+" tone="gold" icon="star-four-points" /> : <View />} />

        <View style={{ alignItems: 'center', gap: 6 }}>
          <BreathingOrb colors={['#F5C869', '#4EDEA3']} size={110} period={3600}>
            <T v="arabic" color="#0B1120" style={{ fontSize: 26, lineHeight: 38 }}>الرُّوح</T>
          </BreathingOrb>
          <T v="headlineMd" style={{ textAlign: 'center' }}>What comes after</T>
          <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
            From the last breath to the gates of Jannah: {STAGES.length} stages, and the deeds that make each one easier.
          </T>
          <T v="quote" color={colors.gold} style={{ textAlign: 'center' }}>“Then indeed, to Us is their return.” (88:25)</T>
        </View>

        <View>
          {STAGES.map((s, i) => (
            <StageRow key={s.id} stage={s} index={i} last={i === STAGES.length - 1} open={open === s.id} locked={!s.free && !premium} onToggle={() => toggle(s)} />
          ))}
        </View>

        {!premium ? (
          <Card variant="gold" onPress={() => openPaywall('journeyFull')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="lock-open-variant-outline" size={24} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <T v="headlineSm">Continue the journey</T>
              <T v="bodySm" color={colors.textMuted}>The Standing, the Shade, the Book, the Scales, the Pool, the Bridge and Jannah, with the full provisions tracker.</T>
            </View>
          </Card>
        ) : null}

        <Provisions premium={premium} />

        <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>
          Summaries of Quran and hadith compiled for reminder. Please confirm details with a qualified scholar.
        </T>
      </Screen>
    </View>
  );
}
