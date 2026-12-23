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
LIMBS = ('avant-bras', 'epaule', 'mollet', 'dos', 'cotes')

def job(a):
    name, kind, g, arg = a; b = Body(g); female = g == 'f'; rigid = True; part = None
    if kind == 'limb':
        f, R, lo, hi = limb(arg); v, n, t = mesh(f, lo, hi, .021 if arg != 'dos' else .024, 9000); return name, v, n, t, ambient(f, v, n, (.06, .15, .3, .5)), np.zeros(len(v), np.uint8), None, None, R
    if kind in ('top', 'bottom', 'shoes', 'arms', 'bust', 'shins'):
        rigid = False
        if kind == 'top': f, part, (lo, hi) = top(b, arg); h, tris = .0046, 5200; ao = lambda p: np.minimum(np.minimum(f(p), b.leg(p)), b.neck(p))
        if kind == 'bottom': f, part, (lo, hi) = bottom(b, arg); h, tris = .0060, 3200; ao = f
        if kind == 'shoes': f, part, (lo, hi) = shoe(b, arg); h, tris = .0042, 1900; ao = lambda p: np.minimum(f(p), p[:, 1] + .001)
        if kind == 'arms': f = lambda p: smin(b.arm(p), b.hand(p), .010); lo, hi, h, tris = (-.56, .62, -.09), (.56, 1.48, .11), .0036, 6400; ao = lambda p: np.minimum(f(p), b.torso(p))
        if kind == 'bust': f = lambda p: smax(b.skin(p), np.maximum(1.17 - p[:, 1], b.along(p) - .05), .004); lo, hi, h, tris = (-.3, 1.15, -.16), (.3, 1.58, .16), .0055, 2000; ao = f
        if kind == 'shins': f = lambda p: smax(b.leg(p), p[:, 1] - .6, .004); lo, hi, h, tris = (-.2, .05, -.12), (.2, .61, .1), .0055, 1600; ao = f
    else:
        lo, hi = (-.12, -.13, -.15), (.12, .27, .13)
        if kind == 'head': H = HEADS[arg]; f = lambda p: head(p, H, female); part = lambda p: head_part(p, H, female); h, tris = .0021, 7000; ao = f
        if kind == 'hair': f = hair(arg); lo, hi, h, tris = (-.16, -.19, -.22), (.16, .32, .19), .0032, 3600; ao = lambda p: np.minimum(f(p), core(p, HEADS['m0']) + .004)
        if kind == 'under': f = ao = under_hair; h, tris = .004, 700
        if kind == 'beard': f = ao = beard(arg); h, tris = .0028, 1500
        if kind == 'brow': f = brow(female); lo, hi, h, tris = (-.062, .122, .035), (.062, .15, .10), .0010, 700; ao = None
    v, n, t = mesh(f, lo, hi, h, tris); oc = ambient(ao, v, n) if ao else np.ones(len(v), np.float32); pt = part(v) if part else np.zeros(len(v), np.uint8)
    if rigid:
        W = np.zeros((len(v), len(BONES)), np.float32); c = step(-.09, -.02, v[:, 1]) if kind == 'head' else 1.0; W[:, 4] = c; W[:, 3] = 1 - c; v = v + V(0, HEAD_Y[g], 0)
    else: W = b.weights(v)
    ix = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, ix, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); return name, v, n, t, oc, pt, ix, w, None

def main():
    J = [(f'limb_{k}', 'limb', 'm', k) for k in LIMBS]
    for g in 'mf':
        J += [(f'{g}_top_{k}', 'top', g, k) for k in ('tee', 'hoodie', 'jacket', 'shirt', 'tank')] + [(f'{g}_bot_{k}', 'bottom', g, k) for k in ('jeans', 'cargo', 'shorts')] + [(f'{g}_shoe_{k}', 'shoes', g, k) for k in ('sneakers', 'boots')]
        J += [(f'{g}_{k}', k, g, None) for k in ('arms', 'bust', 'shins', 'brow')] + [(f'{g}_head_{g}{i}', 'head', g, f'{g}{i}') for i in range(3)]
    J += [(f'hair_{k}', 'hair', 'm', k) for k in ('court', 'raie', 'boucles', 'afro', 'rase', 'chignon', 'queue', 'long', 'carre', 'ondule', 'bonnet', 'casquette', 'crete')] + [('hair_dessous', 'under', 'm', None)] + [(f'beard_{k}', 'beard', 'm', k) for k in ('courte', 'longue')]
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
