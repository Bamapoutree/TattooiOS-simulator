"""Sculpte personnages et parties du corps, puis écrit assets/people.{json,bin}.
Usage : python tools/build_people.py [filtre]   (numpy, scipy, scikit-image, fast-simplification)
"""
import json, os, sys
os.environ.setdefault('OMP_NUM_THREADS', '1')
from concurrent.futures import ProcessPoolExecutor
from sdf import *
from body import *
from head import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
def glove(p):
    """Main gantée qui tient la machine : pointe en bas, manche sur l'axe y, en mètres."""
    def finger(pts, r0, r1):
        d = None; n = len(pts) - 1
        for i in range(n):
            c = cone(p, pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n); d = c if d is None else smin(d, c, .004)
        return d
    f = [finger([(.001, .050, -.0195), (.021, .068, -.031), (.046, .089, -.026), (.070, .088, -.014)], .0080, .0108),
         finger([(-.001, .060, .0205), (.022, .073, .031), (.052, .070, .037), (.082, .056, .028)], .0092, .0135),
         finger([(.0205, .043, -.004), (.040, .056, -.025), (.062, .078, -.020), (.080, .080, -.006)], .0082, .0112),
         finger([(.031, .026, .002), (.054, .036, -.021), (.078, .062, -.014), (.090, .068, -.002)], .0078, .0105),
         finger([(.046, .013, .010), (.068, .019, -.010), (.090, .045, -.006), (.099, .056, .006)], .0068, .0095)]
    d = f[0]
    for q in f[1:]: d = smin(d, q, .0035)
    d = smin(d, ell(p, (.092, .064, .013), (.031, .023, .031)), .016); d = smin(d, cone(p, (.100, .060, .016), (.168, .058, .050), .023, .0225), .018)
    u = (p - V(.100, .060, .016)) @ (V(.068, -.002, .034) / .076); d = d + .0009 * np.sin(u * 700) * step(.03, .05, u) * step(.11, .09, u)
    arm = cone(p, (.168, .058, .050), (.42, .075, .185), .0215, .036); d = np.where(u > .118, d + .004, d - .0012); return smin(smax(d, u - .118, .003), arm, .001)
def glove_part(p): return ((p - V(.100, .060, .016)) @ (V(.068, -.002, .034) / .076) > .1185).astype(np.uint8)

LIMBS = ('avant-bras', 'epaule', 'mollet', 'dos', 'cotes', 'biceps', 'main', 'cuisse', 'cheville', 'torse')

def job(a):
    name, kind, g, arg = a; b = Body(g); female = g == 'f'; rigid = True; part = None
    if kind == 'glove': f = lambda p: glove(p / 5) * 5; v, n, t = mesh(f, (-.12, .02, -.26), (2.0, .62, 1.1), .0078, 15000); return name, v, n, t, ambient(f, v, n, (.04, .1, .2)), glove_part(v / 5), None, None, 1.0
    if kind == 'limb':
        f, R, lo, hi = limb(arg); v, n, t = mesh(f, lo, hi, .016 if arg != 'dos' else .019, 20000); return name, v, n, t, ambient(f, v, n, (.06, .15, .3, .5)), np.zeros(len(v), np.uint8), None, None, R
    if kind in ('top', 'bottom', 'shoes', 'arms', 'bust', 'legs'):
        rigid = False
        if kind == 'top': f, part, (lo, hi) = top(b, arg); h, tris = .0032, 12500; ao = lambda p: np.minimum(np.minimum(f(p), b.leg(p)), b.neck(p))
        if kind == 'bottom': f, part, (lo, hi) = bottom(b, arg); h, tris = .0040, 7500; ao = f
        if kind == 'shoes': f, part, (lo, hi) = shoe(b, arg); h, tris = .0030, 4200; ao = lambda p: np.minimum(f(p), p[:, 1] + .001)
        if kind == 'arms': f = lambda p: smin(b.arm(p), b.hand(p), .010); lo, hi, h, tris = (-.56, .62, -.09), (.56, 1.48, .11), .0029, 9500; ao = lambda p: np.minimum(f(p), b.torso(p))
        if kind == 'bust': f = lambda p: smax(b.skin(p), np.maximum(1.17 - p[:, 1], b.along(p) - .05), .004); lo, hi, h, tris = (-.3, 1.15, -.16), (.3, 1.58, .16), .0042, 3200; ao = f
        if kind == 'legs': f = lambda p: smax(b.legs(p), p[:, 1] - .90, .004); lo, hi, h, tris = (-.2, .05, -.12), (.2, .91, .12), .0042, 5200; ao = f
    else:
        lo, hi = (-.12, -.13, -.15), (.12, .27, .13)
        if kind == 'head': H = HEADS[arg]; f = lambda p: head(p, H, female); part = lambda p: head_part(p, H, female); h, tris = .0015, 16000; ao = f
        if kind == 'hair': f = hair(arg); lo, hi, h, tris = (-.18, -.25, -.23), (.18, .37, .19), .0024, 15000; ao = lambda p: np.minimum(f(p), core(p, HEADS['m0']) + .004)
        if kind == 'under': f = ao = under_hair; h, tris = .004, 700
        if kind == 'beard': f = ao = beard(arg); h, tris = .0019, 5000
        if kind == 'brow': f = brow(female); lo, hi, h, tris = (-.064, .118, .035), (.064, .150, .10), .0010, 700; ao = None
    v, n, t = mesh(f, lo, hi, h, tris); oc = ambient(ao, v, n) if ao else np.ones(len(v), np.float32); pt = part(v) if part else np.zeros(len(v), np.uint8)
    if rigid:
        W = np.zeros((len(v), len(BONES)), np.float32); c = step(-.09, -.02, v[:, 1]) if kind == 'head' else 1.0; W[:, 4] = c; W[:, 3] = 1 - c; v = v + V(0, HEAD_Y[g], 0)
    else:
        W = b.weights(v)
        if arg == 'jupe':                                                            # l'étoffe passe d'une cuisse à l'autre sans se fendre
            L, R = [W[:, BONES.index(k + 'L')] + 0 for k in ('leg', 'shin')], [W[:, BONES.index(k + 'R')] + 0 for k in ('leg', 'shin')]; s = step(-.10, .10, v[:, 0])
            for k, a, c in zip(('leg', 'shin'), L, R): W[:, BONES.index(k + 'L')] = (a + c) * s; W[:, BONES.index(k + 'R')] = (a + c) * (1 - s)
    ix = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, ix, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); return name, v, n, t, oc, pt, ix, w, None

