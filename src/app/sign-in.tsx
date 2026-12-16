// Sign in to Tariq. Everyone signs in before using the app; this is the only
// screen a signed-out user can open (see the Stack.Protected groups in _layout).
// Once signed in, the app keeps working offline with the saved session.
//
// Email and password works now. Apple and Google are listed but not switched
// on yet; each calls its own method on useAccount (appleSignIn, googleSignIn),
// and the rest of the app doesn't change. Development builds also get a Test login.
import { useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { Card, GoldButton, Icon, type IconName, Row, Screen, T } from '@/components/ui';
import { LogoMark } from '@/components/Logo';
import { apiBase } from '@/server/api';
import { useAccount } from '@/server/account';
import { useOnboarding } from '@/data/onboarding';
import { colors, fonts, radius } from '@/theme/tokens';

const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

function ProviderButton({ icon, label, onPress, soon }: { icon: IconName; label: string; onPress?: () => void; soon?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: soon }}
      disabled={soon}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: colors.glass1, opacity: soon ? 0.5 : pressed ? 0.8 : 1 })}
    >
      <Icon name={icon} size={22} color={colors.text} />
      <T v="bodyMd" style={{ flex: 1, fontFamily: fonts.semibold }}>{label}</T>
      {soon ? <T v="labelMd" color={colors.textFaint}>Coming soon</T> : null}
    </Pressable>
  );
}

const fieldStyle = { color: colors.text, fontFamily: fonts.semibold, fontSize: 16, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.glassStrokeStrong, backgroundColor: colors.glass1 } as const;

/** Sign in, or create an account, with email and password. */
function EmailForm({ startMode = 'signin' }: { startMode?: 'signin' | 'signup' }) {
  const { emailSignIn, emailSignUp } = useAccount();
  const [mode, setMode] = useState<'signin' | 'signup'>(startMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const signup = mode === 'signup';

  const go = async () => {
    const e = email.trim();
    if (signup && !name.trim()) return setErr('Type your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return setErr('Type a valid email address.');
    if (signup && password.length < 8) return setErr('Use at least 8 characters for your password.');
    if (!password) return setErr('Type your password.');
    setBusy(true);
    setErr(null);
    try {
      if (signup) await emailSignUp(e, password, name);
      else await emailSignIn(e, password); // the app opens on its own once signed in
    } catch (x) {
      setErr(errText(x));
    } finally {
      setBusy(false);
    }
  };
  const switchMode = () => {
    setMode(signup ? 'signin' : 'signup');
    setErr(null);
  };

  return (
    <Card variant="raised" style={{ gap: 10 }}>
      <T v="headlineSm">{signup ? 'Create your account' : 'Sign in with email'}</T>
      {signup ? <TextInput accessibilityLabel="Your name" value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.textFaint} autoCapitalize="words" autoComplete="name" textContentType="name" style={fieldStyle} /> : null}
      <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={colors.textFaint} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" textContentType={signup ? 'username' : 'emailAddress'} style={fieldStyle} />
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          accessibilityLabel="Password"
          value={password}
          onChangeText={setPassword}
          placeholder={signup ? 'Password (8 or more characters)' : 'Password'}
          placeholderTextColor={colors.textFaint}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={signup ? 'new-password' : 'current-password'}
          textContentType={signup ? 'newPassword' : 'password'}
          onSubmitEditing={go}
          style={{ ...fieldStyle, paddingRight: 48 }}
        />
        <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} onPress={() => setShow(!show)} hitSlop={8} style={{ position: 'absolute', right: 14 }}>
          <Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
        </Pressable>
      </View>
      {err ? <T v="bodySm" color={colors.ember}>{err}</T> : null}
      <GoldButton label={busy ? (signup ? 'Creating account…' : 'Signing in…') : signup ? 'Create account' : 'Sign in'} icon={signup ? 'account-plus-outline' : 'login'} onPress={go} disabled={busy} />
      <Pressable accessibilityRole="button" onPress={switchMode} style={{ alignSelf: 'center', paddingVertical: 4 }}>
        <T v="bodySm" color={colors.textMuted}>
          {signup ? 'Already have an account? ' : 'New to Tariq? '}
          <T v="bodySm" color={colors.gold} style={{ fontFamily: fonts.semibold }}>{signup ? 'Sign in' : 'Create an account'}</T>
        </T>
      </Pressable>
    </Card>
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
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 32, paddingBottom: 8 }}>
        <LogoMark size={56} />
        <T v="headlineLg" style={{ textAlign: 'center' }}>Welcome to Tariq</T>
        <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>Sign in or create your account to begin. Once you’re in, the app keeps working offline.</T>
      </View>
      <EmailForm startMode={mode === 'signup' ? 'signup' : 'signin'} />
      {/* Apple and Google aren't switched on yet. Store reviewers reject "coming soon" buttons, so only development builds show them. */}
      {__DEV__ ? (
        <>
          <Row gap={10} style={{ paddingVertical: 4 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.glassStroke }} />
            <T v="labelMd" color={colors.textFaint}>or</T>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.glassStroke }} />
          </Row>
          {Platform.OS === 'ios' ? <ProviderButton icon="apple" label="Continue with Apple" soon /> : null}
          <ProviderButton icon="google" label="Continue with Google" soon />
        </>
      ) : null}
      {__DEV__ ? <TestLogin /> : null}
    </Screen>
  );
}
