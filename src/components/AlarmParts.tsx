// Tahajjud Station: setting up the full-screen alarm, and choosing how it sounds.
import { useAudioPlayer } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import * as Notifications from 'expo-notifications';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, Switch, View } from 'react-native';
import { Card, Chip, GhostButton, Icon, Row, T } from '@/components/ui';
import { DEFAULT_STYLE, nativeAlarmSpec, useTahajjud } from '@/data/TahajjudContext';
import { ALARM_SOUNDS, WAKE_VOICES } from '@/data/tahajjud';
import { AYAH_TONE, ayahAlarmClip } from '@/lib/alarmSound';
import { ALARM_TONES, nativeAlarm, nativeAlarmReady, type AlarmStatus, type SettingsKind } from '@/lib/nativeAlarm';
import { openPaywall } from '@/premium/PremiumGate';
import { colors, fonts, radius } from '@/theme/tokens';

const FADES = [15, 30, 60];
const SNOOZES = [5, 10];

/** Plays a sound that starts as a whisper and rises to full volume. */
function useFadePreview() {
  const player = useAudioPlayer(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    player.pause();
    setPlaying(null);
  }, [player]);
  useEffect(() => stop, [stop]);
  const play = (id: string, source: number | { uri: string }, fadeSeconds: number) => {
    if (playing === id) return stop();
    if (timer.current) clearInterval(timer.current);
    player.replace(source);
    player.volume = 0.04;
    player.seekTo(0).catch(() => {});
    player.play();
    setPlaying(id);
    const begun = Date.now();
    timer.current = setInterval(() => {
      const k = Math.min(1, (Date.now() - begun) / (fadeSeconds * 1000));
      player.volume = 0.04 + 0.96 * k * k;
      if (k >= 1 && timer.current) clearInterval(timer.current);
    }, 200);
  };
  return { playing, play, stop };
}

/** Choose the alarm tone, your own sound, the fade-in, snooze and vibration. */
export function AlarmTones({ locked }: { locked: boolean }) {
  const t = useTahajjud();
  const style = t.style;
  const preview = useFadePreview();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guard = (fn: () => void) => (locked ? openPaywall('tahajjud') : fn());
  const voice = WAKE_VOICES.find((v) => v.id === (style.voice ?? 'ar'));
  const ayahLang = voice?.bundled === 'ur' ? 'Urdu' : voice?.bundled === 'en' ? 'English' : 'Arabic';

  const pickOwn = async () => {
    setError(null);
    const res = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const file = res.assets[0];
    setBusy(true);
    try {
      // Keep a copy inside the app, so the alarm can still play it at night.
      const uri = nativeAlarm ? await nativeAlarm.importSound(file.uri, file.name) : file.uri;
      await t.setStyle({ tone: 'custom', custom: { uri, name: file.name } });
    } catch {
      setError('That file could not be used. Try another sound file.');
    } finally {
      setBusy(false);
    }
  };

  const ToneRow = ({ id, title, note, source }: { id: string; title: string; note: string; source?: number | { uri: string } }) => {
    const chosen = style.tone === id;
    const isPlaying = preview.playing === id;
    return (
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected: chosen }}
        accessibilityLabel={title}
        onPress={() => guard(() => t.setStyle({ tone: id }))}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: chosen ? 'rgba(253,230,138,0.55)' : colors.glassStroke, backgroundColor: chosen ? 'rgba(253,230,138,0.08)' : 'rgba(13,21,39,0.8)' }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? `Stop ${title}` : `Play ${title}`}
          disabled={!source}
          onPress={() => source && preview.play(id, source, style.fadeSeconds)}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: isPlaying ? '#FDE68A' : 'rgba(253,230,138,0.12)', alignItems: 'center', justifyContent: 'center', opacity: source ? 1 : 0.4 }}
        >
          <Icon name={isPlaying ? 'stop' : 'play'} size={22} color={isPlaying ? '#0B1120' : '#FDE68A'} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{title}</T>
          <T v="bodySm" color={colors.textMuted} numberOfLines={1}>{note}</T>
        </View>
        <Icon name={chosen ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={chosen ? '#FDE68A' : colors.textFaint} />
      </Pressable>
    );
  };

  return (
    <View style={{ gap: 8 }}>
      <ToneRow
        id={AYAH_TONE}
        title="Your wake-up ayah"
        note={`${(ALARM_SOUNDS.find((x) => x.id === t.defaultSound) ?? ALARM_SOUNDS[0]).note.split(' · ')[0]} · ${ayahLang}`}
        source={ayahAlarmClip(t.defaultSound, style.voice).module}
      />
      {ALARM_TONES.map((x) => (
        <ToneRow key={x.id} id={x.id} title={x.title} note={x.note} source={x.file} />
      ))}
      {style.custom ? (
        <ToneRow id="custom" title="Your sound" note={style.custom.name} source={{ uri: style.custom.uri }} />
      ) : null}
      <GhostButton label={busy ? 'Adding your sound…' : style.custom ? 'Choose a different sound' : 'Use a sound from your phone'} icon="folder-music-outline" onPress={() => guard(pickOwn)} />
      {error ? <T v="bodySm" color={colors.ember}>{error}</T> : null}
      <T v="bodySm" color={colors.textFaint}>
        {Platform.OS === 'ios'
          ? 'Tariq tones start as a whisper and rise slowly. Your own sound plays as it is and should be 30 seconds or shorter (.wav, .m4a, .caf or .aiff).'
          : 'Every sound starts as a whisper and rises slowly, so you wake gently instead of with a fright.'}
      </T>
    </View>
  );
}

