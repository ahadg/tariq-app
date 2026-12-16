// Members you blocked, with Unblock. Opens from the Me tab.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { AppHeader, Card, GhostButton, Screen, T } from '@/components/ui';
import { useModeration, type BlockedPerson } from '@/server/moderation';
import { errText } from '@/server/people';
import { colors, fonts } from '@/theme/tokens';

export default function Blocked() {
  const { blocked, loadBlocked, unblock } = useModeration();
  const [err, setErr] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      loadBlocked()
        .then(() => setErr(null))
        .catch((e) => setErr(errText(e)));
    }, [loadBlocked]),
  );
  const ask = (p: BlockedPerson) =>
    Alert.alert(`Unblock ${p.name}?`, 'You’ll be able to see each other again. Your friendship doesn’t come back on its own.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unblock', onPress: () => unblock(p.id).catch((e) => Alert.alert('Could not unblock', errText(e))) },
    ]);
  return (
    <Screen>
      <AppHeader back subtitle="Blocked members" right={<View />} />
      {err ? <T v="bodySm" color={colors.ember}>{err}</T> : null}
      {!blocked && !err ? <ActivityIndicator color={colors.gold} /> : null}
      {blocked && !blocked.length ? <T v="bodySm" color={colors.textMuted}>You haven’t blocked anyone. To block someone, tap the three dots on their post, profile or chat.</T> : null}
      {blocked?.map((p) => (
        <Card key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={p.name} id={p.id} uri={p.avatarUrl} size={40} />
          <T v="bodyMd" style={{ flex: 1, fontFamily: fonts.semibold }} numberOfLines={1}>{p.name}</T>
          <GhostButton label="Unblock" onPress={() => ask(p)} />
        </Card>
      ))}
    </Screen>
  );
}
