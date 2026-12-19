// Sign in to Tariq. Everyone signs in before using the app; this is the only
// screen a signed-out user can open (see the Stack.Protected groups in _layout).
// Once signed in, the app keeps working offline with the saved session.
//
// Email and password, with a 6-digit code by email to prove the address of a new account or
// to choose a new password. Apple and Google buttons show when this build can use them
// (see lib/providerSignIn). Development builds also get a Test login.
import { router } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { Linking, Pressable, Text, TextInput, type TextInputProps, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Card, GoldButton, Icon, Row, Screen, T } from '@/components/ui';
import { LogoMark } from '@/components/Logo';
import { PRIVACY_URL, TERMS_URL } from '@/config';
import { appleButton, askApple, askGoogle, hasApple, hasGoogle } from '@/lib/providerSignIn';
import { ApiError, apiBase } from '@/server/api';
import { useAccount } from '@/server/account';
import { useOnboarding } from '@/data/onboarding';
import { colors, fonts, radius } from '@/theme/tokens';

const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

const fieldStyle = { color: colors.text, fontFamily: fonts.semibold, fontSize: 16, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: colors.glass1 } as const;

const Field = ({ style, ...p }: TextInputProps) => <TextInput placeholderTextColor={colors.textFaint} autoCapitalize="none" autoCorrect={false} {...p} style={[fieldStyle, style]} />;

