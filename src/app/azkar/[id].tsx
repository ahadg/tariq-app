// One azkar category: tap each card to count its repetitions (free).
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { useLocalSearchParams } from 'expo-router';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AzkarSettingsSheet } from '@/components/AzkarSettings';
import { AppHeader, Card, Icon, IconButton, Pill, ProgressBar, Row, Screen, T } from '@/components/ui';
import { azkarCategory } from '@/data/azkar';
import { ARABIC_SIZES, reminderSet, useAzkarSettings } from '@/data/azkarSettings';
import { useDevotion } from '@/data/DevotionContext';
import { useReaderSettings } from '@/data/readerSettings';
import { sakinahVoices, SPEAKERS } from '@/data/sakinahSettings';
import { ayahSource } from '@/lib/recitation';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { usePresence } from '@/server/live';
import { fmtTime } from '@/lib/timeFormat';

export default function AzkarCategoryScreen() {
  usePresence('azkar'); // counts you in the live numbers while this screen is open
  const { id } = useLocalSearchParams<{ id: string }>();
  const cat = azkarCategory(id);
  const d = useDevotion();
  const settings = useAzkarSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [justOn, setJustOn] = useState(false);
  // Quranic azkar play ayah by ayah, in the voices chosen under Listening
  // (Arabic, its spoken meaning, or each ayah then its meaning).
  const rs = useReaderSettings();
  const voices = sakinahVoices({ mode: rs.listen, reciter: null, speaker: rs.speaker }, d.reciter);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [playing, setPlaying] = useState<{ id: string; queue: { surah: number; ayah: number; voice: string }[]; i: number } | null>(null);
  const start = (i: number, q: NonNullable<typeof playing>) => {
    setPlaying({ ...q, i });
    player.replace({ uri: ayahSource(q.queue[i].voice, q.queue[i].surah, q.queue[i].ayah) });
    player.play();
  };
  // Hadith azkar have no recording, so the phone's own voice reads the English
  // meaning. Only the meaning: a synthetic voice is never used for the Arabic.
  // Hearing the meaning does not count the dhikr.
  const [speaking, setSpeaking] = useState<string | null>(null);
  const speak = (itemId: string, text: string) => {
    Speech.stop();
    if (speaking === itemId) {
      setSpeaking(null);
      return;
    }
    if (playing) {
      player.pause();
      setPlaying(null);
    }
    setSpeaking(itemId);
    const done = () => setSpeaking((cur) => (cur === itemId ? null : cur));
    Speech.speak(text.replace(/\s*\.\.\.$/, '.'), { language: 'en-US', rate: 0.92, onDone: done, onStopped: done, onError: done });
  };
  useEffect(() => () => void Speech.stop(), []);
  const toggle = (itemId: string, ref: { surah: number; from: number; to: number }) => {
    if (speaking) {
      Speech.stop();
      setSpeaking(null);
    }
    if (playing?.id === itemId) {
      player.pause();
      setPlaying(null);
      return;
    }
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    const queue = [];
    for (let a = ref.from; a <= ref.to; a++) for (const voice of voices) queue.push({ surah: ref.surah, ayah: a, voice });
    start(0, { id: itemId, queue, i: 0 });
  };
  useEffect(() => {
    if (!status.didJustFinish || !playing) return;
    if (playing.i + 1 < playing.queue.length) start(playing.i + 1, playing);
    else {
      // Heard in full: count it once, like a tap on the card.
      const item = cat?.items.find((x) => x.id === playing.id);
      if (item) tap(item.id, item.repeat);
      setPlaying(null);
    }
  }, [status.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => player.pause(), [player]);
  if (!cat) return null;
  const p = d.categoryProgress(cat.id);
  const timed = !!reminderSet(cat.id);
  const reminder = settings.reminder(cat.id);
  const size = ARABIC_SIZES[settings.arabicSize];

  const tap = (itemId: string, repeat: number) => {
    const before = d.dhikrCount(cat.id, itemId);
    if (before >= repeat) return;
    d.countDhikr(cat.id, itemId, repeat);
    if (settings.haptics) {
      if (before + 1 >= repeat) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    settings.onSetStarted(cat.id).then((r) => r && setJustOn(true));
  };

  return (
    <Screen>
      <AppHeader back subtitle={cat.title} right={<IconButton icon="cog-outline" label="Azkar settings" color={colors.gold} onPress={() => setSettingsOpen(true)} />} />
      <AzkarSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Card variant="raised" style={{ alignItems: 'center', gap: 6 }}>
        <T v="arabic" color={colors.goldBright}>{cat.ar}</T>
        <T v="bodySm" color={colors.textMuted}>{cat.when}</T>
        <View style={{ alignSelf: 'stretch', gap: 4 }}>
          <ProgressBar value={p.total ? p.done / p.total : 0} tone="emerald" />
          <T v="labelMd" color={colors.emeraldBright} style={{ textAlign: 'center' }}>{p.done} of {p.total} completed today</T>
        </View>
      </Card>

      {timed ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Reminder settings" onPress={() => setSettingsOpen(true)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: reminder.enabled ? colors.goldStroke : colors.glassStroke, backgroundColor: reminder.enabled ? colors.goldSoft : colors.glass1, opacity: pressed ? 0.75 : 1 })}>
          <Icon name={reminder.enabled ? 'bell-ring' : 'bell-plus-outline'} size={20} color={colors.gold} />
          <T v="bodySm" style={{ flex: 1 }} color={reminder.enabled ? colors.text : colors.textMuted}>
            {reminder.enabled ? (justOn ? `Reminder on. We’ll remind you every day at ${fmtTime(reminder.time)}.` : `Reminder every day at ${fmtTime(reminder.time)}`) : 'Get a daily reminder for this'}
          </T>
          <T v="labelMd" color={colors.gold}>{reminder.enabled ? 'Change' : 'Set'}</T>
        </Pressable>
      ) : null}

      {cat.items.map((item, i) => {
        const count = d.dhikrCount(cat.id, item.id);
        const done = count >= item.repeat;
        const favKey = `${cat.id}:${item.id}`;
        const fav = d.favoriteAzkar.includes(favKey);
        return (
          <Pressable key={item.id} onPress={() => tap(item.id, item.repeat)}>
            <Card variant={done ? 'emerald' : 'glass'} style={{ gap: space.md }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Pill label={`${i + 1} · ${item.source}`} tone="neutral" />
                <Pressable hitSlop={8} onPress={() => d.toggleFavoriteDhikr(favKey)}>
                  <Icon name={fav ? 'star' : 'star-outline'} size={20} color={colors.gold} />
                </Pressable>
              </Row>
              <T v="arabic" style={{ ...size, textAlign: 'right' }} color={done ? colors.text : colors.goldBright}>{item.ar}</T>
              {item.latin && settings.showTransliteration ? <T v="bodySm" color={colors.gold} style={{ fontFamily: fonts.semibold }}>{item.latin}</T> : null}
              {settings.showTranslation ? <T v="bodyMd" color={colors.textMuted}>{item.en}</T> : null}
              {item.quran ? (() => {
                const ref = item.quran;
                const on = playing?.id === item.id;
                const now = on ? playing.queue[playing.i] : null;
                const meaning = now ? SPEAKERS.find((x) => x.id === now.voice)?.name : null;
                const label = on
                  ? `${meaning ? `Meaning in ${meaning}` : 'Reciting'}${ref.to > ref.from ? ` · ayah ${now!.ayah}` : ''}`
                  : rs.listen === 'both' ? 'Listen, then hear its meaning' : rs.listen === 'translation' ? 'Hear its meaning' : 'Listen';
                return (
                  <Pressable accessibilityRole="button" accessibilityLabel={on ? 'Stop' : label} hitSlop={6} onPress={() => toggle(item.id, ref)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1, borderColor: on ? colors.gold : colors.goldStroke, backgroundColor: on ? colors.goldSoft : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                    <Icon name={on ? 'stop-circle-outline' : 'play-circle-outline'} size={18} color={colors.gold} />
                    <T v="labelMd" color={colors.gold}>{label}</T>
                  </Pressable>
                );
              })() : (
                <Pressable accessibilityRole="button" accessibilityLabel={speaking === item.id ? 'Stop' : 'Hear its meaning'} hitSlop={6} onPress={() => speak(item.id, item.en)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1, borderColor: speaking === item.id ? colors.gold : colors.glassStrokeStrong, backgroundColor: speaking === item.id ? colors.goldSoft : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                  <Icon name={speaking === item.id ? 'stop-circle-outline' : 'account-voice'} size={18} color={speaking === item.id ? colors.gold : colors.textMuted} />
                  <T v="labelMd" color={speaking === item.id ? colors.gold : colors.textMuted}>{speaking === item.id ? 'Reading the meaning…' : 'Hear its meaning'}</T>
                </Pressable>
              )}
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="labelMd" color={colors.textMuted}>{done ? 'Completed' : item.quran ? 'Tap card or listen to count' : 'Tap card to count'}</T>
                <View style={{ minWidth: 72, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, backgroundColor: done ? colors.emerald : colors.goldSoft, alignItems: 'center' }}>
                  <T v="labelMd" color={done ? colors.onGold : colors.gold}>
                    {done ? '✓ ' : ''}{count} / {item.repeat}
                  </T>
                </View>
              </Row>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
