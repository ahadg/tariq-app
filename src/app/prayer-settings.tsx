// Prayer & Adhan settings (free), opened from the gear on the Prayer tab and from
// the prayer card on Home. Place, calculation method, Asr school, minute
// corrections, the Adhan for each prayer, the Adhan style, and a test.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, TextInput, View } from 'react-native';
import { PRAYER_ICONS } from '@/components/PrayerRow';
import { Sheet } from '@/components/Sheet';
import { SheetLabel } from '@/components/SettingsParts';
import { AppHeader, Card, ClockTime, GhostButton, GoldButton, Icon, type IconName, Row, Screen, SectionHeader, T } from '@/components/ui';
import { PRAYERS } from '@/data/mock';
import { PLACES, regionalDefaults } from '@/data/places';
import {
  ADHAN_STYLES, ADHAN_VOICES, DUA_AFTER_ADHAN, adhanWords, askPrayerAlertPermission, currentPlace, styleById, testAlert, timesFor, usePrayerSettings,
  type AdhanStyleId, type AlertKind, type PrayerId,
} from '@/data/prayerSettings';
import { canScheduleReminders } from '@/lib/dailyReminder';
import { canUseGps, detectPlace } from '@/lib/locate';
import { METHODS, methodById, type HighLatRule } from '@/lib/prayerCalc';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { useClockFormat } from '@/lib/timeFormat';

const phoneTz = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return '';
  }
})();

