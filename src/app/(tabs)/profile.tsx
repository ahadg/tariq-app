// Profile · "Spiritual Ledger" (basic stats & settings free; Qada, Wasiyyah and analytics are Tariq+).
import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { AppHeader, Card, IconButton, GhostButton, GoldButton, Icon, type IconName, Inset, Pill, ProgressBar, Row, Screen, SectionHeader, Stat, T } from '@/components/ui';
import { USER } from '@/data/mock';
import { useSocial, type ShareKey } from '@/data/social';
import { useMyStreaks } from '@/data/useMyStreaks';
import { useTestMode } from '@/data/testMode';
import { ReciterRow } from '@/components/ReciterRow';
import { Flame, StreakBar } from '@/components/Streaks';
import { useEntitlement } from '@/premium/entitlement';
import { LockedSection, openPaywall } from '@/premium/PremiumGate';
import { useAccount } from '@/server/account';
import { colors, radius, space } from '@/theme/tokens';

const QADA = [
  { name: 'Fajr', owed: 4 },
  { name: 'Dhuhr', owed: 1 },
  { name: 'Asr', owed: 3 },
  { name: 'Maghrib', owed: 0 },
  { name: 'Isha', owed: 6 },
];

const WILL = [
  { title: 'Declared Faith & Creed (Shahadah)', sub: 'Witness statement recorded', done: true },
  { title: 'Burial & Janazah Sunnah Protocol', sub: 'Simple shrouded burial instructions', done: true },
  { title: 'Outstanding Debts & Trust Register', sub: '2 financial obligations documented', done: true },
  { title: 'One-Third Voluntary Bequest', sub: 'Pending endowment designation', done: false },
];

const SHARE_OPTIONS: { key: ShareKey; label: string; icon: IconName; color: string }[] = [
  { key: 'prayer', label: 'Prayer streak', icon: 'mosque', color: '#F5C869' },
  { key: 'tahajjud', label: 'Tahajjud streak', icon: 'moon-waning-crescent', color: '#A78BFA' },
  { key: 'tasbih', label: 'Tasbih count & streak', icon: 'fingerprint', color: '#4EDEA3' },
  { key: 'quran', label: 'Quran progress', icon: 'book-open-page-variant', color: '#60A5FA' },
  { key: 'deeds', label: 'Deeds this week', icon: 'key-variant', color: '#F472B6' },
  { key: 'distance', label: 'Approximate distance', icon: 'map-marker-outline', color: '#2DD4BF' },
];

/** Who is signed in. Signing out goes back to the sign-in screen. */
function AccountCard() {
  const { userId, name, method, plus, signOut } = useAccount();
  return (
    <Card style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={8}>
          <Icon name="account-circle" size={20} color={colors.gold} />
          <T v="headlineSm">{name ?? 'Signed in'}</T>
        </Row>
        <Row gap={6}>
          {method === 'test' ? <Pill label="Test account" tone="emerald" icon="flask-outline" /> : null}
          {plus === null ? null : <Pill label={plus ? 'Tariq+' : 'Free'} tone={plus ? 'gold' : 'neutral'} />}
        </Row>
      </Row>
      <GhostButton label="Sign out" icon="logout" onPress={() => signOut()} />
    </Card>
  );
}

const SETTINGS: { icon: IconName; title: string; sub: string }[] = [
  { icon: 'volume-high', title: 'Adhan audio callouts', sub: 'Melodic Azan at each prayer' },
  { icon: 'cellphone-text', title: 'Live countdown', sub: 'Next prayer countdown on lock screen' },
  { icon: 'weather-night', title: 'Bedside Tahajjud mode', sub: 'Low-light display for night prayer' },
  { icon: 'vibrate', title: 'Haptic feedback', sub: 'Subtle click for each tasbih bead' },
];

