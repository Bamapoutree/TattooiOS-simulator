// État de la partie, sauvegardé dans le navigateur.
const KEY = 'point-dencre-v1';
export const OPEN_MIN = 9 * 60, CLOSE_MIN = 19 * 60;

export const day0 = () => ({ income: 0, spent: 0, tattoos: 0, stars: 0, lost: 0, tips: 0, best: 0, by: 0, fans: 0 });
const fresh = () => ({
  money: 250, xp: 0, level: 1, rep: 30, day: 1, clock: OPEN_MIN,
  stock: { gants: 6, stencil: 6, tracer: 5, remplir: 5, noir: 5, couleur: 4, savon: 6, papier: 6, piercing: 4, creme: 3, bijpierce: 3, bijoux: 3 }, tray: { gants: 1, stencil: 1, tracer: 1, remplir: 1, noir: 1, couleur: 1, savon: 1, papier: 1, piercing: 1 }, basket: {},
  name: "Point d'Encre", own: {}, place: {}, streak: 0, shame: 0, redo: [], reviews: [], hist: [], shots: [],
  boxes: [], gear: { machine: 0, chaise: 0, plante: 0, neon: 0, tapis: 0, affiches: 0 },
  today: day0(),
  style: { wall: 0, floor: 0, chair: 0 }, room: 0, team: [], regulars: [], buzz: 0, pts: 0, skills: { main: 0, rythme: 0, douceur: 0, charme: 0 },
  best: {}, total: 0, album: [], cands: [], chal: { day: 0, n: 0, done: false }, courses: 0, ad: 0, tutoShop: 0, tutoTattoo: 0,
  opts: { offset: true, smooth: true, sound: true, fx: true, look: 1 },
});

export const WALLS = [
  { name: 'Crypte', up: '#4a3d63', fg: '#7a68a0', low: '#1f1a28', trim: '#3a2422', brick: '#6a5c6c' }, { name: 'Sang', up: '#6a1c2e', fg: '#a8485a', low: '#221419', trim: '#3a2020', brick: '#6e4a4a' },
  { name: 'Absinthe', up: '#2a5044', fg: '#5a8f74', low: '#16241f', trim: '#3a2a20', brick: '#5a625a' }, { name: 'Cendre', up: '#8f899a', fg: '#c0bac8', low: '#2c2833', trim: '#1f1a20', brick: '#7a747e' }, { name: 'Minuit', up: '#27345e', fg: '#5568a0', low: '#151a2c', trim: '#2f2622', brick: '#545a70' }];
export const FLOORS = [{ name: 'Damier', c: '#948a92', d: '#211d29', kind: 'damier' }, { name: 'Chêne brûlé', c: '#5a3c2e' }, { name: 'Damier sang', c: '#7a2434', d: '#1d1922', kind: 'damier' }, { name: 'Béton ciré', c: '#8f8a94', kind: 'beton' }];
export const CHAIRS = [{ name: 'Sang de bœuf', c: '#7a1f2c' }, { name: 'Violet', c: '#4f2f7a' }, { name: 'Noir', c: '#2a2830' }, { name: 'Os', c: '#cfc2a8' }, { name: 'Absinthe', c: '#2f5a48' }];
/** Locaux : back = mur du fond, posts = postes d'employés possibles. */
export const ROOMS = [
  { name: 'Petit salon', back: -4, posts: 0, rent: 45, price: 0, level: 1, desc: 'Un seul poste, le tien.' },
  { name: 'Atelier', back: -7.6, posts: 2, rent: 130, price: 1800, level: 3, desc: 'Deux postes de plus pour des employés. Clients plus nombreux.' },
  { name: 'Grand studio', back: -11.2, posts: 4, rent: 270, price: 6000, level: 6, desc: 'Quatre postes en plus. Attire les clients prestigieux.' }];
export const S = fresh();
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d) return false;
    const base = fresh();
    for (const k in base) S[k] = d[k] === undefined ? base[k]
      : (typeof base[k] === 'object' && !Array.isArray(base[k])) ? { ...base[k], ...d[k] } : d[k];
    if (S.stock.aiguilles !== undefined) { S.stock.tracer = S.stock.remplir = S.stock.aiguilles; delete S.stock.aiguilles; S.boxes = S.boxes.map(k => (k === 'aiguilles' ? 'tracer' : k)); }
    for (const k in S.basket) S.stock[k] += S.basket[k]; S.basket = {};
    const st = q => { if (q && !['fineline', 'geo', 'blackwork', 'floral'].includes(q.style)) q.style = 'blackwork'; }; [...S.regulars, ...S.team, ...S.cands].forEach(st);
    if (d.skills === undefined) S.pts = Math.max(0, S.level - 1); // partie de la première version
    return true;
  } catch { return false; }
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* stockage indisponible */ } }
export function reset() { const o = S.opts; Object.assign(S, fresh()); S.opts = o; save(); }

