// Finding people through the server: search by name, suggested companions
// (same city or country), members nearby, and friend requests ("send salam").
// Tariq+ only: the server answers 403 PLUS_REQUIRED otherwise.
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { onSignOut } from './account';
import { api, ApiError } from './api';

export type ServerPerson = {
  id: string;
  name: string;
  /** Profile picture path, or null for the default avatar. */
  avatarUrl?: string | null;
  city: string | null;
  country: string | null;
  online: boolean;
  me: boolean;
  isFriend: boolean;
  request: { id: string; direction: 'sent' | 'received' } | null;
  status: string | null;
  interests: string[];
  shares: Record<string, boolean>;
  stats: Record<string, number>;
  /** whole km, or null when unknown or not shared */
  distanceKm: number | null;
};
export type Scope = 'city' | 'country' | 'everywhere';
export type FriendRequest = { id: string; createdAt: string; person: ServerPerson };

const qs = (o: Record<string, string | number | undefined | null>) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');

export const isServerId = (id?: string) => !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export const needsPlus = (e: unknown) => e instanceof ApiError && e.code === 'PLUS_REQUIRED';
export const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
/** "Lahore, PK" */
export const placeOf = (p: { city: string | null; country: string | null }) => [p.city, p.country].filter(Boolean).join(', ');

export const searchPeople = (q: string) => api<{ people: ServerPerson[] }>(`/people/search?${qs({ q })}`).then((r) => r.people);
export const suggestedPeople = (scope: Scope, interest?: string | null) =>
  api<{ people: ServerPerson[]; needsLocation: boolean }>(`/people/suggested?${qs({ scope, interest, limit: 10 })}`);
export const nearbyPeople = (radiusKm: number, interest?: string | null) =>
  api<{ people: ServerPerson[]; needsLocation: boolean }>(`/people/nearby?${qs({ radiusKm, interest })}`);
export const getPerson = (id: string) => api<ServerPerson>(`/people/${id}`);
export const unfriend = (id: string) => api(`/friends/${id}`, { method: 'DELETE' });

/** Friend requests, shared by the Ummah tab and member pages. */
type RequestsState = {
  received: FriendRequest[];
  sent: FriendRequest[];
  load: () => Promise<void>;
  /** "Send salam". Returns 'friends' when they had already sent you one. */
  salam: (personId: string) => Promise<'sent' | 'friends'>;
  accept: (requestId: string) => Promise<ServerPerson>;
  remove: (requestId: string) => Promise<void>;
  clear: () => void;
};
export const useFriendRequests = create<RequestsState>()((set, get) => ({
  received: [],
  sent: [],
  load: async () => {
    const r = await api<{ received: FriendRequest[]; sent: FriendRequest[] }>('/friend-requests').catch(() => null);
    if (r) set(r);
  },
  salam: async (personId) => {
    const r = await api<{ status: 'sent' | 'friends' }>(`/people/${personId}/request`, { method: 'POST' });
    get().load();
    return r.status;
  },
  accept: async (requestId) => {
    const p = await api<ServerPerson>(`/friend-requests/${requestId}/accept`, { method: 'POST' });
    set({ received: get().received.filter((x) => x.id !== requestId) });
    return p;
  },
  remove: async (requestId) => {
    await api(`/friend-requests/${requestId}`, { method: 'DELETE' });
    set({ received: get().received.filter((x) => x.id !== requestId), sent: get().sent.filter((x) => x.id !== requestId) });
  },
  clear: () => set({ received: [], sent: [] }),
}));
onSignOut.push(() => useFriendRequests.getState().clear());

/** About 1 km: the exact position never leaves the phone. The server rounds the same way. */
const rough = (deg: number) => Math.round(deg * 100) / 100;

/**
 * Tells the server roughly where you are (city, country, and a position
 * rounded to about 1 km), or that you're hidden. Asks for location permission
 * if needed. Returns the place name, or null if there's no location.
 */
export async function shareLocation(visible: boolean, withDistance: boolean): Promise<string | null> {
  if (!visible) {
    await api('/me/location', { method: 'PUT', body: { discoverable: false } });
    return null;
  }
  let perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) {
    await api('/me/location', { method: 'PUT', body: { discoverable: true } });
    return null;
  }
  const pos =
    (await Location.getLastKnownPositionAsync({ maxAge: 60 * 60 * 1000 }).catch(() => null)) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  const { latitude: lat, longitude: lng } = pos.coords;
  let city: string | undefined;
  let country: string | undefined;
  if (Platform.OS !== 'web') {
    const [g] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }).catch(() => []);
    city = g?.city ?? g?.subregion ?? g?.region ?? undefined;
    country = g?.isoCountryCode?.toUpperCase() ?? undefined;
  }
  await api('/me/location', {
    method: 'PUT',
    body: { discoverable: true, city, country, ...(withDistance ? { lat: rough(lat), lng: rough(lng) } : { lat: null, lng: null }) },
  });
  return placeOf({ city: city ?? null, country: country ?? null }) || null;
}

/** What other members see on your profile: share switches, shared stats and interests. */
export const publishProfile = (body: { shares: Record<string, boolean>; stats?: Record<string, number>; interests?: string[]; status?: string }) =>
  api('/me/public', { method: 'PUT', body }).catch(() => {});
