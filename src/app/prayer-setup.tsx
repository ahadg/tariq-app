// Prayer setup: a short, step-by-step walk through everything prayer needs, shown
// the first time the Prayer tab opens (and again from Prayer settings).
// Every choice writes straight into the settings the app already uses:
// place, calculation method, Asr and the Adhan (prayerSettings), and the Fajr
// and Tahajjud alarms with their wake-up task (TahajjudContext).
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Easing, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRAYER_ICONS } from '@/components/PrayerRow';
import { Chip, ClockTime, GhostButton, GoldButton, Icon, type IconName, Row, T } from '@/components/ui';
import { WakeTaskSettings } from '@/components/WakeTaskSettings';
import { PRAYERS } from '@/data/mock';
import { regionalDefaults } from '@/data/places';
import { usePrayerSetup } from '@/data/prayerSetup';
import { ADHAN_STYLES, ADHAN_VOICES, askPrayerAlertPermission, currentPlace, styleById, timesFor, usePrayerSettings, type AdhanStyleId, type PrayerId } from '@/data/prayerSettings';
import { taskOn, useTahajjud } from '@/data/TahajjudContext';
import { lastThird, minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { taskTitle, levelSummary } from '@/data/wakeTasks';
import { canUseGps, detectPlace } from '@/lib/locate';
import { methodById } from '@/lib/prayerCalc';
import { useEntitlement } from '@/premium/entitlement';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { ALERT_OPTIONS, MethodSheet, PlaceSheet, Segmented, Stepper } from './prayer-settings';
import { fmtTime, useClockFormat } from '@/lib/timeFormat';

type Step = 'welcome' | 'place' | 'method' | 'adjust' | 'adhan' | 'alarms' | 'wake' | 'done';
const STEPS: Step[] = ['welcome', 'place', 'method', 'adjust', 'adhan', 'alarms', 'wake', 'done'];
const COUNTED: Step[] = STEPS.filter((s) => s !== 'welcome' && s !== 'done');
const FAJR_OFFSETS = [0, -10, -20, -30];

const HEADS: Record<Step, { eyebrow: string; title: string; sub: string }> = {
  welcome: { eyebrow: 'Prayer', title: 'Let’s set up your prayers', sub: 'A minute now, and your prayer times, Adhan and Fajr alarm are right for where you live.' },
  place: { eyebrow: 'Where you pray', title: 'Your location', sub: 'Prayer times follow the sun where you are. Your location stays on your phone.' },
  method: { eyebrow: 'Calculation', title: 'How times are worked out', sub: 'We picked what is usual where you live. Use what your local masjid follows.' },
  adjust: { eyebrow: 'Match your masjid', title: 'Adjust the times', sub: 'If your masjid’s timetable is a minute or two different, move each time to match. Leave them at 0 if they already look right.' },
  adhan: { eyebrow: 'At prayer time', title: 'Adhan and alerts', sub: 'Choose the Adhan for each prayer, and the voice you’d like to hear.' },
  alarms: { eyebrow: 'Waking up', title: 'Fajr and Tahajjud alarms', sub: 'A real alarm, over the lock screen, so you don’t sleep through.' },
  wake: { eyebrow: 'Truly awake', title: 'A wake-up task', sub: 'Optional: the alarm only stops once you finish a small task, like typing a dua or shaking the phone.' },
  done: { eyebrow: 'All set', title: 'Your prayers are ready', sub: 'Tap any line to change it. Everything is also in Prayer settings.' },
};

function Line({ icon, label, value, onPress }: { icon: IconName; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStroke, backgroundColor: pressed ? colors.goldSoft : colors.glass1 })}>
      <Icon name={icon} size={20} color={colors.gold} />
      <View style={{ flex: 1 }}>
        <T v="labelXs" color={colors.textMuted}>{label}</T>
        <T v="bodyMd" numberOfLines={2}>{value}</T>
      </View>
      <Icon name="chevron-right" size={18} color={colors.textFaint} />
    </Pressable>
  );
}

