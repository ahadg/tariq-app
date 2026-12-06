// Floating bottom bar: a frosted pill that hovers a little above the bottom of
// the screen, icons only, with a soft gold glow behind the active tab.
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/tokens';
import { Icon, type IconName, T } from './ui';

export const BAR_HEIGHT = 60;
const SIDE = 18;

/** How far the pill sits above the bottom edge. */
export const barBottom = (safeBottom: number) => (safeBottom > 0 ? safeBottom - 8 : 14);

export type TabIcon = { outline: IconName; filled: IconName };

function Item({ focused, icon, label, badge, onPress, onLongPress }: { focused: boolean; icon: TabIcon; label: string; badge?: number; onPress: () => void; onLongPress: () => void }) {
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: focused ? 1 : 0, friction: 6, tension: 120, useNativeDriver: true }).start();
  }, [focused, v]);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge ? `${label}, ${badge} unread` : label}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.item}
    >
      <Animated.View style={[styles.glow, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]} />
      <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
        <Icon name={focused ? icon.filled : icon.outline} size={26} color={focused ? colors.goldBright : 'rgba(226,232,240,0.62)'} />
      </Animated.View>
      {badge ? (
        <View style={styles.badge}>
          <T v="labelXs" color="#fff" style={{ fontSize: 10, lineHeight: 13, letterSpacing: 0 }}>{badge > 9 ? '9+' : badge}</T>
        </View>
      ) : null}
    </Pressable>
  );
}

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, icons, badges }: BottomTabBarProps & { icons: Record<string, TabIcon>; badges: Record<string, number | undefined> }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: barBottom(insets.bottom) }]}>
      <View style={styles.shadow}>
        <View style={styles.pill}>
          <BlurView intensity={Platform.OS === 'android' ? 0 : 40} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: Platform.OS === 'android' ? 'rgba(10,15,28,0.96)' : 'rgba(10,15,28,0.72)' }]} />
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const { options } = descriptors[route.key];
            const onPress = () => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                Haptics.selectionAsync().catch(() => {});
                navigateToTab(route.key);
              }
            };
            const onLongPress = () => emitter.emit({ type: 'tabLongPress', target: route.key });
            return (
              <Item
                key={route.key}
                focused={focused}
                icon={icons[route.name] ?? { outline: 'circle-outline', filled: 'circle' }}
                label={typeof options.title === 'string' ? options.title : route.name}
                badge={badges[route.name]}
                onPress={onPress}
                onLongPress={onLongPress}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: SIDE, right: SIDE },
  shadow: {
    borderRadius: BAR_HEIGHT / 2,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 14,
  },
  pill: {
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(253,230,138,0.16)',
  },
  item: { flex: 1, height: BAR_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', left: 3, right: 3, height: 46, borderRadius: 23, backgroundColor: 'rgba(253,230,138,0.14)', borderWidth: StyleSheet.hairlineWidth * 2, borderColor: 'rgba(253,230,138,0.22)' },
  badge: {
    position: 'absolute',
    top: 9,
    left: '54%',
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.ember,
    borderWidth: 2,
    borderColor: '#0A0F1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