/** Password box with an eye to show what was typed. `fresh` is for choosing a new one. */
function PasswordField({ fresh, ...p }: TextInputProps & { fresh?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <View style={{ justifyContent: 'center' }}>
      <Field accessibilityLabel="Password" secureTextEntry={!show} autoComplete={fresh ? 'new-password' : 'current-password'} textContentType={fresh ? 'newPassword' : 'password'} {...p} style={{ paddingRight: 48 }} />
      <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} onPress={() => setShow(!show)} hitSlop={8} style={{ position: 'absolute', right: 14 }}>
        <Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const TextLink = ({ before, label, onPress, disabled }: { before?: string; label: string; onPress: () => void; disabled?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} hitSlop={6} style={{ alignSelf: 'center', paddingVertical: 4 }}>
    <T v="bodySm" color={colors.textMuted}>
      {before}
      <T v="bodySm" color={disabled ? colors.textFaint : colors.gold} style={{ fontFamily: fonts.semibold }}>{label}</T>
    </T>
  </Pressable>
);

type Mode = 'signin' | 'signup' | 'forgot';
/** The server lets you ask for another code after this many seconds. */
const RESEND_AFTER = 45;

/** Sign in, create an account, or choose a new password. The last two end with an emailed code. */
function EmailForm({ startMode = 'signin' }: { startMode?: 'signin' | 'signup' }) {
  const { emailSignIn, emailSignUp, resetPassword, sendCode } = useAccount();
  const [mode, setMode] = useState<Mode>(startMode);
  /** True once a code is on its way: the form then asks for it. */
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const address = email.trim();

  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await work();
    } catch (x) {
      setErr(errText(x));
      // A code that is used up or cancelled can be replaced at once.
      if (x instanceof ApiError && x.code === 'CODE_EXPIRED') {
        setCode('');
        setWait(0);
      }
    } finally {
      setBusy(false);
    }
  };
  const go = (next: Mode) => {
    setMode(next);
    setSent(false);
    setCode('');
    setErr(null);
    if (mode === 'forgot' || next === 'forgot') setPassword('');
  };
  const askCode = () =>
    run(async () => {
      await sendCode(mode === 'signup' ? 'signup' : 'reset', address);
      setCode('');
      setSent(true);
      setWait(RESEND_AFTER);
    });

  const start = () => {
    if (mode === 'signup' && !name.trim()) return setErr('Type your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return setErr('Type a valid email address.');
    if (mode === 'signup' && password.length < 8) return setErr('Use at least 8 characters for your password.');
    if (mode === 'signin' && !password) return setErr('Type your password.');
    if (mode === 'signin') return run(() => emailSignIn(address, password)); // the app opens on its own once signed in
    askCode();
  };
  const finish = () => {
    if (code.length !== 6) return setErr('Type the 6-digit code from the email.');
    if (password.length < 8) return setErr('Use at least 8 characters for your password.');
    run(() => (mode === 'signup' ? emailSignUp(address, code, password, name) : resetPassword(address, code, password)));
  };

  if (sent) {
    return (
      <Card variant="raised" style={{ gap: 10 }}>
        <T v="headlineSm">Check your email</T>
        <T v="bodySm" color={colors.textMuted}>
          {mode === 'signup' ? 'We sent a 6-digit code to ' : 'If there is an account for this address, we sent a 6-digit code to '}
          <T v="bodySm" style={{ fontFamily: fonts.semibold }}>{address}</T>. It works for 10 minutes. Look in spam if you don’t see it.
        </T>
        <Field
          key="code"
          accessibilityLabel="6-digit code"
          value={code}
          onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoFocus
          style={{ fontSize: 26, letterSpacing: 10, textAlign: 'center' }}
        />
        {mode === 'forgot' ? <PasswordField fresh value={password} onChangeText={setPassword} placeholder="New password (8 or more characters)" onSubmitEditing={finish} /> : null}
        {err ? <T v="bodySm" color={colors.ember}>{err}</T> : null}
        <GoldButton label={busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Save password and sign in'} icon="check" onPress={finish} disabled={busy} />
        <TextLink before="No email? " label={wait ? `Send again in ${wait}s` : 'Send a new code'} onPress={askCode} disabled={busy || wait > 0} />
        <TextLink label="Change email address" onPress={() => go(mode)} disabled={busy} />
      </Card>
    );
  }

  const title = { signin: 'Sign in with email', signup: 'Create your account', forgot: 'Choose a new password' }[mode];
  const action = { signin: 'Sign in', signup: 'Continue', forgot: 'Email me a code' }[mode];
  return (
    <Card variant="raised" style={{ gap: 10 }}>
      <T v="headlineSm">{title}</T>
      {mode === 'forgot' ? <T v="bodySm" color={colors.textMuted}>Type the email address of your account and we’ll send you a code.</T> : null}
      {mode === 'signup' ? <Field key="name" accessibilityLabel="Your name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" autoComplete="name" textContentType="name" /> : null}
      <Field accessibilityLabel="Email" value={email} onChangeText={setEmail} placeholder="Email" autoComplete="email" keyboardType="email-address" textContentType={mode === 'signup' ? 'username' : 'emailAddress'} />
      {mode === 'forgot' ? null : (
        <PasswordField key={mode} fresh={mode === 'signup'} value={password} onChangeText={setPassword} placeholder={mode === 'signup' ? 'Password (8 or more characters)' : 'Password'} onSubmitEditing={start} />
      )}
      {err ? <T v="bodySm" color={colors.ember}>{err}</T> : null}
      <GoldButton label={busy ? 'One moment…' : action} icon={mode === 'signin' ? 'login' : mode === 'signup' ? 'arrow-right' : 'email-outline'} onPress={start} disabled={busy} />
      {mode === 'signin' ? <TextLink label="Forgot your password?" onPress={() => go('forgot')} disabled={busy} /> : null}
      {mode === 'signin' ? (
        <TextLink before="New to Tariq? " label="Create an account" onPress={() => go('signup')} disabled={busy} />
      ) : (
        <TextLink before={mode === 'signup' ? 'Already have an account? ' : undefined} label={mode === 'signup' ? 'Sign in' : 'Back to sign in'} onPress={() => go('signin')} disabled={busy} />
      )}
    </Card>
  );
}

const GoogleG = () => (
  <Svg width={18} height={18} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </Svg>
);

/** Apple first: its rules want it at least as prominent as the others on iPhone. */
function ProviderButtons() {
  const { appleSignIn, googleSignIn } = useAccount();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      await work();
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };
  const apple = () =>
    run(async () => {
      const r = await askApple();
      if (r) await appleSignIn(r);
    });
  const google = () =>
    run(async () => {
      const r = await askGoogle();
      if (r) await googleSignIn(r.idToken, r.name);
    });

  let appleView: ReactNode = null;
  if (hasApple) {
    const { AppleAuthenticationButton: Button, AppleAuthenticationButtonType: Type, AppleAuthenticationButtonStyle: Look } = appleButton();
    appleView = <Button buttonType={Type.CONTINUE} buttonStyle={Look.WHITE} cornerRadius={radius.lg} style={{ height: 50 }} onPress={apple} />;
  }
  return (
    <View style={{ gap: 10, opacity: busy ? 0.6 : 1 }}>
      <Row gap={10} style={{ paddingVertical: 4 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.glassStroke }} />
        <T v="labelMd" color={colors.textFaint}>or</T>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.glassStroke }} />
      </Row>
      {appleView}
      {hasGoogle ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Continue with Google" disabled={busy} onPress={google} style={({ pressed }) => ({ height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: radius.lg, backgroundColor: '#fff', opacity: pressed ? 0.85 : 1 })}>
          <GoogleG />
          <T v="bodyMd" color="#1F1F1F" style={{ fontFamily: fonts.semibold }}>Continue with Google</T>
        </Pressable>
      ) : null}
      {err ? <T v="bodySm" color={colors.ember} style={{ textAlign: 'center' }}>{err}</T> : null}
    </View>
  );
}

