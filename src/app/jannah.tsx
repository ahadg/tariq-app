// Jannah · "The 8 Gates of Jannah" (free overview, detailed gates are Tariq+).
import { router } from 'expo-router';
import { View } from 'react-native';
import { AppHeader, Card, GoldButton, Icon, Inset, Pill, ProgressBar, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { GATES, USER, type Gate } from '@/data/mock';
import { useEntitlement } from '@/premium/EntitlementContext';
import { LockedSection, PremiumBadge } from '@/premium/PremiumGate';
import { colors, radius, space } from '@/theme/tokens';

/** How many gates are visible on the free tier. */
const FREE_GATES = 2;

function GateCard({ gate }: { gate: Gate }) {
  const pct = Math.round(gate.progress * 100);
  return (
    <Card variant={gate.id === 'salat' ? 'gold' : 'glass'}>
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={gate.icon} size={22} color={colors.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <Row gap={6}>
            <T v="headlineSm">{gate.name}</T>
            {gate.id === 'salat' ? <Pill label="Active" tone="emerald" /> : null}
          </Row>
          <T v="bodySm" color={colors.textMuted}>{gate.meaning}</T>
        </View>
        <T v="headlineSm" color={colors.gold}>{pct}%</T>
      </Row>
      <ProgressBar value={gate.progress} tone={gate.progress > 0.7 ? 'emerald' : 'gold'} />
      <T v="bodySm" color={colors.textMuted}>{gate.note}</T>
    </Card>
  );
}

export default function Jannah() {
  const { hasAccess } = useEntitlement();
  const full = hasAccess('jannahGateDetails');
  const fortified = GATES.filter((g) => g.progress >= 0.6).length;

  return (
    <Screen>
      <AppHeader back subtitle="The 8 Gates" right={<Pill label={`${USER.noorToday} Noor`} tone="gold" icon="weather-night" />} />

      <Card variant="raised" style={{ gap: space.md }}>
        <Pill label="Eternal abode" tone="emerald" icon="circle-medium" />
        <T v="headlineLg" color={colors.gold}>The 8 Gates of Jannah</T>
        <Quote
          text="And march forth in the way of forgiveness from your Lord, and for Paradise as wide as the heavens and the earth..."
          source="Surah Ali ’Imran (3:133)"
        />
        <Inset>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="bodySm" color={colors.textMuted}>Cumulative horizon key</T>
            <T v="labelMd" color={colors.gold}>{fortified} Gates fortified</T>
          </Row>
          <ProgressBar value={0.68} tone="mixed" />
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="bodySm" color={colors.textMuted}>Dunya strides</T>
            <T v="bodySm" color={colors.textMuted}>68% attuned</T>
          </Row>
        </Inset>
      </Card>

      <SectionHeader title="Sacred Thresholds" subtitle="Consistency tracking for each divine gateway" right={<PremiumBadge feature="jannahGateDetails" />} />

      {(full ? GATES : GATES.slice(0, FREE_GATES)).map((g) => (
        <GateCard key={g.id} gate={g} />
      ))}

      {!full ? (
        <LockedSection
          feature="jannahGateDetails"
          title={`${GATES.length - FREE_GATES} more gates`}
          description={GATES.slice(FREE_GATES).map((g) => g.name).join(' · ')}
        >
          {null}
        </LockedSection>
      ) : null}

      <SectionHeader title="Garden of Deeds" subtitle="Trees planted and springs unfurled by today’s devotion" right={<Pill label="Live realm" tone="emerald" />} />
      <Row gap={12}>
        <Card style={{ flex: 1 }}>
          <T v="labelXs" color={colors.emeraldBright}>Date palms</T>
          <T v="headlineLg">14 Trees</T>
          <T v="bodySm" color={colors.textMuted}>+3 from morning tasbih</T>
        </Card>
        <Card style={{ flex: 1 }}>
          <T v="labelXs" color={colors.emeraldBright}>Salsabil springs</T>
          <T v="headlineLg" color={colors.emeraldBright}>2 Springs</T>
          <T v="bodySm" color={colors.textMuted}>Fed by ayah reflections</T>
        </Card>
      </Row>

      <GoldButton label="Explore Deeds of Light" icon="key-variant" onPress={() => router.push('/deeds')} />
    </Screen>
  );
}
