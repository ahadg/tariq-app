// Tasbih · "Tasbih & Divine Remembrance" counter (free).
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AppHeader, Card, Chip, Icon, IconButton, Inset, Pill, ProgressBar, Ring, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PremiumBadge } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const DHIKR = [
  { id: 'subhan', arabic: 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ', latin: 'SubhanAllah wa bi-Hamdihi', meaning: 'Glory be to Allah and His praise', title: 'SubhanAllah', sub: 'Glory & Praise', promise: 'Whoever says this 100 times, sins are forgiven even if they were like the foam of the sea.' },
  { id: 'istighfar', arabic: 'أَسْتَغْفِرُ اللّٰهَ', latin: 'Astaghfirullah', meaning: 'I seek forgiveness from Allah', title: 'Seeking Forgiveness', sub: 'Lifting grave shadows', promise: 'Whoever holds fast to istighfar, Allah appoints for him an exit from every distress.' },
  { id: 'hawqala', arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ', latin: 'La hawla wa la quwwata illa billah', meaning: 'There is no might nor power except with Allah', title: 'La Hawla', sub: 'Treasure of Jannah', promise: 'It is one of the treasures of Paradise.' },
];

const TARGETS = [33, 99, 100];
const DAILY_GOAL = 500;

export default function Tasbih() {
  const [dhikrId, setDhikrId] = useState(DHIKR[0].id);
  const [target, setTarget] = useState(33);
  const [count, setCount] = useState(0);
  const [today, setToday] = useState(340);
  const dhikr = DHIKR.find((d) => d.id === dhikrId)!;

  const tap = () => {
    const next = count + 1;
    if (next >= target) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setCount(0);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid).catch(() => {});
      setCount(next);
    }
    setToday((t) => t + 1);
  };

  return (
    <Screen>
      <AppHeader back subtitle="Tasbih & Divine Remembrance" />

      <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Pill label="Khushu’" tone="emerald" icon="circle-medium" />
        <Row gap={6}>
          {TARGETS.map((t) => (
            <Chip key={t} label={`${t}`} active={target === t} onPress={() => { setTarget(t); setCount(0); }} />
          ))}
          <IconButton icon="refresh" onPress={() => setCount(0)} />
        </Row>
      </Row>

      <View style={{ alignItems: 'center', paddingVertical: space.md }}>
        <Pressable onPress={tap} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }] })}>
          <Ring value={count / target} size={250} stroke={14}>
            <View style={{ width: 196, height: 196, borderRadius: 98, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.glassStrokeStrong, alignItems: 'center', justifyContent: 'center' }}>
              <Row gap={4}>
                <Icon name="gesture-tap" size={14} color={colors.textMuted} />
                <T v="labelXs" color={colors.textMuted}>Tap to recite</T>
              </Row>
              <T v="displayHero" style={{ fontSize: 56, lineHeight: 64, fontVariant: ['tabular-nums'] }}>
                {count}
                <T v="headlineMd" color={colors.textMuted}> /{target}</T>
              </T>
            </View>
          </Ring>
        </Pressable>
        <Row gap={6} style={{ marginTop: space.md }}>
          <Icon name="vibrate" size={16} color={colors.textMuted} />
          <T v="bodySm" color={colors.textMuted}>Soft haptics on each pearl counted</T>
        </Row>
      </View>

      <Card variant="raised" style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pill label="Selected sacred dhikr" tone="gold" icon="circle-medium" />
          <Row gap={4}>
            <Icon name="volume-high" size={16} color={colors.text} />
            <T v="labelMd">Pronounce</T>
          </Row>
        </Row>
        <T v="arabic" color={colors.gold} style={{ textAlign: 'center' }}>{dhikr.arabic}</T>
        <T v="headlineSm" style={{ textAlign: 'center' }}>{dhikr.latin}</T>
        <T v="quote" color={colors.textMuted} style={{ textAlign: 'center' }}>“{dhikr.meaning}”</T>
        <Inset style={{ flexDirection: 'row', gap: 10 }}>
          <Icon name="star-four-points-outline" size={18} color={colors.gold} />
          <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }}>
            <T v="bodySm" color={colors.gold} style={{ fontFamily: fonts.semibold }}>Prophetic promise: </T>
            “{dhikr.promise}”
          </T>
        </Inset>
      </Card>

      <SectionHeader title="Treasures of Eternity" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {DHIKR.map((d) => (
          <Pressable
            key={d.id}
            onPress={() => { setDhikrId(d.id); setCount(0); }}
            style={{
              width: 180,
              padding: space.md,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: d.id === dhikrId ? colors.goldStroke : colors.glassStroke,
              backgroundColor: d.id === dhikrId ? colors.glass2 : colors.glass1,
              gap: 4,
            }}
          >
            <T v="headlineSm">{d.title}</T>
            <T v="bodySm" color={colors.textMuted}>{d.sub}</T>
          </Pressable>
        ))}
      </ScrollView>

      <Card>
        <T v="labelXs" color={colors.textMuted}>Daily remembrance goal</T>
        <T v="headlineMd">
          {today} <T v="bodyMd" color={colors.textMuted}>/ {DAILY_GOAL} daily remembrances</T>
        </T>
        <ProgressBar value={today / DAILY_GOAL} tone="mixed" />
        <T v="bodySm" color={colors.textMuted}>{Math.round((today / DAILY_GOAL) * 100)}% of today’s goal</T>
      </Card>

      <Card onPress={() => router.push('/garden')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="sprout-outline" size={24} color={colors.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <Row gap={6}>
            <T v="headlineSm">Garden of Istighfar</T>
            <PremiumBadge feature="garden" />
          </Row>
          <T v="bodySm" color={colors.textMuted}>“Each pearl of remembrance becomes shade against the grave’s solitude.”</T>
        </View>
        <Icon name="chevron-right" size={20} color={colors.textFaint} />
      </Card>
    </Screen>
  );
}
