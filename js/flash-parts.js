// Éléments de dessin gothiques réutilisés dans les flashs. Repère local centré sur 0,0, y vers le bas.
import { S, L, poly, ell, arc, H, on, part, ribbon, inside, lerp, spiral, len, TAU } from './flash.js';
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math;
const X = (p, s) => p.map(([x, y, c]) => [x * s, y, c]);

/* --- végétal --- */
/** Pétale à bord roulé : base en 0,0, pointe vers le haut. */
export function petal(b, w, h, { n = 8, dark = 1, w1 = 2, tip = 0.04 } = {}) {
  const e = S([[-0.2 * w, 0], [-0.44 * w, -0.3 * h], [-0.53 * w, -0.64 * h], [-0.36 * w, -0.88 * h], [-0.1 * w, -0.95 * h], [tip * w, -1.04 * h, 1], [0.2 * w, -0.93 * h], [0.42 * w, -0.83 * h], [0.53 * w, -0.6 * h], [0.43 * w, -0.28 * h], [0.2 * w, 0]]);
  b.hide(e); if (dark) b.tone(e, 0, -0.25 * h, 0, -0.86 * h, 1.25 * dark, 0.02); b.line(e, w1);
  if (w * h < 21000 && !n) return; const q = S([[-0.52 * w, -0.6 * h], [-0.33 * w, -0.76 * h], [-0.08 * w, -0.8 * h], [tip * w, -0.87 * h], [0.18 * w, -0.79 * h], [0.38 * w, -0.72 * h], [0.52 * w, -0.56 * h]]); b.line(q, 1);
  if (n) for (let i = 0; i < n; i++) { const t = lerp(0.1, 0.9, i / (n - 1)), p = on(q, t), x = (t - 0.5) * w * 0.5; b.line(S([[lerp(x, p[0], 0.12), lerp(-0.1 * h, p[1], 0.12)], [lerp(x, p[0], 0.5) * 1.08, lerp(-0.1 * h, p[1], 0.5)], [lerp(x, p[0], i % 2 ? 0.72 : 0.9), lerp(-0.1 * h, p[1], i % 2 ? 0.72 : 0.9)]]), 1); }
}
export function rose(b, R, { n = 9, dark = 1 } = {}) {
  const lite = R * abs(b.m[0] * b.m[3] - b.m[1] * b.m[2]) ** 0.5 < 125; if (lite) n = 0; b.hide(ell(0, 0, R * 0.8)); const ring = (k, r, w, off, hn) => { for (let i = 0; i < k; i++) { const a = off + (i / k) * TAU; b.at(0, 0, 1, a, q => petal(q, w * (1 + 0.07 * sin(i * 2.3)), r * (1 + 0.05 * cos(i * 3.1)), { n: hn, dark, tip: 0.05 * cos(i * 1.7) })); } };
  ring(5, R, R * 1.12, 0.25, n); if (!lite) ring(5, R * 0.79, R * 0.92, 0.9, n > 5 ? n - 2 : 0);
  for (let i = 0; i < (lite ? 7 : 8); i += lite ? 2 : 1) { // cœur : pétales enroulés les uns sur les autres
    const r = R * [0.57, 0.52, 0.45, 0.385, 0.32, 0.25, 0.18, 0.11][i], a = 0.5 + i * 2.3, o = R * [0.05, 0.05, 0.05, 0.045, 0.04, 0.035, 0.03, 0.02][i], x = cos(a) * o, y = sin(a) * o, g = a + PI;
    const e = S(Array.from({ length: 12 }, (_, j) => { const t = g + (j / 12) * TAU, q = j === 0 ? 1.13 : 1 + 0.025 * sin(j * 2.6 + i); return [x + cos(t) * r * q, y + sin(t) * r * q * 0.97, j === 0 && i < 6]; }), true); b.hide(e); b.tone(e, x + cos(g + 1.2) * r, y + sin(g + 1.2) * r, x - cos(g + 1.2) * r, y - sin(g + 1.2) * r, 1.3 * dark, 0.05); b.line(e, 2);
    if (n && i < 5) b.rim(ell(x, y, r, r * 0.97, 0, g + 0.5, g + 2.7), { n: n + 2 - i, l: r * 0.2, side: 1, lean: 0.1, w: 1 });
  }
}
export function leaf(b, l, w = l * 0.52, { n = 6, dark = 1, w1 = 2 } = {}) { // base en 0,0, pointe vers le haut
  const W = t => sin(PI * Math.pow(t, 0.72)) * w * 0.5, side = s => { const o = []; for (let i = 0; i < n; i++) { const t = (i + 0.7) / (n + 0.4); o.push([s * W(t - 0.03) * 0.97, -l * (t - 0.045)], [s * (W(t) + w * 0.04), -l * (t + 0.035), 1]); } return o; };
  const R_ = side(1), e = S([[0, 0, 1], ...R_, [0, -l, 1], ...side(-1).reverse()], true); b.hide(e); if (dark) b.tone([...S([[0, 0, 1], ...R_, [0, -l, 1]]), [0, 0]], 0, 0, w * 0.45, 0, 1.2 * dark, 0.3); b.line(e, w1);
  b.line(S([[0, 0], [w * 0.03, -l * 0.5], [0, -l * 0.94]]), 1); b.within(e, () => { for (let i = 0; i < n; i++) { const y = -l * ((i + 0.3) / (n + 0.6)); for (const s of [-1, 1]) { b.line(S([[0, y], [s * w * 0.25, y - l * 0.06], [s * w * 0.6, y - l * 0.16]]), 1); if (s > 0) b.line(S([[w * 0.1, y - l * 0.09], [w * 0.28, y - l * 0.13], [w * 0.42, y - l * 0.19]]), 1); } } });
}
export function thorns(b, c, w, n, { w1 = 2, l = w * 2.2, hatch = 1, a = 0.05, z = 0.95 } = {}) { // tige à épines
  for (let i = 0; i < n; i++) { const t = lerp(a, z, (i + 0.5) / n), p = on(c, t), s = i % 2 ? 1 : -1, x = p[0] + cos(p[2] + s * PI / 2) * w * 0.7, y = p[1] + sin(p[2] + s * PI / 2) * w * 0.7, h = p[2] + s * 1.15; b.shape(S([[x - cos(p[2]) * w * 0.85, y - sin(p[2]) * w * 0.85, 1], [x + cos(h) * l * 0.5 - cos(p[2]) * w * 0.12, y + sin(h) * l * 0.5 - sin(p[2]) * w * 0.12], [x + cos(h) * l, y + sin(h) * l, 1], [x + cos(p[2]) * w * 0.85, y + sin(p[2]) * w * 0.85, 1]], true), w1); }
  const r = ribbon(c, t => w * (0.7 + 0.3 * sin(PI * t))); b.shape(r.edge, w1); if (hatch) b.rim(r.r, { n: Math.round(len(c) / 26), l: w * 0.9, side: -1, flat: 1, lean: 0.4 });
}
/** Volute de ferronnerie qui se termine en feuille. */
export function scroll(b, s, { w = 0.1, w1 = 2, leafy = 1 } = {}) {
  const c = S([[0, 0], [0.42 * s, -0.12 * s], [0.78 * s, -0.42 * s], [0.74 * s, -0.8 * s], [0.4 * s, -0.86 * s], [0.27 * s, -0.6 * s], [0.44 * s, -0.46 * s], [0.55 * s, -0.58 * s]]), r = ribbon(c, t => s * w * (1.05 - t * 0.9)); b.shape(r.edge, w1); b.shape(ell(0.52 * s, -0.6 * s, s * 0.06), w1);
  if (leafy) for (const [t, a, q] of [[0.16, 0.55, 0.42], [0.4, 0.6, 0.36], [0.3, -0.7, 0.3]]) { const p = on(c, t); b.at(p[0], p[1], 1, p[2] + PI / 2 - a, g => { const e = S([[0, 0, 1], [0.13 * q * s, -0.4 * q * s], [0.05 * q * s, -q * s, 1], [-0.17 * q * s, -0.5 * q * s]], true); g.shape(e, w1); g.line(S([[0, 0], [-0.03 * q * s, -0.4 * q * s], [0.03 * q * s, -0.8 * q * s]]), 1); }); }
}

