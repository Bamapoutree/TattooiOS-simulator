"""Têtes, coiffures, barbes et sourcils. Repère local : menton vers y=0, sommet vers y=.235."""
from sdf import *

HEADS = {
    'm0': dict(jaw=1.0, nose=1.0, cheek=1.0, chin=1.0, eye=1.0, lip=.85, w=1.0), 'm1': dict(jaw=1.14, nose=1.15, cheek=.9, chin=1.2, eye=.96, lip=.95, w=1.03), 'm2': dict(jaw=.92, nose=.92, cheek=1.12, chin=.9, eye=1.05, lip=1.1, w=.97),
    'f0': dict(jaw=.76, nose=.70, cheek=1.05, chin=.6, eye=1.18, lip=.92, w=.95), 'f1': dict(jaw=.84, nose=.80, cheek=1.15, chin=.7, eye=1.12, lip=1.05, w=.98), 'f2': dict(jaw=.70, nose=.62, cheek=.95, chin=.7, eye=1.22, lip=.85, w=.93)}
EYE = V(.0325, .1125, .0655)

def core(p, h):
    q = mirror(p); w = h['w']; j = h['jaw']
    d = ell(q, (0, .148, -.018), (.079 * w, .087, .097)); d = smin(d, ell(q, (0, .092, .016), (.063 * w, .080, .071)), .03)
    d = smin(d, cone(q, (.046 * j, .055, -.012), (.018 * j, .017, .052), .021, .018), .03); d = smin(d, sphere(q, (.030 * (.5 + .5 * j), .056, .042), .030 if j > .91 else .027), .03)
    d = smin(d, sphere(q, (0, .013, .060), .0195 * (h['chin'] * .5 + .5)), .02); return smin(d, sphere(q, (.042 * w, .087, .046), .0215 * h['cheek']), .022)
def lips(q, h):
    l = h['lip']; u = np.minimum(cone(q, (.0268, .0562, .0680), (.007, .0508, .0800), .0022, .0044 * l), cone(q, (.007, .0508, .0800), (0, .0498, .0804), .0044 * l, .0040 * l))
    return u, cone(q, (.0212, .0516, .0712), (0, .0428, .0792), .0026, .0056 * l)
def opening(q, h, female): e = h['eye']; return ell(q, EYE + V(0, 0, .015), (.0156 * e, (.0079 if female else .0066) * e, .03))
def head(p, h, female):
    q = mirror(p); d = core(p, h); e = h['eye']; n = h['nose']
    if not female: d = smin(d, cone(q, (.045, .1345, .060), (.012, .1325, .0745), .009, .009), .015)
    d = smax(d, -ell(q, EYE + V(.001, .002, .022), (.0215 * e, .0135 * e, .017)), .013)
    d = smin(d, smax(sphere(q, EYE, .0172 * e) - .0021, -opening(q, h, female), .0016), .004)
    d = smin(d, cone(q, (0, .1235, .073), (0, .083, .0905 + .004 * n), .0062, .0085 * n), .012); d = smin(d, sphere(q, (.0095 * n, .077, .083), .0068 * n), .006); d = smax(d, -ell(q, (.0055 * n, .0715, .088), (.0032, .004, .0046)), .002)
    u, lo = lips(q, h); d = smin(d, u, .006); d = smin(d, lo, .006); d = smax(d, -cone(q, (.0272, .0562, .0725), (0, .0464, .0868), .0010, .0016), .0022)
    c, s = np.cos(.25), np.sin(.25); r = q - V(.0775 * h['w'], .112, -.012); r = np.stack([r[:, 0] * .9 - r[:, 2] * .3, r[:, 1] * c - r[:, 2] * s, r[:, 1] * s + r[:, 2] * c + r[:, 0] * .3], 1)
    d = smin(d, smax(ell(r, (0, 0, 0), (.0085, .031, .0195)), -ell(r, (.008, .003, .002), (.007, .020, .011)), .003), .005)
    return smin(d, cone(p, (0, -.13, -.035), (0, .045, -.02), .046 if female else .057, .043 if female else .052), .016)
def head_part(p, h, female):
    q = mirror(p); c = np.zeros(len(p), np.uint8); u, lo = lips(q, h); c[np.minimum(u, lo) < .0018] = 1
    c[(np.abs(opening(q, h, female)) < (.0022 if female else .0012)) & (sphere(q, EYE, .0172 * h['eye']) < .004) & ((p[:, 1] > EYE[1] - .001) | (not female))] = 2; return c

