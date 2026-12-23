// Matières procédurales : couleur, relief et rugosité dessinés au démarrage, sans image à télécharger.
import * as THREE from '../vendor/three.module.js';
import { LITE } from './device.js';
const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function rng(i) { return () => { i = (i * 16807) % 2147483647; return i / 2147483647; }; }

/** Bruit de valeur répétable, 0..1, sur une grille n x n. */
export function noise(n, cells, seed = 7, oct = 4) {
  const out = new Float32Array(n * n), r = rng(seed); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const c = cells << o, g = Float32Array.from({ length: c * c }, r);
    for (let y = 0; y < n; y++) { const fy = (y / n) * c, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = y0 * c, b = ((y0 + 1) % c) * c; for (let x = 0; x < n; x++) { const fx = (x / n) * c, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % c; out[y * n + x] += amp * ((g[a + x0] * (1 - sx) + g[a + x1] * sx) * (1 - sy) + (g[b + x0] * (1 - sx) + g[b + x1] * sx) * sy); } }
    tot += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
/** Carte de normales à partir d'une hauteur h (n x n), répétable. */
export function normalFrom(h, n, k) {
  const c = canvas(n), x = c.getContext('2d'), d = x.createImageData(n, n), w = i => (i + n) % n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (h[j * n + w(i + 1)] - h[j * n + w(i - 1)]) * k, dy = (h[w(j + 1) * n + i] - h[w(j - 1) * n + i]) * k, l = 1 / Math.hypot(dx, dy, 1), q = (j * n + i) * 4; d.data[q] = (-dx * l * 0.5 + 0.5) * 255; d.data[q + 1] = (dy * l * 0.5 + 0.5) * 255; d.data[q + 2] = (l * 0.5 + 0.5) * 255; d.data[q + 3] = 255; }
  x.putImageData(d, 0, 0); return c;
}
/** Une image dessinée n'est envoyée qu'une fois à la carte graphique, puis son canevas est vidé : l'iPad manque vite de mémoire. */
const sources = new WeakMap();
export function wrap(c, rx = 1, ry = rx, color = false) {
  const t = new THREE.CanvasTexture(c); if (sources.has(c)) t.source = sources.get(c); else sources.set(c, t.source);
  t.onUpdate = () => queueMicrotask(() => { c.width = c.height = 1; });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = LITE ? 4 : 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const fit = c => { if (!LITE || c.width < 1024) return c; const o = canvas(c.width / 2); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); c.width = c.height = 1; return o; };
export const fabricNormal = () => once('fab', () => { const n = 128, h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = Math.sin((x / n) * 50.265) * Math.sin((y / n) * 50.265) * 0.5 + Math.sin(((x + y) / n) * 100.53) * 0.25; return wrap(normalFrom(h, n, 1.1), 40); });
export const skinNormal = () => once('skn', () => wrap(normalFrom(noise(256, 32, 5, 3), 256, 3.5), 14));

/** Fabrique {map, normalMap, roughnessMap} depuis une fonction (x, y, bruits) -> [r, v, b, hauteur, rugosité]. */
export function surface(key, n, fn, bump = 3) {
  return once(key, () => {
    const c = canvas(n), r = canvas(n), cx = c.getContext('2d'), rx = r.getContext('2d'), a = cx.createImageData(n, n), b = rx.createImageData(n, n), h = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, q = i * 4, v = fn(x, y, i); a.data[q] = v[0]; a.data[q + 1] = v[1]; a.data[q + 2] = v[2]; h[i] = v[3]; b.data[q] = b.data[q + 1] = b.data[q + 2] = v[4] * 255; a.data[q + 3] = b.data[q + 3] = 255; }
    cx.putImageData(a, 0, 0); rx.putImageData(b, 0, 0); return { c: fit(c), n: fit(normalFrom(h, n, bump)), r: fit(r) };
  });
}
export function surfaceMat(s, rx, ry, o = {}) { return new THREE.MeshStandardMaterial({ map: wrap(s.c, rx, ry, true), normalMap: wrap(s.n, rx, ry), roughnessMap: wrap(s.r, rx, ry), roughness: 1, ...o }); }
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

