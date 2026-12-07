// Tariq+ · Tahajjud Station: last-third countdown, multiple Tahajjud alarms
// with Quran-ayah sounds, night streak, motivation, and the community awake
// tonight (sample numbers until a backend exists). Free users see a locked preview.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmSetup, AlarmTestCard, AlarmTones } from '@/components/AlarmParts';
import { useTestMode } from '@/data/testMode';
import { Stars } from '@/components/Ambient';
import { Avatar } from '@/components/Avatar';
import { AppHeader, Card, Chip, GhostButton, GoldButton, Icon, IconButton, Pill, Row, Screen, T } from '@/components/ui';
import { useDevotion } from '@/data/DevotionContext';
import { useSocial } from '@/data/social';
import { ALARM_SOUNDS, COMMUNITY_SAMPLE, MOTIVATION, NIGHT, lastThird, minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { ISHA_TIME, MIN_SESSION_MIN, SESSION_EXPIRES_MIN, inNightWindow, sessionExpiresAt, useTahajjud, type TahajjudAlarm } from '@/data/TahajjudContext';
import { ayahSource } from '@/lib/recitation';
import { useEntitlement } from '@/premium/entitlement';
import { TRIAL_DAYS } from '@/premium/features';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';

type Tab = 'tonight' | 'alarms' | 'sounds' | 'community';
const TABS: { id: Tab; label: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'tonight', label: 'Tonight', icon: 'weather-night' },
  { id: 'alarms', label: 'Alarms', icon: 'alarm' },
  { id: 'sounds', label: 'Sounds', icon: 'music-note-outline' },
  { id: 'community', label: 'Ummah', icon: 'account-group-outline' },
];
const pad = (n: number) => String(n).padStart(2, '0');
/** Gentle wake: start at 5% volume and rise to full over 15 seconds. */
const FADE_FROM = 0.05;
const FADE_MS = 15_000;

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
        label={open ? 'Start Tahajjud' : `Opens after Isha (${ISHA_TIME})`}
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
  const shift = (delta: number) => guard(() => t.updateAlarm(alarm.id, { time: minutesToTime(timeToMinutes(alarm.time) + delta) }));

  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: alarm.enabled ? 'rgba(253,230,138,0.45)' : colors.glassStroke, backgroundColor: 'rgba(13,21,39,0.8)', padding: 14, gap: 10 }}>
      <Pressable onPress={() => setOpen((o) => !o)}>
        <Row>
          <View style={{ flex: 1 }}>
            <T v="displayHero" color={alarm.enabled ? '#FDE68A' : colors.textFaint} style={{ fontSize: 34, lineHeight: 40, fontVariant: ['tabular-nums'] }}>{alarm.time}</T>
            <T v="bodySm" color={colors.textMuted}>{alarm.label} · {sound.title}</T>
          </View>
          <Switch value={alarm.enabled} onValueChange={(v) => guard(() => t.updateAlarm(alarm.id, { enabled: v }))} trackColor={{ true: '#CA8A04', false: '#333' }} />
        </Row>
      </Pressable>
      {open ? (
        <View style={{ gap: 10 }}>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Chip label={`Last third ${lt.start}`} onPress={() => guard(() => t.updateAlarm(alarm.id, { time: lt.start, label: 'Last third of the night' }))} />
            <Chip label="1h before Fajr" onPress={() => guard(() => t.updateAlarm(alarm.id, { time: minutesToTime(fajr - 60), label: '1 hour before Fajr' }))} />
            <Chip label="30m before Fajr" onPress={() => guard(() => t.updateAlarm(alarm.id, { time: minutesToTime(fajr - 30), label: '30 min before Fajr' }))} />
          </Row>
          <Row gap={8}>
            <GhostButton label="−15" onPress={() => shift(-15)} />
            <GhostButton label="−5" onPress={() => shift(-5)} />
            <GhostButton label="+5" onPress={() => shift(5)} />
            <GhostButton label="+15" onPress={() => shift(15)} />
          </Row>
          <T v="labelXs" color={colors.textMuted}>Wake-up ayah</T>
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
  return (
    <View style={{ gap: 10 }}>
      <AlarmSetup locked={locked} />
      {t.alarms.map((a) => (
        <AlarmRow key={a.id} alarm={a} locked={locked} />
      ))}
      {t.alarms.length < 5 ? (
        <GoldButton
          label="Add Tahajjud alarm"
          icon="alarm-plus"
          onPress={() =>
            locked
              ? openPaywall('tahajjud')
              : t.addAlarm({ label: t.alarms.length ? 'Backup alarm' : 'Last third of the night', time: t.alarms.length ? minutesToTime(timeToMinutes(lt.start) + 15 * t.alarms.length) : lt.start, soundId: t.defaultSound })
          }
        />
      ) : null}
      <T v="bodySm" color={colors.textFaint}>
        {t.canSchedule
          ? 'Alarms repeat every night. To keep your streak, press Start Tahajjud on the alarm (or open Tahajjud Station) when you stand to pray. Add a backup 10–15 minutes later so you don’t sleep through.'
          : 'On the web preview alarms are saved only; on the phone they ring as daily notifications.'}
      </T>
    </View>
  );
}

/* ---------------- Sounds ---------------- */

function Sounds({ locked }: { locked: boolean }) {
  const t = useTahajjud();
  const d = useDevotion();
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [playing, setPlaying] = useState<{ id: string; queue: [number, number][]; pos: number } | null>(null);
  const bars = useRef(ALARM_SOUNDS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    Animated.stagger(90, bars.map((b, k) => Animated.timing(b, { toValue: ALARM_SOUNDS[k].popularity, duration: 900, useNativeDriver: false }))).start();
    return () => player.pause();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!status.didJustFinish || !playing) return;
    const next = playing.pos + 1;
    if (next < playing.queue.length) {
      const [s, a] = playing.queue[next];
      player.replace({ uri: ayahSource(d.reciter, s, a) });
      player.play();
      setPlaying({ ...playing, pos: next });
    } else setPlaying(null);
  }, [status.didJustFinish]); // eslint-disable-line react-hooks/exhaustive-deps

  // Previews fade in from a whisper to full volume, the way a gentle alarm should wake you.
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
      player.volume = FADE_FROM + (1 - FADE_FROM) * k * k; // eases in, like a rising voice
      if (k >= 1) stopFade();
    }, 200);
  };

  const preview = (id: string, ref: [number, number, number]) => {
    if (playing?.id === id) {
      stopFade();
      player.pause();
      setPlaying(null);
      return;
    }
    const queue: [number, number][] = Array.from({ length: ref[2] - ref[1] + 1 }, (_, k) => [ref[0], ref[1] + k]);
    player.replace({ uri: ayahSource(d.reciter, queue[0][0], queue[0][1]) });
    fadeIn();
    player.play();
    setPlaying({ id, queue, pos: 0 });
  };

  return (
    <View style={{ gap: 10 }}>
      <AlarmTones locked={locked} />
      <View style={{ gap: 2, marginTop: 6 }}>
        <T v="headlineSm">Wake-up ayah</T>
        <T v="bodySm" color={colors.textMuted}>Shown on the alarm screen when it rings. Tap play to listen to the recitation.</T>
      </View>
      {ALARM_SOUNDS.map((s, k) => {
        const isDefault = t.defaultSound === s.id;
        const isPlaying = playing?.id === s.id;
        return (
          <View key={s.id} style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: isDefault ? 'rgba(253,230,138,0.5)' : colors.glassStroke, backgroundColor: 'rgba(13,21,39,0.8)', padding: 12, gap: 8 }}>
            <Row gap={12}>
              <Pressable onPress={() => preview(s.id, s.ref)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: isPlaying ? '#FDE68A' : 'rgba(253,230,138,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={isPlaying ? 'stop' : 'play'} size={22} color={isPlaying ? '#0B1120' : '#FDE68A'} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{s.title}</T>
                <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{s.note}</T>
              </View>
              {k === 0 ? <Pill label="Most used" tone="gold" icon="fire" /> : null}
            </Row>
            <T v="arabic" color="#FDE68A" style={{ fontSize: 20, lineHeight: 30, textAlign: 'right' }}>{s.ar}</T>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
              <Animated.View style={{ height: '100%', borderRadius: 3, backgroundColor: '#CA8A04', width: bars[k].interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
            </View>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="labelMd" color={colors.textFaint}>{Math.round(s.popularity * 100)}% of Tahajjud alarms*</T>
              <Pressable onPress={() => (locked ? openPaywall('tahajjud') : t.setDefaultSound(s.id))}>
                <T v="labelMd" color={isDefault ? colors.emeraldBright : colors.gold}>{isDefault ? '✓ Default' : 'Use as default'}</T>
              </Pressable>
            </Row>
          </View>
        );
      })}
      <T v="bodySm" color={colors.textFaint}>Previews start quietly and rise to full volume over 15 seconds. *Sample popularity until live usage data is connected. Previews stream from the recitation server.</T>
    </View>
  );
}

