// The signed-in account. Only the user id and name are kept in AsyncStorage;
// the tokens themselves are in secure storage (see api.ts).
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { api, loadTokens, saveTokens, setOnSignedOut, type Tokens } from './api';

type State = {
  userId: string | null;
  name: string | null;
  pushToken: string | null;
};
type Actions = {
  /** Development only: POST /auth/dev, with Tariq Plus for testing. */
  devSignIn: (subject: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** On every launch: time zone (and name) to the server, and this phone's push token. */
  hello: () => Promise<void>;
};

export const timeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

/** Expo push token for this phone, or null (web, simulator or no permission). */
export async function getPushToken(ask: boolean): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  if (Platform.OS === 'android') {
    // Friend streak pushes from the server use this channel.
    await Notifications.setNotificationChannelAsync('buddies', { name: 'Friend streaks', importance: Notifications.AndroidImportance.HIGH, sound: 'default' }).catch(() => {});
  }
  let perm = await Notifications.getPermissionsAsync().catch(() => null);
  if (!perm?.granted && ask) perm = await Notifications.requestPermissionsAsync().catch(() => null);
  if (!perm?.granted) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null; // e.g. iOS simulator
  }
}

/** Other stores register here to forget the account's data on sign-out. */
export const onSignOut: (() => void)[] = [];

export const useAccount = create<State & Actions>()(
  persist(
    (set, get) => ({
      userId: null,
      name: null,
      pushToken: null,
      devSignIn: async (subject, name) => {
        const t = await api<Tokens>('/auth/dev', { method: 'POST', auth: false, body: { subject, plus: true } });
        await saveTokens(t);
        set({ userId: t.userId, name: name.trim() || subject });
        await get().hello();
      },
      signOut: async () => {
        const t = await loadTokens();
        const push = get().pushToken;
        if (push) await api(`/me/devices/${encodeURIComponent(push)}`, { method: 'DELETE' }).catch(() => {});
        if (t) await api('/auth/logout', { method: 'POST', auth: false, body: { refreshToken: t.refreshToken } }).catch(() => {});
        await saveTokens(null);
        set({ userId: null, name: null, pushToken: null });
        onSignOut.forEach((fn) => fn());
      },
      hello: async () => {
        if (!get().userId) return;
        const name = get().name ?? undefined;
        await api('/me/profile', { method: 'PUT', body: { displayName: name, timezone: timeZone() } }).catch(() => {});
        const token = await getPushToken(true);
        if (token) {
          await api('/me/devices', { method: 'POST', body: { token, platform: Platform.OS } }).catch(() => {});
          set({ pushToken: token });
        }
      },
    }),
    { name: 'tariq.account.v1', storage: createJSONStorage(() => AsyncStorage), partialize: ({ userId, name, pushToken }) => ({ userId, name, pushToken }) },
  ),
);

setOnSignedOut(() => useAccount.setState({ userId: null, pushToken: null }));
