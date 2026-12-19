// Friend streaks with real friends, through the Tariq server: send a friend a
// streak request for some deeds; once they accept, each deed keeps its own flame.
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { BuddySettingsSheet } from '@/components/BuddyStreaks';
import { Flame } from '@/components/Streaks';
import { AppHeader, Card, GhostButton, GoldButton, Icon, IconButton, Row, Screen, T } from '@/components/ui';
import { STREAK_DEEDS, deedInfo, useBuddySettings, dayKey, type StreakDeed } from '@/data/buddyStreaks';
import { PLUS_ON_SALE } from '@/config';
import { PremiumGate } from '@/premium/PremiumGate';
import { apiBase } from '@/server/api';
import { useAccount } from '@/server/account';
import { useServerBuddies, type ServerBuddy } from '@/server/buddies';
import { colors, fonts, radius } from '@/theme/tokens';

const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

function DeedPicker({ value, onChange }: { value: StreakDeed[]; onChange: (v: StreakDeed[]) => void }) {
  const toggle = (d: StreakDeed) => onChange(value.includes(d) ? (value.length > 1 ? value.filter((x) => x !== d) : value) : [...value, d]);
  return (
    <Row gap={6} style={{ flexWrap: 'wrap' }}>
      {STREAK_DEEDS.map((d) => {
        const on = value.includes(d.id);
        return (
          <Pressable key={d.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle(d.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: on ? d.color : colors.glassStrokeStrong, backgroundColor: on ? `${d.color}22` : 'transparent' }}>
            <Icon name={on ? 'check' : d.icon} size={15} color={on ? d.color : colors.textMuted} />
            <T v="labelMd" color={on ? d.color : colors.textMuted}>{d.label}</T>
          </Pressable>
        );
      })}
    </Row>
  );
}


function BuddyCard({ b }: { b: ServerBuddy }) {
  const { setDeeds, remove } = useServerBuddies();
  const bs = useBuddySettings();
  const [editing, setEditing] = useState(false);
  const [pick, setPick] = useState<StreakDeed[]>(b.deeds.map((d) => d.deed));
  const first = b.friend.name.split(' ')[0];
  const best = Math.max(0, ...b.deeds.map((d) => d.current));
  const save = async () => {
    try {
      await setDeeds(b.id, pick);
      setEditing(false);
    } catch (e) {
      Alert.alert('Could not save', errText(e));
    }
  };
  const end = () =>
    Alert.alert(`End streaks with ${first}?`, 'All your shared flames with them end. You can invite them again later.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'End streaks', style: 'destructive', onPress: () => remove(b.id).catch((e) => Alert.alert('Could not end', errText(e))) },
    ]);
  return (
    <Card variant={best > 0 ? 'gold' : 'raised'} style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="headlineSm">{b.friend.name}</T>
        <Row gap={4}>
          <Flame size={18} active={best > 0} />
          <T v="headlineSm">{best}</T>
        </Row>
      </Row>
      {editing ? (
        <>
          <T v="bodySm" color={colors.textMuted}>Which deeds do you keep together? Removing one ends its streak.</T>
          <DeedPicker value={pick} onChange={setPick} />
          <GoldButton label="Save" icon="check" onPress={save} />
          <GhostButton label={`End streaks with ${first}`} icon="close" tone="ember" onPress={end} />
          <GhostButton label="Cancel" onPress={() => setEditing(false)} />
        </>
      ) : (
        <>
          {b.deeds.map((d) => {
            const info = deedInfo(d.deed);
            const both = d.meToday && d.friendToday;
            const waitingOnPrayer = d.deed === 'prayer' && !d.meToday && bs.shareMode === 'ask' && bs.prayerAskedOn === dayKey() && bs.prayerSharedOn !== dayKey();
            const status = both ? 'Both done today ✓' : d.friendToday ? `${first} did it · your turn` : d.meToday ? `You did it · waiting for ${first}` : 'Neither yet today';
            return (
              <View key={d.deed} style={{ gap: 6, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: both ? `${info.color}88` : colors.glassStroke, backgroundColor: both ? `${info.color}14` : colors.glass1 }}>
                <Row gap={10}>
                  <Icon name={info.icon} size={20} color={info.color} />
                  <View style={{ flex: 1 }}>
                    <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{info.label}</T>
                    <T v="bodySm" color={both ? colors.emeraldBright : d.friendToday ? colors.ember : colors.textMuted}>{status}</T>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Row gap={3}>
                      <Flame size={18} active={d.current > 0} />
                      <T v="headlineSm">{d.current}</T>
                    </Row>
                    {d.best > d.current ? <T v="bodySm" color={colors.textFaint}>best {d.best}</T> : null}
                  </View>
                </Row>
                {waitingOnPrayer ? <GhostButton label={`Tell ${first} you prayed all five`} icon="send" tone="gold" onPress={() => bs.set({ prayerSharedOn: dayKey() })} /> : null}
              </View>
            );
          })}
          <GhostButton label="Change shared deeds" icon="pencil-outline" onPress={() => { setPick(b.deeds.map((d) => d.deed)); setEditing(true); }} />
        </>
      )}
    </Card>
  );
}

