// The phone's own Apple and Google sign-in windows. Each gives a signed token that our
// server checks (see appleSignIn and googleSignIn in server/account.ts).
//
// Google needs two client ids from Google Cloud. They aren't secret:
//   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID  (both phones; the token is made out to this one)
//   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID  (iPhone; app.config.js also needs it while building)
// A button is only shown when it can work, so a build without them simply has no Google button.
import { requireOptionalNativeModule } from 'expo';
import { Platform, TurboModuleRegistry } from 'react-native';

const WEB_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const IOS_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

// Loaded only when the app was built with them; an older build would crash on import.
const apple = () => require('expo-apple-authentication') as typeof import('expo-apple-authentication');
const google = () => require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');

export const hasApple = Platform.OS === 'ios' && !!requireOptionalNativeModule('ExpoAppleAuthentication');
export const hasGoogle =
  (Platform.OS === 'ios' ? !!IOS_ID && !!WEB_ID : Platform.OS === 'android' && !!WEB_ID) && !!TurboModuleRegistry.get('RNGoogleSignin');

/** Apple's own button, as its rules ask. Only use it when `hasApple`. */
export const appleButton = () => apple();

export type AppleResult = { identityToken: string; authorizationCode?: string; name?: string };

/** Null when the person closed the window. */
export async function askApple(): Promise<AppleResult | null> {
  const { signInAsync, AppleAuthenticationScope: S } = apple();
  try {
    const c = await signInAsync({ requestedScopes: [S.FULL_NAME, S.EMAIL] });
    if (!c.identityToken) throw new Error('Apple didn’t confirm who you are. Please try again.');
    // Apple only gives the name the very first time.
    const name = [c.fullName?.givenName, c.fullName?.familyName].filter(Boolean).join(' ');
    return { identityToken: c.identityToken, authorizationCode: c.authorizationCode ?? undefined, name: name || undefined };
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === 'ERR_REQUEST_CANCELED') return null;
    // Also what Apple says when this iPhone isn't signed in to an Apple account.
    if (code === 'ERR_REQUEST_UNKNOWN') throw new Error('Apple sign-in didn’t work. Check that this iPhone is signed in to your Apple account in Settings.');
    throw e;
  }
}

let configured = false;
/** Null when the person closed the window. */
export async function askGoogle(): Promise<{ idToken: string; name?: string } | null> {
  const { GoogleSignin, statusCodes } = google();
  if (!configured) {
    GoogleSignin.configure({ webClientId: WEB_ID, iosClientId: IOS_ID });
    configured = true;
  }
  try {
    if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const r = await GoogleSignin.signIn();
    if (r.type !== 'success') return null;
    if (!r.data.idToken) throw new Error('Google didn’t confirm who you are. Please try again.');
    return { idToken: r.data.idToken, name: r.data.user.name ?? undefined };
  } catch (e) {
    const code = String((e as { code?: string | number }).code ?? '');
    if (code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS) return null;
    if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error('Google sign-in needs Google Play services on this phone. You can use your email instead.');
    // 10 means the app's signing key or package isn't registered in Google Cloud.
    if (code === '10' || code === 'DEVELOPER_ERROR') throw new Error(__DEV__ ? 'Google doesn’t know this build (DEVELOPER_ERROR). Add its SHA-1 to an Android client in Google Cloud.' : 'Google sign-in isn’t available right now. You can use your email instead.');
    throw e;
  }
}

/** So the next person gets to choose an account instead of going straight into this one. */
export async function forgetGoogle() {
  if (hasGoogle) await google().GoogleSignin.signOut().catch(() => {});
}
