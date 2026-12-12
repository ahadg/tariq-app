// The wake-up task: opens from a Fajr or Tahajjud alarm that has one, and the
// alarm only stops once the task is done. On Android the alarm keeps ringing
// softly while you work (and rises again if you stop); on iPhone and with
// notification alarms the app plays the alarm sound itself until you finish.
//
// Finishing a Tahajjud task starts tonight's session (the same as Start Tahajjud),
// so the night still only counts once you finish praying. Finishing a Fajr task
// counts a Fajr wake-up toward your Fajr wake streak.
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Animated, BackHandler, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stars } from '@/components/Ambient';
import { Card, GhostButton, GoldButton, Icon, ProgressBar, Row, T } from '@/components/ui';
import { inNightWindow, useTahajjud } from '@/data/TahajjudContext';
import {
  GRID, LEVELS, SHAKES, SHAKE_FORCE, WAKE_TASKS, makePattern, makeSums, matchedPrefix, normalizeLine, pickLine, resolveTask, wakeTaskScreen,
  type AlarmKind, type WakeTaskId, type WakeTaskLevel,
} from '@/data/wakeTasks';
import { AYAH_TONE, ayahAlarmClip } from '@/lib/alarmSound';
import { ALARM_TONES, nativeAlarm, nativeAlarmReady } from '@/lib/nativeAlarm';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { fmtDate } from '@/lib/timeFormat';

const GOLD = '#FDE68A';
/** Seconds the alarm stays soft after you last made progress. */
const QUIET_FOR = 45;

type TaskProps = { level: WakeTaskLevel; onProgress: (fraction: number) => void; onDone: () => void };

/* ---------------- The alarm sound while the task is open ---------------- */

/**
 * Android's native alarm keeps ringing by itself: we only ask it to stay soft while
 * you make progress. Elsewhere (iPhone, notification alarms) the app rings instead.
 */
