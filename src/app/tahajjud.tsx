// Tariq+ · Tahajjud Station: last-third countdown, multiple Tahajjud alarms
// with Quran-ayah sounds, night streak, motivation, and the community awake
// tonight (GET /tahajjud/community). Free users see a locked preview.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmRingSettings, AlarmSetup, AlarmTestCard, AlarmTones } from '@/components/AlarmParts';
import { WakeTaskSettings } from '@/components/WakeTaskSettings';
import { ALARM_TONES } from '@/lib/nativeAlarm';
import { AYAH_TONE } from '@/lib/alarmSound';
import { ayahAudioUrl } from '@/config';
import { globalAyahNumber } from '@/lib/quranText';
import { useTestMode } from '@/data/testMode';
import { ReminderTestCard } from '@/components/ReminderTestCard';
import { Stars } from '@/components/Ambient';
import { Avatar } from '@/components/Avatar';
import { AppHeader, Card, Chip, ClockTime, GhostButton, GoldButton, Icon, Pill, Row, Screen, T } from '@/components/ui';
import { ALARM_SOUNDS, MOTIVATION, NIGHT, WAKE_MEANING, WAKE_VOICES, WAKE_VOICE_CLIPS, lastThird, minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { usePresence } from '@/server/live';
import { useCommunityStats, type FriendNight } from '@/server/tahajjud';
import { ishaTime, MIN_SESSION_MIN, SESSION_EXPIRES_MIN, inNightWindow, sessionExpiresAt, meaningFor, useTahajjud, type TahajjudAlarm } from '@/data/TahajjudContext';
import { useEntitlement } from '@/premium/entitlement';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { fmtTime } from '@/lib/timeFormat';

type Tab = 'tonight' | 'alarms' | 'sounds' | 'community';
const TABS: { id: Tab; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'tonight', label: 'Tonight', icon: 'weather-night' },
  { id: 'alarms', label: 'Alarms', icon: 'alarm' },
  { id: 'sounds', label: 'Sounds', icon: 'music-note-outline' },
  { id: 'community', label: 'Ummah', icon: 'account-group-outline' },
];
const pad = (n: number) => String(n).padStart(2, '0');
/** Recitation previews start softly and reach full volume over 3 seconds. */
const FADE_FROM = 0.3;
const FADE_MS = 3_000;

function useNow() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** Glowing crescent moon that slowly breathes. */
function Moon() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 2800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 2800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View style={{ width: 84, height: 84, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: 84,
          height: 84,
          borderRadius: 42,
          backgroundColor: '#FDE68A',
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.28] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] }) }],
        }}
      />
      <Icon name="moon-waning-crescent" size={54} color="#FDE68A" />
    </View>
  );
}

/** Animated number that counts up to `to`. */
function CountUp({ to, color = colors.text, size = 28 }: { to: number; color?: string; size?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = v.addListener(({ value }) => setN(Math.round(value)));
    Animated.timing(v, { toValue: to, duration: 1600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [to, v]);
  return <T v="displayHero" color={color} style={{ fontSize: size, lineHeight: size + 6, fontVariant: ['tabular-nums'] }}>{n.toLocaleString()}</T>;
}

function PulseDot({ color }: { color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1400, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View style={{ width: 14, height: 14, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }] }} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
    </View>
  );
}

/* ---------------- Tonight ---------------- */

const mmss = (sec: number) => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;

