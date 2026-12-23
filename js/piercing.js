// Piercings et articles vendus au rayon : ce qu'on demande, où, et le petit dessin qui l'accompagne.
import { S as curve, ell, L } from './flash.js';
const ball = (b, x, y, r = 34) => { b.shape(ell(x, y, r), 2); b.line(ell(x - r * 0.3, y - r * 0.3, r * 0.25), 1); };
const bar = (pts, r = 34) => b => { const c = curve(pts); b.line(c.map(([x, y]) => [x, y - 13]), 2); b.line(c.map(([x, y]) => [x, y + 13]), 2); ball(b, ...pts[0], r); ball(b, ...pts[pts.length - 1], r); };
const ring = b => { b.shape(ell(0, 0, 200), 3); b.shape(ell(0, 0, 166), 2); ball(b, 0, 184, 40); };
const shoe = b => { b.line(ell(0, 0, 200, 200, 0, -0.9, Math.PI + 0.9), 3); b.line(ell(0, 0, 166, 166, 0, -0.9, Math.PI + 0.9), 2); ball(b, 115, -145, 44); ball(b, -115, -145, 44); };
const stud = b => { b.shape(ell(0, -60, 110), 3); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.line(L([0, -60], [Math.cos(a) * 110, -60 + Math.sin(a) * 110]), 1); } b.line(ell(0, -60, 60), 1); b.line(L([-12, 50], [-12, 210]), 2); b.line(L([12, 50], [12, 210]), 2); b.shape(ell(0, 214, 60, 18), 2); };
const make = (id, name, spot, price, pain, draw, look) => ({ id: 'p-' + id, name, spot, pain, look, seed: 1, style: 'piercing', draw, price, diff: 1, work: 3, widths: [2], inks: [], fills: [], level: 1, min: 0 });
/** look : bijou montré sur le visage, quand la zone est visible. */
export const PIERCINGS = [
  make('lobe', 'Piercing au lobe', 'Oreille, lobe', 40, 0.6, stud, { ears: 'clou' }), make('helix', 'Hélix', 'Oreille, cartilage', 55, 1, ring, { ears: 'anneaux' }), make('narine', 'Piercing à la narine', 'Nez, narine', 50, 1, ring, { pierce: 'narine' }), make('septum', 'Septum', 'Nez, cloison', 65, 1.3, shoe, { pierce: 'septum' }),
  make('arcade', 'Arcade', 'Sourcil', 55, 1, bar([[-170, 60], [0, -20], [170, 60]]), { pierce: 'arcade' }), make('levre', 'Piercing à la lèvre', 'Lèvre inférieure', 60, 1.1, ring, { pierce: 'levre' }), make('langue', 'Piercing à la langue', 'Langue', 70, 1.4, bar([[0, -190], [0, 190]], 48)), make('nombril', 'Piercing au nombril', 'Nombril', 60, 1, bar([[-40, -190], [60, 0], [-40, 190]], 52)), make('industriel', 'Industriel', 'Oreille, deux points', 80, 1.4, bar([[-230, 70], [230, -70]], 32), { ears: 'anneaux' }),
];
/** Articles du rayon : ce que les clients demandent, avec leur prix. */
export const WISHES = {
  creme: [['une crème cicatrisante', 15]],
  bijpierce: [['un anneau de rechange', 18], ['un septum en onyx', 26], ['une barre à têtes de mort', 24], ['un labret croissant de lune', 22]],
  bijoux: [['un pendentif chauve-souris', 32], ['une bague serpent', 28], ['une chaîne à crucifix', 38], ['des boucles cercueil', 26], ['un bracelet clouté', 30], ['une bague tête de mort', 34]],
};