/* --- os --- */
export function skull(b, { crack = 1, hatch = 1, jaw = 1, teeth = 6 } = {}) { // environ 560 x 800
  if (jaw) {
    const j = H([[0, 392], [70, 390], [135, 350], [180, 262], [206, 130], [196, 60, 1], [0, 60, 1]]); b.shape(j, 3); b.tone(j, 0, 380, 0, 220, 0.9, 0.2);
    b.sym(() => { if (hatch) b.rim(S([[196, 150], [172, 268], [128, 346], [66, 386]]), { n: 13, l: 44, side: 1, lean: 0.3 }); b.line(S([[0, 372], [30, 360], [52, 336]]), 1); });
    for (let i = -teeth + 1; i < teeth; i += 1) { const u = i / teeth, x = sin(u * 1.35) * 118, w = 21 * cos(u * 1.2) + 1, y = 262 - u * u * 34; b.shape(S([[x - w * 0.5, y - 48, 1], [x + w * 0.5, y - 48, 1], [x + w * 0.46, y + 6], [x, y + 16], [x - w * 0.46, y + 6]], true), 1); }
  }
  const g = H([[0, -392], [120, -380], [225, -318], [284, -200], [282, -80], [250, 10], [268, 62], [262, 124], [214, 176], [160, 190], [138, 226], [80, 244], [0, 248]]);
  b.hide(g); b.tone(g, 0, 330, 0, -120, 1, 0); b.sym(() => b.tone(S([[284, -200], [262, -190], [222, -110], [240, -30], [250, 10], [282, -80]], true), 290, 0, 215, 0, 1, 0)); b.line(g, 3);
  b.sym(() => {
    const o = S([[44, 34], [52, -22], [84, -48], [150, -72], [212, -50], [222, 8], [198, 66], [140, 88], [80, 76]], true); b.black(o, 2); b.line(S([[40, -34], [66, -78], [146, -108], [230, -88], [248, -14]]), 2); if (hatch) { b.rim(S([[60, -88], [146, -116], [224, -80]]), { n: 8, l: 34, side: -1, lean: -0.2 }); b.rim(S([[284, -200], [286, -110], [252, 6]]), { n: 13, l: 66, side: 1, lean: 0.12 }); b.rim(S([[236, -306], [270, -252], [284, -200]]), { n: 6, l: 36, side: 1 }); }
    b.line(S([[250, 10], [230, 60], [246, 108]]), 1); b.black(S([[236, 116, 1], [204, 132], [168, 128], [148, 176], [186, 176]], true), 2); b.line(S([[60, 84], [74, 124], [130, 140]]), 1); if (hatch) b.rim(S([[70, 118], [100, 138], [140, 142]]), { n: 5, l: 28, side: 1, lean: -0.2 });
    b.black(S([[4, 62, 1], [26, 74], [44, 122], [30, 142], [6, 128, 1]], true), 2);
  });
  for (let i = -teeth + 1; i < teeth; i++) { const u = i / teeth, x = sin(u * 1.35) * 132, w = 24 * cos(u * 1.2) + 1, y = 214 - u * u * 26, h = i % teeth ? 52 : 56; b.shape(S([[x - w * 0.42, y - h * 0.5], [x, y - h * 0.62], [x + w * 0.42, y - h * 0.5], [x + w * 0.5, y + h * 0.38], [x + w * 0.36, y + h * 0.5], [x - w * 0.36, y + h * 0.5], [x - w * 0.5, y + h * 0.38]], true), 2); if (hatch) b.line(L([x, y - h * 0.85], [x, y - h * 1.25]), 1); }
  if (crack) { b.line(L([60, -384], [42, -330], [84, -300], [54, -250], [90, -214], [76, -176]), 2); b.line(L([84, -300], [126, -286], [142, -250]), 1); b.line(L([54, -250], [20, -232]), 1); b.line(L([-206, -250], [-170, -236], [-160, -200], [-126, -190]), 1); }
}
export function bone(b, x0, y0, x1, y1, w, { hatch = 1, w1 = 2, dark = 0.8 } = {}) {
  const l = hypot(x1 - x0, y1 - y0); b.at(x0, y0, 1, atan2(y1 - y0, x1 - x0) - PI / 2, () => { const e = S([[-w * 0.55, 0.02 * l], [0, w * 0.18], [w * 0.55, 0.02 * l], [w * 0.62, 0.12 * l], [w * 0.36, 0.3 * l], [w * 0.32, 0.62 * l], [w * 0.52, 0.88 * l], [w * 0.4, l], [0, l - w * 0.12], [-w * 0.4, l], [-w * 0.52, 0.88 * l], [-w * 0.32, 0.62 * l], [-w * 0.36, 0.3 * l], [-w * 0.62, 0.12 * l]], true); b.hide(e); if (dark) b.tone(e, w * 0.7, 0, -w * 0.3, 0, dark, 0); b.line(e, w1); if (hatch) b.rim(S([[w * 0.36, 0.28 * l], [w * 0.3, 0.5 * l], [w * 0.36, 0.74 * l]]), { n: max(3, Math.round(l / 22)), l: w * 0.42, flat: 1, lean: 0.35 }); });
}
/** Main de squelette, poignet en bas (0,0), doigts vers le haut, environ 620 de haut. curl : flexion des doigts. */
export function boneHand(b, { spread = 1, curl = [0, 0, 0, 0, 0], hatch = 1 } = {}) {
  const F = [[-70, -150, -0.62, [110, 78, 56]], [-44, -180, -0.2, [150, 100, 66, 50]], [-8, -190, -0.02, [156, 112, 74, 52]], [28, -182, 0.15, [146, 100, 68, 48]], [58, -165, 0.33, [130, 78, 52, 42]]];
  bone(b, -34, 170, -30, -30, 52, { hatch }); bone(b, 34, 175, 30, -26, 44, { hatch }); const tips = [];
  F.forEach(([x, y, a, l], f) => { let px = f ? x * 0.7 : -58, py = f ? -104 : -92, t = (f ? a * 0.75 : a) * spread; l.forEach((q, i) => { const nx = px + sin(t) * q, ny = py - cos(t) * q, w = (f ? 32 : 36) - i * 5; if (i === l.length - 1) b.shape(S([[px - cos(t) * w * 0.5, py - sin(t) * w * 0.5], [px + cos(t) * w * 0.5, py + sin(t) * w * 0.5], [px + sin(t) * q * 0.5 + cos(t) * w * 0.3, py - cos(t) * q * 0.5 + sin(t) * w * 0.3], [nx, ny, 1], [px + sin(t) * q * 0.5 - cos(t) * w * 0.3, py - cos(t) * q * 0.5 - sin(t) * w * 0.3]], true), 2); else bone(b, px, py, nx, ny, w, { hatch: hatch && q > 60 }); px = nx + sin(t) * 5; py = ny - cos(t) * 5; if (i === l.length - 1) tips.push([nx, ny]); t += curl[f] * (i ? 1 : 0.6) + (f ? 0 : 0.12); }); });
  for (const [x, y, r, q] of [[-54, -76, 24, 20], [-18, -88, 20, 22], [16, -88, 21, 22], [48, -78, 21, 20], [-42, -42, 23, 20], [-4, -48, 20, 23], [34, -42, 23, 20]]) { b.shape(ell(x, y, r, q, x * 0.01), 2); if (hatch) b.rim(arc(x, y, r, 0.2, 1.8), { n: 4, l: 12, side: 1, flat: 1 }); }
  return tips;
}

