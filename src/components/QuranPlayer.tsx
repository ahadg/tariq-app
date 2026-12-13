// The Quran reader's player, in the style of the Sakinah player: a mini player
// at the bottom of the surah, and a full-screen "now playing" view with the
// ayah, its meaning, speed, repeat, a sleep timer and the offline download.
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlowOrbs } from './Ambient';
import { ReciterRow } from './ReciterRow';
import { Card, Chip, Icon, IconButton, Pill, Row, T } from './ui';
import { RATES, useReaderSettings } from '@/data/readerSettings';
import { langById, TRANSLATION_LANGS, useTranslationLang } from '@/lib/translations';
import { offlineSupported } from '@/lib/recitation';
import { colors, fonts, radius, space } from '@/theme/tokens';

export const SLEEP_TIMERS = [0, 15, 30, 60];
const GLOW = ['#1E5F74', '#6B4E9B'];

export type PlayerView = {
  surahName: string;
  surah: number;
  ayah: number;
  total: number;
  arabic?: string;
  meaning?: string;
  /** e.g. "Mishary Rashid Alafasy" or "Now: …, then meaning" */
  voiceLine: string;
  playing: boolean;
  buffering: boolean;
  /** 0..1 through the current ayah */
  progress: number;
  continuous: boolean;
  timer: number;
  saved: boolean;
  dl: { done: number; total: number } | null;
  hifzLine?: string;
};
export type PlayerActions = {
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStop: () => void;
  onRepeat: () => void;
  setTimer: (m: number) => void;
  onDownload: () => void;
};

function DownloadButton({ saved, dl, onPress }: { saved: boolean; dl: PlayerView['dl']; onPress: () => void }) {
  if (!offlineSupported) return <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Offline download works in the mobile app.</T>;
  return (
    <Pressable accessibilityRole="button" onPress={dl ? undefined : onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: radius.full, borderWidth: 1, borderColor: saved ? colors.emeraldStroke : colors.goldStroke, backgroundColor: saved ? colors.emeraldSoft : colors.goldSoft, opacity: pressed ? 0.7 : 1 })}>
      {dl ? <ActivityIndicator size="small" color={colors.gold} /> : <Icon name={saved ? 'check-circle' : 'download'} size={18} color={saved ? colors.emeraldBright : colors.gold} />}
      <T v="labelMd" color={saved ? colors.emeraldBright : colors.gold}>{dl ? `Downloading ${Math.round((dl.done / Math.max(1, dl.total)) * 100)}%` : saved ? 'Saved offline, plays without pauses · tap to remove' : 'Download surah to play without internet'}</T>
    </Pressable>
  );
}

/** The bar at the bottom of the reader while a recitation is on. Tap it to open the full player. */
/** Tap to step through the speeds. Shares the reader setting, so it matches the full player. */
function SpeedChip() {
  const rs = useReaderSettings();
  const i = Math.max(0, RATES.findIndex((x) => x.rate === (rs.rate || 1)));
  const cur = RATES[i] ?? RATES[1];
  const next = RATES[(i + 1) % RATES.length];
  const off = cur.rate !== 1;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Speed ${cur.label}. Tap for ${next.label}`} hitSlop={6} onPress={() => rs.set({ rate: next.rate })} style={({ pressed }) => ({ minWidth: 44, paddingHorizontal: 8, paddingVertical: 5, borderRadius: radius.full, borderWidth: 1, alignItems: 'center', borderColor: off ? colors.gold : colors.goldStroke, backgroundColor: off ? colors.goldSoft : 'transparent', opacity: pressed ? 0.7 : 1 })}>
      <T v="labelMd" color={off ? colors.gold : colors.textMuted}>{cur.label}</T>
    </Pressable>
  );
}

export function MiniPlayer({ v, a, onExpand }: { v: PlayerView; a: PlayerActions; onExpand: () => void }) {
  return (
    <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
      <LinearGradient colors={['#173A4A', '#0B1528']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 12, gap: 8 }}>
        <Row gap={12}>
          <Pressable accessibilityRole="button" accessibilityLabel={v.playing ? 'Pause' : 'Play'} onPress={a.onToggle} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
            {v.buffering && !v.playing ? <ActivityIndicator color={colors.onGold} /> : <Icon name={v.playing ? 'pause' : 'play'} size={24} color={colors.onGold} />}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Open the full-screen player" onPress={onExpand} style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{v.hifzLine ? 'Hifz · ' : `${v.surahName} · `}Ayah {v.ayah}<T v="bodySm" color={colors.textMuted}> / {v.total}</T></T>
            <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{v.hifzLine ?? v.voiceLine}{v.saved ? ' · offline' : ''}</T>
          </Pressable>
          <SpeedChip />
          <IconButton icon="skip-next" label="Next ayah" onPress={a.onNext} />
          <IconButton icon="arrow-expand" label="Open the full-screen player" onPress={onExpand} />
          <IconButton icon="close" label="Stop" onPress={a.onStop} />
        </Row>
        <View style={{ height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(((v.ayah - 1 + v.progress) / Math.max(1, v.total)) * 100)}%`, height: 3, backgroundColor: colors.gold }} />
        </View>
      </LinearGradient>
    </View>
  );
}