function Panel({ children, tone = 'glass' }: { children: ReactNode; tone?: 'glass' | 'gold' | 'emerald' }) {
  const border = tone === 'gold' ? colors.goldStroke : tone === 'emerald' ? colors.emeraldStroke : colors.glassStroke;
  return <View style={{ gap: 12, padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: border, backgroundColor: tone === 'glass' ? colors.glass1 : colors.glass2 }}>{children}</View>;
}

/** Today's five prayer times with the current settings. */
function TodayTimes() {
  const s = usePrayerSettings();
  useClockFormat((c) => c.h12); // show the new format straight away
  const today = useMemo(() => timesFor(new Date(), s), [s]);
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      {PRAYERS.map((p) => (
        <View key={p.id} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
          <Icon name={PRAYER_ICONS[p.id]} size={18} color={colors.gold} />
          <T v="labelMd" color={colors.textMuted}>{p.name}</T>
          <ClockTime minutes={today[p.id]} v="bodyMd" style={{ fontFamily: fonts.semibold }} />
        </View>
      ))}
    </Row>
  );
}

/* ---------- Alarms step ---------- */

function AlarmToggle({ icon, title, sub, value, onChange, locked, children }: { icon: IconName; title: string; sub: string; value: boolean; onChange: (v: boolean) => void; locked: boolean; children?: ReactNode }) {
  return (
    <Panel tone={value ? 'gold' : 'glass'}>
      <Row gap={12}>
        <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: value ? colors.gold : colors.glassStroke }}>
          <Icon name={icon} size={22} color={value ? colors.onGold : colors.textMuted} />
        </View>
        <View style={{ flex: 1 }}>
          <Row gap={6}>
            <T v="headlineSm" style={{ fontSize: 16 }}>{title}</T>
            {locked ? <Icon name="lock" size={14} color={colors.gold} /> : null}
          </Row>
          <T v="bodySm" color={colors.textMuted}>{sub}</T>
        </View>
        <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: '#CA8A04', false: '#333' }} />
      </Row>
      {value ? children : null}
    </Panel>
  );
}

function AlarmsStep({ locked }: { locked: boolean }) {
  const t = useTahajjud();
  const fajrTime = PRAYERS.find((p) => p.id === 'fajr')!.time;
  const fajrMin = timeToMinutes(fajrTime);
  const fajrAlarm = t.alarms.find((a) => a.kind === 'fajr');
  const night = t.alarms.find((a) => a.kind !== 'fajr');
  const lt = lastThird();
  const guard = (fn: () => void) => (locked ? openPaywall('tahajjud') : fn());
  const offset = fajrAlarm?.fajrOffset ?? 0;

  const setFajr = (on: boolean) =>
    guard(() => {
      if (fajrAlarm) t.updateAlarm(fajrAlarm.id, { enabled: on });
      else if (on) t.addAlarm({ label: 'At Fajr', time: fajrTime, soundId: t.defaultSound, kind: 'fajr', fajrOffset: 0 });
    });
  const setFajrOffset = (o: number) =>
    guard(() => fajrAlarm && t.updateAlarm(fajrAlarm.id, { time: minutesToTime(fajrMin + o), fajrOffset: o, label: o ? `${-o} min before Fajr` : 'At Fajr' }));
  const setNight = (on: boolean) =>
    guard(() => {
      if (night) t.updateAlarm(night.id, { enabled: on });
      else if (on) t.addAlarm({ label: 'Last third of the night', time: lt.start, soundId: t.defaultSound });
    });

  return (
    <View style={{ gap: 10 }}>
      <AlarmToggle icon="weather-sunset-up" title="Fajr alarm" sub={fajrAlarm?.enabled ? `Every day at ${fmtTime(fajrAlarm.time)}, moving with Fajr` : `Wakes you for Fajr (${fmtTime(fajrTime)} today)`} value={!!fajrAlarm?.enabled} onChange={setFajr} locked={locked}>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {FAJR_OFFSETS.map((o) => (
            <Chip key={o} label={o ? `${-o} min before` : 'At Fajr'} active={offset === o} onPress={() => setFajrOffset(o)} />
          ))}
        </Row>
      </AlarmToggle>
      <AlarmToggle icon="weather-night" title="Tahajjud alarm" sub={night?.enabled ? `Every night at ${fmtTime(night.time)}` : `The last third of the night begins at ${fmtTime(lt.start)}`} value={!!night?.enabled} onChange={setNight} locked={locked}>
        <T v="bodySm" color={colors.textMuted}>Change the time, the wake-up ayah and the sound in Tahajjud Station.</T>
      </AlarmToggle>
      {locked ? (
        <Pressable accessibilityRole="button" onPress={() => openPaywall('tahajjud')} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: radius.lg, backgroundColor: colors.goldSoft }}>
          <Icon name="star-four-points" size={16} color={colors.gold} />
          <T v="bodySm" color={colors.gold} style={{ flex: 1 }}>Alarms and wake-up tasks come with Tariq+. Your Adhan alerts stay free.</T>
        </Pressable>
      ) : null}
      <T v="bodySm" color={colors.textFaint}>Your phone may ask to allow alarms. If the alarm doesn’t fill the screen, open Tahajjud Station → Alarms and tap Allow.</T>
    </View>
  );
}

