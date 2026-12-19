// Qibla direction (free), opened from Home. The bearing to the Kaaba comes from the
// phone's position (or the place set in Prayer settings), and the compass turns with
// the phone, so the arrow always points at the Qibla.
//
// Location permission is asked for here: the bearing uses the phone's position, and on
// Android expo-location's compass stays silent without it. See useHeading for how the
// heading is read smoothly on Android.
import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Linking, Platform, View } from 'react-native';
import { DeviceMotion } from 'expo-sensors';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { AppHeader, Card, GoldButton, Icon, Screen, T } from '@/components/ui';
import { currentPlace, usePrayerSettings } from '@/data/prayerSettings';
import { colors, space } from '@/theme/tokens';

const KAABA = { lat: 21.4225, lon: 39.8262 };
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const norm = (d: number) => ((d % 360) + 360) % 360;
/** Signed difference a - b, in -180..180. */
const diff = (a: number, b: number) => ((a - b + 540) % 360) - 180;

/** Great-circle bearing to the Kaaba, in degrees clockwise from true north. */
function qiblaBearing({ lat, lon }: { lat: number; lon: number }) {
  const dLon = rad(KAABA.lon - lon);
  const y = Math.sin(dLon);
  const x = Math.cos(rad(lat)) * Math.tan(rad(KAABA.lat)) - Math.sin(rad(lat)) * Math.cos(dLon);
  return norm(deg(Math.atan2(y, x)));
}

type Perm = 'checking' | 'granted' | 'denied' | 'blocked';
const ALIGNED = 5; // degrees either side that count as facing the Qibla

/** Asks for location (needed for the compass on Android) and reports the answer. */
function useLocationPermission() {
  const [perm, setPerm] = useState<Perm>('checking');
  const read = (p: Location.LocationPermissionResponse): Perm => (p.granted ? 'granted' : p.canAskAgain ? 'denied' : 'blocked');
  const ask = async () => setPerm(read(await Location.requestForegroundPermissionsAsync()));
  useEffect(() => {
    let alive = true;
    Location.getForegroundPermissionsAsync().then(async (p) => {
      if (!alive) return;
      if (!p.granted && p.canAskAgain) p = await Location.requestForegroundPermissionsAsync();
      if (alive) setPerm(read(p));
    }).catch(() => alive && setPerm('denied'));
    // Coming back from the phone's Settings after allowing location.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') Location.getForegroundPermissionsAsync().then((p) => alive && setPerm(read(p))).catch(() => {});
    });
    return () => { alive = false; sub.remove(); };
  }, []);
  return { perm, ask };
}

/**
 * The phone's heading in degrees from true north, smoothed, sent to `onHeading` for
 * every sensor sample (so the dial can move without re-rendering the screen).
 *
 * Android: expo-location's compass reads the raw magnetometer at the slowest sensor
 * rate and skips changes under 2°, so it steps and lags. We read the fused rotation
 * vector (gyro + magnetometer) through DeviceMotion instead, at ~60 Hz, and use
 * expo-location only for the magnetic declination (true minus magnetic north) and
 * the calibration level. iOS's own heading is already smooth, so it stays on that.
 */
function useHeading(enabled: boolean, onHeading: (h: number) => void) {
  const [live, setLive] = useState(false);
  const [accuracy, setAccuracy] = useState(3);
  const cb = useRef(onHeading);
  cb.current = onHeading;
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let declination = 0;
    let fused = false;
    let vec: { x: number; y: number } | null = null;
    const push = (h: number, k: number) => {
      if (Number.isNaN(h)) return;
      // Low-pass on the unit vector, so 359° → 1° doesn't swing the long way round.
      const c = Math.cos(rad(h));
      const s = Math.sin(rad(h));
      vec = vec ? { x: vec.x + k * (c - vec.x), y: vec.y + k * (s - vec.y) } : { x: c, y: s };
      cb.current(norm(deg(Math.atan2(vec.y, vec.x))));
      setLive(true);
    };

    let locSub: Location.LocationSubscription | null = null;
    Location.watchHeadingAsync(({ trueHeading, magHeading, accuracy: acc }) => {
      setAccuracy(acc);
      if (trueHeading >= 0 && magHeading >= 0) declination = diff(trueHeading, magHeading);
      if (!fused) push(trueHeading >= 0 ? trueHeading : magHeading, 0.5);
    })
      .then((s) => (alive ? (locSub = s) : s.remove()))
      .catch(() => {});

    let motionSub: { remove: () => void } | null = null;
    if (Platform.OS === 'android') {
      DeviceMotion.isAvailableAsync()
        .then((ok) => {
          if (!ok || !alive) return;
          DeviceMotion.setUpdateInterval(16);
          motionSub = DeviceMotion.addListener(({ rotation }) => {
            if (!rotation) return;
            fused = true;
            // alpha is minus the azimuth from magnetic north, in radians.
            push(norm(deg(-rotation.alpha) + declination), 0.3);
          });
        })
        .catch(() => {});
    }
    return () => { alive = false; locSub?.remove(); motionSub?.remove(); setLive(false); };
  }, [enabled]);
  return { live, accuracy };
}

