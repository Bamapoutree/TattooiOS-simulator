"""Corps, mains et vêtements. Mètres, y vers le haut, personnage tourné vers +z."""
from sdf import *

BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR']
A = np.radians(28); DIR = V(np.sin(A), -np.cos(A), 0)     # bras écartés de 28° dans la pose de référence
HEAD_Y = dict(m=1.54, f=1.52)

class Body:
    def __init__(s, g):
        s.g = g; f = g == 'f'
        s.sh = V(0.147 if f else 0.170, 1.372 if f else 1.388, -0.014)
        s.el = s.sh + DIR * (0.262 if f else 0.275) + V(0, 0, -0.006); s.wr = s.el + DIR * (0.232 if f else 0.25) + V(0, 0, 0.022)
        s.hip = V(0.088 if f else 0.09, 0.915, 0); s.kn = V(0.088 if f else 0.1, 0.495, 0.012); s.an = V(0.09 if f else 0.108, 0.085, -0.022)
        s.torso_k = [(0.80, .150, .108, -.012), (0.90, .172, .122, -.014), (0.98, .150, .108, -.004), (1.07, .117, .09, .004), (1.16, .124, .094, .004), (1.27, .143, .102, -.002), (1.36, .147, .092, -.012), (1.425, .112, .07, -.02), (1.475, .05, .052, -.02)] if f else \
            [(0.80, .148, .105, -.008), (0.90, .164, .118, -.010), (0.99, .150, .106, -.002), (1.08, .143, .102, .004), (1.18, .156, .11, .004), (1.30, .174, .120, -.002), (1.39, .17, .104, -.012), (1.445, .125, .078, -.022), (1.50, .058, .058, -.022)]
        s.r = dict(sh=.043 if f else .053, ua=.039 if f else .049, el=.034 if f else .040, fa=.036 if f else .043, wr=.022 if f else .027, th=.086 if f else .087, kn=.052 if f else .056, ca=.050 if f else .055, an=.032 if f else .036)
        s.L1, s.L2 = np.linalg.norm(s.el - s.sh), np.linalg.norm(s.wr - s.el)
    def along(s, p): return (mirror(p) - s.sh) @ DIR
    def torso(s, p):
        d = loft(p, s.torso_k); q = mirror(p)
        if s.g == 'f': d = smin(d, ell(q, (.066, 1.262, .068), (.062, .062, .056)), .035)
        else: d = smin(d, ell(q, (.075, 1.31, .066), (.085, .055, .052)), .05)
        d = smin(d, ell(q, (.075, .885, -.075), (.082, .085, .07)), .05)                      # fessiers
        return smin(d, cone(q, (.03, 1.455, -.03), s.sh + V(-.01, .018, -.004), .034, .030), .04)   # trapèzes
    def arm(s, p):
        q = mirror(p); r = s.r; mid = s.sh + (s.el - s.sh) * .45; fm = s.el + (s.wr - s.el) * .28
        d = sphere(q, s.sh + V(-.004, -.012, 0), r['sh'])
        d = smin(d, cone(q, s.sh, mid, r['sh'] * .92, r['ua']), .02); d = smin(d, cone(q, mid, s.el, r['ua'], r['el']), .02)
        d = smin(d, cone(q, s.el, fm, r['el'], r['fa']), .018); return smin(d, cone(q, fm, s.wr, r['fa'], r['wr']), .015)
    def leg(s, p):
        q = mirror(p); r = s.r; cm = s.kn + (s.an - s.kn) * .3 + V(0, 0, -.018)
        d = cone(q, s.hip + V(0, -.02, 0), s.kn, r['th'], r['kn']); d = smin(d, cone(q, s.kn, cm, r['kn'], r['ca']), .02)
        return smin(d, cone(q, cm, s.an, r['ca'], r['an']), .02)
    def low(s, p): return smin(s.torso(p), s.leg(p) + .3 * step(.95, 1.04, p[:, 1]), .03)
    def hand(s, p):
        q = mirror(p); u = DIR; o = s.wr; k = .93 if s.g == 'f' else 1.05; F = V(0, 0, 1); N = np.cross(u, F); N = N / np.linalg.norm(N); N = -N if N[0] > 0 else N
        L = lambda a, f, n: o + (u * a + F * f + N * n) * k
        d = cone(q, L(.004, 0, 0), L(.03, .002, 0), .022 * k, .027 * k)
        for f0 in (-.024, -.008, .009, .025): d = smin(d, cone(q, L(.03, f0 * .8, 0), L(.082, f0, .002), .0155 * k, .0125 * k), .012)
        for f0, l in ((-.028, .056), (-.0095, .072), (.0095, .078), (.028, .068)):
            a, b, c = L(.084, f0, .002), L(.084 + l * .5, f0 * 1.04, .008), L(.084 + l * .93, f0, .026)
            d = smin(d, smin(cone(q, a, b, .0105 * k, .0092 * k), cone(q, b, c, .0092 * k, .0075 * k), .003), .004)
        t = smin(cone(q, L(.02, .02, .004), L(.058, .047, .014), .0155 * k, .0115 * k), cone(q, L(.058, .047, .014), L(.094, .054, .026), .0112 * k, .0088 * k), .004)
        return smin(d, t, .012)
    def neck(s, p):
        r = .046 if s.g == 'f' else .056; return cone(p, (0, 1.42, -.03), (0, 1.60, -.012), r * 1.12, r)
    def skin(s, p):
        d = smin(s.torso(p), s.neck(p), .035); return smin(d, smin(s.arm(p), s.hand(p), .010), .035)
    def weights(s, p):
        W = np.zeros((len(p), len(BONES)), np.float32); ix = BONES.index; q = mirror(p); y = p[:, 1]; left = p[:, 0] >= 0; ta = s.along(p)
        arm = step(-.02, .03, s.torso(p) - s.arm(q)) * step(-.035, .06, ta); arm = np.maximum(arm, step(.07, .1, ta) * (q[:, 0] > .19) * (y > .6))
        arm[(y < 1.0) & (np.minimum(s.arm(q), s.hand(q)) > np.minimum(s.leg(q), s.torso(p)))] = 0
        fo = step(s.L1 - .045, s.L1 + .045, ta); ha = step(s.L1 + s.L2 - .02, s.L1 + s.L2 + .02, ta); lg = 1 - step(.80, .985, y); kn = 1 - step(.445, .545, y); ft = 1 - step(.065, .115, y)
        for sd, m in (('L', left), ('R', ~left)):
            W[:, ix('arm' + sd)] = arm * (1 - fo) * m; W[:, ix('fore' + sd)] = arm * fo * (1 - ha) * m; W[:, ix('hand' + sd)] = arm * ha * m
            g = (1 - arm) * lg * m; W[:, ix('leg' + sd)] = g * (1 - kn); W[:, ix('shin' + sd)] = g * kn * (1 - ft); W[:, ix('foot' + sd)] = g * kn * ft
        mid = (np.abs(p[:, 0]) < .03) & (y > .74)                                               # entrejambe partagé
        if mid.any():
            t = (p[mid, 0] / .03 + 1) / 2; a, b = ix('legL'), ix('legR'); tot = W[mid, a] + W[mid, b]; W[mid, a] = tot * t; W[mid, b] = tot * (1 - t)
        r = (1 - arm) * (1 - lg); a = step(1.0, 1.12, y); b = step(1.16, 1.30, y); c = step(1.45, 1.51, y); e = step(1.52, 1.565, y)
        for n, w in (('hips', 1 - a), ('spine', a * (1 - b)), ('chest', b * (1 - c)), ('neck', c * (1 - e)), ('head', e)): W[:, ix(n)] = r * w
        return W