/* --- animaux --- */
export function snake(b, c, w, { segs = 26, scale = 1, head = 1, tail = 0.12, w1 = 2, mouth = 0, dark = 0.8, tongue = 1 } = {}) { // de la queue vers la tête
  const wf = t => w * (tail + (1 - tail) * min(1, Math.pow(t * 1.9, 0.75))) * (t > 0.9 ? 1 - (t - 0.9) * 2.4 : 1), l = len(c), gap = max(13, w * 0.5) / scale;
  for (let i = 0; i < segs; i++) {
    const a = i / segs, z = (i + 1) / segs, r = ribbon(c, wf, a, z); b.hide(r.edge); if (dark) { const k = r.l.length >> 1, m = r.r[k], q = r.l[k]; b.tone(r.edge, m[0], m[1], q[0], q[1], dark, 0); }
    b.line(r.l, w1); b.line(r.r, w1); if (!scale) continue;
    const mid = ribbon(c, t => wf(t) * -0.38, a, z).l; b.line(mid, 1);
    for (let d = Math.ceil((a * l) / gap) * gap; d < z * l; d += gap) { const t = d / l; if (t < 0.06) continue; const P = (u, k) => { const p = on(c, max(a, min(z, u))), q = wf(u) * k; return [p[0] + sin(p[2]) * q, p[1] - cos(p[2]) * q]; }, e = gap / l; b.line([P(t, -0.38), P(t + e * 0.15, -0.72), P(t, -1)], 1); b.line(S([P(t, 1), P(t + e * 0.55, 0.55), P(t + e * 0.2, 0.1), P(t + e * 0.8, -0.36)]), 1); if (scale > 0.8) b.line(S([P(t + e, 1), P(t + e * 0.5, 0.55), P(t + e * 0.9, 0.1), P(t + e * 0.3, -0.36)]), 1); }
  }
  if (head) { const p = on(c, 1), q = on(c, 0.985); b.at(p[0], p[1], w / 40, atan2(p[1] - q[1], p[0] - q[0]) + PI / 2, () => snakeHead(b, tongue)); }
}
export function snakeHead(b, tongue = 1) { // vue de dessus, museau vers le haut, cou en 0,0 de largeur 62
  if (tongue) b.line(S([[0, -118], [4, -150], [-2, -172], [-18, -196]]), 2); if (tongue) b.line(S([[-2, -172], [14, -192], [26, -194]]), 2);
  const h = H([[0, -126], [22, -118], [40, -84], [60, -40], [58, -6], [34, 16], [0, 22]]); b.hide(h); b.tone(h, 0, 20, 0, -90, 0.8, 0.05); b.line(h, 2);
  b.sym(() => { b.black(S([[24, -70, 1], [40, -66], [44, -46, 1], [30, -50]], true), 1); b.line(S([[14, -84], [30, -76], [48, -46], [50, -22]]), 1); b.dot(9, -110, 1); b.line(S([[0, -96], [14, -84], [16, -56], [0, -44]]), 1); b.line(S([[0, -44], [20, -32], [20, -8], [0, 6]]), 1); b.line(S([[20, -32], [38, -22], [40, -2]]), 1); });
}
export function feather(b, l, w, { n = 9, w1 = 2, dark = 0.7, hatch = 1, split = 0 } = {}) { // attache en 0,0, pointe vers le haut
  const e = S([[-w * 0.12, 0], [-w * 0.45, -l * 0.25], [-w * 0.5, -l * 0.7], [-w * 0.05, -l, 1], [w * 0.38, -l * 0.78], [w * 0.42, -l * 0.3], [w * 0.12, 0]], true); b.hide(e); if (dark) b.tone(e, 0, -l, 0, -l * 0.35, dark, 0); b.line(e, w1); const m = S([[0, 0], [w * 0.05, -l * 0.5], [-w * 0.05, -l * 0.97]]); b.line(m, 1); if (!hatch) return;
  b.within(e, () => { for (let i = 0; i < n; i++) { const t = lerp(0.12, 0.88, i / (n - 1)), p = on(m, t); for (const s of [-1, 1]) if ((i + (s > 0)) % (split ? 1 : 2) === 0) b.line(S([[p[0], p[1]], [p[0] + s * w * 0.28, p[1] - l * 0.05], [p[0] + s * w * 0.55, p[1] - l * 0.13]]), 1); } });
}
/** Aile déployée vers la droite et le haut, épaule en 0,0, environ 430 x 520. */
export function wing(b, { n = 8, hatch = 1, dark = 0.7 } = {}) {
  const arm = S([[0, 0], [70, -120], [190, -210], [330, -250], [400, -236]]), row = (k, a, z, l0, l1, w, r0, r1, h) => { for (let i = 0; i < k; i++) { const t = i / (k - 1), p = on(arm, lerp(z, a, t)); b.at(p[0], p[1], 1, lerp(r0, r1, t), () => feather(b, lerp(l0, l1, sin(t * PI * 0.5 + 0.15) * 0.4 + t * 0.6), w, { n: h, hatch: hatch && h, dark })); } };
  row(n, 0.42, 1, 330, 350, 58, 1.72, 2.75, 9); row(Math.round(n * 0.75), 0.04, 0.44, 330, 170, 56, 2.72, 3.25, 7); row(n, 0.1, 0.97, 180, 130, 50, 1.8, 3.1, 5); row(n, 0.06, 0.95, 100, 70, 42, 1.85, 3.1, 0);
  const r = ribbon(arm, t => 26 - t * 12); b.shape(S([[-14, 14], ...part(arm, 0.05, 1, 6).map(p => [p[0] - 8, p[1] - 14]), [410, -226], ...part(arm, 0.96, 0.05, 6).map(p => [p[0] + 9, p[1] + 14]), [22, 20]], true), 3); if (hatch) b.rim(part(arm, 0.06, 0.94), { n: 22, l: 18, side: 1, flat: 1, off: -2, lean: 0.6 });
}
export function batWing(b, { hatch = 1, fill = 0 } = {}) { // vers la droite, épaule en 0,0, environ 440 x 330
  const tips = [[446, 40], [330, 128], [204, 150], [76, 132]], e = S([[0, -20, 1], [70, -90], [150, -190, 1], [270, -160], [380, -84], [446, 40, 1], [392, 34], [330, 128, 1], [276, 88], [204, 150, 1], [150, 92], [76, 132, 1], [40, 70], [0, 60, 1]], true);
  b.hide(e); if (fill) b.fill(e, '#17151f'); else b.tone(e, 150, -190, 230, 130, 0.95, 0.15); b.line(e, 3);
  tips.forEach(([x, y], i) => { const f = S([[150, -186], [lerp(150, x, 0.45) + (3 - i) * 14, lerp(-186, y, 0.4) - 6], [x, y]]); const r = ribbon(f, t => 9 - t * 7); if (!fill) { b.shape(r.edge, 2); if (hatch) b.rim(part(f, 0.12, 0.92), { n: 10, l: 40, side: 1, off: 8, lean: 0.35 }); } });
  b.shape(S([[142, -196], [128, -232], [156, -214, 1], [162, -188]], true), 2);
}
export function spider(b, s = 1, { hatch = 1 } = {}) { // corps d'environ 220 de haut
  const leg = [[[24, -46], [110, -150], [176, -130], [206, -250]], [[30, -30], [130, -84], [216, -40], [286, -96]], [[30, -10], [120, 10], [200, 90], [264, 190]], [[22, 6], [80, 80], [120, 190], [96, 300]]];
  b.at(0, 0, s, 0, () => { b.sym(() => { for (const l of leg) { const c = S(l), r = ribbon(c, t => (t < 0.35 ? 10 : t < 0.7 ? 8 : 6 - (t - 0.7) * 15)); b.shape(r.edge, 2); b.fill(r.edge, '#17151f'); } b.line(S([[8, -84], [22, -116], [10, -140]]), 3); });
    b.black(ell(0, -36, 38, 46), 2); const a = H([[0, 0], [56, 22], [84, 90], [62, 162], [0, 198]]); b.shape(a, 3); b.fill(a, '#17151f'); const m = H([[0, 54], [26, 50], [8, 88], [30, 128], [0, 122]]); b.shape(m, 2); if (hatch) b.color(m, '#8f1624'); });
}
export function web(b, R, n, rings, { a0 = 0, a1 = TAU, w1 = 1, jit = 0.1 } = {}) {
  const full = a1 - a0 > 6.2, k = full ? n : n - 1, A = Array.from({ length: k + 1 }, (_, i) => a0 + ((i % (full ? n : 99)) / k) * (a1 - a0) + (full || (i && i < k) ? sin(i * 7.3 + (i % n === 0 ? 0 : 0)) * jit * (i % n ? 1 : 0) : 0)), Q = Array.from({ length: k + 1 }, (_, i) => R * (0.86 + 0.14 * sin((i % n) * 4.1 + 1)));
  for (let i = 0; i < (full ? n : n); i++) b.line(L([0, 0], [cos(A[i]) * Q[i], sin(A[i]) * Q[i]]), 2);
  for (let j = 1; j <= rings; j++) for (let i = 0; i < k; i++) { const f = Math.pow(j / (rings + 0.35), 1.15), m = (A[i] + (i === k - 1 && full ? A[0] + TAU : A[i + 1])) / 2, u = Q[i] * f, v = Q[i + 1] * f; b.line(S([[cos(A[i]) * u, sin(A[i]) * u], [cos(m) * (u + v) * 0.41, sin(m) * (u + v) * 0.41], [cos(A[i + 1]) * v, sin(A[i + 1]) * v]]), w1); }
}
/** Corbeau perché, tourné vers la droite, pattes en 0,230. */
export function raven(b, { hatch = 1 } = {}) {
  for (let i = 0; i < 5; i++) b.at(-196 - i * 5, 138 - i * 10, 1, 4.02 + i * 0.07, () => feather(b, 230 - i * 5, 50, { n: 7, hatch, dark: 1 }));
  for (const [x, y] of [[-6, 226], [64, 222]]) { b.shape(S([[x - 22, y - 96, 1], [x - 9, y - 40], [x - 7, y], [x + 8, y], [x + 11, y - 40], [x + 32, y - 96, 1]], true), 2); b.rim(S([[x + 10, y - 44], [x + 8, y - 4]]), { n: 4, l: 13, side: 1, flat: 1 }); for (const [u, v] of [[-34, 22], [40, 26], [14, 36]]) b.shape(S([[x - 8, y - 2, 1], [x + u * 0.55, y + v * 0.25], [x + u, y + v, 1], [x + u * 0.3, y + v * 0.7], [x + 8, y + 3, 1]], true), 2); }
  const e = S([[214, -268], [236, -246], [230, -206], [204, -168, 1], [214, -136], [196, -126, 1], [204, -96], [184, -86, 1], [186, -40], [160, 40], [104, 112], [20, 156], [-90, 166], [-200, 150], [-236, 124], [-196, 60], [-110, -30], [-20, -104], [44, -168], [84, -230], [122, -276], [172, -288]], true); b.hide(e); b.tone(e, 40, 170, 120, -200, 1.4, 0.35); b.line(e, 3);
  const k = S([[204, -274, 1], [240, -276], [298, -256], [348, -224], [364, -202, 1], [330, -207], [280, -208], [222, -200, 1]], true); b.hide(k); b.tone(k, 300, -196, 280, -290, 1.5, 0.3); b.line(k, 3); b.line(S([[214, -234], [256, -238], [304, -228], [354, -205]]), 2); b.line(S([[232, -260], [256, -262], [274, -250]]), 2); if (hatch) b.rim(S([[244, -276], [298, -257], [344, -227]]), { n: 8, l: 22, side: 1, flat: 1 });
  b.black(ell(172, -244, 14), 2); b.shape(ell(177, -249, 4), 1); b.line(ell(172, -244, 23, 21), 1);
  if (hatch) { b.within(e, () => { for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const y = -196 + j * 34, x = 214 - j * 7 - i * 26 - (j % 2) * 13; if (y < -170 && x > 130) continue; b.line(S([[x + 12, y - 4], [x + 7, y + 15], [x - 1, y + 25, 1], [x - 7, y + 15], [x - 12, y]]), 1); } }); b.rim(S([[60, -196], [100, -256], [146, -286], [200, -278]]), { n: 13, l: 34, side: 1, lean: 0.7 }); }
  const q = S([[96, -70], [40, -92], [-40, -44], [-140, 50], [-250, 150]]); // aile repliée : rémiges, couvertures, épaule
  for (let i = 0; i < 7; i++) { const p = on(q, 0.86 - i * 0.1); b.at(p[0] + 44, p[1] + 26, 1, 4.02 - i * 0.045, () => feather(b, 250 - i * 12, 50, { n: 9, hatch, dark: 1.2 })); }
  for (let i = 0; i < 7; i++) { const p = on(q, 0.7 - i * 0.092); b.at(p[0] + 52, p[1] + 16, 1, 3.98 - i * 0.05, () => feather(b, 134, 44, { n: 5, hatch, dark: 1.1 })); }
  for (let j = 3; j >= 0; j--) for (let i = 0; i < 5; i++) { const x = 118 - i * 22 - j * 30, y = -84 + i * 26 + j * 12 - (i === 0) * 4; b.at(x, y, 1, 3.95 - i * 0.03, () => { const f = S([[-17, 0], [-19, -34], [0, -58], [19, -34], [17, 0]]); b.hide(f); b.tone(f, 0, 0, 0, -58, 1.2, 0.3); b.line(f, 1); b.line(L([0, -6], [0, -44]), 1); }); }
}