/** A row of equal options, one selected. */
export function Segmented<K extends string>({ options, value, onChange }: { options: { key: K; label: string; icon?: IconName }[]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={{ flexDirection: 'row', padding: 3, gap: 3, borderRadius: radius.full, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: colors.recessed }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={o.label} onPress={() => onChange(o.key)} style={{ flex: 1, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', paddingVertical: 7, borderRadius: radius.full, backgroundColor: on ? colors.gold : 'transparent' }}>
            {o.icon ? <Icon name={o.icon} size={14} color={on ? colors.onGold : colors.textMuted} /> : null}
            <T v="labelMd" color={on ? colors.onGold : colors.textMuted} style={{ fontSize: 11 }} numberOfLines={1}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const btn = (icon: IconName, delta: number, a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${a11y}`} hitSlop={6} onPress={() => onChange(value + delta)} style={({ pressed }) => ({ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.goldSoft : colors.glassStroke })}>
      <Icon name={icon} size={14} color={colors.text} />
    </Pressable>
  );
  return (
    <Row gap={6}>
      {btn('minus', -1, 'one minute earlier')}
      <T v="labelMd" color={value ? colors.gold : colors.textFaint} style={{ minWidth: 40, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{value > 0 ? `+${value}` : value} min</T>
      {btn('plus', 1, 'one minute later')}
    </Row>
  );
}

export const ALERT_OPTIONS: { key: AlertKind; label: string; icon: IconName }[] = [
  { key: 'adhan', label: 'Adhan', icon: 'bullhorn-outline' },
  { key: 'notify', label: 'Alert', icon: 'bell-outline' },
  { key: 'off', label: 'Off', icon: 'bell-off-outline' },
];

export function PlaceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { setPlace } = usePrayerSettings();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? PLACES.filter((p) => p.name.toLowerCase().includes(s) || p.country.toLowerCase().includes(s)) : PLACES;
  }, [q]);
  return (
    <Sheet visible={visible} onClose={onClose} icon="map-marker-outline" eyebrow="Prayer times" title="Choose your city"
      top={
        <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <TextInput value={q} onChangeText={setQ} placeholder="Search city or country" placeholderTextColor={colors.textFaint} autoCorrect={false}
            style={{ height: 44, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.glassStrokeStrong, color: colors.text, fontFamily: fonts.regular, backgroundColor: colors.recessed }} />
        </View>
      }>
      {list.map((p) => {
        const d = regionalDefaults(p.cc);
        return (
          <Pressable key={`${p.name}-${p.cc}`} accessibilityRole="button" onPress={() => { setPlace({ ...p, source: 'city' }); onClose(); }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, backgroundColor: pressed ? colors.goldSoft : colors.glass1 })}>
            <Icon name="city-variant-outline" size={18} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <T v="bodyMd">{p.name}</T>
              <T v="bodySm" color={colors.textMuted}>{p.country} · {methodById(d.method).name.split(',')[0]}{d.asr === 'hanafi' ? ' · Hanafi Asr' : ''}</T>
            </View>
          </Pressable>
        );
      })}
      {list.length === 0 ? <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center', marginTop: 12 }}>No city by that name yet. Pick the nearest one.</T> : null}
    </Sheet>
  );
}

export function MethodSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = usePrayerSettings();
  return (
    <Sheet visible={visible} onClose={onClose} icon="calculator-variant-outline" eyebrow="Prayer times" title="Calculation method">
      <T v="bodySm" color={colors.textMuted}>Each method sets how dark the sky must be for Fajr and Isha. Use the one your local masjid follows.</T>
      {(['Sunni', 'Shia'] as const).map((group) => (
        <View key={group} style={{ gap: 8 }}>
          <SheetLabel>{group === 'Sunni' ? 'Methods' : 'Shia (Ja’fari)'}</SheetLabel>
          {METHODS.filter((m) => !!m.shia === (group === 'Shia')).map((m) => {
            const on = m.id === s.method;
            const isha = 'angle' in m.isha ? `Isha ${m.isha.angle}°` : `Isha ${m.isha.minutes} min after Maghrib`;
            return (
              <Pressable key={m.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { s.set({ method: m.id }); onClose(); }}
                style={{ padding: 12, gap: 2, borderRadius: radius.md, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStroke, backgroundColor: on ? colors.goldSoft : colors.glass1 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T v="bodyMd" style={{ flex: 1, fontFamily: on ? fonts.semibold : fonts.regular }}>{m.name}</T>
                  {on ? <Icon name="check-circle" size={18} color={colors.gold} /> : null}
                </Row>
                <T v="bodySm" color={colors.textMuted}>{m.region}</T>
                <T v="bodySm" color={colors.textFaint}>Fajr {m.fajr}° · {isha}{m.maghribAngle ? ` · Maghrib ${m.maghribAngle}°` : ''}</T>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Sheet>
  );
}

function WordsCard({ style, prayer }: { style: AdhanStyleId; prayer: PrayerId }) {
  const w = adhanWords(style, prayer);
  const Line = ({ l }: { l: (typeof w.lines)[number] }) => (
    <View style={{ gap: 2, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.glassStroke }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <T v="labelXs" color={colors.textFaint}>×{l.times}</T>
        <T v="arabic" style={{ fontSize: 20, lineHeight: 34, textAlign: 'right', flex: 1 }}>{l.ar}</T>
      </Row>
      <T v="bodySm" color={colors.gold}>{l.tr}</T>
      <T v="bodySm" color={colors.textMuted}>{l.en}</T>
    </View>
  );
  return (
    <View style={{ gap: 2 }}>
      {w.before ? (
        <>
          <T v="labelXs" color={colors.textMuted}>Before the Adhan</T>
          {w.before.map((l, i) => <Line key={`b${i}`} l={l} />)}
          <T v="labelXs" color={colors.textMuted} style={{ marginTop: 8 }}>The Adhan</T>
        </>
      ) : null}
      {w.lines.map((l, i) => <Line key={i} l={l} />)}
      {w.note ? <T v="bodySm" color={colors.textFaint} style={{ marginTop: 6 }}>{w.note}</T> : null}
    </View>
  );
}

export default function PrayerSettingsScreen() {
  const s = usePrayerSettings();
  const clock = useClockFormat();
  const place = currentPlace(s);
  const today = useMemo(() => timesFor(new Date(), s), [s]);
  const method = methodById(s.method);
  const regional = regionalDefaults(place.cc);
  const isRegional = regional.method === s.method && regional.asr === s.asr;
  const [placeOpen, setPlaceOpen] = useState(false);
  const [methodOpen, setMethodOpen] = useState(false);
  const [wordsFor, setWordsFor] = useState<PrayerId>('dhuhr');
  const [showWords, setShowWords] = useState(false);
  const [locating, setLocating] = useState(false);
  const style = styleById(s.style);
  const highLatitude = Math.abs(place.lat) > 48;

  const rows: { id: PrayerId | 'sunrise'; name: string; icon: IconName }[] = [
    ...PRAYERS.slice(0, 1).map((p) => ({ id: p.id, name: p.name, icon: PRAYER_ICONS[p.id] })),
    { id: 'sunrise', name: 'Sunrise', icon: 'weather-sunny' },
    ...PRAYERS.slice(1).map((p) => ({ id: p.id, name: p.name, icon: PRAYER_ICONS[p.id] })),
  ];

  // In-app preview of a style's full recording.
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const isPlaying = !!previewing && status.playing;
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

  const runTest = async () => {
    if (!canScheduleReminders) return Alert.alert('Test Adhan', 'Alerts work on a phone, not in the web preview.');
    const ok = await testAlert(wordsFor === 'fajr' ? 'fajr' : 'dhuhr');
    Alert.alert(ok ? 'Test on its way' : 'Notifications are off', ok ? 'Lock your phone. The test alert comes in 5 seconds with your Adhan settings.' : 'Allow notifications for Tariq in your phone’s settings to hear the Adhan at prayer times.');
  };

  return (
    <Screen>
      <AppHeader back subtitle="Prayer settings" right={<View />} />
      <Row gap={8}>
        <GhostButton label="Run the setup again" icon="playlist-check" tone="gold" onPress={() => router.push('/prayer-setup' as never)} style={{ flex: 1 }} />
        <GhostButton label="Fajr alarm & wake-up task" icon="alarm" onPress={() => router.push('/tahajjud?tab=alarms' as never)} style={{ flex: 1 }} />
      </Row>

      {/* Place */}
      <Card variant="gold" style={{ gap: 10 }}>
        <Row gap={12}>
          <Icon name="map-marker" size={24} color={colors.gold} />
          <View style={{ flex: 1 }}>
            <T v="headlineSm">{place.name}, {place.country}</T>
            <T v="bodySm" color={colors.textMuted}>
              {place.source === 'gps' ? 'From your location' : place.source === 'city' ? 'Chosen by you' : 'Guessed from your phone’s time zone'}
            </T>
          </View>
        </Row>
        {place.tz !== phoneTz ? (
          <T v="bodySm" color={colors.sand}>Times are shown in your phone’s time ({phoneTz.replace(/_/g, ' ')}), so alerts ring at the right moment.</T>
        ) : null}
        {place.source === 'timezone' ? (
          <T v="bodySm" color={colors.sand}>Times can be off by a few minutes until you choose your own city.</T>
        ) : null}
        <Row gap={8}>
          <GhostButton label="Choose city" icon="magnify" tone="gold" onPress={() => setPlaceOpen(true)} />
          {canUseGps ? (
            <GhostButton label={locating ? 'Finding you…' : 'Use my location'} icon="crosshairs-gps" onPress={async () => {
              setLocating(true);
              try { s.setPlace(await detectPlace()); } finally { setLocating(false); }
            }} />
          ) : null}
        </Row>
      </Card>

      {/* Times and corrections */}
      <SectionHeader title="Today’s times" subtitle="Move a time by a minute or more to match your masjid" />
      <Card style={{ gap: 4, paddingVertical: 8 }}>
        {rows.map((r) => (
          <Row key={r.id} gap={10} style={{ paddingVertical: 6 }}>
            <Icon name={r.icon} size={18} color={r.id === 'sunrise' ? colors.textMuted : colors.gold} />
            <T v="bodyMd" color={r.id === 'sunrise' ? colors.textMuted : colors.text} style={{ flex: 1 }}>{r.name}</T>
            <ClockTime minutes={today[r.id]} v="headlineSm" style={{ fontSize: 16, minWidth: 70, textAlign: 'right' }} />
            <Stepper label={r.name} value={s.offsets[r.id]} onChange={(v) => s.setOffset(r.id, v)} />
          </Row>
        ))}
        {Object.values(s.offsets).some(Boolean) ? (
          <Pressable accessibilityRole="button" onPress={() => s.set({ offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } })} style={{ alignSelf: 'flex-end', paddingVertical: 6 }}>
            <T v="labelMd" color={colors.gold}>Clear corrections</T>
          </Pressable>
        ) : null}
      </Card>

      {/* Clock */}
      <Card style={{ gap: 8 }}>
        <Row gap={10}>
          <Icon name="clock-outline" size={20} color={colors.gold} />
          <T v="bodyMd" style={{ flex: 1 }}>Time format</T>
        </Row>
        <Segmented options={[{ key: '12', label: '12-hour (5:12 AM)' }, { key: '24', label: '24-hour (05:12)' }]} value={clock.h12 ? '12' : '24'} onChange={(k) => clock.setH12(k === '12')} />
        <T v="bodySm" color={colors.textFaint}>Used for every time in Tariq: prayers, alarms and reminders.</T>
      </Card>

      {/* Calculation */}
      <SectionHeader title="Calculation" subtitle={isRegional ? `The usual choice in ${place.country}` : undefined} />
      <Card style={{ gap: 12 }}>
        <Pressable accessibilityRole="button" onPress={() => setMethodOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="calculator-variant-outline" size={20} color={colors.gold} />
          <View style={{ flex: 1 }}>
            <T v="labelXs" color={colors.textMuted}>Method</T>
            <T v="bodyMd">{method.name}</T>
            <T v="bodySm" color={colors.textFaint}>Fajr {method.fajr}° · {'angle' in method.isha ? `Isha ${method.isha.angle}°` : `Isha ${method.isha.minutes} min after Maghrib`}</T>
          </View>
          <Icon name="chevron-right" size={20} color={colors.textMuted} />
        </Pressable>

        <View style={{ gap: 6 }}>
          <T v="labelXs" color={colors.textMuted}>Asr time</T>
          <Segmented options={[{ key: 'standard', label: 'Shafi‘i, Maliki, Hanbali' }, { key: 'hanafi', label: 'Hanafi' }]} value={s.asr} onChange={(asr) => s.set({ asr })} />
          <T v="bodySm" color={colors.textFaint}>
            {s.asr === 'hanafi' ? 'Asr begins when a shadow is twice its length (plus its noon shadow). Later in the afternoon.' : 'Asr begins when a shadow equals its length (plus its noon shadow). Also used by Ja’fari Shia.'}
          </T>
        </View>

        {highLatitude ? (
          <View style={{ gap: 6 }}>
            <T v="labelXs" color={colors.textMuted}>Far north or south</T>
            <Segmented<HighLatRule> options={[{ key: 'angle', label: 'By angle' }, { key: 'seventh', label: 'Seventh' }, { key: 'middle', label: 'Middle' }]} value={s.highLat} onChange={(highLat) => s.set({ highLat })} />
            <T v="bodySm" color={colors.textFaint}>In summer the sky may not get dark enough for Fajr and Isha. This sets how they are estimated.</T>
          </View>
        ) : null}

        {!isRegional ? (
          <GhostButton label={`Use ${place.country}’s usual (${methodById(regional.method).name.split(/[,(]/)[0].trim()}${regional.asr === 'hanafi' ? ', Hanafi' : ''})`} icon="restore" onPress={s.resetToRegion} />
        ) : null}
      </Card>

      {/* Adhan per prayer */}
      <SectionHeader title="Adhan at prayer time" subtitle="Choose for each prayer" />
      <Card style={{ gap: 10 }}>
        {PRAYERS.map((p) => (
          <Row key={p.id} gap={10}>
            <Icon name={PRAYER_ICONS[p.id]} size={18} color={s.alerts[p.id] === 'off' ? colors.textFaint : colors.gold} />
            <View style={{ width: 70 }}>
              <T v="bodyMd">{p.name}</T>
              <ClockTime minutes={today[p.id]} v="bodySm" color={colors.textFaint} />
            </View>
            <View style={{ flex: 1 }}>
              <Segmented options={ALERT_OPTIONS} value={s.alerts[p.id]} onChange={(k) => { s.setAlert(p.id, k); if (k !== 'off') askPrayerAlertPermission(); }} />
            </View>
          </Row>
        ))}
        <T v="bodySm" color={colors.textFaint}>Alert plays a short sound with no Adhan. On iPhone, an Adhan from a notification plays its first 30 seconds unless Tariq is open.</T>
      </Card>

      {/* Style */}
      <SectionHeader title="Adhan style" subtitle="By school of thought. Tap ▶ to listen" />
      {(['Sunni', 'Barelvi', 'Shia', 'Tone'] as const).map((school) => (
        <View key={school} style={{ gap: 8 }}>
          <T v="labelXs" color={colors.gold}>{school === 'Tone' ? 'No voice' : school}</T>
          {ADHAN_STYLES.filter((a) => a.school === school).map((a) => {
            const on = a.id === style.id;
            return (
              <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: on ? colors.gold : colors.glassStroke, backgroundColor: on ? colors.goldSoft : colors.glass1 }}>
                <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => s.set({ style: a.id })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                  <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={on ? colors.gold : colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <T v="bodyMd" style={{ fontFamily: on ? fonts.semibold : fonts.regular }}>{a.title}</T>
                    <T v="bodySm" color={colors.textMuted}>{a.note}</T>
                  </View>
                </Pressable>
                {a.voice ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={previewing === a.id ? `Stop ${a.title}` : `Listen to ${a.title}`} hitSlop={8} onPress={() => preview(a.id)}
                    style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.goldStroke, backgroundColor: pressed || previewing === a.id ? colors.goldSoft : 'transparent' })}>
                    <Icon name={previewing === a.id && isPlaying ? 'stop' : 'play'} size={18} color={colors.gold} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}

      {style.id !== 'tone' ? (
        <Card style={{ gap: 10 }}>
          <Pressable accessibilityRole="button" onPress={() => setShowWords((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="text-box-outline" size={20} color={colors.gold} />
            <T v="bodyMd" style={{ flex: 1 }}>The words of this Adhan</T>
            <Icon name={showWords ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
          </Pressable>
          {showWords ? (
            <>
              {style.school === 'Shia' ? null : (
                <Segmented options={[{ key: 'dhuhr', label: 'Adhan' }, { key: 'fajr', label: 'Fajr Adhan' }]} value={wordsFor === 'fajr' ? 'fajr' : 'dhuhr'} onChange={(k) => setWordsFor(k as PrayerId)} />
              )}
              <WordsCard style={style.id} prayer={wordsFor} />
            </>
          ) : null}
        </Card>
      ) : null}

      {style.voice ? (
        <T v="bodySm" color={colors.textFaint}>
          Recording: {ADHAN_VOICES[style.voice].credit}.{style.school === 'Shia' ? '' : ' Fajr plays the same recording; a Fajr Adhan with “Aṣ-ṣalātu khayrun mina-n-nawm” is still to come.'}
        </T>
      ) : null}

      <Row gap={8} style={{ marginTop: space.sm }}>
        <GoldButton label="Test alert in 5 s" icon="bell-ring-outline" onPress={runTest} style={{ flex: 1 }} />
        {style.voice ? (
          <GhostButton label={previewing === style.id && isPlaying ? 'Stop' : 'Play here'} icon={previewing === style.id && isPlaying ? 'stop' : 'play'} tone="gold" onPress={() => preview(style.id)} style={{ height: 48 }} />
        ) : null}
      </Row>
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center', marginTop: -4 }}>
        Lock your phone after tapping the test. {Platform.OS === 'ios' ? 'On iPhone the alert plays the opening of the Adhan (iOS allows 30 seconds); open Tariq to hear it all.' : 'On Android the alert plays the whole Adhan.'}
      </T>

      {/* After the Adhan */}
      <Card variant="raised" style={{ gap: 8, marginTop: space.sm }}>
        <T v="labelXs" color={colors.gold}>When you hear the Adhan</T>
        <T v="bodySm" color={colors.textMuted}>Repeat its words after the muezzin, then send blessings on the Prophet, peace be upon him, and say:</T>
        <T v="arabic" style={{ fontSize: 20, lineHeight: 36, textAlign: 'right' }}>{DUA_AFTER_ADHAN.ar}</T>
        <T v="bodySm" color={colors.textMuted}>{DUA_AFTER_ADHAN.en}</T>
        <T v="labelXs" color={colors.textFaint}>{DUA_AFTER_ADHAN.ref}</T>
      </Card>

      <PlaceSheet visible={placeOpen} onClose={() => setPlaceOpen(false)} />
      <MethodSheet visible={methodOpen} onClose={() => setMethodOpen(false)} />
    </Screen>
  );
}