def main():
    J = [(f'limb_{k}', 'limb', 'm', k) for k in LIMBS] + [('limb_gant', 'glove', 'm', None)]
    for g in 'mf':
        J += [(f'{g}_top_{k}', 'top', g, k) for k in ('tee', 'hoodie', 'jacket', 'shirt', 'tank', 'maille') + (('corset',) if g == 'f' else ())] + [(f'{g}_bot_{k}', 'bottom', g, k) for k in ('jeans', 'cargo', 'shorts') + (('jupe',) if g == 'f' else ())] + [(f'{g}_shoe_{k}', 'shoes', g, k) for k in ('sneakers', 'boots')]
        J += [(f'{g}_{k}', k, g, None) for k in ('arms', 'bust', 'legs', 'brow')] + [(f'{g}_head_{g}{i}', 'head', g, f'{g}{i}') for i in range(3)]
    J += [(f'hair_{k}', 'hair', 'm', k) for k in ('court', 'raie', 'boucles', 'afro', 'rase', 'chignon', 'queue', 'couettes', 'long', 'libre', 'carre', 'ondule', 'pics', 'bonnet', 'casquette', 'crete')] + [('hair_dessous', 'under', 'm', None)] + [(f'beard_{k}', 'beard', 'm', k) for k in ('courte', 'longue')]
    path = os.path.join(OUT, 'people'); os.makedirs(OUT, exist_ok=True); parts, blob = {}, bytearray()
    def put(a, ty):
        while len(blob) % 4: blob.append(0)
        o = len(blob); blob.extend(np.ascontiguousarray(a, ty).tobytes()); return o
    only = sys.argv[1:]; old = None
    if only:                                                                  # ne refaire que certaines pièces
        old = json.load(open(path + '.json')), open(path + '.bin', 'rb').read(); J = [j for j in J if any(o in j[0] for o in only)]; done = {j[0] for j in J}
        for k, m in old[0]['parts'].items():
            if k in done: continue
            q = dict(m)
            for key, size in (('p', m['v'] * 8), ('n', m['v'] * 4), ('b', m['v'] * 4), ('w', m['v'] * 4), ('i', m['t'] * 6)):
                if key in m: q[key] = put(np.frombuffer(old[1], np.uint8, size, m[key]), np.uint8)
            parts[k] = q
    with ProcessPoolExecutor(4) as ex: res = list(ex.map(job, J))
    for name, v, n, t, ao, pt, ix, w, R in res:
        S = 16000 if R is None else 7000; q = np.zeros((len(v), 4), np.int16); q[:, :3] = np.round(v * S).clip(-32767, 32767); q[:, 3] = np.round(ao * 32767); nn = np.zeros((len(v), 4), np.int8); nn[:, :3] = np.round(n * 127); nn[:, 3] = pt
        m = parts[name] = dict(v=len(v), t=len(t), s=S, p=put(q, np.int16), n=put(nn, np.int8), i=put(t, np.uint16))
        if R is not None: m['R'] = round(R, 4); continue
        wi = np.round(w * 255).astype(np.int32); wi[:, 0] += 255 - wi.sum(1); m['b'] = put(ix, np.uint8); m['w'] = put(wi, np.uint8)
    joints = {g: {k: [round(float(c), 4) for c in getattr(Body(g), k)] for k in ('sh', 'el', 'wr', 'hip', 'kn', 'an')} for g in 'mf'}
    json.dump(dict(bones=BONES, joints=joints, headY=HEAD_Y, eye=[round(float(c), 4) for c in EYE], eyes={k: h['eye'] for k, h in HEADS.items()}, parts=parts), open(path + '.json', 'w'), separators=(',', ':')); open(path + '.bin', 'wb').write(blob)
    print(len(parts), 'pièces,', len(blob) // 1024, 'Ko', {k: m['R'] for k, m in parts.items() if 'R' in m})
if __name__ == '__main__': main()
