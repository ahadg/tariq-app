import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Card, GhostButton, GoldButton, Icon, IconButton, Pill, Row, Screen, T } from '@/components/ui';
import { LogoMark } from '@/components/Logo';
import { useEntitlement } from '@/premium/entitlement';
import { FEATURES, TRIAL_DAYS, type FeatureId } from '@/premium/features';
import { colors, space } from '@/theme/tokens';

const PERKS: { icon: Parameters<typeof Icon>[0]['name']; title: string; body: string }[] = [
  { icon: 'book-open-page-variant', title: 'Khatam reading plans', body: 'Finish the Quran in 7 to 90 days, or your own number, with daily targets and reminders.' },
  { icon: 'account-heart', title: 'Unlimited buddy streaks', body: 'Keep daily streaks with as many companions as you like (3 free).' },
  { icon: 'moon-waning-crescent', title: 'Tahajjud Station', body: 'Multiple night alarms with Quran wake-up ayat, streaks and the Ummah awake with you.' },
  { icon: 'timeline-text-outline', title: 'The full Journey of the Soul', body: 'The Standing, the Shade, the Scales, the Bridge, and daily provisions for that Day.' },
  { icon: 'weather-night', title: 'All Sakinah tracks', body: 'Every sleep, calm, anxiety and motivation recitation, with sleep timer.' },
  { icon: 'key-variant', title: 'Deeds of Light', body: 'Daily sunnah deeds, sin-erasers and gate quests.' },
  { icon: 'flag-checkered', title: 'More goals at once', body: 'Run Tawbah, rizq, Quran and your own goals side by side (one free).' },
  { icon: 'dots-circle', title: 'Every tasbih bead', body: 'Tiger’s eye, lapis, turquoise, amber, crystal and onyx (olive wood and red aqeeq free).' },
  { icon: 'account-group-outline', title: 'Suhbah companions', body: 'Circles, accountability partners and du’a.' },
  { icon: 'map-marker-radius-outline', title: 'Full nearby discovery', body: 'See every Muslim nearby and filter by distance.' },
  { icon: 'gate', title: 'Gates of Jannah', body: 'Target a gate and do the deeds tied to it every day.' },
  { icon: 'book-lock-outline', title: 'Qada ledger & Wasiyyah', body: 'Track missed prayers and prepare your will.' },
];

export default function Paywall() {
  const { feature } = useLocalSearchParams<{ feature?: FeatureId }>();
  const { status, trialDaysLeft, hasUsedTrial, startTrial, purchase, restore, reset } = useEntitlement();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen>
      <Row style={{ justifyContent: 'flex-end' }}>
        <IconButton icon="close" onPress={close} />
      </Row>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <LogoMark size={88} />
        <Pill label="Tariq+" tone="gold" icon="star-four-points" center />
        <T v="headlineLg" style={{ textAlign: 'center' }}>Walk the full road to Jannah</T>
        {feature && FEATURES[feature] ? (
          <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>
            {FEATURES[feature].title} is part of Tariq+.
          </T>
        ) : null}
      </View>

      <Card variant="raised" style={{ gap: space.md }}>
        {PERKS.map((p) => (
          <Row key={p.title} gap={12} style={{ alignItems: 'flex-start' }}>
            <Icon name={p.icon} size={22} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}>{p.title}</T>
              <T v="bodySm" color={colors.textMuted}>{p.body}</T>
            </View>
          </Row>
        ))}
      </Card>

      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
        Prayer times, Quran, Azkar, tasbih, the Hijri calendar, daily posts and messages stay free forever.
      </T>

      {status === 'free' ? (
        <>
          {!hasUsedTrial ? (
            <GoldButton
              label={`Start ${TRIAL_DAYS}-day free trial`}
              icon="star-four-points"
              onPress={async () => {
                await startTrial();
                close();
              }}
            />
          ) : (
            <T v="bodySm" color={colors.ember} style={{ textAlign: 'center' }}>Your free trial has ended.</T>
          )}
          <GhostButton
            label="Subscribe (placeholder, no payment)"
            onPress={async () => {
              await purchase();
              close();
            }}
          />
          <GhostButton label="Restore purchases" onPress={restore} />
        </>
      ) : (
        <Card variant="emerald" style={{ alignItems: 'center' }}>
          <Icon name="check-decagram" size={28} color={colors.emeraldBright} />
          <T v="headlineSm">{status === 'trial' ? `Trial active · ${trialDaysLeft} day${trialDaysLeft === 1 ? '' : 's'} left` : 'Tariq+ active'}</T>
        </Card>
      )}

      {__DEV__ ? <GhostButton label="Dev: reset to free tier" tone="ember" onPress={reset} /> : null}
    </Screen>
  );
}
