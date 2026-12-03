"""Renders the tasbih beads, imam beads, tassels and divider, and synthesises each
bead type's click sounds. Everything is original. Run: python3 scripts/make-tasbih-assets.py"""
import os, wave
import numpy as np
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tasbih')
SS = 3  # supersampling
LATTICE = np.random.default_rng(7).random((32, 32, 32))

def noise(p, f, seed=0):
    q = p * f + np.array([11.3, 22.6, 33.9]) + seed * 5.17
    i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = np.abs(1 - dx - t[..., 0]) * np.abs(1 - dy - t[..., 1]) * np.abs(1 - dz - t[..., 2])
                out = out + w * LATTICE[(i[..., 0] + dx) % 32, (i[..., 1] + dy) % 32, (i[..., 2] + dz) % 32]
    return out

def fbm(p, f, seed=0, octaves=4):
    return sum(noise(p, f * 2 ** o, seed + o) * 0.5 ** o for o in range(octaves)) / sum(0.5 ** o for o in range(octaves))

def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return np.array(a) * (1 - t[..., None]) + np.array(b) * t[..., None]

def grid(w, h, sx, sy):
    x = np.linspace(-sx, sx, w * SS); y = np.linspace(sy, -sy, h * SS)
    return np.meshgrid(x, y)

# ---- shapes: return surface point, normal, coverage ----
def superellipsoid(X, Y, a, b, e=2.0, lump=0, seed=0):
    if lump:
        ang = np.arctan2(Y, X)
        k = 1 + lump * (np.sin(ang * 3 + seed) * 0.6 + np.sin(ang * 5 + seed * 2.1) * 0.4)
        a, b = a * k, b * k
    u = np.abs(X / a) ** 2 + 0 * Y
    v = np.abs(Y / b) ** e
    r = np.clip(1 - v, 0, 1) ** (2 / e)          # cross-section radius squared at this height
    z2 = r - u
    Z = a * np.sqrt(np.clip(z2, 0, None))
    dr = (2 / e) * np.clip(1 - v, 1e-4, 1) ** (2 / e - 1) * e * np.abs(Y / b) ** (e - 1) * np.sign(Y) / b
    N = unit(np.stack([2 * X / a ** 2, dr, 2 * Z / a ** 2], -1))
    return np.stack([X, Y, Z], -1), N, z2 > 0

def faceted(X, Y, r=0.95):
    ns = [(0, 1, 0), (0, -1, 0)]
    for lat, n, off in [(58, 6, 0), (30, 9, .5), (0, 9, 0), (-30, 9, .5), (-58, 6, 0)]:
        for k in range(n):
            t = 2 * np.pi * (k + off) / n + 0.2; l = np.radians(lat)
            ns.append((np.cos(l) * np.sin(t), np.sin(l), np.cos(l) * np.cos(t)))
    ns = np.array(ns); d = r * 0.97
    front = np.full(X.shape, 9.0); back = np.full(X.shape, -9.0); idx = np.zeros(X.shape, int); side = np.ones(X.shape, bool)
    for i, (a, b, c) in enumerate(ns):
        rest = d - a * X - b * Y
        if c > 1e-3:
            z = rest / c; hit = z < front; front = np.where(hit, z, front); idx = np.where(hit, i, idx)
        elif c < -1e-3: back = np.maximum(back, rest / c)
        else: side &= rest > 0
    P = np.stack([X, Y, front], -1)
    soft = unit(P * 0.18 + ns[idx])               # slightly rounded facet edges
    return P, soft, (front > back) & side, idx

# ---- lighting ----
L = unit(np.array([-0.5, 0.65, 0.7]))
def env(r):
    win = smooth(.34, .44, r[..., 1]) * smooth(.95, .84, r[..., 1]) * smooth(-.78, -.68, r[..., 0]) * smooth(.02, -.08, r[..., 0]) * (r[..., 2] > -.2)
    strip = smooth(.62, .72, r[..., 0]) * smooth(.95, .86, r[..., 0]) * smooth(-.6, -.2, r[..., 1]) * .35
    return .10 + .22 * smooth(-.5, 1, r[..., 1]) + 1.5 * win + strip