def ridge(u): return np.maximum(1.01 - np.sqrt(np.sin(u) ** 2 + .02), 0) ** 1.35 * 1.05 - .32                              # pli : arête nette, creux doux
def warp(p, k=1.0): return np.sin(p[:, 0] * 23 * k + p[:, 2] * 17) * .9 + np.sin(p[:, 2] * 29 * k - p[:, 1] * 13 + 1.7) * .8
def fold(p, a, f=1.0):
    """Plis tassés (taille, coude, genou) : bourrelets irréguliers en travers du membre."""
    w = warp(p); return a * 1.5 * (ridge(p[:, 1] * 34 * f + w * 1.3) * .75 + ridge(p[:, 1] * 57 * f - w * 1.1 + p[:, 0] * 21) * .45)
def drape(b, p, a):
    """Tombé du tissu : tensions qui partent des aisselles et plis verticaux souples vers le bas."""
    q = mirror(p); y = p[:, 1]; c = b.sh + V(-.02, -.09, .02); dx, dy = q[:, 0] - c[0], y - c[1]; r = np.sqrt(dx * dx + dy * dy) + 1e-4; ang = np.arctan2(dy, dx); s = np.sign(p[:, 0]) * .8
    pit = np.sin(ang * 7 + s + np.sin(r * 22) * .9) * .55 * np.exp(-((r - .10) / .05) ** 2) * step(.02, .06, r); th = np.arctan2(p[:, 0], p[:, 2] + 1e-5)
    low = ridge(th * 5.0 + np.sin(y * 15 + p[:, 0] * 9) * .8) * step(1.16, .93, y); return a * (pit * .55 + low * .9)

