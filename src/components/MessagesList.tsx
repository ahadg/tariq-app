// Conversation list used by the Messages tab.
import { router } from 'expo-router';
import { View } from 'react-native';
import { colors, fonts } from '@/theme/tokens';
import { useSocial } from '@/data/social';
import { Avatar } from './Avatar';
import { Card, GhostButton, Inset, Row, SectionHeader, T } from './ui';

export function MessagesList() {
  const { threads, person, people } = useSocial();
  const friendsWithoutThread = people.filter((p) => p.isFriend && !threads.some((t) => t.personId === p.id));

  return (
    <>
      {threads.map((t) => {
        const p = person(t.personId);
        const last = t.messages[t.messages.length - 1];
        if (!p) return null;
        return (
          <Card key={t.personId} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={p.name} size={48} ring={p.online ? colors.emeraldBright : colors.gold} />
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.name}</T>
                <T v="bodySm" color={colors.textFaint}>{last?.time}</T>
              </Row>
              <T v="bodySm" color={t.unread ? colors.text : colors.textMuted} numberOfLines={1}>
                {last?.from === 'me' ? 'You: ' : ''}{last?.text}
              </T>
            </View>
            {t.unread ? (
              <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                <T v="labelMd" color={colors.onGold}>{t.unread}</T>
              </View>
            ) : null}
          </Card>
        );
      })}

      {friendsWithoutThread.length ? (
        <>
          <SectionHeader title="Start a conversation" />
          <Inset style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {friendsWithoutThread.map((p) => (
              <GhostButton key={p.id} label={p.name.split(' ')[0]} icon="message-plus-outline" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} />
            ))}
          </Inset>
        </>
      ) : null}
    </>
  );
}
