// Tariq+ · "Suhbah: Spiritual Companions".
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { AppHeader, Card, Chip, GhostButton, GoldButton, Icon, IconButton, Inset, Pill, ProgressBar, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { COMPANIONS } from '@/data/mock';
import { PremiumGate } from '@/premium/PremiumGate';
import { colors, space } from '@/theme/tokens';

const SORTS = ['Top in Noor Today', 'Constant in Tahajjud', 'Fajr Streak'];

export default function Suhbah() {
  const [sort, setSort] = useState(SORTS[0]);

  return (
    <PremiumGate feature="suhbah" subtitle="Suhbah · Companions">
      <Screen>
        <AppHeader back subtitle="Suhbah · Companions" right={<IconButton icon="magnify" />} />
        <Pill label="My Noor station · +840 Noor" tone="gold" icon="circle-medium" />

        <Card variant="raised">
          <Quote text="A person is on the religion of his companion, so let one of you look at whom he befriends." source="Sunan Abi Dawud & At-Tirmidhi · Sahih" />
        </Card>

        <SectionHeader title="Sacred Circles & Vanguards" right={<T v="labelMd" color={colors.textMuted}>48 active nearby</T>} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {SORTS.map((s) => (
            <Chip key={s} label={s} active={sort === s} onPress={() => setSort(s)} />
          ))}
        </ScrollView>

        {COMPANIONS.map((c, i) => (
          <Card key={c.id} variant={i === 1 ? 'emerald' : 'raised'} style={{ gap: space.md }}>
            <Row gap={12}>
              <Avatar name={c.name} ring={i === 1 ? colors.emeraldBright : colors.gold} />
              <View style={{ flex: 1, gap: 4 }}>
                <T v="headlineSm">{c.name} <T v="bodySm" color={colors.textMuted}>· {c.age} yrs</T></T>
                <Pill label={`Station: ${c.station}`} tone={i === 1 ? 'emerald' : 'neutral'} />
              </View>
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <Pill label={c.badge} tone="gold" icon="star-four-points" />
              <T v="labelMd" color={colors.gold}>+{c.noor.toLocaleString()} Noor</T>
            </Row>
            <Row gap={8}>
              {[
                ['Fajr streak', c.fajrStreak],
                ['Tasbih beads', c.beads],
                ['Jannah gates', c.gates],
              ].map(([k, v]) => (
                <Inset key={k} style={{ flex: 1, alignItems: 'center', padding: 10 }}>
                  <T v="labelXs" color={colors.textMuted}>{k}</T>
                  <T v="headlineSm" color={colors.emeraldBright}>{v}</T>
                </Inset>
              ))}
            </Row>
            <Row gap={6} style={{ alignItems: 'flex-start' }}>
              <Icon name="target" size={16} color={colors.gold} />
              <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }}>Sacred focus: {c.focus}</T>
            </Row>
            <Row gap={10}>
              <GhostButton label="Spiritual Ledger" icon="book-open-outline" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/companion/[id]', params: { id: c.id } })} />
              <GhostButton label="Send Salam" icon="hand-wave-outline" tone="gold" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/companion/[id]', params: { id: c.id } })} />
            </Row>
          </Card>
        ))}

        <SectionHeader title="Circles of Jannah" right={<T v="labelMd" color={colors.emeraldBright}>Explore all (9)</T>} />
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineSm">Fajr Dawn Guardians</T>
            <Pill label="12 active" tone="emerald" />
          </Row>
          <T v="bodySm" color={colors.textMuted}>Wake-up pact for Tahajjud & Fajr</T>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="labelMd" color={colors.textMuted}>Congregation awake rate</T>
            <T v="labelMd" color={colors.emeraldBright}>11 / 12 awoken</T>
          </Row>
          <ProgressBar value={11 / 12} tone="emerald" />
          <GhostButton label="Check-in Dawn" icon="check-circle-outline" tone="emerald" />
        </Card>
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineSm" style={{ flex: 1 }}>100k Salawat on the Prophet ﷺ</T>
            <Pill label="Friday pot" tone="gold" />
          </Row>
          <T v="bodySm" color={colors.textMuted}>Weekly communal pot of blessings</T>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="labelMd" color={colors.textMuted}>Community progress</T>
            <T v="labelMd" color={colors.gold}>78,450 / 100,000</T>
          </Row>
          <ProgressBar value={0.7845} />
          <GoldButton label="Contribute +100" icon="plus" />
        </Card>
      </Screen>
    </PremiumGate>
  );
}