/** Streak requests you received (accept or decline) and sent (take back). */
function StreakRequests() {
  const { requests, acceptRequest, removeRequest } = useServerBuddies();
  const fail = (e: unknown) => Alert.alert('Something went wrong', errText(e));
  if (!requests.received.length && !requests.sent.length) return null;
  return (
    <>
      {requests.received.map((r) => {
        const first = r.person.name.split(' ')[0];
        return (
          <Card key={r.id} variant="gold" style={{ gap: 10 }}>
            <Row gap={8}>
              <Flame size={20} />
              <T v="headlineSm" style={{ flex: 1 }}>{first} wants to keep a streak with you</T>
            </Row>
            <T v="bodySm" color={colors.textMuted}>On these deeds. Each gets its own flame that grows on days you both do it.</T>
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              {r.deeds.map((d) => {
                const info = deedInfo(d);
                return (
                  <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: info.color, backgroundColor: `${info.color}22` }}>
                    <Icon name={info.icon} size={15} color={info.color} />
                    <T v="labelMd" color={info.color}>{info.label}</T>
                  </View>
                );
              })}
            </Row>
            <Row gap={8}>
              <GoldButton label="Accept" icon="check" onPress={() => acceptRequest(r.id).catch(fail)} style={{ flex: 1 }} />
              <GhostButton label="Decline" icon="close" onPress={() => removeRequest(r.id).catch(fail)} />
            </Row>
          </Card>
        );
      })}
      {requests.sent.map((r) => (
        <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="clock-outline" size={18} color={colors.textMuted} />
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>Waiting for {r.person.name.split(' ')[0]}</T>
            <T v="bodySm" color={colors.textMuted}>{r.deeds.map((d) => deedInfo(d).label).join(' · ')}</T>
          </View>
          <GhostButton label="Take back" onPress={() => removeRequest(r.id).catch(fail)} />
        </Card>
      ))}
    </>
  );
}

/** Pick a friend and the deeds, then send them a streak request. */
function StartStreakCard({ preselect }: { preselect?: { id: string; name: string } }) {
  const { buddies, requestStreak } = useServerBuddies();
  const friends = buddies.map((b) => b.friend);
  if (preselect && !friends.some((f) => f.id === preselect.id)) friends.unshift(preselect);
  const [friendId, setFriendId] = useState<string | null>(preselect?.id ?? null);
  const [deeds, setDeeds] = useState<StreakDeed[]>(['prayer', 'quran']);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const picked = friends.find((f) => f.id === friendId);
  const send = async () => {
    if (!picked) return setMsg({ text: 'Pick a friend first.', bad: true });
    setBusy(true);
    setMsg(null);
    try {
      const status = await requestStreak(picked.id, deeds);
      const first = picked.name.split(' ')[0];
      setMsg({ text: status === 'started' ? `${first} had already asked you, so your streaks start today.` : `Request sent. Your streaks start when ${first} accepts.` });
    } catch (e) {
      setMsg({ text: errText(e), bad: true });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card variant="raised" style={{ gap: 10 }}>
      <Row gap={8}>
        <Icon name="fire" size={20} color={colors.gold} />
        <T v="headlineSm">Start a streak</T>
      </Row>
      {!friends.length ? (
        <>
          <T v="bodySm" color={colors.textMuted}>Add friends first: find them in Ummah and send salam. Then come back to start a streak.</T>
          <GhostButton label="Find friends" icon="account-search-outline" tone="gold" onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'nearby' } })} />
        </>
      ) : (
        <>
          <T v="labelMd" color={colors.textMuted}>With</T>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {friends.map((f) => {
              const on = f.id === friendId;
              return (
                <Pressable key={f.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { setFriendId(f.id); setMsg(null); }} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStrokeStrong, backgroundColor: on ? colors.goldSoft : 'transparent' }}>
                  <T v="labelMd" color={on ? colors.gold : colors.textMuted}>{f.name}</T>
                </Pressable>
              );
            })}
          </Row>
          <T v="labelMd" color={colors.textMuted}>On these deeds</T>
          <DeedPicker value={deeds} onChange={(d) => { setDeeds(d); setMsg(null); }} />
          <GoldButton label={busy ? 'Sending…' : picked ? `Ask ${picked.name.split(' ')[0]} to keep a streak` : 'Send streak request'} icon="send" onPress={send} disabled={busy || !picked} />
          <T v="bodySm" color={colors.textFaint}>{PLUS_ON_SALE ? 'Both of you need Tariq+. ' : ''}Friends only ever see done or not done.</T>
        </>
      )}
      {msg ? <T v="bodySm" color={msg.bad ? colors.ember : colors.emeraldBright}>{msg.text}</T> : null}
    </Card>
  );
}

