// Choose the Quran voice used everywhere in the app (free): a floating button
// that opens a bottom sheet with two tabs, Arabic reciters and spoken translations.
// Any voice can be previewed before choosing it.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RECITERS, ayahAudioUrl, reciterById, reciterLabel, type Reciter } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { colors, fonts, radius } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { Icon, type IconName, T } from './ui';

const SAMPLE_AYAH = 7; // the last ayah of Al-Fatihah
const ARABIC = RECITERS.filter((r) => !r.translation);
const TRANSLATIONS = RECITERS.filter((r) => r.translation);

type SheetTab = 'reciter' | 'translation';

/** Plays a short sample of a voice; one at a time. */
export function useVoicePreview() {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [sample, setSample] = useState<string | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);
  useEffect(() => {
    if (status.didJustFinish) setSample(null);
  }, [status.didJustFinish]);

  const listen = (id: string) => {
    if (sample === id) {
      player.pause();
      setSample(null);
      return;
    }
    player.replace({ uri: ayahAudioUrl(id, SAMPLE_AYAH) });
    player.play();
    setSample(id);
  };
  const stop = () => {
    if (sample) player.pause();
    setSample(null);
  };

  return { sample, listen, stop, loading: !!sample && !status.playing && !status.error, error: !!status.error };
}

/** One voice: play button on the left, tap the rest of the row to choose it. */
export function VoiceRow({ r, chosen, playing, loading, onListen, onChoose }: { r: Reciter; chosen: boolean; playing: boolean; loading: boolean; onListen: () => void; onChoose: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, borderColor: chosen ? colors.gold : colors.glassStroke, backgroundColor: chosen ? colors.goldSoft : colors.glass1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${playing ? 'Stop' : 'Listen to'} ${r.name}`} onPress={onListen} style={{ padding: 10 }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: playing ? colors.emeraldBright : colors.glassStrokeStrong }}>
          {playing && loading ? <ActivityIndicator color={colors.onGold} /> : <Icon name={playing ? 'stop' : 'play'} size={22} color={playing ? colors.onGold : colors.text} />}
        </View>
      </Pressable>
      <Pressable accessibilityRole="radio" accessibilityState={{ checked: chosen }} accessibilityLabel={`Use ${r.name}`} onPress={onChoose} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 14 }}>
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{r.name}</T>
          <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'left', lineHeight: 24, marginTop: 2 }}>{r.note}</T>
        </View>
        <Icon name={chosen ? 'check-circle' : 'circle-outline'} size={24} color={chosen ? colors.gold : colors.textFaint} />
      </Pressable>
    </View>
  );
}

function TabButton({ label, icon, count, active, onPress }: { label: string; icon: IconName; count: number; active: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={{ flex: 1, borderRadius: radius.full, overflow: 'hidden' }}>
      {active ? <LinearGradient colors={[colors.goldBright, colors.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 }}>
        <Icon name={icon} size={18} color={active ? colors.onGold : colors.textMuted} />
        <T v="labelMd" color={active ? colors.onGold : colors.textMuted}>{label}</T>
        <View style={{ paddingHorizontal: 6, borderRadius: radius.full, backgroundColor: active ? 'rgba(7,11,20,0.18)' : colors.glassStroke }}>
          <T v="labelXs" color={active ? colors.onGold : colors.textFaint}>{count}</T>
        </View>
      </View>
    </Pressable>
  );
}

export function ReciterSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { reciter, setReciter } = useDevotion();
  const current = reciterById(reciter);
  const [tab, setTab] = useState<SheetTab>(current.translation ? 'translation' : 'reciter');
  const preview = useVoicePreview();

  useEffect(() => {
    if (visible) setTab(reciterById(reciter).translation ? 'translation' : 'reciter');
    else preview.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const close = () => {
    preview.stop();
    onClose();
  };

  const list = tab === 'reciter' ? ARABIC : TRANSLATIONS;

  return (
    <Sheet
      visible={visible}
      onClose={close}
      icon={current.translation ? 'translate' : 'account-voice'}
      eyebrow="Recitation voice"
      title={reciterLabel(current)}
      top={
        <>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4, marginHorizontal: 20, marginTop: 16, padding: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.glass1 }}>
            <TabButton label="Reciter" icon="account-voice" count={ARABIC.length} active={tab === 'reciter'} onPress={() => setTab('reciter')} />
            <TabButton label="Translation" icon="translate" count={TRANSLATIONS.length} active={tab === 'translation'} onPress={() => setTab('translation')} />
          </View>
          <T v="bodySm" color={colors.textMuted} style={{ paddingHorizontal: 20, marginTop: 12 }}>
            {tab === 'reciter' ? 'Arabic recitation. Tap play to hear a sample, tap the name to choose.' : 'Hear the meaning spoken in your language, in place of the Arabic.'}
          </T>
          {preview.error ? <T v="bodySm" color={colors.ember} style={{ paddingHorizontal: 20, marginTop: 6 }}>Couldn’t play that sample. Check your internet and try again.</T> : null}
        </>
      }
    >
      {list.map((r) => (
        <VoiceRow
          key={r.id}
          r={r}
          chosen={r.id === reciter}
          playing={preview.sample === r.id}
          loading={preview.loading}
          onListen={() => preview.listen(r.id)}
          onChoose={() => setReciter(r.id)}
        />
      ))}
    </Sheet>
  );
}

/** Round gold button that floats at the bottom right and opens the voice sheet. */
export function ReciterFab({ bottom = 20, onOpen }: { bottom?: number; onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  const current = reciterById(useDevotion().reciter);
  const insets = useSafeAreaInsets();
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.delay(1400),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow]);

  return (
    <>
      <View pointerEvents="box-none" style={{ position: 'absolute', right: 20, bottom: insets.bottom + bottom, width: 62, height: 62, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', width: 62, height: 62, borderRadius: 31, borderWidth: 2, borderColor: colors.gold, opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }), transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }] }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Recitation voice: ${reciterLabel(current)}. Change reciter or translation`}
          onPress={() => {
            onOpen?.();
            setOpen(true);
          }}
          style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.93 : 1 }], shadowColor: colors.gold, shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 8, borderRadius: 31 })}
        >
          <LinearGradient colors={[colors.goldBright, '#C9952F']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' }}>
            <Icon name="account-voice" size={28} color={colors.onGold} />
          </LinearGradient>
          {/* Small tag: AR for Arabic, or the translation's language code */}
          <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 24, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: current.translation ? colors.emerald : colors.void, borderWidth: 1.5, borderColor: colors.gold }}>
            <T v="labelXs" color={current.translation ? colors.onGold : colors.gold} style={{ fontSize: 9, letterSpacing: 0.4 }}>{current.id.split('.')[0].toUpperCase()}</T>
          </View>
        </Pressable>
      </View>
      <ReciterSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
