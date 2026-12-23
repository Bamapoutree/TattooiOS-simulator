"""Têtes stylisées, coiffures en mèches, barbes et sourcils. Repère local : menton vers y=0, sommet vers y=.235."""
from sdf import *

HEADS = {
    'm0': dict(jaw=1.0, nose=1.0, cheek=1.0, chin=1.0, eye=.93, lip=.9, w=.99), 'm1': dict(jaw=1.16, nose=1.16, cheek=.92, chin=1.25, eye=.88, lip=.95, w=1.02), 'm2': dict(jaw=.88, nose=.88, cheek=1.12, chin=.85, eye=.98, lip=1.1, w=.96),
    'f0': dict(jaw=.74, nose=.72, cheek=1.05, chin=.62, eye=1.03, lip=1.0, w=.95), 'f1': dict(jaw=.84, nose=.84, cheek=1.16, chin=.72, eye=1.0, lip=1.15, w=.98), 'f2': dict(jaw=.66, nose=.62, cheek=.96, chin=.62, eye=1.08, lip=.9, w=.93)}
EYE = V(.0338, .1020, .0545); R0 = .0232
OPEN = dict(f=(.0205, .0136, .16), m=(.0190, .0104, .05))                     # demi-largeur, demi-hauteur, inclinaison de l'œil

def core(p, h):
    q = mirror(p); w = h['w']; j = h['jaw']
    d = ell(q, (0, .148, -.018), (.080 * w, .087, .097)); d = smin(d, ell(q, (0, .088, .020), (.0655 * w, .076, .066)), .035)
    d = smin(d, cone(q, (.045 * j, .060, -.006), (.0150 * j, .016, .048), .0205, .0165), .034)
    d = smin(d, sphere(q, (0, .0125, .0545), .0165 * (h['chin'] * .4 + .6)), .024); return smin(d, ell(q, (.041 * w, .076, .040), (.024, .021 * h['cheek'], .024 * h['cheek'])), .026)
def lips(q, h):
    l = h['lip']; u = np.minimum(cone(q, (.0165, .0412, .0790), (.0050, .0432, .0862), .0010, .0027 * l), cone(q, (.0050, .0432, .0862), (0, .0424, .0868), .0027 * l, .0024 * l))
    return u, cone(q, (.0125, .0375, .0800), (0, .0352, .0858), .0016, .0040 * l)
def opening(q, h, female):
    ox, oy, tl = OPEN['f' if female else 'm']; e = h['eye']; r = q - EYE; y = r[:, 1] - tl * r[:, 0]; return ell(np.stack([r[:, 0], y, r[:, 2]], 1), (0, 0, .02), (ox * e, oy * e, .034))
def head(p, h, female):
    q = mirror(p); d = core(p, h); e = h['eye']; n = h['nose']; R = R0 * e
    d = smin(d, ell(q, (0, .0400, .052), (.0270, .0235, .0325)), .022)                                 # museau
    if not female: d = smin(d, cone(q, (.046, .1290, .060), (.010, .1265, .0755), .007, .008), .018)
    d = smax(d, -ell(q, EYE + V(0, .002, .031), (.0270 * e, .0185 * e, .0165)), .016)
    d = smin(d, smax(sphere(q, EYE, R) - .0019, -opening(q, h, female), .0012), .0045)
    d = smin(d, cone(q, (0, .1120, .0765), (0, .0690, .0925 + .0035 * n), .0042, .0072 * n), .014); d = smin(d, sphere(q, (.0082 * n, .0645, .0865), .0056 * n), .008)
    u, lo = lips(q, h); d = smin(d, u, .0045); d = smin(d, lo, .0045); d = smax(d, -cone(q, (.0185, .0420, .0800), (0, .0394, .0915), .0007, .0011), .0020)
    c, s = np.cos(.25), np.sin(.25); r = q - V(.0765 * h['w'], .102, -.012); r = np.stack([r[:, 0] * .9 - r[:, 2] * .3, r[:, 1] * c - r[:, 2] * s, r[:, 1] * s + r[:, 2] * c + r[:, 0] * .3], 1)
    d = smin(d, smax(ell(r, (0, 0, 0), (.0085, .027, .0175)), -ell(r, (.008, .003, .002), (.007, .017, .0095)), .003), .005)
    return smin(d, cone(p, (0, -.13, -.035), (0, .045, -.022), .037 if female else .049, .034 if female else .045), .018)
def head_part(p, h, female): return np.zeros(len(p), np.uint8)

