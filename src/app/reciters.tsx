// Choose the Quran voice used everywhere in the app (free). Play a sample of any voice.
// The same list also opens as a sheet from the Quran screen (see ReciterPicker).
import { View } from 'react-native';
import { VoiceRow, useVoicePreview } from '@/components/ReciterPicker';
import { AppHeader, Screen, SectionHeader, T } from '@/components/ui';
import { RECITERS, type Reciter } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { colors } from '@/theme/tokens';

export default function RecitersScreen() {
  const { reciter, setReciter } = useDevotion();
  const preview = useVoicePreview();

  const voice = (r: Reciter) => (
    <VoiceRow key={r.id} r={r} chosen={r.id === reciter} playing={preview.sample === r.id} loading={preview.loading} onListen={() => preview.listen(r.id)} onChoose={() => setReciter(r.id)} />
  );

  return (
    <Screen>
      <AppHeader back subtitle="Choose reciter" right={<View />} />
      {preview.error ? <T v="bodySm" color={colors.ember}>Couldn’t play that sample. Check your internet and try again.</T> : null}
      <View style={{ gap: 8 }}>{RECITERS.filter((r) => !r.translation).map(voice)}</View>
      <SectionHeader title="Spoken translations" subtitle="Plays the meaning in place of the Arabic" />
      <View style={{ gap: 8 }}>{RECITERS.filter((r) => r.translation).map(voice)}</View>
    </Screen>
  );
}
