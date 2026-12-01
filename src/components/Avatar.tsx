import { View } from 'react-native';
import { colors } from '@/theme/tokens';
import { T } from './ui';

export function Avatar({ name, size = 56, ring = colors.gold }: { name: string; size?: number; ring?: string }) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: ring,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T v="headlineSm" color={ring}>{initials}</T>
    </View>
  );
}
