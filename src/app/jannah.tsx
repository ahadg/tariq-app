// Tariq+ · Gates of Jannah. Pick a gate to target, learn its hadith, and do the
// deeds tied to it each day. Free users see a dimmed, blurred preview with a lock.
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarajatView } from '@/components/Darajat';
import { GateArch } from '@/components/GateArch';
import { JannahSettingsSheet } from '@/components/JannahSettings';
import { AppHeader, Card, GhostButton, GoldButton, Icon, IconButton, Inset, Pill, Quote, Ring, Row, Screen, SectionHeader, T } from '@/components/ui';
import { ALL_GATES_KEY, BASIS_LABEL, GATES_OF_JANNAH, gateById, type GateDeed, type JannahGate } from '@/data/gates';
import { useJannah } from '@/data/JannahContext';
import { GATE_REMINDERS, gateReminderContent, useJannahSettings, type GateReminderId } from '@/data/jannahSettings';
import { ReminderTestCard } from '@/components/ReminderTestCard';
import { Sheet } from '@/components/Sheet';
import { useEntitlement } from '@/premium/entitlement';
import { TRIAL_DAYS } from '@/premium/features';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

const FREQ_LABEL: Record<GateDeed['frequency'], string> = { daily: 'Daily', weekly: 'Weekly', occasional: 'When it comes' };

function DeedRow({ gate, deed, locked }: { gate: JannahGate; deed: GateDeed; locked: boolean }) {
  const j = useJannah();
  const done = j.isDone(gate.id, deed.id);
  const pop = useRef(new Animated.Value(1)).current;

  const press = () => {
    if (locked) return openPaywall('jannah');
    j.toggleDeed(gate.id, deed.id);
    pop.setValue(0.6);
    Animated.spring(pop, { toValue: 1, friction: 3, tension: 120, useNativeDriver: true }).start();
  };

  return (
    <Pressable onPress={press}>
      <View
        style={{
          flexDirection: 'row',
          gap: 12,
          padding: 14,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: done ? `${gate.color}88` : colors.glassStroke,
          backgroundColor: done ? `${gate.color}1F` : colors.glass1,
        }}
      >
        <Animated.View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            borderWidth: 2,
            borderColor: done ? gate.color : colors.glassStrokeStrong,
            backgroundColor: done ? gate.color : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ scale: pop }],
          }}
        >
          {done ? <Icon name="check" size={18} color={colors.onGold} /> : locked ? <Icon name="lock" size={14} color={colors.textFaint} /> : null}
        </Animated.View>
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold, flex: 1 }}>{deed.title}</T>
            <T v="labelXs" color={colors.textFaint}>{FREQ_LABEL[deed.frequency]}</T>
          </Row>
          <T v="bodySm" color={colors.textMuted}>{deed.detail}</T>
          <T v="labelMd" color={gate.color}>{deed.source}</T>
        </View>
      </View>
    </Pressable>
  );
}

function GateDetail({ gate, locked, onOpenSettings }: { gate: JannahGate; locked: boolean; onOpenSettings: () => void }) {
  const j = useJannah();
  const settings = useJannahSettings();
  const reminders = GATE_REMINDERS.map((k) => ({ k, r: settings.reminder(k.id) })).filter((x) => x.r.enabled);
  const deeds = settings.dailyOnly ? gate.deeds.filter((d) => d.frequency === 'daily') : gate.deeds;
  const st = j.stats(gate.id);
  const isTarget = j.targetGate === gate.id;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, [gate.id, fade]);

  return (
    <Animated.View style={{ gap: space.md, opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: `${gate.color}66` }}>
        <LinearGradient colors={[`${gate.color}40`, '#111A2E', colors.void]} style={{ padding: space.lg, gap: space.md }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Pill label={BASIS_LABEL[gate.basis]} tone={gate.basis === 'scholarly' ? 'neutral' : 'emerald'} icon={gate.basis === 'scholarly' ? 'school-outline' : 'check-decagram'} />
              <T v="headlineLg">{gate.name}</T>
              <T v="bodySm" color={colors.textMuted}>{gate.meaning}</T>
            </View>
            <T v="arabic" color={gate.color} style={{ fontSize: 22, lineHeight: 34 }}>{gate.ar}</T>
          </Row>
          <Quote text={gate.hadith.text} source={gate.hadith.source} />
          <T v="bodySm" color={colors.textMuted}>{gate.about}</T>

          <Row gap={12}>
            <Ring value={st.todayTotal ? st.todayDone / st.todayTotal : 0} size={78} stroke={7}>
              <T v="headlineSm">{st.todayDone}/{st.todayTotal}</T>
            </Ring>
            <View style={{ flex: 1, gap: 6 }}>
              <T v="labelXs" color={colors.textMuted}>Deeds done today</T>
              <Row gap={14}>
                <Row gap={4}>
                  <Icon name="fire" size={16} color="#FB923C" />
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{st.streak} day streak</T>
                </Row>
              </Row>
              <T v="bodySm" color={colors.textMuted}>{st.daysActive} days of striving · {st.totalDeeds} deeds logged</T>
            </View>
          </Row>

          {isTarget ? (
            <Inset style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="target" size={18} color={gate.color} />
              <T v="bodySm" style={{ flex: 1 }}>This is your target gate. Its deeds show on Home each day.</T>
              <Pressable onPress={() => (locked ? openPaywall('jannah') : j.setTargetGate(null))}>
                <T v="labelMd" color={colors.textMuted}>Clear</T>
              </Pressable>
            </Inset>
          ) : (
            <GoldButton label={`Target ${gate.name}`} icon="target" onPress={() => (locked ? openPaywall('jannah') : j.setTargetGate(gate.id))} />
          )}
        </LinearGradient>
      </View>

      {isTarget && !locked ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Reminder settings" onPress={onOpenSettings} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: reminders.length ? `${gate.color}66` : colors.glassStroke, backgroundColor: reminders.length ? `${gate.color}14` : colors.glass1, opacity: pressed ? 0.75 : 1 })}>
          <Icon name={reminders.length ? 'bell-ring' : 'bell-plus-outline'} size={20} color={gate.color} />
          <T v="bodySm" style={{ flex: 1 }} color={reminders.length ? colors.text : colors.textMuted}>
            {reminders.length ? reminders.map(({ k, r }) => `${k.title} ${r.time}`).join(' · ') : 'Get a daily reminder for this gate'}
          </T>
          <T v="labelMd" color={gate.color}>{reminders.length ? 'Change' : 'Set'}</T>
        </Pressable>
      ) : null}

      <SectionHeader title="Deeds that open this gate" subtitle={settings.dailyOnly ? 'Daily deeds · tap to mark done today' : 'Tap to mark done today'} />
      <View style={{ gap: 10 }}>
        {deeds.map((d) => (
          <DeedRow key={d.id} gate={gate} deed={d} locked={locked} />
        ))}
      </View>
    </Animated.View>
  );
}