/** The phone's own position when we may read it, else the place from Prayer settings. */
function usePosition(granted: boolean) {
  const place = currentPlace(usePrayerSettings());
  const [gps, setGps] = useState<{ lat: number; lon: number } | null>(null);
  useEffect(() => {
    if (!granted) return;
    let alive = true;
    (async () => {
      const pos =
        (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60 * 1000 }).catch(() => null)) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null));
      if (alive && pos) setGps({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    })();
    return () => { alive = false; };
  }, [granted]);
  return gps ? { ...gps, name: 'where you are' } : { lat: place.lat, lon: place.lng, name: place.name };
}

export default function QiblaScreen() {
  const { perm, ask } = useLocationPermission();
  const granted = perm === 'granted';
  const pos = usePosition(granted);
  const bearing = qiblaBearing(pos);

  // The dial turns on every sample through an Animated value (no React render);
  // the words under it only change when the whole-degree turn changes.
  const dial = useRef(new Animated.Value(0)).current;
  const [turn, setTurn] = useState(0); // + means turn right
  const bearingRef = useRef(bearing);
  bearingRef.current = bearing;
  const { live, accuracy } = useHeading(granted, (h) => {
    dial.setValue(-h);
    setTurn(Math.round(diff(bearingRef.current, h)));
  });
  const aligned = live && Math.abs(turn) <= ALIGNED;

  // A light tap when the phone comes round to face the Qibla.
  const wasAligned = useRef(false);
  useEffect(() => {
    if (aligned && !wasAligned.current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    wasAligned.current = aligned;
  }, [aligned]);

  const toDeg = { inputRange: [0, 360], outputRange: ['0deg', '360deg'] };
  const dialDeg = dial.interpolate(toDeg);
  const accent = aligned ? colors.emeraldBright : colors.gold;
  const ticks = [
    { label: 'N', at: 0 },
    { label: 'E', at: 90 },
    { label: 'S', at: 180 },
    { label: 'W', at: 270 },
  ];

  let hint: string;
  if (!granted) hint = `For ${pos.name}. Allow location so the compass can turn with your phone. Until then, point the N at true north and face the arrow.`;
  else if (!live) hint = 'Waiting for the compass…';
  else if (aligned) hint = 'You are facing the Qibla.';
  else hint = `Turn ${Math.abs(turn)}° to the ${turn > 0 ? 'right' : 'left'}.`;

  return (
    <Screen>
      <AppHeader back subtitle="Qibla" right={<View />} />
      <Card variant="raised" style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
        <View style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
          {/* Fixed marker: the top of the phone. */}
          <View style={{ position: 'absolute', top: -6, width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: accent, zIndex: 2 }} />
          <Animated.View
            renderToHardwareTextureAndroid
            style={{
              width: 240,
              height: 240,
              borderRadius: 120,
              borderWidth: aligned ? 2 : 1,
              borderColor: aligned ? colors.emeraldBright : colors.goldStroke,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: dialDeg }],
            }}
          >
            {ticks.map((t) => (
              <View key={t.label} style={{ position: 'absolute', width: 240, height: 240, alignItems: 'center', transform: [{ rotate: `${t.at}deg` }] }}>
                {/* Counter-turn each letter so it stays upright. */}
                <Animated.View style={{ marginTop: 10, transform: [{ rotate: Animated.add(Animated.multiply(dial, -1), -t.at).interpolate(toDeg) }] }}>
                  <T v="labelMd" color={t.label === 'N' ? colors.gold : colors.textMuted}>{t.label}</T>
                </Animated.View>
              </View>
            ))}
            {/* The Qibla arrow, fixed on the dial at the bearing from north. */}
            <View style={{ position: 'absolute', width: 240, height: 240, alignItems: 'center', transform: [{ rotate: `${bearing}deg` }] }}>
              <View style={{ marginTop: 36, alignItems: 'center' }}>
                <Icon name="navigation" size={64} color={accent} />
                <View style={{ width: 2, height: 40, backgroundColor: accent, opacity: 0.5 }} />
              </View>
            </View>
          </Animated.View>
        </View>
        <T v="headlineLg" color={aligned ? colors.emeraldBright : undefined}>{Math.round(bearing)}° from north</T>
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>{hint}</T>
        {live && accuracy < 2 ? (
          <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
            The compass needs calibrating: move your phone in a figure 8 a few times, away from metal and magnets.
          </T>
        ) : null}
        {perm === 'denied' ? <GoldButton label="Allow location" icon="crosshairs-gps" onPress={ask} /> : null}
        {perm === 'blocked' ? <GoldButton label="Open settings" icon="cog" onPress={() => Linking.openSettings()} /> : null}
      </Card>
      {granted && live ? (
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center', marginTop: space.md }}>
          Hold your phone flat. Bearing for {pos.name}.
        </T>
      ) : null}
    </Screen>
  );
}
