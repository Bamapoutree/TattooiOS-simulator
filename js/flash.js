// Atelier de dessin des flashs : courbes, formes qui se recouvrent, hachures de gravure, dégradés et points.
// Tout est calculé en points dans un carré de 1000 x 1000. On dessine du fond vers l'avant : chaque forme efface ce qu'elle cache.
export const TAU = Math.PI * 2, BLACK = '#17151f', SHADE = 'ombre';
const { sin, cos, hypot, atan2, max, min, abs, sqrt, PI } = Math;
export const rnd = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
export const lerp = (a, b, t) => a + (b - a) * t;

/** Courbe lisse passant par les points. Un troisième nombre non nul marque un angle vif. */
export function S(pts, closed = false) {
  const P = pts.map(p => [p[0], p[1]]), n = P.length, C = pts.map(p => !!p[2]);
  if (n < 2) return P;
  if (closed) { const k = C.indexOf(true); if (k > 0) { P.push(...P.splice(0, k)); C.push(...C.splice(0, k)); } if (k >= 0) { P.push(P[0]); C.push(true); return run(P, C, false); } return run(P, C, true); }
  return run(P, C, false);
}
function run(P, C, loop) {
  const out = [], n = P.length, at = i => (loop ? P[(i + n) % n] : P[max(0, min(n - 1, i))]), m = loop ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const b = at(i), c = at(i + 1), a = C[i] ? b : at(i - 1), d = C[(i + 1) % n] ? c : at(i + 2), l = hypot(c[0] - b[0], c[1] - b[1]), k = max(2, Math.ceil(l / 5));
    const t1 = sqrt(hypot(b[0] - a[0], b[1] - a[1])) || 1e-3, t2 = sqrt(l) || 1e-3, t3 = sqrt(hypot(d[0] - c[0], d[1] - c[1])) || 1e-3, M = [0, 0], N = [0, 0];
    for (const q of [0, 1]) { // tangentes centripètes : pas de boucle parasite dans les virages serrés
      M[q] = a === b ? (c[q] - b[q]) * 0.6 : t2 * ((b[q] - a[q]) / t1 - (c[q] - a[q]) / (t1 + t2) + (c[q] - b[q]) / t2); N[q] = c === d ? (c[q] - b[q]) * 0.6 : t2 * ((c[q] - b[q]) / t2 - (d[q] - b[q]) / (t2 + t3) + (d[q] - c[q]) / t3);
    }
    for (let j = 0; j < k; j++) { const t = j / k, t_2 = t * t, t_3 = t_2 * t, h1 = 2 * t_3 - 3 * t_2 + 1, h2 = t_3 - 2 * t_2 + t, h3 = 3 * t_2 - 2 * t_3, h4 = t_3 - t_2; out.push([h1 * b[0] + h2 * M[0] + h3 * c[0] + h4 * N[0], h1 * b[1] + h2 * M[1] + h3 * c[1] + h4 * N[1]]); }
  }
  out.push([...(loop ? P[0] : P[n - 1])]); return out;
}
export const L = (...pts) => S(pts.map(p => [p[0], p[1], 1]));
export const poly = pts => S(pts.map(p => [p[0], p[1], 1]), true);
export const ell = (x, y, a, b = a, r = 0, t0 = 0, t1 = TAU) => { const n = max(8, Math.ceil((max(a, b) * abs(t1 - t0)) / 5)); return Array.from({ length: n + 1 }, (_, i) => { const t = lerp(t0, t1, i / n), u = cos(t) * a, v = sin(t) * b; return [x + u * cos(r) - v * sin(r), y + u * sin(r) + v * cos(r)]; }); };
export const arc = (x, y, r, t0, t1) => ell(x, y, r, r, 0, t0, t1);
/** Contour fermé symétrique autour de x = 0 à partir de sa moitié droite, de haut en bas. */
export const H = pts => S([...pts, ...pts.slice().reverse().filter(p => abs(p[0]) > 0.5).map(p => [-p[0], p[1], p[2]])], true);
export const spiral = (x, y, r, t0, turns, k = 0.12) => { const n = Math.ceil(abs(turns) * 40); return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, q = r * Math.pow(k, u), t = t0 + turns * TAU * u; return [x + cos(t) * q, y + sin(t) * q]; }); };
export const len = p => { let l = 0; for (let i = 1; i < p.length; i++) l += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
/** Point et direction à la fraction t d'une courbe. */
export function on(p, t) { let l = len(p) * max(0, min(1, t)); for (let i = 1; i < p.length; i++) { const d = hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (l <= d || i === p.length - 1) { const k = d ? min(1, l / d) : 0; return [lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k), atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0])]; } l -= d; } return [...p[0], 0]; }
export const part = (p, a, b, n) => { n ??= max(3, Math.ceil((len(p) * abs(b - a)) / 5)); return Array.from({ length: n + 1 }, (_, i) => on(p, lerp(a, b, i / n)).slice(0, 2)); };
/** Ruban : bande de largeur variable autour d'une courbe. Renvoie les deux bords et le contour fermé. */
export function ribbon(c, w, a = 0, b = 1) { const n = max(6, Math.ceil((len(c) * (b - a)) / 6)), l = [], r = []; for (let i = 0; i <= n; i++) { const t = lerp(a, b, i / n), p = on(c, t), q = w(t); l.push([p[0] + sin(p[2]) * q, p[1] - cos(p[2]) * q]); r.push([p[0] - sin(p[2]) * q, p[1] + cos(p[2]) * q]); } return { l, r, edge: [...l, ...r.slice().reverse(), l[0]] }; }
export function inside(p, x, y) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = min(a, x); b = min(b, y); c = max(c, x); d = max(d, y); } return [a, b, c, d]; };
const even = (p, step = 5) => { const l = len(p), n = max(1, Math.round(l / step)); return l < 1 ? [p[0], [p[0][0] + 0.4, p[0][1]]] : Array.from({ length: n + 1 }, (_, i) => on2(p, (l * i) / n)); };
function on2(p, l) { let i = p._i ?? 1, s = p._s ?? 0; if (l < s) { i = 1; s = 0; } for (; i < p.length; i++) { const d = hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s + d >= l || i === p.length - 1) { p._i = i; p._s = s; const k = d ? min(1, (l - s) / d) : 0; return [lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)]; } s += d; } return p[p.length - 1]; }

