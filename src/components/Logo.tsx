// Tariq brand mark (a figure in sujood, white on gold), from assets/brand/logo.png.
// Source artwork: assets/brand/tariq-logo-source.png. Regenerate icons from it, not from logo.png.
// Shown only on Home (and the paywall), never in every screen header.
import { Image, View } from 'react-native';

export const LOGO = require('../../assets/brand/logo.png');

export function LogoMark({ size = 28 }: { size?: number }) {
  return <Image source={LOGO} style={{ width: size, height: size, borderRadius: size * 0.24 }} resizeMode="cover" />;
}

/** Logo with a hairline gold rim and soft glow, for the Home header. */
export function LogoBadge({ size = 44 }: { size?: number }) {
  return (
    <View
      style={{
        width: size + 4,
        height: size + 4,
        borderRadius: (size + 4) * 0.26,
        padding: 2,
        backgroundColor: 'rgba(245,200,105,0.18)',
        borderWidth: 1,
        borderColor: 'rgba(245,200,105,0.45)',
        shadowColor: '#F5C869',
        shadowOpacity: 0.35,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 0 },
      }}
    >
      <LogoMark size={size - 2} />
    </View>
  );
}