/**
 * Opened from a gate reminder: today's deeds for the target gate, ready to tick,
 * so nobody has to scroll down the gate page to find them.
 */
function TodaySheet({ visible, kind, gate, locked, onClose }: { visible: boolean; kind: GateReminderId; gate: JannahGate; locked: boolean; onClose: () => void }) {
  const j = useJannah();
  const settings = useJannahSettings();
  const deeds = settings.dailyOnly ? gate.deeds.filter((d) => d.frequency === 'daily') : gate.deeds;
  const done = deeds.filter((d) => j.isDone(gate.id, d.id)).length;
  const all = deeds.length > 0 && done === deeds.length;
  const morning = kind === 'intention';
  return (
    <Sheet visible={visible} onClose={onClose} icon={morning ? 'white-balance-sunny' : 'weather-night'} eyebrow={morning ? 'Morning intention' : 'Evening check-in'} title={gate.name}>
      {morning ? (
        <Quote text="Actions are only by intentions, and everyone gets what they intended." source="Bukhari 1, Muslim 1907" />
      ) : null}
      <Row gap={12} style={{ paddingVertical: 4 }}>
        <Ring value={deeds.length ? done / deeds.length : 0} size={56} stroke={6}>
          <T v="labelMd">{done}/{deeds.length}</T>
        </Ring>
        <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }}>
          {all ? 'Every deed done today. Alhamdulillah.' : morning ? 'Today’s deeds for this gate. Tap one when you’ve done it.' : 'Tick what you did today to keep your streak.'}
        </T>
      </Row>
      {deeds.map((d) => (
        <DeedRow key={d.id} gate={gate} deed={d} locked={locked} />
      ))}
      <GoldButton label={all ? 'Done' : 'Close'} icon={all ? 'check' : undefined} onPress={onClose} style={{ marginTop: 6 }} />
    </Sheet>
  );
}

