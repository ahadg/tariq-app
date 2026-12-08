// Sakinah: calming listening by mood (Sleep, Calm, Anxiety, Motivation,
// Naat & Nasheed) + a free "breathe with dhikr" exercise. A few tracks per
// mood are free; the rest are Tariq+.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Easing, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BreathingOrb, GlowOrbs, Stars } from '@/components/Ambient';
import { AppHeader, Card, Chip, Icon, IconButton, Pill, Row, Screen, SectionHeader, T } from '@/components/ui';
import { reciterById, reciterLabel } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { BREATH, MOODS, type Mood, type Track } from '@/data/sakinah';
import { ayahSource, countDownloaded, deleteAyahs, downloadAyahs, offlineSupported } from '@/lib/recitation';
import { sakinahVoices, useSakinahSettings } from '@/data/sakinahSettings';
import { SakinahSettingsSheet } from '@/components/SakinahSettings';
import { getAyah } from '@/lib/quranText';
import { surahByNumber } from '@/data/quran';
import { langById, surahTranslation, TRANSLATION_LANGS, useTranslationLang } from '@/lib/translations';
import { useEntitlement } from '@/premium/entitlement';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const TIMERS = [0, 15, 30, 60];

/** One clip to play: an ayah in one voice. `idx` is the ayah's place in the track. */
type QItem = { surah: number; ayah: number; voice: string; idx: number };
const trackAyahs = (t: Track) =>
  t.kind === 'quran' ? t.segments.flatMap(([s, a, b]) => Array.from({ length: b - a + 1 }, (_, i) => ({ surah: s, ayah: a + i }))) : [];
/** Each ayah in every chosen voice, e.g. Arabic then the Urdu translation. */
const buildQueue = (t: Track, voices: string[]): QItem[] => trackAyahs(t).flatMap((x, idx) => voices.map((voice) => ({ ...x, voice, idx })));
const isSaved = (t: Track, voices: string[]) => voices.every((v) => countDownloaded(v, trackAyahs(t)) === trackAyahs(t).length);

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

type NowPlayingProps = {
  visible: boolean;
  onClose: () => void;
  track: Track;
  mood: Mood;
  item?: QItem;
  voice?: string;
  pos: number;
  count: number;
  playing: boolean;
  buffering: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  timer: number;
  setTimer: (m: number) => void;
  saved: boolean;
  dl: { done: number; total: number } | null;
  onDownload: () => void;
};

