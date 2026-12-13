// Someone's avatar: their profile picture if they uploaded one, otherwise a
// default that is generated here from their user id (no network, no service).
// The defaults are non-figural on purpose: Islamic geometry, crescents,
// lanterns, arches and domes in the app's gold / emerald / night palette,
// some with the person's initial. The same id always gives the same avatar.
import { useId, useState } from 'react';
import { Image, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { apiBase } from '@/server/api';
import { useAccount } from '@/server/account';
import { colors, fonts } from '@/theme/tokens';

type Props = {
  name: string;
  /** User id: picks the default avatar. Falls back to the name. */
  id?: string | null;
  /** Profile picture: "/v1/avatars/..." from the server, or a full / local uri. */
  uri?: string | null;
  size?: number;
  ring?: string;
};

/** FNV-1a: a small, stable hash, so a seed always maps to the same design. */
function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Background (inner, outer) and motif colours, all from the app's palette.
const GROUNDS: [string, string][] = [
  ['#16473A', '#07140F'], // emerald night
  ['#22305A', '#070B14'], // midnight
  ['#4A3815', '#0F0B04'], // deep gold
  ['#134049', '#050F12'], // teal
  ['#2C2050', '#0A0714'], // dusk
  ['#1F3A2C', '#070B14'], // olive night
];
const INKS = [colors.gold, colors.emeraldBright, colors.sand, colors.goldBright, '#7FD8BE'];

/** Points of a regular star polygon (n points, outer r1, inner r2) around 50,50. */
function star(n: number, r1: number, r2: number, rot = -90) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

/** A crescent: the part of circle 1 outside circle 2, as one path (no cut-out
 *  disc, so it sits cleanly on the gradient). Circle 2's centre must be inside circle 1. */
function crescent(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const mx = x1 + (a * dx) / d;
  const my = y1 + (a * dy) / d;
  const p = [mx + (h * dy) / d, my - (h * dx) / d].map((v) => v.toFixed(2)).join(' ');
  const q = [mx - (h * dy) / d, my + (h * dx) / d].map((v) => v.toFixed(2)).join(' ');
  return `M${p} A${r1} ${r1} 0 1 0 ${q} A${r2} ${r2} 0 1 1 ${p} Z`;
}

/** `initial`: the person's initial sits in the middle. `spin`: radially
 *  symmetric, so it can be turned a little per person. */
type Motif = { draw: (ink: string) => React.ReactNode; initial: boolean; spin?: boolean };

const MOTIFS: Motif[] = [
  // Rub el Hizb: two overlapping squares, an eight-pointed star.
  {
    initial: true,
    spin: true,
    draw: (ink) => (
      <G>
        <Rect x={24} y={24} width={52} height={52} fill={ink} fillOpacity={0.12} stroke={ink} strokeWidth={3} />
        <Rect x={24} y={24} width={52} height={52} fill={ink} fillOpacity={0.12} stroke={ink} strokeWidth={3} transform="rotate(45 50 50)" />
        <Circle cx={50} cy={50} r={17} fill="none" stroke={ink} strokeOpacity={0.5} strokeWidth={1.5} />
      </G>
    ),
  },
  // Crescent and star.
  {
    initial: false,
    draw: (ink) => (
      <G>
        <Path d={crescent(45, 52, 27, 56, 45, 23)} fill={ink} />
        <Polygon points={star(4, 9, 3)} fill={ink} transform="translate(17 -16)" />
      </G>
    ),
  },
  // Lantern (fanous) with a glowing centre.
  {
    initial: false,
    draw: (ink) => (
      <G>
        <Circle cx={50} cy={17} r={4} fill="none" stroke={ink} strokeWidth={2.5} />
        <Path d="M40 30 L50 21 L60 30 Z" fill={ink} />
        <Path d="M38 32 H62 L66 44 V64 L58 76 H42 L34 64 V44 Z" fill={ink} fillOpacity={0.14} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M50 32 V76 M34 50 H66" stroke={ink} strokeOpacity={0.45} strokeWidth={1.5} />
        <Circle cx={50} cy={54} r={8} fill={ink} fillOpacity={0.9} />
        <Path d="M44 80 H56" stroke={ink} strokeWidth={3} strokeLinecap="round" />
      </G>
    ),
  },
  // Mihrab arch.
  {
    initial: true,
    draw: (ink) => (
      <G>
        <Path d="M26 80 V50 Q26 26 50 16 Q74 26 74 50 V80 Z" fill={ink} fillOpacity={0.12} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
        <Path d="M34 80 V52 Q34 34 50 26 Q66 34 66 52 V80" fill="none" stroke={ink} strokeOpacity={0.45} strokeWidth={1.5} />
      </G>
    ),
  },
  // Khatam: an eight-pointed girih star in an octagon.
  {
    initial: true,
    spin: true,
    draw: (ink) => (
      <G>
        <Polygon points={star(8, 36, 26, -90)} fill={ink} fillOpacity={0.12} stroke={ink} strokeWidth={3} strokeLinejoin="round" />
        <Polygon points={star(8, 20, 20, -90)} fill="none" stroke={ink} strokeOpacity={0.45} strokeWidth={1.5} />
      </G>
    ),
  },
  // Rosette: eight overlapping circles around a small star, like a tile pattern.
  {
    initial: false,
    spin: true,
    draw: (ink) => (
      <G>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <Circle key={i} cx={50 + 15 * Math.cos(a)} cy={50 + 15 * Math.sin(a)} r={15} fill="none" stroke={ink} strokeOpacity={0.7} strokeWidth={1.8} />;
        })}
        <Polygon points={star(8, 11, 6)} fill={ink} />
      </G>
    ),
  },
  // Dome with a crescent finial.
  {
    initial: false,
    draw: (ink) => (
      <G>
        <Path d="M50 14 V24" stroke={ink} strokeWidth={2.5} />
        <Path d={crescent(50, 13, 5.5, 52.5, 11.5, 4.6)} fill={ink} />
        <Path d="M24 62 Q24 32 50 26 Q76 32 76 62 Z" fill={ink} fillOpacity={0.9} />
        <Rect x={20} y={62} width={60} height={6} rx={1.5} fill={ink} />
        <Rect x={26} y={70} width={48} height={12} fill={ink} fillOpacity={0.25} stroke={ink} strokeWidth={2} />
        <Path d="M44 82 V76 Q50 70 56 76 V82" fill={ink} />
      </G>
    ),
  },
  // Tasbih: a ring of 33 beads.
  {
    initial: true,
    spin: true,
    draw: (ink) => (
      <G>
        {Array.from({ length: 33 }, (_, i) => {
          const a = (i / 33) * Math.PI * 2 - Math.PI / 2;
          return <Circle key={i} cx={50 + 29 * Math.cos(a)} cy={50 + 29 * Math.sin(a)} r={i === 0 ? 4 : 2.6} fill={ink} fillOpacity={i === 0 ? 1 : 0.75} />;
        })}
      </G>
    ),
  },
];

