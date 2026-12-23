"""Petite boîte à outils de sculpture par champs de distance (SDF)."""
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

V = lambda *a: np.array(a, dtype=np.float32)

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def sphere(p, c, r): return np.linalg.norm(p - V(*c), axis=1) - r
def ell(p, c, r):
    q = p - V(*c); r = V(*r); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cone(p, a, b, ra, rb, flat=None):
    """Capsule effilée ; flat = facteur d'écrasement selon z."""
    a, b = V(*a), V(*b); ba = b - a; pa = p - a
    h = np.clip(pa @ ba / (ba @ ba), 0, 1); q = pa - h[:, None] * ba
    if flat: q = q * V(1, 1, 1 / flat)
    return np.linalg.norm(q, axis=1) - (ra + (rb - ra) * h)
def box(p, c, h, r=0.0):
    q = np.abs(p - V(*c)) - (V(*h) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def loft(p, keys, n=2.3):
    """Sections elliptiques empilées en y : (y, demi-largeur, demi-profondeur, centre z)."""
    k = np.array(keys, dtype=np.float32); y = p[:, 1]
    from scipy.interpolate import PchipInterpolator
    yy = np.clip(y, k[0, 0], k[-1, 0]); f = PchipInterpolator(k[:, 0], k[:, 1:])(yy).astype(np.float32)
    wx, wz, cz = f[:, 0], f[:, 1], f[:, 2]
    q = (np.abs(p[:, 0] / wx) ** n + np.abs((p[:, 2] - cz) / wz) ** n) ** (1 / n)
    d = (q - 1) * np.minimum(wx, wz)
    return smax(d, np.maximum(k[0, 0] - y, y - k[-1, 0]), 0.012)
def mirror(p):
    q = p.copy(); q[:, 0] = np.abs(q[:, 0]); return q

def grad(f, p, e=0.0012):
    g = np.stack([f(p + V(*(e if i == j else 0 for j in range(3)))) - f(p - V(*(e if i == j else 0 for j in range(3)))) for i in range(3)], 1)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

def mesh(f, lo, hi, h, tris):
    """Extrait puis décime une surface. Renvoie sommets, normales lisses et faces."""
    ax = [np.arange(lo[i], hi[i] + h, h, dtype=np.float32) for i in range(3)]
    sh = tuple(len(a) for a in ax)
    # évaluation grossière d'abord : seules les cellules proches de la surface sont affinées
    P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    d = np.concatenate([f(c) for c in np.array_split(P, max(1, len(P) // 400000))]).reshape(sh)
    v, t, _, _ = marching_cubes(d, 0, spacing=(h,) * 3); v = v.astype(np.float32) + V(*lo)
    if len(t) > tris: v, t = fast_simplification.simplify(v, t.astype(np.int32), target_count=tris, agg=3)
    v = v.astype(np.float32); n = grad(f, v)
    v = v - n * np.clip(f(v), -h, h)[:, None] * 0.8
    # sens des faces cohérent avec les normales
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); bad = (fn * n[t].mean(1)).sum(1) < 0
    if bad.mean() > 0.5: t = t[:, ::-1]
    # là où le champ est anguleux, le gradient ment : on reprend la normale des faces
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); vn = np.zeros_like(v)
    for k in range(3): np.add.at(vn, t[:, k], fn)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12); k = step(.2, .75, (n * vn).sum(1))[:, None]
    n = vn * (1 - k) + n * k; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6)
    return v, n.astype(np.float32), t.astype(np.int32)

def ambient(f, v, n, dist=(0.012, 0.03, 0.06, 0.11)):
    """Occlusion ambiante lue dans le champ de distance."""
    o = np.zeros(len(v), np.float32); w = 0
    for i, s in enumerate(dist):
        k = 0.8 ** i; o += k * np.clip((s - f(v + n * s)) / s, 0, 1); w += k
    return np.clip(1 - o / w * 1.15, 0.25, 1)
