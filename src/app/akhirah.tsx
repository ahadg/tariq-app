// Dunya & Akhirah (free): reflections on how short this life is and what
// comes after, from the Quran, with a reminder and a prompt to act on.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import { Stars } from '@/components/Ambient';
import { AppHeader, Card, Chip, GhostButton, Icon, Pill, Row, Screen, SectionHeader, T } from '@/components/ui';
import { useDevotion } from '@/data/DevotionContext';
import { surahByNumber } from '@/data/quran';
import { REFLECTION_THEMES, type Reflection, type ReflectionTheme } from '@/data/reflections';
import { getAyahs } from '@/lib/quranText';
import { ayahSource } from '@/lib/recitation';
import { colors, fonts, radius, space } from '@/theme/tokens';

const JOURNEY_ICONS = ['candle', 'grave-stone', 'weather-night', 'bullhorn-outline', 'scale-balance', 'gate'] as const;

const refLabel = ([s, a, b]: Reflection['ref']) => `${surahByNumber(s).name} ${s}:${a}${b > a ? `–${b}` : ''}`;

/** Animated hourglass that flips every few seconds. */
function Hourglass() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2600),
        Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
        Animated.delay(2600),
        Animated.timing(v, { toValue: 2, duration: 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View style={{ transform: [{ rotate: v.interpolate({ inputRange: [0, 2], outputRange: ['0deg', '360deg'] }) }] }}>
      <Icon name="timer-sand" size={42} color={colors.gold} />
    </Animated.View>
  );
}

