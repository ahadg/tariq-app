import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { AppHeader, Card, GoldButton, Icon, Pill, Row, Screen, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';
import { useEntitlement } from './EntitlementContext';
import { FEATURES, TRIAL_DAYS, type FeatureId } from './features';

export const openPaywall = (feature?: FeatureId) =>
  router.push({ pathname: '/paywall', params: feature ? { feature } : {} });

/**
 * Wraps a whole paid screen. Without access, it shows a locked teaser
 * instead of the screen content.
 */
export function PremiumGate({ feature, subtitle, children }: { feature: FeatureId; subtitle: string; children: ReactNode }) {
  const { hasAccess, ready, hasUsedTrial } = useEntitlement();
  if (!ready) return <Screen>{null}</Screen>;
  if (hasAccess(feature)) return <>{children}</>;

  return (
    <Screen>
      <AppHeader back subtitle={subtitle} />
      <Card variant="gold" style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.goldSoft }}>
          <Icon name="lock-outline" size={30} color={colors.gold} />
        </View>
        <Pill label="Tariq+" tone="gold" icon="star-four-points" center />
        <T v="headlineMd" style={{ textAlign: 'center' }}>{FEATURES[feature].title}</T>
        <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>
          This is part of Tariq+. {hasUsedTrial ? 'Upgrade to keep walking this path.' : `Try it free for ${TRIAL_DAYS} days.`}
        </T>
        <GoldButton
          label={hasUsedTrial ? 'See Tariq+' : `Start ${TRIAL_DAYS}-day free trial`}
          icon="star-four-points"
          onPress={() => openPaywall(feature)}
          style={{ alignSelf: 'stretch' }}
        />
      </Card>
    </Screen>
  );
}

/**
 * Inline locked section for paid parts of an otherwise free screen.
 * With access, renders `children`; without, a compact teaser card.
 */
export function LockedSection({ feature, title, description, children }: { feature: FeatureId; title: string; description: string; children: ReactNode }) {
  const { hasAccess } = useEntitlement();
  if (hasAccess(feature)) return <>{children}</>;
  return (
    <Card variant="gold" onPress={() => openPaywall(feature)}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={10} style={{ flex: 1 }}>
          <Icon name="lock-outline" size={18} color={colors.gold} />
          <T v="headlineSm" style={{ flex: 1 }}>{title}</T>
        </Row>
        <Pill label="Tariq+" tone="gold" />
      </Row>
      <T v="bodySm" color={colors.textMuted}>{description}</T>
      <T v="labelMd" color={colors.gold}>Unlock with free trial ›</T>
    </Card>
  );
}

/** Small badge to mark entry points that lead to paid screens. */
export function PremiumBadge({ feature }: { feature: FeatureId }) {
  const { hasAccess } = useEntitlement();
  if (FEATURES[feature].tier === 'free') return null;
  return hasAccess(feature) ? <Pill label="Tariq+" tone="gold" /> : <Pill label="Tariq+" tone="gold" icon="lock-outline" />;
}
