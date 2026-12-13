// A member's page for real people from the Tariq server: what they chose to
// share, and send salam / accept / message / unfriend.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { Stars } from '@/components/Ambient';
import { Avatar } from '@/components/Avatar';
import { Flame } from '@/components/Streaks';
import { AppHeader, Card, GhostButton, GoldButton, Icon, type IconName, Pill, Row, Screen, T } from '@/components/ui';
import { openPaywall } from '@/premium/PremiumGate';
import { errText, getPerson, needsPlus, placeOf, unfriend, useFriendRequests, type ServerPerson } from '@/server/people';
import { colors, radius, space } from '@/theme/tokens';

type Tile = { share: string; stat: string; label: string; sub: string; icon: IconName; color: string; streak?: boolean };
const TILES: Tile[] = [
  { share: 'prayer', stat: 'prayerStreak', label: 'Prayer streak', sub: 'days all 5 on time', icon: 'mosque', color: '#F5C869', streak: true },
  { share: 'tahajjud', stat: 'tahajjudStreak', label: 'Tahajjud', sub: 'nights in a row', icon: 'moon-waning-crescent', color: '#A78BFA', streak: true },
  { share: 'tasbih', stat: 'tasbihStreak', label: 'Tasbih', sub: 'day streak', icon: 'fingerprint', color: '#4EDEA3', streak: true },
  { share: 'quran', stat: 'quranStreak', label: 'Quran', sub: 'day streak', icon: 'book-open-page-variant', color: '#60A5FA', streak: true },
  { share: 'deeds', stat: 'deedsThisWeek', label: 'Deeds this week', sub: 'sunnah deeds logged', icon: 'key-variant', color: '#F472B6' },
];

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
            <GoldButton label="See Tariq+" icon="star-four-points" onPress={() => openPaywall('nearbyUnlimited')} />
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
  const tiles = TILES.filter((t) => p.shares[t.share] && p.stats[t.stat] != null);
  const place = placeOf(p);

  return (
    <Screen>
      <AppHeader back subtitle="Member" />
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
      {tiles.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
          {tiles.map((t) => (
            <View key={t.stat} style={{ width: '48.5%', borderRadius: radius.lg, borderWidth: 1, borderColor: `${t.color}55`, backgroundColor: `${t.color}12`, padding: 12, gap: 4 }}>
              <Row gap={6}>
                <Icon name={t.icon} size={16} color={t.color} />
                <T v="labelXs" color={t.color}>{t.label}</T>
              </Row>
              <Row gap={4}>
                {t.streak ? <Flame size={20} /> : null}
                <T v="headlineMd">{p.stats[t.stat]}</T>
              </Row>
              <T v="bodySm" color={colors.textMuted}>{t.sub}</T>
            </View>
          ))}
        </View>
      ) : (
        <Row gap={6}>
          <Icon name="eye-off-outline" size={14} color={colors.textFaint} />
          <T v="bodySm" color={colors.textFaint}>{first} keeps their stats private.</T>
        </Row>
      )}

      {p.isFriend ? <GhostButton label={`Remove ${first} as a friend`} icon="account-remove-outline" tone="ember" onPress={endFriendship} /> : null}
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Shared to inspire, not to compare. Deeds are for Allah alone.</T>
    </Screen>
  );
}
