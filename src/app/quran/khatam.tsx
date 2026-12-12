// Khatam Quran (Tariq+): set up a plan (preset or custom days, rest days),
// then log each day's pages against an adaptive daily target.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { DaysPicker, KhatamSettingsSheet, RestDays, Step } from '@/components/KhatamSettings';
import { ReminderTestCard } from '@/components/ReminderTestCard';
import { AppHeader, Card, GhostButton, GoldButton, Icon, IconButton, Pill, ProgressBar, Ring, Row, Screen, T } from '@/components/ui';
import { useDevotion } from '@/data/DevotionContext';
import { basePerDay, dayKey, formatDate, endDate, khatamStatus, resumeAt, MINUTES_PER_PAGE, askReminderPermission, planKhatamReminders, useKhatamSettings, WEEKDAYS } from '@/data/khatam';
import { surahByNumber, TOTAL_PAGES } from '@/data/quran';
import { useEntitlement } from '@/premium/entitlement';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { fmtTime } from '@/lib/timeFormat';

function Setup({ locked }: { locked: boolean }) {
  const d = useDevotion();
  const completed = useKhatamSettings((x) => x.completed);
  const [days, setDays] = useState(30);
  const [rest, setRest] = useState<number[]>([]);
  const per = basePerDay(days, rest);
  const finish = new Date();
  finish.setDate(finish.getDate() + days - 1);
  return (
    <View style={{ gap: space.md }}>
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['rgba(212,160,23,0.28)', '#111A2E', colors.void]} style={{ padding: space.lg, gap: 8, alignItems: 'center' }}>
          <Icon name="book-open-page-variant" size={34} color={colors.gold} />
          <T v="headlineLg" style={{ textAlign: 'center' }}>Complete the Quran</T>
          <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
            Choose how many days. Tariq splits the {TOTAL_PAGES} pages into a daily portion and adjusts it if you miss a day.
          </T>
          {completed ? <Pill label={`${completed} khatam${completed > 1 ? 's' : ''} completed`} tone="emerald" icon="check-decagram" /> : null}
        </LinearGradient>
      </View>

      <T v="labelXs" color={colors.gold}>How many days?</T>
      <DaysPicker days={days} onChange={setDays} />

      <T v="labelXs" color={colors.gold}>Rest days (optional)</T>
      <RestDays value={rest} onChange={setRest} />

      <Card variant="gold" style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="bodyMd" color={colors.textMuted}>Daily portion</T>
          <T v="headlineSm" color={colors.gold}>{per} pages</T>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="bodyMd" color={colors.textMuted}>Time a day</T>
          <T v="bodyMd">about {per * MINUTES_PER_PAGE} min</T>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="bodyMd" color={colors.textMuted}>Finish</T>
          <T v="bodyMd">{formatDate(finish)}</T>
        </Row>
      </Card>
      <GoldButton label={locked ? 'Unlock Khatam plans' : `Start my ${days}-day khatam`} icon={locked ? 'star-four-points' : 'flag-checkered'} onPress={() => (locked ? openPaywall('khatamPlan') : (d.startPlan(days, rest), askReminderPermission()))} />
    </View>
  );
}

