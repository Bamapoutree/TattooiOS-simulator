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

/** Ruban de largeur variable le long d'une courbe : c(t) donne le centre, w(t) la demi-largeur. */
const ribbon = (c, w, t0 = 0, t1 = 1, n = 60) => {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n, [x, y] = c(t), [u, v] = c(t + 0.002), l = Math.hypot(u - x, v - y) || 1, q = w(t);
    L.push([x - ((v - y) / l) * q, y + ((u - x) / l) * q]); R.push([x + ((v - y) / l) * q, y - ((u - x) / l) * q]);
  }
  return { L, R, edge: poly([...L, ...R.reverse()]) };
};
const spokes = (n, r0, r1, off = 0) => Array.from({ length: n }, (_, i) => { const a = off + (i / n) * TAU; return `M${500 + Math.cos(a) * r0} ${500 + Math.sin(a) * r0}L${500 + Math.cos(a) * r1} ${500 + Math.sin(a) * r1}`; });
const O = 'ombre';               // zone à ombrer au noir dilué
const PLUME = 'M345 760C230 560 390 300 735 150C790 420 640 650 345 760Z';
const VAGUE = 'M165 600C260 470 330 330 500 330C610 330 680 410 660 490C645 550 570 560 555 510C500 560 540 660 640 680C720 695 790 670 835 610';
const AILE = 'M445 350C340 280 200 290 90 420C180 395 235 410 262 452C300 425 340 440 362 486C390 462 420 470 452 505C462 450 460 400 445 350Z';
const LO = ['M500 230C595 350 595 520 500 650C405 520 405 350 500 230Z', 'M425 345C330 340 275 430 320 545C365 620 440 650 500 650C425 570 400 450 425 345Z', 'M297 450C195 455 130 520 175 590C245 670 400 680 500 650C410 645 320 570 297 450Z'];
const sn = t => [500 + Math.sin(t * TAU * 1.35 + 0.4) * (90 + 190 * Math.min(1, t * 1.6)) * (1 - 0.25 * t), 215 + t * 640], sw = t => 44 * Math.min(1, 0.62 + t * 2.4) * Math.pow(1 - t, 0.55) + 2;
const SNAKE = ribbon(sn, sw, 0.03, 0.995, 90), [hx, hy] = sn(0.02);
const HEAD = `M${hx - 28} ${hy + 6}C${hx - 75} ${hy - 30} ${hx - 55} ${hy - 100} ${hx} ${hy - 118}C${hx + 55} ${hy - 100} ${hx + 75} ${hy - 30} ${hx + 28} ${hy + 6}Z`;
const kc = t => [500 + Math.sin(t * 3.6 - 0.3) * 120, 150 + t * 560], kw = t => 122 * Math.pow(Math.sin(Math.pow(Math.min(1, t + 0.004), 0.72) * Math.PI), 0.62) + 5;
const KOI = ribbon(kc, kw, 0, 0.97, 50), kp = (t, s) => { const [x, y] = kc(t), [u, v] = kc(t + 0.01), l = Math.hypot(u - x, v - y), q = kw(t) * s; return [x - ((v - y) / l) * q, y + ((u - x) / l) * q]; };
const scale = (t, s, r) => { const [x, y] = kp(t, s); return `M${x - r} ${y - r * 0.5}C${x - r} ${y + r * 0.9} ${x + r} ${y + r * 0.9} ${x + r} ${y - r * 0.5}`; };
const kt = kc(0.96);
const KTAIL = `M${kt[0]} ${kt[1] - 14}C${kt[0] - 60} ${kt[1] + 60} ${kt[0] - 150} ${kt[1] + 90} ${kt[0] - 175} ${kt[1] + 185}C${kt[0] - 90} ${kt[1] + 160} ${kt[0] - 20} ${kt[1] + 130} ${kt[0] + 12} ${kt[1] + 90}C${kt[0] + 60} ${kt[1] + 130} ${kt[0] + 120} ${kt[1] + 130} ${kt[0] + 190} ${kt[1] + 90}C${kt[0] + 120} ${kt[1] + 50} ${kt[0] + 50} ${kt[1] + 40} ${kt[0]} ${kt[1] - 14}Z`;
const WING1 = 'M478 380C430 250 280 170 90 190C110 260 130 300 118 360C150 420 250 500 478 500Z', WING2 = 'M478 505C380 520 270 540 240 620C250 690 290 720 300 780C370 770 460 690 482 590Z';
const petal = (a, r0, r1, w, wob = 0.05) => { const P = (r, t) => `${(500 + Math.cos(t) * r).toFixed(1)} ${(470 + Math.sin(t) * r).toFixed(1)}`; return `M${P(r0, a - w * 0.6)}C${P(r1 * 0.8, a - w * 1.25)} ${P(r1 * (1 + wob), a - w * 0.8)} ${P(r1 * (1 - wob), a)}C${P(r1 * (1 + wob), a + w * 0.8)} ${P(r1 * 0.8, a + w * 1.25)} ${P(r0, a + w * 0.6)}`; };
const PIV = [[5, 40, 135, 0.5, 0.2], [6, 110, 235, 0.44, 0.7], [7, 205, 330, 0.38, 0.1]].flatMap(([n, a, b, w, o]) => Array.from({ length: n }, (_, i) => petal(o + (i / n) * TAU, a, b, w)));
const LEAF = 'M330 730C230 700 140 760 90 880C220 900 340 860 400 775Z';

