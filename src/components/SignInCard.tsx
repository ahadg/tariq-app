// Shown to someone using Tariq without an account, in place of a part that needs one.
import { router } from 'expo-router';
import { Card, GoldButton, Icon, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

export function SignInCard({ title, body }: { title: string; body: string }) {
  return (
    <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.lg }}>
      <Icon name="account-circle-outline" size={30} color={colors.gold} />
      <T v="headlineSm" style={{ textAlign: 'center' }}>{title}</T>
      <T v="bodySm" color={colors.textMuted} style={{ textAlign: 'center' }}>{body}</T>
      <GoldButton label="Sign in or create an account" icon="login" onPress={() => router.push('/sign-in')} style={{ alignSelf: 'stretch' }} />
    </Card>
  );
}