export const initialOf = (name: string) => (name.trim().match(/[\p{L}\p{N}]/u)?.[0] ?? '·').toUpperCase();

/** The generated default, as a square SVG. Exported for previews. */
export function DefaultAvatar({ seed, name, size }: { seed: string; name: string; size: number }) {
  const gid = `av${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const h = hash(seed);
  const [inner, outer] = GROUNDS[h % GROUNDS.length];
  const ink = INKS[(h >>> 4) % INKS.length];
  const motif = MOTIFS[(h >>> 8) % MOTIFS.length];
  const tilt = ((h >>> 12) % 4) * 11.25; // a little turn, so two people with the same motif still differ
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id={gid} cx="50%" cy="40%" r="65%">
            <Stop offset="0" stopColor={inner} />
            <Stop offset="1" stopColor={outer} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={100} fill={`url(#${gid})`} />
        {/* faint background star, like a tile behind the motif */}
        <Polygon points={star(8, 62, 46)} fill="none" stroke={ink} strokeOpacity={0.08} strokeWidth={2} transform={`rotate(${tilt + 11.25} 50 50)`} />
        <G transform={motif.spin ? `rotate(${tilt} 50 50)` : undefined}>{motif.draw(ink)}</G>
      </Svg>
      {motif.initial ? (
        <Text style={{ fontFamily: fonts.semibold, fontSize: size * 0.3, lineHeight: size * 0.38, color: ink, includeFontPadding: false }} allowFontScaling={false}>
          {initialOf(name)}
        </Text>
      ) : null}
    </View>
  );
}

/** Server paths ("/v1/avatars/...") are on the Tariq server; other uris are used as they are. */
export const avatarSource = (uri: string) => ({ uri: uri.startsWith('/') ? `${apiBase()}${uri}` : uri });

export function Avatar({ name, id, uri, size = 56, ring = colors.gold }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const showPhoto = !!uri && failed !== uri;
  const inner = size - 4; // inside the 2 px ring
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: ring,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
      accessibilityLabel={`${name}'s picture`}
    >
      {showPhoto ? (
        <Image source={avatarSource(uri!)} style={{ width: inner, height: inner }} onError={() => setFailed(uri!)} />
      ) : (
        <DefaultAvatar seed={id || name} name={name} size={inner} />
      )}
    </View>
  );
}

/** The signed-in person's own avatar (their picture, or their default). */
export function MyAvatar({ size, ring, fallbackName = 'Traveler' }: { size?: number; ring?: string; fallbackName?: string }) {
  const { userId, name, avatarUrl } = useAccount();
  return <Avatar id={userId} name={name ?? fallbackName} uri={avatarUrl} size={size} ring={ring} />;
}
