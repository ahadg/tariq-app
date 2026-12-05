// One azkar category: tap each card to count its repetitions (free).
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AzkarSettingsSheet } from '@/components/AzkarSettings';
import { AppHeader, Card, Icon, IconButton, Pill, ProgressBar, Row, Screen, T } from '@/components/ui';
import { azkarCategory } from '@/data/azkar';
import { ARABIC_SIZES, reminderSet, useAzkarSettings } from '@/data/azkarSettings';
import { useDevotion } from '@/data/DevotionContext';
import { colors, fonts, radius, space } from '@/theme/tokens';

export default function AzkarCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cat = azkarCategory(id);
  const d = useDevotion();
  const settings = useAzkarSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [justOn, setJustOn] = useState(false);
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
            {reminder.enabled ? (justOn ? `Reminder on. We’ll remind you every day at ${reminder.time}.` : `Reminder every day at ${reminder.time}`) : 'Get a daily reminder for this'}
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
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="labelMd" color={colors.textMuted}>{done ? 'Completed' : 'Tap card to count'}</T>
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