/** Tonight's prayer: start a session when you stand to pray, finish after a few minutes. */
function NightCard({ locked, wake }: { locked: boolean; wake: boolean }) {
  const t = useTahajjud();
  const now = useNow();
  const ses = t.session;
  usePresence('tahajjud', !!ses); // counts you as "up for Tahajjud" while a session is running
  const done = t.prayedTonight > 0;
  const record = t.records?.[t.tonight];
  const open = inNightWindow(now);
  const elapsed = ses ? Math.max(0, Math.floor((now.getTime() - ses.startedAt) / 1000)) : 0;
  const waitLeft = Math.max(0, MIN_SESSION_MIN * 60 - elapsed);
  const canFinish = !!ses && waitLeft === 0 && ses.rakahs >= 2;
  const expiresIn = ses ? Math.max(0, Math.floor((sessionExpiresAt(ses) - now.getTime()) / 1000)) : 0;
  const expiredTonight = t.expiredNight === t.tonight;
  // Started, then nothing for 30 minutes: the session ends and tonight doesn't count.
  useEffect(() => {
    if (ses && expiresIn === 0) t.expireSession();
  }, [ses, expiresIn]); // eslint-disable-line react-hooks/exhaustive-deps
  const guard = (fn: () => void) => (locked ? openPaywall('tahajjud') : fn());

  const moons = (
    <Row style={{ justifyContent: 'space-between' }}>
      {t.last7.map((n) => {
        const d = new Date(n.key);
        return (
          <View key={n.key} style={{ alignItems: 'center', gap: 4 }}>
            <Icon name={n.rakahs ? 'moon-waning-crescent' : 'moon-new'} size={22} color={n.rakahs ? '#FDE68A' : 'rgba(255,255,255,0.18)'} />
            <T v="labelXs" color={colors.textFaint} style={{ fontSize: 9 }}>{d.toLocaleDateString('en-GB', { weekday: 'narrow' })}</T>
          </View>
        );
      })}
    </Row>
  );
  const header = (title: string) => (
    <Row style={{ justifyContent: 'space-between' }}>
      <T v="headlineSm">{title}</T>
      <Row gap={4}>
        <Icon name="fire" size={18} color="#FB923C" />
        <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{t.streak} night streak</T>
      </Row>
    </Row>
  );

  if (done) {
    return (
      <Card variant="emerald" style={{ gap: 12 }}>
        {header('Alhamdulillah')}
        <T v="bodySm" color={colors.textMuted}>
          {t.prayedTonight} rak’ahs tonight{record ? ` · ${Math.max(1, Math.round((record.endedAt - record.startedAt) / 60000))} min, started ${new Date(record.startedAt).toTimeString().slice(0, 5)}` : ''}. May Allah accept it.
        </T>
        {moons}
      </Card>
    );
  }

  if (ses) {
    return (
      <Card variant="gold" style={{ gap: 12, backgroundColor: 'rgba(16,20,45,0.95)' }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={6}>
            <PulseDot color={colors.emeraldBright} />
            <T v="labelXs" color={colors.emeraldBright}>Praying now</T>
          </Row>
          <T v="displayHero" color="#FDE68A" style={{ fontSize: 26, lineHeight: 32, fontVariant: ['tabular-nums'] }}>{mmss(elapsed)}</T>
        </Row>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <T v="displayHero" style={{ fontSize: 52, lineHeight: 60, fontVariant: ['tabular-nums'] }}>{ses.rakahs}</T>
          <T v="labelMd" color={colors.textMuted}>rak’ahs</T>
        </View>
        <Row gap={8}>
          <View style={{ flex: 1 }}><GhostButton label="+2 rak’ahs" icon="plus" onPress={() => t.addRakahs(2)} /></View>
          <View style={{ flex: 1 }}><GhostButton label="+1 Witr" icon="plus" onPress={() => t.addRakahs(1)} /></View>
        </Row>
        {ses.rakahs > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => t.addRakahs(-1)} style={{ alignSelf: 'center' }}>
            <T v="labelMd" color={colors.textFaint}>Undo one</T>
          </Pressable>
        ) : null}
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Pray two by two, then Witr. Tap after each pair. Then make du’a: He is asking “who is calling Me?”</T>
        <GoldButton
          label={canFinish ? 'I’ve finished, count tonight' : waitLeft > 0 ? `You can finish in ${mmss(waitLeft)}` : 'Pray at least 2 rak’ahs'}
          icon="check"
          disabled={!canFinish}
          onPress={t.finishSession}
        />
        {expiresIn <= 10 * 60 ? (
          <T v="bodySm" color={colors.ember} style={{ textAlign: 'center' }}>Finish or add a rak’ah within {mmss(expiresIn)}, or tonight won’t count.</T>
        ) : null}
        <Pressable accessibilityRole="button" onPress={t.cancelSession} style={{ alignSelf: 'center', padding: 4 }}>
          <T v="labelMd" color={colors.textFaint}>Cancel session</T>
        </Pressable>
      </Card>
    );
  }

  return (
    <Card variant="raised" style={{ gap: 12 }}>
      {header(wake ? 'Your alarm rang 🌙' : 'Tonight’s Tahajjud')}
      {expiredTonight ? (
        <T v="bodySm" color={colors.ember}>Your session ended: nothing was tapped for {SESSION_EXPIRES_MIN} minutes, so it wasn’t counted. If you’re up, you can start again before Fajr.</T>
      ) : null}
      <T v="bodySm" color={colors.textMuted}>
        {wake
          ? 'Get up, make wudu, and tap Start when you stand to pray. If you go back to sleep, we’ll check on you in a few minutes.'
          : `Tap Start when you stand to pray, and tap after each pair of rak’ahs. Finish within ${SESSION_EXPIRES_MIN} minutes of your last tap and the night counts.`}
      </T>
      <GoldButton
        label={open ? 'Start Tahajjud' : `Opens after Isha (${fmtTime(ishaTime())})`}
        icon="hands-pray"
        disabled={!open}
        onPress={() => guard(t.startSession)}
      />
      {moons}
      <T v="bodySm" color={colors.textFaint}>This stays between you and Allah. It’s here to help you be honest with yourself.</T>
    </Card>
  );
}

