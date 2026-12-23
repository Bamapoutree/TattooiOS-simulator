// Catalogue de flashs : habille les dessins de flash-book.js avec niveau, prix et outils, et sait les peindre.
import { Board, BLACK, SHADE, len } from './flash.js';
import { BOOK } from './flash-book.js';
import { WORK } from './flash-work.js';
export { SHADE, BLACK };

export const STYLES = { fineline: { name: 'Fineline' }, geo: { name: 'Géométrie sacrée' }, blackwork: { name: 'Blackwork' }, floral: { name: 'Floral sombre' } };
const cache = new Map();
/** Géométrie d'un motif, calculée au premier besoin : { lines: [{p, w, dot}], ops: [aplats et effacements] } dans le repère 0..1000. */
export function geometry(d) { if (!cache.has(d.id)) { const b = new Board(d.seed); d.draw(b); cache.set(d.id, b.done()); } return cache.get(d.id); }
/** Travail demandé (longueur de trait et nombre de reprises), épaisseurs de trait et encres utilisées. */
export function measure(d) { const g = geometry(d), l = [0, 0, 0, 0]; for (const q of g.lines) l[q.w] += len(q.p); return [+((l[1] + l[2] + l[3]) / 1000 + g.lines.length * 0.012).toFixed(1), [1, 2, 3].filter(i => l[i] > 60), [...new Set(g.ops.filter(o => o.c).map(o => o.c))]]; }

const LEVELS = [9, 5]; // motifs au premier niveau, puis à chaque niveau suivant
export const DESIGNS = BOOK.map(([id, name, style, draw], i) => { const d = { id, name, style, draw, seed: i + 1 }, [work, widths, inks] = WORK[id] ?? measure(d); return Object.assign(d, { work, widths, inks, fills: inks.map(c => ({ c })) }); }).sort((a, b) => a.work - b.work);
DESIGNS.forEach((d, i) => { d.level = i < LEVELS[0] ? 1 : 2 + Math.floor((i - LEVELS[0]) / LEVELS[1]); d.price = Math.round((25 + d.work * 8.2) / 5) * 5; d.diff = Math.min(5, 1 + Math.floor(d.level / 2.8)); d.min = d.work > 25 ? 3 : d.work > 16 ? 2 : d.work > 9.5 ? 1 : 0; });
/** Motif par identifiant ; les anciens motifs retirés sont remplacés par un flash simple. */
export const byId = id => DESIGNS.find(d => d.id === id) ?? DESIGNS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 9];

/** Zones du corps. at : [précision, décalage le long du membre, angle autour du membre]. rest : support sous le client. */
export const SPOTS = [
  { id: 'avant-bras', name: 'Avant-bras', pain: 1, rest: 'bras', max: 2, at: [['au milieu', 0, 0], ['vers le poignet', 0.85, 0], ['vers le coude', -0.7, 0.15], ['sur le côté', 0.1, 0.75]] },
  { id: 'biceps', name: 'Bras', pain: 0.9, rest: 'bras', max: 2, at: [['au milieu', 0, 0], ['côté biceps', 0.05, 0.6], ['vers le coude', 0.6, 0]] },
  { id: 'epaule', name: 'Épaule', pain: 1, rest: 'bras', max: 2, at: [['sur l\'arrondi', 0, 0], ['un peu plus bas', 0.55, 0], ['vers l\'avant', 0.1, 0.5]] },
  { id: 'main', name: 'Main', pain: 1.5, rest: 'bras', flat: 1, max: 0, at: [['sur le dos de la main', 0, 0], ['vers le poignet', -0.35, 0]] },
  { id: 'mollet', name: 'Mollet', pain: 0.9, rest: 'lit', at: [['au milieu', 0, 0], ['en bas, vers la cheville', 1.0, 0], ['sur le côté', 0.1, 0.65]] },
  { id: 'cuisse', name: 'Cuisse', pain: 1.1, rest: 'lit', at: [['au milieu', 0, 0], ['vers le genou', 0.65, 0], ['sur le côté', 0, -0.5]] },
  { id: 'cheville', name: 'Cheville', pain: 1.4, rest: 'lit', max: 1, at: [['au-dessus de la malléole', 0, 0], ['plus haut', -0.6, 0]] },
  { id: 'dos', name: 'Dos', pain: 1.2, rest: 'lit', flat: 1, at: [['entre les omoplates', 0, 0], ['sur l\'omoplate gauche', 0.42, 0], ['sur l\'omoplate droite', -0.42, 0], ['en bas du dos', 0, -0.75]] },
  { id: 'torse', name: 'Torse', pain: 1.4, rest: 'lit', flat: 1, men: 1, at: [['au centre', 0, 0], ['côté cœur', 0.4, 0.05], ['côté droit', -0.4, 0.05]] },
  { id: 'cotes', name: 'Côtes', pain: 1.6, rest: 'lit', at: [['au milieu', 0, 0], ['vers la hanche', 0.5, 0], ['vers l\'avant', 0, 0.3]] },
];
/** Cartouches : r, demi-largeur du trait en unités de peau. Chaque épaisseur du dessin a la sienne. */
export const NEEDLES = {
  tracer: [{ id: '3RL', name: 'Fin', r: 1.8 }, { id: '5RL', name: 'Moyen', r: 2.9 }, { id: '9RL', name: 'Épais', r: 4.3 }],
  remplir: [{ id: '7M', name: 'Petit', r: 6 }, { id: '15M', name: 'Moyen', r: 12 }, { id: '23M', name: 'Large', r: 21 }] };
