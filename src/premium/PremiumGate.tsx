import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { PLUS_ON_SALE } from '@/config';
import { AppHeader, Card, GoldButton, Icon, Pill, Row, Screen, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';
import { useEntitlement } from './entitlement';
import { FEATURES, type FeatureId } from './features';

export const openPaywall = (feature?: FeatureId) => {
  if (PLUS_ON_SALE) router.push({ pathname: '/paywall', params: feature ? { feature } : {} });
};

/** "Tariq+" label for the corner of a paid screen; nothing while Tariq+ isn't sold. */
export const PlusPill = ({ locked }: { locked?: boolean }) =>
  PLUS_ON_SALE ? <Pill label="Tariq+" tone="gold" icon={locked ? 'lock' : 'star-four-points'} /> : <View />;

/**
 * Wraps a whole paid screen. Without access, it shows a locked teaser
 * instead of the screen content.
 */
export function PremiumGate({ feature, subtitle, children }: { feature: FeatureId; subtitle: string; children: ReactNode }) {
  const { hasAccess, ready } = useEntitlement();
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
          This is part of Tariq+.
        </T>
        <GoldButton
          label="See Tariq+"
          icon="star-four-points"
          onPress={() => openPaywall(feature)}
          style={{ alignSelf: 'stretch' }}
        />
      </Card>
    </Screen>
  );
}

/** Shown in place of a community part (posts, members, messages) that needs Tariq+. */
export function PlusWall({ what }: { what: string }) {
  // Only if the server still asks for Tariq+ (PLUS_FOR_EVERYONE is off there).
  if (!PLUS_ON_SALE) {
    return (
      <Card style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.lg }}>
        <Icon name="update" size={26} color={colors.gold} />
        <T v="headlineSm" style={{ textAlign: 'center' }}>Not available right now</T>
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Please update Tariq, or try again later.</T>
      </Card>
    );
  }
  return (
    <Card variant="gold" style={{ alignItems: 'center', gap: space.md, paddingVertical: space.lg }}>
      <Icon name="lock-outline" size={28} color={colors.gold} />
      <T v="headlineSm" style={{ textAlign: 'center' }}>{what} part of Tariq+</T>
      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Join Tariq+ to share with the Ummah, find companions near you and message friends.</T>
      <GoldButton label="See Tariq+" icon="star-four-points" onPress={() => openPaywall('community')} />
    </Card>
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
      <T v="labelMd" color={colors.gold}>See Tariq+ ›</T>
    </Card>
  );
}

/** Small badge to mark entry points that lead to paid screens. */
export function PremiumBadge({ feature }: { feature: FeatureId }) {
  const { hasAccess } = useEntitlement();
  if (!PLUS_ON_SALE || FEATURES[feature].tier === 'free') return null;
  return hasAccess(feature) ? <Pill label="Tariq+" tone="gold" /> : <Pill label="Tariq+" tone="gold" icon="lock-outline" />;
}
