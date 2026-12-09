// One goal: today's deeds, the day-by-day streak, and (for Tawbah) the istighfar
// counter that used to live in the Garden of Istighfar.
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { DayDots, GoalIcon, useGoalAuto } from '@/components/GoalBits';
import { GoalSettingsSheet } from '@/components/GoalSettings';
import { AppHeader, Card, GhostButton, GoldButton, Icon, IconButton, Quote, Row, Screen, SectionHeader, T } from '@/components/ui';
import { ISTIGHFAR, dayKey, deedDone, goalProgress, templateById, useGoals, type Goal, type GoalDeed } from '@/data/goals';
import { colors, fonts, radius, space } from '@/theme/tokens';

function Counter({ goal, deed }: { goal: Goal; deed: GoalDeed }) {
  const { count } = useGoals();
  const n = goal.counts[dayKey()]?.[deed.id] ?? 0;
  const target = deed.target ?? 100;
  const pop = useRef(new Animated.Value(1)).current;
  const tap = () => {
    if (n >= target) return;
    Haptics.impactAsync(n + 1 >= target ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    count(goal.id, deed.id, target);
    pop.setValue(0.92);
    Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  };
  const done = n >= target;
  const words = deed.zikr ?? ISTIGHFAR;
  return (
    <Card variant="raised" style={{ alignItems: 'center', gap: space.sm }}>
      <T v="labelXs" color={colors.gold}>{deed.title}</T>
      <T v="arabic" color={colors.goldBright} style={{ textAlign: 'center', fontSize: 24, lineHeight: 46, paddingTop: 6 }}>{words.ar}</T>
      <T v="bodySm" color={colors.gold} style={{ fontFamily: fonts.semibold, textAlign: 'center' }}>{words.latin}</T>
      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>{words.en}</T>
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Count ${words.latin}, ${n} of ${target}`} onPress={tap} style={{ width: 150, height: 150, borderRadius: 75, overflow: 'hidden' }}>
          <LinearGradient colors={done ? [colors.emeraldBright, colors.emerald] : goal.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <T v="displayHero" color={colors.onGold} style={{ fontSize: 44, lineHeight: 52 }}>{n}</T>
            <T v="labelMd" color={colors.onGold}>{done ? 'Done today ✓' : `of ${target} · tap`}</T>
          </LinearGradient>
        </Pressable>
      </Animated.View>
      {deed.source ? <T v="labelMd" color={colors.textFaint}>{deed.source}</T> : null}
    </Card>
  );
}

function DeedRow({ goal, deed, done, onPress }: { goal: Goal; deed: GoalDeed; done: boolean; onPress?: () => void }) {
  const n = deed.target ? goal.counts[dayKey()]?.[deed.id] ?? 0 : 0;
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={deed.title} onPress={onPress} disabled={!onPress}>
      <View style={{ flexDirection: 'row', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: done ? `${goal.colors[1]}99` : colors.glassStroke, backgroundColor: done ? `${goal.colors[1]}1F` : colors.glass1 }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: done ? goal.colors[1] : colors.glassStrokeStrong, backgroundColor: done ? goal.colors[1] : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {done ? <Icon name="check" size={16} color={colors.onGold} /> : null}
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold, flex: 1 }}>{deed.title}</T>
            {deed.target ? <T v="labelMd" color={goal.colors[0]}>{n}/{deed.target}</T> : deed.auto ? <T v="labelXs" color={colors.emeraldBright} style={{ fontSize: 9 }}>Auto</T> : null}
          </Row>
          {deed.detail ? <T v="bodySm" color={colors.textMuted}>{deed.detail}</T> : null}
          {deed.source ? <T v="labelMd" color={goal.colors[0]}>{deed.source}</T> : null}
        </View>
      </View>
    </Pressable>
  );
}

export default function GoalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { goals, toggle, remove, start } = useGoals();
  const auto = useGoalAuto();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Back always lands on My goals: pop to it if we came from there, otherwise
  // (opened from Home or a reminder) show it in place of this screen.
  const navigation = useNavigation();
  const goBack = () => {
    const st = navigation.getState();
    const prev = st ? st.routes[st.index - 1] : undefined;
    if (prev?.name === 'goals/index') router.back();
    else router.replace('/goals');
  };
  const goal = goals.find((g) => g.id === id);
  if (!goal) {
    return (
      <Screen>
        <AppHeader back onBack={goBack} subtitle="Goal" right={<View />} />
        <T v="bodyMd" color={colors.textMuted}>This goal has ended.</T>
        <GoldButton label="See my goals" onPress={() => router.replace('/goals')} />
      </Screen>
    );
  }
  const p = goalProgress(goal, auto);
  const today = dayKey();
  const template = templateById(goal.templateId);
  const counted = goal.deeds.filter((d) => d.target);
  const doneToday = goal.deeds.filter((d) => deedDone(goal, d, today, auto)).length;

  return (
    <Screen>
      <AppHeader back onBack={goBack} subtitle={goal.title} right={<IconButton icon="bell-cog-outline" label="Goal reminders" color={colors.gold} onPress={() => setSettingsOpen(true)} />} />
      <GoalSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: `${goal.colors[1]}77` }}>
        <LinearGradient colors={[`${goal.colors[0]}33`, '#111A2E', colors.void]} style={{ padding: space.lg, gap: space.md }}>
          <Row gap={12}>
            <GoalIcon icon={goal.icon} colors={goal.colors} size={52} />
            <View style={{ flex: 1 }}>
              <T v="headlineMd">{goal.title}</T>
              <T v="bodySm" color={colors.textMuted}>{p.finished ? `Finished · ${goal.days} days` : `Day ${p.day} of ${goal.days}`}</T>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Row gap={2}>
                <Icon name="fire" size={22} color="#FB923C" />
                <T v="headlineMd">{p.streak}</T>
              </Row>
              <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>day streak</T>
            </View>
          </Row>
          <DayDots days={p.days} color={goal.colors[1]} size={goal.days > 21 ? 12 : 16} />
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="labelMd" color={colors.textMuted}>{p.done} of {goal.days} days complete</T>
            <T v="labelMd" color={goal.colors[0]}>Today {doneToday}/{goal.deeds.length}</T>
          </Row>
        </LinearGradient>
      </View>

      {p.finished ? (
        <Card variant="emerald" style={{ gap: 8 }}>
          <T v="headlineSm">Alhamdulillah, you finished this goal</T>
          <T v="bodySm" color={colors.textMuted}>You completed {p.done} of {goal.days} days. Keep the habit going with a new round.</T>
          <GoldButton label="Start another round" icon="restart" onPress={() => {
            const next = start(template ?? { title: goal.title, deeds: goal.deeds.map((d) => d.title) }, goal.days);
            remove(goal.id);
            router.replace({ pathname: '/goals/[id]', params: { id: next } });
          }} />
        </Card>
      ) : null}

      {template ? <Quote text={template.why.text} source={template.why.source} /> : null}

      {!p.finished ? counted.map((d) => <Counter key={d.id} goal={goal} deed={d} />) : null}

      <SectionHeader title="Today" subtitle="A day counts when every deed is done" />
      <View style={{ gap: 8 }}>
        {goal.deeds.map((d) => (
          <DeedRow key={d.id} goal={goal} deed={d} done={deedDone(goal, d, today, auto)} onPress={p.finished || d.auto || d.target ? undefined : () => {
            Haptics.selectionAsync().catch(() => {});
            toggle(goal.id, d.id);
          }} />
        ))}
      </View>
      {goal.templateId === 'tawbah' || goal.templateId === 'habit' ? (
        <T v="bodySm" color={colors.textFaint}>This stays on your phone. Tariq never asks what the sin or habit is.</T>
      ) : null}

      <GhostButton
        label={confirmEnd ? 'Tap again to end this goal' : 'End goal'}
        icon="flag-remove-outline"
        tone={confirmEnd ? 'ember' : 'neutral'}
        onPress={() => {
          if (!confirmEnd) return setConfirmEnd(true);
          remove(goal.id);
          router.replace('/goals');
        }}
      />
    </Screen>
  );
}
