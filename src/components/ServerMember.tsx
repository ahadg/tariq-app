// A member's page for real people from the Tariq server: what they chose to
// share, and send salam / accept / message / unfriend.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { Stars } from '@/components/Ambient';
import { Avatar } from '@/components/Avatar';
import { ReportButton } from '@/components/ModerationSheet';
import { PublicStats } from '@/components/PublicStats';
import { AppHeader, Card, GhostButton, GoldButton, Pill, Row, Screen, T } from '@/components/ui';
import { openPaywall } from '@/premium/PremiumGate';
import { errText, getPerson, needsPlus, placeOf, unfriend, useFriendRequests, type ServerPerson } from '@/server/people';
import { colors, radius, space } from '@/theme/tokens';

export function ServerMember({ id }: { id: string }) {
  const [p, setP] = useState<ServerPerson | null>(null);
  const [err, setErr] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const { salam, accept, remove } = useFriendRequests();
  const load = useCallback(() => getPerson(id).then(setP).catch(setErr), [id]);
  useEffect(() => {
    load();
  }, [load]);

  if (err) {
    return (
      <Screen>
        <AppHeader back subtitle="Member" />
        {needsPlus(err) ? (
          <Card variant="gold" style={{ gap: 10, alignItems: 'center' }}>
            <T v="headlineSm">Member profiles are part of Tariq+</T>
            <GoldButton label="See Tariq+" icon="star-four-points" onPress={() => openPaywall('community')} />
          </Card>
        ) : (
          <T v="bodySm" color={colors.textMuted}>This member isn’t available. They may have hidden their profile.</T>
        )}
      </Screen>
    );
  }
  if (!p) {
    return (
      <Screen>
        <AppHeader back subtitle="Member" />
        <ActivityIndicator color={colors.gold} />
      </Screen>
    );
  }

  const first = p.name.split(' ')[0];
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (e) {
      Alert.alert('Something went wrong', errText(e));
    } finally {
      setBusy(false);
    }
  };
  const endFriendship = () =>
    Alert.alert(`Remove ${first} as a friend?`, 'Your chat and any streaks together end.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => run(() => unfriend(p.id)) },
    ]);
  const place = placeOf(p);

  return (
    <Screen>
      <AppHeader back subtitle="Member" right={p.me ? undefined : <ReportButton target={{ type: 'user', id: p.id, person: p }} />} />
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['#2A2140', '#14213D', '#0B1528']} style={{ padding: space.lg, alignItems: 'center', gap: 8 }}>
          <Stars count={16} />
          <Avatar name={p.name} id={p.id} uri={p.avatarUrl} size={84} ring={p.online ? colors.emeraldBright : colors.gold} />
          <T v="headlineMd">{p.name}</T>
          {place || p.distanceKm != null ? (
            <T v="bodySm" color={colors.textMuted}>{[place, p.distanceKm != null ? `about ${p.distanceKm} km away` : null].filter(Boolean).join(' · ')}</T>
          ) : null}
          {p.status ? <T v="bodySm" color={colors.text} style={{ textAlign: 'center' }}>{p.status}</T> : null}
          <Row gap={6} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
            {p.interests.map((i) => (
              <Pill key={i} label={i} tone="gold" />
            ))}
          </Row>
          {!p.me ? (
            <Row gap={8} style={{ marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              {p.isFriend ? (
                <>
                  <GhostButton label="Message" icon="message-text-outline" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} />
                  <GhostButton label="Start a streak" icon="fire" tone="gold" onPress={() => router.push({ pathname: '/buddies', params: { friend: p.id, name: p.name } })} />
                </>
              ) : p.request?.direction === 'received' ? (
                <>
                  <GhostButton label={busy ? '…' : 'Accept salam'} icon="check" tone="emerald" onPress={() => run(() => accept(p.request!.id))} />
                  <GhostButton label="Decline" icon="close" onPress={() => run(() => remove(p.request!.id))} />
                </>
              ) : p.request?.direction === 'sent' ? (
                <>
                  <Pill label="Salam sent" tone="gold" icon="check" />
                  <GhostButton label="Take back" icon="undo" onPress={() => run(() => remove(p.request!.id))} />
                </>
              ) : (
                <GhostButton label={busy ? '…' : 'Send Salam'} icon="hand-wave-outline" tone="gold" onPress={() => run(() => salam(p.id))} />
              )}
            </Row>
          ) : null}
        </LinearGradient>
      </View>

      <T v="headlineSm">Inspiring stats</T>
      <PublicStats shares={p.shares} stats={p.stats} empty={`${first} keeps their stats private.`} />

      {p.isFriend ? <GhostButton label={`Remove ${first} as a friend`} icon="account-remove-outline" tone="ember" onPress={endFriendship} /> : null}
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Shared to inspire, not to compare. Deeds are for Allah alone.</T>
    </Screen>
  );
}