/* ---------- Screen ---------- */

export default function PrayerSetupScreen() {
  const insets = useSafeAreaInsets();
  const s = usePrayerSettings();
  const t = useTahajjud();
  const clock = useClockFormat();
  const setDone = usePrayerSetup((x) => x.setDone);
  const { hasAccess } = useEntitlement();
  const locked = !hasAccess('tahajjud');
  const [step, setStep] = useState<Step>('welcome');
  const [placeOpen, setPlaceOpen] = useState(false);
  const [methodOpen, setMethodOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const anim = useRef(new Animated.Value(1)).current;
  const dir = useRef(1);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const place = currentPlace(s);
  const method = methodById(s.method);
  const regional = regionalDefaults(place.cc);

  // Adhan previews.
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [previewing, setPreviewing] = useState<AdhanStyleId | null>(null);
  useEffect(() => {
    if (previewing && status.didJustFinish) setPreviewing(null);
  }, [status.didJustFinish, previewing]);
  useEffect(() => () => player.pause(), [player]);
  const preview = (id: AdhanStyleId) => {
    const st = styleById(id);
    if (previewing === id || !st.voice) {
      player.pause();
      setPreviewing(null);
      return;
    }
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    player.replace(ADHAN_VOICES[st.voice].full);
    player.seekTo(0).catch(() => {});
    player.play();
    setPreviewing(id);
  };

  const go = (next: Step, d = 1) => {
    dir.current = d;
    player.pause();
    setPreviewing(null);
    anim.setValue(0);
    setStep(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
    Animated.timing(anim, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const finish = () => {
    setDone(true);
    if (router.canGoBack()) router.back();
    else router.replace('/prayer' as never);
  };
  const idx = STEPS.indexOf(step);
  const next = async () => {
    if (step === 'adhan' && PRAYERS.some((p) => s.alerts[p.id] !== 'off')) await askPrayerAlertPermission();
    if (step === 'done') return finish();
    go(STEPS[idx + 1]);
  };
  const back = () => (idx === 0 ? finish() : go(STEPS[idx - 1], -1));
  const locate = async () => {
    setLocating(true);
    try { s.setPlace(await detectPlace()); } finally { setLocating(false); }
  };

  // On the first step after the welcome, try the location once without being asked.
  const tried = useRef(false);
  useEffect(() => {
    if (step === 'place' && !tried.current && canUseGps && s.place?.source !== 'gps' && s.place?.source !== 'city') {
      tried.current = true;
      locate();
    }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const fajrAlarm = t.alarms.find((a) => a.kind === 'fajr');
  const night = t.alarms.find((a) => a.kind !== 'fajr');
  const task = t.style.task ?? 'off';
  const h = HEADS[step];
  const stepNo = COUNTED.indexOf(step) + 1;

  const body = (() => {
    switch (step) {
      case 'welcome':
        return (
          <View style={{ gap: 10 }}>
            {([
              ['map-marker-radius-outline', 'Times for where you are', 'From your location, with your masjid’s method'],
              ['bullhorn-outline', 'The Adhan at each prayer', 'Choose a voice, or a gentle tone'],
              ['alarm', 'A real Fajr alarm', 'And Tahajjud in the last third of the night'],
              ['head-lightbulb-outline', 'Wake-up tasks', 'Type a dua or shake the phone to stop the alarm'],
            ] as [IconName, string, string][]).map(([ic, title, sub]) => (
              <Row key={title} gap={12} style={{ padding: 12, borderRadius: radius.lg, backgroundColor: colors.glass1, borderWidth: 1, borderColor: colors.glassStroke }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={ic} size={20} color={colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{title}</T>
                  <T v="bodySm" color={colors.textMuted}>{sub}</T>
                </View>
              </Row>
            ))}
          </View>
        );
      case 'place':
        return (
          <View style={{ gap: 12 }}>
            <Panel tone="gold">
              <Row gap={12}>
                <Icon name="map-marker" size={26} color={colors.gold} />
                <View style={{ flex: 1 }}>
                  <T v="headlineSm">{locating ? 'Finding you…' : `${place.name}, ${place.country}`}</T>
                  <T v="bodySm" color={colors.textMuted}>
                    {place.source === 'gps' ? 'From your location' : place.source === 'city' ? 'Chosen by you' : 'Guessed from your phone’s time zone'}
                  </T>
                </View>
              </Row>
              {place.source === 'timezone' && !locating ? <T v="bodySm" color={colors.sand}>Times can be off by a few minutes until you use your location or choose your city.</T> : null}
              <Row gap={8}>
                {canUseGps ? <GhostButton label={locating ? 'Finding you…' : 'Use my location'} icon="crosshairs-gps" tone="gold" onPress={locate} /> : null}
                <GhostButton label="Choose city" icon="magnify" onPress={() => setPlaceOpen(true)} />
              </Row>
            </Panel>
            <Panel>
              <T v="labelXs" color={colors.textMuted}>Today here</T>
              <TodayTimes />
            </Panel>
          </View>
        );
      case 'method':
        return (
          <View style={{ gap: 12 }}>
            <Line icon="calculator-variant-outline" label={regional.method === s.method ? `Method · usual in ${place.country}` : 'Method'} value={method.name} onPress={() => setMethodOpen(true)} />
            <View style={{ gap: 6 }}>
              <T v="labelXs" color={colors.textMuted}>Asr time</T>
              <Segmented options={[{ key: 'standard', label: 'Shafi‘i, Maliki, Hanbali' }, { key: 'hanafi', label: 'Hanafi' }]} value={s.asr} onChange={(asr) => s.set({ asr })} />
              <T v="bodySm" color={colors.textFaint}>{s.asr === 'hanafi' ? 'Asr begins later in the afternoon, when a shadow is twice its length.' : 'Asr begins when a shadow equals its length. Also used by Ja’fari Shia.'}</T>
            </View>
            <View style={{ gap: 6 }}>
              <T v="labelXs" color={colors.textMuted}>Time format</T>
              <Segmented options={[{ key: '12', label: '12-hour (5:12 AM)' }, { key: '24', label: '24-hour (05:12)' }]} value={clock.h12 ? '12' : '24'} onChange={(k) => clock.setH12(k === '12')} />
            </View>
            {regional.method !== s.method || regional.asr !== s.asr ? (
              <GhostButton label={`Use ${place.country}’s usual`} icon="restore" onPress={s.resetToRegion} />
            ) : null}
            <Panel>
              <T v="labelXs" color={colors.textMuted}>Today with these settings</T>
              <TodayTimes />
            </Panel>
          </View>
        );
      case 'adjust': {
        const today = timesFor(new Date(), s);
        const rows: { id: PrayerId | 'sunrise'; name: string; icon: IconName }[] = [
          { id: 'fajr', name: 'Fajr', icon: PRAYER_ICONS.fajr },
          { id: 'sunrise', name: 'Sunrise', icon: 'weather-sunny' },
          ...PRAYERS.slice(1).map((p) => ({ id: p.id, name: p.name, icon: PRAYER_ICONS[p.id] })),
        ];
        const changed = Object.values(s.offsets).some(Boolean);
        return (
          <View style={{ gap: 12 }}>
            <Panel>
              {rows.map((r) => (
                <Row key={r.id} gap={10} style={{ paddingVertical: 4 }}>
                  <Icon name={r.icon} size={18} color={r.id === 'sunrise' ? colors.textMuted : colors.gold} />
                  <T v="bodyMd" color={r.id === 'sunrise' ? colors.textMuted : colors.text} style={{ flex: 1 }}>{r.name}</T>
                  <ClockTime minutes={today[r.id]} v="headlineSm" style={{ fontSize: 16, minWidth: 70, textAlign: 'right' }} />
                  <Stepper label={r.name} value={s.offsets[r.id]} onChange={(v) => s.setOffset(r.id, v)} />
                </Row>
              ))}
            </Panel>
            {changed ? (
              <GhostButton label="Clear adjustments" icon="restore" onPress={() => s.set({ offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } })} />
            ) : null}
            <T v="bodySm" color={colors.textFaint}>Each tap moves a time by one minute, up to 30 either way. The Adhan, reminders and the Fajr alarm all follow the adjusted times.</T>
          </View>
        );
      }
      case 'adhan':
        return (
          <View style={{ gap: 12 }}>
            <Panel>
              {PRAYERS.map((p) => (
                <Row key={p.id} gap={10}>
                  <Icon name={PRAYER_ICONS[p.id]} size={18} color={s.alerts[p.id] === 'off' ? colors.textFaint : colors.gold} />
                  <T v="bodyMd" style={{ width: 66 }}>{p.name}</T>
                  <View style={{ flex: 1 }}>
                    <Segmented options={ALERT_OPTIONS} value={s.alerts[p.id]} onChange={(k) => s.setAlert(p.id, k)} />
                  </View>
                </Row>
              ))}
            </Panel>
            <T v="labelXs" color={colors.gold}>Adhan voice</T>
            {ADHAN_STYLES.map((a) => {
              const on = a.id === s.style;
              return (
                <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStroke, backgroundColor: on ? colors.goldSoft : colors.glass1 }}>
                  <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => s.set({ style: a.id })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                    <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={on ? colors.gold : colors.textMuted} />
                    <View style={{ flex: 1 }}>
                      <T v="bodyMd" style={{ fontFamily: on ? fonts.semibold : fonts.regular }}>{a.title} <T v="bodySm" color={colors.textFaint}>· {a.school}</T></T>
                      <T v="bodySm" color={colors.textMuted} numberOfLines={2}>{a.note}</T>
                    </View>
                  </Pressable>
                  {a.voice ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={previewing === a.id ? `Stop ${a.title}` : `Listen to ${a.title}`} hitSlop={8} onPress={() => preview(a.id)} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: previewing === a.id ? colors.goldSoft : 'transparent' }}>
                      <Icon name={previewing === a.id && status.playing ? 'stop' : 'play'} size={18} color={colors.gold} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
            <T v="bodySm" color={colors.textFaint}>On Next, your phone asks to allow notifications so the Adhan can play.</T>
          </View>
        );
      case 'alarms':
        return <AlarmsStep locked={locked} />;
      case 'wake':
        return (
          <View style={{ gap: 12 }}>
            <Panel tone={task !== 'off' ? 'gold' : 'glass'}>
              <WakeTaskSettings locked={locked} bare />
            </Panel>
            {!fajrAlarm?.enabled && !night?.enabled ? (
              <T v="bodySm" color={colors.textFaint}>No alarm is on yet. Go back a step to turn on the Fajr or Tahajjud alarm.</T>
            ) : null}
          </View>
        );
      case 'done': {
        const alerts = PRAYERS.filter((p) => s.alerts[p.id] === 'adhan').length;
        const alarms = [fajrAlarm?.enabled && `Fajr ${fmtTime(fajrAlarm.time)}`, night?.enabled && `Tahajjud ${fmtTime(night.time)}`].filter(Boolean).join(' · ');
        const withTask = [fajrAlarm, night].some((a) => a?.enabled && taskOn(t.style, a.kind));
        return (
          <View style={{ gap: 8 }}>
            <Panel tone="emerald">
              <TodayTimes />
            </Panel>
            <Line icon="map-marker" label="Location" value={`${place.name}, ${place.country}`} onPress={() => go('place', -1)} />
            <Line icon="calculator-variant-outline" label="Method" value={`${method.name.split(/[,(]/)[0].trim()}${s.asr === 'hanafi' ? ' · Hanafi Asr' : ''}`} onPress={() => go('method', -1)} />
            <Line icon="tune-vertical" label="Adjustments" value={Object.values(s.offsets).some(Boolean) ? (Object.entries(s.offsets) as [string, number][]).filter(([, v]) => v).map(([k, v]) => `${k[0].toUpperCase()}${k.slice(1)} ${v > 0 ? '+' : ''}${v}`).join(' · ') : 'None, as calculated'} onPress={() => go('adjust', -1)} />
            <Line icon="bullhorn-outline" label="Adhan" value={`${styleById(s.style).title} · ${alerts ? `${alerts} of 5 prayers` : 'off'}`} onPress={() => go('adhan', -1)} />
            <Line icon="alarm" label="Alarms" value={alarms || 'Off'} onPress={() => go('alarms', -1)} />
            <Line icon="head-lightbulb-outline" label="Wake-up task" value={task === 'off' ? 'Off' : `${taskTitle(task)} · ${levelSummary(task, t.style.taskLevel ?? 1)}${withTask ? '' : ' (no alarm on)'}`} onPress={() => go('wake', -1)} />
          </View>
        );
      }
    }
  })();

  const cta = step === 'welcome' ? 'Let’s begin' : step === 'done' ? 'See prayer times' : 'Next';

  return (
    <View style={{ flex: 1, backgroundColor: colors.void }}>
      <LinearGradient colors={['#14233F', colors.void, colors.void]} locations={[0, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: space.margin, gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} hitSlop={10} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glassStroke }}>
            <Icon name="chevron-left" size={22} />
          </Pressable>
          {stepNo > 0 ? <T v="labelXs" color={colors.textMuted}>Step {stepNo} of {COUNTED.length}</T> : <View />}
          {step !== 'done' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Skip the setup" onPress={finish} hitSlop={10} style={{ paddingHorizontal: 6, paddingVertical: 8 }}>
              <T v="labelMd" color={colors.textMuted}>Skip</T>
            </Pressable>
          ) : <View style={{ width: 38 }} />}
        </Row>
        <Row gap={4}>
          {COUNTED.map((x, i) => (
            <View key={x} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < stepNo ? colors.gold : step === 'done' ? colors.emeraldBright : 'rgba(255,255,255,0.1)' }} />
          ))}
        </Row>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: space.margin, paddingBottom: 40, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ gap: space.lg, opacity: anim, transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [24 * dir.current, 0] }) }] }}>
          <View style={{ gap: 6 }}>
            <T v="labelXs" color={colors.gold}>{h.eyebrow}</T>
            <T v="headlineLg">{h.title}</T>
            <T v="bodyMd" color={colors.textMuted}>{h.sub}</T>
          </View>
          {body}
        </Animated.View>
      </ScrollView>

      <View style={{ paddingHorizontal: space.margin, paddingTop: 10, paddingBottom: insets.bottom + 14, gap: 8, borderTopWidth: 1, borderTopColor: colors.glassStroke, backgroundColor: 'rgba(7,11,20,0.92)' }}>
        <GoldButton label={cta} icon={step === 'done' ? 'mosque' : 'arrow-right'} onPress={next} />
        {step === 'wake' && task === 'off' ? (
          <Pressable accessibilityRole="button" onPress={() => go('done')} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <T v="labelMd" color={colors.textMuted}>No task for me</T>
          </Pressable>
        ) : null}
      </View>

      <PlaceSheet visible={placeOpen} onClose={() => setPlaceOpen(false)} />
      <MethodSheet visible={methodOpen} onClose={() => setMethodOpen(false)} />
    </View>
  );
}
