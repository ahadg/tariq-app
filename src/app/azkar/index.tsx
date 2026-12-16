// Azkar categories with today's progress and favorites (free).
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AzkarSettingsSheet } from '@/components/AzkarSettings';
import { ReminderTestCard } from '@/components/ReminderTestCard';
import { REMINDER_SETS } from '@/data/azkarSettings';
import { AppHeader, Card, Icon, IconButton, Pill, ProgressBar, Row, Screen, SectionHeader, T } from '@/components/ui';
import { AZKAR, azkarForNow } from '@/data/azkar';
import { useAzkarSettings } from '@/data/azkarSettings';
import { useDevotion } from '@/data/DevotionContext';
import { usePrayers } from '@/data/PrayerContext';
import { colors, fonts, radius } from '@/theme/tokens';
import { fmtTime } from '@/lib/timeFormat';

export default function AzkarIndex() {
  const d = useDevotion();
  const settings = useAzkarSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const suggested = azkarForNow(usePrayers().clock);
  const totals = AZKAR.reduce((a, c) => {
    const p = d.categoryProgress(c.id);
    return { done: a.done + p.done, total: a.total + p.total };
  }, { done: 0, total: 0 });
  const favorites = d.favoriteAzkar
    .map((k) => {
      const [c, id] = k.split(':');
      const cat = AZKAR.find((x) => x.id === c);
      const item = cat?.items.find((i) => i.id === id);
      return cat && item ? { cat, item } : null;
    })
    .filter(Boolean) as { cat: (typeof AZKAR)[number]; item: (typeof AZKAR)[number]['items'][number] }[];

  return (
    <Screen>
      <AppHeader back subtitle="Azkar" right={<IconButton icon="cog-outline" label="Azkar settings" color={colors.gold} onPress={() => setSettingsOpen(true)} />} />
      <AzkarSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ReminderTestCard reminders={REMINDER_SETS.map((r) => ({ label: r.title, icon: r.id === 'morning' ? 'white-balance-sunny' : r.id === 'evening' ? 'weather-sunset' : 'bed-outline', title: `${r.title} 🤲`, body: r.body, route: `/azkar/${r.id}` }))} />

      <Card variant="emerald">
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T v="labelXs" color={colors.emeraldBright}>Today’s remembrance</T>
            <T v="headlineMd">{totals.done} / {totals.total} completed</T>
          </View>
          <Icon name="hands-pray" size={30} color={colors.goldBright} />
        </Row>
        <ProgressBar value={totals.total ? totals.done / totals.total : 0} tone="emerald" />
        <T v="quote" color={colors.textMuted}>“Remember Me; I will remember you.” (2:152)</T>
      </Card>

      <SectionHeader title="My favorite azkar" />
      {favorites.length ? (
        favorites.map(({ cat, item }) => (
          <Card key={`${cat.id}:${item.id}`} onPress={() => router.push({ pathname: '/azkar/[id]', params: { id: cat.id } })}>
            <T v="arabic" style={{ fontSize: 20, lineHeight: 34, textAlign: 'right' }} color={colors.gold} numberOfLines={2}>{item.ar}</T>
            <T v="bodySm" color={colors.textMuted}>{cat.title} · {item.repeat}×</T>
          </Card>
        ))
      ) : (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="star-outline" size={22} color={colors.gold} />
          <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }}>No favorites yet. Tap the star on any dhikr to keep it here.</T>
        </Card>
      )}

      <SectionHeader title="Azkar list" />
      {AZKAR.map((c) => {
        const p = d.categoryProgress(c.id);
        const done = p.done === p.total;
        return (
          <Card key={c.id} variant={c.id === suggested ? 'gold' : done ? 'emerald' : 'glass'} onPress={() => router.push({ pathname: '/azkar/[id]', params: { id: c.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: done ? colors.emeraldSoft : colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={done ? 'check-decagram' : c.icon} size={24} color={done ? colors.emeraldBright : colors.gold} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Row gap={6}>
                <T v="bodyLg" style={{ fontFamily: fonts.semibold }}>{c.title}</T>
                {c.id === suggested ? <Pill label="Now" tone="gold" /> : null}
              </Row>
              <T v="bodySm" color={colors.textMuted}>Today’s reading {p.done}/{p.total} · {c.when}</T>
              {settings.reminder(c.id).enabled ? (
                <Row gap={4}>
                  <Icon name="bell-ring-outline" size={12} color={colors.gold} />
                  <T v="labelMd" color={colors.gold}>Daily at {fmtTime(settings.reminder(c.id).time)}</T>
                </Row>
              ) : null}
            </View>
            <Icon name="chevron-right" size={20} color={colors.textFaint} />
          </Card>
        );
      })}
    </Screen>
  );
}