/** Shown before an account is made, whichever way someone signs in. */
function LegalNote() {
  if (!TERMS_URL || !PRIVACY_URL) return null;
  const link = (label: string, url: string) => <Text accessibilityRole="link" onPress={() => Linking.openURL(url)}><T v="bodySm" color={colors.gold}>{label}</T></Text>;
  return (
    <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>
      By continuing you agree to the {link('Terms of use', TERMS_URL)} and {link('Privacy policy', PRIVACY_URL)}.
    </T>
  );
}

/** Development only: signs in through the server's /auth/dev, as a free user or with Tariq+. */
function TestLogin() {
  const testSignIn = useAccount((a) => a.testSignIn);
  const [name, setName] = useState('');
  const [plus, setPlus] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      await testSignIn(name, plus); // the app opens on its own once signed in
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(false);
    }
  };
  const Tier = ({ on, label, sub }: { on: boolean; label: string; sub: string }) => {
    const picked = plus === on;
    return (
      <Pressable accessibilityRole="radio" accessibilityState={{ checked: picked }} onPress={() => setPlus(on)} style={{ flex: 1, gap: 2, padding: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: picked ? colors.gold : colors.glassStrokeStrong, backgroundColor: picked ? colors.goldSoft : 'transparent' }}>
        <T v="bodyMd" style={{ fontFamily: fonts.semibold }} color={picked ? colors.gold : colors.text}>{label}</T>
        <T v="bodySm" color={colors.textMuted}>{sub}</T>
      </Pressable>
    );
  };
  return (
    <Card variant="raised" style={{ gap: 10, borderStyle: 'dashed', borderColor: colors.emeraldStroke }}>
      <Row gap={8}>
        <Icon name="flask-outline" size={20} color={colors.emeraldBright} />
        <T v="headlineSm">Test login</T>
      </Row>
      <T v="bodySm" color={colors.textMuted}>Development builds only. The same name always signs in to the same test account, so use a different name on each phone to test friends and chat.</T>
      <TextInput accessibilityLabel="Test account name" value={name} onChangeText={setName} placeholder="Name, e.g. Zayd" placeholderTextColor={colors.textFaint} autoCapitalize="words" autoCorrect={false} onSubmitEditing={go} style={fieldStyle} />
      <Row gap={8}>
        <Tier on={false} label="Free" sub="Server says no Tariq+" />
        <Tier on label="Tariq+" sub="Sync, streaks, chat" />
      </Row>
      <GoldButton label={busy ? 'Signing in…' : `Sign in as ${plus ? 'Tariq+' : 'free'} user`} icon="login" onPress={go} disabled={busy || !name.trim()} />
      {err ? <T v="bodySm" color={colors.ember}>{err}</T> : null}
      <T v="bodySm" color={colors.textFaint}>Server: {apiBase()}</T>
    </Card>
  );
}

export default function SignIn() {
  // Right after onboarding, open the form the person picked there ("Create my account" or "Sign in").
  const mode = useOnboarding((o) => o.startMode);
  const guest = useOnboarding((o) => o.guest);
  // Opened from inside the app by a guest: go back there. Otherwise the app opens first, then this screen gives way.
  const skip = () => {
    if (guest && router.canGoBack()) return router.back();
    useOnboarding.getState().continueAsGuest();
    setTimeout(() => router.replace('/'), 0);
  };
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 32, paddingBottom: 8 }}>
        <LogoMark size={56} />
        <T v="headlineLg" style={{ textAlign: 'center' }}>Welcome to Tariq</T>
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Friends, posts and messages need an account. Prayer times, the Quran and your own logs don’t.</T>
      </View>
      <EmailForm startMode={mode === 'signup' ? 'signup' : 'signin'} />
      {hasApple || hasGoogle ? <ProviderButtons /> : null}
      <TextLink label={guest ? 'Not now' : 'Continue without an account'} onPress={skip} />
      <LegalNote />
      {__DEV__ ? <TestLogin /> : null}
    </Screen>
  );
}