export default function Profile() {
  const { status, trialDaysLeft, purchase, reset } = useEntitlement();
  const streaks = useMyStreaks();
  const testMode = useTestMode();
  const { myShares, setShare } = useSocial();
  const [toggles, setToggles] = useState<Record<string, boolean>>({});
  const heat = Array.from({ length: 30 }, (_, i) => (i === 4 || i === 11 ? 'repaired' : i === 29 ? 'missed' : 'ontime'));

  return (
    <Screen>
      <AppHeader subtitle="Me" right={<IconButton icon="star-four-points-outline" color={colors.gold} onPress={() => openPaywall()} />} />

      {/* TEMPORARY: switch Tariq+ on and off while building paid features. Never in a release build. */}
      {__DEV__ ? (
        <Row gap={12} style={{ padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: status === 'free' ? colors.glassStrokeStrong : colors.gold, backgroundColor: status === 'free' ? colors.glass1 : colors.goldSoft }}>
          <Icon name={status === 'free' ? 'lock' : 'lock-open-variant'} size={22} color={status === 'free' ? colors.textMuted : colors.gold} />
          <View style={{ flex: 1 }}>
            <T v="headlineSm">Tariq+ {status === 'free' ? 'off' : 'on'}</T>
            <T v="bodySm" color={colors.textMuted}>For testing only</T>
          </View>
          <Switch accessibilityLabel="Tariq+ for testing" value={status !== 'free'} onValueChange={(on) => (on ? purchase() : reset())} trackColor={{ true: colors.gold, false: '#333' }} />
        </Row>
      ) : null}
      {/* TEMPORARY: test mode shows buttons that trigger things on demand (e.g. the Tahajjud alarm). Remove before release. */}
      {__DEV__ ? (
        <Row gap={12} style={{ padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: testMode.on ? colors.emeraldBright : colors.glassStrokeStrong, backgroundColor: testMode.on ? 'rgba(16,185,129,0.1)' : colors.glass1 }}>
          <Icon name="flask-outline" size={22} color={testMode.on ? colors.emeraldBright : colors.textMuted} />
          <View style={{ flex: 1 }}>
            <T v="headlineSm">Test mode {testMode.on ? 'on' : 'off'}</T>
            <T v="bodySm" color={colors.textMuted}>Adds test buttons, like ringing the Tahajjud alarm now</T>
          </View>
          <Switch accessibilityLabel="Test mode" value={testMode.on} onValueChange={testMode.set} trackColor={{ true: colors.emerald, false: '#333' }} />
        </Row>
      ) : null}

      <AccountCard />

      <Card variant="raised" style={{ gap: space.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pill label="Sojourn in progress" tone="gold" icon="circle-medium" />
          <Pill label="1446 AH" tone="neutral" />
        </Row>
        <View>
          <T v="headlineLg">{USER.name}</T>
          <T v="bodySm" color={colors.textMuted}>Age {USER.age} · Station: Al-Ghuraba</T>
        </View>
        <Inset>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="bodySm" color={colors.textMuted}>Mortal lifespan horizon</T>
            <T v="labelMd" color={colors.gold}>{Math.round(USER.lifespanPct * 1000) / 10}% elapsed</T>
          </Row>
          <ProgressBar value={USER.lifespanPct} tone="mixed" />
          <T v="bodySm" color={colors.textMuted}>{USER.daysWalked.toLocaleString()} days walked · Target 63–70 yrs (Sunnah arc)</T>
        </Inset>
        <Row gap={10}>
          <Stat label="Prayers" value={USER.prayersRecorded.toLocaleString()} caption={`${Math.round(USER.onTimeRate * 100)}% on time`} icon="clock-check-outline" tone="emerald" />
          <Stat label="Dhikr beads" value={USER.dhikrBeads.toLocaleString()} caption="994 tasbih cycles" icon="fingerprint" />
        </Row>
      </Card>

      {/* Streaks */}
      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={6}>
            <Flame size={20} />
            <T v="headlineSm">My streaks</T>
          </Row>
          <T v="labelMd" color={colors.textMuted}>{streaks.total} days of light</T>
        </Row>
        <StreakBar />
      </Card>

      <ReciterRow />

      {/* Privacy: what others can see */}
      <Card style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={8}>
            <Icon name="eye-settings-outline" size={20} color={colors.gold} />
            <T v="headlineSm">What I share</T>
          </Row>
          <GhostButton label="Preview" icon="account-eye-outline" onPress={() => router.push({ pathname: '/member/[id]', params: { id: 'me' } })} />
        </Row>
        <T v="bodySm" color={colors.textMuted}>Choose what other members see on your profile. Shared to inspire, never to show off.</T>
        {SHARE_OPTIONS.map((o) => (
          <Row key={o.key} gap={12} style={{ paddingVertical: 4 }}>
            <Icon name={o.icon} size={18} color={o.color} />
            <T v="bodyMd" style={{ flex: 1 }}>{o.label}</T>
            <Switch value={myShares[o.key]} onValueChange={(v) => setShare(o.key, v)} trackColor={{ true: colors.emerald, false: '#333' }} />
          </Row>
        ))}
      </Card>

      <Card
        variant={status === 'free' ? 'gold' : 'emerald'}
        onPress={() => openPaywall()}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <Icon name="star-four-points" size={22} color={status === 'free' ? colors.gold : colors.emeraldBright} />
        <View style={{ flex: 1 }}>
          <T v="headlineSm">{status === 'free' ? 'Upgrade to Tariq+' : status === 'trial' ? `Tariq+ trial · ${trialDaysLeft}d left` : 'Tariq+ active'}</T>
          <T v="bodySm" color={colors.textMuted}>Deeds, Jannah, more goals, Qada ledger & more</T>
        </View>
        <Icon name="chevron-right" size={20} color={colors.textFaint} />
      </Card>

      <LockedSection feature="advancedLedger" title="Fortification Analytics" description="30-day prayer heatmap, on-time trends and grave-torch status.">
        <Card>
          <T v="headlineSm">Fortification Analytics</T>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="labelMd" color={colors.textMuted}>Daily prayer fulfillment (30 days)</T>
            <T v="labelMd" color={colors.emeraldBright}>96.6%</T>
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {heat.map((h, i) => (
              <View
                key={i}
                style={{
                  width: 26,
                  height: 18,
                  borderRadius: 4,
                  backgroundColor: h === 'ontime' ? colors.emerald : h === 'repaired' ? colors.gold : 'rgba(255,255,255,0.1)',
                }}
              />
            ))}
          </View>
          <T v="bodySm" color={colors.textMuted}>Green: on time · Gold: repaired via Tawbah · Grey: unresolved Qada</T>
        </Card>
      </LockedSection>

      <LockedSection feature="advancedLedger" title="Qada Ledger" description="Track missed obligatory prayers and repay them one by one.">
        <Card variant="ember">
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineSm">Qada Ledger · remaining</T>
            <T v="headlineMd" color={colors.ember}>{QADA.reduce((a, q) => a + q.owed, 0)}</T>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            {QADA.map((q) => (
              <View key={q.name} style={{ alignItems: 'center', gap: 4 }}>
                <T v="labelXs" color={colors.textMuted}>{q.name}</T>
                <T v="headlineSm">{q.owed}</T>
                <Icon name={q.owed ? 'minus-box-outline' : 'check-circle'} size={20} color={q.owed ? colors.gold : colors.emeraldBright} />
              </View>
            ))}
          </Row>
          <GhostButton label="Bulk log past debts" icon="plus-circle-outline" tone="gold" />
        </Card>
      </LockedSection>

      <LockedSection feature="advancedLedger" title="Spiritual Will (Al-Wasiyyah)" description="Prepare your Shahadah, burial wishes, debts register and bequest.">
        <Card>
          <T v="headlineSm">Spiritual Will (Al-Wasiyyah)</T>
          {WILL.map((w) => (
            <Inset key={w.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name={w.done ? 'check-circle-outline' : 'circle-outline'} size={20} color={w.done ? colors.emeraldBright : colors.gold} />
              <View style={{ flex: 1 }}>
                <T v="bodyMd">{w.title}</T>
                <T v="bodySm" color={colors.textMuted}>{w.sub}</T>
              </View>
            </Inset>
          ))}
          <GoldButton label="Review & generate Wasiyyah" icon="file-document-outline" />
        </Card>
      </LockedSection>

      <SectionHeader title="Sensory & System Integrations" />
      <Card>
        {SETTINGS.map((s) => (
          <Row key={s.title} gap={12} style={{ paddingVertical: 6 }}>
            <Icon name={s.icon} size={20} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd">{s.title}</T>
              <T v="bodySm" color={colors.textMuted}>{s.sub}</T>
            </View>
            <Switch
              value={toggles[s.title] ?? true}
              onValueChange={(v) => setToggles((t) => ({ ...t, [s.title]: v }))}
              trackColor={{ true: colors.emerald, false: '#333' }}
            />
          </Row>
        ))}
      </Card>

      <GhostButton label="Open my companions (Suhbah)" icon="account-group-outline" onPress={() => router.push('/suhbah')} />
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Tariq v0.1 · Crafted for Sakinah</T>
    </Screen>
  );
}
