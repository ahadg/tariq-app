// Alarms tab: choose the wake-up task that stops Fajr and Tahajjud alarms, and how hard it is.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Card, Chip, GhostButton, Icon, Row, T, type IconName } from '@/components/ui';
import { taskOn, useTahajjud } from '@/data/TahajjudContext';
import { LEVELS, WAKE_TASKS, levelSummary, type WakeTaskChoice, type WakeTaskFor } from '@/data/wakeTasks';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius } from '@/theme/tokens';

const GOLD = '#FDE68A';
const CHOICES: { id: Exclude<WakeTaskChoice, 'off'>; title: string; icon: IconName }[] = [
  ...WAKE_TASKS.map((x) => ({ id: x.id, title: x.title, icon: x.icon })),
  { id: 'random', title: 'Surprise me', icon: 'dice-multiple-outline' },
];
// Three across: the last tile fills its row.

const FOR: { id: WakeTaskFor; label: string }[] = [
  { id: 'both', label: 'Fajr & Tahajjud' },
  { id: 'fajr', label: 'Fajr only' },
  { id: 'tahajjud', label: 'Tahajjud only' },
];

/** `bare`: no card around it (for the Prayer setup). */
export function WakeTaskSettings({ locked, bare }: { locked: boolean; bare?: boolean }) {
  const t = useTahajjud();
  const style = t.style;
  const choice = style.task ?? 'off';
  const level = style.taskLevel ?? 1;
  const on = choice !== 'off';
  const guard = (fn: () => void) => (locked ? openPaywall('tahajjud') : fn());
  const toggle = (v: boolean) =>
    guard(() => t.setStyle(v ? { task: style.lastTask ?? 'shake' } : { task: 'off', ...(choice !== 'off' ? { lastTask: choice } : null) }));

  const wrap = (children: ReactNode) => (bare ? <View style={{ gap: 12 }}>{children}</View> : <Card variant={on ? 'gold' : 'raised'} style={{ gap: 12 }}>{children}</Card>);
  return wrap(
    <>
      <Row gap={10}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(253,230,138,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="head-lightbulb-outline" size={20} color={GOLD} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="headlineSm">Wake-up task</T>
          <T v="bodySm" color={colors.textMuted}>{on ? 'The alarm only stops once you finish a small task, so you’re truly awake.' : 'Off: your alarms stop with one tap.'}</T>
        </View>
        <Switch accessibilityLabel="Wake-up task" value={on} onValueChange={toggle} trackColor={{ true: '#CA8A04', false: '#333' }} />
      </Row>

      {on ? (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CHOICES.map((c) => {
          const chosen = c.id === choice;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: chosen }}
              accessibilityLabel={c.title}
              onPress={() => guard(() => t.setStyle({ task: c.id }))}
              style={{ width: '31.5%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 6, borderRadius: radius.lg, borderWidth: 1, borderColor: chosen ? 'rgba(253,230,138,0.6)' : colors.glassStroke, backgroundColor: chosen ? 'rgba(253,230,138,0.1)' : 'rgba(13,21,39,0.8)' }}
            >
              <Icon name={c.icon} size={22} color={chosen ? GOLD : colors.textMuted} />
              <T v="labelMd" color={chosen ? GOLD : colors.textMuted} style={{ textAlign: 'center' }}>{c.title}</T>
            </Pressable>
          );
        })}
      </View>
      ) : null}

      {on ? (
        <>
          <View style={{ height: 1, backgroundColor: colors.glassStroke }} />
          <Row style={{ justifyContent: 'space-between' }} gap={8}>
            <T v="bodyMd" color={colors.textMuted}>How hard</T>
            <Row gap={6}>
              {LEVELS.map((l) => (
                <Chip key={l.id} label={l.label} active={level === l.id} onPress={() => guard(() => t.setStyle({ taskLevel: l.id }))} />
              ))}
            </Row>
          </Row>
          <T v="bodySm" color={GOLD} style={{ fontFamily: fonts.semibold }}>{levelSummary(choice, level)}</T>
          <T v="bodyMd" color={colors.textMuted}>Ask on</T>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {FOR.map((f) => (
              <Chip key={f.id} label={f.label} active={(style.taskFor ?? 'both') === f.id} onPress={() => guard(() => t.setStyle({ taskFor: f.id }))} />
            ))}
          </Row>
          <GhostButton label="Try the task now" icon="play-circle-outline" onPress={() => guard(() => router.push('/wake-task?kind=tahajjud&preview=1' as never))} />
          <T v="bodySm" color={colors.textFaint}>
            {t.alarms.some((a) => a.enabled && taskOn(style, a.kind))
              ? 'While you do the task the alarm rings softly, and louder again if you stop. If you go back to sleep it rings again a few times.'
              : 'Turn on a Fajr or Tahajjud alarm below for the task to take effect.'}
          </T>
        </>
      ) : null}

      {t.fajrWakeStreak > 0 ? (
        <Row gap={8}>
          <Icon name="weather-sunset-up" size={16} color={colors.emeraldBright} />
          <T v="bodySm" color={colors.emeraldBright}>{t.fajrWakeStreak} {t.fajrWakeStreak === 1 ? 'day' : 'days'} in a row up for Fajr</T>
        </Row>
      ) : null}
    </>,
  );
}
