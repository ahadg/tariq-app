// Qibla direction (free), opened from Home. The bearing is calculated for the
// place set in Prayer settings. TODO: phone heading, so the arrow turns with it.
import { View } from 'react-native';
import { AppHeader, Card, Icon, Screen, T } from '@/components/ui';
import { currentPlace, usePrayerSettings } from '@/data/prayerSettings';
import { colors, space } from '@/theme/tokens';

const KAABA = { lat: 21.4225, lon: 39.8262 };
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle bearing to the Kaaba, in degrees clockwise from true north. */
function qiblaBearing({ lat, lon }: { lat: number; lon: number }) {
  const dLon = rad(KAABA.lon - lon);
  const y = Math.sin(dLon);
  const x = Math.cos(rad(lat)) * Math.tan(rad(KAABA.lat)) - Math.sin(rad(lat)) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export default function QiblaScreen() {
  const place = currentPlace(usePrayerSettings());
  const bearing = Math.round(qiblaBearing({ lat: place.lat, lon: place.lng }));
  return (
    <Screen>
      <AppHeader back subtitle="Qibla" right={<View />} />
      <Card variant="raised" style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
        <View style={{ width: 200, height: 200, borderRadius: 100, borderWidth: 1, borderColor: colors.goldStroke, alignItems: 'center', justifyContent: 'center' }}>
          <T v="labelMd" color={colors.textMuted} style={{ position: 'absolute', top: 10 }}>N</T>
          <View style={{ transform: [{ rotate: `${bearing}deg` }] }}>
            <Icon name="navigation" size={72} color={colors.gold} />
          </View>
        </View>
        <T v="headlineLg">{bearing}° from north</T>
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>
          For {place.name}. Point the N at true north, then face the arrow. It doesn’t turn with your phone yet.
        </T>
      </Card>
    </Screen>
  );
}
