// Shows the chosen Quran voice and opens the voice sheet to change it.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { reciterById, reciterLabel } from '@/config';
import { useDevotion } from '@/data/DevotionContext';
import { colors, fonts, radius } from '@/theme/tokens';
import { ReciterSheet } from './ReciterPicker';
import { Icon, T } from './ui';

/** `compact`: a slim chip for toolbars. */
export function ReciterRow({ onOpen, compact }: { onOpen?: () => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const reciter = reciterById(useDevotion().reciter);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Reciter: ${reciterLabel(reciter)}. Change`}
        onPress={() => {
          onOpen?.();
          setOpen(true);
        }}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: compact ? 8 : 12, paddingHorizontal: compact ? 12 : 14, paddingVertical: compact ? 8 : 10, flex: compact ? 1 : undefined, minWidth: 0, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft, opacity: pressed ? 0.75 : 1 })}
      >
        <Icon name={reciter.translation ? 'translate' : 'account-voice'} size={compact ? 18 : 22} color={colors.gold} />
        {compact ? (
          <>
            <T v="labelMd" numberOfLines={1} style={{ flex: 1 }}>{reciterLabel(reciter)}</T>
            <Icon name="chevron-down" size={16} color={colors.gold} />
          </>
        ) : (
        <>
        <View style={{ flex: 1 }}>
          <T v="bodySm" color={colors.textMuted}>{reciter.translation ? 'Translation' : 'Reciter'}</T>
          <T v="bodyMd" numberOfLines={1} style={{ fontFamily: fonts.semibold }}>{reciterLabel(reciter)}</T>
        </View>
        <T v="labelMd" color={colors.gold}>Change</T>
        </>
        )}
      </Pressable>
      <ReciterSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