DESIGNS.push(
  { id: 'diamant', name: 'Diamant', level: 1, price: 55, style: 'fineline', lines: ['M230 390L350 240L650 240L770 390L500 780Z', 'M230 390L770 390', 'M350 240L410 390L500 780L590 390L650 240', 'M410 390L500 240L590 390'], fills: [{ d: 'M410 390L590 390L500 780Z', c: '#6fc2d6' }] },
  { id: 'plume', name: 'Plume', level: 2, price: 85, style: 'fineline', lines: [PLUME, 'M270 880C350 700 510 430 700 210', 'M400 640L330 610', 'M450 560L365 505', 'M505 470L425 395', 'M565 385L500 305', 'M440 575L560 590', 'M500 480L640 480', 'M560 390L700 375'], fills: [{ d: 'M345 760C420 620 560 390 735 150C790 420 640 650 345 760Z', c: O }] },
  { id: 'vague', name: 'Grande vague', level: 3, price: 125, style: 'oldschool', lines: [circle(500, 500, 350), VAGUE, 'M235 560C330 450 380 390 500 390C560 390 600 420 610 465', 'M210 690C330 620 400 640 480 720C560 790 680 790 770 715', circle(690, 300, 58)], fills: [{ d: VAGUE + 'A350 350 0 0 1 165 600Z', c: '#2b6f9f' }, { d: circle(690, 300, 58), c: '#d8262f' }] },
  { id: 'oeil', name: 'Œil rayonnant', level: 3, price: 130, style: 'geo', lines: ['M130 520C270 350 730 350 870 520C730 690 270 690 130 520Z', circle(500, 520, 118), circle(500, 520, 50), ...Array.from({ length: 9 }, (_, i) => { const a = -Math.PI * (0.14 + i * 0.09), r = i % 2 ? 330 : 400; return `M${500 + Math.cos(a) * 265} ${545 + Math.sin(a) * 235}L${500 + Math.cos(a) * r} ${545 + Math.sin(a) * r}`; }), 'M500 730C455 800 460 850 500 860C540 850 545 800 500 730Z'], fills: [{ d: circle(500, 520, 118), c: '#1a8f8a', holes: [circle(500, 520, 50)] }, { d: circle(500, 520, 50), c: '#17151f' }] },
  { id: 'hirondelle', name: 'Hirondelle', level: 3, price: 135, style: 'oldschool', lines: [{ d: AILE, mirror: 1 }, 'M500 215C555 235 572 330 560 440C550 540 530 610 500 660C470 610 450 540 440 440C428 330 445 235 500 215Z', { d: 'M478 610C455 720 410 800 330 885C425 860 480 790 500 660', mirror: 1 }, 'M445 420C470 445 530 445 555 420', { d: 'M150 385C240 340 330 345 430 400', mirror: 1 }], fills: [{ d: AILE, c: '#2b5fb8', mirror: 1 }, { d: 'M441 420C470 445 530 445 559 420C550 540 530 610 500 660C470 610 450 540 441 420Z', c: '#d8262f' }] },
  { id: 'sablier', name: 'Sablier', level: 4, price: 160, style: 'oldschool', lines: ['M290 160L710 160L710 212L290 212Z', 'M290 788L710 788L710 840L290 840Z', { d: 'M350 212C350 400 482 430 482 500C482 570 350 600 350 788', mirror: 1 }, { d: 'M315 212L315 788', mirror: 1 }, 'M392 360C440 385 560 385 608 360', 'M372 788C400 690 460 650 500 610C540 650 600 690 628 788', 'M500 440L500 600'], fills: [{ d: 'M392 360C440 385 560 385 608 360C580 430 520 445 500 490C480 445 420 430 392 360Z', c: '#e0a53c' }, { d: 'M372 788C400 690 460 650 500 610C540 650 600 690 628 788Z', c: '#e0a53c' }, { d: 'M290 160L710 160L710 212L290 212Z', c: '#8a3b2a' }, { d: 'M290 788L710 788L710 840L290 840Z', c: '#8a3b2a' }] },
  { id: 'boussole', name: 'Boussole', level: 5, price: 185, style: 'geo', lines: [circle(500, 500, 375), circle(500, 500, 330), ...spokes(24, 330, 375), star(500, 500, 300, 0.24, 4), ...spokes(4, 95, 215, TAU / 8), circle(500, 500, 28)], fills: Array.from({ length: 4 }, (_, i) => { const a = -Math.PI / 2 + (i * TAU) / 4; return { d: poly([[500, 500], [500 + Math.cos(a) * 300, 500 + Math.sin(a) * 300], [500 + Math.cos(a + TAU / 8) * 72, 500 + Math.sin(a + TAU / 8) * 72]]), c: i ? '#17151f' : '#c81d3a' }; }) },
  { id: 'lotus', name: 'Lotus', level: 5, price: 200, style: 'floral', lines: [LO[0], { d: LO[1], mirror: 1 }, { d: LO[2], mirror: 1 }, circle(500, 165, 26), 'M500 700L500 850', { d: 'M455 735L455 800', mirror: 1 }, { d: 'M500 330C530 420 530 520 500 600', mirror: 1 }], fills: [{ d: LO[2], c: '#b03f86', mirror: 1 }, { d: LO[1], c: '#d8558f', mirror: 1 }, { d: LO[0], c: '#ee93b4' }] },
  { id: 'serpent', name: 'Serpent', level: 6, price: 240, style: 'blackwork', lines: [SNAKE.edge, HEAD, `M${hx} ${hy - 118}L${hx} ${hy - 150}L${hx - 22} ${hy - 182}`, `M${hx} ${hy - 150}L${hx + 22} ${hy - 182}`, circle(hx - 26, hy - 58, 9), circle(hx + 26, hy - 58, 9), ...Array.from({ length: 11 }, (_, i) => { const t = 0.09 + i * 0.077, a = ribbon(sn, sw, t, t + 0.01, 1); return poly([a.L[0], a.R[1]], false); })], fills: [{ d: SNAKE.edge, c: '#2f8f4e' }, { d: HEAD, c: '#2f8f4e' }, ...Array.from({ length: 5 }, (_, i) => ({ d: ribbon(sn, sw, 0.09 + i * 0.154, 0.167 + i * 0.154, 10).edge, c: O }))] },
  { id: 'phalene', name: 'Phalène de lune', level: 7, price: 280, style: 'blackwork', lines: [{ d: WING1, mirror: 1 }, { d: WING2, mirror: 1 }, 'M500 330C532 370 530 640 500 730C470 640 468 370 500 330Z', { d: 'M490 335C470 270 420 240 380 235', mirror: 1 }, { d: circle(280, 330, 46), mirror: 1 }, { d: circle(345, 625, 28), mirror: 1 }, 'M430 120A72 72 0 1 0 570 120A95 95 0 0 1 430 120Z', { d: 'M455 420C340 400 230 380 150 390', mirror: 1 }], fills: [{ d: WING1, c: O, mirror: 1, holes: [circle(280, 330, 46)] }, { d: WING2, c: '#17151f', mirror: 1, holes: [circle(345, 625, 28)] }, { d: circle(280, 330, 46), c: '#e8ae17', mirror: 1 }] },
  { id: 'koi', name: 'Carpe koï', level: 8, price: 330, style: 'oldschool', lines: [KOI.edge, KTAIL, ...[0.34, 0.42, 0.5, 0.58, 0.66, 0.74].flatMap((t, i) => (i % 2 ? [-0.6, 0, 0.6] : [-0.32, 0.32]).map(s => scale(t, s, 25 - i * 1.6))), circle(...kp(0.13, 0.55), 12), circle(...kp(0.13, -0.55), 12), ...[1, -1].map(s => { const [x, y] = kp(0.27, s); return `M${x} ${y - 30}C${x + -s * 90} ${y - 10} ${x + -s * 140} ${y + 50} ${x + -s * 150} ${y + 130}C${x + -s * 80} ${y + 120} ${x + -s * 20} ${y + 90} ${x} ${y + 45}`; })], fills: [{ d: KOI.edge, c: '#e8622a' }, { d: ribbon(kc, kw, 0.24, 0.42, 14).edge, c: '#f3e9da' }, { d: ribbon(kc, kw, 0.66, 0.8, 12).edge, c: '#f3e9da' }, { d: KTAIL, c: O }] },
  { id: 'loup', name: 'Loup géométrique', level: 8, price: 350, style: 'geo', lines: [{ d: 'M500 330L415 285L290 110L245 340L165 490L265 610L335 700L430 800L500 880', mirror: 1 }, { d: 'M290 110L340 330L415 285', mirror: 1 }, { d: 'M245 340L340 330L265 610', mirror: 1 }, { d: 'M340 330L440 480L500 330', mirror: 1 }, { d: 'M440 480L265 610L430 700L440 480', mirror: 1 }, { d: 'M430 700L335 700', mirror: 1 }, { d: 'M430 700L430 800', mirror: 1 }, 'M430 745L570 745L500 820Z', { d: 'M345 470L425 505L385 535Z', mirror: 1 }], fills: [{ d: 'M290 110L340 330L245 340Z', c: O, mirror: 1 }, { d: 'M340 330L440 480L265 610Z', c: O, mirror: 1 }, { d: 'M430 745L570 745L500 820Z', c: '#17151f' }, { d: 'M345 470L425 505L385 535Z', c: '#e8ae17', mirror: 1 }, { d: 'M500 330L560 480L570 700L430 700L440 480Z', c: '#5f86a8' }] },
  { id: 'montre', name: 'Montre à gousset', level: 9, price: 390, style: 'blackwork', lines: [circle(500, 560, 300), circle(500, 560, 258), circle(500, 560, 150), circle(500, 560, 18), ...Array.from({ length: 12 }, (_, i) => { const a = (i * TAU) / 12; return `M${500 + Math.cos(a) * 205} ${560 + Math.sin(a) * 205}L${500 + Math.cos(a) * 245} ${560 + Math.sin(a) * 245}`; }), 'M462 262L462 205L538 205L538 262', circle(500, 150, 52), 'M553 150C640 120 700 170 760 120C800 85 850 110 880 150', poly([[492, 545], [405, 455], [420, 442], [508, 538]]), poly([[508, 548], [610, 395], [628, 406], [516, 566]]), ...Array.from({ length: 10 }, (_, i) => { const a = (i * TAU) / 10; return `M${500 + Math.cos(a) * 112} ${560 + Math.sin(a) * 112}L${500 + Math.cos(a) * 150} ${560 + Math.sin(a) * 150}`; })], fills: [{ d: circle(500, 560, 300), c: '#d99a2f', holes: [circle(500, 560, 258)] }, { d: circle(500, 560, 150), c: O, holes: [circle(500, 560, 112)] }, { d: 'M462 262L462 205L538 205L538 262Z', c: '#d99a2f' }] },
  { id: 'pivoine', name: 'Pivoine', level: 9, price: 420, style: 'floral', lines: [...PIV, circle(500, 470, 40), { d: LEAF, mirror: 1 }, { d: 'M110 870C200 830 300 790 380 755', mirror: 1 }], fills: [{ d: LEAF, c: '#2f7f4e', mirror: 1 }, { d: circle(500, 470, 300), c: '#d8456f' }, { d: circle(500, 470, 205), c: '#b02a56' }, { d: circle(500, 470, 40), c: '#e8ae17' }] },
  { id: 'rosace', name: 'Rosace sacrée', level: 10, price: 520, style: 'geo', lines: [circle(500, 500, 38), ...petals(8, 38, 130, 0.42), circle(500, 500, 140), ...petals(16, 140, 235, 0.18, TAU / 32), circle(500, 500, 245), ...petals(16, 245, 345, 0.14), circle(500, 500, 355), ...Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) * TAU) / 16; return circle(500 + Math.cos(a) * 385, 500 + Math.sin(a) * 385, 17); })], fills: [{ d: circle(500, 500, 38), c: '#17151f' }, { d: circle(500, 500, 245), c: O, holes: [circle(500, 500, 140)] }, ...petals(16, 245, 345, 0.14).filter((_, i) => i % 2 === 0).map(d => ({ d, c: '#1a8f8a' }))] },
);
/** Styles de tatouage, avec l'épaisseur d'aiguille qui va avec. */
export const STYLES = { oldschool: { name: 'Old school', w: 4.8 }, fineline: { name: 'Fineline', w: 2.6 }, geo: { name: 'Géométrique', w: 3.5 }, blackwork: { name: 'Blackwork', w: 4.6 }, floral: { name: 'Floral', w: 3.6 } };
const OF = { coeur: 'oldschool', eclair: 'oldschool', etoile: 'geo', fantome: 'fineline', lune: 'fineline', cerises: 'oldschool', champignon: 'oldschool', ancre: 'blackwork', planete: 'fineline', papillon: 'floral', dague: 'oldschool', montagne: 'geo', renard: 'geo', crane: 'blackwork', rose: 'floral', mandala: 'geo' };
DESIGNS.find(d => d.id === 'crane').fills.push({ d: 'M190 370C220 180 360 120 440 122C330 190 270 280 262 380C240 430 250 520 290 610C200 560 170 470 190 370Z', c: O });
for (const d of DESIGNS) { d.style ??= OF[d.id]; d.diff = Math.min(5, 1 + Math.floor(d.level / 2)); }
export const SHADE = 'ombre';

