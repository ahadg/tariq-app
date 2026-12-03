// Tariq+ · "Rawdah Quest: The Garden of Istighfar".
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { View } from 'react-native';
import { AppHeader, Card, GhostButton, GoldButton, Icon, type IconName, Inset, Pill, ProgressBar, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PremiumGate } from '@/premium/PremiumGate';
import { colors, radius, space } from '@/theme/tokens';

const TARGET = 100;

const STAGES: { title: string; body: string; goal: number }[] = [
  { title: 'Ignite Starlight', body: 'Disperse 20 celestial orbs in the dusk sky.', goal: 20 },
  { title: 'Sprout Oasis Palms', body: 'Root 5 sweet date palms with emerald canopies.', goal: 50 },
  { title: 'Awaken Salsabil River', body: 'A shimmering stream carving through the terrain.', goal: 75 },
  { title: 'Raise Palace of Light', body: 'Erect golden arches of pearl; fortifies Bab At-Tawbah.', goal: 100 },
  { title: 'Daily Sunnah Horizon', body: 'Transmute the landscape into radiant eternal illumination.', goal: 300 },
];

export default function Garden() {
  const [count, setCount] = useState(68);
  const [total, setTotal] = useState(68);

  const recite = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setCount((c) => (c + 1 >= TARGET ? 0 : c + 1));
    setTotal((t) => t + 1);
  };
  const stageIndex = STAGES.findIndex((s) => total < s.goal);
  const palms = Math.min(12, Math.floor(total / 10));

  return (
    <PremiumGate feature="garden" subtitle="Garden of Istighfar">
      <Screen>
        <AppHeader back subtitle="Garden of Istighfar" right={<Pill label="+420 Noor" tone="gold" />} />
        <Row gap={8}>
          <Pill label="Sanctuary garden" tone="emerald" />
          <T v="labelMd" color={colors.textMuted}>Sunnah horizon: Day 4</T>
        </Row>
        <T v="headlineLg">Garden of Istighfar</T>
        <T v="bodySm" color={colors.textMuted}>
          Cultivate the celestial soil of your hereafter. Every sincere utterance plants illuminated palms and unseals crystal streams of Salsabil.
        </T>

        <Card variant="emerald" style={{ padding: 0, overflow: 'hidden' }}>
          <LinearGradient colors={['#0E2A2A', '#0B1A24', colors.void]} style={{ height: 200, padding: space.md, justifyContent: 'space-between' }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd">Stage {Math.max(1, stageIndex + 1)} of {STAGES.length}</T>
              <Pill label="Active bloom" tone="emerald" />
            </Row>
            <Row gap={4} style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
              {Array.from({ length: palms }).map((_, i) => (
                <Icon key={i} name="palm-tree" size={26} color={i % 2 ? colors.emeraldBright : colors.emerald} />
              ))}
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="bodySm" color={colors.textMuted}>{palms} palms planted</T>
              <T v="bodySm" color={colors.emeraldBright}>Purity field: high Sakinah</T>
            </Row>
          </LinearGradient>
          <View style={{ padding: space.md, gap: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd" color={colors.textMuted}>Stage progress</T>
              <T v="labelMd">{total} Astaghfirullah</T>
            </Row>
            <ProgressBar value={stageIndex >= 0 ? total / STAGES[stageIndex].goal : 1} tone="emerald" />
          </View>
        </Card>

        <Card variant="raised" style={{ alignItems: 'center', gap: space.md }}>
          <T v="arabic" color={colors.gold} style={{ textAlign: 'center' }}>أَسْتَغْفِرُ اللّٰهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ</T>
          <T v="bodyMd" color={colors.gold}>“Astaghfirullah al-’Adhim wa Atubu Ilayh”</T>
          <T v="quote" color={colors.textMuted} style={{ textAlign: 'center' }}>I seek forgiveness of Allah the Magnificent and repent to Him</T>
          <T v="displayHero">
            {count}
            <T v="headlineSm" color={colors.textMuted}> / {TARGET}</T>
          </T>
          <GoldButton label="Recite & Plant Seed" icon="gesture-tap" onPress={recite} style={{ alignSelf: 'stretch' }} />
          <Row gap={16}>
            <T v="labelMd" color={colors.gold}>+10 Noor</T>
            <T v="labelMd" color={colors.emeraldBright}>+1 Pearl seed</T>
          </Row>
        </Card>

        <SectionHeader title="Realm Progression Path" subtitle="The 5 celestial elevations of Istighfar" right={<Pill label={`${Math.max(0, stageIndex)} / 5 unlocked`} tone="gold" />} />
        <Card>
          {STAGES.map((s, i) => {
            const state = i < stageIndex || stageIndex === -1 ? 'done' : i === stageIndex ? 'active' : 'locked';
            const icon: IconName = state === 'done' ? 'check' : state === 'active' ? 'water' : 'lock-outline';
            return (
              <Row key={s.title} gap={12} style={{ alignItems: 'flex-start', paddingVertical: 8 }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: state === 'done' ? colors.emerald : state === 'active' ? colors.gold : 'rgba(255,255,255,0.06)',
                  }}
                >
                  <Icon name={icon} size={16} color={state === 'locked' ? colors.textFaint : colors.onGold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T v="bodyMd" color={state === 'locked' ? colors.textMuted : colors.text}>{i + 1}. {s.title}</T>
                    <T v="labelMd" color={state === 'done' ? colors.emeraldBright : colors.gold}>{s.goal}×</T>
                  </Row>
                  <T v="bodySm" color={colors.textMuted}>{s.body}</T>
                </View>
              </Row>
            );
          })}
        </Card>

        <SectionHeader title="Daily Devotional Challenges" />
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Icon name="weather-sunset-up" size={22} color={colors.gold} />
            <Pill label="Day 4 streak" tone="gold" />
          </Row>
          <T v="headlineSm">The 7-Day Dawn Tawbah</T>
          <T v="bodySm" color={colors.textMuted}>Recite 70× between Fajr adhan and sunrise. 48 companions in your circle are cultivating right now.</T>
          <T v="labelMd" color={colors.emeraldBright}>In progress</T>
        </Card>
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Icon name="shield-outline" size={22} color={colors.emeraldBright} />
            <Pill label="Spiritual shield" tone="emerald" />
          </Row>
          <T v="headlineSm">Grave Shadows Dissolved</T>
          <T v="bodySm" color={colors.textMuted}>Istighfar dissolves tight spiritual shadows and replaces them with an expansive sanctuary of light.</T>
          <T v="labelMd" color={colors.gold}>+350 Noor shield</T>
        </Card>

        <Inset style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 36, height: 36, borderRadius: radius.full, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
            <T v="labelMd" color={colors.gold}>BZ</T>
          </View>
          <View style={{ flex: 1 }}>
            <T v="bodySm">Brother Zayd planted 30 palms today</T>
            <T v="bodySm" color={colors.textMuted}>Suhbah network · 12 mins ago</T>
          </View>
          <GhostButton label="Send Barakah" tone="gold" />
        </Inset>

        <Card variant="gold">
          <Pill label="Prophetic promise" tone="gold" icon="book-open-variant" />
          <Quote
            text="Whoever frequently seeks forgiveness, Allah appoints for him an exit from every distress and relief from every grief."
            source="Abu Dawud"
          />
        </Card>
      </Screen>
    </PremiumGate>
  );
}