/** One compact card: what the alarm rings with, how fast it rises, snooze and vibration. */
export function AlarmRingSettings({ locked, summary }: { locked: boolean; summary: string }) {
  const t = useTahajjud();
  const style = t.style;
  const guard = (fn: () => void) => (locked ? openPaywall('tahajjud') : fn());
  const SettingRow = ({ label, children }: { label: string; children: ReactNode }) => (
    <Row style={{ justifyContent: 'space-between' }} gap={8}>
      <T v="bodyMd" color={colors.textMuted}>{label}</T>
      <Row gap={6}>{children}</Row>
    </Row>
  );
  return (
    <Card style={{ gap: 10 }}>
      <Row gap={10}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(253,230,138,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="alarm-note" size={20} color="#FDE68A" />
        </View>
        <View style={{ flex: 1 }}>
          <T v="labelXs" color={colors.textMuted}>Your alarm</T>
          <T v="bodyMd" style={{ fontFamily: fonts.semibold }} numberOfLines={2}>{summary}</T>
        </View>
      </Row>
      <View style={{ height: 1, backgroundColor: colors.glassStroke }} />
      {Platform.OS === 'ios' ? (
        <T v="bodySm" color={colors.textFaint}>On iPhone, Apple’s alarm controls the rise, snooze and vibration.</T>
      ) : (
        <>
          <SettingRow label="Rise to full">
            {FADES.map((f) => (
              <Chip key={f} label={`${f}s`} active={style.fadeSeconds === f} onPress={() => guard(() => t.setStyle({ fadeSeconds: f }))} />
            ))}
          </SettingRow>
          <SettingRow label="Snooze">
            {SNOOZES.map((m) => (
              <Chip key={m} label={`${m} min`} active={style.snoozeMinutes === m} onPress={() => guard(() => t.setStyle({ snoozeMinutes: m }))} />
            ))}
          </SettingRow>
          <SettingRow label="Vibrate">
            <Switch value={style.vibrate} onValueChange={(v) => guard(() => t.setStyle({ vibrate: v }))} trackColor={{ true: '#CA8A04', false: '#333' }} />
          </SettingRow>
        </>
      )}
    </Card>
  );
}

const NEEDS: { key: keyof AlarmStatus; kind: SettingsKind; title: string; why: string }[] = [
  { key: 'authorized', kind: 'notifications', title: Platform.OS === 'ios' ? 'Allow alarms' : 'Allow notifications', why: 'So the alarm can ring.' },
  { key: 'exactAlarms', kind: 'exactAlarms', title: 'Alarms & reminders', why: 'So it rings on the exact minute.' },
  { key: 'fullScreen', kind: 'fullScreen', title: 'Show over the lock screen', why: 'So the alarm opens full screen when you wake.' },
];

/** Checks the phone allows the full-screen alarm, and lets you try it. */
export function AlarmSetup({ locked }: { locked: boolean }) {
  const t = useTahajjud();
  const [status, setStatus] = useState<AlarmStatus | null>(null);
  const [tried, setTried] = useState(false);
  const refresh = useCallback(() => {
    nativeAlarm?.getStatus().then(setStatus).catch(() => {});
  }, []);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  if (!t.canSchedule) return null;
  if (!nativeAlarmReady) {
    return (
      <Card style={{ gap: 6 }}>
        <Row gap={8}>
          <Icon name="cellphone-information" size={20} color="#FDE68A" />
          <T v="headlineSm">Full-screen alarm</T>
        </Row>
        <T v="bodySm" color={colors.textMuted}>
          {Platform.OS === 'ios'
            ? 'The full-screen alarm needs iOS 26 or newer. Until then your alarms ring as notifications.'
            : 'The full-screen alarm needs the installed Tariq app, not Expo Go. Until then your alarms ring as notifications.'}
        </T>
      </Card>
    );
  }

  const missing = status ? NEEDS.filter((n) => !status[n.key]) : [];
  const allow = async (kind: SettingsKind) => {
    if (Platform.OS === 'ios' && nativeAlarm?.requestAuthorization) {
      const ok = await nativeAlarm.requestAuthorization().catch(() => false);
      if (!ok) nativeAlarm.openSettings('app');
      return refresh();
    }
    if (kind === 'notifications') {
      const res = await Notifications.requestPermissionsAsync().catch(() => null);
      if (res?.granted) return refresh();
    }
    nativeAlarm?.openSettings(kind);
  };
  const tryIt = async () => {
    if (locked) return openPaywall('tahajjud');
    const alarm = t.alarms[0] ?? { id: 'try', label: '', time: '03:30', soundId: t.defaultSound, enabled: true };
    await nativeAlarm?.test(await nativeAlarmSpec(alarm, t.style ?? DEFAULT_STYLE), 10).catch(() => {});
    setTried(true);
  };

  return (
    <Card variant={missing.length ? 'raised' : 'emerald'} style={{ gap: 8 }}>
      <Row gap={8}>
        <Icon name={missing.length ? 'alarm-light-outline' : 'check-decagram'} size={20} color={missing.length ? '#FDE68A' : colors.emeraldBright} />
        <T v="headlineSm">{missing.length ? 'Set up the full-screen alarm' : 'Full-screen alarm is ready'}</T>
      </Row>
      {missing.map((n) => (
        <Row key={n.key} style={{ justifyContent: 'space-between' }} gap={10}>
          <View style={{ flex: 1 }}>
            <T v="bodyMd" style={{ fontFamily: fonts.semibold }}>{n.title}</T>
            <T v="bodySm" color={colors.textMuted}>{n.why}</T>
          </View>
          <Pressable accessibilityRole="button" onPress={() => allow(n.kind)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.gold }}>
            <T v="labelMd" color={colors.onGold}>Allow</T>
          </Pressable>
        </Row>
      ))}
      {!missing.length ? (
        <T v="bodySm" color={colors.textMuted}>When it rings, the alarm fills the screen. Tap Start Tahajjud to open Tariq and begin, or snooze for a few minutes.</T>
      ) : null}
      <GhostButton label={tried ? 'Ringing in 10 seconds… lock your phone' : 'Try it in 10 seconds'} icon="play-circle-outline" onPress={tryIt} />
    </Card>
  );
}