export const planks = base => surface('pl' + base, 1024, (() => {
  const [R, G, B] = hex(base), g = noise(1024, 8, 11, 5), f = noise(1024, 64, 3, 3), r = rng(91), rows = 8, tone = Array.from({ length: 64 }, () => 0.78 + r() * 0.36), sh = Array.from({ length: rows }, () => (r() * 1024) | 0);
  return (x, y) => { const row = (y / 128) | 0, xx = (x + sh[row]) % 1024, k = (xx / 512) | 0, id = row * 2 + k, ey = Math.min(y % 128, 128 - (y % 128)), ex = Math.min(xx % 512, 512 - (xx % 512)), gap = Math.min(ey, ex); const sx = (x + id * 97) & 1023, sy = (y * 7 + id * 151) & 1023, gr = g[(((y * 5 + id * 211) & 1023) * 1024) + ((sx >> 1))], fi = f[sy * 1024 + (sx >> 3)], ring = 0.5 + 0.5 * Math.sin(gr * 38 + y * 0.06), t = tone[id] * (0.86 + ring * 0.13 + (fi - 0.5) * 0.22), e = gap < 2 ? 0.35 : gap < 5 ? 0.8 : 1; return [R * t * e, G * t * e * (0.98 + 0.02 * tone[id]), B * t * e * (0.94 + ring * 0.06), Math.min(gap, 6) / 6 + ring * 0.05 + fi * 0.05, 0.42 + ring * 0.16 + (gap < 3 ? 0.35 : 0)]; };
})(), 3);
export const bricks = base => surface('br' + base, 1024, (() => {
  const N = 1024, [R, G, B] = hex(base), g = noise(N, 16, 21, 5), f = noise(N, 128, 9, 3), c = noise(N, 6, 44, 3), r = rng(5), tone = Array.from({ length: 64 }, () => [0.66 + r() * 0.5, 0.86 + r() * 0.26, r() * 6 - 3, r() > 0.86 ? 0.62 : 1]);
  return (x, y, i) => { // briques usées : arêtes ébréchées, teintes de cuisson, traces de chaux
    const row = (y / 128) | 0, xx = (x + (row % 2) * 128) % N, k = (xx / 256) | 0, [t, u, sl, burn] = tone[row * 4 + k], lx = xx % 256, ly = y % 128, w = (g[i] - 0.5) * 15 + (f[i] - 0.5) * 6, d = Math.min(lx, 256 - lx, ly, 128 - ly) + w, m = Math.max(0, Math.min(1, (d - 6) / 7)), pit = f[i] > 0.69 ? 0.72 : 1, lime = Math.max(0, c[i] - 0.60) * 1.1 * (0.5 + f[i]);
    const n = (0.80 + g[i] * 0.3 + (f[i] - 0.5) * 0.30) * t * burn * pit, mo = 168 * (0.78 + f[i] * 0.4), q = m * (1 - lime);
    return [mo * (1 - q) + R * n * q, mo * 0.94 * (1 - q) + G * n * u * q, mo * 0.86 * (1 - q) + B * n * u * q, m * (0.8 + sl * 0.03) + g[i] * 0.3 * m + f[i] * 0.16 - (1 - pit) * 0.35, 0.94 - m * 0.10];
  };
})(), 3.6);
/** Bois : cernes étirés dans le fil, pores fins et quelques veines sombres. */
export const wood = base => surface('wd' + base, 512, (() => { const [R, G, B] = hex(base), g = noise(512, 4, 31, 4), f = noise(512, 128, 13, 2), p = noise(512, 64, 77, 1); return (x, y) => { const w = g[y * 512 + (x >> 3)], q = 0.5 + 0.5 * Math.sin(w * 30 + y * 0.1227), v = Math.pow(q, 5), fi = f[y * 512 + (x >> 5)], po = p[((y * 3) & 511) * 512 + (x >> 4)] > 0.74 ? 0.86 : 1, t = (0.93 + q * 0.07 - v * 0.15 + (fi - 0.5) * 0.20) * po; return [R * t, G * t * (1 - v * 0.04), B * t * (1 - v * 0.08), fi * 0.22 - v * 0.10 - (1 - po) * 0.8, 0.46 + v * 0.10 + (1 - po)]; }; })(), 1.3);
export const leatherTex = () => surface('lea', 512, (() => { const a = noise(512, 40, 3, 2), b = noise(512, 6, 8, 3); return (x, y, i) => { const c = Math.abs(a[i] - 0.5) * 2, t = 205 + b[i] * 50 - (1 - Math.min(1, c * 5)) * 26; return [t, t, t, Math.min(1, c * 4), 0.38 + (1 - Math.min(1, c * 5)) * 0.22]; }; })(), 1.5);
export const plaster = () => surface('pla', 512, (() => { const a = noise(512, 10, 17, 5), b = noise(512, 90, 6, 2); return (x, y, i) => { const t = 236 + a[i] * 16 + (b[i] - 0.5) * 8; return [t, t, t, a[i] * 0.7 + b[i] * 0.3, 0.88]; }; })(), 1.6);
export const concrete = () => surface('con', 512, (() => { const a = noise(512, 8, 41, 5), b = noise(512, 128, 2, 2); return (x, y, i) => { const e = Math.min(x, 512 - x, y, 512 - y), k = e < 4 ? 0.62 : 1, t = (178 + a[i] * 46 + (b[i] - 0.5) * 26) * k; return [t, t * 0.98, t * 0.94, a[i] * 0.4 + b[i] * 0.3 + Math.min(e, 6) / 6, 0.9]; }; })(), 2);
export const asphalt = () => surface('asp', 512, (() => { const a = noise(512, 6, 4, 3), b = noise(512, 170, 12, 1); return (x, y, i) => { const t = 66 + a[i] * 22 + (b[i] - 0.5) * 34; return [t, t, t * 1.04, b[i], 0.95]; }; })(), 2.4);

