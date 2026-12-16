// A member's public profile, from the server. `/member/me` previews your own:
// the same stats others see, from this phone.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Stars } from '@/components/Ambient';
import { MyAvatar } from '@/components/Avatar';
import { PublicStats } from '@/components/PublicStats';
import { ServerMember } from '@/components/ServerMember';
import { AppHeader, GhostButton, Pill, Row, Screen, T } from '@/components/ui';
import { useDiscovery } from '@/data/discovery';
import { useSocial } from '@/data/social';
import { usePublicStats } from '@/data/usePublicStats';
import { useAccount } from '@/server/account';
import { colors, radius, space } from '@/theme/tokens';

export default function MemberProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return id === 'me' ? <MyPublicProfile /> : <ServerMember id={id} />;
}

function MyPublicProfile() {
  const name = useAccount((a) => a.name) ?? 'Tariq member';
  const interests = useDiscovery((d) => d.interests);
  const { myShares } = useSocial();
  const stats = usePublicStats();
  return (
    <Screen>
      <AppHeader back subtitle="Your public profile" />
      <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.goldStroke }}>
        <LinearGradient colors={['#2A2140', '#14213D', '#0B1528']} style={{ padding: space.lg, alignItems: 'center', gap: 8 }}>
          <Stars count={16} />
          <MyAvatar size={84} ring={colors.emeraldBright} fallbackName={name} />
          <T v="headlineMd">{name}</T>
          {interests.length ? (
            <Row gap={6} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
              {interests.map((i) => (
                <Pill key={i} label={i} tone="gold" />
              ))}
            </Row>
          ) : null}
        </LinearGradient>
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="headlineSm">What others see</T>
        <GhostButton label="Edit sharing" icon="eye-settings-outline" onPress={() => router.navigate('/profile')} />
      </Row>
      <PublicStats shares={myShares} stats={stats} empty="You keep your stats private." />
      <T v="bodySm" color={colors.textFaint} style={{ textAlign: 'center' }}>Shared to inspire, not to compare. Deeds are for Allah alone.</T>
    </Screen>
  );
}
