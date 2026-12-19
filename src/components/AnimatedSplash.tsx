// Animated brand intro shown over the app on a cold start.
// It picks up from the native splash (same gold mark, same size, same background), so the handoff is invisible. Then:
//   1. a soft gold bloom and slow-turning dawn rays rise behind the mark, and gold motes drift up around it;
//   2. an eight-point star (Rub el Hizb) and a hairline circle trace themselves around the mark;
//   3. a band of light sweeps across the figure;
//   4. the mark lifts, "Tariq" rises letter by letter, a gold rule draws out and the tagline settles in;
//   5. the mark zooms gently towards you as the whole intro dissolves into the app.
// Everything except the two stroke traces runs on the native driver. Reduce Motion gets a plain fade.
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, fonts } from '@/theme/tokens';

const MARK = require('../../assets/splash-icon.png');
const MARK_LIGHT = require('../../assets/brand/splash-glyph-white.png');

/** Must match the expo-splash-screen config in app.json (backgroundColor, imageWidth). */
export const SPLASH_BG = '#070B16';
const SIZE = 200; // native splash imageWidth
const STAGE = 380; // square the mark, star and sheen share
const C = STAGE / 2;
const GLOW = 520;
const RAYS = 640;
const WORD = 'Tariq';

const ease = Easing.bezier(0.22, 1, 0.36, 1); // ease-out quint
const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

// Eight-point star: a square and a diamond around the mark.
const STAR_R = 138;
const A = STAR_R / Math.SQRT2;
const SQUARE = `M${C - A} ${C - A} L${C + A} ${C - A} L${C + A} ${C + A} L${C - A} ${C + A} Z`;
const DIAMOND = `M${C} ${C - STAR_R} L${C + STAR_R} ${C} L${C} ${C + STAR_R} L${C - STAR_R} ${C} Z`;
const STAR_LEN = 4 * STAR_R * Math.SQRT2;
const RING_R = 166;
const RING_LEN = 2 * Math.PI * RING_R;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Deterministic "random" so the motes look scattered but are the same every launch.
function rand(i: number) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
const MOTES = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + rand(i) * 0.6;
  const from = 70 + rand(i + 1) * 40;
  const to = 170 + rand(i + 2) * 110;
  return {
    x0: Math.cos(angle) * from,
    y0: Math.sin(angle) * from * 0.8,
    x1: Math.cos(angle) * to,
    y1: Math.sin(angle) * to * 0.8 - 40 - rand(i + 3) * 60, // drift upward like embers
    size: 2 + rand(i + 4) * 2.6,
    delay: 120 + rand(i + 5) * 700,
    duration: 1300 + rand(i + 6) * 700,
  };
});

type Props = {
  /** True once fonts and saved state are loaded, so the app underneath can be shown. */
  ready: boolean;
  onDone: () => void;
};

