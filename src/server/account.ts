// The signed-in account. Only the user id and name are kept in AsyncStorage;
// the tokens themselves are in secure storage (see api.ts).
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useEntitlementStore } from '@/premium/entitlement';
import { api, loadTokens, saveTokens, setOnSignedOut, type Tokens } from './api';

/** How this account signed in. Each one ends in the same `finish` below, so a
 *  new way to sign in (email code, ...) only needs its own server call. */
export type SignInMethod = 'test' | 'apple' | 'google' | 'email';

/** What every /auth/* sign-in answers. /auth/dev also says whether the user has Plus. */
type SignInResult = Tokens & { plus?: Plus };
type Plus = { active: boolean; expiresAt?: string | null };

type State = {
  userId: string | null;
  name: string | null;
  pushToken: string | null;
  method: SignInMethod | null;
  /** Tariq+ as the server sees it; null until known. */
  plus: boolean | null;
  /** Your profile picture ("/v1/avatars/..."), or null for the default avatar. */
  avatarUrl: string | null;
};
type Actions = {
  /** Development only (the server needs ALLOW_DEV_LOGIN=true): signs in as a
   *  test user named `name`, as a free user or with Tariq+. The same name is
   *  always the same test account. */
  testSignIn: (name: string, plus: boolean) => Promise<void>;
  /** identityToken from expo-apple-authentication. Apple gives the name only on the first sign-in. */
  appleSignIn: (identityToken: string, name?: string) => Promise<void>;
  /** idToken from Google Sign-In. */
  googleSignIn: (idToken: string, name?: string) => Promise<void>;
  /** New account with email and password (8+ characters). */
  emailSignUp: (email: string, password: string, name: string) => Promise<void>;
  emailSignIn: (email: string, password: string) => Promise<void>;
  // Email code (OTP) sign-in can go here later, as its own method that ends in `finish`.
  /** Asks the server whether this account has Tariq+. */
  refreshPlus: () => Promise<void>;
  /** Uploads a profile picture (base64 JPEG, already cropped and resized; see lib/avatarPicker). */
  setAvatar: (base64: string) => Promise<void>;
  /** Back to the default avatar. */
  removeAvatar: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Deletes the account and everything the server keeps for it, then signs out. */
  deleteAccount: () => Promise<void>;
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
    (set, get) => {
      /** Every sign-in method ends here: keep the tokens, then say hello to the server. */
      const finish = async (r: SignInResult, method: SignInMethod, name?: string) => {
        await saveTokens({ accessToken: r.accessToken, refreshToken: r.refreshToken, userId: r.userId });
        set({ userId: r.userId, name: name?.trim() || get().name, method, plus: r.plus ? r.plus.active : null });
        await get().hello();
        if (r.plus === undefined) await get().refreshPlus();
        else keepPlus(r.plus);
      };
      /** What the server says about Tariq+, for this screen and for everything the app locks. */
      const keepPlus = (p: Plus) => {
        set({ plus: p.active });
        useEntitlementStore.getState().setServer({ active: p.active, expiresAt: p.expiresAt ?? null });
      };
      const deviceName = Platform.OS;
      return {
        userId: null,
        name: null,
        pushToken: null,
        method: null,
        plus: null,
        avatarUrl: null,
        testSignIn: async (name, plus) => {
          const subject = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          if (!subject) throw new Error('Type a name, for example Zayd.');
          const r = await api<SignInResult>('/auth/dev', { method: 'POST', auth: false, body: { subject, plus } });
          await finish(r, 'test', name);
        },
        appleSignIn: async (identityToken, name) => {
          await finish(await api<SignInResult>('/auth/apple', { method: 'POST', auth: false, body: { identityToken, deviceName } }), 'apple', name);
        },
        googleSignIn: async (idToken, name) => {
          await finish(await api<SignInResult>('/auth/google', { method: 'POST', auth: false, body: { idToken, deviceName } }), 'google', name);
        },
        emailSignUp: async (email, password, name) => {
          const r = await api<SignInResult>('/auth/email/signup', { method: 'POST', auth: false, body: { email: email.trim(), password, name: name.trim() || undefined, deviceName } });
          await finish(r, 'email', name);
        },
        emailSignIn: async (email, password) => {
          await finish(await api<SignInResult>('/auth/email/signin', { method: 'POST', auth: false, body: { email: email.trim(), password, deviceName } }), 'email');
        },
        refreshPlus: async () => {
          if (!get().userId) return;
          const me = await api<{ plus: Plus; avatarUrl?: string | null }>('/me').catch(() => null);
          if (!me) return;
          set({ avatarUrl: me.avatarUrl ?? null });
          keepPlus(me.plus);
        },
        setAvatar: async (base64) => {
          const r = await api<{ avatarUrl: string }>('/me/avatar', { method: 'PUT', body: { image: base64 } });
          set({ avatarUrl: r.avatarUrl });
        },
        removeAvatar: async () => {
          await api('/me/avatar', { method: 'DELETE' });
          set({ avatarUrl: null });
        },
        signOut: async () => {
          const t = await loadTokens();
          const push = get().pushToken;
          if (push) await api(`/me/devices/${encodeURIComponent(push)}`, { method: 'DELETE' }).catch(() => {});
          if (t) await api('/auth/logout', { method: 'POST', auth: false, body: { refreshToken: t.refreshToken } }).catch(() => {});
          await saveTokens(null);
          set({ userId: null, name: null, pushToken: null, method: null, plus: null, avatarUrl: null });
          onSignOut.forEach((fn) => fn());
        },
        deleteAccount: async () => {
          await api('/me', { method: 'DELETE' });
          // The account, its sessions and push tokens are already gone on the server.
          await saveTokens(null);
          set({ userId: null, name: null, pushToken: null, method: null, plus: null, avatarUrl: null });
          onSignOut.forEach((fn) => fn());
        },
        hello: async () => {
          if (!get().userId) return;
          const name = get().name ?? undefined;
          await api('/me/profile', { method: 'PUT', body: { displayName: name, timezone: timeZone() } }).catch(() => {});
          // Your picture or Tariq+ may have changed on another phone.
          await get().refreshPlus();
          const token = await getPushToken(true);
          if (token) {
            await api('/me/devices', { method: 'POST', body: { token, platform: Platform.OS } }).catch(() => {});
            set({ pushToken: token });
          }
        },
      };
    },
    {
      name: 'tariq.account.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ userId, name, pushToken, method, plus, avatarUrl }) => ({ userId, name, pushToken, method, plus, avatarUrl }),
    },
  ),
);

setOnSignedOut(() => {
  useAccount.setState({ userId: null, pushToken: null, method: null, plus: null, avatarUrl: null });
  onSignOut.forEach((fn) => fn());
});
