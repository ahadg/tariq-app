// One azkar category: tap each card to count its repetitions (free).
import { useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { AppHeader, Card, Icon, Pill, ProgressBar, Row, Screen, T } from '@/components/ui';
import { azkarCategory } from '@/data/azkar';
import { useDevotion } from '@/data/DevotionContext';
import { colors, fonts, radius, space } from '@/theme/tokens';

export default function AzkarCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cat = azkarCategory(id);
  const d = useDevotion();
  if (!cat) return null;
  const p = d.categoryProgress(cat.id);

  return (
    <Screen>
      <AppHeader back subtitle={cat.title} right={<View />} />
      <Card variant="raised" style={{ alignItems: 'center', gap: 6 }}>
        <T v="arabic" color={colors.goldBright}>{cat.ar}</T>
        <T v="bodySm" color={colors.textMuted}>{cat.when}</T>
        <View style={{ alignSelf: 'stretch', gap: 4 }}>
          <ProgressBar value={p.total ? p.done / p.total : 0} tone="emerald" />
          <T v="labelMd" color={colors.emeraldBright} style={{ textAlign: 'center' }}>{p.done} of {p.total} completed today</T>
        </View>
      </Card>

      {cat.items.map((item, i) => {
        const count = d.dhikrCount(cat.id, item.id);
        const done = count >= item.repeat;
        const favKey = `${cat.id}:${item.id}`;
        const fav = d.favoriteAzkar.includes(favKey);
        return (
          <Pressable key={item.id} onPress={() => d.countDhikr(cat.id, item.id, item.repeat)}>
            <Card variant={done ? 'emerald' : 'glass'} style={{ gap: space.md }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Pill label={`${i + 1} · ${item.source}`} tone="neutral" />
                <Pressable hitSlop={8} onPress={() => d.toggleFavoriteDhikr(favKey)}>
                  <Icon name={fav ? 'star' : 'star-outline'} size={20} color={colors.gold} />
                </Pressable>
              </Row>
              <T v="arabic" style={{ fontSize: 24, lineHeight: 44, textAlign: 'right' }} color={done ? colors.text : colors.goldBright}>{item.ar}</T>
              {item.latin ? <T v="bodySm" color={colors.gold} style={{ fontFamily: fonts.semibold }}>{item.latin}</T> : null}
              <T v="bodyMd" color={colors.textMuted}>{item.en}</T>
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