/** Full-screen player: the ayah playing now, with its meaning, and every control. */
export function QuranNowPlaying({ visible, onClose, v, a }: { visible: boolean; onClose: () => void; v: PlayerView; a: PlayerActions }) {
  const insets = useSafeAreaInsets();
  const { lang, setLang } = useTranslationLang();
  const l = langById(lang);
  const rs = useReaderSettings();
  const [picker, setPicker] = useState(false);
  const arSize = Math.max(28, Math.min(40, rs.arabicSize + 2));
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.void }}>
        <GlowOrbs colors={GLOW} />
        <View style={{ flex: 1, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 16, paddingHorizontal: space.margin, gap: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <IconButton icon="chevron-down" label="Back to the surah" onPress={onClose} />
            <View style={{ alignItems: 'center', flex: 1 }}>
              <T v="labelXs" color={colors.textMuted}>Quran · {v.hifzLine ? 'Hifz' : 'Recitation'}</T>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{v.surahName}</T>
            </View>
            <IconButton icon="translate" label="Meaning language" color={colors.gold} onPress={() => setPicker((x) => !x)} />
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
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Pill label={`${v.surahName} ${v.surah}:${v.ayah}`} tone="gold" center />
              <T v="labelXs" color={colors.textFaint}>{v.hifzLine ?? v.voiceLine}</T>
            </View>
            {v.arabic ? <T v="quran" style={{ textAlign: 'center', writingDirection: 'rtl', fontSize: arSize, lineHeight: Math.round(arSize * 2.1) }}>{v.arabic}</T> : null}
            <View style={{ gap: 6 }}>
              <T v="labelXs" color={colors.gold} style={{ textAlign: 'center' }}>{l.native}</T>
              {v.meaning ? (
                <T v="bodyLg" style={{ textAlign: l.rtl ? 'right' : 'center', writingDirection: l.rtl ? 'rtl' : 'ltr', fontSize: l.rtl ? 20 : 17, lineHeight: l.rtl ? 36 : 26 }}>{v.meaning}</T>
              ) : (
                <ActivityIndicator color={colors.gold} />
              )}
            </View>
          </ScrollView>

          {/* Where we are in the surah */}
          <View style={{ gap: 6 }}>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <LinearGradient colors={[colors.goldDim, colors.goldBright]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${Math.round(((v.ayah - 1 + v.progress) / Math.max(1, v.total)) * 100)}%`, height: 5 }} />
            </View>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd" color={colors.textMuted}>Ayah {v.ayah}</T>
              <T v="labelMd" color={colors.textMuted}>{v.total} ayahs</T>
            </Row>
          </View>

          {/* Controls */}
          <Row style={{ justifyContent: 'center', gap: 22 }}>
            <IconButton icon={v.continuous ? 'repeat' : 'repeat-once'} label={v.continuous ? 'Playing on: tap to stop after each ayah' : 'One ayah at a time: tap to play on'} color={v.continuous ? colors.textMuted : colors.gold} onPress={a.onRepeat} />
            <IconButton icon="skip-previous" label="Previous ayah" onPress={a.onPrev} />
            <Pressable accessibilityRole="button" accessibilityLabel={v.playing ? 'Pause' : 'Play'} onPress={a.onToggle} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
              {v.buffering && !v.playing ? <ActivityIndicator color={colors.onGold} /> : <Icon name={v.playing ? 'pause' : 'play'} size={36} color={colors.onGold} />}
            </Pressable>
            <IconButton icon="skip-next" label="Next ayah" onPress={a.onNext} />
            <IconButton icon="stop" label="Stop" onPress={() => { a.onStop(); onClose(); }} />
          </Row>

          <Row gap={6} style={{ justifyContent: 'center' }}>
            <Icon name="speedometer" size={16} color={colors.textMuted} />
            {RATES.map((x) => (
              <Chip key={x.rate} label={x.label} active={rs.rate === x.rate} onPress={() => rs.set({ rate: x.rate })} />
            ))}
          </Row>
          <Row gap={6} style={{ justifyContent: 'center' }}>
            <Icon name="timer-outline" size={16} color={colors.textMuted} />
            <T v="labelMd" color={colors.textMuted}>Sleep timer</T>
            {SLEEP_TIMERS.map((m) => (
              <Chip key={m} label={m ? `${m}m` : 'Off'} active={v.timer === m} onPress={() => a.setTimer(m)} />
            ))}
          </Row>
          <DownloadButton saved={v.saved} dl={v.dl} onPress={a.onDownload} />
          <Row><ReciterRow compact /></Row>
        </View>
      </View>
    </Modal>
  );
}