export const painted = base => surface('pt' + base, 512, (() => { const [R, G, B] = hex(base), g = noise(512, 5, 23, 4), f = noise(512, 128, 9, 1); return (x, y, i) => { const b = f[y * 512 + (x >> 5)], t = 0.95 + g[i] * 0.08 + (b - 0.5) * 0.035; return [R * t, G * t, B * t, b * 0.10 + g[i] * 0.05, 0.40 + b * 0.10 + g[i] * 0.08]; }; })(), 1.2);
/** Papier peint damassé : médaillons, fleurs de lys et petites chauves-souris, en flocage légèrement brillant. */
export const damask = (bg, fg) => surface(`dm${bg}${fg}`, 1024, (() => {
  const N = 1024, c = canvas(N), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round';
  const leaf = (a, l, w) => { x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(w, -l * 0.3, w * 0.9, -l * 0.8, 0, -l); x.bezierCurveTo(-w * 0.9, -l * 0.8, -w, -l * 0.3, 0, 0); x.fill(); x.restore(); };
  const curl = (s, k) => { x.save(); x.scale(s, k); x.lineWidth = 15; x.beginPath(); x.moveTo(10, 150); x.bezierCurveTo(130, 140, 190, 40, 120, -10); x.bezierCurveTo(70, -40, 40, 10, 82, 22); x.stroke(); x.restore(); };
  const motif = (cx, cy, k) => { x.save(); x.translate(cx, cy); x.scale(k, k); for (const a of [0, 0.5, -0.5, 1.05, -1.05]) leaf(a, 190 - Math.abs(a) * 60, 40); for (const a of [Math.PI, Math.PI - 0.6, Math.PI + 0.6]) leaf(a, 150, 30); for (const s of [-1, 1]) { curl(s, 1); curl(s, -0.8); } x.globalCompositeOperation = 'destination-out'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, -150); x.lineTo(0, 110); x.stroke(); x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fill(); x.restore(); };
  const bat = (cx, cy, k) => { x.save(); x.translate(cx, cy); x.scale(k, k); x.beginPath(); x.moveTo(0, -14); x.lineTo(8, -26); x.lineTo(14, -10); x.bezierCurveTo(40, -34, 70, -30, 96, -8); x.bezierCurveTo(76, -8, 70, 4, 66, 18); x.bezierCurveTo(50, 4, 40, 8, 34, 24); x.bezierCurveTo(24, 10, 10, 14, 0, 34); x.bezierCurveTo(-10, 14, -24, 10, -34, 24); x.bezierCurveTo(-40, 8, -50, 4, -66, 18); x.bezierCurveTo(-70, 4, -76, -8, -96, -8); x.bezierCurveTo(-70, -30, -40, -34, -14, -10); x.lineTo(-8, -26); x.fill(); x.restore(); };
  for (const [a, b] of [[256, 256], [768, 768]]) motif(a, b, 1.05); for (const [a, b] of [[768, 256], [256, 768]]) bat(a, b, 1.25);
  x.lineWidth = 5; for (let i = -1; i < 3; i++) for (const s of [-1, 1]) { x.beginPath(); for (let t = 0; t <= 64; t++) { const y = t * 16, q = i * 512 + 256 + 256 + s * (128 + 120 * Math.cos((y / 512) * Math.PI)); t ? x.lineTo(q, y) : x.moveTo(q, y); } x.stroke(); }
  const m = x.getImageData(0, 0, N, N).data, A = hex(bg), B = hex(fg), g = noise(N, 8, 61, 5), f = noise(N, 128, 19, 2);
  return (px, py, i) => { const k = m[i * 4] / 255 * (m[i * 4 + 3] / 255), t = 0.90 + g[i] * 0.16 + (f[i] - 0.5) * 0.16; return [(A[0] + (B[0] - A[0]) * k) * t, (A[1] + (B[1] - A[1]) * k) * t, (A[2] + (B[2] - A[2]) * k) * t, k * 0.5 + f[i] * 0.12, 0.82 - k * 0.36]; };
})(), 1.6);
/** Damier de marbre veiné, joints fins. */
export const checker = (a, b) => surface(`ck${a}${b}`, 1024, (() => { const N = 1024, A = hex(a), B = hex(b), g = noise(N, 6, 71, 5), v = noise(N, 4, 29, 5); return (x, y, i) => { const w = (((x >> 8) + (y >> 8)) & 1), c = w ? A : B, e = Math.min(x & 255, 255 - (x & 255), y & 255, 255 - (y & 255)), id = ((x >> 8) * 7 + (y >> 8) * 13) % 5, j = (i + id * 90000) % (N * N), q = Math.pow(1 - Math.min(1, Math.abs(v[j] - 0.5) * 16), 3), t = (0.88 + g[i] * 0.22 + id * 0.012) * (e < 2 ? 0.45 : e < 5 ? 0.85 : 1), d = q * (w ? -46 : 52); return [c[0] * t + d, c[1] * t + d, c[2] * t + d * 0.95, Math.min(e, 6) / 6, 0.20 + g[i] * 0.16 + (e < 3 ? 0.5 : 0)]; }; })(), 1.6);
/** Pavés usés, en rangs décalés. */
export const cobbles = base => surface('cb' + base, 1024, (() => { const N = 1024, C = hex(base), g = noise(N, 16, 9, 5), f = noise(N, 128, 5, 2), r = rng(33), T = Array.from({ length: 256 }, () => 0.72 + r() * 0.42); return (x, y, i) => { const row = y >> 6, xx = (x + (row & 1) * 48) % N, k = (xx / 102.4) | 0, lx = xx - k * 102.4, ly = y & 63, w = (g[i] - 0.5) * 12, dx = Math.min(lx, 102.4 - lx) + w, dy = Math.min(ly, 64 - ly) + w, d = dx < 14 && dy < 14 ? 14 - Math.hypot(14 - dx, 14 - dy) : Math.min(dx, dy), m = Math.max(0, Math.min(1, (d - 3) / 8)), t = (0.8 + f[i] * 0.35) * T[(row * 10 + k) & 255]; return [C[0] * t * m + 40 * (1 - m), C[1] * t * m + 37 * (1 - m), C[2] * t * m + 36 * (1 - m), Math.sqrt(m) * 0.9 + g[i] * 0.2, 0.62 + f[i] * 0.2 + (1 - m) * 0.2]; }; })(), 4);
