// Catalogue de motifs originaux. Coordonnées dans un carré de 1000 x 1000, centré sur 500,500.
// mirror : le tracé est aussi reproduit en symétrie verticale.
const TAU = Math.PI * 2;
const poly = (pts, close = true) => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + (close ? 'Z' : '');
const circle = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
const star = (x, y, r, k = 0.42, n = 5) =>
  poly(Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * k : r;
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  }));
const petals = (n, r0, r1, w, off = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + off, P = (r, t) => `${(500 + Math.cos(t) * r).toFixed(1)} ${(500 + Math.sin(t) * r).toFixed(1)}`;
    const m = (r0 + r1) / 2;
    return `M${P(r0, a)}C${P(m, a - w)} ${P(r1 * 0.9, a - w * 0.6)} ${P(r1, a)}C${P(r1 * 0.9, a + w * 0.6)} ${P(m, a + w)} ${P(r0, a)}Z`;
  });

const HEART = 'M500 810C250 630 160 490 200 350C240 215 420 215 500 360C580 215 760 215 800 350C840 490 750 630 500 810Z';
const BOLT = 'M570 150L300 550L475 550L405 850L710 430L530 430Z';
const MOON = 'M600 170A340 340 0 1 0 830 640A280 280 0 0 1 600 170Z';
const GHOST = 'M270 800L270 440C270 130 730 130 730 440L730 800C690 850 650 850 615 800C580 750 540 750 500 800C460 850 420 850 385 800C350 750 310 750 270 800Z';
const CAP = 'M180 520C180 130 820 130 820 520C700 575 300 575 180 520Z';
const BLADE = 'M445 430L445 760L500 890L555 760L555 430Z';
const SKULL = 'M340 640C200 600 170 470 190 370C220 180 360 120 500 120C640 120 780 180 810 370C830 470 800 600 660 640L650 790C600 830 400 830 350 790Z';