function Tonight({ locked, wake }: { locked: boolean; wake: boolean }) {
  const [i, setI] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const id = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => {
        setI((x) => (x + 1) % MOTIVATION.length);
        Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start();
      });
    }, 8000);
    return () => clearInterval(id);
  }, [fade]);
  const m = MOTIVATION[i];

  return (
    <View style={{ gap: space.md }}>
      <NightCard locked={locked} wake={wake} />

      <Animated.View style={{ opacity: fade }}>
        <Card variant="gold" style={{ gap: 8, minHeight: 150 }}>
          <Row gap={8}>
            <Icon name={m.icon} size={18} color={colors.gold} />
            <T v="labelXs" color={colors.gold}>Why rise tonight</T>
            <View style={{ flex: 1 }} />
            <T v="labelMd" color={colors.textFaint}>{i + 1}/{MOTIVATION.length}</T>
          </Row>
          <T v="quote" color={colors.text}>“{m.text}”</T>
          <T v="labelMd" color={colors.gold}>{m.ref}</T>
        </Card>
      </Animated.View>

      <Card style={{ gap: 8 }}>
        <T v="headlineSm">A simple Tahajjud plan</T>
        {[
          ['bed-clock', 'Sleep early with wudu and the sleeping adhkar'],
          ['alarm', 'Wake in the last third; say the waking du’a'],
          ['water-outline', 'Make wudu: the second knot comes undone'],
          ['human-handsdown', 'Pray 2 rak’ahs at a time, then Witr'],
          ['hands-pray', 'Make du’a: He is asking “who is calling Me?”'],
        ].map(([ic, txt], k) => (
          <Row key={k} gap={10}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(253,230,138,0.12)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={ic as Parameters<typeof Icon>[0]['name']} size={15} color="#FDE68A" />
            </View>
            <T v="bodySm" style={{ flex: 1 }}>{txt}</T>
          </Row>
        ))}
      </Card>
    </View>
  );
}

/* ---------------- Alarms ---------------- */