export default function JannahScreen() {
  const { hasAccess } = useEntitlement();
  const locked = !hasAccess('jannah');
  const j = useJannah();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState(j.targetGate ?? GATES_OF_JANNAH[0].id);
  const picked = useRef(false);
  // Saved target loads asynchronously; open it unless the user already picked a gate.
  useEffect(() => {
    if (j.targetGate && !picked.current) setSelected(j.targetGate);
  }, [j.targetGate]);
  const gate = gateById(selected) ?? GATES_OF_JANNAH[0];
  const target = j.targetGate ? gateById(j.targetGate) : null;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [view, setView] = useState<'gates' | 'levels'>('gates');
  // A reminder opens this screen with ?today=intention|checkin: show today's deeds at once.
  const params = useLocalSearchParams<{ today?: string }>();
  const [today, setToday] = useState<GateReminderId | null>(null);
  useEffect(() => {
    if (params.today === 'intention' || params.today === 'checkin') setToday(params.today);
  }, [params.today]);

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <AppHeader back subtitle="Gates of Jannah" right={locked ? <Pill label="Tariq+" tone="gold" icon="lock" /> : <IconButton icon="cog-outline" label="Gates of Jannah settings" color={colors.gold} onPress={() => setSettingsOpen(true)} />} />
        <JannahSettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <TodaySheet visible={!!today} kind={today ?? 'checkin'} gate={target ?? gate} locked={locked} onClose={() => setToday(null)} />
        <ReminderTestCard
          reminders={[
            ...(['intention', 'checkin'] as const).flatMap((id) => {
              const c = gateReminderContent(id, (target ?? gate).id);
              return c ? [{ label: id === 'intention' ? 'Morning intention' : 'Evening check-in', icon: id === 'intention' ? ('white-balance-sunny' as const) : ('weather-night' as const), ...c }] : [];
            }),
            { label: 'Ask for Al-Firdaus', icon: 'hands-pray', title: 'Ask Allah for Al-Firdaus 🤲', body: '“When you ask Allah, ask Him for Al-Firdaus.” (Bukhari 2790)', route: '/jannah' },
          ]}
        />

        {/* Gates | Levels */}
        <Row style={{ backgroundColor: colors.glass1, borderRadius: radius.full, padding: 4, borderWidth: 1, borderColor: colors.glassStroke }}>
          {([['gates', 'Gates', 'gate'], ['levels', 'Levels', 'stairs-up']] as const).map(([id, label, icon]) => (
            <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: view === id }} onPress={() => setView(id)} style={{ flex: 1, flexDirection: 'row', gap: 6, paddingVertical: 10, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: view === id ? colors.gold : 'transparent' }}>
              <Icon name={icon} size={16} color={view === id ? colors.onGold : colors.textMuted} />
              <T v="labelMd" color={view === id ? colors.onGold : colors.textMuted}>{label}</T>
            </Pressable>
          ))}
        </Row>

        {view === 'levels' ? (
          <DarajatView locked={locked} onOpenSettings={() => setSettingsOpen(true)} />
        ) : (
          <>
            <View style={{ gap: 6 }}>
              <T v="headlineLg" color={colors.gold}>The 8 Gates of Jannah</T>
              <T v="bodySm" color={colors.textMuted}>
                “Paradise has eight gates” (Bukhari 3257). Choose the gate you long for, and walk toward it with the deeds the Prophet (peace be upon him) tied to it.
              </T>
            </View>

            {/* Gate grid */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 }}>
              {GATES_OF_JANNAH.map((g) => {
                const st = j.stats(g.id);
                return (
                  <GateArch
                    key={g.id}
                    gate={g}
                    width={62}
                    open={g.id === selected}
                    targeted={g.id === j.targetGate}
                    light={Math.min(1, st.daysActive / 30)}
                    onPress={() => {
                      picked.current = true;
                      setSelected(g.id);
                    }}
                  />
                );
              })}
            </View>

            {target && target.id !== selected ? (
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} onPress={() => setSelected(target.id)}>
                <Icon name="target" size={20} color={target.color} />
                <T v="bodySm" style={{ flex: 1 }}>Your target: <T v="bodySm" color={target.color} style={{ fontFamily: fonts.semibold }}>{target.name}</T></T>
                <Icon name="chevron-right" size={18} color={colors.textFaint} />
              </Card>
            ) : null}

            <View style={{ opacity: locked ? 0.55 : 1 }}>
              <GateDetail gate={gate} locked={locked} onOpenSettings={() => setSettingsOpen(true)} />
              {locked ? (
                // Blur the lower part so free users see the shape of it, not the full detail.
                <BlurView intensity={18} tint="dark" style={{ position: 'absolute', left: -8, right: -8, top: 260, bottom: 0, borderRadius: radius.lg }} />
              ) : null}
            </View>
            {/* 
        <Card variant="gold">
          <Row gap={8}>
            <Icon name="key-variant" size={18} color={colors.gold} />
            <T v="headlineSm">The key to all eight</T>
          </Row>
          <Quote text={ALL_GATES_KEY.text} source={ALL_GATES_KEY.source} />
        </Card> */}

            {/* <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>
              Hadith references compiled for guidance. Please confirm details with a qualified scholar. Only four gates are named together in Sahih hadith; others are described in hadith or named by scholars.
            </T> */}
          </>
        )}
        {locked ? <View style={{ height: 120 }} /> : null}
      </Screen>

      {locked ? (
        <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: insets.bottom + 12 }}>
          <Card variant="gold" style={{ gap: 10, backgroundColor: 'rgba(16,27,49,0.97)' }}>
            <Row gap={10}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="lock" size={20} color={colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="headlineSm">Unlock the Gates of Jannah</T>
                <T v="bodySm" color={colors.textMuted}>Target a gate, log the deeds that raise ranks, and build your streak.</T>
              </View>
            </Row>
            <GoldButton label={`Start ${TRIAL_DAYS}-day free trial`} icon="star-four-points" onPress={() => openPaywall('jannah')} />
          </Card>
        </View>
      ) : null}
    </View>
  );
}