/** Full-screen player over the mini player: the ayah playing now, with its translation. */
function NowPlaying(p: NowPlayingProps) {
  const insets = useSafeAreaInsets();
  const { lang, setLang } = useTranslationLang();
  const l = langById(lang);
  const [picker, setPicker] = useState(false);
  const [text, setText] = useState<{ key: string; value?: string; error?: boolean }>({ key: '' });
  const key = p.item ? `${lang}:${p.item.surah}:${p.item.ayah}` : '';
  useEffect(() => {
    if (!p.item || !p.visible) return;
    const { surah, ayah } = p.item;
    let live = true;
    setText({ key });
    surahTranslation(lang, surah)
      .then((list) => live && setText({ key, value: list[ayah - 1] }))
      .catch(() => live && setText({ key, error: true }));
    return () => {
      live = false;
    };
  }, [key, p.visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const ar = p.item ? getAyah(p.item.surah, p.item.ayah) : undefined;
  const surah = p.item ? surahByNumber(p.item.surah) : undefined;

  return (
    <Modal visible={p.visible} animationType="slide" onRequestClose={p.onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.void }}>
        <GlowOrbs colors={[p.mood.colors[1], p.mood.colors[0]]} />
        <View style={{ flex: 1, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 16, paddingHorizontal: space.margin, gap: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <IconButton icon="chevron-down" label="Back to the list" onPress={p.onClose} />
            <View style={{ alignItems: 'center', flex: 1 }}>
              <T v="labelXs" color={colors.textMuted}>Sakinah · {p.mood.title}</T>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{p.track.title}</T>
            </View>
            <IconButton icon="translate" label="Translation language" color={colors.gold} onPress={() => setPicker((x) => !x)} />
          </Row>

          {picker ? (
            <Card variant="raised" style={{ maxHeight: 320, padding: 8 }}>
              <ScrollView>
                {TRANSLATION_LANGS.map((x) => (
                  <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ selected: x.id === lang }} onPress={() => { setLang(x.id); setPicker(false); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 8, borderRadius: radius.md, backgroundColor: x.id === lang ? colors.goldSoft : 'transparent' }}>
                    <View style={{ flex: 1 }}>
                      <T v="bodyMd" color={x.id === lang ? colors.gold : colors.text}>{x.native} <T v="bodySm" color={colors.textMuted}>· {x.label}</T></T>
                      <T v="bodySm" color={colors.textFaint}>{x.source}</T>
                    </View>
                    {x.id === lang ? <Icon name="check" size={18} color={colors.gold} /> : null}
                  </Pressable>
                ))}
              </ScrollView>
            </Card>
          ) : null}

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: space.lg, paddingVertical: space.md }}>
            {p.item && ar ? (
              <>
                <View style={{ alignItems: 'center', gap: 4 }}>
                  <Pill label={`${surah?.name} ${p.item.surah}:${p.item.ayah}`} tone="gold" center />
                  <T v="labelXs" color={colors.textFaint}>Ayah {p.pos + 1} of {p.count}{p.voice ? ` · ${p.voice}` : ''}</T>
                </View>
                <T v="quran" style={{ textAlign: 'center', writingDirection: 'rtl', fontSize: 30, lineHeight: 62 }}>{ar.ar}</T>
                <View style={{ gap: 6 }}>
                  <T v="labelXs" color={colors.gold} style={{ textAlign: 'center' }}>{l.native}</T>
                  {text.key === key && text.value ? (
                    <T v="bodyLg" color={colors.text} style={{ textAlign: l.rtl ? 'right' : 'center', writingDirection: l.rtl ? 'rtl' : 'ltr', fontSize: l.rtl ? 20 : 17, lineHeight: l.rtl ? 36 : 26 }}>{text.value}</T>
                  ) : text.key === key && text.error ? (
                    <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Couldn’t load the {l.label} translation. Connect to the internet once and it will be saved for offline use.</T>
                  ) : (
                    <ActivityIndicator color={colors.gold} />
                  )}
                </View>
              </>
            ) : (
              <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>Voice-only naat, no translation.</T>
            )}
          </ScrollView>

          {/* Controls */}
          <Row style={{ justifyContent: 'center', gap: 28 }}>
            <IconButton icon="skip-previous" label="Previous ayah" onPress={p.onPrev} />
            <Pressable accessibilityRole="button" accessibilityLabel={p.playing ? 'Pause' : 'Play'} onPress={p.onToggle} style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
              {p.buffering && !p.playing ? <ActivityIndicator color={colors.onGold} /> : <Icon name={p.playing ? 'pause' : 'play'} size={34} color={colors.onGold} />}
            </Pressable>
            <IconButton icon="skip-next" label="Next ayah" onPress={p.onNext} />
          </Row>
          {p.track.kind === 'quran' ? <DownloadRow saved={p.saved} dl={p.dl} onPress={p.onDownload} /> : null}
          <Row gap={6} style={{ justifyContent: 'center' }}>
            <Icon name="timer-outline" size={16} color={colors.textMuted} />
            <T v="labelMd" color={colors.textMuted}>Timer</T>
            {TIMERS.map((m) => (
              <Chip key={m} label={m ? `${m}m` : 'Off'} active={p.timer === m} onPress={() => p.setTimer(m)} />
            ))}
          </Row>
        </View>
      </View>
    </Modal>
  );
}