function AlarmRow({ alarm, locked }: { alarm: TahajjudAlarm; locked: boolean }) {
  const t = useTahajjud();
  const [open, setOpen] = useState(false);
  const sound = ALARM_SOUNDS.find((s) => s.id === alarm.soundId) ?? ALARM_SOUNDS[0];
  const lt = lastThird();
  const fajr = timeToMinutes(NIGHT.fajr);
  const guard = (fn: () => void) => (locked ? openPaywall('tahajjud') : fn());
  const isFajr = alarm.kind === 'fajr';
  const shift = (delta: number) =>
    guard(() => t.updateAlarm(alarm.id, { time: minutesToTime(timeToMinutes(alarm.time) + delta), ...(isFajr && alarm.fajrOffset != null ? { fajrOffset: alarm.fajrOffset + delta } : null) }));
  const fajrAt = (offset: number) => guard(() => t.updateAlarm(alarm.id, { time: minutesToTime(fajr + offset), fajrOffset: offset, label: offset ? `${-offset} min before Fajr` : 'At Fajr' }));

  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: alarm.enabled ? 'rgba(253,230,138,0.45)' : colors.glassStroke, backgroundColor: 'rgba(13,21,39,0.8)', padding: 14, gap: 10 }}>
      <Pressable onPress={() => setOpen((o) => !o)}>
        <Row>
          <View style={{ flex: 1 }}>
            <ClockTime time={alarm.time} v="displayHero" color={alarm.enabled ? '#FDE68A' : colors.textFaint} style={{ fontSize: 34, lineHeight: 40 }} />
            <Row gap={6}>
              <Icon name={isFajr ? 'weather-sunset-up' : 'weather-night'} size={14} color={isFajr ? colors.gold : colors.textMuted} />
              <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }} numberOfLines={1}>{isFajr ? 'Fajr' : 'Tahajjud'} · {alarm.label}{isFajr ? '' : ` · ${sound.title}`}</T>
            </Row>
          </View>
          <Switch value={alarm.enabled} onValueChange={(v) => guard(() => t.updateAlarm(alarm.id, { enabled: v }))} trackColor={{ true: '#CA8A04', false: '#333' }} />
        </Row>
      </Pressable>
      {open ? (
        <View style={{ gap: 10 }}>
          {isFajr ? (
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              <Chip label={`At Fajr ${fmtTime(NIGHT.fajr)}`} active={alarm.fajrOffset === 0} onPress={() => fajrAt(0)} />
              <Chip label="10m before" active={alarm.fajrOffset === -10} onPress={() => fajrAt(-10)} />
              <Chip label="20m before" active={alarm.fajrOffset === -20} onPress={() => fajrAt(-20)} />
            </Row>
          ) : (
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Chip label={`Last third ${fmtTime(lt.start)}`} onPress={() => guard(() => t.updateAlarm(alarm.id, { time: lt.start, label: 'Last third of the night' }))} />
            <Chip label="1h before Fajr" onPress={() => guard(() => t.updateAlarm(alarm.id, { time: minutesToTime(fajr - 60), label: '1 hour before Fajr' }))} />
            <Chip label="30m before Fajr" onPress={() => guard(() => t.updateAlarm(alarm.id, { time: minutesToTime(fajr - 30), label: '30 min before Fajr' }))} />
          </Row>
          )}
          {isFajr && alarm.fajrOffset != null ? <T v="bodySm" color={colors.textFaint}>Moves with Fajr each day.</T> : null}
          <Row gap={8}>
            <GhostButton label="−15" onPress={() => shift(-15)} />
            <GhostButton label="−5" onPress={() => shift(-5)} />
            <GhostButton label="+5" onPress={() => shift(5)} />
            <GhostButton label="+15" onPress={() => shift(15)} />
          </Row>
          <T v="labelXs" color={colors.textMuted}>{isFajr ? 'Ayah on the alarm' : 'Wake-up ayah'}</T>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {ALARM_SOUNDS.map((s) => (
              <Chip key={s.id} label={s.title.split(' ').slice(0, 3).join(' ')} active={s.id === alarm.soundId} onPress={() => guard(() => t.updateAlarm(alarm.id, { soundId: s.id }))} />
            ))}
          </Row>
          <GhostButton label="Delete alarm" icon="trash-can-outline" tone="ember" onPress={() => guard(() => t.removeAlarm(alarm.id))} />
        </View>
      ) : null}
    </View>
  );
}

function Alarms({ locked }: { locked: boolean }) {
  const t = useTahajjud();
  const lt = lastThird();
  const nightCount = t.alarms.filter((a) => a.kind !== 'fajr').length;
  return (
    <View style={{ gap: 10 }}>
      <AlarmSetup locked={locked} />
      <WakeTaskSettings locked={locked} />
      {t.alarms.map((a) => (
        <AlarmRow key={a.id} alarm={a} locked={locked} />
      ))}
      {!t.alarms.some((a) => a.kind === 'fajr') ? (
        <GhostButton
          label={`Add Fajr alarm (${fmtTime(NIGHT.fajr)})`}
          icon="weather-sunset-up"
          onPress={() => (locked ? openPaywall('tahajjud') : t.addAlarm({ label: 'At Fajr', time: NIGHT.fajr, soundId: t.defaultSound, kind: 'fajr', fajrOffset: 0 }))}
        />
      ) : null}
      {t.alarms.length < 6 ? (
        <GoldButton
          label="Add Tahajjud alarm"
          icon="alarm-plus"
          onPress={() =>
            locked
              ? openPaywall('tahajjud')
              : t.addAlarm({ label: nightCount ? 'Backup alarm' : 'Last third of the night', time: nightCount ? minutesToTime(timeToMinutes(lt.start) + 15 * nightCount) : lt.start, soundId: t.defaultSound })
          }
        />
      ) : null}
      <T v="bodySm" color={colors.textFaint}>
        {t.canSchedule
          ? 'Alarms repeat every night. To keep your streak, press Start Tahajjud on the alarm (or open Tahajjud Station) when you stand to pray. Add a backup 10–15 minutes later so you don’t sleep through. A Fajr alarm follows Fajr as it moves through the year.'
          : 'On the web preview alarms are saved only; on the phone they ring as daily notifications.'}
      </T>
    </View>
  );
}