def hairline(p): return np.interp(p[:, 2], [-.13, -.06, -.02, .008, .030, .055, .085], [.02, .035, .075, .115, .150, .172, .182]).astype(np.float32)
def lock(u, s=0.0): return np.abs(np.sin(u)) ** .55 * .72 + np.abs(np.sin(u * 2.3 + s)) ** .7 * .28      # mèches : sillons fins entre des volumes ronds
def tufts(p, l, k=.007):
    """Mèches libres : suites de points et rayons (racine, milieu, pointe)."""
    d = None
    for a, b, c, r in l:
        m = smin(cone(p, a, b, r * .85, r), cone(p, b, c, r, r * .12), k * .6); d = m if d is None else smin(d, m, k)
    return d
def rot(a, y, r, z=0.0): return (np.sin(a) * r, y, np.cos(a) * r + z)
def hair(style):
    skull = lambda p: ell(p, (0, .15, -.018), (.083, .090, .100)); rnd = np.random.RandomState(len(style) * 7 + 3)
    shell = lambda p, t=0.0: ell(p, (0, .150, -.014), (.0895 + t, .095 + t, .106 + t))
    def bangs(p, low=.133, arc=.010, wide=1.0):                                                                 # frange droite, en mèches
        x, y, z = p[:, 0], p[:, 1], p[:, 2]; a = np.arctan2(x, z + .015); m = lock(a * 7.5 + .4, 1.0); return smax(smax(shell(p, .001) - .0065 * (m - .5), low + arc * (a / 1.0) ** 2 + .0065 * (1 - m) - y, .005), np.abs(a) - wide, .008)
    def f_(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]; hl = hairline(p); base = smin(skull(p), ell(p, (0, .10, -.035), (.077, .075, .079)), .02); e = step(0, .035, y - hl); a = np.arctan2(x, z + .02 + 1e-5)
        cap = lambda t, r=.005: smax(base - t, hl - y, r); pulled = lock(a * 9 + np.sin(y * 30) * .5, 1.0) * .0042
        if style == 'court':                                                                                    # dégradé et dessus ébouriffé vers l'avant
            d = cap(.0030 + .0045 * e + .010 * step(.185, .215, y)) - .0016 * lock(a * 16, 1.0) * e
            l = []
            for i in range(30):
                t = i / 29; u = (i * .618) % 1; px = (u - .5) * .125; pz = .062 - .125 * t; h0 = .216 - 3.4 * px * px - 4.5 * (pz + .012) ** 2; l.append(((px * .92, h0 - .004, pz), (px, h0 + .017, pz + .013), (px * 1.12 + (rnd.rand() - .5) * .014, h0 + .021 + .012 * rnd.rand(), pz + .033 + .012 * rnd.rand()), .0125))
            return smin(d, tufts(p, l, .006), .008)
        if style == 'raie':                                                                                      # côtés rasés, dessus balayé
            d = cap(.0030 + .016 * step(.165, .205, y - .12 * np.clip(x, -.1, .03))) - .0012 * lock(a * 18, 1.0) * e; l = []
            for i in range(17):
                t = i / 16; z0 = .070 - .150 * t; top = .226 - 4.2 * (z0 + .015) ** 2; l.append(((.038, top - .012, z0 - .006), (-.004, top + .022 - .010 * t, z0 + .010), (-.074 - .010 * rnd.rand(), top - .036 - .020 * rnd.rand(), z0 + .016), .0175 - .004 * t)); l.append(((-.012, top + .004, z0), (-.052, top + .000, z0 + .008), (-.088, top - .062 - .02 * rnd.rand(), z0 + .010), .0150))
            for i in range(4): l.append(((.030 - i * .018, .212, .058), (.012 - i * .020, .226, .084), (-.030 - i * .016, .170 + i * .004, .098 - i * .009), .0135))
            return smin(d, tufts(p, l, .006), .008)
        if style == 'boucles':
            d = cap(.004, .008); n = 92
            for i in range(n):
                v = i / n; yy = .245 - .165 * v; aa = i * 2.399963; rr = np.sqrt(max(0, 1 - ((yy - .150) / .098) ** 2)); c = (np.sin(aa) * rr * .088, yy, np.cos(aa) * rr * .104 - .018)
                if c[1] < np.interp(c[2], [-.13, -.06, -.02, .008, .030, .055, .085], [.045, .05, .085, .125, .165, .184, .192]): continue
                q = p - V(*c); r = np.linalg.norm(q, axis=1); d = smin(d, r - .0205 - .0022 * np.sin(r * 420 + np.arctan2(q[:, 0], q[:, 1]) * 2), .006)
            return d
        if style == 'afro':
            b = np.sin(x * 120) * np.sin(y * 120) * np.sin(z * 120 + .5); return smax(ell(p, (0, .168, -.028), (.134, .122, .130)) - .0036 * b, np.maximum(hl - y + .004, -ell(p, (0, .080, .080), (.070, .104, .080))), .014)
        if style == 'rase': return smax(base - .0024, hl - y, .002)
        if style == 'pics':                                                                                      # pics punk
            l = [];
            for i in range(34):
                v = (i + .5) / 34; yy = .240 - .100 * v; aa = i * 2.399963; rr = np.sqrt(max(0, 1 - ((yy - .150) / .092) ** 2)); n = V(np.sin(aa) * rr * .083, yy - .150, np.cos(aa) * rr * .098); c = V(0, .150, -.018) + n; u = n / np.linalg.norm(n)
                if c[1] < np.interp(c[2], [-.13, -.06, -.02, .008, .030, .055, .085], [.06, .07, .105, .145, .172, .186, .192]): continue
                u = u + V(0, .5, 0); u /= np.linalg.norm(u); L = .052 + .020 * rnd.rand(); l.append((tuple(c - u * .010), tuple(c + u * L * .30), tuple(c + u * L * 1.12), .0145))
            return smin(cap(.004) - .0022 * lock(a * 14, 1.0) * e, tufts(p, l, .005), .009)
        if style == 'crete':
            l = [];
            for i in range(13):
                t = i / 12; g = 1.02 - t * 2.75; c = V(0, .150 + np.cos(g) * .084, -.018 + np.sin(g) * .094); u = V(0, np.cos(g), np.sin(g)) + V(0, .28, 0); u /= np.linalg.norm(u); L = .092 - .030 * abs(t - .35)
                for s in (-1, 1): l.append((tuple(c - u * .01 + V(.007 * s, 0, 0)), tuple(c + u * L * .5 + V(.006 * s, 0, 0)), tuple(c + u * L), .0135))
            return smin(cap(.0022, .002), tufts(p, l, .005), .008)
        if style == 'chignon':                                                                                   # deux macarons et frange
            q = mirror(p); r = q - V(.060, .232, -.022); aa = np.arctan2(r[:, 0] * .7 + r[:, 1] * .7, r[:, 2]); rr = np.linalg.norm(r, axis=1); bun = ell(q, (.060, .232, -.022), (.037, .035, .037)) - .0042 * np.sin(aa * 2 + rr * 230); d = smin(cap(.004 + .003) - pulled, bun, .007); d = np.minimum(d, bangs(p, .136))
            side = tufts(q, [((.074, .170, .052), (.083, .110, .056), (.074, .020, .050), .0105), ((.080, .165, .040), (.089, .100, .040), (.082, .040, .036), .0100)], .004); return smin(d, side, .005)
        if style == 'queue':                                                                                     # haute queue de cheval
            u = np.arctan2(x, z + .15); l = [((np.sin(i * .9) * .012, .232, -.092), (np.sin(i * .9) * .034, .170 - (i % 3) * .012, -.170 - .010 * np.cos(i * .9)), (np.sin(i * .9) * .030, -.070 - (i % 4) * .020, -.150 - .012 * np.cos(i * 1.7)), .0185) for i in range(9)]
            d = smin(cap(.006) - pulled, tufts(p, l, .006), .006); d = np.minimum(d, sphere(p, (0, .226, -.094), .0235)); q = p * V(1, 1, 1)
            fr = tufts(q, [((.030, .218, .050), (-.018, .188, .092), (-.066, .112, .076), .0125), ((.026, .214, .056), (-.002, .180, .097), (-.040, .134, .096), .0110), ((.036, .216, .046), (.062, .180, .080), (.078, .080, .058), .0115)], .005); return smin(d, fr, .006)
        if style == 'couettes':                                                                                  # deux couettes hautes
            q = mirror(p); l = [((.074, .206, -.024), (.128 + np.cos(i * 1.3) * .020, .150 - (i % 2) * .014, -.024 + np.sin(i * 1.3) * .022), (.112 + np.cos(i * 1.3) * .014, -.055 - (i % 3) * .024, -.010 + np.sin(i * 1.3) * .016), .0185) for i in range(6)]
            d = smin(cap(.006) - pulled, tufts(q, l, .006), .005); d = np.minimum(d, bangs(p, .134)); return np.minimum(d, ell(q, (.086, .205, -.024), (.015, .020, .020)))
        if style in ('long', 'libre', 'carre', 'ondule'):
            end, W = {'long': (-.185, 1.0), 'libre': (-.150, 1.0), 'carre': (.006, 1.06), 'ondule': (-.190, 1.10)}[style]; wav = style == 'ondule'; q = p.copy()
            if wav: q[:, 0] += .0085 * np.sin(y * 48 + 1) * step(.17, .08, y) * np.sign(x); q[:, 2] += .006 * np.sin(y * 48 + 2.2) * step(.17, .08, y)
            keys = [(end, .050 * W, .026, -.060), (end + .035, .082 * W, .040, -.050), (.03, .099 * W, .058, -.036), (.10, .100 * W, .080, -.022), (.18, .092, .094, -.014), (.232, .052, .062, -.014), (.251, .012, .015, -.014)] if style != 'carre' else [(end, .096, .074, -.026), (.030, .106, .084, -.022), (.10, .101, .090, -.017), (.18, .092, .096, -.014), (.232, .052, .062, -.014), (.251, .012, .015, -.014)]
            aa = np.arctan2(q[:, 0], q[:, 2] + .03); m = lock(aa * 6.5 + np.sin(y * 16) * .55 + (.5 if wav else 0), 1.0); d = smin(loft(q, keys, 2.15), base - .011, .015) - (m - .5) * .0125
            if end < -.1: d = smax(d, end + .030 * (1 - m) + .012 - y, .006)
            fr = style in ('long', 'carre'); d = d + (0 if fr else .012 * np.exp(-((x - (.020 if wav else 0)) / .0055) ** 2) * step(.17, .20, y) * (z > -.05))
            d = smax(d, -ell(p, (0, .082, .092), (.0665 if fr else .0690, .112 if fr else .108, .092)), .010); d = smax(d, -cone(p, (0, -.24, .03), (0, .03, .0), .078, .056), .012)
            if fr: return np.minimum(d, bangs(p, .134 if style == 'long' else .131, wide=1.12))
            px = .020 if wav else 0; l = [((px + .004, .236, .028), (.050, .214, .078), (.080, .118, .066), .0150), ((px + .003, .238, .010), (.066, .206, .056), (.092, .080, .044), .0165), ((px - .004, .236, .028), (-.046, .214, .080), (-.080, .118, .066), .0150), ((px - .003, .238, .010), (-.064, .206, .056), (-.092, .080, .044), .0165)]
            return smin(d, tufts(p, l, .006), .008)
        a2 = np.arctan2(x, z + .018); back = .03 * step(0, -.1, z)
        if style == 'bonnet':
            d = smax(ell(p, (0, .166, -.016), (.096, .104, .111)) - .0016 * np.sin(a2 * 30), .150 - y - back, .006); return np.minimum(d, smax(ell(p, (0, .166, -.016), (.103, .114, .118)), np.abs(y - .163 + back * .73) - .021, .008) - .0015 * np.sin(a2 * 40))
        if style == 'casquette':
            d = smax(ell(p, (0, .16, -.018), (.093, .101, .109)), .158 - y, .005); v = smax(ell(p, (0, .166, .080), (.074, .5, .088)), np.abs(y - .162 - .02 * (1 - (x / .08) ** 2) + .16 * np.maximum(z - .08, 0)) - .0045, .004); return smin(smin(d, smax(v, .05 - z, .004), .004), sphere(p, (0, .261, -.018), .007), .003)
    return f_