/* ---------------- Community ---------------- */

function Community() {
  const { people } = useSocial();
  // SAMPLE night statuses until friends' live Tahajjud check-ins come from the backend.
  const NIGHT_STATUS: Record<string, string> = {
    zayd: 'Awake · 4 rak’ahs so far',
    maryam: 'Making du’a in the last third',
    khadija: 'Tahajjud streak: 21 nights',
  };
  const awakeFriends = people.filter((p) => NIGHT_STATUS[p.id]).map((p) => ({ ...p, status: NIGHT_STATUS[p.id] }));
  return (
    <View style={{ gap: 10 }}>
      <Row gap={10}>
        <Card style={{ flex: 1, gap: 4 }}>
          <Row gap={6}>
            <PulseDot color={colors.emeraldBright} />
            <T v="labelXs" color={colors.emeraldBright}>Awake now</T>
          </Row>
          <CountUp to={COMMUNITY_SAMPLE.awakeNow} color={colors.emeraldBright} />
          <T v="bodySm" color={colors.textMuted}>praying Tahajjud</T>
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <Row gap={6}>
            <Icon name="alarm" size={14} color="#FDE68A" />
            <T v="labelXs" color="#FDE68A">Alarms tonight</T>
          </Row>
          <CountUp to={COMMUNITY_SAMPLE.alarmsTonight} color="#FDE68A" />
          <T v="bodySm" color={colors.textMuted}>set across the Ummah</T>
        </Card>
      </Row>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon name="moon-waning-crescent" size={26} color="#FDE68A" />
        <View style={{ flex: 1 }}>
          <CountUp to={COMMUNITY_SAMPLE.prayedLastNight} size={22} />
          <T v="bodySm" color={colors.textMuted}>prayed Tahajjud last night</T>
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <T v="headlineSm">Friends awake tonight</T>
        {awakeFriends.map((p) => (
          <Row key={p.id} gap={10}>
            <Avatar name={p.name} size={36} ring="#FDE68A" />
            <View style={{ flex: 1 }}>
              <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{p.name}</T>
              <T v="bodySm" color={colors.textMuted}>{p.status}</T>
            </View>
            <PulseDot color={colors.emeraldBright} />
          </Row>
        ))}
      </Card>

      <Card style={{ gap: 8 }}>
        <T v="headlineSm">Most awake cities</T>
        {COMMUNITY_SAMPLE.topCities.map((c) => (
          <Row key={c.city} style={{ justifyContent: 'space-between' }}>
            <T v="bodyMd">{c.city}</T>
            <T v="labelMd" color={colors.emeraldBright}>{c.awake} awake</T>
          </Row>
        ))}
      </Card>
      <T v="bodySm" color={colors.textFaint}>Sample numbers: these go live once the community backend is connected.</T>
    </View>
  );
}

/* ---------------- Screen ---------------- */

export default function TahajjudScreen() {
  const { hasAccess } = useEntitlement();
  const locked = !hasAccess('tahajjud');
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [tab, setTab] = useState<Tab>('tonight');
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
            <T v="labelXs" color="#FDE68A">{inLastThird ? 'The last third has begun' : `Last third begins ${lt.start}`}</T>
            <T v="displayHero" color="#FDE68A" style={{ fontSize: 34, lineHeight: 40, fontVariant: ['tabular-nums'] }}>{countdown}</T>
            <T v="bodySm" color={colors.textMuted}>{inLastThird ? `Your Lord is calling · until Fajr ${NIGHT.fajr}` : `until the descent · Fajr ${NIGHT.fajr}`}</T>
          </View>
        </Row>

        {/* TEMPORARY test button (Profile → Test mode). */}
        {testMode ? <AlarmTestCard /> : null}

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
            <GoldButton label={`Start ${TRIAL_DAYS}-day free trial`} icon="star-four-points" onPress={() => openPaywall('tahajjud')} />
          </Card>
        </View>
      ) : null}
    </View>
  );
}
