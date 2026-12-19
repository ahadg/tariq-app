// Compact, animated Tahajjud banner for the top of the Prayer tab: a night sky
// with a glowing moon, twinkling stars, a shooting star, and a worshipper on a
// prayer mat moving gently through standing → ruku → sujud. Opens Tahajjud Station.
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { Stars } from '@/components/Ambient';
import { lastThird } from '@/data/tahajjud';
import { useTahajjud } from '@/data/TahajjudContext';
import { useEntitlement } from '@/premium/entitlement';
import { fonts, radius } from '@/theme/tokens';
import { Icon, Row, T } from './ui';
import { fmtTime } from '@/lib/timeFormat';

const FIGURE = '#0B1028';
const GLOW = '#FDE68A';

/** Prayer mat in gentle perspective with a mihrab arch and fringe. */
function Mat() {
  return (
    <G>
      <Polygon points="14,92 106,92 96,76 24,76" fill="#B91C1C" />
      <Polygon points="20,90 100,90 92,78 28,78" fill="none" stroke="#FCD34D" strokeWidth={1.2} />
      <Path d="M52 78 Q60 70 68 78" fill="none" stroke="#FCD34D" strokeWidth={1.2} />
      <Rect x={56} y={83} width={8} height={3} rx={1} fill="#FCD34D" opacity={0.8} />
      {[18, 30, 42, 54, 66, 78, 90, 102].map((x) => (
        <Line key={x} x1={x} y1={92} x2={x} y2={95} stroke="#FCD34D" strokeWidth={1} />
      ))}
    </G>
  );
}

const POSES = {
  // Qiyam: standing in side profile facing right (like ruku and sujud), hands folded on the chest
  standing: (
    <G fill={FIGURE}>
      <Circle cx={60} cy={25.5} r={6.5} />
      <Rect x={55} y={30} width={6} height={7} />
      <Path d="M48.5 43 Q49 35.5 56 35 L60 35 Q66.5 35.5 67.5 43 Q68.5 50 66.5 57 L68 84 L46 84 L48 58 Q47.5 50 48.5 43 Z" />
      <Path d="M63 82 L71 82.5 Q73 84 70.5 84 L63 84 Z" />
      <Path d="M55 40 L54 52 L66.5 47.5" fill="none" stroke="#334155" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </G>
  ),
  // Ruku: bowing, back level, hands on knees
  ruku: (
    <G fill={FIGURE}>
      <Circle cx={87} cy={46} r={6.5} />
      <Path d="M44 84 L46 53 Q46 41 57 40 L77 40 Q84 41 83 47 Q82 52 75 52 L62 54 L63 84 Z" />
      <Path d="M76 48 L61 65" stroke={FIGURE} strokeWidth={5} strokeLinecap="round" />
    </G>
  ),
  // Sujud: forehead and hands on the mat
  sujud: (
    <G fill={FIGURE}>
      <Circle cx={87} cy={78} r={6} />
      <Path d="M38 84 Q37 76 44 71 Q45 57 57 58 Q74 61 85 73 L78 80 Q70 74 67 84 Z" />
      <Path d="M76 75 L80 83 L94 84" fill="none" stroke={FIGURE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </G>
  ),
};

export function Worshipper() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const hold = (to: number) => [
      Animated.timing(v, { toValue: to, duration: 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.delay(1600),
    ];
    const loop = Animated.loop(Animated.sequence([Animated.delay(1600), ...hold(1), ...hold(2), ...hold(3)]));
    loop.start();
    return () => loop.stop();
  }, [v]);

  // 0 standing → 1 ruku → 2 sujud → 3 standing again
  const op = (inputRange: number[], outputRange: number[]) => v.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const layers = [
    { pose: POSES.standing, opacity: op([0, 0.6, 2.4, 3], [1, 0, 0, 1]) },
    { pose: POSES.ruku, opacity: op([0.4, 1, 1.4, 2], [0, 1, 1, 0]) },
    { pose: POSES.sujud, opacity: op([1.4, 2, 2.4, 3], [0, 1, 1, 0]) },
  ];

  return (
    <View style={{ width: 120, height: 100 }}>
      <Svg width={120} height={100} viewBox="0 0 120 100" style={{ position: 'absolute' }}>
        <Mat />
      </Svg>
      {layers.map((l, i) => (
        <Animated.View key={i} style={{ position: 'absolute', opacity: l.opacity }}>
          <Svg width={120} height={100} viewBox="0 0 120 100">
            {l.pose}
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}

function MoonGlow() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View style={{ position: 'absolute', right: 18, top: 10, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: GLOW,
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.35] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.25] }) }],
        }}
      />
      <Icon name="moon-waning-crescent" size={26} color={GLOW} />
    </View>
  );
}

function ShootingStar() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(3500),
        Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 8,
        left: '45%',
        width: 46,
        height: 2,
        borderRadius: 1,
        backgroundColor: '#fff',
        opacity: v.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 1, 0.6, 0] }),
        transform: [
          { rotate: '20deg' },
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 90] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 4] }) },
        ],
      }}
    />
  );
}

export function TahajjudBanner() {
  const t = useTahajjud();
  const { hasAccess } = useEntitlement();
  const locked = !hasAccess('tahajjud');
  const lt = lastThird();
  const enabled = t.alarms.filter((a) => a.enabled).length;

  return (
    <Pressable onPress={() => router.push('/tahajjud')} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(253,230,138,0.55)' }}>
        <LinearGradient colors={['#312E81', '#6D28D9', '#BE185D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 128 }}>
          {/* Horizon glow */}
          <LinearGradient colors={['transparent', 'rgba(251,191,36,0.35)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 50 }} />
          <Stars count={18} />
          <ShootingStar />
          <MoonGlow />

          <Row style={{ flex: 1, paddingLeft: 16 }}>
            <View style={{ flex: 1, gap: 4, paddingVertical: 12 }}>
              <Row gap={6}>
                <T v="labelXs" color={GLOW} style={{ lineHeight: 18 }}>Night vigil · قيام الليل</T>
                {locked ? <Icon name="lock" size={11} color={GLOW} /> : null}
              </Row>
              <T v="headlineMd" color="#fff">Tahajjud</T>
              <T v="bodySm" color="rgba(255,255,255,0.85)">
                Last third <T v="bodySm" color={GLOW} style={{ fontFamily: fonts.bold }}>{fmtTime(lt.start)}</T>
              </T>
              <Row gap={6}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(11,16,40,0.45)' }}>
                  <Icon name="alarm" size={11} color={GLOW} />
                  <T v="labelXs" color="#fff" style={{ fontSize: 9 }}>{enabled} on</T>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(11,16,40,0.45)' }}>
                  <Icon name="fire" size={11} color="#FB923C" />
                  <T v="labelXs" color="#fff" style={{ fontSize: 9 }}>{t.streak} {t.streak === 1 ? 'night' : 'nights'}</T>
                </View>
              </Row>
            </View>
            <View style={{ alignSelf: 'flex-end', marginRight: 2 }}>
              <Worshipper />
            </View>
          </Row>
          <View style={{ position: 'absolute', right: 10, bottom: 10 }}>
            <Icon name="chevron-right" size={18} color="rgba(255,255,255,0.8)" />
          </View>
        </LinearGradient>
      </View>
    </Pressable>
  );
}

