// Tariq+ · "Companion's Soul Ledger" (another user's profile + encouragement chat).
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { AppHeader, Card, Chip, GhostButton, GoldButton, Icon, Pill, ProgressBar, Row, Screen, SectionHeader, Stat, T } from '@/components/ui';
import { COMPANIONS, GATES, PRAYERS } from '@/data/mock';
import { PremiumGate } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const TIMES = ['05:12', '12:40', '15:45', '18:22', '20:00'];

export default function CompanionProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = COMPANIONS.find((x) => x.id === id) ?? COMPANIONS[0];
  const [messages, setMessages] = useState([
    { from: c.name.split(' ')[0], text: 'As-salamu alaykum akhi! May Allah make your Fajr radiant today. Did you wake up for Qiyam?' },
  ]);
  const [draft, setDraft] = useState('');
  const send = (text: string) => {
    if (!text.trim()) return;
    setMessages((m) => [...m, { from: 'You', text: text.trim() }]);
    setDraft('');
  };

  return (
    <PremiumGate feature="companionProfile" subtitle="Companion’s Soul Ledger">
      <Screen>
        <AppHeader back subtitle="Companion’s Soul Ledger" />

        <Card variant="emerald" style={{ gap: space.md }}>
          <Row gap={14}>
            <Avatar name={c.name} size={72} />
            <View style={{ flex: 1, gap: 6 }}>
              <Row gap={6}>
                <T v="headlineMd">{c.name}</T>
                <Icon name="check-decagram" size={18} color={colors.gold} />
              </Row>
              <T v="bodySm" color={colors.textMuted}>{c.station} · Age {c.age}</T>
              <Row gap={6}>
                <Pill label={`${c.noor} Noor`} tone="gold" />
                <Pill label="Circle rank #3" tone="emerald" />
              </Row>
            </View>
          </Row>
          <T v="quote" color={colors.textMuted}>“{c.bio}”</T>
          <GoldButton label="Send Salam & Chat" icon="message-text-outline" />
          <GhostButton label="Mutual Accountability" icon="handshake-outline" tone="emerald" />
        </Card>

        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineSm">5 Grave Torches Today</T>
            <Pill label="5/5 illuminated" tone="emerald" />
          </Row>
          <Row gap={6}>
            {PRAYERS.map((p, i) => (
              <View key={p.id} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.emeraldStroke, backgroundColor: colors.emeraldSoft }}>
                <T v="labelXs">{p.name}</T>
                <Icon name="check-circle-outline" size={18} color={colors.emeraldBright} />
                <T v="labelMd">{TIMES[i]}</T>
              </View>
            ))}
          </Row>
        </Card>

        <Row gap={10}>
          <Stat label="Constancy" value={c.fajrStreak} caption="30-day on-time prayer" icon="check-decagram-outline" />
          <Stat label="Sacred dhikr" value={c.beads} caption="Daily beads average" icon="fingerprint" />
        </Row>

        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="headlineSm">8 Gates Fortification</T>
            <Pill label="Top 4 gates" tone="gold" />
          </Row>
          {GATES.slice(0, 4).map((g) => (
            <View key={g.id} style={{ gap: 4 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="bodyMd">{g.arabic} · {g.name}</T>
                <T v="labelMd" color={colors.emeraldBright}>{Math.round(g.progress * 100)}%</T>
              </Row>
              <ProgressBar value={g.progress} tone="mixed" />
            </View>
          ))}
        </Card>

        <SectionHeader title="Direct Soul Encouragement" right={<T v="labelMd" color={colors.emeraldBright}>Active 12m ago</T>} />
        <Card variant="raised">
          {messages.map((m, i) => (
            <View
              key={i}
              style={{
                alignSelf: m.from === 'You' ? 'flex-end' : 'flex-start',
                maxWidth: '88%',
                padding: 12,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: m.from === 'You' ? colors.emeraldStroke : colors.goldStroke,
                backgroundColor: m.from === 'You' ? colors.emeraldSoft : colors.goldSoft,
              }}
            >
              <T v="labelMd" color={m.from === 'You' ? colors.emeraldBright : colors.gold}>{m.from}</T>
              <T v="bodyMd">{m.text}</T>
            </View>
          ))}
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Chip label="JazakAllahu Khayran" onPress={() => send('JazakAllahu Khayran ✨')} />
            <Chip label="Du’a for you at Tahajjud" onPress={() => send('I’ll make du’a for you at Tahajjud 🤲')} />
          </Row>
          <Row gap={8}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => send(draft)}
              placeholder="Reply with Salam or Du’a..."
              placeholderTextColor={colors.textFaint}
              style={{ flex: 1, height: 46, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: colors.recessed, color: colors.text, fontFamily: fonts.regular }}
            />
            <Pressable onPress={() => send(draft)} style={{ width: 46, height: 46, borderRadius: radius.md, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="send" size={20} color={colors.onGold} />
            </Pressable>
          </Row>
        </Card>
      </Screen>
    </PremiumGate>
  );
}
