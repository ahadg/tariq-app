// 1:1 chat with a friend (free).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { Chip, Icon, IconButton, Row, T } from '@/components/ui';
import { LiveChat } from '@/components/LiveChat';
import { useSocial } from '@/data/social';
import { useAccount } from '@/server/account';
import { PremiumBadge } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const QUICK = ['As-salamu alaykum 🤍', 'JazakAllahu khayran', 'I’ll make du’a for you 🤲', 'See you at the masjid'];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { person } = useSocial();
  const signedIn = !!useAccount((a) => a.userId);
  // Real friends (server ids) chat through the server; the sample people stay local.
  if (signedIn && !person(id)) return <LiveChat friendId={id} />;
  return <SampleChat />;
}

function SampleChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { person, threads, sendMessage, markRead } = useSocial();
  const insets = useSafeAreaInsets();
  const p = person(id);
  const thread = threads.find((t) => t.personId === id);
  const [draft, setDraft] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    markRead(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const send = (text: string) => {
    if (!text.trim()) return;
    sendMessage(id, text.trim());
    setDraft('');
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  };

  if (!p) return null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.void }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Row gap={12} style={{ paddingTop: insets.top + 8, paddingHorizontal: space.margin, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.glassStroke, backgroundColor: colors.surface }}>
        <IconButton icon="chevron-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))} />
        <Avatar name={p.name} id={p.id} size={40} ring={p.online ? colors.emeraldBright : colors.gold} />
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.name}</T>
          <T v="bodySm" color={p.online ? colors.emeraldBright : colors.textMuted}>{p.online ? 'Online' : p.status}</T>
        </View>
        {['zayd', 'maryam', 'ibrahim'].includes(p.id) ? (
          <Pressable onPress={() => router.push({ pathname: '/companion/[id]', params: { id: p.id } })} style={{ alignItems: 'flex-end', gap: 2 }}>
            <Icon name="book-open-outline" size={20} color={colors.gold} />
            <PremiumBadge feature="companionProfile" />
          </Pressable>
        ) : null}
      </Row>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: space.margin, gap: 10 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center', marginBottom: 8 }}>
          Keep it kind and halal. Messages are between you and {p.name.split(' ')[0]}.
        </T>
        {(thread?.messages ?? []).map((m) => {
          const mine = m.from === 'me';
          return (
            <View
              key={m.id}
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                maxWidth: '80%',
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: radius.lg,
                borderBottomRightRadius: mine ? 4 : radius.lg,
                borderBottomLeftRadius: mine ? radius.lg : 4,
                backgroundColor: mine ? colors.gold : colors.glass2,
                borderWidth: mine ? 0 : 1,
                borderColor: colors.glassStroke,
              }}
            >
              <T v="bodyMd" color={mine ? colors.onGold : colors.text}>{m.text}</T>
              <T v="labelXs" color={mine ? 'rgba(7,11,20,0.6)' : colors.textFaint} style={{ alignSelf: 'flex-end', marginTop: 2 }}>{m.time}</T>
            </View>
          );
        })}
      </ScrollView>

      <View style={{ paddingHorizontal: space.margin, paddingBottom: insets.bottom + 10, paddingTop: 8, gap: 8, borderTopWidth: 1, borderTopColor: colors.glassStroke, backgroundColor: colors.surface }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {QUICK.map((q) => (
            <Chip key={q} label={q} onPress={() => send(q)} />
          ))}
        </ScrollView>
        <Row gap={8}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => send(draft)}
            placeholder="Write a message…"
            placeholderTextColor={colors.textFaint}
            style={{ flex: 1, height: 46, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.recessed, color: colors.text, fontFamily: fonts.regular }}
          />
          <Pressable onPress={() => send(draft)} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="send" size={20} color={colors.onGold} />
          </Pressable>
        </Row>
      </View>
    </KeyboardAvoidingView>
  );
}