def top(b, kind):
    f = b.g == 'f'; L1, L2 = b.L1, b.L2; flat = V(1, 1, 0)
    off, hem, sl, loose, amp, dy = {'tee': (.012, .875, L1 * .62, .012, .0016, 0), 'hoodie': (.024, .86, L1 + L2 - .012, .004, .0042, .006), 'jacket': (.023, .90, L1 + L2 - .02, .002, .0025, .008), 'shirt': (.013, .85, L1 + L2 - .015, .004, .0026, .012), 'tank': (.007, .955, 0, 0, .001, 0)}[kind]
    ny = (1.452 if f else 1.472) + dy; cut = lambda p: (p[:, 1] - ny + .40 * (p[:, 2] + .02)) / 1.08
    skin = lambda p: smin(b.torso(p), b.neck(p), .03)
    def raw(p):
        y = p[:, 1]; waist = np.exp(-((y - 1.03) / .07) ** 2); d = b.low(p) if kind != 'tank' else b.torso(p); d = d - off - fold(p, amp, .8) * waist * 1.2 - drape(b, p, {'tee': .0042, 'hoodie': .0046, 'jacket': .0022, 'shirt': .0048, 'tank': .0020}[kind])
        if kind != 'tank': d = d - .017 * step(1.02, .93, y) - (.010 * waist if kind != 'jacket' else 0)
        if sl:
            t = b.along(p); q = b.arm(p) - off - loose * step(0, sl, t) - fold(p, amp) * (np.exp(-((t - .27) / .07) ** 2) + .55 * step(sl - .13, sl - .03, t) * (sl > .3)) - .0016 * ridge(np.arctan2(p[:, 2], np.abs(p[:, 0]) - b.sh[0]) * 2.5 + t * 30) * step(.03, .1, t); d = smin(d, smax(q, t - sl, .005), .03)
        return d
    def f_(p):
        q = mirror(p); x, y, z = p[:, 0], p[:, 1], p[:, 2]; r = raw(p); d = smax(r, hem - y, .006); front = -z
        if kind == 'tank':
            d = smax(d, -cone(q, b.sh + V(.012, .05, 0), b.sh + V(.03, -.075, 0), .058, .06), .008); return smax(d, -ell(p, (0, 1.45, .06), (.075, .13, .11)), .008)
        c = cut(p); d = smax(d, c, .004)
        band = smax(np.abs(c + .004) - (.012 if kind in ('shirt', 'jacket') else .0070), np.abs(skin(p) - off * .5) - off * .5 - (.006 if kind in ('shirt', 'jacket') else .0030), .005); d = smin(d, band, .007)
        if kind == 'hoodie':
            d = smin(d, smax(ell(p, (0, 1.450, -.088), (.105, .062, .062)), -ell(p, (0, 1.50, -.050), (.066, .06, .050)), .01), .015)      # capuche
            d = np.minimum(d, smax(smax(np.abs(x) - .10 + .5 * np.maximum(y - 1.0, 0), np.abs(y - 1.0) - .065, .01), np.maximum(r - .007, front), .004))   # poche
            for s_ in (-1, 1): d = np.minimum(d, smax(cone(p * flat, (.026 * s_, 1.44, 0), (.032 * s_, 1.29, 0), .0038, .0038), np.maximum(r - .004, front), .002))
        if kind == 'jacket':
            op = np.abs(x) - .026 - .055 * step(1.05, 1.42, y); d = smax(d, -np.maximum(op, front), .006)
            d = np.minimum(d, smax(smax(np.abs(op - .018) - .017, 1.20 + op * 1.6 - y, .004), np.maximum(np.maximum(r - .007, c - .004), front), .004))        # revers
            d = np.minimum(d, smax(np.abs(np.abs(x) - .105) - .035, np.maximum(np.maximum(np.abs(y - 1.03 + .4 * (np.abs(x) - .1)) - .005, r - .003), front), .002))
        if kind == 'shirt':
            d = np.minimum(d, smax(np.maximum(np.maximum(np.abs(x) - .015, front), np.maximum(c, hem + .004 - y)), r - .003, .002))
            d = np.minimum(d, smax(smax(np.abs(x - .078) - .034, np.abs(y - 1.285) - .038, .006), np.maximum(r - .003, front), .002))                          # poche poitrine
            for i in range(6): d = np.minimum(d, smax(np.linalg.norm(p[:, :2] - np.array([0, 1.40 - i * .085], np.float32), axis=1) - .0055, np.maximum(r - .0055, front), .001))
        return d
    def part(p):
        y = p[:, 1]; t = b.along(p); c = np.zeros(len(p), np.uint8); arm = b.arm(p) < b.torso(p)
        if kind in ('hoodie', 'jacket'): c[(y < hem + .045) & ~arm] = 1; c[arm & (t > sl - .04)] = 1
        if kind == 'tee': c[cut(p) > -.0125] = 1; c[arm & (t > sl - .014)] = 1
        return c
    return f_, part, ((-.55, .82, -.2), (.55, 1.56, .22))

