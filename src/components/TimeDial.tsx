// A round 24-hour dial for choosing a time of day. The ring is coloured like
// the sky (night, dawn, day, dusk), today's five prayers sit on it as markers,
// and a glowing arc shows how long the reading takes from the chosen time.
// Drag the knob (or anywhere on the ring); it snaps to 5 minutes.
import * as Haptics from 'expo-haptics';
import { useMemo, useRef } from 'react';
import { PanResponder, Platform, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { minutesToTime, timeToMinutes } from '@/data/tahajjud';
import { PRAYERS } from '@/data/mock';
import { useFmtTime } from '@/lib/timeFormat';
import { colors, fonts } from '@/theme/tokens';
import { ClockTime, Icon, T } from './ui';

const DAY = 1440;
const SNAP = 5;

// Sky colour at each hour, midnight first.
const SKY = ['#1B2547', '#1B2547', '#1E2A52', '#25305C', '#3A3D72', '#7A5A8C', '#E48C7A', '#F5B57A', '#F5C869', '#F7D27A', '#F9DA86', '#FADF8F', '#FBE296', '#FADF8F', '#F7D27A', '#F5C869', '#F2A65E', '#E07A5F', '#9C5A86', '#5A4680', '#3A3D72', '#2A3260', '#22295A', '#1B2547'];

const polar = (c: number, r: number, min: number) => {
  const a = (min / DAY) * 2 * Math.PI - Math.PI / 2;
  return { x: c + r * Math.cos(a), y: c + r * Math.sin(a) };
};
const arc = (c: number, r: number, from: number, to: number) => {
  const span = ((to - from + DAY) % DAY) || DAY;
  const a = polar(c, r, from);
  const b = polar(c, r, from + Math.min(span, DAY - 0.01));
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${span > DAY / 2 ? 1 : 0} 1 ${b.x} ${b.y}`;
};

export const partOfDay = (min: number) => (min < 300 ? 'Night' : min < 420 ? 'Dawn' : min < 720 ? 'Morning' : min < 960 ? 'Afternoon' : min < 1140 ? 'Evening' : 'Night');

export function TimeDial({ time, onChange, size = 300, minutes, label }: { time: string; onChange: (t: string) => void; size?: number; /** reading length, drawn as an arc; left out, the dial only shows the time */ minutes?: number; label?: string }) {
  const c = size / 2;
  const R = c - 26; // ring radius
  const value = timeToMinutes(time);
  const { h12, fmtTime } = useFmtTime();
  const last = useRef(value);
  last.current = value;
  const change = useRef(onChange);
  change.current = onChange;

  const pan = useMemo(() => {
    const pick = (x: number, y: number) => {
      const dx = x - c;
      const dy = y - c;
      if (Math.hypot(dx, dy) < 20) return; // the very centre has no direction
      let a = Math.atan2(dy, dx) + Math.PI / 2;
      if (a < 0) a += 2 * Math.PI;
      const min = (Math.round(((a / (2 * Math.PI)) * DAY) / SNAP) * SNAP) % DAY;
      if (min === last.current) return;
      if (Platform.OS !== 'web' && Math.floor(min / 15) !== Math.floor(last.current / 15)) Haptics.selectionAsync().catch(() => {});
      last.current = min;
      change.current(minutesToTime(min));
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => pick(e.nativeEvent.locationX, e.nativeEvent.locationY),
      onPanResponderMove: (e) => pick(e.nativeEvent.locationX, e.nativeEvent.locationY),
    });
  }, [c]);

  const knob = polar(c, R, value);
  const a11yStep = minutes == null ? SNAP : 15;
  const step = (d: number) => onChange(minutesToTime(value + d));

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={minutes == null ? 'Time' : label ? `Reading time, ${label}` : 'Reading time'}
      accessibilityValue={{ text: fmtTime(time) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? a11yStep : -a11yStep)}
      style={{ width: size, height: size, alignSelf: 'center' }}
      {...pan.panHandlers}
    >
      <Svg width={size} height={size} pointerEvents="none">
        <Defs>
          <RadialGradient id="face" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#16223D" />
            <Stop offset="1" stopColor="#0A1222" />
          </RadialGradient>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.goldBright} stopOpacity="0.9" />
            <Stop offset="1" stopColor={colors.goldBright} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={c} cy={c} r={R + 22} fill="url(#face)" stroke={colors.glassStrokeStrong} strokeWidth={1} />
        {/* The sky ring */}
        {SKY.map((col, h) => (
          <Path key={h} d={arc(c, R, h * 60, h * 60 + 61)} stroke={col} strokeOpacity={0.55} strokeWidth={22} fill="none" />
        ))}
        {/* Hour ticks */}
        {Array.from({ length: 96 }, (_, i) => {
          const m = i * 15;
          const major = m % 180 === 0;
          const a = polar(c, R - 17, m);
          const b = polar(c, R - (major ? 26 : m % 60 === 0 ? 22 : 20), m);
          return <Path key={i} d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} stroke={major ? colors.textMuted : colors.glassStrokeStrong} strokeWidth={major ? 1.5 : 1} />;
        })}
        {/* Hour labels */}
        {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => {
          const p = polar(c, R - 40, h * 60);
          return (
            <SvgText key={h} x={p.x} y={p.y + 4} fontSize={11} fontFamily={fonts.semibold} fill={h % 6 === 0 ? colors.text : colors.textFaint} textAnchor="middle">
              {h12 ? `${h % 12 || 12}${h < 12 ? 'a' : 'p'}` : String(h).padStart(2, '0')}
            </SvgText>
          );
        })}
        {/* Today's prayers */}
        {PRAYERS.map((p) => {
          const dot = polar(c, R + 17, timeToMinutes(p.time));
          return <Circle key={p.id} cx={dot.x} cy={dot.y} r={3.5} fill={colors.emeraldBright} />;
        })}
        {/* The reading window */}
        {minutes == null ? null : <Path d={arc(c, R, value, value + Math.max(10, minutes))} stroke={colors.goldBright} strokeWidth={22} strokeLinecap="round" fill="none" />}
        {/* Knob */}
        <Circle cx={knob.x} cy={knob.y} r={26} fill="url(#glow)" />
        <Circle cx={knob.x} cy={knob.y} r={15} fill={colors.goldBright} stroke="#FFFFFF" strokeWidth={3} />
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={value >= 360 && value < 1110 ? 'white-balance-sunny' : 'weather-night'} size={20} color={colors.gold} />
        <View style={{ maxWidth: size * 0.56 }}>
          <ClockTime v="displayHero" time={time} style={{ fontSize: 44, lineHeight: 52, textAlign: 'center' }} />
        </View>
        <T v="labelXs" color={colors.gold}>{label ?? partOfDay(value)}</T>
        {minutes == null ? null : <T v="bodySm" color={colors.textMuted} style={{ marginTop: 2 }}>about {Math.max(1, minutes)} min</T>}
      </View>
    </View>
  );
}

/** A legend for the prayer markers on the dial. */
export function DialLegend() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
      {PRAYERS.map((p) => (
        <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.emeraldBright }} />
          <T v="labelMd" color={colors.textMuted} style={{ fontSize: 11 }}>{p.name}</T>
          <ClockTime v="labelMd" color={colors.textMuted} time={p.time} style={{ fontSize: 11 }} />
        </View>
      ))}
    </View>
  );
}