export const DESIGNS = [
  { id: 'coeur', name: 'Cœur classique', level: 1, price: 60, lines: [HEART], fills: [{ d: HEART, c: '#d8262f' }] },
  { id: 'eclair', name: 'Éclair', level: 1, price: 55, lines: [BOLT], fills: [{ d: BOLT, c: '#f2b705' }] },
  { id: 'etoile', name: 'Étoile', level: 1, price: 50, lines: [star(500, 520, 350)], fills: [] },
  { id: 'fantome', name: 'Petit fantôme', level: 1, price: 65,
    lines: [GHOST, circle(420, 420, 34), circle(580, 420, 34), 'M440 530C470 575 530 575 560 530'],
    fills: [{ d: circle(420, 420, 34), c: '#17151f' }, { d: circle(580, 420, 34), c: '#17151f' }] },
  { id: 'lune', name: 'Lune et étoiles', level: 2, price: 80, lines: [MOON, star(690, 330, 85), star(800, 490, 48)],
    fills: [{ d: MOON, c: '#2b5fb8' }] },
  { id: 'cerises', name: 'Cerises', level: 2, price: 90,
    lines: [circle(350, 680, 140), circle(660, 640, 140), 'M365 542C390 400 460 270 590 180', 'M650 500C650 380 630 270 590 180', 'M590 180C680 90 800 110 860 200C780 270 670 260 590 180Z'],
    fills: [{ d: circle(350, 680, 140), c: '#c81d3a' }, { d: circle(660, 640, 140), c: '#c81d3a' }, { d: 'M590 180C680 90 800 110 860 200C780 270 670 260 590 180Z', c: '#2f8f4e' }] },
  { id: 'champignon', name: 'Champignon', level: 2, price: 95,
    lines: [CAP, 'M400 560C410 680 390 760 350 830C450 870 550 870 650 830C610 760 590 680 600 560', circle(370, 380, 55), circle(560, 320, 45), circle(680, 440, 40)],
    fills: [{ d: CAP, c: '#d8262f', holes: [circle(370, 380, 55), circle(560, 320, 45), circle(680, 440, 40)] }] },
  { id: 'ancre', name: 'Ancre marine', level: 3, price: 110,
    lines: [circle(500, 200, 65), 'M475 265L475 330L340 330L340 380L475 380L475 760C360 750 270 680 240 580L290 590L200 470L140 610L185 595C220 760 350 860 500 890'
      + 'C650 860 780 760 815 595L860 610L800 470L710 590L760 580C730 680 640 750 525 760L525 380L660 380L660 330L525 330L525 265'], fills: [] },
  { id: 'planete', name: 'Planète', level: 3, price: 120,
    lines: ['M276 585A240 240 0 1 1 724 585', 'M325 662A240 240 0 0 0 675 662', 'M290 450C120 500 60 600 130 640C240 700 760 580 880 440C930 370 830 350 715 390', 'M290 510C210 550 190 580 230 585C400 610 700 500 780 430', star(800, 190, 60), star(190, 260, 42)],
    fills: [{ d: 'M285 515A240 240 0 1 1 733 445C600 520 420 570 285 575Z', c: '#e07a2f' }] },
  { id: 'papillon', name: 'Papillon', level: 4, price: 150,
    lines: [{ d: 'M485 440C420 250 250 140 140 190C70 230 100 470 250 520C350 545 440 520 485 480Z', mirror: 1 }, { d: 'M485 500C380 540 260 600 260 720C270 830 400 850 450 740C475 680 485 600 485 520Z', mirror: 1 },
      'M500 380C535 420 530 640 500 760C470 640 465 420 500 380Z', { d: 'M494 385C480 300 440 230 390 200', mirror: 1 }, { d: circle(230, 330, 50), mirror: 1 }],
    fills: [{ d: 'M485 440C420 250 250 140 140 190C70 230 100 470 250 520C350 545 440 520 485 480Z', c: '#2b5fb8', mirror: 1, holes: [circle(230, 330, 50)] }, { d: 'M485 500C380 540 260 600 260 720C270 830 400 850 450 740C475 680 485 600 485 520Z', c: '#7a3fa8', mirror: 1 }] },
  { id: 'dague', name: 'Dague', level: 4, price: 145,
    lines: [BLADE, 'M500 450L500 840', 'M300 370C340 340 400 360 500 360C600 360 660 340 700 370C710 420 660 440 600 430L400 430C340 440 290 420 300 370Z', 'M455 358L465 190L535 190L545 358', 'M462 240L538 240', 'M459 295L541 295', circle(500, 145, 45)],
    fills: [{ d: circle(500, 145, 45), c: '#c81d3a' }, { d: 'M300 370C340 340 400 360 500 360C600 360 660 340 700 370C710 420 660 440 600 430L400 430C340 440 290 420 300 370Z', c: '#d99a1c' }] },
  { id: 'montagne', name: 'Sommets', level: 5, price: 170,
    lines: [circle(500, 500, 360), 'M165 635L380 340L520 560L620 430L842 615', 'M315 430L360 470L390 430L425 475L445 442', circle(670, 300, 60), 'M165 640C300 600 400 690 520 650C640 610 740 690 835 635', 'M215 725C330 690 420 760 530 725C630 695 700 760 785 720'],
    fills: [{ d: circle(670, 300, 60), c: '#e07a2f' }] },
  { id: 'renard', name: 'Renard géométrique', level: 5, price: 190,
    lines: [{ d: 'M500 330L330 300L230 130L170 420L270 600L500 850', mirror: 1 }, { d: 'M330 300L170 420L400 560L500 330', mirror: 1 }, { d: 'M400 560L270 600', mirror: 1 }, { d: 'M400 560L450 770', mirror: 1 }, 'M450 770L550 770L500 850Z', { d: 'M315 450L390 470L360 500Z', mirror: 1 }],
    fills: [{ d: 'M330 300L170 420L400 560L500 330Z', c: '#e07a2f', mirror: 1 }, { d: 'M450 770L550 770L500 850Z', c: '#17151f' }] },
  { id: 'crane', name: 'Crâne', level: 6, price: 230,
    lines: [SKULL, { d: 'M250 430C260 340 400 330 430 420C440 510 390 550 320 540C270 530 245 490 250 430Z', mirror: 1 }, 'M500 520L450 620L500 600L550 620Z', 'M365 700L635 700', 'M420 660L425 805', 'M500 660L500 815', 'M580 660L575 805', { d: 'M300 250C340 200 390 180 430 175', mirror: 1 }],
    fills: [{ d: 'M250 430C260 340 400 330 430 420C440 510 390 550 320 540C270 530 245 490 250 430Z', c: '#17151f', mirror: 1 }, { d: 'M500 520L450 620L500 600L550 620Z', c: '#17151f' }] },
  { id: 'rose', name: 'Rose', level: 7, price: 270,
    lines: ['M500 400C470 370 430 400 445 440C465 490 550 480 560 420C570 340 470 300 410 350C340 410 370 530 480 545C600 560 670 460 630 360',
      'M410 350C390 230 560 180 630 270C660 310 645 340 630 360', 'M390 380C270 330 220 470 290 560C330 615 420 620 480 545', 'M640 330C770 330 780 500 700 570C630 630 530 610 480 545', 'M290 560C290 690 420 740 500 690C600 740 710 690 700 570',
      'M330 670C230 650 150 710 120 820C230 850 340 810 385 712', 'M670 670C770 650 850 710 880 820C770 850 660 810 615 712', 'M150 805C220 770 290 730 350 700', 'M850 805C780 770 710 730 650 700'],
    fills: [{ d: 'M410 350C390 230 560 180 630 270C770 330 780 500 700 570C710 690 600 740 500 690C420 740 290 690 290 560C220 470 270 330 390 380Z', c: '#c81d3a' }, { d: 'M330 670C230 650 150 710 120 820C230 850 340 810 385 712Z', c: '#2f8f4e' }, { d: 'M670 670C770 650 850 710 880 820C770 850 660 810 615 712Z', c: '#2f8f4e' }] },
  { id: 'mandala', name: 'Mandala', level: 8, price: 340,
    lines: [circle(500, 500, 60), ...petals(8, 60, 210, 0.42), circle(500, 500, 225), ...petals(12, 225, 385, 0.2, TAU / 24)],
    fills: [{ d: circle(500, 500, 60), c: '#1a8f8a' }] },
];