function DownloadRow({ saved, dl, onPress }: { saved: boolean; dl: { done: number; total: number } | null; onPress: () => void }) {
  if (!offlineSupported) return <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Offline download works in the mobile app.</T>;
  return (
    <Pressable accessibilityRole="button" onPress={dl ? undefined : onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: radius.full, borderWidth: 1, borderColor: saved ? colors.emeraldStroke : colors.goldStroke, backgroundColor: saved ? colors.emeraldSoft : colors.goldSoft, opacity: pressed ? 0.7 : 1 })}>
      {dl ? <ActivityIndicator size="small" color={colors.gold} /> : <Icon name={saved ? 'check-circle' : 'download'} size={18} color={saved ? colors.emeraldBright : colors.gold} />}
      <T v="labelMd" color={saved ? colors.emeraldBright : colors.gold}>{dl ? `Downloading ${dl.done}/${dl.total}` : saved ? 'Saved for offline · tap to remove' : 'Download to play without internet'}</T>
    </Pressable>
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
  const [full, setFull] = useState(false);
  // Offline downloads: which tracks are fully saved, and one download at a time.
  const ss = useSakinahSettings();
  const voices = sakinahVoices(ss, d.reciter);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dl, setDl] = useState<{ id: string; done: number; total: number } | null>(null);
  const [dlVersion, setDlVersion] = useState(0);
  const saved = useMemo(() => {
    const out = new Set<string>();
    if (!offlineSupported) return out;
    for (const m of MOODS) for (const t of m.tracks) if (t.kind === 'quran' && isSaved(t, voices)) out.add(t.id);
    return out;
  }, [voices.join(), dlVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const lang = useTranslationLang((x) => x.lang);
  const download = async (t: Track) => {
    if (t.kind !== 'quran' || dl) return;
    const q = trackAyahs(t);
    if (saved.has(t.id)) {
      Alert.alert('Remove download?', `“${t.title}” will stream again when you play it.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => { voices.forEach((v) => deleteAyahs(v, q)); setDlVersion((v) => v + 1); } },
      ]);
      return;
    }
    const total = q.length * voices.length;
    setDl({ id: t.id, done: 0, total });
    try {
      // Every voice you hear (e.g. Arabic and the Urdu translation).
      for (let i = 0; i < voices.length; i++) await downloadAyahs(voices[i], q, (done) => setDl({ id: t.id, done: i * q.length + done, total }));
      // Save the translation too, so it shows offline.
      await Promise.all([...new Set(q.map((x) => x.surah))].map((sn) => surahTranslation(lang, sn).catch(() => undefined)));
    } catch {
      setNotice('Download stopped. Check your connection and try again; what was saved is kept.');
    } finally {
      setDl(null);
      setDlVersion((v) => v + 1);
    }
  };

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  const playAt = (q: QItem[], i: number) => {
    player.replace({ uri: ayahSource(q[i].voice, q[i].surah, q[i].ayah) });
    player.play();
    setPos(i);
  };

  useEffect(() => {
    if (!status.didJustFinish || !track) return;
    if (pos + 1 < queue.length) playAt(queue, pos + 1);
    else if (timer > 0 || useSakinahSettings.getState().repeat) playAt(queue, 0); // loop while a sleep timer runs, or on repeat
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
    const q = buildQueue(t, voices);
    setTrack(t);
    setQueue(q);
    playAt(q, 0);
    if (ss.timer && !timer) setTimer(ss.timer);
    if (ss.autoOpen) setFull(true);
  };

  // Previous/next move a whole ayah (all its voices).
  const firstOf = (idx: number) => queue.findIndex((x) => x.idx === idx);
  const prev = () => (queue.length ? playAt(queue, Math.max(0, firstOf(Math.max(0, (queue[pos]?.idx ?? 0) - 1)))) : player.seekTo(0));
  const next = () => {
    const i = firstOf((queue[pos]?.idx ?? 0) + 1);
    if (queue.length && i > 0) playAt(queue, i);
  };
  const ayahCount = queue.length ? queue[queue.length - 1].idx + 1 : 0;
  const reciter = voices.map((v) => reciterLabel(reciterById(v))).join(' + ');
  const freeCount = useMemo(() => mood.tracks.filter((t) => t.free).length, [mood]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.void }}>
      <GlowOrbs colors={[mood.colors[1], mood.colors[0]]} />
      <Stars count={22} />
      <Screen transparent>
        <AppHeader back subtitle="Sakinah" right={<IconButton icon="cog-outline" label="Sakinah settings" color={colors.gold} onPress={() => setSettingsOpen(true)} />} />
        <SakinahSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />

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
                  <Row gap={4}>
                    {saved.has(t.id) ? <Icon name="download-circle" size={14} color={colors.emeraldBright} /> : dl?.id === t.id ? <ActivityIndicator size="small" color={colors.gold} /> : null}
                    <T v="labelMd" color={colors.textFaint}>{t.minutes} min</T>
                  </Row>
                  {t.kind === 'naat' && !t.url ? <Pill label="Soon" tone="neutral" /> : locked ? <Pill label="Tariq+" tone="gold" /> : t.free && !premium ? <Pill label="Free" tone="emerald" /> : null}
                </View>
              </View>
            </Pressable>
          );
        })}

        <BreathExercise mood={mood} />

        <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>
          Playing: {reciter}. Change it with the gear at the top. Voice-only naats will be added with licensed audio. No music is used.
        </T>
        <View style={{ height: track ? 140 : 20 }} />
      </Screen>

      {track ? (
        <NowPlaying
          visible={full}
          onClose={() => setFull(false)}
          track={track}
          mood={MOODS.find((m) => m.tracks.some((x) => x.id === track.id)) ?? mood}
          item={queue[pos]}
          pos={queue[pos]?.idx ?? 0}
          count={ayahCount}
          voice={queue[pos] ? reciterLabel(reciterById(queue[pos].voice)) : undefined}
          playing={status.playing}
          buffering={status.isBuffering}
          onToggle={() => (status.playing ? player.pause() : player.play())}
          onPrev={prev}
          onNext={next}
          timer={timer}
          setTimer={setTimer}
          saved={saved.has(track.id)}
          dl={dl?.id === track.id ? dl : null}
          onDownload={() => download(track)}
        />
      ) : null}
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
                <Pressable accessibilityRole="button" accessibilityLabel="Open the player with translation" onPress={() => setFull(true)} style={{ flex: 1 }}>
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{track.title}</T>
                  <T v="bodySm" color={colors.textMuted} numberOfLines={1}>
                    {queue.length ? `Ayah ${queue[pos]?.surah}:${queue[pos]?.ayah} · ${(queue[pos]?.idx ?? 0) + 1}/${ayahCount} · tap for translation` : 'Naat'}
                  </T>
                </Pressable>
                {track.kind === 'quran' && offlineSupported ? (
                  <IconButton icon={saved.has(track.id) ? 'check-circle' : dl?.id === track.id ? 'progress-download' : 'download'} label={saved.has(track.id) ? 'Saved offline' : 'Download for offline'} color={saved.has(track.id) ? colors.emeraldBright : colors.gold} onPress={() => download(track)} />
                ) : null}
                <IconButton icon="arrow-expand" label="Open the player with translation" onPress={() => setFull(true)} />
                <IconButton icon="close" label="Stop" onPress={() => { player.pause(); setTrack(null); setTimer(0); setFull(false); }} />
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