/** Dunya vs Akhirah: the dunya bar shrinks to a sliver against "forever". */
function TwoLives() {
  const w = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.timing(w, { toValue: 0.02, duration: 2600, delay: 400, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [w]);
  return (
    <Card variant="raised" style={{ gap: 12 }}>
      <T v="headlineSm">Two lives</T>
      <View style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="labelMd" color={colors.gold}>Dunya</T>
          <T v="labelMd" color={colors.textMuted}>about 60–70 years</T>
        </Row>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
          <Animated.View style={{ height: '100%', borderRadius: 5, backgroundColor: colors.gold, width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="labelMd" color={colors.emeraldBright}>Akhirah</T>
          <T v="labelMd" color={colors.textMuted}>forever · خَالِدِينَ فِيهَا أَبَدًا</T>
        </Row>
        <LinearGradient colors={[colors.emerald, colors.emeraldBright, '#A7F3D0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 10, borderRadius: 5 }} />
      </View>
      <T v="bodySm" color={colors.textMuted}>
        “The lifespans of my ummah are between sixty and seventy.” (Tirmidhi 3550). Measured against forever, it is a single breath.
      </T>
    </Card>
  );
}

function ReflectionCard({ theme, item, onPlay, playing }: { theme: ReflectionTheme; item: Reflection; onPlay: () => void; playing: boolean }) {
  const fade = useRef(new Animated.Value(0)).current;
  const [done, setDone] = useState(false);
  useEffect(() => {
    fade.setValue(0);
    setDone(false);
    Animated.timing(fade, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [item.id, fade]);

  const [s, a, b] = item.ref;
  const ayahs = useMemo(() => getAyahs(s).slice(a - 1, b), [s, a, b]);

  return (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={theme.colors} style={{ padding: space.lg, gap: space.md }}>
          <Stars count={14} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Pill label={refLabel(item.ref)} tone="gold" icon="book-open-variant" />
            <Pressable onPress={onPlay} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name={playing ? 'pause-circle' : 'play-circle'} size={26} color={colors.gold} />
              <T v="labelMd" color={colors.gold}>Listen</T>
            </Pressable>
          </Row>
          {ayahs.map((x) => (
            <T key={x.n} v="quran" color={colors.goldBright} style={{ textAlign: 'center', fontSize: 24, lineHeight: 48 }}>{x.ar}</T>
          ))}
          <T v="quote" color={colors.text}>“{ayahs.map((x) => x.en).join(' ')}”</T>
          <View style={{ height: 1, backgroundColor: colors.glassStroke }} />
          <T v="bodyMd" color={colors.textMuted}>{item.reminder}</T>
          <View style={{ padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.06)', gap: 4 }}>
            <T v="labelXs" color={colors.emeraldBright}>Reflect</T>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{item.prompt}</T>
          </View>
          <GhostButton label={done ? 'Reflected · JazakAllahu khayran' : 'I reflected on this'} icon={done ? 'check-decagram' : 'lightbulb-on-outline'} tone={done ? 'emerald' : 'gold'} onPress={() => setDone(true)} />
        </LinearGradient>
      </View>
    </Animated.View>
  );
}

export default function AkhirahScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const initialTheme = REFLECTION_THEMES.find((t) => t.items.some((i) => i.id === params.id)) ?? REFLECTION_THEMES[0];
  const [themeId, setThemeId] = useState(initialTheme.id);
  const theme = REFLECTION_THEMES.find((t) => t.id === themeId)!;
  const [index, setIndex] = useState(() => Math.max(0, initialTheme.items.findIndex((i) => i.id === params.id)));
  const item = theme.items[Math.min(index, theme.items.length - 1)];

  const d = useDevotion();
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [queue, setQueue] = useState<number[]>([]);
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!status.didJustFinish || queue.length === 0) return;
    const [, ...rest] = queue;
    setQueue(rest);
    if (rest.length) {
      player.replace({ uri: ayahSource(d.reciter, item.ref[0], rest[0]) });
      player.play();
    }
  }, [status.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    player.pause();
    setQueue([]);
  }, [item.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = () => {
    if (queue.length && status.playing) return player.pause();
    if (queue.length) return player.play();
    const [s, a, b] = item.ref;
    const q = Array.from({ length: b - a + 1 }, (_, i) => a + i);
    setQueue(q);
    player.replace({ uri: ayahSource(d.reciter, s, q[0]) });
    player.play();
  };

  return (
    <Screen>
      <AppHeader back subtitle="Dunya & Akhirah" />

      <Row gap={14}>
        <Hourglass />
        <View style={{ flex: 1 }}>
          <T v="headlineMd">This life is a journey, not the destination</T>
          <T v="bodySm" color={colors.textMuted}>“The life of this world is but the enjoyment of delusion.” (3:185)</T>
        </View>
      </Row>

      {/* Entry to the Journey of the Soul */}
      <Pressable onPress={() => router.push('/journey')}>
        <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(129,140,248,0.5)' }}>
          <LinearGradient colors={['#1E1B4B', '#0F3B30']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: space.md, gap: 10 }}>
            <Stars count={16} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Pill label="Journey of the Soul" tone="gold" icon="timeline-text-outline" />
              <Icon name="chevron-right" size={20} color={colors.gold} />
            </Row>
            <T v="headlineSm">Death · Grave · Barzakh · Resurrection · Jannah</T>
            <Row gap={6}>
              {JOURNEY_ICONS.map((ic, i) => (
                <Row key={ic} gap={6}>
                  <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' }}>
                    <Icon name={ic} size={16} color={colors.goldBright} />
                  </View>
                  {i < JOURNEY_ICONS.length - 1 ? <View style={{ width: 8, height: 1, backgroundColor: colors.goldStroke }} /> : null}
                </Row>
              ))}
            </Row>
            <T v="bodySm" color={colors.textMuted}>What every soul will pass through, and the deeds that make each stage easier.</T>
          </LinearGradient>
        </View>
      </Pressable>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {REFLECTION_THEMES.map((t) => (
          <Chip key={t.id} label={t.title} active={t.id === themeId} onPress={() => { setThemeId(t.id); setIndex(0); }} />
        ))}
      </ScrollView>

      <ReflectionCard theme={theme} item={item} onPlay={play} playing={queue.length > 0 && status.playing} />

      <Row style={{ justifyContent: 'space-between' }}>
        <GhostButton label="Previous" icon="chevron-left" onPress={() => setIndex((i) => Math.max(0, i - 1))} />
        <Row gap={6}>
          {theme.items.map((x, i) => (
            <View key={x.id} style={{ width: i === index ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === index ? colors.gold : colors.glassStrokeStrong }} />
          ))}
        </Row>
        <GhostButton label="Next" icon="chevron-right" onPress={() => setIndex((i) => Math.min(theme.items.length - 1, i + 1))} />
      </Row>

      <TwoLives />

      <SectionHeader title="All reflections" subtitle={`${REFLECTION_THEMES.reduce((a, t) => a + t.items.length, 0)} ayat to sit with`} />
      {REFLECTION_THEMES.map((t) => (
        <Card key={t.id} onPress={() => { setThemeId(t.id); setIndex(0); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <LinearGradient colors={t.colors} style={{ width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={t.icon} size={22} color={colors.gold} />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{t.title}</T>
            <T v="bodySm" color={colors.textMuted}>{t.subtitle} · {t.items.length} reflections</T>
          </View>
          <Icon name="chevron-right" size={20} color={colors.textFaint} />
        </Card>
      ))}
    </Screen>
  );
}
