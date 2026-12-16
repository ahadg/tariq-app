// A bottom sheet: dimmed backdrop, rounded gold-edged panel, grab handle, and a
// header with an icon, title and close button. Children scroll.
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/tokens';
import { Icon, type IconName, T } from './ui';

export function Sheet({ visible, onClose, icon, eyebrow, title, top, children }: { visible: boolean; onClose: () => void; icon: IconName; eyebrow: string; title: string; /** fixed content under the header, e.g. tabs */ top?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {/* Keeps typing fields above the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,6,12,0.6)' }]} />
        <View style={{ maxHeight: height * 0.85, flexShrink: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden', borderWidth: 1, borderBottomWidth: 0, borderColor: colors.goldStroke }}>
          <LinearGradient colors={['#1A2A46', '#0E1729', colors.void]} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: colors.glassStrokeStrong }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 14 }}>
            <LinearGradient colors={[colors.goldBright, '#C9952F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={icon} size={24} color={colors.onGold} />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <T v="labelXs" color={colors.gold}>{eyebrow}</T>
              <T v="headlineSm" numberOfLines={1}>{title}</T>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Done" onPress={onClose} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glassStroke }}>
              <Icon name="close" size={20} color={colors.text} />
            </Pressable>
          </View>
          {top}
          <ScrollView contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
