// Conversation list used by the Messages tab.
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { colors, fonts, radius } from '@/theme/tokens';
import { dayKey, useSocial } from '@/data/social';
import { Avatar } from './Avatar';
import { BuddyStreakPill, Flame } from './Streaks';
import { Card, GhostButton, Icon, Inset, Row, SectionHeader, T } from './ui';

/** Snap-style row of buddy streaks at the top of Messages. */
function BuddyStrip() {
  const { buddies, person } = useSocial();
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={6}>
          <Flame size={18} />
          <T v="headlineSm">Buddy streaks</T>
        </Row>
        <T v="labelMd" color={colors.textMuted}>Send light daily</T>
      </Row>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
        {buddies.map((b) => {
          const p = person(b.personId);
          if (!p) return null;
          const sent = b.mineLast === dayKey();
          return (
            <Pressable key={b.personId} onPress={() => router.push({ pathname: '/member/[id]', params: { id: p.id } })} style={{ alignItems: 'center', gap: 4, width: 70 }}>
              <View style={{ padding: 3, borderRadius: 40, borderWidth: 2, borderColor: sent ? '#FB923C' : colors.ember, borderStyle: sent ? 'solid' : 'dashed' }}>
                <Avatar name={p.name} size={54} ring={colors.gold} />
              </View>
              <BuddyStreakPill days={b.days} warn={!sent} />
              <T v="labelMd" numberOfLines={1}>{p.name.split(' ')[0]}</T>
            </Pressable>
          );
        })}
        <Pressable onPress={() => router.navigate({ pathname: '/ummah', params: { section: 'nearby' } })} style={{ alignItems: 'center', gap: 4, width: 70 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.goldStroke, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="plus" size={24} color={colors.gold} />
          </View>
          <T v="labelMd" color={colors.gold}>New</T>
        </Pressable>
      </ScrollView>
      <View style={{ height: 1, backgroundColor: colors.glassStroke, marginTop: 4, borderRadius: radius.full }} />
    </View>
  );
}

export function MessagesList() {
  const { threads, person, people, buddyFor } = useSocial();
  const friendsWithoutThread = people.filter((p) => p.isFriend && !threads.some((t) => t.personId === p.id));

  return (
    <>
      <BuddyStrip />
      {threads.map((t) => {
        const p = person(t.personId);
        const last = t.messages[t.messages.length - 1];
        if (!p) return null;
        return (
          <Card key={t.personId} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: p.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={p.name} size={48} ring={p.online ? colors.emeraldBright : colors.gold} />
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row gap={6} style={{ flex: 1 }}>
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>{p.name}</T>
                  {buddyFor(p.id) ? <BuddyStreakPill days={buddyFor(p.id)!.days} warn={buddyFor(p.id)!.mineLast !== dayKey()} /> : null}
                </Row>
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
