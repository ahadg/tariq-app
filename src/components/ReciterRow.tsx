// Shows the chosen Quran voice and opens the page to change it.
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { reciterById, reciterLabel } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { colors, fonts, radius } from '@/theme/tokens';
import { Icon, T } from './ui';

export function ReciterRow({ onOpen }: { onOpen?: () => void }) {
  const reciter = reciterById(useDevotion().reciter);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Reciter: ${reciterLabel(reciter)}. Change`}
      onPress={() => {
        onOpen?.();
        router.push('/reciters');
      }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft, opacity: pressed ? 0.75 : 1 })}
    >
      <Icon name="account-voice" size={22} color={colors.gold} />
      <View style={{ flex: 1 }}>
        <T v="bodySm" color={colors.textMuted}>Reciter</T>
        <T v="bodyMd" numberOfLines={1} style={{ fontFamily: fonts.semibold }}>{reciterLabel(reciter)}</T>
      </View>
      <T v="labelMd" color={colors.gold}>Change</T>
    </Pressable>
  );
}
