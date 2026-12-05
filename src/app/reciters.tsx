// Choose the Quran voice used everywhere in the app (free). Play a sample of any voice.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { AppHeader, Icon, Screen, SectionHeader, T } from '@/components/ui';
import { RECITERS, ayahAudioUrl, type Reciter } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { colors, fonts, radius } from '@/theme/tokens';

const SAMPLE_AYAH = 7; // the last ayah of Al-Fatihah

export default function RecitersScreen() {
  const { reciter, setReciter } = useDevotion();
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

  const voice = (r: Reciter) => {
    const chosen = r.id === reciter;
    const on = r.id === sample;
    return (
      <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, borderColor: chosen ? colors.gold : colors.glassStroke, backgroundColor: chosen ? colors.goldSoft : colors.glass1 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${on ? 'Stop' : 'Listen to'} ${r.name}`} onPress={() => listen(r.id)} style={{ padding: 10 }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.emeraldBright : colors.glassStrokeStrong }}>
            {on && !status.playing && !status.error ? <ActivityIndicator color={colors.onGold} /> : <Icon name={on ? 'stop' : 'play'} size={22} color={on ? colors.onGold : colors.text} />}
          </View>
        </Pressable>
        <Pressable accessibilityRole="radio" accessibilityState={{ checked: chosen }} accessibilityLabel={`Use ${r.name}`} onPress={() => setReciter(r.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 14 }}>
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{r.name}</T>
            <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'left', lineHeight: 24, marginTop: 2 }}>{r.note}</T>
          </View>
          <Icon name={chosen ? 'check-circle' : 'circle-outline'} size={24} color={chosen ? colors.gold : colors.textFaint} />
        </Pressable>
      </View>
    );
  };

  return (
    <Screen>
      <AppHeader back subtitle="Choose reciter" right={<View />} />
      {status.error ? <T v="bodySm" color={colors.ember}>Couldn’t play that sample. Check your internet and try again.</T> : null}
      <View style={{ gap: 8 }}>{RECITERS.filter((r) => !r.translation).map(voice)}</View>
      <SectionHeader title="Spoken translations" subtitle="Plays the meaning in place of the Arabic" />
      <View style={{ gap: 8 }}>{RECITERS.filter((r) => r.translation).map(voice)}</View>
    </Screen>
  );
}