/* ---------------- Sounds ---------------- */

type SoundTab = 'ayah' | 'tone';
const SOUND_TABS: { id: SoundTab; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'ayah', label: 'Ayah', icon: 'book-open-variant' },
  { id: 'tone', label: 'Sound', icon: 'bell-ring-outline' },
];

function Sounds({ locked }: { locked: boolean }) {
  const t = useTahajjud();
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [playing, setPlaying] = useState<string | null>(null);
  const queue = useRef<(number | { uri: string })[]>([]);
  const [sub, setSub] = useState<SoundTab>('ayah');
  const voice = WAKE_VOICES.find((v) => v.id === (t.style.voice ?? 'ar')) ?? WAKE_VOICES[0];

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    return () => player.pause();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // A streamed language plays one ayah after another.
  useEffect(() => {
    if (!status.didJustFinish) return;
    const next = queue.current.shift();
    if (next === undefined) return setPlaying(null);
    player.replace(next);
    player.volume = 1;
    player.play();
  }, [status.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps

  // The recitation starts softly and settles at full volume over a few seconds.
  const fade = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopFade = () => {
    if (fade.current) clearInterval(fade.current);
    fade.current = null;
  };
  useEffect(() => stopFade, []);
  const fadeIn = () => {
    stopFade();
    const started = Date.now();
    player.volume = FADE_FROM;
    fade.current = setInterval(() => {
      const k = Math.min(1, (Date.now() - started) / FADE_MS);
      player.volume = FADE_FROM + (1 - FADE_FROM) * k * k;
      if (k >= 1) stopFade();
    }, 100);
  };

  // Clips are bundled in the app, so they start at once and play through without pauses.
  const pickVoice = (id: string) => {
    if (locked) return openPaywall('tahajjud');
    stopFade();
    queue.current = [];
    player.pause();
    setPlaying(null);
    t.setStyle({ voice: id, tone: AYAH_TONE });
  };

  // Arabic plays the recitation; Urdu/English play the saved translation; other languages stream ayah by ayah.
  const clipsFor = (s: (typeof ALARM_SOUNDS)[number]): (number | { uri: string })[] => {
    if (voice.id === 'ar') return [s.clip];
    if (voice.bundled) return [WAKE_VOICE_CLIPS[s.id][voice.bundled]];
    const [surah, from, to] = s.ref;
    return Array.from({ length: to - from + 1 }, (_, k) => ({ uri: ayahAudioUrl(voice.id, globalAyahNumber(surah, from + k)) }));
  };
  const preview = (s: (typeof ALARM_SOUNDS)[number]) => {
    const id = s.id;
    if (playing === id) {
      stopFade();
      queue.current = [];
      player.pause();
      setPlaying(null);
      return;
    }
    const [first, ...rest] = clipsFor(s);
    queue.current = rest;
    player.replace(first);
    player.seekTo(0).catch(() => {});
    fadeIn();
    player.play();
    setPlaying(id);
  };

  const ayah = ALARM_SOUNDS.find((s) => s.id === t.defaultSound) ?? ALARM_SOUNDS[0];
  const meaning = meaningFor(voice.id);
  const lang = voice.bundled === 'ur' ? 'Urdu' : voice.bundled === 'en' ? 'English' : 'Arabic';
  const tone = t.style.tone === AYAH_TONE ? `the ayah in ${lang}` : t.style.tone === 'custom' ? 'your own sound' : (ALARM_TONES.find((x) => x.id === t.style.tone)?.title ?? 'Gentle chime');
  const summary = `Rings with ${tone.charAt(0).toLowerCase()}${tone.slice(1)} · ${ayah.note.split(' · ')[0]}`;

  return (
    <View style={{ gap: 10 }}>
      <AlarmRingSettings locked={locked} summary={summary} />
      <View style={{ flexDirection: 'row', padding: 4, borderRadius: radius.full, backgroundColor: 'rgba(13,21,39,0.8)', borderWidth: 1, borderColor: colors.glassStroke }}>
        {SOUND_TABS.map((x) => {
          const on = sub === x.id;
          return (
            <Pressable key={x.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setSub(x.id)} style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: radius.full, backgroundColor: on ? 'rgba(253,230,138,0.14)' : 'transparent' }}>
              <Icon name={x.icon} size={16} color={on ? '#FDE68A' : colors.textMuted} />
              <T v="labelMd" color={on ? '#FDE68A' : colors.textMuted}>{x.label}</T>
            </Pressable>
          );
        })}
      </View>

      {sub === 'tone' ? (
        <AlarmTones locked={locked} />
      ) : (
        <View style={{ gap: 8 }}>
          <T v="labelXs" color={colors.textMuted}>Listen in</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {WAKE_VOICES.map((v) => (
              <Chip key={v.id} label={v.label} active={voice.id === v.id} onPress={() => pickVoice(v.id)} />
            ))}
          </ScrollView>
          {ALARM_SOUNDS.map((s, k) => {
            const chosen = t.defaultSound === s.id;
            const isPlaying = playing === s.id;
            return (
              <Pressable
                key={s.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: chosen }}
                onPress={() => {
                  if (locked) return openPaywall('tahajjud');
                  t.setDefaultSound(s.id, t.style.tone === AYAH_TONE ? undefined : { tone: AYAH_TONE });
                }}
                style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: chosen ? 'rgba(253,230,138,0.55)' : colors.glassStroke, backgroundColor: chosen ? 'rgba(253,230,138,0.08)' : 'rgba(13,21,39,0.8)', padding: 12, gap: 6 }}
              >
                <Row gap={12}>
                  <Pressable accessibilityRole="button" accessibilityLabel={isPlaying ? `Stop ${s.title}` : `Play ${s.title}`} onPress={() => preview(s)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: isPlaying ? '#FDE68A' : 'rgba(253,230,138,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={isPlaying ? 'stop' : 'play'} size={20} color={isPlaying ? '#0B1120' : '#FDE68A'} />
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Row gap={6}>
                      <T v="bodyMd" style={{ fontFamily: fonts.semibold, flexShrink: 1 }} numberOfLines={1}>{s.title}</T>
                      {k === 0 ? <Icon name="fire" size={14} color={colors.gold} /> : null}
                    </Row>
                    <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{s.note.split(' · ')[0]}</T>
                  </View>
                  <Icon name={chosen ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={chosen ? '#FDE68A' : colors.textFaint} />
                </Row>
                <T v="arabic" color="#FDE68A" style={{ fontSize: 18, lineHeight: 28, textAlign: 'right' }}>{s.ar}</T>
                {chosen && meaning !== 'off' ? (
                  <T v="bodySm" color={colors.textMuted} style={meaning === 'ur' ? { writingDirection: 'rtl', textAlign: 'right', fontSize: 16, lineHeight: 28 } : undefined}>
                    {WAKE_MEANING[s.id]?.[meaning]}
                  </T>
                ) : null}
              </Pressable>
            );
          })}
          <T v="bodySm" color={colors.textFaint}>
            {voice.id === 'ar'
              ? 'Recited by Mishary Alafasy. The ayah you choose is shown on the alarm screen.'
              : voice.bundled
                ? `Plays the ${voice.bundled === 'ur' ? 'Urdu' : 'English'} translation (${voice.bundled === 'ur' ? 'Shamshad Ali Khan' : 'Ibrahim Walk'}), saved in the app. The alarm screen shows the Arabic with its ${voice.bundled === 'ur' ? 'Urdu (Junagarhi, QuranEnc.com)' : 'English (Pickthall)'} meaning.`
                : 'This language streams, so it needs internet. The alarm screen shows the Arabic with its English meaning.'}
          </T>
        </View>
      )}
    </View>
  );
}

