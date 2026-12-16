// What Tariq+ includes, the plans from the store, and Restore / Manage.
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, View } from 'react-native';
import { Card, GhostButton, GoldButton, Icon, IconButton, Pill, Row, Screen, T } from '@/components/ui';
import { LogoMark } from '@/components/Logo';
import { PRIVACY_URL, TERMS_URL } from '@/config';
import { useEntitlement } from '@/premium/entitlement';
import { FEATURES, type FeatureId } from '@/premium/features';
import { buy, loadPlans, manageSubscription, purchasesReady, restore, type Plan } from '@/premium/purchases';
import { colors, fonts, radius, space } from '@/theme/tokens';

const PERKS: { icon: Parameters<typeof Icon>[0]['name']; title: string; body: string }[] = [
  { icon: 'account-group-outline', title: 'The Ummah', body: 'Daily posts, members near you, friends and private messages.' },
  { icon: 'account-heart', title: 'Friend streaks', body: 'Keep daily deeds going together, each with its own flame.' },
  { icon: 'book-open-page-variant', title: 'Khatam reading plans', body: 'Finish the Quran in 7 to 90 days, or your own number, with daily targets and reminders.' },
  { icon: 'moon-waning-crescent', title: 'Tahajjud Station', body: 'Multiple night alarms with Quran wake-up ayat, streaks and the Ummah awake with you.' },
  { icon: 'timeline-text-outline', title: 'The full Journey of the Soul', body: 'The Standing, the Shade, the Scales, the Bridge, and daily provisions for that Day.' },
  { icon: 'weather-night', title: 'All Sakinah tracks', body: 'Every sleep, calm, anxiety and motivation recitation, with sleep timer.' },
  { icon: 'flag-checkered', title: 'More goals at once', body: 'Run Tawbah, rizq, Quran and your own goals side by side (one free).' },
  { icon: 'dots-circle', title: 'Every tasbih bead', body: 'Tiger’s eye, lapis, turquoise, amber, crystal and onyx (olive wood and red aqeeq free).' },
  { icon: 'gate', title: 'Gates of Jannah', body: 'Target a gate and do the deeds tied to it every day.' },
  { icon: 'book-lock-outline', title: 'Qada ledger & analytics', body: 'Make up missed prayers and see your real progress.' },
];

const STORE = Platform.OS === 'ios' ? 'App Store' : 'Google Play';
const errText = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Please try again.');
const date = (d: Date) => d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });

function PlanRow({ plan, on, onPress }: { plan: Plan; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, borderWidth: on ? 2 : 1, borderColor: on ? colors.gold : colors.glassStroke, backgroundColor: on ? colors.goldSoft : colors.glass1 }}
    >
      <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={on ? colors.gold : colors.textFaint} />
      <View style={{ flex: 1 }}>
        <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{plan.title}</T>
        {plan.trial ? <T v="bodySm" color={colors.emeraldBright}>{plan.trial} free trial</T> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{plan.price} / {plan.per}</T>
        {plan.perMonth ? <T v="bodySm" color={colors.textMuted}>{plan.perMonth} a month</T> : null}
      </View>
    </Pressable>
  );
}

function Subscribe({ onDone }: { onDone: () => void }) {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    loadPlans()
      .then((p) => {
        setPlans(p);
        setPicked((cur) => cur ?? p[0]?.id ?? null);
        setErr(p.length ? null : 'No plans are available right now. Please try again later.');
      })
      .catch((e) => setErr(errText(e)));
  }, []);
  useEffect(load, [load]);

  const plan = plans?.find((p) => p.id === picked);
  const subscribe = async () => {
    if (!plan || busy) return;
    setBusy(true);
    try {
      const r = await buy(plan);
      if (r === 'done') onDone();
      if (r === 'pending') Alert.alert('Waiting for approval', 'Tariq+ turns on by itself as soon as the payment is approved.');
    } catch (e) {
      Alert.alert('Could not subscribe', errText(e));
    } finally {
      setBusy(false);
    }
  };
  const doRestore = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (await restore()) onDone();
      else Alert.alert('Nothing to restore', `No active Tariq+ subscription was found on this ${STORE} account.`);
    } catch (e) {
      Alert.alert('Could not restore', errText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!plans && !err) return <ActivityIndicator color={colors.gold} />;
  return (
    <>
      {err ? (
        <Card style={{ gap: 10 }}>
          <T v="bodySm" color={colors.textMuted}>{err}</T>
          {purchasesReady() ? <GhostButton label="Try again" icon="refresh" onPress={load} /> : null}
        </Card>
      ) : null}
      {plans?.length ? <View style={{ gap: 8 }}>{plans.map((p) => <PlanRow key={p.id} plan={p} on={p.id === picked} onPress={() => setPicked(p.id)} />)}</View> : null}
      {plan ? (
        <>
          <GoldButton label={busy ? 'One moment…' : plan.trial ? `Start ${plan.trial} free trial` : 'Subscribe'} icon="star-four-points" onPress={subscribe} disabled={busy} />
          <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>
            {plan.trial ? `Free for the ${plan.trial} trial, then ` : ''}{plan.price} every {plan.per}. Renews by itself until you cancel, at least 24 hours before the period ends, in your {STORE} account.
          </T>
        </>
      ) : null}
      {purchasesReady() ? <GhostButton label="Restore purchases" icon="restore" onPress={doRestore} /> : null}
    </>
  );
}

function LegalLinks() {
  const links = ([['Terms of use', TERMS_URL], ['Privacy policy', PRIVACY_URL]] as const).filter(([, url]) => url);
  return (
    <Row gap={20} style={{ justifyContent: 'center' }}>
      {links.map(([label, url]) => (
        <Pressable key={label} accessibilityRole="link" hitSlop={8} onPress={() => Linking.openURL(url!)}>
          <T v="labelMd" color={colors.gold}>{label}</T>
        </Pressable>
      ))}
    </Row>
  );
}

export default function Paywall() {
  const { feature } = useLocalSearchParams<{ feature?: FeatureId }>();
  const { status, endsAt, willRenew } = useEntitlement();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const when = endsAt ? (willRenew === false ? `Ends on ${date(endsAt)}` : willRenew ? `Renews on ${date(endsAt)}` : null) : null;

  return (
    <Screen>
      <Row style={{ justifyContent: 'flex-end' }}>
        <IconButton icon="close" label="Close" onPress={close} />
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

      {status === 'free' ? null : (
        <Card variant="emerald" style={{ alignItems: 'center', gap: 6 }}>
          <Icon name="check-decagram" size={28} color={colors.emeraldBright} />
          <T v="headlineSm">{status === 'trial' ? 'Your free trial is on' : 'Tariq+ active'}</T>
          {when ? <T v="bodySm" color={colors.textMuted}>{when}</T> : null}
        </Card>
      )}

      <Card variant="raised" style={{ gap: space.md }}>
        {PERKS.map((p) => (
          <Row key={p.title} gap={12} style={{ alignItems: 'flex-start' }}>
            <Icon name={p.icon} size={22} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.title}</T>
              <T v="bodySm" color={colors.textMuted}>{p.body}</T>
            </View>
          </Row>
        ))}
      </Card>

      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
        Prayer times, Quran, Azkar, tasbih, Qibla and the Hijri calendar stay free forever.
      </T>

      {status === 'free' ? (
        <Subscribe onDone={close} />
      ) : purchasesReady() ? (
        <GhostButton label="Manage subscription" icon="cog-outline" onPress={() => manageSubscription().catch((e) => Alert.alert('Could not open it', errText(e)))} />
      ) : null}
      <LegalLinks />
    </Screen>
  );
}
