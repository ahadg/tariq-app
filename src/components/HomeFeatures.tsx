// The three main features on Home (Tasbih, Tahajjud, Jannah), with Tasbih
// largest and the other two showing artwork from the screen they open.
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { GATES_OF_JANNAH, gateById } from '@/data/gates';
import { useJannah } from '@/data/JannahContext';
import { lastThird } from '@/data/tahajjud';
import { useEntitlement } from '@/premium/entitlement';
import { fonts, radius } from '@/theme/tokens';
import { Stars } from './Ambient';
import { GateArch } from './GateArch';
import { Worshipper } from './TahajjudBanner';
import { Icon, Row, T } from './ui';
import { fmtTime } from '@/lib/timeFormat';

const HEIGHT = 120;

type TileProps = { title: string; detail: string; href: Href; gradient: [string, string, ...string[]]; locked?: boolean; children: ReactNode };

function Tile({ title, detail, href, gradient, locked, children }: TileProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${detail}${locked ? ', Tariq+' : ''}`}
      onPress={() => router.push(href)}
      style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}
    >
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ height: HEIGHT, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 78, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
        <View style={{ position: 'absolute', left: 8, right: 4, bottom: 7 }}>
          <T v="headlineSm" color="#fff" style={{ fontSize: 14, lineHeight: 18, fontFamily: fonts.bold }} numberOfLines={1}>{title}</T>
          <T v="bodySm" color="rgba(255,255,255,0.9)" style={{ fontSize: 11, lineHeight: 14 }} numberOfLines={1}>{detail}</T>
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

function TasbihCard() {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Tasbih" onPress={() => router.push('/tasbih')} style={({ pressed }) => ({ flex: 2, opacity: pressed ? 0.85 : 1 })}>
      <LinearGradient
        colors={['#10B981', '#0EA5A4', '#F5C869']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ height: HEIGHT, borderRadius: radius.lg, padding: 14, justifyContent: 'space-between' }}
      >
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="fingerprint" size={24} color="#fff" />
          </View>
          <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, backgroundColor: 'rgba(7,11,20,0.25)' }}>
            <T v="labelXs" color="#fff">Count</T>
          </View>
        </Row>
        <View>
          <T v="headlineMd" color="#fff">Tasbih</T>
          <T v="bodySm" color="rgba(255,255,255,0.9)" numberOfLines={1}>33 · 100 · your own count</T>
        </View>
      </LinearGradient>
    </Pressable>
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
  return <GateArch gate={(targetGate && gateById(targetGate)) || GATES_OF_JANNAH[0]} width={38} open={open} light={0.6} showLabel={false} />;
}

export function HomeFeatures() {
  const { hasAccess } = useEntitlement();
  const { targetGate, stats } = useJannah();
  const deeds = targetGate ? stats(targetGate) : null;
  return (
    <Row gap={8}>
      <TasbihCard />
      <Tile title="Tahajjud" detail={`From ${fmtTime(lastThird().start)}`} href="/tahajjud" gradient={['#312E81', '#7C3AED', '#BE185D']} locked={!hasAccess('tahajjud')}>
        <Stars count={10} />
        <View style={{ position: 'absolute', top: 6, right: 7 }}>
          <Icon name="moon-waning-crescent" size={16} color="#FDE68A" />
        </View>
        <View style={{ transform: [{ scale: 0.64 }], marginTop: 6 }}>
          <Worshipper />
        </View>
      </Tile>
      <Tile title="Jannah" detail={deeds && hasAccess('jannah') ? `${deeds.todayDone}/${deeds.todayTotal} deeds` : '8 gates'} href="/jannah" gradient={['#1D4ED8', '#0369A1', '#155E75']} locked={!hasAccess('jannah')}>
        <Gate />
      </Tile>
    </Row>
  );
}