def bottom(b, kind):
    off, end, amp = {'jeans': (.009, .075, .0022), 'cargo': (.022, .085, .005), 'shorts': (.021, .50, .003)}[kind]
    def f_(p):
        y = p[:, 1]; q = mirror(p); x, z = q[:, 0], p[:, 2]; crease = np.exp(-((y - .5) / .08) ** 2) + np.exp(-((y - .12) / .05) ** 2) * 1.4 + .5 * np.exp(-((y - .84) / .05) ** 2)
        leg = b.leg(p) - off - fold(p, amp, 1.1) * crease - (.0014 if kind == 'jeans' else .0034) * ridge(np.arctan2(x - .1, z) * 2.5 + y * 9 + np.sin(y * 21)) * step(.86, .7, y) - (.010 * step(.5, .1, y) if kind != 'jeans' else .006 * step(.3, .08, y)); body = b.torso(p) - off * .75
        d = smin(leg, smax(body, y - .99, .006), .025); d = smax(d, end - y, .006); d = smax(d, y - .985, .006)
        if kind == 'cargo': d = np.minimum(d, smax(smax(smax(np.abs(y - .62) - .075, np.abs(z) - .06, .01), .13 - x, .005), b.leg(p) - off - .012, .006))
        return np.minimum(d, smax(smax(body - .004, y - .985, .003), .95 - y, .003))         # ceinture
    def part(p):
        c = np.zeros(len(p), np.uint8); c[p[:, 1] > .951] = 1
        if kind == 'jeans': c[p[:, 1] < end + .022] = 2
        return c
    return f_, part, ((-.3, .04, -.24), (.3, 1.01, .22))

def shoe(b, kind):
    a = b.an; boot = kind == 'boots'; T = V(a[0] + .004, 0, a[2]); lace = lambda q, i: cone(q, (-.018, .094 - i * .009, .045 + i * .017), (.018, .094 - i * .009, .045 + i * .017), .0036, .0036)
    def f_(p):
        q = mirror(p) - T; z = q[:, 2]; d = ell(q, (0, .045, .055), (.047, .052, .135)); d = smin(d, ell(q, (0, .055, -.022), (.042, .062, .055)), .03); d = smin(d, cone(q, (0, .06, -.004), (0, .17 if boot else .10, .0), .045, .042 if boot else .040), .03)
        d = smax(d, q[:, 1] - (.155 if boot else .098), .006); d = smax(d, .012 - q[:, 1], .006); w = .045 + .008 * step(-.02, .1, z)
        d = np.minimum(d, smax(((q[:, 0] / w) ** 2 + ((z - .05) / .142) ** 2) ** .5 * .045 - .045, np.abs(q[:, 1] - .014) - (.018 if boot else .014), .005))
        for i in range(4): d = np.minimum(d, lace(q, i))
        return d
    def part(p):
        q = mirror(p) - T; c = np.zeros(len(p), np.uint8); c[q[:, 1] < .029] = 1
        for i in range(4): c[lace(q, i) < .0012] = 1
        return c
    return f_, part, ((-.19, -.01, -.14), (.19, .19, .2))