def under_hair(p): return smax(ell(p, (0, .15, -.018), (.083, .090, .100)) - .0035, hairline(p) - .004 - p[:, 1], .003)
def beard(kind):
    h = HEADS['m0']; long = kind == 'longue'; t = .0125 if long else .0042
    def f_(p):
        line = np.interp(p[:, 2], [-.02, .0, .03, .06, .085], [.100, .074, .054, .050, .056]).astype(np.float32); d = smin(core(p, h), ell(p, (0, .040, .052), (.027, .0235, .0325)), .022) - t - .0042 * (lock(p[:, 0] * 120 + np.sin(p[:, 1] * 60) * .7, 1.0) - .5) * (1.4 if long else .6)
        if long: d = smin(d, ell(p, (0, -.020, .048), (.034, .044, .027)), .02)
        d = smax(d, p[:, 1] - line, .004); d = smax(d, -ell(p, (0, .0392, .088), (.0195, .0088, .03)), .003); d = smax(d, -.026 - p[:, 1] - (.045 if long else 0), .004); return smax(d, -.022 - p[:, 2], .004)
    return f_
def brow(female):
    t = .0021 if female else .0034; h = HEADS['f0' if female else 'm0']; m = (.0385, .1400 if female else .1335, 0)
    def f_(p):
        q = mirror(p) * V(1, 1, 0); s = np.minimum(cone(q, (.0145, .1345 if female else .1300, 0), m, t * 1.25, t * 1.05), cone(q, m, (.0575, .1330 if female else .1275, 0), t * 1.05, t * .35)); return smax(s, head(p, h, female) - .0024, .0010)
    return f_