/** Planche à dessin. w : 1 trait fin, 2 moyen, 3 épais. */
export class Board {
  constructor(seed = 7) { this.lines = []; this.ops = []; this.m = [1, 0, 0, 1, 0, 0]; this.clip = null; this.r = rnd(seed * 7919 + 13); }
  t(p) { const [a, b, c, d, e, f] = this.m; return p.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]); }
  /** Dessine fn déplacé en x, y, agrandi de s, tourné de r (radians), retourné si flip. Le repère local est centré sur 0,0. */
  at(x, y, s, r, fn, flip = 1) { const o = this.m, [a, b, c, d, e, f] = o, C = cos(r) * s, D = sin(r) * s, n = [C * flip, D * flip, -D, C, x, y]; this.m = [a * n[0] + c * n[1], b * n[0] + d * n[1], a * n[2] + c * n[3], b * n[2] + d * n[3], a * x + c * y + e, b * x + d * y + f]; fn(this); this.m = o; return this; }
  /** Deux fois, en miroir autour de x = cx. */
  sym(fn, cx = 0) { fn(this, 1); const o = this.m, [a, b, c, d, e, f] = o; this.m = [-a, -b, c, d, a * 2 * cx + e, b * 2 * cx + f]; fn(this, -1); this.m = o; return this; }
  /** Limite ce que dessine fn à l'intérieur de p. */
  within(p, fn) { const o = this.clip; this.clip = [...(o ?? []), this.t(p)]; fn(this); this.clip = o; return this; }
  line(p, w = 1) { const k = sqrt(abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])); this.raw(this.t(p), k < 0.3 ? 1 : k < 0.62 ? min(w, 2) : w); return this; }
  raw(p, w) {
    if (!this.clip) { this.lines.push({ p, w }); return; }
    let out = [p]; for (const c of this.clip) out = out.flatMap(q => split(q, c, true)); for (const q of out) if (len(q) > 5) this.lines.push({ p: q, w });
  }
  /** Efface tout ce qui se trouve sous p. */
  hide(p) { const c = this.t(p), b = box(c), out = []; for (const l of this.lines) { const e = box(l.p); if (e[0] > b[2] || e[2] < b[0] || e[1] > b[3] || e[3] < b[1]) { out.push(l); continue; } for (const q of split(l.p, c, false)) if (q === l.p || len(q) > 5) out.push({ p: q, w: l.w }); } this.lines = out; if (this.ops.length) this.ops.push({ hide: c }); return this; }
  /** Forme pleine de peau : cache le fond puis trace son contour. */
  shape(p, w = 2) { this.hide(p); return this.line(p, w); }
  fill(p, c, g = null) { this.ops.push({ p: this.t(p), c, g: g && [...this.t([[g[0], g[1]]])[0], ...this.t([[g[2], g[3]]])[0], g[4] ?? 1, g[5] ?? 0.12], clip: this.clip }); return this; }
  black(p, w = 2) { this.hide(p); this.fill(p, BLACK); return w ? this.line(p, w) : this; }
  color(p, c) { return this.fill(p, c); }
  /** Dégradé : foncé en (x0, y0), clair en (x1, y1). */
  tone(p, x0, y0, x1, y1, a = 1, b = 0.1) { return this.fill(p, SHADE, [x0, y0, x1, y1, a, b]); }
  /** Hachures parties d'un bord, comme une gravure. side : 1 ou -1 ; lean : inclinaison ; bend : courbure. */
  rim(c, { n = 12, l = 30, side = 1, lean = 0.25, bend = 0.12, w = 1, a = 0, b = 1, alt = 0.62, flat = 0, off = 0 } = {}) {
    for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0.5, p = on(c, lerp(a, b, u)), q = (flat ? 1 : 0.35 + 0.65 * sin(PI * min(0.98, max(0.02, u)))) * (i % 2 ? alt : 1) * l, h = p[2] + (PI / 2 + lean) * side, x = p[0] + cos(h) * off, y = p[1] + sin(h) * off, e = [x + cos(h + bend) * q, y + sin(h + bend) * q], m = [x + cos(h - bend) * q * 0.5, y + sin(h - bend) * q * 0.5]; this.line(S([[x, y], m, e]), w); }
    return this;
  }
  /** Hachures parallèles dans une forme. */
  hatch(p, { gap = 14, ang = 0.7, w = 1, k = 1, bend = 0 } = {}) { const [a, b, c, d] = box(p), x = (a + c) / 2, y = (b + d) / 2, R = hypot(c - a, d - b) / 2 + 4; return this.within(p, () => { for (let o = -R; o <= R; o += gap) { const u = cos(ang), v = sin(ang), X = x - v * o, Y = y + u * o; this.line(S([[X - u * R, Y - v * R], [X - v * bend * R * 0.3, Y + u * bend * R * 0.3], [X + u * R * (k * 2 - 1), Y + v * R * (k * 2 - 1)]]), w); } }); }
  dot(x, y, w = 2) { const [q] = this.t([[x, y]]); if (this.clip && !this.clip.every(c => inside(c, q[0], q[1]))) return this; this.lines.push({ p: [q, [q[0] + 0.4, q[1]]], w, dot: 1 }); return this; }
  /** Pointillé de plus en plus dense vers (x0, y0). */
  stipple(p, n, x0, y0, R, gap = 17, w = 1) { const [a, b, c, d] = box(p), P = []; for (let i = 0; i < n * 60 && P.length < n; i++) { const x = lerp(a, c, this.r()), y = lerp(b, d, this.r()), q = hypot(x - x0, y - y0) / R; if (q > 1 || this.r() < q * 0.85 || !inside(p, x, y) || P.some(o => hypot(o[0] - x, o[1] - y) < gap * (0.75 + q))) continue; P.push([x, y]); this.dot(x, y, w); } return this; }
  /** Cadre le dessin, recolle les morceaux de traits et renvoie des points réguliers. ops : aplats et effacements, dans l'ordre. */
  done(pad = 45) {
    const all = this.lines.flatMap(l => l.p), [a, b, c, d] = box(all), k = (1000 - pad * 2) / max(c - a, d - b), x = 500 - ((a + c) / 2) * k, y = 500 - ((b + d) / 2) * k, T = p => p.map(q => [q[0] * k + x, q[1] * k + y]);
    const lines = join(this.lines).map(l => ({ p: l.dot ? T(l.p) : even(T(l.p)), w: l.w, dot: l.dot }));
    return { lines, ops: this.ops.map(o => (o.hide ? { hide: T(o.hide) } : { p: T(o.p), c: o.c, clip: o.clip?.map(T), g: o.g && [...T([[o.g[0], o.g[1]]])[0], ...T([[o.g[2], o.g[3]]])[0], o.g[4], o.g[5]] })) };
  }
}
/** Coupe une ligne par une forme : garde les morceaux intérieurs ou extérieurs. */
function split(p, c, keep) {
  const [a, b, d, e] = box(c), I = p.map(([x, y]) => x >= a && x <= d && y >= b && y <= e && inside(c, x, y)); if (I.every(v => v === keep)) return [p]; const out = []; let q = [];
  for (let i = 0; i < p.length; i++) { if (I[i] === keep) { if (!q.length && i) q.push(edge(p[i - 1], p[i], c, I[i - 1])); q.push(p[i]); } else if (q.length) { q.push(edge(p[i - 1], p[i], c, I[i - 1])); out.push(q); q = []; } }
  if (q.length) out.push(q); return out;
}
function edge(a, b, c, ia) { let u = 0, v = 1; for (let i = 0; i < 6; i++) { const m = (u + v) / 2; if (inside(c, lerp(a[0], b[0], m), lerp(a[1], b[1], m)) === ia) u = m; else v = m; } return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }
/** Recolle les traits de même épaisseur dont les bouts se touchent dans la même direction. */
function join(list) {
  const out = [], near = (a, b) => abs(a[0] - b[0]) < 1.2 && abs(a[1] - b[1]) < 1.2;
  for (const l of list) { if (l.dot) { out.push(l); continue; } let p = l.p; for (let t = 0; t < 2; t++) { const i = out.findIndex(o => !o.dot && o.w === l.w && (near(o.p[o.p.length - 1], p[0]) || near(o.p[o.p.length - 1], p[p.length - 1]) || near(o.p[0], p[0]) || near(o.p[0], p[p.length - 1])) && !near(o.p[0], o.p[o.p.length - 1])); if (i < 0) break; let q = out.splice(i, 1)[0].p; const e = q[q.length - 1]; if (near(e, p[0])) p = [...q, ...p.slice(1)]; else if (near(e, p[p.length - 1])) p = [...q, ...p.slice().reverse().slice(1)]; else if (near(q[0], p[0])) p = [...q.slice().reverse(), ...p.slice(1)]; else p = [...p, ...q.slice(1)]; if (near(p[0], p[p.length - 1])) break; } out.push({ p, w: l.w }); }
  return out;
}
