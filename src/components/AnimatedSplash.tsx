// Animated brand intro shown over the app on a cold start.
// It picks up from the native splash (same gold mark, same size, same background), so the handoff is invisible,
// then blooms a soft glow, sends out one light ripple, lifts the mark and reveals the wordmark before fading away.
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, fonts } from '@/theme/tokens';

const MARK = require('../../assets/splash-icon.png');
const MARK_LIGHT = require('../../assets/brand/splash-glyph-white.png');

/** Must match the expo-splash-screen config in app.json (backgroundColor, imageWidth). */
export const SPLASH_BG = '#070B16';
const SIZE = 200;
const GLOW = 420;

const ease = Easing.bezier(0.22, 1, 0.36, 1); // smooth "ease out quint"
const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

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

  const glow = useRef(new Animated.Value(0)).current; // 0 → 1 bloom
  const ripple = useRef(new Animated.Value(0)).current; // 0 → 1 one-shot ring
  const sheen = useRef(new Animated.Value(0)).current; // white light over the mark
  const markScale = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current; // 0 = centered (native position), 1 = raised
  const word = useRef(new Animated.Value(0)).current;
  const tagline = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  const start = () => {
    if (started.current) return;
    started.current = true;
    SplashScreen.hideAsync().catch(() => {});
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        setReduceMotion(reduce);
        if (reduce) {
          Animated.timing(word, { toValue: 1, duration: 250, useNativeDriver: true }).start(() => setIntroDone(true));
          return;
        }
        Animated.parallel([
          Animated.timing(glow, { toValue: 1, duration: 900, easing: ease, useNativeDriver: true }),
          Animated.timing(ripple, { toValue: 1, duration: 1300, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(sheen, { toValue: 1, duration: 380, delay: 120, easing: easeInOut, useNativeDriver: true }),
            Animated.timing(sheen, { toValue: 0, duration: 520, easing: easeInOut, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(markScale, { toValue: 1.06, duration: 480, easing: ease, useNativeDriver: true }),
            Animated.parallel([
              Animated.timing(markScale, { toValue: 0.74, duration: 760, easing: easeInOut, useNativeDriver: true }),
              Animated.timing(lift, { toValue: 1, duration: 760, easing: easeInOut, useNativeDriver: true }),
            ]),
          ]),
        ]).start(() => setIntroDone(true));
      });
  };

  // Safety net: never leave the native splash up if the image load event is missed.
  useEffect(() => {
    const t = setTimeout(start, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wordmark, a short hold, then fade out once the app underneath is ready.
  useEffect(() => {
    if (!introDone || !ready || exiting.current) return;
    exiting.current = true;
    const reveal = reduceMotion
      ? Animated.delay(0)
      : Animated.stagger(140, [
          Animated.timing(word, { toValue: 1, duration: 620, easing: ease, useNativeDriver: true }),
          Animated.timing(tagline, { toValue: 1, duration: 620, easing: ease, useNativeDriver: true }),
        ]);
    Animated.sequence([
      reveal,
      Animated.delay(reduceMotion ? 150 : 520),
      Animated.parallel([
        Animated.timing(fade, { toValue: 0, duration: 460, easing: easeInOut, useNativeDriver: true }),
        Animated.timing(markScale, { toValue: reduceMotion ? 1 : 0.8, duration: 460, easing: easeInOut, useNativeDriver: true }),
      ]),
    ]).start(() => onDone());
  }, [introDone, ready, reduceMotion, word, tagline, fade, markScale, onDone]);

  const markLift = lift.interpolate({ inputRange: [0, 1], outputRange: [0, -46] });
  const textRise = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]} pointerEvents="none">
      {/* Soft golden bloom behind the mark */}
      <Animated.View
        style={[
          styles.center,
          {
            opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
            transform: [{ translateY: markLift }, { scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }],
          },
        ]}
      >
        <Svg width={GLOW} height={GLOW}>
          <Defs>
            <RadialGradient id="bloom" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colors.gold} stopOpacity={0.34} />
              <Stop offset="0.45" stopColor={colors.gold} stopOpacity={0.12} />
              <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={GLOW} height={GLOW} fill="url(#bloom)" />
        </Svg>
      </Animated.View>

      {/* One light ripple */}
      <Animated.View
        style={[
          styles.center,
          {
            opacity: ripple.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] }),
            transform: [{ translateY: markLift }, { scale: ripple.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.9] }) }],
          },
        ]}
      >
        <View style={styles.ring} />
      </Animated.View>

      {/* The mark, starting exactly where the native splash left it */}
      <Animated.View style={[styles.center, { transform: [{ translateY: markLift }, { scale: markScale }] }]}>
        <Animated.Image source={MARK} style={styles.mark} onLoad={start} fadeDuration={0} />
        <Animated.Image source={MARK_LIGHT} style={[styles.mark, styles.overlay, { opacity: sheen.interpolate({ inputRange: [0, 1], outputRange: [0, 0.45] }) }]} fadeDuration={0} />
      </Animated.View>

      {/* Wordmark */}
      <View style={[styles.center, styles.words]}>
        <Animated.Text style={[styles.title, { opacity: word, transform: [{ translateY: textRise(word) }] }]}>Tariq</Animated.Text>
        <Animated.View style={{ opacity: tagline, transform: [{ translateY: textRise(tagline) }] }}>
          <View style={styles.rule} />
          <Text style={styles.tagline}>THE ROAD TO JANNAH</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: SPLASH_BG, zIndex: 1000, elevation: 1000 },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  mark: { width: SIZE, height: SIZE },
  overlay: { position: 'absolute' },
  ring: { width: SIZE * 0.95, height: SIZE * 0.95, borderRadius: SIZE, borderWidth: 1.5, borderColor: colors.gold },
  words: { paddingTop: 150 },
  title: { fontFamily: fonts.semibold, fontSize: 34, letterSpacing: 6, color: colors.text, textAlign: 'center' },
  rule: { alignSelf: 'center', width: 28, height: 1, backgroundColor: colors.goldStroke, marginTop: 12, marginBottom: 10 },
  tagline: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 3.2, color: colors.gold, textAlign: 'center', opacity: 0.85 },
});
