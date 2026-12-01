// An animated gate: arch frame, two doors that swing open when selected,
// light behind the doors in the gate's colour, and a pulsing glow when it's
// the user's target gate.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import type { JannahGate } from '@/data/gates';
import { colors } from '@/theme/tokens';
import { Icon, T } from './ui';

export function GateArch({
  gate,
  width = 72,
  open,
  targeted,
  light = 0,
  onPress,
  showLabel = true,
}: {
  gate: JannahGate;
  width?: number;
  open?: boolean;
  targeted?: boolean;
  /** 0..1, how much light this gate has gathered (days of striving) */
  light?: number;
  onPress?: () => void;
  showLabel?: boolean;
}) {
  const height = width * 1.35;
  const doors = useRef(new Animated.Value(open ? 1 : 0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(doors, { toValue: open ? 1 : 0, useNativeDriver: true, friction: 7, tension: 40 }).start();
  }, [open, doors]);

  useEffect(() => {
    if (!targeted) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [targeted, pulse]);

  const doorScale = doors.interpolate({ inputRange: [0, 1], outputRange: [1, 0.12] });
  const glowOpacity = targeted ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.95] }) : 0.12 + light * 0.5;
  const glowScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const r = width / 2;

  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ width: width + 16, height: height + 16, alignItems: 'center', justifyContent: 'flex-end' }}>
        {/* Glow */}
        <Animated.View
          style={{
            position: 'absolute',
            bottom: 0,
            width: width + 16,
            height: height + 16,
            borderTopLeftRadius: r + 8,
            borderTopRightRadius: r + 8,
            borderRadius: 10,
            backgroundColor: gate.color,
            opacity: glowOpacity,
            transform: [{ scale: targeted ? glowScale : 1 }],
            shadowColor: gate.color,
            shadowOpacity: 0.9,
            shadowRadius: 18,
          }}
        />
        {/* Arch */}
        <View
          style={{
            width,
            height,
            marginBottom: 8,
            borderTopLeftRadius: r,
            borderTopRightRadius: r,
            borderBottomLeftRadius: 4,
            borderBottomRightRadius: 4,
            borderWidth: 2,
            borderColor: open || targeted ? gate.color : 'rgba(245,200,105,0.55)',
            overflow: 'hidden',
            backgroundColor: colors.void,
          }}
        >
          {/* Light behind the doors */}
          <LinearGradient colors={[`${gate.color}`, `${gate.color}55`, '#0B1528']} style={{ position: 'absolute', inset: 0 }} />
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={gate.icon} size={width * 0.34} color="#fff" />
          </View>
          {/* Doors */}
          <View style={{ flex: 1, flexDirection: 'row' }}>
            {(['left', 'right'] as const).map((side) => (
              <Animated.View
                key={side}
                style={{
                  flex: 1,
                  backgroundColor: '#141C30',
                  borderColor: 'rgba(245,200,105,0.35)',
                  borderLeftWidth: side === 'right' ? 0.5 : 0,
                  borderRightWidth: side === 'left' ? 0.5 : 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  transformOrigin: side === 'left' ? 'left' : 'right',
                  transform: [{ scaleX: doorScale }],
                }}
              >
                <View style={{ width: '55%', height: '55%', borderWidth: 1, borderColor: 'rgba(245,200,105,0.25)', borderRadius: 3 }} />
                <View style={{ position: 'absolute', [side === 'left' ? 'right' : 'left']: 3, width: 3, height: 8, borderRadius: 2, backgroundColor: colors.gold }} />
              </Animated.View>
            ))}
          </View>
        </View>
        {targeted ? (
          <View style={{ position: 'absolute', top: -2, backgroundColor: gate.color, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 }}>
            <T v="labelXs" color={colors.onGold} style={{ fontSize: 8 }}>Target</T>
          </View>
        ) : null}
      </View>
      {showLabel ? (
        <T v="labelXs" color={open ? gate.color : colors.textMuted} style={{ fontSize: 9, textAlign: 'center', width: width + 16 }} numberOfLines={2}>
          {gate.name.replace(/^(Al-)?Bab /, '')}
        </T>
      ) : null}
    </Pressable>
  );
}