export default function BuddiesScreen() {
  return (
    <PremiumGate feature="community" subtitle="Friend streaks">
      <Buddies />
    </PremiumGate>
  );
}

function Buddies() {
  const { userId, name, signOut } = useAccount();
  const { buddies, loading, error, refresh, loadRequests } = useServerBuddies();
  // "Start a streak" on a member's page opens this screen with that friend picked.
  const params = useLocalSearchParams<{ friend?: string; name?: string }>();
  useFocusEffect(
    useCallback(() => {
      refresh();
      loadRequests();
    }, [refresh, loadRequests]),
  );
  const [settings, setSettings] = useState(false);
  const signedIn = !!userId;

  return (
    <Screen>
      <AppHeader back subtitle="Friend streaks" right={<IconButton icon="bell-cog-outline" label="Streak reminders" color={colors.gold} onPress={() => setSettings(true)} />} />
      {!signedIn ? (
        <>
          <Card style={{ gap: 8 }}>
            <T v="headlineSm">Keep deeds together</T>
            <T v="bodySm" color={colors.textMuted}>Sign in to keep streaks with real friends. Each shared deed gets its own flame that grows on days you both do it, and you’ll get a nudge when a friend has done theirs. Friends only ever see done or not done.</T>
          </Card>
          <GoldButton label="Sign in" icon="login" onPress={() => router.push('/sign-in')} />
        </>
      ) : (
        <>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="bodySm" color={colors.textMuted}>Signed in as <T v="bodySm" style={{ fontFamily: fonts.semibold }}>{name}</T></T>
            <Row gap={10}>
              {loading ? <ActivityIndicator color={colors.gold} /> : <IconButton icon="refresh" label="Refresh" color={colors.textMuted} onPress={refresh} />}
              <Pressable accessibilityRole="button" onPress={() => signOut()}>
                <T v="labelMd" color={colors.gold}>Sign out</T>
              </Pressable>
            </Row>
          </Row>
          {error ? (
            <Card style={{ gap: 4, borderColor: colors.ember }}>
              <T v="bodySm" color={colors.ember}>{error}</T>
              {__DEV__ ? <T v="bodySm" color={colors.textFaint}>Server: {apiBase()}</T> : null}
            </Card>
          ) : null}
          <StreakRequests />
          {buddies.filter((b) => b.deeds.length).map((b) => (
            <BuddyCard key={b.id} b={b} />
          ))}
          {!buddies.some((b) => b.deeds.length) && !loading && !error ? <T v="bodySm" color={colors.textMuted}>No streaks yet. Start one with a friend below.</T> : null}
          <StartStreakCard preselect={params.friend ? { id: params.friend, name: params.name ?? 'Friend' } : undefined} />
        </>
      )}
      <BuddySettingsSheet visible={settings} onClose={() => setSettings(false)} />
    </Screen>
  );
}
