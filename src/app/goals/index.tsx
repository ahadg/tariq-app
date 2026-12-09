// Goals (free: one active goal, Tariq+: unlimited). Pick a goal and keep a streak
// of its daily deeds for 7, 21 or 40 days.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { DayDots, GoalIcon, useGoalAuto } from '@/components/GoalBits';
import { Sheet } from '@/components/Sheet';
import { GoalSettingsSheet } from '@/components/GoalSettings';
import { askGoalReminderPermission, useGoalSettings } from '@/data/goalSettings';
import { AppHeader, Card, GoldButton, Icon, IconButton, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { FREE_GOALS, GOAL_LENGTHS, GOAL_TEMPLATES, goalProgress, useGoals, type GoalTemplate } from '@/data/goals';
import { useEntitlement } from '@/premium/entitlement';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius } from '@/theme/tokens';

function LengthPicker({ value, onChange, color }: { value: number; onChange: (n: number) => void; color: string }) {
  return (
    <Row gap={8}>
      {GOAL_LENGTHS.map((n) => {
        const on = n === value;
        return (
          <Pressable key={n} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${n} days`} onPress={() => onChange(n)} style={{ flex: 1, paddingVertical: 10, borderRadius: radius.md, alignItems: 'center', borderWidth: 1, borderColor: on ? color : colors.glassStrokeStrong, backgroundColor: on ? `${color}26` : 'transparent' }}>
            <T v="headlineSm" color={on ? color : colors.text}>{n}</T>
            <T v="labelXs" color={colors.textMuted} style={{ fontSize: 9 }}>days</T>
          </Pressable>
        );
      })}
    </Row>
  );
}

export default function GoalsScreen() {
  const { goals, start } = useGoals();
  const auto = useGoalAuto();
  const { hasAccess } = useEntitlement();
  const [picked, setPicked] = useState<GoalTemplate | 'custom' | null>(null);
  const [days, setDays] = useState(7);
  const [title, setTitle] = useState('');
  const [deeds, setDeeds] = useState(['', '', '']);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const reminders = useGoalSettings((x) => x.daily.enabled || x.nudge.enabled);

  const atLimit = !hasAccess('goalsUnlimited') && goals.length >= FREE_GOALS;
  const open = (t: GoalTemplate | 'custom') => {
    if (atLimit) return openPaywall('goalsUnlimited');
    setDays(7);
    setTitle('');
    setDeeds(['', '', '']);
    setPicked(t);
  };
  const begin = () => {
    if (!picked) return;
    const id = picked === 'custom' ? start({ title: title.trim() || 'My goal', deeds: deeds.map((d) => d.trim()).filter(Boolean) }, days) : start(picked, days);
    setPicked(null);
    if (reminders) askGoalReminderPermission(); // reminders are on by default
    router.push({ pathname: '/goals/[id]', params: { id } });
  };
  const customReady = picked === 'custom' && title.trim() && deeds.some((d) => d.trim());
  const accent = picked && picked !== 'custom' ? picked.colors[1] : '#2DD4BF';

  return (
    <Screen>
      <AppHeader back subtitle="Goals" right={<IconButton icon="cog-outline" label="Goals settings" color={colors.gold} onPress={() => setSettingsOpen(true)} />} />
      <GoalSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {goals.length ? (
        <>
          <SectionHeader title="My goals" />
          {goals.map((g) => {
            const p = goalProgress(g, auto);
            return (
              <Card key={g.id} onPress={() => router.push({ pathname: '/goals/[id]', params: { id: g.id } })} style={{ gap: 10, borderColor: `${g.colors[1]}66` }}>
                <Row gap={12}>
                  <GoalIcon icon={g.icon} colors={g.colors} />
                  <View style={{ flex: 1 }}>
                    <T v="headlineSm">{g.title}</T>
                    <T v="bodySm" color={colors.textMuted}>{p.finished ? `Finished · ${p.done} of ${g.days} days` : `Day ${p.day} of ${g.days} · ${p.done} done`}</T>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Row gap={2}>
                      <Icon name="fire" size={18} color="#FB923C" />
                      <T v="headlineSm">{p.streak}</T>
                    </Row>
                    <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>streak</T>
                  </View>
                </Row>
                <DayDots days={p.days} color={g.colors[1]} size={g.days > 21 ? 7 : 10} />
              </Card>
            );
          })}
        </>
      ) : (
        <Card variant="raised" style={{ gap: 8 }}>
          <T v="headlineMd">Set a goal, keep a streak</T>
          <T v="bodySm" color={colors.textMuted}>Choose something you want to change for Allah. Each day you do its deeds, your streak grows. Miss a day? Turn back and keep going: Allah loves those who return to Him.</T>
        </Card>
      )}

      <SectionHeader title="Start a goal" subtitle={atLimit ? 'Free: one goal at a time. Tariq+ for more.' : 'Deeds from the Quran and sahih hadith'} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {GOAL_TEMPLATES.map((t) => (
          <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`Start ${t.title}`} onPress={() => open(t)} style={({ pressed }) => ({ width: '48%', flexGrow: 1, opacity: pressed ? 0.8 : 1 })}>
            <View style={{ padding: 14, gap: 8, borderRadius: radius.lg, borderWidth: 1, borderColor: `${t.colors[1]}55`, backgroundColor: colors.glass1, minHeight: 128 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <GoalIcon icon={t.icon} colors={t.colors} size={38} />
                {atLimit ? <Icon name="lock" size={14} color={colors.gold} /> : null}
              </Row>
              <T v="bodyLg" style={{ fontFamily: fonts.semibold }}>{t.title}</T>
              <T v="bodySm" color={colors.textMuted}>{t.tagline}</T>
            </View>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Start your own goal" onPress={() => open('custom')} style={({ pressed }) => ({ width: '48%', flexGrow: 1, opacity: pressed ? 0.8 : 1 })}>
          <View style={{ padding: 14, gap: 8, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.glassStrokeStrong, minHeight: 128 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <GoalIcon icon="pencil-plus-outline" colors={['#93C5FD', '#2DD4BF']} size={38} />
              {atLimit ? <Icon name="lock" size={14} color={colors.gold} /> : null}
            </Row>
            <T v="bodyLg" style={{ fontFamily: fonts.semibold }}>Your own goal</T>
            <T v="bodySm" color={colors.textMuted}>Name it and choose its daily deeds</T>
          </View>
        </Pressable>
      </View>
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Sources compiled for guidance. Please confirm details with a qualified scholar.</T>

      <Sheet visible={!!picked} onClose={() => setPicked(null)} icon={picked && picked !== 'custom' ? picked.icon : 'pencil-plus-outline'} eyebrow="New goal" title={picked && picked !== 'custom' ? picked.title : 'Your own goal'}>
        {picked && picked !== 'custom' ? (
          <>
            <Quote text={picked.why.text} source={picked.why.source} />
            <T v="labelXs" color={colors.gold} style={{ marginTop: 6 }}>Every day</T>
            {picked.deeds.map((d) => (
              <Row key={d.id} gap={10} style={{ alignItems: 'flex-start' }}>
                <Icon name="checkbox-blank-circle-outline" size={18} color={picked.colors[1]} />
                <View style={{ flex: 1 }}>
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{d.title}</T>
                  {d.source ? <T v="labelMd" color={picked.colors[0]}>{d.source}</T> : null}
                </View>
              </Row>
            ))}
          </>
        ) : picked === 'custom' ? (
          <>
            <T v="labelXs" color={colors.gold}>Goal</T>
            <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Pray Fajr in the masjid" placeholderTextColor={colors.textFaint} style={{ height: 46, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassStrokeStrong, color: colors.text, fontFamily: fonts.regular }} />
            <T v="labelXs" color={colors.gold} style={{ marginTop: 6 }}>Daily deeds (up to 3)</T>
            {deeds.map((d, i) => (
              <TextInput key={i} value={d} onChangeText={(v) => setDeeds((all) => all.map((x, j) => (j === i ? v : x)))} placeholder={`Deed ${i + 1}`} placeholderTextColor={colors.textFaint} style={{ height: 44, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassStroke, color: colors.text, fontFamily: fonts.regular }} />
            ))}
          </>
        ) : null}
        <T v="labelXs" color={colors.gold} style={{ marginTop: 6 }}>How long</T>
        <LengthPicker value={days} onChange={setDays} color={accent} />
        <GoldButton label={`Start ${days}-day goal`} icon="flag-checkered" onPress={picked === 'custom' && !customReady ? undefined : begin} style={{ marginTop: 8, opacity: picked === 'custom' && !customReady ? 0.5 : 1 }} />
      </Sheet>
    </Screen>
  );
}