function Active() {
  const d = useDevotion();
  const plan = d.plan!;
  const st = khatamStatus(plan);
  const completed = useKhatamSettings((x) => x.completed);
  const pct = plan.pagesRead / TOTAL_PAGES;
  const start = resumeAt(plan);
  const surah = surahByNumber(start.surah);
  const statusPill = st.done
    ? null
    : st.overdue
      ? { label: 'Past the finish date, keep going', tone: 'ember' as const }
      : st.pace >= 0
        ? { label: st.pace > 0 ? `${st.pace} pages ahead` : 'On track', tone: 'emerald' as const }
        : { label: `${-st.pace} pages behind`, tone: 'gold' as const };

  // Last 7 days, oldest first.
  const week = Array.from({ length: 7 }, (_, i) => {
    const x = new Date();
    x.setDate(x.getDate() - 6 + i);
    return { day: x, pages: plan.log?.[dayKey(x)] ?? 0, rest: (plan.restDays ?? []).includes(x.getDay()), before: dayKey(x) < dayKey(new Date(plan.startedAt)) };
  });

  if (st.done) {
    return (
      <View style={{ gap: space.md }}>
        <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.emeraldStroke }}>
          <LinearGradient colors={['rgba(16,185,129,0.3)', '#111A2E', colors.void]} style={{ padding: space.lg, gap: 10, alignItems: 'center' }}>
            <Icon name="check-decagram" size={44} color={colors.emeraldBright} />
            <T v="headlineLg" style={{ textAlign: 'center' }}>Khatam complete</T>
            <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>Alhamdulillah. You read all {TOTAL_PAGES} pages. May Allah accept it from you.</T>
            {completed ? <Pill label={`${completed} khatam${completed > 1 ? 's' : ''} completed`} tone="emerald" icon="flag-checkered" /> : null}
          </LinearGradient>
        </View>
        <GoldButton label="Start another khatam" icon="restart" onPress={d.cancelPlan} />
      </View>
    );
  }

  return (
    <View style={{ gap: space.md }}>
      {/* Hero */}
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.emeraldStroke }}>
        <LinearGradient colors={['rgba(16,185,129,0.22)', '#111A2E', colors.void]} style={{ padding: space.lg, gap: space.md }}>
          <Row gap={16}>
            <Ring value={pct} size={118} stroke={10}>
              <T v="headlineLg">{Math.floor(pct * 100)}%</T>
              <T v="labelXs" color={colors.textMuted}>{plan.pagesRead}/{TOTAL_PAGES}</T>
            </Ring>
            <View style={{ flex: 1, gap: 6 }}>
              <T v="labelXs" color={colors.emeraldBright}>Day {st.day} of {plan.days}</T>
              <T v="headlineSm">Juz {st.juz} · page {st.page}</T>
              <T v="bodySm" color={colors.textMuted}>Finish {formatDate(endDate(plan))}</T>
              {statusPill ? <Pill label={statusPill.label} tone={statusPill.tone} /> : null}
            </View>
          </Row>
          <GoldButton label={`Continue: ${surah.name} ${start.surah}:${start.ayah}`} icon="book-open-variant" onPress={() => router.push({ pathname: '/quran/[surah]', params: { surah: String(start.surah), ayah: String(start.ayah) } })} />
        </LinearGradient>
      </View>

      {/* Today */}
      <Card variant={st.leftToday ? 'gold' : 'emerald'} style={{ gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <T v="labelXs" color={st.leftToday ? colors.gold : colors.emeraldBright}>Today</T>
            <T v="headlineSm">
              {st.isRestDay && !st.readToday ? 'Rest day' : st.leftToday ? `${st.leftToday} page${st.leftToday === 1 ? '' : 's'} to go` : 'Today’s portion is done'}
            </T>
            <T v="bodySm" color={colors.textMuted}>
              {st.isRestDay ? 'No reading planned today. Anything you read still counts.' : `Target ${st.target} pages, about ${st.target * MINUTES_PER_PAGE} min`}
            </T>
          </View>
          <Ring value={st.target ? st.readToday / st.target : st.readToday ? 1 : 0} size={58} stroke={5}>
            <T v="labelMd">{st.readToday}</T>
          </Ring>
        </Row>
        <Row gap={8}>
          <Step icon="minus" label="One page less" onPress={() => d.logPages(-1)} size={40} />
          <Pressable accessibilityRole="button" onPress={() => d.logPages(1)} style={({ pressed }) => ({ flex: 1, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.glassStrokeStrong, opacity: pressed ? 0.7 : 1 })}>
            <T v="labelMd">+1 page</T>
          </Pressable>
          {st.leftToday > 1 ? (
            <Pressable accessibilityRole="button" onPress={() => d.logPages(st.leftToday)} style={({ pressed }) => ({ flex: 1.4, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.goldSoft, borderWidth: 1, borderColor: colors.goldStroke, opacity: pressed ? 0.7 : 1 })}>
              <T v="labelMd" color={colors.gold}>+{st.leftToday} (all)</T>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => d.logPages(20)} style={({ pressed }) => ({ flex: 1.4, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.emeraldSoft, borderWidth: 1, borderColor: colors.emeraldStroke, opacity: pressed ? 0.7 : 1 })}>
              <T v="labelMd" color={colors.emeraldBright}>+1 juz (20)</T>
            </Pressable>
          )}
        </Row>
      </Card>

      {/* This week */}
      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="labelXs" color={colors.textMuted}>This week</T>
          <Row gap={4}>
            <Icon name="fire" size={16} color="#FB923C" />
            <T v="labelMd">{st.streak} day streak</T>
          </Row>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          {week.map((w) => {
            const isToday = dayKey(w.day) === dayKey(new Date());
            const color = w.pages ? colors.emeraldBright : w.rest ? colors.textFaint : colors.glassStrokeStrong;
            return (
              <View key={dayKey(w.day)} style={{ alignItems: 'center', gap: 4, opacity: w.before ? 0.35 : 1 }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: isToday ? 2 : 1, borderColor: isToday ? colors.gold : color, backgroundColor: w.pages ? colors.emeraldSoft : 'transparent' }}>
                  {w.pages ? <T v="labelMd" color={colors.emeraldBright}>{w.pages}</T> : w.rest ? <Icon name="sleep" size={14} color={colors.textFaint} /> : null}
                </View>
                <T v="labelXs" color={isToday ? colors.gold : colors.textFaint}>{WEEKDAYS[w.day.getDay()].slice(0, 2)}</T>
              </View>
            );
          })}
        </Row>
        <ProgressBar value={pct} tone="emerald" />
        <T v="bodySm" color={colors.textMuted}>
          {TOTAL_PAGES - plan.pagesRead} pages left over {st.daysLeft} day{st.daysLeft === 1 ? '' : 's'}.
        </T>
      </Card>
    </View>
  );
}