# ---------- parties du corps à tatouer ----------
def limb(name):
    """Renvoie la fonction en repère de travail (x : axe du membre, +y : vers le tatoueur) et le rayon R."""
    b = Body('m'); Z = V(0, 0, 1)
    if name == 'avant-bras': f = lambda p: smin(b.arm(p), b.hand(p), .010); X = (b.wr - b.el) / b.L2; o = b.el + X * b.L2 * .42; out = V(-np.cos(A), -np.sin(A), 0); k = .074; ext = (-3.0, 4.2)
    if name == 'epaule': f = lambda p: b.skin(p); X = DIR; o = b.sh + X * .10; out = V(np.cos(A), np.sin(A), .15); k = .082; ext = (-2.6, 2.7)
    if name == 'mollet': f = lambda p: smin(b.leg(p), smin(ell(mirror(p) - V(b.an[0], 0, b.an[2]), (0, .035, .06), (.036, .034, .115)), sphere(mirror(p) - V(b.an[0], 0, b.an[2]), (0, .035, -.012), .032), .03), .03); X = V(0, -1, 0); o = b.kn + (b.an - b.kn) * .34; out = V(.55, 0, -.85); k = .088; ext = (-3.2, 4.2)
    if name == 'dos': f = lambda p: b.skin(p); X = V(1, 0, 0); o = V(0, 1.30, -.02); out = V(0, 0, -1); k = .20; ext = (-1.7, 1.7)
    if name == 'cotes': f = lambda p: smin(b.low(p), b.neck(p), .03); X = V(0, -1, 0); o = V(.06, 1.17, 0); out = V(.93, 0, .36); k = .165; ext = (-2.4, 2.4)
    if name == 'biceps': f = lambda p: b.skin(p); X = DIR; o = b.sh + X * b.L1 * .56; out = V(np.cos(A), np.sin(A), .15); k = .080; ext = (-2.6, 3.2)
    if name == 'main': f = lambda p: smin(b.arm(p), b.hand(p), .010); X = DIR; N = np.cross(DIR, V(0, 0, 1)); out = N if N[0] > 0 else -N; o = b.wr + X * .064; k = .064; ext = (-3.4, 2.6)
    if name == 'cuisse': f = lambda p: b.low(p); X = V(0, -1, 0); o = b.hip + (b.kn - b.hip) * .48; out = V(.35, 0, 1); k = .118; ext = (-2.3, 3.1)
    if name == 'cheville': f = lambda p: smin(b.leg(p), smin(smin(ell(mirror(p) - V(b.an[0], 0, b.an[2]), (0, .035, .06), (.036, .034, .115)), sphere(mirror(p) - V(b.an[0], 0, b.an[2]), (0, .035, -.012), .032), .03), sphere(mirror(p) - V(b.an[0], 0, b.an[2]), (.026, .010, 0), .013), .02), .03); X = V(0, -1, 0); o = b.an + V(0, .062, 0); out = V(1, 0, .25); k = .064; ext = (-4.2, 1.5)
    if name == 'torse': f = lambda p: b.skin(p); X = V(1, 0, 0); o = V(0, 1.30, -.02); out = V(0, 0, 1); k = .19; ext = (-1.8, 1.8)
    Y = out - X * (out @ X); Y /= np.linalg.norm(Y); W = np.cross(X, Y); s = 0.0
    for _ in range(60): s += float(f((o + Y * s)[None])[0]) * -1 if False else 0
    t = np.linspace(0, .3, 1200, dtype=np.float32); c = o + t[:, None] * Y; hit = t[np.argmax(f(c) > 0)]; o = o + Y * hit
    M = np.stack([X, Y, W]).astype(np.float32); g = lambda p: f((p * k) @ M + o).astype(np.float32) / k
    R = {'dos': 2.4, 'cotes': 1.15, 'torse': 2.4, 'main': 1.0}.get(name, float(hit / k)); z = {'dos': 2.6, 'cotes': 1.3, 'torse': 2.6, 'cheville': 3.1, 'cuisse': 1.5}.get(name, 1.15 if name != 'epaule' else 1.6); lo = (ext[0], -min(2.2 * R, 1.9), -z); hi = (ext[1], .35, z)
    return g, R, lo, hi