/* --- objets --- */
export function flame(b, h) { const e = S([[0, 0], [-0.2 * h, -0.14 * h], [-0.22 * h, -0.4 * h], [-0.05 * h, -0.7 * h], [0.03 * h, -h, 1], [0.12 * h, -0.68 * h], [0.23 * h, -0.4 * h], [0.18 * h, -0.13 * h]], true); b.shape(e, 2); b.line(S([[-0.01 * h, -0.06 * h], [-0.11 * h, -0.22 * h], [-0.02 * h, -0.52 * h, 1], [0.1 * h, -0.24 * h], [0, -0.06 * h]]), 1); }
export function candle(b, w, h, { lit = 1, hatch = 1, drips = 1 } = {}) { // base en 0,0
  if (lit) b.at(0, -h - w * 0.28, 1, 0, () => flame(b, w * 1.25)); const e = S([[-w / 2, 0, 1], [-w / 2, -h, 1], [w / 2, -h, 1], [w / 2, 0, 1], [0, w * 0.13]], true); b.shape(e, 2); b.tone(e, w / 2, 0, -w * 0.3, 0, 0.8, 0); if (hatch) b.rim(L([w / 2, -h * 0.94], [w / 2, -4]), { n: Math.round(h / 16), l: w * 0.42, flat: 1, lean: 0.1, side: 1 }); b.shape(ell(0, -h, w / 2, w * 0.16), 2); b.line(L([0, -h], [0, -h - w * 0.3]), 3);
  if (drips) { const d = S([[-w * 0.52, -h, 1], [-w * 0.56, -h * 0.62], [-w * 0.46, -h * 0.56], [-w * 0.38, -h * 0.66], [-w * 0.33, -h * 0.9], [-w * 0.2, -h * 0.82], [-w * 0.17, -h * 0.42], [-w * 0.08, -h * 0.35], [0, -h * 0.44], [w * 0.04, -h * 0.8], [w * 0.18, -h * 0.84], [w * 0.24, -h * 0.66], [w * 0.34, -h * 0.68], [w * 0.4, -h * 0.86], [w * 0.52, -h, 1], [0, -h + w * 0.16]], true); b.shape(d, 2); }
}
export function dagger(b, { hatch = 1, gem = 1, blood = 0 } = {}) { // pointe vers le bas, de -400 à 440
  const bl = H([[0, -150, 1], [52, -150, 1], [46, 200], [0, 440, 1]]); b.shape(bl, 3); b.tone(poly([[0, -150], [50, -150], [44, 200], [0, 440]]), 50, 0, 0, 0, 0.9, 0.35); b.line(L([0, -120], [0, 420]), 2); if (hatch) b.rim(L([0, 380], [0, -110]), { n: 24, l: 34, flat: 1, lean: -0.7, side: 1 }); b.sym(() => b.line(L([14, -140], [12, 110], [0, 170]), 1));
  const gr = H([[0, -360], [30, -350], [24, -300], [34, -256], [26, -190], [0, -186]]); b.shape(gr, 2); b.within(gr, () => { for (let i = 0; i < 9; i++) b.line(S([[-40, -346 + i * 19], [0, -334 + i * 19], [40, -356 + i * 19]]), i % 2 ? 1 : 2); });
  b.shape(H([[0, -430], [34, -414], [40, -378], [20, -350], [0, -346]]), 2); b.line(ell(0, -390, 17), 1); if (gem) b.color(ell(0, -390, 17), '#8f1624');
  const g = H([[0, -200], [60, -196], [130, -214], [182, -250], [196, -222], [160, -176], [70, -146], [0, -134]]); b.shape(g, 3); b.sym(() => { b.line(spiral(172, -218, 22, 0.8, -1.2, 0.2), 1); b.line(S([[36, -182], [90, -182], [146, -206]]), 1); }); b.shape(ell(0, -168, 20, 24), 2);
  if (blood) for (const [x, y, q] of [[0, 480, 20], [4, 536, 13]]) { const e = S([[x, y - q * 1.7, 1], [x + q * 0.8, y + q * 0.1], [x, y + q], [x - q * 0.8, y + q * 0.1]], true); b.shape(e, 2); b.color(e, '#8f1624'); }
}
export function eye(b, { hatch = 1, lash = 1 } = {}) {
  const few = abs(b.m[0] * b.m[3]) + abs(b.m[1] * b.m[2]) < 0.25; // environ 640 x 300
  const u = S([[-300, 34, 1], [-190, -92], [-20, -150], [150, -110], [300, 10, 1]]), d = S([[-300, 34, 1], [-180, 108], [0, 136], [170, 96], [300, 10, 1]]), e = [...u, ...d.slice().reverse()]; b.hide(e); b.tone(e, 0, -150, 0, 20, 0.9, 0);
  const o = ell(0, -8, 122); b.within(e, () => { b.hide(o); b.tone(o, 0, -130, 0, 90, 1, 0.2); b.line(o, 3); if (!few) b.line(ell(0, -8, 108), 1); const N = few ? 16 : 40; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, r = i % 2 ? 72 : 84; b.line(L([cos(a) * 106, sin(a) * 106 - 8], [cos(a) * r, sin(a) * r - 8]), 1); } if (!few) b.line(ell(0, -8, 62), 1); }); b.black(ell(0, -8, 50), 2); const h = ell(34, -48, 20, 15, 0.5); b.shape(h, 2);
  b.line(u, 3); b.line(d, 3); b.line(S([[-290, -34], [-180, -146], [-10, -198], [160, -160], [296, -50]]), 2); if (hatch) { b.rim(u, { n: 26, l: 34, side: 1, a: 0.08, b: 0.94, lean: 0 }); b.rim(d, { n: 16, l: 18, side: -1, a: 0.15, b: 0.85, lean: 0 }); }
  b.line(S([[-300, 34], [-270, 52], [-250, 30]]), 1); if (lash) { for (let i = 0; i < 13; i++) { const t = lerp(0.14, 0.97, i / 12), p = on(u, t), a = lerp(-2.4, -0.55, i / 12), l = 60 + 36 * sin(i * 0.4); b.line(S([[p[0], p[1]], [p[0] + cos(a + 0.35) * l * 0.55, p[1] + sin(a + 0.35) * l * 0.55], [p[0] + cos(a) * l, p[1] + sin(a) * l]]), 2); } for (let i = 0; i < 9; i++) { const p = on(d, lerp(0.25, 0.92, i / 8)), a = lerp(2.0, 0.9, i / 8); b.line(S([[p[0], p[1]], [p[0] + cos(a) * 30, p[1] + sin(a) * 30]]), 1); } }
}
export function chain(b, c, s, { w1 = 2 } = {}) { const n = Math.round(len(c) / (s * 1.35)); for (let i = 0; i <= n; i++) { const p = on(c, i / n); b.at(p[0], p[1], 1, p[2], () => { if (i % 2) b.shape(ell(0, 0, s * 0.95, s * 0.2), w1); else { b.shape(ell(0, 0, s, s * 0.62), w1); b.line(ell(0, 0, s * 0.68, s * 0.32), 1); } }); } }
export function moon(b, R, { hatch = 1, k = 0.42, w1 = 3 } = {}) { // croissant ouvert vers la droite
  const a = Math.acos(0.32), o = ell(0, 0, R, R, 0, a, TAU - a), i = ell(R * k, 0, R * 0.98 * sin(a) / sin(a + 0.25), R * sin(a), 0, TAU - PI / 2, PI / 2), e = [...o, ...S([[cos(a) * R, -sin(a) * R, 1], [-R * 0.16, -R * 0.62], [-R * 0.36, 0], [-R * 0.16, R * 0.62], [cos(a) * R, sin(a) * R, 1]])]; b.hide(e); b.tone(e, -R, R * 0.3, -R * 0.35, 0, 0.9, 0.05); b.line(e, w1);
  if (hatch) { b.rim(ell(0, 0, R, R, 0, PI - 1.5, PI + 1.3), { n: hatch > 1 ? 40 : 26, l: R * 0.3, side: 1, lean: 0, bend: 0.03 }); for (const [x, y, r] of [[-0.62, -0.2, 0.09], [-0.55, 0.3, 0.12], [-0.3, 0.72, 0.07], [-0.42, -0.6, 0.06]]) b.shape(ell(x * R, y * R, r * R, r * R * 0.86), 1); }
}
export function cross(b, { hatch = 1, w = 58, h = 400, a = 250, y = -110, gem = 1, scr = 1 } = {}) { // croix tréflée
  if (scr) for (let i = 0; i < 4; i++) b.at(0, y, 1, i * PI / 2, () => scroll(b, 190, { w: 0.075, leafy: scr > 1 }));
  const end = (l, r) => b.at(0, y, 1, r, () => { for (const [u, v] of [[-0.62, -l], [0.62, -l], [0, -l - w * 0.62]]) { b.shape(ell(u * w, v, w * 0.44), 3); b.line(ell(u * w, v, w * 0.24), 1); } const e = S([[-w * 0.5, 0, 1], [-w * 0.42, -l * 0.55], [-w * 0.55, -l, 1], [w * 0.55, -l, 1], [w * 0.42, -l * 0.55], [w * 0.5, 0, 1]], true); b.shape(e, 3); b.tone(e, w * 0.5, 0, -w * 0.4, 0, 0.8, 0.1); const I = S([[-w * 0.26, -w * 0.4, 1], [-w * 0.2, -l * 0.55], [-w * 0.28, -l * 0.92, 1], [w * 0.28, -l * 0.92, 1], [w * 0.2, -l * 0.55], [w * 0.26, -w * 0.4, 1]], true); b.line(I, 1); if (hatch) b.rim(S([[w * 0.24, -l * 0.9], [w * 0.2, -l * 0.55], [w * 0.25, -w * 0.7]]), { n: Math.round(l / 17), l: w * 0.3, flat: 1, side: 1, lean: 0.4 }); });
  end(h + y + (h - 60) * 0.32, PI); end(a, 0); end(a * 0.86, PI / 2); end(a * 0.86, -PI / 2);
  b.shape(ell(0, y, w * 0.82), 3); b.line(ell(0, y, w * 0.62), 1); const g = poly(Array.from({ length: 8 }, (_, i) => [cos(i * PI / 4 + 0.39) * w * 0.44, y + sin(i * PI / 4 + 0.39) * w * 0.44])); b.line(g, 2); if (gem) b.color(g, '#8f1624'); for (let i = 0; i < 4; i++) b.line(L([cos(i * PI / 2 + 0.39) * w * 0.44, y + sin(i * PI / 2 + 0.39) * w * 0.44], [cos(i * PI / 2 + 0.39 + PI) * w * 0.02, y]), 1);
}
export function drop(b, x, y, q, red = 1) { const e = S([[x, y - q * 1.8, 1], [x + q * 0.8, y + q * 0.1], [x, y + q], [x - q * 0.8, y + q * 0.1]], true); b.shape(e, 2); if (red) b.color(e, '#8f1624'); b.line(S([[x - q * 0.4, y + q * 0.1], [x - q * 0.2, y + q * 0.55]]), 1); }
/** Arc brisé : contour de la fenêtre. */
export const ogive = (w, h, y0 = 0) => S([[-w, y0, 1], [-w, y0 - h * 0.5, 1], [-w * 0.72, y0 - h * 0.78], [0, y0 - h, 1], [w * 0.72, y0 - h * 0.78], [w, y0 - h * 0.5, 1], [w, y0, 1]], true);
export const starp = (x, y, r, k = 0.3, n = 4, a = -PI / 2) => poly(Array.from({ length: n * 2 }, (_, i) => { const t = a + (i * PI) / n, q = i % 2 ? r * k : r; return [x + cos(t) * q, y + sin(t) * q]; }));
export function banner(b, w, h) { b.sym(() => { const e = L([w * 0.86, h * 0.35], [w * 1.22, h * 0.2], [w * 1.12, h * 0.75], [w * 1.24, h * 1.3], [w * 0.86, h * 1.3]); b.shape([...e, e[0]], 2); b.tone([...e, e[0]], w * 0.86, 0, w * 1.15, 0, 1, 0.1); }); const e = [...S([[-w, 0], [0, -h * 0.2], [w, 0]]), ...S([[w, h], [0, h * 0.8], [-w, h]]), [-w, 0]]; b.shape(e, 2); }
export function key(b) { // environ 240 x 820, panneton en bas
  b.shape(poly([[14, 230], [104, 224], [104, 262], [76, 262], [76, 292], [112, 292], [112, 346], [70, 346], [70, 322], [44, 322], [44, 350], [14, 350]]), 3); const s = poly([[-17, -192], [17, -192], [17, 380], [-17, 380]]); b.shape(s, 3); b.tone(s, 17, 0, -14, 0, 0.9, 0.1); b.rim(L([17, -180], [17, 372]), { n: 32, l: 20, flat: 1, lean: 0.3 }); b.shape(ell(0, 388, 24, 18), 3);
  for (const [y, w, h] of [[-118, 38, 16], [-80, 30, 11], [190, 30, 12]]) b.shape(ell(0, y, w, h), 2);
  b.sym(() => { b.shape(ell(92, -262, 74, 74), 3); b.shape(ell(92, -262, 42, 42), 2); }); b.shape(ell(0, -352, 74, 74), 3); b.shape(ell(0, -352, 42, 42), 2); b.shape(ell(0, -244, 58, 60), 3); b.at(0, -240, 0.12, 0, () => skull(b, { crack: 0, hatch: 0, jaw: 0, teeth: 3 })); b.sym(() => b.rim(arc(92, -262, 74, -1.1, 1.5), { n: 12, l: 24, side: 1, flat: 1 })); b.rim(arc(0, -352, 74, -2.8, -0.2), { n: 14, l: 24, side: 1, flat: 1 });
}