/** Cartouches utiles à un motif, et celle par laquelle commencer : la plus épaisse. */
export const needlesOf = d => d.widths.map(w => NEEDLES.tracer[w - 1].id).join(', ');
export const bestNeedle = d => Math.max(...d.widths) - 1;
export const SIZES = [
  { id: 'S', name: 'Petit', k: 0.52, price: 0.8 },
  { id: 'M', name: 'Moyen', k: 0.66, price: 1 },
  { id: 'L', name: 'Grand', k: 0.8, price: 1.3 },
  { id: 'XL', name: 'Très grand', k: 0.93, price: 1.6 },
];

export function tracePts(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
}
/** Peint aplats et dégradés dans le repère 0..1000 du contexte, déjà mis à l'échelle. only : une seule encre. */
export function paintOps(ctx, ops, { ink = BLACK, only = null, tone = '#17151f' } = {}) {
  const first = ops.findIndex(o => o.c && (!only || o.c === only)); if (first < 0) return; const rgb = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16)).join(',');
  for (const o of ops.slice(first)) {
    ctx.save(); if (o.hide) { ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.beginPath(); tracePts(ctx, o.hide); ctx.fill(); ctx.restore(); continue; }
    if (only && o.c !== only) { ctx.restore(); continue; } for (const q of o.clip ?? []) { ctx.beginPath(); tracePts(ctx, q); ctx.clip(); }
    if (o.g) { const [x, y, u, v, a, b] = o.g, g = ctx.createLinearGradient(x, y, u, v); g.addColorStop(0, `rgba(${rgb},${Math.min(1, a) * 0.72})`); g.addColorStop(1, `rgba(${rgb},${b * 0.72})`); ctx.fillStyle = g; } else ctx.fillStyle = o.c === BLACK ? ink : o.c;
    ctx.beginPath(); tracePts(ctx, o.p); ctx.fill(); ctx.restore();
  }
}
export const LINE = [0, 3.6, 6, 9]; // épaisseurs sur le papier
/** Dessine un motif dans un carré (x, y, s). En petit, les traits les plus fins disparaissent et le reste s'épaissit. */
export function drawDesign(ctx, design, x, y, s, { ink = BLACK, fill = true } = {}) {
  const g = geometry(design), px = s * Math.hypot(ctx.getTransform().a, ctx.getTransform().b), f = Math.max(1, Math.min(2.6, 330 / px));
  if (fill && g.ops.length) { const c = document.createElement('canvas'); c.width = c.height = Math.max(8, Math.ceil(px)); const q = c.getContext('2d'); q.scale(c.width / 1000, c.width / 1000); paintOps(q, g.ops, { ink, tone: ink }); ctx.drawImage(c, x, y, s, s); }
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 1000, s / 1000); ctx.strokeStyle = ink; ctx.lineCap = ctx.lineJoin = 'round';
  for (const l of g.lines) { if (l.w === 1 && px < 170) continue; ctx.lineWidth = LINE[l.w] * f * (l.dot ? 1.5 : 1); ctx.beginPath(); tracePts(ctx, l.p); ctx.stroke(); }
  ctx.restore();
}

const thumbs = new Map();
export function thumb(design, n = 240) {
  const k = design.id + n; if (!thumbs.has(k)) { const c = document.createElement('canvas'); c.width = c.height = n; drawDesign(c.getContext('2d'), design, n * 0.02, n * 0.02, n * 0.96); const u = c.toDataURL(); if (n > 300) return u; thumbs.set(k, u); }
  return thumbs.get(k);
}
