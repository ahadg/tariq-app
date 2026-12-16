// Profile · "Spiritual Ledger" (basic stats & settings free; analytics are Tariq+).
// The Qada ledger moved to its own screen, opened from Home's quick actions.
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Switch, View } from 'react-native';
import { AppHeader, Card, IconButton, GhostButton, Icon, type IconName, Inset, Pill, ProgressBar, Row, Screen, SectionHeader, Stat, T } from '@/components/ui';
import { PRAYERS, USER } from '@/data/mock';
import { useAnalytics } from '@/data/useAnalytics';
import { toHijri } from '@/lib/hijri';
import { useSocial, type ShareKey } from '@/data/social';
import { useMyStreaks } from '@/data/useMyStreaks';
import { useTestMode } from '@/data/testMode';
import { ReciterRow } from '@/components/ReciterRow';
import { MyAvatar } from '@/components/Avatar';
import { pickAndUploadAvatar } from '@/lib/avatarPicker';
import { Flame, StreakBar } from '@/components/Streaks';
import { useEntitlement } from '@/premium/entitlement';
import { LockedSection, openPaywall } from '@/premium/PremiumGate';
import { useAccount } from '@/server/account';
import { colors, radius, space } from '@/theme/tokens';

const SHARE_OPTIONS: { key: ShareKey; label: string; icon: IconName; color: string }[] = [
  { key: 'prayer', label: 'Prayer streak', icon: 'mosque', color: '#F5C869' },
  { key: 'tahajjud', label: 'Tahajjud streak', icon: 'moon-waning-crescent', color: '#A78BFA' },
  { key: 'tasbih', label: 'Tasbih count & streak', icon: 'fingerprint', color: '#4EDEA3' },
  { key: 'quran', label: 'Quran progress', icon: 'book-open-page-variant', color: '#60A5FA' },
  { key: 'deeds', label: 'Deeds this week', icon: 'key-variant', color: '#F472B6' },
  { key: 'distance', label: 'Approximate distance', icon: 'map-marker-outline', color: '#2DD4BF' },
];

