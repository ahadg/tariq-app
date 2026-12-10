// Finds where the person is, for prayer times and the Qibla.
//
// Asks for location once (while the app is in use only), reads the position, and
// names it with the phone's reverse geocoder. If permission is refused, or there's
// no fix, we fall back to the nearest listed city for the phone's time zone, and
// the person can choose their city in Prayer settings.
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { PLACES, placeFromTimezone } from '@/data/places';
import type { SavedPlace } from '@/data/prayerSettings';

export const canUseGps = true;

const phoneTz = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return '';
  }
};

/** The listed city closest to a point (for a name when the geocoder has none). */
function nearest(lat: number, lng: number) {
  const d = (p: { lat: number; lng: number }) => (p.lat - lat) ** 2 + ((p.lng - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
  return PLACES.reduce((a, b) => (d(b) < d(a) ? b : a));
}

const fromTimezone = (): SavedPlace => ({ ...placeFromTimezone(), source: 'timezone' });

/** `ask`: show the permission prompt if we haven't been told yet. */
export async function detectPlace(ask = true): Promise<SavedPlace> {
  try {
    let perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted && ask && perm.canAskAgain) perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return fromTimezone();

    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 6 * 60 * 60 * 1000 }).catch(() => null)) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    const { latitude: lat, longitude: lng } = pos.coords;
    const near = nearest(lat, lng);

    let name = '';
    let country = '';
    let cc = '';
    if (Platform.OS !== 'web') {
      const [g] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }).catch(() => []);
      name = g?.city ?? g?.subregion ?? g?.region ?? '';
      country = g?.country ?? '';
      cc = g?.isoCountryCode ?? '';
    }
    return {
      name: name || `Near ${near.name}`,
      country: country || near.country,
      cc: (cc || near.cc).toUpperCase(),
      lat: Math.round(lat * 1e4) / 1e4,
      lng: Math.round(lng * 1e4) / 1e4,
      tz: phoneTz() || near.tz,
      source: 'gps',
    };
  } catch {
    return fromTimezone();
  }
}
