// Talks to the Tariq backend (tariq-backend). Tokens live in the phone's
// secure storage; on web (development only) they live in localStorage.
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** EXPO_PUBLIC_API_URL wins. In development the app uses the Mac that runs
 *  Metro, on port 3000, so a phone on the same Wi‑Fi reaches the local backend.
 *  On the Android emulator localhost is the emulator itself; 10.0.2.2 is the Mac. */
export function apiBase(): string {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env) return env.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (Platform.OS === 'web') return 'http://localhost:3000';
  const local = !host || host === 'localhost' || host === '127.0.0.1';
  if (local && isAndroidEmulator()) return 'http://10.0.2.2:3000';
  return `http://${host ?? 'localhost'}:3000`;
}

/** A real phone on USB also sees Metro as localhost, but 10.0.2.2 leads nowhere there. */
function isAndroidEmulator() {
  if (Platform.OS !== 'android') return false;
  const { Model, Fingerprint } = Platform.constants;
  return /sdk|emulator/i.test(Model) || /generic|emulator|sdk_gphone/i.test(Fingerprint);
}

const KEY = 'tariq.tokens.v1';
export type Tokens = { accessToken: string; refreshToken: string; userId: string };

export async function loadTokens(): Promise<Tokens | null> {
  try {
    const raw = Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) : await SecureStore.getItemAsync(KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

export async function saveTokens(t: Tokens | null) {
  const raw = t ? JSON.stringify(t) : null;
  if (Platform.OS === 'web') {
    if (raw) globalThis.localStorage?.setItem(KEY, raw);
    else globalThis.localStorage?.removeItem(KEY);
    return;
  }
  if (raw) await SecureStore.setItemAsync(KEY, raw);
  else await SecureStore.deleteItemAsync(KEY);
}

export class ApiError extends Error {
  constructor(public status: number, public code: string | undefined, message: string) {
    super(message);
  }
}

let refreshing: Promise<Tokens | null> | null = null;

async function refresh(t: Tokens): Promise<Tokens | null> {
  refreshing ??= (async () => {
    const res = await fetch(`${apiBase()}/v1/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: t.refreshToken }) }).catch(() => null);
    // Offline, or the server is down or restarting: keep the tokens and try later.
    if (!res || res.status === 429 || res.status >= 500) return t;
    if (!res.ok) {
      await saveTokens(null);
      onSignedOut?.();
      return null;
    }
    const next = (await res.json()) as Tokens;
    await saveTokens(next);
    return next;
  })().finally(() => (refreshing = null));
  return refreshing;
}

/** Set by the account store, so an expired session signs the app out. */
let onSignedOut: (() => void) | undefined;
export const setOnSignedOut = (fn: () => void) => (onSignedOut = fn);

/** JSON request to /v1/<path>. Refreshes the access token once on 401. */
export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = init;
  const send = (t: Tokens | null) =>
    fetch(`${apiBase()}/v1${path}`, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(auth && t ? { Authorization: `Bearer ${t.accessToken}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  let tokens = auth ? await loadTokens() : null;
  if (auth && !tokens) throw new ApiError(401, 'SIGNED_OUT', 'Not signed in');
  let res = await send(tokens).catch(() => {
    throw new ApiError(0, 'OFFLINE', `Can't reach the Tariq server at ${apiBase()}`);
  });
  if (res.status === 401 && auth && tokens) {
    tokens = await refresh(tokens);
    if (!tokens) throw new ApiError(401, 'SIGNED_OUT', 'Please sign in again');
    res = await send(tokens);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    throw new ApiError(res.status, data?.code, msg || `Request failed (${res.status})`);
  }
  return data as T;
}