export const SPOTS = [
  { id: 'avant-bras', name: 'Avant-bras', pain: 1, r: 0.62 },
  { id: 'mollet', name: 'Mollet', pain: 0.9, r: 0.72 },
  { id: 'epaule', name: 'Épaule', pain: 1, r: 0.85 },
  { id: 'dos', name: 'Dos', pain: 1.2, r: 2.2 },
  { id: 'cotes', name: 'Côtes', pain: 1.6, r: 1.4 },
];
export const SIZES = [
  { id: 'S', name: 'Petit', k: 0.6, price: 0.8 },
  { id: 'M', name: 'Moyen', k: 0.78, price: 1 },
  { id: 'L', name: 'Grand', k: 0.96, price: 1.4 },
];

const svgPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
/** Échantillonne un tracé en polyligne régulière. */
function sample(d, step) {
  svgPath.setAttribute('d', d);
  const len = svgPath.getTotalLength(), n = Math.max(2, Math.round(len / step)), out = [];
  for (let i = 0; i <= n; i++) { const p = svgPath.getPointAtLength((len * i) / n); out.push([p.x, p.y]); }
  return out;
}
const flip = pts => pts.map(([x, y]) => [1000 - x, y]);
const cache = new Map();

/** Géométrie d'un motif : { lines: [pts], fills: [{pts, holes, c}] } dans le repère 0..1000. */
export function geometry(design) {
  if (cache.has(design.id)) return cache.get(design.id);
  const lines = [], fills = [];
  for (const l of design.lines) {
    const pts = sample(l.d ?? l, 6);
    lines.push(pts);
    if (l.mirror) lines.push(flip(pts));
  }
  for (const f of design.fills) {
    const pts = sample(f.d, 6), holes = (f.holes ?? []).map(h => sample(h, 6));
    fills.push({ pts, holes, c: f.c });
    if (f.mirror) fills.push({ pts: flip(pts), holes: holes.map(flip), c: f.c });
  }
  const g = { lines, fills };
  cache.set(design.id, g);
  return g;
}

export function tracePts(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
}

/** Dessine un motif dans un carré (x, y, s). */
export function drawDesign(ctx, design, x, y, s, { ink = '#17151f', width = 14, fill = true } = {}) {
  const g = geometry(design);
  ctx.save();
  ctx.translate(x, y); ctx.scale(s / 1000, s / 1000);
  if (fill) for (const f of g.fills) {
    ctx.beginPath(); tracePts(ctx, f.pts); ctx.closePath();
    for (const h of f.holes) { tracePts(ctx, h); ctx.closePath(); }
    ctx.fillStyle = f.c; ctx.fill('evenodd');
  }
  ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
  for (const l of g.lines) { ctx.beginPath(); tracePts(ctx, l); ctx.stroke(); }
  ctx.restore();
}

const thumbs = new Map();
export function thumb(design) {
  if (!thumbs.has(design.id)) {
    const c = document.createElement('canvas'); c.width = c.height = 240;
    drawDesign(c.getContext('2d'), design, 6, 6, 228);
    thumbs.set(design.id, c.toDataURL());
  }
  return thumbs.get(design.id);
}