export function AnimatedSplash({ ready, onDone }: Props) {
  const [introDone, setIntroDone] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const started = useRef(false);
  const exiting = useRef(false);

  const v = useRef({
    glow: new Animated.Value(0),
    rays: new Animated.Value(0),
    spin: new Animated.Value(0),
    sweep: new Animated.Value(0),
    pulse: new Animated.Value(1),
    settle: new Animated.Value(0), // 0 = native position, 1 = lifted and smaller
    zoom: new Animated.Value(0), // exit zoom
    rule: new Animated.Value(0),
    tagline: new Animated.Value(0),
    fade: new Animated.Value(1),
    // JS driver (SVG stroke props)
    star: new Animated.Value(0),
    ring: new Animated.Value(0),
  }).current;
  const letters = useMemo(() => WORD.split('').map(() => new Animated.Value(0)), []);
  const motes = useMemo(() => MOTES.map(() => new Animated.Value(0)), []);

  const start = () => {
    if (started.current) return;
    started.current = true;
    SplashScreen.hideAsync().catch(() => {});
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        setReduceMotion(reduce);
        if (reduce) {
          setIntroDone(true);
          return;
        }
        const t = (val: Animated.Value, toValue: number, duration: number, delay = 0, easing = ease, native = true) =>
          Animated.timing(val, { toValue, duration, delay, easing, useNativeDriver: native });

        Animated.loop(Animated.timing(v.spin, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: true })).start();
        Animated.parallel(
          motes.map((m, i) => t(m, 1, MOTES[i].duration, MOTES[i].delay, Easing.out(Easing.quad))),
        ).start();
        // The stroke traces run on the JS thread, separately from the native-driven group.
        Animated.parallel([
          t(v.star, 1, 1150, 80, easeInOut, false),
          t(v.ring, 1, 1300, 220, easeInOut, false),
        ]).start();
        Animated.parallel([
          t(v.glow, 1, 900),
          t(v.rays, 1, 1200, 100),
          t(v.sweep, 1, 950, 380, easeInOut),
          Animated.sequence([t(v.pulse, 1.05, 420), t(v.pulse, 1, 380, 0, easeInOut)]),
          t(v.settle, 1, 760, 820, easeInOut),
        ]).start(() => setIntroDone(true));
      });
  };

  // Safety net: never leave the native splash up if the image load event is missed.
  useEffect(() => {
    const timer = setTimeout(start, 1200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wordmark, a short hold, then zoom through into the app once it is ready underneath.
  useEffect(() => {
    if (!introDone || !ready || exiting.current) return;
    exiting.current = true;
    const native = (val: Animated.Value, toValue: number, duration: number, easing = ease) =>
      Animated.timing(val, { toValue, duration, easing, useNativeDriver: true });
    if (reduceMotion) {
      Animated.sequence([
        Animated.parallel([...letters.map((l) => native(l, 1, 250)), native(v.rule, 1, 250), native(v.tagline, 1, 250)]),
        Animated.delay(350),
        native(v.fade, 0, 300, easeInOut),
      ]).start(() => onDone());
      return;
    }
    Animated.sequence([
      Animated.parallel([
        Animated.stagger(65, letters.map((l) => native(l, 1, 560))),
        Animated.sequence([Animated.delay(260), native(v.rule, 1, 520)]),
        Animated.sequence([Animated.delay(420), native(v.tagline, 1, 560)]),
      ]),
      Animated.delay(480),
      Animated.parallel([native(v.zoom, 1, 560, easeInOut), native(v.fade, 0, 520, easeInOut)]),
    ]).start(() => onDone());
  }, [introDone, ready, reduceMotion, letters, v, onDone]);

  // Shared transform for everything that sits around the mark.
  const lift = v.settle.interpolate({ inputRange: [0, 1], outputRange: [0, -58] });
  const stageScale = Animated.multiply(
    Animated.multiply(v.pulse, v.settle.interpolate({ inputRange: [0, 1], outputRange: [1, 0.74] })),
    v.zoom.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }),
  );
  const sweepX = v.sweep.interpolate({ inputRange: [0, 1], outputRange: [-170, 170] });
  const textOut = v.zoom.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: v.fade }]} pointerEvents="none">
      {/* Dawn rays, slowly turning */}
      <Animated.View
        style={[
          styles.center,
          {
            opacity: v.rays.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }),
            transform: [
              { translateY: lift },
              { scale: v.rays.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
              { rotate: v.spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
            ],
          },
        ]}
      >
        <Rays />
      </Animated.View>

      {/* Soft golden bloom */}
      <Animated.View
        style={[
          styles.center,
          { opacity: v.glow, transform: [{ translateY: lift }, { scale: v.glow.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] },
        ]}
      >
        <Svg width={GLOW} height={GLOW}>
          <Defs>
            <RadialGradient id="bloom" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colors.gold} stopOpacity={0.36} />
              <Stop offset="0.4" stopColor={colors.gold} stopOpacity={0.12} />
              <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={GLOW} height={GLOW} fill="url(#bloom)" />
        </Svg>
      </Animated.View>

      {/* Rising gold motes */}
      <Animated.View style={[styles.center, { transform: [{ translateY: lift }] }]}>
        {MOTES.map((m, i) => (
          <Animated.View
            key={i}
            style={[
              styles.mote,
              {
                width: m.size,
                height: m.size,
                borderRadius: m.size,
                opacity: motes[i].interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [0, 0.95, 0.6, 0] }),
                transform: [
                  { translateX: motes[i].interpolate({ inputRange: [0, 1], outputRange: [m.x0, m.x1] }) },
                  { translateY: motes[i].interpolate({ inputRange: [0, 1], outputRange: [m.y0, m.y1] }) },
                ],
              },
            ]}
          />
        ))}
      </Animated.View>

      {/* Mark, star and light sweep share one stage */}
      <Animated.View style={[styles.center, { transform: [{ translateY: lift }, { scale: stageScale }] }]}>
        <View style={styles.stage}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { transform: [{ rotate: v.spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-90deg'] }) }] },
            ]}
          >
            <Svg width={STAGE} height={STAGE}>
              <G stroke={colors.gold} strokeWidth={1.2} fill="none" strokeLinejoin="round" opacity={0.55}>
                <AnimatedPath
                  d={SQUARE}
                  strokeDasharray={`${STAR_LEN} ${STAR_LEN}`}
                  strokeDashoffset={v.star.interpolate({ inputRange: [0, 1], outputRange: [STAR_LEN, 0] })}
                />
                <AnimatedPath
                  d={DIAMOND}
                  strokeDasharray={`${STAR_LEN} ${STAR_LEN}`}
                  strokeDashoffset={v.star.interpolate({ inputRange: [0, 1], outputRange: [-STAR_LEN, 0] })}
                />
              </G>
              <AnimatedCircle
                cx={C}
                cy={C}
                r={RING_R}
                stroke={colors.gold}
                strokeOpacity={0.3}
                strokeWidth={1}
                fill="none"
                strokeDasharray={`${RING_LEN} ${RING_LEN}`}
                strokeDashoffset={v.ring.interpolate({ inputRange: [0, 1], outputRange: [RING_LEN, 0] })}
                transform={`rotate(-90 ${C} ${C})`}
              />
            </Svg>
          </Animated.View>

          <Animated.Image source={MARK} style={styles.mark} onLoad={start} fadeDuration={0} />
          <SheenBand x={sweepX} width={84} opacity={0.28} />
          <SheenBand x={sweepX} width={34} opacity={0.75} />
        </View>
      </Animated.View>

      {/* Wordmark. Added only once the fonts are loaded: Android keeps the width it measured with the fallback font,
          and the wider real font then loses its last word. */}
      {ready ? (
        <Animated.View style={[styles.center, styles.words, { opacity: textOut }]}>
          <View style={styles.letters}>
            {WORD.split('').map((ch, i) => (
              <Animated.Text
                key={i}
                style={[
                  styles.title,
                  {
                    opacity: letters[i],
                    transform: [
                      { translateY: letters[i].interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) },
                      { scale: letters[i].interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
                    ],
                  },
                ]}
              >
                {ch}
              </Animated.Text>
            ))}
          </View>
          <Animated.View style={[styles.rule, { transform: [{ scaleX: v.rule }] }]} />
          <Animated.Text
            numberOfLines={1}
            style={[
              styles.tagline,
              { opacity: v.tagline, transform: [{ translateY: v.tagline.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] },
            ]}
          >
            THE ROAD TO JANNAH
          </Animated.Text>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/**
 * A diagonal band of light that slides across the mark. The band is a rotated, clipped window moving by x;
 * the white copy of the mark inside it is counter-rotated and counter-moved, so it stays exactly on top of the mark.
 */
function SheenBand({ x, width, opacity }: { x: Animated.AnimatedInterpolation<number>; width: number; opacity: number }) {
  const height = SIZE * 1.7;
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: (STAGE - width) / 2,
        top: (STAGE - height) / 2,
        width,
        height,
        overflow: 'hidden',
        transform: [{ translateX: x }, { rotate: '22deg' }],
      }}
    >
      <Animated.Image
        source={MARK_LIGHT}
        fadeDuration={0}
        style={{
          position: 'absolute',
          left: (width - SIZE) / 2,
          top: (height - SIZE) / 2,
          width: SIZE,
          height: SIZE,
          opacity,
          transform: [{ rotate: '-22deg' }, { translateX: Animated.multiply(x, -1) }],
        }}
      />
    </Animated.View>
  );
}

/** Sixteen tapered rays fading out from the centre. */
function Rays() {
  const c = RAYS / 2;
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const spread = i % 2 ? 0.045 : 0.075;
    const len = i % 2 ? c * 0.78 : c;
    const p = (ang: number, r: number) => `${c + Math.cos(ang) * r},${c + Math.sin(ang) * r}`;
    return `${p(a, 40)} ${p(a - spread, len)} ${p(a + spread, len)}`;
  });
  return (
    <Svg width={RAYS} height={RAYS}>
      <Defs>
        <RadialGradient id="ray" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.goldBright} stopOpacity={0.35} />
          <Stop offset="0.55" stopColor={colors.gold} stopOpacity={0.08} />
          <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {rays.map((pts, i) => (
        <Polygon key={i} points={pts} fill="url(#ray)" />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: SPLASH_BG, zIndex: 1000, elevation: 1000 },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  stage: { width: STAGE, height: STAGE, alignItems: 'center', justifyContent: 'center' },
  mark: { width: SIZE, height: SIZE },
  mote: { position: 'absolute', backgroundColor: colors.goldBright, shadowColor: colors.gold, shadowOpacity: 0.9, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  words: { paddingTop: 204 },
  letters: { flexDirection: 'row', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 36, marginHorizontal: 3.5, color: colors.text },
  rule: { alignSelf: 'center', width: 56, height: 1, backgroundColor: colors.gold, opacity: 0.6, marginTop: 12, marginBottom: 10 },
  tagline: { alignSelf: 'stretch', paddingHorizontal: 24, fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 3.4, color: colors.gold, textAlign: 'center', opacity: 0.9 },
});