export default function KhatamScreen() {
  const d = useDevotion();
  const { hasAccess } = useEntitlement();
  const locked = !hasAccess('khatamPlan');
  const [settings, setSettings] = useState(false);
  const k = useKhatamSettings();
  const preview = d.plan ? planKhatamReminders(d.plan, { daily: '23:59', catchUp: '23:59' }, new Date(new Date().setHours(0, 0, 0, 0))) : [];

  return (
    <Screen>
      <AppHeader back subtitle="Khatam Quran" right={d.plan && !locked ? <IconButton icon="cog-outline" label="Khatam settings" color={colors.gold} onPress={() => setSettings(true)} /> : <View />} />
      <KhatamSettingsSheet visible={settings} onClose={() => setSettings(false)} />
      <ReminderTestCard
        reminders={[
          ...(preview[0] ? [{ label: 'Daily reading', icon: 'book-open-page-variant' as const, title: preview[0].title, body: preview[0].body, route: '/quran/khatam' }] : []),
          ...(preview[1] ? [{ label: 'Evening catch-up', icon: 'weather-night' as const, title: preview[1].title, body: preview[1].body, route: '/quran/khatam' }] : []),
        ]}
      />
      {d.plan && !locked ? <Active /> : <Setup locked={locked} />}
      {d.plan && !locked && !khatamStatus(d.plan).done ? (
        <Row gap={8}>
          <GhostButton
            label={k.daily.enabled ? `Reminder ${fmtTime(k.daily.time)}` : 'Set a reminder'}
            icon={k.daily.enabled ? 'bell-ring' : 'bell-plus-outline'}
            tone="gold"
            onPress={() => setSettings(true)}
            style={{ flex: 1 }}
          />
          <GhostButton
            label="Restart"
            icon="restart"
            onPress={() =>
              Alert.alert('Restart your khatam?', 'Your progress on this plan will be cleared.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Restart', style: 'destructive', onPress: d.cancelPlan },
              ])
            }
          />
        </Row>
      ) : null}
      <View style={{ height: 40 }} />
    </Screen>
  );
}