/** Consommables. qty : unités par carton, cap : places sur la desserte. */
export const PRODUCTS = {
  gants: { name: 'Gants nitrile', short: 'GANTS', qty: 20, price: 24, color: '#5a4a8c', shelf: 'stock', cap: 6, use: 'une paire par client' },
  stencil: { name: 'Papier stencil', short: 'STENCIL', qty: 15, price: 27, color: '#7a4fb8', shelf: 'stock', cap: 6, use: 'une feuille par pose' },
  tracer: { name: 'Aiguilles de tracé', short: 'TRACÉ', qty: 10, price: 38, color: '#b5303c', shelf: 'stock', cap: 6, use: 'un jeu 3RL, 5RL et 9RL par client' },
  remplir: { name: 'Aiguilles de remplissage', short: 'REMPLIR', qty: 10, price: 44, color: '#2f8a66', shelf: 'stock', cap: 6, use: 'un jeu de magnums par client' },
  noir: { name: 'Encre noire', short: 'NOIR', qty: 10, price: 42, color: '#3a3648', shelf: 'stock', cap: 6, use: 'un godet par client' },
  couleur: { name: 'Encres couleur', short: 'COULEURS', qty: 10, price: 66, color: '#c23c6a', shelf: 'stock', cap: 6, use: 'pour les touches de sang et de couleur' },
  savon: { name: 'Savon vert', short: 'SAVON', qty: 15, price: 22, color: '#3a9d56', shelf: 'stock', cap: 6, use: 'une dose pour nettoyer la peau' },
  papier: { name: 'Essuie-tout', short: 'PAPIER', qty: 15, price: 18, color: '#a08c6c', shelf: 'stock', cap: 6, use: 'pour essuyer savon et encre' },
  piercing: { name: 'Kits de piercing', short: 'PIERCING', qty: 10, price: 70, color: '#7d8796', shelf: 'stock', cap: 6, use: 'aiguille creuse et bijou de pose, un par piercing' },
  creme: { name: 'Crème cicatrisante', short: 'CRÈME', qty: 8, price: 56, color: '#4fb58a', shelf: 'vitrine', sell: 15 },
  bijpierce: { name: 'Bijoux de piercing', short: 'TITANE', qty: 8, price: 84, color: '#5f6a8c', shelf: 'vitrine', sell: 22 },
  bijoux: { name: 'Bijoux gothiques', short: 'BIJOUX', qty: 6, price: 96, color: '#6a1a34', shelf: 'vitrine', sell: 31 },
  pack: { name: 'Carton du tatoueur', short: 'COMPLET', qty: 5, price: 160, color: '#17151f', shelf: 'stock' },
};
export const SUPPLIES = Object.keys(PRODUCTS).filter(k => PRODUCTS[k].cap);
/** Range un carton : le carton complet contient cinq unités de chaque. */
export function unpack(k) { for (const q of k === 'pack' ? SUPPLIES : [k]) S.stock[q] += PRODUCTS[k].qty; }
/** Ce que demande un tatouage. */
export const needs = o => (o.kind === 'shop' ? [] : o.kind === 'pierce' ? ['gants', 'savon', 'papier', 'piercing'] : ['gants', 'stencil', 'savon', 'papier', 'tracer', 'noir', ...(o.design.fills.length ? ['remplir'] : []), ...(o.design.fills.some(f => f.c !== 'ombre' && f.c !== '#17151f') ? ['couleur'] : [])]);
export const lacks = (o, from = S.tray) => needs(o).filter(k => (from[k] ?? 0) < 1);
export const useUp = (o, from = S.tray) => { for (const k of needs(o)) from[k] = Math.max(0, from[k] - 1); };