/** TEMPORARY (test mode): ring the full-screen alarm a few seconds from now, so you can lock the phone first. */
export function AlarmTestCard() {
  const t = useTahajjud();
  const [msg, setMsg] = useState<string | null>(null);
  const SECONDS = 10;
  const ring = async () => {
    if (!nativeAlarm || !nativeAlarmReady) {
      setMsg(Platform.OS === 'ios' ? 'The full-screen alarm needs iOS 26 or newer.' : 'The full-screen alarm needs the installed Tariq app, not Expo Go or the web.');
      return;
    }
    await Notifications.requestPermissionsAsync().catch(() => null);
    const alarm = t.alarms[0] ?? { id: 'try', label: '', time: '03:30', soundId: t.defaultSound, enabled: true };
    try {
      await nativeAlarm.test(await nativeAlarmSpec(alarm, t.style ?? DEFAULT_STYLE), SECONDS);
      setMsg(`Ringing in ${SECONDS} seconds. Lock your phone now.`);
    } catch (e) {
      setMsg(`Could not set the alarm: ${(e as Error).message}`);
    }
  };
  return (
    <View style={{ gap: 8, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.emeraldBright, backgroundColor: 'rgba(16,185,129,0.08)' }}>
      <Row gap={8}>
        <Icon name="flask-outline" size={18} color={colors.emeraldBright} />
        <T v="labelXs" color={colors.emeraldBright}>Test mode</T>
      </Row>
      <GhostButton label={`Ring the alarm in ${SECONDS} seconds`} icon="alarm-light-outline" onPress={ring} />
      {msg ? <T v="bodySm" color={colors.text}>{msg}</T> : null}
      <T v="bodySm" color={colors.textFaint}>If it doesn’t fill the screen, open the Alarms tab and tap Allow on anything listed there.</T>
    </View>
  );
}