def shade(P, N, M, albedo, gloss=.6, glow=None, metal=False):
    d = np.clip((N @ L) * .62 + .38, 0, 1) ** 1.4
    refl = 2 * N[..., 2:3] * N - np.array([0, 0, 1.])
    e = env(refl)
    fres = (.07 + .93 * (1 - np.clip(N[..., 2], 0, 1)) ** 4)
    if metal: col = albedo * (e[..., None] * 1.25 + .28 * d[..., None])
    else: col = albedo * (.07 + 1.35 * d ** 1.35)[..., None] + (gloss * e * (fres + .28 * (e > .8)))[..., None]
    if glow is not None: col = col + glow
    col *= (.28 + .72 * smooth(0, .62, N[..., 2]))[..., None]   # edge darkening so touching beads separate
    col = np.clip(col, 0, None); col = col / (1 + .22 * col)
    return np.dstack([np.clip(col, 0, 1) ** (1 / 1.9), M.astype(float)])

def save(name, rgba, w, h):
    im = Image.fromarray((np.clip(rgba, 0, 1) * 255).astype('uint8'), 'RGBA')
    # premultiply before shrinking, so edges don't pick up dark fringes
    a = np.asarray(im).astype(float); a[..., :3] *= a[..., 3:] / 255
    s = np.stack([np.asarray(Image.fromarray(a[..., i].astype('uint8')).resize((w, h), Image.LANCZOS)) for i in range(4)], -1).astype(float)
    s[..., :3] = np.where(s[..., 3:] > 0, s[..., :3] * 255 / np.maximum(s[..., 3:], 1), 0)
    Image.fromarray(np.clip(s, 0, 255).astype('uint8'), 'RGBA').save(os.path.join(OUT, name), optimize=True)

def through(N):  # light passing through and collecting on the far side from the lamp
    return np.clip(-(N[..., 0] * L[0] + N[..., 1] * L[1]) * 1.15 + .12, 0, 1) ** 1.6

# ---- materials: surface -> (albedo, gloss, glow) ----
def material(kind, P, N, s):
    if kind == 'olive':
        w = fbm(P, 2, s); q = np.hypot(P[..., 0] + .9 + .35 * w, P[..., 2] * .8 - .4) * 11 + w * 3 + P[..., 1] * .5
        g = .5 + .5 * np.sin(q * 3.1); fine = noise(P * np.array([9, 1.2, 9]), 1.6, s)
        return mix((.50, .25, .09), (.20, .075, .02), smooth(.5, 1, g) * .5 + fine * .35), .22, None
    if kind == 'aqeeq':
        b = fbm(P, 1.5, s); t = smooth(.4, .6, .5 + .5 * np.sin((P[..., 1] + b * 1.5) * 8))
        return mix((.50, .025, .012), (.30, .010, .008), t), .9, through(N)[..., None] * mix((1.0, .22, .04), (.8, .08, .02), t) * .7
    if kind == 'tiger':
        b = fbm(P, 1.6, s); q = P[..., 1] * 5 + P[..., 0] * 1.6 + b * 4
        t = .5 + .5 * np.sin(q * 4.6 + noise(P, 5, s) * 2); sheen = np.exp(-((N[..., 0] + .12 + .5 * (b - .5)) / .26) ** 2)
        a = mix((.10, .035, .010), (.66, .33, .05), smooth(0, 1, t)); return a * (.5 + 1.5 * sheen[..., None]), .8, None
    if kind == 'lapis':
        b = fbm(P, 2.2, s); a = mix((.010, .030, .22), (.05, .13, .52), smooth(.35, .7, b))
        a = mix(a, (.45, .52, .68), smooth(.70, .80, fbm(P, 1.7, s + 9)) * .7)
        gold = smooth(.80, .86, noise(P, 9, s + 3)) * smooth(.45, .6, noise(P, 2.2, s + 4))
        return mix(a, (.95, .66, .18), gold), .7, None
    if kind == 'turquoise':
        b = fbm(P, 2, s); a = mix((.05, .42, .42), (.16, .62, .60), smooth(.3, .7, b))
        vein = np.abs(fbm(P, 1.9, s + 5) - .5) + .03 * noise(P, 8, s)
        return mix(a, (.07, .035, .02), smooth(.034, .016, vein) * .92), .45, None
    if kind == 'amber':
        b = fbm(P, 1.7, s); fleck = smooth(.82, .88, noise(P, 6, s + 2))
        a = mix(mix((.55, .17, .012), (.75, .30, .03), b), (.22, .05, .01), fleck * .6)
        return a, .75, through(N)[..., None] * np.array((1.1, .52, .07)) * (.6 + .6 * b)[..., None]
    if kind == 'crystal':
        # cut glass: the far facets show through, bent differently by each near facet
        val = np.random.default_rng(s + 40).random(64) ** 1.5
        rnd = 0
        for k, bend, w in ((1.5, .5, .55), (2.3, -.9, .45)):
            far = faceted(np.mod(P[..., 0] * k - N[..., 0] * bend + 1, 1.8) - .9, np.mod(-P[..., 1] * k + N[..., 1] * bend + 1, 1.8) - .9)[3]
            rnd = rnd + w * val[far]
        tint = mix((.10, .19, .33), (1.15, 1.3, 1.45), smooth(.12, .85, rnd))
        tint = mix(tint, (.75, .55, 1.0), smooth(.5, .62, rnd) * smooth(.75, .62, rnd) * .35)
        return tint * .9, 1.0, np.full(P.shape, .05) + through(N)[..., None] * np.array((.3, .45, .65)) * .5

    if kind == 'onyx':
        b = fbm(P, 1.4, s); t = smooth(.06, .03, np.abs(P[..., 1] - .12 - .22 * (b - .5)))
        return mix((.010, .010, .014), (.42, .40, .38), t * .75), 1.0, None