export const GEAR = {
  machine: { name: 'Machine à tatouer', tiers: [
    { label: 'Bobine d\'occasion', desc: 'Elle vibre beaucoup.', jitter: 2, tol: 1 },
    { label: 'Rotative Colibri', desc: 'Vibre deux fois moins, vitesse plus tolérante.', price: 600, level: 2, jitter: 1, tol: 1.2 },
    { label: 'Stylo sans fil Onyx', desc: 'Presque aucune vibration.', price: 2400, level: 5, jitter: 0.3, tol: 1.4 }] },
  chaise: { name: 'Fauteuil client', tiers: [
    { label: 'Fauteuil simple', desc: 'Correct, sans plus.', pain: 1 },
    { label: 'Fauteuil rembourré', desc: 'La douleur monte 25 % moins vite.', price: 480, level: 2, pain: 0.75 },
    { label: 'Fauteuil grand confort', desc: 'La douleur monte 45 % moins vite.', price: 1800, level: 4, pain: 0.55 }] },
  plante: { name: 'Plantes vertes', tiers: [{ label: 'Aucune' }, { label: 'Monstera et cactus', desc: 'Les clients patientent plus longtemps.', price: 120, level: 1 }] },
  tapis: { name: 'Tapis', tiers: [{ label: 'Aucun' }, { label: 'Tapis à losanges', desc: 'Pourboires +10 %.', price: 180, level: 2 }] },
  neon: { name: 'Néon mural', tiers: [{ label: 'Aucun' }, { label: 'Néon cœur percé', desc: 'Attire plus de passants.', price: 320, level: 3 }] },
  affiches: { name: 'Planches de flashs', tiers: [{ label: 'Un cadre' }, { label: 'Mur complet', desc: 'Les clients acceptent mieux tes prix.', price: 220, level: 2 }] },
};
/** Goodies à placer dans le salon. kind : sol, mur, plafond ou table. amb : points d'ambiance. */
export const GOODIES = {
  cercueil: { name: 'Bibliothèque cercueil', kind: 'sol', price: 440, amb: 6 }, oscar: { name: 'Oscar le squelette', kind: 'sol', price: 320, amb: 5 }, candelabre: { name: 'Grand candélabre', kind: 'sol', price: 240, amb: 4 },
  gargouille: { name: 'Gargouille sur socle', kind: 'sol', price: 540, amb: 7 }, chaudron: { name: 'Chaudron fumant', kind: 'sol', price: 360, amb: 5 }, trone: { name: 'Trône de velours', kind: 'sol', price: 710, amb: 8 },
  curiosites: { name: 'Cabinet de curiosités', kind: 'sol', price: 820, amb: 9 }, tombe: { name: 'Pierre tombale', kind: 'sol', price: 260, amb: 4 }, carnivore: { name: 'Plante carnivore', kind: 'sol', price: 290, amb: 5 }, orgue: { name: 'Orgue hanté', kind: 'sol', price: 1530, amb: 14 },
  crane_belier: { name: 'Crâne de bélier', kind: 'mur', price: 220, amb: 4 }, miroir: { name: 'Miroir ogival', kind: 'mur', price: 310, amb: 5 }, pentacle: { name: 'Néon pentacle', kind: 'mur', price: 410, amb: 6 }, chauve_neon: { name: 'Néon chauve-souris', kind: 'mur', price: 370, amb: 6 },
  vitrail: { name: 'Vitrail à la rose', kind: 'mur', price: 610, amb: 8 }, papillon: { name: 'Sphinx encadré', kind: 'mur', price: 160, amb: 3 }, ouija: { name: 'Planche ouija', kind: 'mur', price: 140, amb: 3 },
  lustre: { name: 'Lustre à bougies', kind: 'plafond', price: 580, amb: 8 }, chauves: { name: 'Vol de chauves-souris', kind: 'plafond', price: 190, amb: 4 }, araignee: { name: 'Araignée et sa toile', kind: 'plafond', price: 200, amb: 4 }, lune: { name: 'Lune et étoiles', kind: 'plafond', price: 260, amb: 4 },
  crane_bougie: { name: 'Crâne bougeoir', kind: 'table', price: 80, amb: 2 }, boule: { name: 'Boule de cristal', kind: 'table', price: 150, amb: 3 }, bocal: { name: 'Bocal à œil', kind: 'table', price: 100, amb: 2 }, corbeau: { name: 'Corbeau empaillé', kind: 'table', price: 190, amb: 3 },
};
/** Emplacements : x et z dans la pièce ; bz : z compté depuis le mur du fond ; room : local minimum. */
export const SLOTS = [
  { id: 's1', kind: 'sol', name: 'Fond, à droite', x: 2.95, bz: 0.45, ry: 0 }, { id: 's2', kind: 'sol', name: 'Fond, à gauche', x: -1.45, bz: 0.45, ry: 0 }, { id: 's3', kind: 'sol', name: 'Près du canapé', x: -4.5, z: 1.95, ry: Math.PI / 2 },
  { id: 's4', kind: 'sol', name: 'Derrière le comptoir', x: 4.5, z: 2.3, ry: -Math.PI / 2 }, { id: 's5', kind: 'sol', name: 'Vitrine', x: 1.9, z: 3.45, ry: Math.PI },
  { id: 's6', kind: 'sol', name: 'Atelier, à droite', x: 4.5, z: -4.75, ry: -Math.PI / 2, room: 1 }, { id: 's7', kind: 'sol', name: 'Atelier, à gauche', x: -4.5, z: -7.0, ry: Math.PI / 2, room: 1 }, { id: 's8', kind: 'sol', name: 'Studio, à droite', x: 4.5, z: -8.3, ry: -Math.PI / 2, room: 2 },
  { id: 'm1', kind: 'mur', name: 'Mur du fond', x: -1.2, y: 2.12, bz: 0.02, ry: 0 }, { id: 'm2', kind: 'mur', name: 'Mur du fond, à droite', x: 3.0, y: 2.42, bz: 0.02, ry: 0 }, { id: 'm3', kind: 'mur', name: 'Mur du comptoir', x: 4.97, y: 2.0, z: 0.2, ry: -Math.PI / 2 },
  { id: 'm4', kind: 'mur', name: 'Mur du poste', x: -4.97, y: 2.05, z: -2.95, ry: Math.PI / 2 }, { id: 'm5', kind: 'mur', name: 'Atelier, mur gauche', x: -4.97, y: 2.05, z: -5.4, ry: Math.PI / 2, room: 1 },
  { id: 'p1', kind: 'plafond', name: 'Au-dessus de l\'entrée', x: 0.1, y: 3.0, z: 1.35, ry: 0 }, { id: 'p2', kind: 'plafond', name: 'Au-dessus du canapé', x: -2.7, y: 3.0, z: 2.2, ry: 0 }, { id: 'p3', kind: 'plafond', name: 'Au centre', x: 0.6, y: 3.0, z: -1.7, ry: 0 },
  { id: 't1', kind: 'table', name: 'Comptoir', x: 2.5, y: 1.037, z: 2.0, ry: -Math.PI / 2 }, { id: 't2', kind: 'table', name: 'Table basse', x: -2.42, y: 0.43, z: 1.40, ry: 0 }, { id: 't3', kind: 'table', name: 'Étagère du miroir', x: 0.38, y: 1.967, bz: 0.13, ry: 0 },
];
export const slotFree = kind => SLOTS.find(s => s.kind === kind && !S.place[s.id] && (s.room ?? 0) <= S.room);
/** Ambiance du salon : patience, pourboires et envie d'entrer. */
export const ambiance = () => Object.values(S.place).reduce((a, k) => a + (GOODIES[k]?.amb ?? 0), 0);
export const tier = k => GEAR[k].tiers[S.gear[k]];
export const xpNeed = l => Math.round(105 * Math.pow(l, 1.55));