/* ---------------- Community ---------------- */

function Community() {
  const real = useCommunityStats();
  const friendLine = (f: FriendNight) =>
    f.state === 'awake' ? 'Awake now' : f.state === 'prayed' ? 'Prayed Tahajjud tonight' : f.alarmTime ? `Alarm set for ${fmtTime(f.alarmTime)}` : 'Alarm set for tonight';
  if (!real) {
    return (
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="cloud-off-outline" size={22} color={colors.textMuted} />
        <T v="bodySm" color={colors.textMuted} style={{ flex: 1 }}>Can’t reach the Ummah right now. This fills in by itself once you’re online.</T>
      </Card>
    );
  }
  const cities = real.cities.map((c) => ({
    key: `${c.city}|${c.country ?? ''}`,
    city: c.city,
    label: c.awake > 0 ? `${c.awake.toLocaleString()} awake` : `${c.alarms.toLocaleString()} ${c.alarms === 1 ? 'alarm' : 'alarms'} set`,
  }));
  return (
    <View style={{ gap: 10 }}>
      <Row gap={10}>
        <Card style={{ flex: 1, gap: 4 }}>
          <Row gap={6}>
            <PulseDot color={colors.emeraldBright} />
            <T v="labelXs" color={colors.emeraldBright}>Awake now</T>
          </Row>
          <CountUp to={real.awakeNow} color={colors.emeraldBright} />
          <T v="bodySm" color={colors.textMuted}>{real.awakeNow ? 'praying Tahajjud' : 'Be the first to rise'}</T>
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <Row gap={6}>
            <Icon name="alarm" size={14} color="#FDE68A" />
            <T v="labelXs" color="#FDE68A">Alarms tonight</T>
          </Row>
          <CountUp to={real.alarmsTonight} color="#FDE68A" />
          <T v="bodySm" color={colors.textMuted}>{real.alarmsTonight ? 'set across the Ummah' : 'None yet. Set yours'}</T>
        </Card>
      </Row>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="moon-waning-crescent" size={26} color="#FDE68A" />
        <View style={{ flex: 1 }}>
          <CountUp to={real.prayedLastNight} size={22} />
          <T v="bodySm" color={colors.textMuted}>{real.prayedLastNight ? 'prayed Tahajjud last night' : 'Nobody has logged Tahajjud for last night yet'}</T>
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <T v="headlineSm">Friends awake tonight</T>
        {real.friends.length ? (
          real.friends.map((f) => (
            <Row key={f.id} gap={10}>
              <Avatar id={f.id} name={f.name} uri={f.avatarUrl} size={36} ring="#FDE68A" />
              <View style={{ flex: 1 }}>
                <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{f.name}</T>
                <T v="bodySm" color={colors.textMuted}>{friendLine(f)}</T>
              </View>
              {f.state === 'awake' ? <PulseDot color={colors.emeraldBright} /> : <Icon name={f.state === 'prayed' ? 'check-circle' : 'alarm'} size={18} color={f.state === 'prayed' ? colors.emeraldBright : '#FDE68A'} />}
            </Row>
          ))
        ) : (
          <T v="bodySm" color={colors.textMuted}>None of your friends has a Tahajjud alarm set yet. Set yours and invite them to wake up with you.</T>
        )}
      </Card>

      <Card style={{ gap: 8 }}>
        <T v="headlineSm">Most awake cities</T>
        {cities.length ? (
          cities.map((c) => (
            <Row key={c.key} style={{ justifyContent: 'space-between' }}>
              <T v="bodyMd">{c.city}</T>
              <T v="labelMd" color={colors.emeraldBright}>{c.label}</T>
            </Row>
          ))
        ) : (
          <T v="bodySm" color={colors.textMuted}>No cities yet tonight. Yours shows here once you set an alarm.</T>
        )}
      </Card>
    </View>
  );
}

