// Friend streaks with real friends, through the Tariq server: invite with a
// code, then each shared deed keeps its own flame.
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Share, TextInput, View } from 'react-native';
import { BuddySettingsSheet } from '@/components/BuddyStreaks';
import { Flame } from '@/components/Streaks';
import { AppHeader, Card, GhostButton, GoldButton, Icon, IconButton, Row, Screen, T } from '@/components/ui';
import { STREAK_DEEDS, deedInfo, useBuddySettings, dayKey, type StreakDeed } from '@/data/buddyStreaks';
import { apiBase } from '@/server/api';
import { useAccount } from '@/server/account';
import { useServerBuddies, type Invite, type ServerBuddy } from '@/server/buddies';
import { colors, fonts, radius, space } from '@/theme/tokens';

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

const inputStyle = { flex: 1, color: colors.text, fontFamily: fonts.semibold, fontSize: 16, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: colors.glass1 } as const;

/** Development only: sign in without Apple or Google (the server must allow it). */
function DevSignIn() {
  const devSignIn = useAccount((a) => a.devSignIn);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    const n = name.trim();
    if (!n) return setErr('Type a name, for example Zayd.');
    setBusy(true);
    setErr(null);
    try {
      await devSignIn(n.toLowerCase().replace(/[^a-z0-9]+/g, '-'), n);
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card variant="raised" style={{ gap: 10, borderStyle: 'dashed' }}>
      <Row gap={8}>
        <Icon name="flask-outline" size={20} color={colors.emeraldBright} />
        <T v="headlineSm">Developer sign-in</T>
      </Row>
      <T v="bodySm" color={colors.textMuted}>For testing only. Use a different name on each phone; the same name signs in to the same test account, with Tariq+ on the server. Real Apple and Google sign-in comes later.</T>
      <TextInput accessibilityLabel="Your name" value={name} onChangeText={setName} placeholder="Your name, e.g. Zayd" placeholderTextColor={colors.textFaint} autoCapitalize="words" onSubmitEditing={go} style={inputStyle} />
      <GoldButton label={busy ? 'Signing in…' : 'Sign in'} icon="login" onPress={go} disabled={busy} />
      {err ? <T v="bodySm" color={colors.ember}>{err}</T> : null}
      <T v="bodySm" color={colors.textFaint}>Server: {apiBase()}</T>
    </Card>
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

function InviteCard() {
  const { invite, accept } = useServerBuddies();
  const [deeds, setDeeds] = useState<StreakDeed[]>(['prayer', 'quran']);
  const [made, setMade] = useState<Invite | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'make' | 'join' | null>(null);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const make = async () => {
    setBusy('make');
    setMsg(null);
    try {
      setMade(await invite(deeds));
    } catch (e) {
      setMsg({ text: errText(e), bad: true });
    } finally {
      setBusy(null);
    }
  };
  const join = async () => {
    if (code.trim().length < 8) return setMsg({ text: 'Codes have 8 letters.', bad: true });
    setBusy('join');
    setMsg(null);
    try {
      const b = await accept(code);
      setCode('');
      setMsg({ text: `You and ${b.friend.name} now keep ${b.deeds.length} deed${b.deeds.length > 1 ? 's' : ''} together.` });
    } catch (e) {
      setMsg({ text: errText(e), bad: true });
    } finally {
      setBusy(null);
    }
  };
  const share = () =>
    made && Share.share({ message: `Let's keep our deeds together on Tariq. Open Friend streaks and enter my code: ${made.code}` }).catch(() => {});
  return (
    <Card variant="raised" style={{ gap: 10 }}>
      <Row gap={8}>
        <Icon name="account-plus" size={20} color={colors.gold} />
        <T v="headlineSm">Add a buddy</T>
      </Row>
      <T v="bodySm" color={colors.textMuted}>Pick the deeds you’ll keep together, then send your friend the code. Both of you need Tariq+.</T>
      <DeedPicker value={deeds} onChange={(d) => { setDeeds(d); setMade(null); }} />
      {made ? (
        <View style={{ gap: 8, alignItems: 'center', padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: colors.goldSoft }}>
          <T v="labelMd" color={colors.textMuted}>Your code</T>
          <T v="headlineLg" color={colors.gold} style={{ letterSpacing: 4 }}>{made.code}</T>
          <T v="bodySm" color={colors.textFaint}>Works once, until {new Date(made.expiresAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</T>
          <GhostButton label="Share code" icon="share-variant" tone="gold" onPress={share} />
        </View>
      ) : (
        <GoldButton label={busy === 'make' ? 'Making a code…' : 'Make an invite code'} icon="ticket-confirmation-outline" onPress={make} disabled={!!busy} />
      )}
      <View style={{ height: 1, backgroundColor: colors.glassStroke }} />
      <T v="labelMd" color={colors.textMuted}>Got a code from a friend?</T>
      <Row gap={8}>
        <TextInput accessibilityLabel="Invite code" value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="8-letter code" placeholderTextColor={colors.textFaint} autoCapitalize="characters" autoCorrect={false} maxLength={8} onSubmitEditing={join} style={{ ...inputStyle, letterSpacing: 2 }} />
        <GoldButton label={busy === 'join' ? 'Joining…' : 'Join'} onPress={join} disabled={!!busy} />
      </Row>
      {msg ? <T v="bodySm" color={msg.bad ? colors.ember : colors.emeraldBright}>{msg.text}</T> : null}
    </Card>
  );
}

export default function Buddies() {
  const { userId, name, signOut } = useAccount();
  const { buddies, loading, error, refresh } = useServerBuddies();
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
          {__DEV__ ? <DevSignIn /> : <T v="bodySm" color={colors.textFaint}>Sign-in is coming soon.</T>}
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
              <T v="bodySm" color={colors.textFaint}>Server: {apiBase()}</T>
            </Card>
          ) : null}
          {buddies.map((b) => (
            <BuddyCard key={b.id} b={b} />
          ))}
          {!buddies.length && !loading && !error ? <T v="bodySm" color={colors.textMuted}>No buddies yet. Invite a friend below.</T> : null}
          <InviteCard />
        </>
      )}
      <BuddySettingsSheet visible={settings} onClose={() => setSettings(false)} />
    </Screen>
  );
}