export function earn(n) { S.money += n; S.today.income += n; }
/** Un carton complet à crédit quand il n'y a plus de quoi travailler ni payer : on ne reste jamais bloqué. */
export const credit = () => S.money < PRODUCTS.pack.price && S.money > -150 && !S.boxes.length && needs({ design: { fills: [{ c: 'ombre' }] } }).some(k => S.stock[k] + S.tray[k] + (S.basket[k] ?? 0) < 1);
export function spend(n, tick = false) { if (S.money < n && !tick) return false; S.money -= n; S.today.spent += n; return true; }
/** Ajoute de l'expérience ; renvoie true si un niveau est gagné. */
export function addXP(n) {
  S.xp += n; let up = false;
  while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; S.pts++; up = true; }
  return up;
}
/** Réputation : plus elle est haute, plus chaque progrès demande d'efforts. */
export const addRep = n => { S.rep = Math.max(0, Math.min(100, S.rep + (n > 0 ? n * Math.max(0.12, 1.1 - S.rep / 95) * 0.55 : n * (0.6 + S.rep / 160)))); };
/** Un tatouage raté est remboursé, un travail moyen est payé à moitié. */
export const payFor = (stars, price) => Math.round(price * [0, 0, 0.5, 1, 1, 1][stars]);
/** Série de tatouages réussis : chaque réussite d'affilée vaut 3 % de plus, jusqu'à 18 %. */
export const flair = () => 1 + Math.min(6, S.streak) * 0.03;
/** Suites d'un tatouage : bouche à oreille, dédommagement, retouche, avis. Renvoie les lignes à montrer au joueur. */
export function aftermath(stars, price, who, redo) {
  const out = [];
  if (stars >= 4) { S.streak++; S.shame = Math.max(0, S.shame - 1); if (S.streak > 1) out.push(['ok', `Série de ${S.streak} réussites : tes prix montent de ${Math.round((flair() - 1) * 100)} %`]); } else if (stars < 3) { if (S.streak > 1) out.push(['bad', 'Ta série de réussites est perdue']); S.streak = 0; }
  if (stars === 1) { const n = Math.round(price * 0.3); S.money -= n; S.today.spent += n; S.shame = Math.min(4, S.shame + 2); out.push(['bad', `Séance de laser à ta charge : −${n} €`], ['bad', 'La rumeur court : moins de clients pendant quelques jours']); }
  if (stars === 2) { S.shame = Math.min(4, S.shame + 1); if (!redo) { S.redo.push(who); out.push(['mid', 'Le client reviendra demain pour une retouche gratuite']); } }
  if (stars === 5) { S.buzz = Math.min(6, S.buzz + 2); out.push(['ok', 'La photo circule : deux personnes de plus veulent te voir']); }
  if (redo && stars >= 4) { addRep(4); out.push(['ok', 'Retouche réussie : confiance retrouvée']); }
  const T = [[], ['Catastrophe. Je file au laser.', 'On dirait un gribouillis, fuyez.'], ['Bof, les lignes tremblent.', 'Déçu, il faudra repasser dessus.'], ['Correct, accueil sympa.', 'Propre, sans plus.'], ['Très beau travail, lignes nettes.', 'Super ambiance et tatouage réussi.'], ['Un artiste. Je suis sous le charme.', 'Parfait jusqu\'au moindre détail.']][stars];
  S.reviews.unshift({ who: who.name, stars, text: T[(Math.random() * T.length) | 0], day: S.day }); S.reviews.length = Math.min(S.reviews.length, 30); return out;
}
export const rent = () => ROOMS[S.room].rent + S.level * 8;
export const wages = () => S.team.reduce((a, t) => a + t.wage, 0);
export const charges = () => rent() + wages();
/** Techniques à améliorer avec les points gagnés à chaque niveau. */
export const SKILLS = {
  main: { name: 'Main sûre', desc: 'La machine tremble 15 % de moins par rang.' },
  rythme: { name: 'Rythme', desc: 'Zone de bonne vitesse 6 % plus large par rang.' },
  douceur: { name: 'Main légère', desc: 'La douleur monte 8 % moins vite par rang.' },
  charme: { name: 'Bagou', desc: 'Les clients acceptent des prix 4 % plus hauts par rang.' },
};
/** Défi du jour : un objectif de précision ou de service, avec une prime. */
export const CHALLENGES = [
  { id: 'propre', n: 2, text: 'deux tatouages à 4 étoiles ou plus' }, { id: 'calme', n: 2, text: 'deux tatouages sans faire sursauter le client' }, { id: 'couleur', n: 2, text: 'deux tatouages en couleur réussis' },
  { id: 'trait', n: 2, text: 'deux fois 85 % de précision ou plus' }, { id: 'parfait', n: 1, text: 'un tatouage à 5 étoiles' }];
export const challenge = () => CHALLENGES[(S.day - 1) % CHALLENGES.length];
export const prize = () => 40 + S.level * 15;
/** Fait avancer le défi ; renvoie la prime si le défi vient d'être réussi. */
export function progress(...ids) {
  if (S.chal.day !== S.day) S.chal = { day: S.day, n: 0, done: false };
  if (S.chal.done || !ids.includes(challenge().id) || ++S.chal.n < challenge().n) return 0;
  S.chal.done = true; const p = prize(); earn(p); addRep(2); return p;
}
export const coursePrice = () => Math.round(700 * Math.pow(1.35, S.courses) / 10) * 10;
export const AD = 120;
export const MAXRANK = 5;
export const euro = n => `${Math.round(n)} €`;
export const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