function useTaskAlarm(active: boolean) {
  const t = useTahajjud();
  // Decided once: is the phone's own alarm still ringing?
  const [native] = useState(() => Platform.OS === 'android' && nativeAlarmReady && !!nativeAlarm?.ringing?.());
  const source = useMemo(() => {
    const style = t.style;
    if (style.tone === 'custom' && style.custom) return { uri: style.custom.uri };
    if (style.tone === AYAH_TONE) return ayahAlarmClip(t.defaultSound, style.voice).module;
    return (ALARM_TONES.find((x) => x.id === style.tone) ?? ALARM_TONES[0]).file;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const player = useAudioPlayer(native || Platform.OS === 'web' ? null : source);
  const rise = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastNudge = useRef(0);

  const loud = useCallback(() => {
    if (native || Platform.OS === 'web') return;
    player.volume = 1;
  }, [native, player]);

  /** Progress was made: keep it soft for a while longer. */
  const nudge = useCallback(() => {
    if (!active) return;
    if (native) {
      if (Date.now() - lastNudge.current > 5000) {
        lastNudge.current = Date.now();
        nativeAlarm?.quiet?.(QUIET_FOR);
      }
      return;
    }
    if (Platform.OS === 'web') return;
    player.volume = 0.15;
    if (rise.current) clearTimeout(rise.current);
    rise.current = setTimeout(loud, QUIET_FOR * 1000);
  }, [active, native, player, loud]);

  useEffect(() => {
    if (!active) return;
    if (native) {
      nativeAlarm?.quiet?.(QUIET_FOR);
      return;
    }
    if (Platform.OS === 'web') return;
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
    player.loop = true;
    player.volume = 0.15;
    player.play();
    rise.current = setTimeout(loud, QUIET_FOR * 1000);
    return () => {
      if (rise.current) clearTimeout(rise.current);
      try { player.pause(); } catch {}
    };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The task is done: silence everything and call off any alarm that would ring again. */
  const stop = useCallback(() => {
    if (rise.current) clearTimeout(rise.current);
    if (!native && Platform.OS !== 'web') {
      try { player.pause(); } catch {}
    }
    nativeAlarm?.stopRinging?.().catch(() => {});
  }, [native, player]);

  return { nudge, stop };
}

/* ---------------- Type a line ---------------- */

function TypeTask({ level, onProgress, onDone }: TaskProps) {
  const [line] = useState(() => pickLine(level));
  const [typed, setTyped] = useState('');
  const m = matchedPrefix(typed, line.text);
  const words = line.text.split(' ');
  // Words typed correctly so far (the word being typed counts once a space follows it).
  const targetWords = words.map(normalizeLine);
  const typedWords = normalizeLine(typed).split(' ').filter(Boolean);
  const complete = m.done || /\s$/.test(typed) ? typedWords.length : typedWords.length - 1;
  let good = 0;
  while (good < complete && typedWords[good] === targetWords[good]) good++;

  const change = (s: string) => {
    setTyped(s);
    const r = matchedPrefix(s, line.text);
    onProgress(r.matched / r.total);
    if (r.done) onDone();
  };

  return (
    <View style={{ gap: 14 }}>
      <Card variant="gold" style={{ gap: 10 }}>
        {line.ar ? <T v="arabic" color={GOLD} style={{ textAlign: 'right', fontSize: 22, lineHeight: 36 }}>{line.ar}</T> : null}
        <T v="bodyLg" style={{ lineHeight: 28 }}>
          {words.map((w, i) => (
            <T key={i} v="bodyLg" color={i < good ? colors.emeraldBright : i === good ? GOLD : colors.textMuted} style={{ fontFamily: i === good ? fonts.semibold : fonts.regular }}>
              {w}{i < words.length - 1 ? ' ' : ''}
            </T>
          ))}
        </T>
        <T v="labelMd" color={colors.textFaint}>{line.ref}</T>
      </Card>
      <TextInput
        value={typed}
        onChangeText={change}
        autoFocus
        autoCorrect={false}
        autoCapitalize="none"
        spellCheck={false}
        autoComplete="off"
        contextMenuHidden // no pasting: type it yourself
        multiline
        placeholder="Type the line here…"
        placeholderTextColor={colors.textFaint}
        accessibilityLabel="Type the line shown above"
        style={{
          minHeight: 96, padding: 14, borderRadius: radius.lg, borderWidth: 1,
          borderColor: m.wrong ? colors.emberStroke : 'rgba(253,230,138,0.45)',
          backgroundColor: 'rgba(13,21,39,0.85)', color: colors.text, fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, textAlignVertical: 'top',
        }}
      />
      <T v="bodySm" color={m.wrong ? colors.ember : colors.textFaint}>
        {m.wrong ? 'A letter doesn’t match. Check the word in gold.' : 'Capitals and punctuation don’t matter, but every word does.'}
      </T>
    </View>
  );
}

/* ---------------- Shake ---------------- */

function ShakeTask({ level, onProgress, onDone }: TaskProps) {
  const target = SHAKES[level];
  const [count, setCount] = useState(0);
  const [sensor, setSensor] = useState<boolean | null>(null);
  const last = useRef(0);
  const n = useRef(0);
  const pulse = useRef(new Animated.Value(0)).current;

  const add = useCallback(() => {
    if (n.current >= target) return;
    n.current += 1;
    setCount(n.current);
    onProgress(n.current / target);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    pulse.setValue(1);
    Animated.timing(pulse, { toValue: 0, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    if (n.current >= target) onDone();
  }, [target, onProgress, onDone, pulse]);

  useEffect(() => {
    let sub: { remove: () => void } | undefined;
    Accelerometer.isAvailableAsync()
      .then((ok) => {
        setSensor(ok);
        if (!ok) return;
        Accelerometer.setUpdateInterval(50);
        sub = Accelerometer.addListener(({ x, y, z }) => {
          const g = Math.sqrt(x * x + y * y + z * z);
          const now = Date.now();
          if (g > SHAKE_FORCE[level] && now - last.current > 280) {
            last.current = now;
            add();
          }
        });
      })
      .catch(() => setSensor(false));
    return () => sub?.remove();
  }, [level, add]);

  return (
    <View style={{ alignItems: 'center', gap: 18, paddingVertical: 10 }}>
      <Animated.View style={{ transform: [{ rotate: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '-14deg', '14deg'] }) }, { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
        <View style={{ width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(253,230,138,0.1)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.4)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="cellphone-sound" size={64} color={GOLD} />
        </View>
      </Animated.View>
      <T v="displayHero" color={GOLD} style={{ fontVariant: ['tabular-nums'] }}>{count} / {target}</T>
      <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>
        {sensor === false ? 'This device can’t feel shakes, so tap the button instead.' : 'Hold the phone firmly and shake it hard. Each strong shake counts once.'}
      </T>
      {sensor === false ? <GoldButton label="Tap" icon="gesture-tap" onPress={add} style={{ alignSelf: 'stretch' }} /> : null}
    </View>
  );
}

/* ---------------- Sums ---------------- */

function MathTask({ level, onProgress, onDone }: TaskProps) {
  const [sums] = useState(() => makeSums(level));
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(false);
  const sum = sums[Math.min(i, sums.length - 1)];

  const change = (s: string) => {
    const clean = s.replace(/[^0-9-]/g, '');
    setAnswer(clean);
    setWrong(false);
    if (clean.length >= String(sum.a).length) {
      if (Number(clean) === sum.a) {
        Haptics.selectionAsync().catch(() => {});
        const next = i + 1;
        onProgress(next / sums.length);
        setAnswer('');
        if (next >= sums.length) onDone();
        else setI(next);
      } else {
        setWrong(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      }
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <Row gap={6} style={{ justifyContent: 'center' }}>
        {sums.map((_, k) => (
          <View key={k} style={{ width: 28, height: 6, borderRadius: 3, backgroundColor: k < i ? colors.emeraldBright : k === i ? GOLD : colors.glassStrokeStrong }} />
        ))}
      </Row>
      <Card variant="gold" style={{ alignItems: 'center', paddingVertical: 28 }}>
        <T v="displayHero" color={GOLD} style={{ fontSize: 44, lineHeight: 52, fontVariant: ['tabular-nums'] }}>{sum.q} =</T>
      </Card>
      <TextInput
        key={i}
        value={answer}
        onChangeText={change}
        autoFocus
        keyboardType="number-pad"
        contextMenuHidden
        maxLength={4}
        placeholder="?"
        placeholderTextColor={colors.textFaint}
        accessibilityLabel={`Answer to ${sum.q}`}
        style={{ alignSelf: 'center', minWidth: 160, textAlign: 'center', paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: wrong ? colors.emberStroke : 'rgba(253,230,138,0.45)', backgroundColor: 'rgba(13,21,39,0.85)', color: colors.text, fontFamily: fonts.bold, fontSize: 34 }}
      />
      <T v="bodySm" color={wrong ? colors.ember : colors.textFaint} style={{ textAlign: 'center' }}>
        {wrong ? 'Not quite. Try again.' : `Sum ${i + 1} of ${sums.length}`}
      </T>
    </View>
  );
}

/* ---------------- Repeat the pattern ---------------- */

function MemoryTask({ level, onProgress, onDone }: TaskProps) {
  const [pattern, setPattern] = useState(() => makePattern(level));
  const [phase, setPhase] = useState<'show' | 'input'>('show');
  const [lit, setLit] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const [tries, setTries] = useState(0);

  // Play the pattern: each star lights for a moment, one after the other.
  useEffect(() => {
    if (phase !== 'show') return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    pattern.forEach((cell, k) => {
      timers.push(setTimeout(() => setLit(cell), 700 + k * 750));
      timers.push(setTimeout(() => setLit(null), 700 + k * 750 + 500));
    });
    timers.push(setTimeout(() => setPhase('input'), 700 + pattern.length * 750));
    return () => timers.forEach(clearTimeout);
  }, [phase, pattern]);

  const tap = (cell: number) => {
    if (phase !== 'input') return;
    if (cell === pattern[step]) {
      Haptics.selectionAsync().catch(() => {});
      setLit(cell);
      setTimeout(() => setLit((x) => (x === cell ? null : x)), 220);
      const next = step + 1;
      setStep(next);
      onProgress(next / pattern.length);
      if (next >= pattern.length) onDone();
      return;
    }
    // A wrong star: a new pattern plays.
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    setMiss(cell);
    setTries((n) => n + 1);
    onProgress(0);
    setTimeout(() => {
      setMiss(null);
      setStep(0);
      setPattern(makePattern(level));
      setPhase('show');
    }, 700);
  };

  return (
    <View style={{ gap: 16, alignItems: 'center' }}>
      <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>
        {phase === 'show' ? `Watch closely: ${pattern.length} stars will light up.` : `Now tap them in the same order (${step} of ${pattern.length}).`}
      </T>
      <View style={{ width: 288, flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {Array.from({ length: GRID }, (_, cell) => {
          const on = lit === cell;
          const bad = miss === cell;
          return (
            <Pressable
              key={cell}
              accessibilityRole="button"
              accessibilityLabel={`Star ${cell + 1}`}
              onPress={() => tap(cell)}
              style={{ width: 88, height: 88, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: bad ? colors.ember : on ? GOLD : colors.glassStrokeStrong, backgroundColor: bad ? colors.emberSoft : on ? 'rgba(253,230,138,0.35)' : 'rgba(13,21,39,0.85)' }}
            >
              <Icon name="star-four-points" size={30} color={bad ? colors.ember : on ? GOLD : 'rgba(253,230,138,0.25)'} />
            </Pressable>
          );
        })}
      </View>
      {tries ? <T v="bodySm" color={colors.textFaint}>A new pattern after each mistake. Take your time.</T> : null}
    </View>
  );
}

const TASKS: Record<WakeTaskId, ComponentType<TaskProps>> = { type: TypeTask, shake: ShakeTask, math: MathTask, memory: MemoryTask };

/* ---------------- Screen ---------------- */

export default function WakeTaskScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ kind?: string; skip?: string; preview?: string }>();
  /** Opened from settings to try the task: no alarm sound, nothing counted. */
  const preview = params.preview === '1';
  const kind: AlarmKind = params.kind === 'fajr' ? 'fajr' : 'tahajjud';
  const t = useTahajjud();
  const [task] = useState(() => (params.skip === '1' ? null : resolveTask(t.style.task === 'off' && preview ? 'type' : t.style.task ?? 'off')));
  const level = (t.style.taskLevel ?? 1) as WakeTaskLevel;
  const [done, setDone] = useState(!task);
  const [progress, setProgress] = useState(0);
  const begun = useRef(Date.now());
  const recorded = useRef(false);
  const alarm = useTaskAlarm(!done && !preview);
  const [startedSession, setStartedSession] = useState(false);

  useEffect(() => {
    wakeTaskScreen.open = true;
    return () => { wakeTaskScreen.open = false; };
  }, []);

  // No way back to sleep: back does nothing until the task is done.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => !done && !preview);
    return () => sub.remove();
  }, [done]);

  // Count the wake-up once, and for Tahajjud start tonight's session.
  useEffect(() => {
    if (!done || recorded.current || !t.ready || preview) return;
    recorded.current = true;
    alarm.stop();
    t.recordWake(kind, task ? { task, level, seconds: Math.round((Date.now() - begun.current) / 1000) } : undefined);
    if (kind === 'tahajjud' && !t.session && !t.prayedTonight && inNightWindow()) {
      t.startSession();
      setStartedSession(true);
    }
  }, [done, t.ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const onProgress = useCallback((f: number) => {
    setProgress(f);
    alarm.nudge();
  }, [alarm]);
  const onDone = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setProgress(1);
    setTimeout(() => setDone(true), 350);
  }, []);

  const info = task ? WAKE_TASKS.find((x) => x.id === task)! : null;
  const Task = task ? TASKS[task] : null;
  const now = new Date();
  const clock = fmtDate(now);

  return (
    <View style={{ flex: 1, backgroundColor: '#05070F' }}>
      <Stack.Screen options={{ gestureEnabled: preview }} />
      <LinearGradient colors={kind === 'fajr' ? ['#3B2A4F', '#141A33', '#05070F'] : ['#1E1B4B', '#0B1028', '#05070F']} style={{ position: 'absolute', inset: 0 }} />
      <Stars count={30} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, paddingHorizontal: space.margin, gap: 18, flexGrow: 1 }}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Icon name={kind === 'fajr' ? 'weather-sunset-up' : 'moon-waning-crescent'} size={34} color={GOLD} />
            <T v="displayHero" color={colors.text} style={{ fontVariant: ['tabular-nums'] }} fit>{clock}</T>
            <T v="labelXs" color={GOLD}>{kind === 'fajr' ? 'Time for Fajr' : 'Time for Tahajjud'}</T>
          </View>

          {!done && Task && info ? (
            <>
              <View style={{ gap: 8 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Row gap={8}>
                    <Icon name={info.icon} size={18} color={GOLD} />
                    <T v="headlineSm">{info.title}</T>
                  </Row>
                  <T v="labelMd" color={colors.textMuted}>{LEVELS.find((l) => l.id === level)?.label}</T>
                </Row>
                <ProgressBar value={progress} tone="mixed" />
                <T v="bodySm" color={colors.textFaint}>{preview ? 'A try-out: no alarm is ringing and nothing is counted.' : 'Finish this to stop the alarm. It rings softly while you work, and louder again if you stop.'}</T>
                {preview ? <GhostButton label="Close" icon="close" onPress={() => router.back()} /> : null}
              </View>
              <Task level={level} onProgress={onProgress} onDone={onDone} />
            </>
          ) : (
            preview ? (
              <Card variant="emerald" style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
                <Icon name="check-decagram" size={40} color={colors.emeraldBright} />
                <T v="headlineMd" style={{ textAlign: 'center' }}>That’s it</T>
                <T v="bodyMd" color={colors.textMuted} style={{ textAlign: 'center' }}>When your alarm rings, finishing this stops it.</T>
                <GoldButton label="Back to alarms" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
              </Card>
            ) : (
              <DoneView kind={kind} startedSession={startedSession} taskDone={!!task} />
            )
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function DoneView({ kind, startedSession, taskDone }: { kind: AlarmKind; startedSession: boolean; taskDone: boolean }) {
  const t = useTahajjud();
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(glow, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [glow]);
  const fajr = kind === 'fajr';

  return (
    <Animated.View style={{ flex: 1, gap: 16, opacity: glow, transform: [{ translateY: glow.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      <Card variant="emerald" style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.emeraldSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check-decagram" size={40} color={colors.emeraldBright} />
        </View>
        <T v="headlineMd" style={{ textAlign: 'center' }}>{taskDone ? 'You’re up. Alhamdulillah.' : 'Alhamdulillah, you’re up.'}</T>
        <T v="arabic" color={GOLD} style={{ textAlign: 'center', fontSize: 20, lineHeight: 34 }}>الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ</T>
        <T v="quote" color={colors.textMuted} style={{ textAlign: 'center' }}>All praise is for Allah who gave us life after He took it from us, and to Him is the return.</T>
      </Card>

      {fajr ? (
        <Card variant="gold" style={{ gap: 6 }}>
          <Row gap={10}>
            <Icon name="fire" size={22} color={colors.gold} />
            <T v="headlineSm">{t.fajrWakeStreak} {t.fajrWakeStreak === 1 ? 'day' : 'days'} up for Fajr</T>
          </Row>
          <T v="bodySm" color={colors.textMuted}>Your Fajr wake streak grows each morning you get up with your Fajr alarm. Now make wudu and pray: prayer is better than sleep.</T>
        </Card>
      ) : (
        <Card variant="gold" style={{ gap: 6 }}>
          <Row gap={10}>
            <Icon name="fire" size={22} color={colors.gold} />
            <T v="headlineSm">{t.streak} {t.streak === 1 ? 'night' : 'nights'} of Tahajjud</T>
          </Row>
          <T v="bodySm" color={colors.textMuted}>
            {startedSession || t.session
              ? 'Tonight’s session has started. Make wudu, pray at least two rak’ahs, then tap Finish to keep your streak.'
              : t.prayedTonight
                ? 'Tonight already counts. May Allah accept it.'
                : 'Open Tahajjud Station and tap Start when you stand to pray.'}
          </T>
        </Card>
      )}

      <View style={{ flex: 1 }} />
      <GoldButton
        label={fajr ? 'See prayer times' : 'Open Tahajjud Station'}
        icon={fajr ? 'mosque' : 'weather-night'}
        onPress={() => router.replace((fajr ? '/prayer' : '/tahajjud') as never)}
      />
      <GhostButton label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))} />
    </Animated.View>
  );
}