/** Zones du corps. at : [précision, décalage le long du membre, angle autour du membre]. rest : support sous le client. */
export const SPOTS = [
  { id: 'avant-bras', name: 'Avant-bras', pain: 1, rest: 'bras', at: [['au milieu', 0, 0], ['vers le poignet', 0.85, 0], ['vers le coude', -0.7, 0.15], ['sur le côté', 0.1, 0.75]] },
  { id: 'biceps', name: 'Bras', pain: 0.9, rest: 'bras', at: [['au milieu', 0, 0], ['côté biceps', 0.05, 0.6], ['vers le coude', 0.6, 0]] },
  { id: 'epaule', name: 'Épaule', pain: 1, rest: 'bras', at: [['sur l\'arrondi', 0, 0], ['un peu plus bas', 0.55, 0], ['vers l\'avant', 0.1, 0.5]] },
  { id: 'main', name: 'Main', pain: 1.5, rest: 'bras', flat: 1, max: 0, at: [['sur le dos de la main', 0, 0], ['vers le poignet', -0.35, 0]] },
  { id: 'mollet', name: 'Mollet', pain: 0.9, rest: 'lit', at: [['au milieu', 0, 0], ['en bas, vers la cheville', 1.0, 0], ['sur le côté', 0.1, 0.65]] },
  { id: 'cuisse', name: 'Cuisse', pain: 1.1, rest: 'lit', at: [['au milieu', 0, 0], ['vers le genou', 0.65, 0], ['sur le côté', 0, -0.5]] },
  { id: 'cheville', name: 'Cheville', pain: 1.4, rest: 'lit', max: 1, at: [['au-dessus de la malléole', 0, 0], ['plus haut', -0.6, 0]] },
  { id: 'dos', name: 'Dos', pain: 1.2, rest: 'lit', flat: 1, at: [['entre les omoplates', 0, 0], ['sur l\'omoplate gauche', 0.42, 0], ['sur l\'omoplate droite', -0.42, 0], ['en bas du dos', 0, -0.75]] },
  { id: 'torse', name: 'Torse', pain: 1.4, rest: 'lit', flat: 1, men: 1, at: [['au centre', 0, 0], ['côté cœur', 0.4, 0.05], ['côté droit', -0.4, 0.05]] },
  { id: 'cotes', name: 'Côtes', pain: 1.6, rest: 'lit', at: [['au milieu', 0, 0], ['vers la hanche', 0.5, 0], ['vers l\'avant', 0, 0.3]] },
];
/** Cartouches : r, demi-largeur du trait en unités de peau. */
export const NEEDLES = {
  tracer: [{ id: '3RL', name: 'Fin', r: 2.6 }, { id: '5RL', name: 'Moyen', r: 3.6 }, { id: '9RL', name: 'Épais', r: 4.8 }],
  remplir: [{ id: '7M', name: 'Petit', r: 10 }, { id: '15M', name: 'Moyen', r: 16 }, { id: '23M', name: 'Large', r: 25 }] };
/** Aiguille de tracé conseillée pour un style. */
export const bestNeedle = d => { const w = STYLES[d.style].w; return NEEDLES.tracer.reduce((a, b, i) => (Math.abs(b.r - w) < Math.abs(NEEDLES.tracer[a].r - w) ? i : a), 0); };
export const SIZES = [
  { id: 'S', name: 'Petit', k: 0.52, price: 0.8 },
  { id: 'M', name: 'Moyen', k: 0.66, price: 1 },
  { id: 'L', name: 'Grand', k: 0.8, price: 1.4 },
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
    ctx.globalAlpha = f.c === SHADE ? 0.42 : 1; ctx.fillStyle = f.c === SHADE ? '#17151f' : f.c; ctx.fill('evenodd'); ctx.globalAlpha = 1;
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