/** Who is signed in, with their picture. Signing out goes back to the sign-in screen. */
function AccountCard() {
  const { userId, name, method, plus, avatarUrl, signOut, deleteAccount, removeAvatar } = useAccount();
  const [busy, setBusy] = useState(false);
  const fail = (e: unknown) => Alert.alert('Could not update your picture', e instanceof Error ? e.message : String(e));
  const changePhoto = async () => {
    setBusy(true);
    try {
      await pickAndUploadAvatar();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  const [deleting, setDeleting] = useState(false);
  const deleteNow = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
    } catch (e) {
      setDeleting(false);
      Alert.alert('Could not delete your account', e instanceof Error ? e.message : String(e));
    }
  };
  const confirmDelete = () => {
    if (deleting) return;
    Alert.alert('Delete your account?', 'Your account, friends, posts, messages and cloud data are deleted for good. This can’t be undone. A store subscription has to be cancelled in the App Store or Google Play. What is saved on this phone stays until you remove the app.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete account', style: 'destructive', onPress: deleteNow },
    ]);
  };
  const resetPhoto = () =>
    Alert.alert('Remove your picture?', 'You will get your default Tariq pattern back.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeAvatar().catch(fail) },
    ]);
  return (
    <Card style={{ gap: 12 }}>
      <Row gap={14}>
        <Pressable accessibilityRole="button" accessibilityLabel="Change profile picture" onPress={userId ? changePhoto : undefined} disabled={busy}>
          <MyAvatar size={64} />
          <View style={{ position: 'absolute', right: -2, bottom: -2, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface }}>
            {busy ? <ActivityIndicator size="small" color={colors.onGold} /> : <Icon name="camera" size={13} color={colors.onGold} />}
          </View>
        </Pressable>
        <View style={{ flex: 1, gap: 6 }}>
          <T v="headlineSm" numberOfLines={1}>{name ?? 'Signed in'}</T>
          <Row gap={6}>
            {method === 'test' ? <Pill label="Test account" tone="emerald" icon="flask-outline" /> : null}
            {plus === null ? null : <Pill label={plus ? 'Tariq+' : 'Free'} tone={plus ? 'gold' : 'neutral'} />}
          </Row>
        </View>
      </Row>
      {userId ? (
        <Row gap={8}>
          <GhostButton label={avatarUrl ? 'Change picture' : 'Add a picture'} icon="image-outline" tone="gold" onPress={changePhoto} />
          {avatarUrl ? <GhostButton label="Use default" icon="star-four-points-outline" onPress={resetPhoto} /> : null}
        </Row>
      ) : null}
      <GhostButton label="Sign out" icon="logout" onPress={() => signOut()} />
      <GhostButton label={deleting ? 'Deleting…' : 'Delete account'} icon="trash-can-outline" tone="ember" onPress={confirmDelete} />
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
  const { name } = useAccount();
  const stats = useAnalytics(30);
  const pct = (v: number | null) => (v == null ? '–' : `${Math.round(v * 1000) / 10}%`);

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
          <Pill label={`${toHijri(new Date()).year} AH`} tone="neutral" />
        </Row>
        <T v="headlineLg">{name ?? USER.name}</T>
        <Row gap={10}>
          <Stat label="Prayers" value={stats.prayersTotal.toLocaleString()} caption={`${stats.prayersThisWeek} this week`} icon="clock-check-outline" tone="emerald" />
          <Stat label="Dhikr beads" value={stats.tasbihTotal.toLocaleString()} caption={`${Math.floor(stats.tasbihTotal / 33).toLocaleString()} rounds of 33`} icon="fingerprint" />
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
          <T v="bodySm" color={colors.textMuted}>Deeds, Jannah, more goals, Qada ledger & analytics</T>
        </View>
        <Icon name="chevron-right" size={20} color={colors.textFaint} />
      </Card>

      <LockedSection feature="advancedLedger" title="Fortification Analytics" description="30-day prayer heatmap, streaks, Quran, Tahajjud and Qada progress from your own log.">
        <Card style={{ gap: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineSm">Fortification Analytics</T>
            <T v="labelMd" color={colors.textMuted}>Last 30 days</T>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="labelMd" color={colors.textMuted}>Daily prayer fulfilment</T>
            <T v="labelMd" color={colors.emeraldBright}>{pct(stats.fulfilment)}</T>
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {stats.heat.map((d) => (
              <View
                key={d.key}
                accessibilityLabel={`${d.date.toDateString()}: ${d.prayed} of 5`}
                style={{
                  width: 26,
                  height: 18,
                  borderRadius: 4,
                  borderWidth: d.today ? 1 : 0,
                  borderColor: colors.gold,
                  backgroundColor: d.before
                    ? 'rgba(255,255,255,0.04)'
                    : d.prayed >= 5
                      ? colors.emerald
                      : d.prayed > 0
                        ? `rgba(16,185,129,${0.15 + d.prayed * 0.12})`
                        : 'rgba(255,255,255,0.1)',
                }}
              />
            ))}
          </View>
          <T v="bodySm" color={colors.textMuted}>Green: all five · Faded: some · Grey: none logged{stats.trackedDays < 30 ? ` · Tracking for ${stats.trackedDays + 1} day${stats.trackedDays ? 's' : ''}` : ''}</T>

          <Row gap={10}>
            <Inset style={{ flex: 1, gap: 2 }}>
              <T v="labelXs" color={colors.textMuted}>All-five streak</T>
              <T v="headlineMd">{stats.streak}d</T>
              <T v="bodySm" color={colors.textMuted}>Best {stats.best}d</T>
            </Inset>
            <Inset style={{ flex: 1, gap: 2 }}>
              <T v="labelXs" color={colors.textMuted}>Complete days</T>
              <T v="headlineMd">{stats.fullDays}</T>
              <T v="bodySm" color={colors.textMuted}>of {stats.trackedDays} tracked</T>
            </Inset>
          </Row>

          <View style={{ gap: 6 }}>
            <T v="labelXs" color={colors.textMuted}>Each prayer, days prayed</T>
            {PRAYERS.map((p) => (
              <Row key={p.id} gap={10}>
                <T v="bodySm" style={{ width: 60 }}>{p.name}</T>
                <View style={{ flex: 1 }}>
                  <ProgressBar value={stats.trackedDays ? stats.perPrayer[p.id] / stats.trackedDays : 0} tone="emerald" />
                </View>
                <T v="labelMd" color={colors.textMuted} style={{ width: 44, textAlign: 'right' }}>{stats.perPrayer[p.id]}/{stats.trackedDays}</T>
              </Row>
            ))}
          </View>

          <Row gap={10}>
            <Inset style={{ flex: 1, gap: 2 }}>
              <Icon name="book-open-page-variant" size={16} color="#60A5FA" />
              <T v="headlineSm">{stats.quranDays}d</T>
              <T v="bodySm" color={colors.textMuted}>Quran read{stats.pagesInWindow ? ` · ${stats.pagesInWindow} pages` : ''}</T>
            </Inset>
            <Inset style={{ flex: 1, gap: 2 }}>
              <Icon name="moon-waning-crescent" size={16} color="#A78BFA" />
              <T v="headlineSm">{stats.tahajjudNights}</T>
              <T v="bodySm" color={colors.textMuted}>Tahajjud nights</T>
            </Inset>
            <Inset style={{ flex: 1, gap: 2 }}>
              <Icon name="history" size={16} color={colors.gold} />
              <T v="headlineSm">{stats.qadaMadeUp}</T>
              <T v="bodySm" color={colors.textMuted}>Qada made up{stats.qadaOwed ? ` · ${stats.qadaOwed} left` : ''}</T>
            </Inset>
          </Row>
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
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Tariq v{Constants.expoConfig?.version ?? '1.0.0'} · Crafted for Sakinah</T>
    </Screen>
  );
}