# kind -> (half width, half height along the rope, superellipse power, lump)
SHAPES = {'olive': (.97, .97, 2, 0), 'tiger': (.80, .99, 3.2, 0), 'lapis': (.97, .97, 2, 0), 'turquoise': (.93, .86, 2.3, .045),
          'amber': (.82, .99, 2, 0), 'onyx': (.98, .60, 2.4, 0), 'aqeeq': None, 'crystal': None}

def beads():
    X, Y = grid(144, 144, 1, 1)
    for kind, sh in SHAPES.items():
        for v in range(3):
            if sh is None: P, N, M, _ = faceted(X, Y)
            else: P, N, M = superellipsoid(X, Y, *sh, seed=v * 2.3)
            a, g, glow = material(kind, P, N, v * 13 + 1)
            save(f'{kind}-{v + 1}.png', shade(P, N, M, a, g, glow), 144, 144)

def imams():
    """Turned minaret-shaped bead lying sideways: both rope ends enter on the left."""
    X, Y = grid(180, 108, 1.67, 1)
    t = (X + 1.6) / 3.2
    keys = [0, .04, .16, .30, .40, .46, .52, .60, .80, .93, 1]; rad = [0, .62, .88, .80, .50, .40, .56, .46, .34, .25, 0]
    R = np.interp(t, np.linspace(0, 1, 400), np.convolve(np.pad(np.interp(np.linspace(0, 1, 400), keys, rad), 8, 'edge'), np.ones(17) / 17, 'valid'))
    M = (np.abs(Y) < R) & (t > 0) & (t < 1); Z = np.sqrt(np.clip(R * R - Y * Y, 0, None))
    dR = np.gradient(R, axis=1) / (X[0, 1] - X[0, 0])
    N = unit(np.stack([-dR * R, Y, Z + 1e-4], -1)); P = np.stack([X, Y, Z], -1)
    for kind in SHAPES:
        a, g, glow = material(kind, P, N, 77)
        save(f'{kind}-imam.png', shade(P, N, M, a, g, glow), 180, 108)

def divider():
    X, Y = grid(144, 42, 1, .29)
    P, N, M = superellipsoid(X, Y, .84, .26, 2.6)
    save('divider.png', shade(P, N, M, np.ones(X.shape + (3,)) * np.array((1.0, .66, .24)), metal=True), 144, 42)

