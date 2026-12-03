// A string of tasbih beads on a curved rope. Tap, or pull down, to slide the next
// bead across the gap; push up to take one back. A single animated value (the number
// of beads passed) drives every bead, so it stays smooth on the native thread.
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, PanResponder, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { DIVIDER, type BeadType } from '@/data/tasbih';
import { SLIDE_MS } from '@/data/useTasbih';

const SIZE = 48;
const GAP = 58;
const CURVE = 330;
const IMAM_SPACE = 30;
const DIVIDER_SPACE = 12;

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Distances along the rope. Beads are numbered; "joint" k sits between beads k-1 and k. */
function layout(pitch: number, target: number) {
  const group = target === 33 ? 11 : 33;
  const dividers = Math.ceil(target / group) - 1;
  const bead = (i: number) => {
    const round = Math.floor(i / target);
    return i * pitch + round * IMAM_SPACE + (round * dividers + Math.floor(mod(i, target) / group)) * DIVIDER_SPACE;
  };
  const joint = (k: number) => (bead(k - 1) + bead(k)) / 2;
  return {
    beadAt: (i: number, passed: number) => bead(i) - joint(passed) + (i >= passed ? GAP / 2 : -GAP / 2),
    jointAt: (k: number, passed: number, imam: boolean) => joint(k) - joint(passed) + (k > passed ? GAP / 2 : k === passed && imam ? 0 : -GAP / 2),
    kind: (k: number) => (mod(k, target) === 0 ? ('imam' as const) : mod(mod(k, target), group) === 0 ? ('divider' as const) : null),
  };
}

type ItemProps = { type: BeadType; target: number; index: number; joint?: 'imam' | 'divider'; pos: Animated.Value; reach: number; cx: number; cy: number; sway: Animated.Value };

const Item = memo(function Item({ type, target, index, joint, pos, reach, cx, cy, sway }: ItemProps) {
  const transform = useMemo(() => {
    const l = layout(SIZE * type.height, target);
    const at = (p: number) => (joint ? l.jointAt(index, p, joint === 'imam') : l.beadAt(index, p));
    const input: number[] = [];
    const x: number[] = [];
    const y: number[] = [];
    const r: string[] = [];
    for (let p = index - reach; p <= index + reach; p += 0.25) {
      const a = Math.floor(p);
      const s = at(a) + (at(a + 1) - at(a)) * (p - a);
      const angle = s / CURVE;
      input.push(p);
      x.push(cx - CURVE * (1 - Math.cos(angle)));
      y.push(cy - CURVE * Math.sin(angle));
      r.push(`${-angle}rad`);
    }
    const rotate = joint === 'imam' ? [] : [{ rotate: pos.interpolate({ inputRange: input, outputRange: r }) }];
    return [{ translateX: pos.interpolate({ inputRange: input, outputRange: x }) }, { translateY: pos.interpolate({ inputRange: input, outputRange: y }) }, ...rotate];
  }, [type, target, index, joint, pos, reach, cx, cy]);

  return (
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform }}>
      {joint === 'imam' ? (
        <>
          <Animated.Image
            source={type.tassel}
            style={{ position: 'absolute', left: 36, top: 0, width: 32, height: 90, transformOrigin: 'top', transform: [{ rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['-5deg', '5deg'] }) }] }}
          />
          <Image source={type.imam} style={{ position: 'absolute', left: -6, top: -18, width: 60, height: 36 }} />
        </>
      ) : joint ? (
        <Image source={DIVIDER} style={{ position: 'absolute', left: -SIZE / 2, top: -7, width: SIZE, height: 14 }} />
      ) : (
        <Image source={type.beads[mod(index * 7 + Math.floor(index / 3), 3)]} style={{ position: 'absolute', left: -SIZE / 2, top: -SIZE / 2, width: SIZE, height: SIZE }} />
      )}
    </Animated.View>
  );
});

export function TasbihStrand({ type, target, total, onNext, onUndo }: { type: BeadType; target: number; total: number; onNext: () => void; onUndo: () => void }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const pos = useRef(new Animated.Value(total)).current;
  const sway = useRef(new Animated.Value(0)).current;
  const shown = useRef(total);
  const latest = useRef({ total, onNext, onUndo });
  latest.current = { total, onNext, onUndo };

  const settle = (to: number) => Animated.spring(pos, { toValue: to, speed: 24, bounciness: 9, useNativeDriver: true });

  useEffect(() => {
    if (Math.abs(total - shown.current) > 1) pos.setValue(total);
    else if (total > shown.current) {
      // Slide, knock into the pile and nudge it, then come to rest.
      Animated.sequence([Animated.timing(pos, { toValue: total + 0.06, duration: SLIDE_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }), settle(total)]).start();
    } else settle(total).start();
    shown.current = total;
    Animated.sequence([
      Animated.timing(sway, { toValue: total % 2 ? 1 : -1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(sway, { toValue: 0, friction: 2.5, tension: 24, useNativeDriver: true }),
    ]).start();
  }, [total]); // eslint-disable-line react-hooks/exhaustive-deps

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dy) < 8) return;
        const { total: n } = latest.current;
        pos.setValue(n + Math.max(n > 0 ? -0.9 : 0, Math.min(0.9, g.dy / 110)));
      },
      onPanResponderRelease: (_, g) => {
        const { total: n, onNext: next, onUndo: undo } = latest.current;
        if (g.dy > 30 || (Math.abs(g.dy) < 8 && Math.abs(g.dx) < 8)) next();
        else if (g.dy < -30 && n > 0) undo();
        else settle(n).start();
      },
    }),
  ).current;

  const pitch = SIZE * type.height;
  const reach = Math.ceil((box.h / 2 + SIZE) / pitch) + 2;
  const cx = box.w * 0.64;
  const cy = box.h / 2;
  const l = layout(pitch, target);
  const common = { type, target, pos, reach, cx, cy, sway };

  const ropeEnd = (s: number) => `${cx - CURVE * (1 - Math.cos(s / CURVE))} ${cy - CURVE * Math.sin(s / CURVE)}`;
  const rope = `M ${ropeEnd(cy + 70)} A ${CURVE} ${CURVE} 0 0 1 ${ropeEnd(-cy - 70)}`;

  return (
    <View
      {...pan.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel="Next bead"
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={onNext}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ flex: 1, overflow: 'hidden' }}
    >
      {box.h ? (
        <View pointerEvents="none" style={{ flex: 1 }}>
          <Svg width={box.w} height={box.h} style={{ position: 'absolute' }}>
            <Path d={rope} stroke="#05070F" strokeWidth={7} fill="none" opacity={0.5} />
            <Path d={rope} stroke={type.rope} strokeWidth={4.5} fill="none" />
            <Path d={rope} stroke="#fff" strokeWidth={4.5} strokeDasharray="2 3.5" fill="none" opacity={0.22} />
          </Svg>
          {Array.from({ length: reach * 2 }, (_, n) => total - reach + n).map((i) => {
            const joint = l.kind(i);
            return [
              joint ? <Item key={`j${i}`} {...common} index={i} joint={joint} /> : null,
              <Item key={`b${i}`} {...common} index={i} />,
            ];
          })}
        </View>
      ) : null}
    </View>
  );
}
