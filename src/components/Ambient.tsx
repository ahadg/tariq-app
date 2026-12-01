// Ambient animated backgrounds: drifting glow orbs, twinkling stars and a
// breathing orb. Pure RN Animated (native driver), so they're cheap.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

function useLoop(duration: number, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration, delay]);
  return v;
}

/** Soft coloured orbs drifting behind content. */
export function GlowOrbs({ colors, style }: { colors: string[]; style?: StyleProp<ViewStyle> }) {
  const a = useLoop(6000);
  const b = useLoop(7500, 800);
  const orbs = [
    { v: a, color: colors[0], size: 260, top: -60, left: -80, dx: 40, dy: 30 },
    { v: b, color: colors[1] ?? colors[0], size: 220, top: 120, left: 160, dx: -50, dy: 40 },
  ];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, style]}>
      {orbs.map((o, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            top: o.top,
            left: o.left,
            width: o.size,
            height: o.size,
            borderRadius: o.size / 2,
            backgroundColor: o.color,
            opacity: o.v.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.32] }),
            transform: [
              { translateX: o.v.interpolate({ inputRange: [0, 1], outputRange: [0, o.dx] }) },
              { translateY: o.v.interpolate({ inputRange: [0, 1], outputRange: [0, o.dy] }) },
              { scale: o.v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

function Star({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  const v = useLoop(1800 + (delay % 1200), delay);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: '#FFF7E0',
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.9] }),
      }}
    />
  );
}

/** Twinkling night sky. */
export function Stars({ count = 26 }: { count?: number }) {
  const stars = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ x: (i * 37) % 100, y: (i * 53) % 100, size: 1.5 + ((i * 7) % 3), delay: (i * 211) % 2400 })),
    [count],
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {stars.map((s, i) => (
        <Star key={i} {...s} />
      ))}
    </View>
  );
}

/** A glowing orb that gently breathes; `active` speeds it up slightly. */
export function BreathingOrb({ colors, size = 180, children, period = 4000 }: { colors: [string, string]; size?: number; children?: ReactNode; period?: number }) {
  const v = useLoop(period);
  return (
    <View style={{ width: size * 1.4, height: size * 1.4, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size * 1.35,
          height: size * 1.35,
          borderRadius: size,
          backgroundColor: colors[0],
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.25] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.05] }) }],
        }}
      />
      <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.04] }) }] }}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
          {children}
        </LinearGradient>
      </Animated.View>
    </View>
  );
}
