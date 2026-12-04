// The three main features on Home (Tasbih, Tahajjud, Jannah), each with its own
// artwork from the screen it opens.
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';
import { GATES_OF_JANNAH, gateById } from '@/data/gates';
import { useJannah } from '@/data/JannahContext';
import { lastThird } from '@/data/tahajjud';
import { BEAD_TYPES } from '@/data/tasbih';
import { useEntitlement } from '@/premium/entitlement';
import { fonts, radius } from '@/theme/tokens';
import { Stars } from './Ambient';
import { GateArch } from './GateArch';
import { Worshipper } from './TahajjudBanner';
import { Icon, Row, T } from './ui';

type TileProps = { title: string; detail: string; href: Href; gradient: [string, string, ...string[]]; locked?: boolean; children: ReactNode };

function Tile({ title, detail, href, gradient, locked, children }: TileProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}${locked ? ', Tariq+' : ''}`}
      onPress={() => router.push(href)}
      style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}
    >
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ height: 152, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 104, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
        <View style={{ position: 'absolute', left: 10, right: 6, bottom: 9 }}>
          <T v="headlineSm" color="#fff" style={{ fontSize: 16, lineHeight: 21, fontFamily: fonts.bold }} numberOfLines={1}>{title}</T>
          <T v="bodySm" color="rgba(255,255,255,0.9)" style={{ fontSize: 12, lineHeight: 16 }} numberOfLines={1}>{detail}</T>
        </View>
        {locked ? (
          <View style={{ position: 'absolute', top: 6, left: 6, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(7,11,20,0.5)' }}>
            <Icon name="lock" size={10} color="#FDE68A" />
          </View>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}

const AQEEQ = BEAD_TYPES.find((b) => b.id === 'aqeeq') ?? BEAD_TYPES[0];

/** A short curve of real beads from the tasbih screen. */
function BeadArc() {
  return (
    <View style={{ width: 106, height: 104 }}>
      {Array.from({ length: 7 }, (_, i) => {
        const angle = ((i - 3) * 23 * Math.PI) / 180;
        return <Image key={i} source={AQEEQ.beads[i % 3]} style={{ position: 'absolute', width: 25, height: 25, left: 53 + 54 * Math.sin(angle) - 12.5, top: 20 + 54 * Math.cos(angle) - 12.5 }} />;
      })}
    </View>
  );
}

/** The user's target gate (or the first), with doors that open and close. */
function Gate() {
  const { targetGate } = useJannah();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setOpen((o) => !o), 2600);
    return () => clearInterval(t);
  }, []);
  return <GateArch gate={(targetGate && gateById(targetGate)) || GATES_OF_JANNAH[0]} width={54} open={open} light={0.6} showLabel={false} />;
}

export function HomeFeatures() {
  const { hasAccess } = useEntitlement();
  const { targetGate, stats } = useJannah();
  const deeds = targetGate ? stats(targetGate) : null;
  return (
    <Row gap={8}>
      <Tile title="Tasbih" detail="Count beads" href="/tasbih" gradient={['#059669', '#0F766E', '#115E59']}>
        <BeadArc />
      </Tile>
      <Tile title="Tahajjud" detail={`From ${lastThird().start}`} href="/tahajjud" gradient={['#312E81', '#7C3AED', '#BE185D']} locked={!hasAccess('tahajjud')}>
        <Stars count={10} />
        <View style={{ position: 'absolute', top: 8, right: 10 }}>
          <Icon name="moon-waning-crescent" size={20} color="#FDE68A" />
        </View>
        <View style={{ transform: [{ scale: 0.82 }], marginTop: 8 }}>
          <Worshipper />
        </View>
      </Tile>
      <Tile title="Jannah" detail={deeds && hasAccess('jannah') ? `${deeds.todayDone} of ${deeds.todayTotal} deeds` : '8 gates'} href="/jannah" gradient={['#1D4ED8', '#0369A1', '#155E75']} locked={!hasAccess('jannah')}>
        <Gate />
      </Tile>
    </Row>
  );
}