THREAD = {'olive': (120, 72, 36), 'aqeeq': (150, 20, 22), 'tiger': (176, 112, 30), 'lapis': (30, 58, 150), 'turquoise': (22, 130, 128),
          'amber': (206, 122, 26), 'crystal': (190, 205, 225), 'onyx': (52, 52, 62)}

def tassels():
    k = 4; W, H = 96, 270
    for kind, c in THREAD.items():
        r = np.random.default_rng(3); im = Image.new('RGBA', (W * k, H * k)); d = ImageDraw.Draw(im); cx = W * k / 2
        d.line([(cx, 0), (cx, 46 * k)], fill=tuple(int(v * .7) for v in c) + (255,), width=5 * k)
        for i in range(260):
            u = r.uniform(-1, 1); depth = np.sqrt(1 - u * u); s = .42 + .75 * depth * r.uniform(.7, 1.15) + (.14 if u < 0 else 0)
            col = tuple(int(min(255, v * s + 12 * depth)) for v in c) + (255,)
            end = (262 - 10 * u * u - r.uniform(0, 9)) * k; spread = 38 * k
            pts = [(cx + u * (13 * k + (spread - 13 * k) * (q ** .6)) + np.sin(q * 5 + i) * 1.2 * k, 66 * k + (end - 66 * k) * q) for q in np.linspace(0, 1, 14)]
            d.line(pts, fill=col, width=int(1.7 * k), joint='curve')
        im = im.resize((W, H), Image.LANCZOS)
        X, Y = grid(W, 60, 1, .625); P, N, M = superellipsoid(X, Y, .36, .56, 3.2)   # gold cap
        bands = .72 + .28 * (np.sin(Y * 38) > -.5); cap = shade(P, N, M, np.ones(X.shape + (3,)) * np.array((1, .66, .24)) * bands[..., None], metal=True)
        save('_cap.png', cap, W, 60); capim = Image.open(os.path.join(OUT, '_cap.png')); im.alpha_composite(capim, (0, 18))
        im.save(os.path.join(OUT, f'{kind}-tassel.png'), optimize=True)
    os.remove(os.path.join(OUT, '_cap.png'))

# ---- sounds: two beads knocking = a short burst plus a few damped resonances ----
RATE = 44100
#          base Hz, partial ratios,          decay s, brightness, burst
VOICES = {'olive': (820, (1, 1.83, 2.9), .016, .45, .50), 'aqeeq': (3100, (1, 1.62, 2.35), .020, .75, .30), 'tiger': (2300, (1, 1.71, 2.6), .022, .60, .35),
          'lapis': (2700, (1, 1.55, 2.48), .018, .60, .40), 'turquoise': (1750, (1, 1.68, 2.7), .015, .50, .45), 'amber': (1250, (1, 2.05, 3.1), .012, .30, .25),
          'crystal': (4300, (1, 1.49, 2.14), .060, .85, .18), 'onyx': (2050, (1, 1.59, 2.44), .028, .70, .40)}

def sounds():
    for kind, (f, ratios, dec, bright, burst) in VOICES.items():
        for v in range(3):
            r = np.random.default_rng(v + 5); n = int(RATE * .26); t = np.arange(n) / RATE; y = np.zeros(n)
            for hit, level in ((0, 1.0), (.021 + .004 * v, .28)):        # the bead lands, then settles
                tt = t - hit; on = tt >= 0; tt = np.where(on, tt, 0)
                for j, q in enumerate(ratios):
                    y += on * level * bright ** j * np.sin(2 * np.pi * f * q * (1 + r.uniform(-.025, .025)) * tt) * np.exp(-tt / (dec / (1 + .5 * j)))
                y += on * level * burst * r.normal(size=n) * np.exp(-tt / .0016)
            y *= np.minimum(1, t / .0004) * np.minimum(1, (t[-1] - t) / .02); y = y / np.abs(y).max() * .8
            with wave.open(os.path.join(OUT, f'{kind}-{v + 1}.wav'), 'wb') as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((y * 32767).astype('<i2').tobytes())

if __name__ == '__main__':
    beads(); imams(); divider(); tassels(); sounds()