def hairline(p): return np.interp(p[:, 2], [-.13, -.06, -.02, .008, .030, .055, .085], [.02, .035, .075, .115, .150, .175, .186]).astype(np.float32)
def lock(u, s=0.0): return np.abs(np.sin(u)) ** .6 * .65 + np.abs(np.sin(u * 2.7 + s)) ** .7 * .35      # mèches : sillons fins entre des volumes ronds
def hair(style):
    face = lambda p: ell(p, (0, .085, .075), (.066, .098, .075)); skull = lambda p: ell(p, (0, .15, -.018), (.082, .09, .1))
    def f_(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]; hl = hairline(p); base = smin(skull(p), ell(p, (0, .10, -.035), (.076, .075, .078)), .02); e = step(0, .035, y - hl); ang = np.arctan2(x, z + .02 + 1e-5)
        strands = lock(x * 150 + z * 40 + np.sin(z * 45) * 1.2 + np.sin(y * 60) * .6, z * 40) * 2 - 1; pulled = lock(ang * 17 + np.sin(y * 40) * .4, y * 30) * .0024
        if style == 'court': return smax(base - .003 - e * (.006 + .013 * step(.17, .235, y) + .010 * step(.0, .07, z) * step(.17, .21, y)) - .0022 * strands * step(.12, .18, y), hl - y, .006)
        if style == 'raie':
            sw = step(.05, -.06, x); part = np.exp(-((x - .032) / .006) ** 2) * (z > -.03); return smax(base - .003 - e * (.007 + .020 * step(.16, .22, y) * (.5 + .5 * sw)) + .010 * part - .0050 * (lock(z * 105 + x * 60 + np.sin(x * 50) * .6, x * 50) - .5), hl - y - .004 * sw, .006)
        if style == 'boucles':
            b = np.sin(x * 130) * np.sin(y * 130 + 1) * np.sin(z * 130); return smax(smin(base - .006 - e * .018, ell(p, (0, .185, -.02), (.098, .085, .108)), .02) - .0085 * b, hl - y + .002 + .003 * b, .010)
        if style == 'afro':
            b = np.sin(x * 170) * np.sin(y * 170) * np.sin(z * 170 + .5); return smax(ell(p, (0, .165, -.028), (.132, .122, .13)) - .005 * b, np.maximum(hl - y, -face(p)), .012)
        if style == 'rase': return smax(base - .0028, hl - y, .002)
        if style == 'chignon':
            a = np.arctan2(x, z + .055); return smin(smax(base - .003 - e * .005 - pulled, hl - y, .006), ell(p, (0, .245, -.055), (.041, .036, .041)) - .0025 * np.sin(a * 5 + y * 190), .008)
        if style == 'queue':
            t = smin(cone(p, (0, .19, -.115), (0, .10, -.172), .024, .034), cone(p, (0, .10, -.172), (0, -.06, -.135), .034, .010), .02); return smin(smax(base - .003 - e * .005 - pulled, hl - y, .006), t - .004 * lock(x * 170 + y * 22 + np.sin(y * 50) * .4, z * 80), .008)
        if style in ('long', 'carre', 'ondule'):
            w = style == 'ondule'; end = {'long': -.15, 'carre': .010, 'ondule': -.13}[style]
            cur = loft(p, [(end, .062, .030, -.075), (end + .03, .084, .042, -.062), (.05, .096, .064, -.042), (.12, .096, .082, -.028), (.18, .088, .090, -.02), (.232, .048, .058, -.02), (.248, .012, .015, -.02)], 2.2)
            d = smin(cur + (.006 * np.sin(y * 62) if w else 0), base - .010, .015) - (lock(np.arctan2(x, z + .03) * 11 + np.sin(y * 22) * .7, y * 26) - .5) * .0088 + .010 * np.exp(-(x / .006) ** 2) * step(.18, .21, y) * (z > -.05)
            d = smax(d, -ell(p, (0, .088, .088), (.066 + (.010 if w else 0), .106, .098)), .008); return smax(d, -cone(p, (0, -.2, .02), (0, .03, .0), .068, .062), .01)
        a = np.arctan2(x, z + .018); back = .03 * step(0, -.1, z)
        if style == 'bonnet':
            d = smax(ell(p, (0, .165, -.018), (.093, .100, .108)) - .0014 * np.sin(a * 36), .150 - y - back, .006); return np.minimum(d, smax(ell(p, (0, .165, -.018), (.099, .110, .115)), np.abs(y - .163 + back * .73) - .021, .008) - .0012 * np.sin(a * 48))
        if style == 'casquette':
            d = smax(ell(p, (0, .16, -.018), (.090, .098, .106)), .158 - y, .005); v = smax(ell(p, (0, .166, .080), (.072, .5, .085)), np.abs(y - .162 - .02 * (1 - (x / .08) ** 2) + .16 * np.maximum(z - .08, 0)) - .0045, .004); return smin(smin(d, smax(v, .05 - z, .004), .004), sphere(p, (0, .258, -.018), .007), .003)
        if style == 'crete': return smin(smax(base - .003, hl - y, .002), smax(ell(p, (0, .20, -.02), (.026, .085, .115)) - .006 * np.sin(z * 150), .15 - y, .01), .012)
    return f_
def under_hair(p): return smax(ell(p, (0, .15, -.018), (.082, .09, .1)) - .0035, hairline(p) - .004 - p[:, 1], .003)
def beard(kind):
    h = HEADS['m0']; long = kind == 'longue'; t = .013 if long else .0045
    def f_(p):
        line = np.interp(p[:, 2], [-.02, .0, .03, .06, .085], [.112, .088, .064, .060, .068]).astype(np.float32); d = core(p, h) - t - .0030 * (lock(p[:, 0] * 210 + np.sin(p[:, 1] * 80) * .9, p[:, 1] * 60) - .5)
        if long: d = smin(d, ell(p, (0, -.012, .052), (.036, .038, .030)), .02)
        d = smax(d, p[:, 1] - line, .004); d = smax(d, -ell(p, (0, .0475, .085), (.0245, .0105, .03)), .003); d = smax(d, -.026 - p[:, 1] - (.03 if long else 0), .004); return smax(d, -.022 - p[:, 2], .004)
    return f_
def brow(female):
    t = .0019 if female else .0030; h = HEADS['f0' if female else 'm0']; m = (.035, .1425 if female else .1395, 0)
    def f_(p):
        q = mirror(p) * V(1, 1, 0); s = np.minimum(cone(q, (.0130, .1372, 0), m, t * 1.2, t), cone(q, m, (.054, .1325, 0), t, t * .5)); return smax(s, head(p, h, female) - .0026, .0012)
    return f_
