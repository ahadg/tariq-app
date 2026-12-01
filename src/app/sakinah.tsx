// Sakinah: calming listening by mood (Sleep, Calm, Anxiety, Motivation,
// Naat & Nasheed) + a free "breathe with dhikr" exercise. A few tracks per
// mood are free; the rest are Tariq+.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BreathingOrb, GlowOrbs, Stars } from '@/components/Ambient';
import { AppHeader, Card, Chip, Icon, IconButton, Pill, Row, Screen, SectionHeader, T } from '@/components/ui';
import { RECITERS } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { BREATH, MOODS, type Mood, type Track } from '@/data/sakinah';
import { ayahSource } from '@/lib/recitation';
import { useEntitlement } from '@/premium/EntitlementContext';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const TIMERS = [0, 15, 30, 60];

type QItem = { surah: number; ayah: number };
const buildQueue = (t: Track): QItem[] =>
  t.kind === 'quran' ? t.segments.flatMap(([s, a, b]) => Array.from({ length: b - a + 1 }, (_, i) => ({ surah: s, ayah: a + i }))) : [];

/** Breathe-with-dhikr: an orb that grows on the inhale and shrinks on the exhale. */
function BreathExercise({ mood }: { mood: Mood }) {
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [cycles, setCycles] = useState(0);
  const scale = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    if (!running) {
      scale.stopAnimation();
      Animated.timing(scale, { toValue: 0.7, duration: 400, useNativeDriver: true }).start();
      return;
    }
    const step = BREATH[phase];
    const target = phase === 0 ? 1.15 : phase === 1 ? 1.15 : 0.7;
    Animated.timing(scale, { toValue: target, duration: step.seconds * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }).start();
    const t = setTimeout(() => {
      const next = (phase + 1) % BREATH.length;
      if (next === 0) setCycles((c) => c + 1);
      setPhase(next);
    }, step.seconds * 1000);
    return () => clearTimeout(t);
  }, [running, phase, scale]);

  return (
    <Card variant="raised" style={{ alignItems: 'center', gap: space.md, overflow: 'hidden' }}>
      <Row style={{ alignSelf: 'stretch', justifyContent: 'space-between' }}>
        <View>
          <T v="headlineSm">Breathe with dhikr</T>
          <T v="bodySm" color={colors.textMuted}>4 in · 4 hold · 6 out</T>
        </View>
        <Pill label="Free" tone="emerald" />
      </Row>
      <View style={{ height: 200, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <LinearGradient colors={[mood.colors[1], mood.colors[0]]} style={{ width: 150, height: 150, borderRadius: 75, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' }}>
            <T v="labelXs" color="rgba(255,255,255,0.8)">{running ? BREATH[phase].phase : 'Ready'}</T>
            <T v="headlineSm" color="#fff" style={{ textAlign: 'center' }}>{running ? BREATH[phase].word : 'Tap start'}</T>
          </LinearGradient>
        </Animated.View>
      </View>
      <Row gap={10}>
        <Chip label={running ? 'Stop' : 'Start'} active={!running} onPress={() => { setRunning((r) => !r); setPhase(0); }} />
        <T v="bodySm" color={colors.textMuted}>{cycles} cycles</T>
      </Row>
    </Card>
  );
}

export default function SakinahScreen() {
  const params = useLocalSearchParams<{ mood?: string }>();
  const [moodId, setMoodId] = useState(params.mood && MOODS.some((m) => m.id === params.mood) ? params.mood : MOODS[0].id);
  const mood = MOODS.find((m) => m.id === moodId)!;
  const { hasAccess } = useEntitlement();
  const premium = hasAccess('sakinahFull');
  const d = useDevotion();
  const insets = useSafeAreaInsets();

  // ---- player ----
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [track, setTrack] = useState<Track | null>(null);
  const [queue, setQueue] = useState<QItem[]>([]);
  const [pos, setPos] = useState(0);
  const [timer, setTimer] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const endsAt = useRef<number | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  const playAt = (q: QItem[], i: number) => {
    player.replace({ uri: ayahSource(d.reciter, q[i].surah, q[i].ayah) });
    player.play();
    setPos(i);
  };

  useEffect(() => {
    if (!status.didJustFinish || !track) return;
    if (pos + 1 < queue.length) playAt(queue, pos + 1);
    else if (timer > 0) playAt(queue, 0); // keep looping while a sleep timer runs
  }, [status.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sleep timer
  useEffect(() => {
    if (!timer) {
      endsAt.current = null;
      return;
    }
    endsAt.current = Date.now() + timer * 60000;
    const t = setTimeout(() => {
      player.pause();
      setTimer(0);
    }, timer * 60000);
    return () => clearTimeout(t);
  }, [timer, player]);

  useEffect(() => () => player.pause(), [player]);

  const choose = (t: Track) => {
    const locked = !t.free && !premium;
    if (locked) return openPaywall('sakinahFull');
    if (t.kind === 'naat') {
      if (!t.url) {
        setNotice(`“${t.title}” is coming soon. Voice-only naats will be added once licensed audio is in place.`);
        return;
      }
      setTrack(t);
      setQueue([]);
      player.replace({ uri: t.url });
      player.play();
      return;
    }
    setNotice(null);
    const q = buildQueue(t);
    setTrack(t);
    setQueue(q);
    playAt(q, 0);
  };

  const reciter = RECITERS.find((r) => r.id === d.reciter) ?? RECITERS[0];
  const freeCount = useMemo(() => mood.tracks.filter((t) => t.free).length, [mood]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.void }}>
      <GlowOrbs colors={[mood.colors[1], mood.colors[0]]} />
      <Stars count={22} />
      <Screen transparent>
        <AppHeader back subtitle="Sakinah · Listen & Breathe" right={premium ? <Pill label="Tariq+" tone="gold" icon="star-four-points" /> : <View />} />

        <View style={{ alignItems: 'center', gap: 4 }}>
          <BreathingOrb colors={[mood.colors[1], mood.colors[0]]} size={150} period={track && status.playing ? 2600 : 4200}>
            <Icon name={mood.icon} size={40} color="#fff" />
            <T v="arabic" color="#fff" style={{ fontSize: 22, lineHeight: 34 }}>{mood.ar}</T>
          </BreathingOrb>
          <T v="headlineMd">{mood.title}</T>
          <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>{mood.blurb}</T>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {MOODS.map((m) => {
            const active = m.id === moodId;
            return (
              <Pressable key={m.id} onPress={() => setMoodId(m.id)}>
                <LinearGradient
                  colors={[m.colors[1], m.colors[0]]}
                  style={{ width: 104, height: 92, borderRadius: radius.lg, padding: 10, justifyContent: 'space-between', borderWidth: active ? 2 : 1, borderColor: active ? colors.gold : 'rgba(255,255,255,0.1)', opacity: active ? 1 : 0.75 }}
                >
                  <Icon name={m.icon} size={24} color="#fff" />
                  <T v="labelMd" color="#fff" numberOfLines={2}>{m.title}</T>
                </LinearGradient>
              </Pressable>
            );
          })}
        </ScrollView>

        <SectionHeader title={`${mood.title} tracks`} subtitle={premium ? `${mood.tracks.length} tracks` : `${freeCount} free · ${mood.tracks.length - freeCount} with Tariq+`} />
        {notice ? (
          <Card variant="gold"><T v="bodySm">{notice}</T></Card>
        ) : null}
        {mood.tracks.map((t) => {
          const locked = !t.free && !premium;
          const current = track?.id === t.id;
          return (
            <Pressable key={t.id} onPress={() => (current && status.playing ? player.pause() : current ? player.play() : choose(t))}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  padding: 14,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: current ? colors.gold : colors.glassStroke,
                  backgroundColor: current ? 'rgba(245,200,105,0.12)' : 'rgba(13,21,39,0.7)',
                  opacity: locked ? 0.6 : 1,
                }}
              >
                <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: locked ? 'rgba(255,255,255,0.06)' : `${mood.colors[1]}` }}>
                  <Icon name={locked ? 'lock' : current && status.playing ? 'pause' : t.kind === 'naat' ? 'microphone-variant' : 'play'} size={20} color={locked ? colors.gold : '#fff'} />
                </View>
                <View style={{ flex: 1 }}>
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{t.title}</T>
                  <T v="bodySm" color={colors.textMuted} numberOfLines={2}>{t.subtitle}</T>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <T v="labelMd" color={colors.textFaint}>{t.minutes} min</T>
                  {t.kind === 'naat' && !t.url ? <Pill label="Soon" tone="neutral" /> : locked ? <Pill label="Tariq+" tone="gold" /> : t.free && !premium ? <Pill label="Free" tone="emerald" /> : null}
                </View>
              </View>
            </Pressable>
          );
        })}

        <BreathExercise mood={mood} />

        <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>
          Recitation by {reciter.name} (change it in the Quran reader). Voice-only naats will be added with licensed audio. No music is used.
        </T>
        <View style={{ height: track ? 140 : 20 }} />
      </Screen>

      {track ? (
        <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: insets.bottom + 12 }}>
          <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
            <LinearGradient colors={[mood.colors[1], '#0B1528']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 12, gap: 10 }}>
              <Row gap={12}>
                <Pressable
                  onPress={() => (status.playing ? player.pause() : player.play())}
                  style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Icon name={status.playing ? 'pause' : 'play'} size={24} color={colors.onGold} />
                </Pressable>
                <View style={{ flex: 1 }}>
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{track.title}</T>
                  <T v="bodySm" color={colors.textMuted} numberOfLines={1}>
                    {queue.length ? `Ayah ${queue[pos]?.surah}:${queue[pos]?.ayah} · ${pos + 1}/${queue.length}` : 'Naat'}
                  </T>
                </View>
                <IconButton icon="close" onPress={() => { player.pause(); setTrack(null); setTimer(0); }} />
              </Row>
              <Row gap={6}>
                <Icon name="timer-outline" size={16} color={colors.textMuted} />
                <T v="labelMd" color={colors.textMuted}>Sleep timer</T>
                {TIMERS.map((m) => (
                  <Chip key={m} label={m ? `${m}m` : 'Off'} active={timer === m} onPress={() => setTimer(m)} />
                ))}
              </Row>
            </LinearGradient>
          </View>
        </View>
      ) : null}
    </View>
  );
}