/* ---------------- Screen ---------------- */

export default function TahajjudScreen() {
  const { hasAccess } = useEntitlement();
  const locked = !hasAccess('tahajjud');
  const insets = useSafeAreaInsets();
  const now = useNow();
  const tabParam = useLocalSearchParams<{ tab?: string }>().tab;
  const [tab, setTab] = useState<Tab>(TABS.some((x) => x.id === tabParam) ? (tabParam as Tab) : 'tonight');
  const testOn = useTestMode((x) => x.on);
  const testMode = __DEV__ && testOn;
  // Opened from the alarm or an "Are you up?" nudge.
  const wake = useLocalSearchParams<{ wake?: string }>().wake === '1';
  const lt = useMemo(() => lastThird(), []);

  // Countdown to the start of the last third (or to Fajr if we're inside it).
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const thirdStart = timeToMinutes(lt.start);
  const fajr = timeToMinutes(NIGHT.fajr);
  const inLastThird = thirdStart < fajr ? nowMin >= thirdStart && nowMin < fajr : nowMin >= thirdStart || nowMin < fajr;
  const target = new Date(now);
  target.setHours(Math.floor((inLastThird ? fajr : thirdStart) / 60), (inLastThird ? fajr : thirdStart) % 60, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  const diff = Math.floor((target.getTime() - now.getTime()) / 1000);
  const countdown = `${pad(Math.floor(diff / 3600))}:${pad(Math.floor((diff % 3600) / 60))}:${pad(diff % 60)}`;

  return (
    <View style={{ flex: 1, backgroundColor: '#05070F' }}>
      <LinearGradient colors={['#1E1B4B', '#0B1028', '#05070F']} style={{ position: 'absolute', inset: 0 }} />
      <Stars count={40} />
      <Screen transparent>
        <AppHeader back subtitle="Tahajjud Station" right={<Pill label="Tariq+" tone="gold" icon={locked ? 'lock' : 'star-four-points'} />} />

        {/* Hero */}
        <Row gap={14}>
          <Moon />
          <View style={{ flex: 1, gap: 2 }}>
            <T v="labelXs" color="#FDE68A">{inLastThird ? 'The last third has begun' : `Last third begins ${fmtTime(lt.start)}`}</T>
            <T v="displayHero" color="#FDE68A" style={{ fontSize: 34, lineHeight: 40, fontVariant: ['tabular-nums'] }}>{countdown}</T>
            <T v="bodySm" color={colors.textMuted}>{inLastThird ? `Your Lord is calling · until Fajr ${fmtTime(NIGHT.fajr)}` : `until the descent · Fajr ${fmtTime(NIGHT.fajr)}`}</T>
          </View>
        </Row>

        {/* TEMPORARY test button (Profile → Test mode). */}
        {testMode ? <AlarmTestCard /> : null}
        <ReminderTestCard
          reminders={[
            { label: 'Are you up?', icon: 'weather-night', title: 'Are you up for Tahajjud? 🌙', body: 'Tap here and press Start Tahajjud to keep your streak. Your Lord is calling in the last third.', route: '/tahajjud?wake=1' },
            { label: 'Are you done?', icon: 'hands-pray', title: 'Are you done praying? 🤲', body: 'Tap here and press Finish to count tonight for your streak.', route: '/tahajjud' },
            { label: 'Last call', icon: 'timer-sand', title: 'Last call: 5 minutes to confirm', body: 'Tap here and press Finish, or tonight won’t count and your streak will reset.', route: '/tahajjud' },
          ]}
        />

        {/* Tabs */}
        <Row gap={6}>
          {TABS.map((x) => {
            const active = x.id === tab;
            return (
              <Pressable key={x.id} onPress={() => setTab(x.id)} style={{ flex: 1 }}>
                <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: radius.md, backgroundColor: active ? 'rgba(253,230,138,0.15)' : 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: active ? 'rgba(253,230,138,0.5)' : colors.glassStroke }}>
                  <Icon name={x.icon} size={18} color={active ? '#FDE68A' : colors.textMuted} />
                  <T v="labelMd" color={active ? '#FDE68A' : colors.textMuted}>{x.label}</T>
                </View>
              </Pressable>
            );
          })}
        </Row>

        <View style={{ opacity: locked && tab !== 'tonight' ? 0.55 : 1 }}>
          {tab === 'tonight' ? <Tonight locked={locked} wake={wake} /> : tab === 'alarms' ? <Alarms locked={locked} /> : tab === 'sounds' ? <Sounds locked={locked} /> : <Community />}
          {locked && tab !== 'tonight' ? <BlurView intensity={14} tint="dark" style={{ position: 'absolute', left: -6, right: -6, top: 90, bottom: 0, borderRadius: radius.lg }} /> : null}
        </View>
        {locked ? <View style={{ height: 130 }} /> : null}
      </Screen>

      {locked ? (
        <View style={{ position: 'absolute', left: space.margin, right: space.margin, bottom: insets.bottom + 12 }}>
          <Card variant="gold" style={{ gap: 10, backgroundColor: 'rgba(16,20,45,0.97)' }}>
            <Row gap={10}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="lock" size={20} color={colors.gold} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="headlineSm">Unlock Tahajjud Station</T>
                <T v="bodySm" color={colors.textMuted}>Multiple alarms, Quran wake-up ayat, streaks and the Ummah awake with you.</T>
              </View>
            </Row>
            <GoldButton label="See Tariq+" icon="star-four-points" onPress={() => openPaywall('tahajjud')} />
          </Card>
        </View>
      ) : null}
    </View>
  );
}
