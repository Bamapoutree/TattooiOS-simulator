// État de la partie, sauvegardé dans le navigateur.
const KEY = 'point-dencre-v1';
export const OPEN_MIN = 9 * 60, CLOSE_MIN = 19 * 60;

const fresh = () => ({
  money: 250, xp: 0, level: 1, rep: 30, day: 1, clock: OPEN_MIN,
  stock: { aiguilles: 5, noir: 5, couleur: 4, creme: 0 },
  boxes: [], gear: { machine: 0, chaise: 0, plante: 0, neon: 0, tapis: 0, affiches: 0 },
  today: { income: 0, spent: 0, tattoos: 0, stars: 0, lost: 0 },
  style: { wall: 0, floor: 0, chair: 0 }, room: 0, team: [], regulars: [], buzz: 0, pts: 0, skills: { main: 0, rythme: 0, douceur: 0, charme: 0 },
  best: {}, total: 0, album: [], cands: [], chal: { day: 0, n: 0, done: false }, courses: 0, ad: 0, tutoShop: 0, tutoTattoo: 0,
  opts: { offset: true, smooth: true, sound: true, fx: true, look: 1 },
});

export const WALLS = [
  { name: 'Sarcelle', up: '#eadcc2', low: '#24605f', trim: '#a8683a', brick: '#b5654a' }, { name: 'Bordeaux', up: '#e9d9c4', low: '#6b2a2e', trim: '#8a5630', brick: '#8f5a4c' },
  { name: 'Nuit', up: '#8f9aa8', low: '#26303f', trim: '#b98a3a', brick: '#5f5a62' }, { name: 'Forêt', up: '#dcdcc0', low: '#35503c', trim: '#a8683a', brick: '#b98a5a' }, { name: 'Terre', up: '#e6c7a2', low: '#8a5630', trim: '#5d3a22', brick: '#c07a50' }];
export const FLOORS = [{ name: 'Chêne', c: '#b07a4a' }, { name: 'Noyer', c: '#6f4a30' }, { name: 'Frêne clair', c: '#cfae82' }, { name: 'Béton ciré', c: '#c9c2b6', kind: 'beton' }];
export const CHAIRS = [{ name: 'Rouge', c: '#a53a32' }, { name: 'Bleu', c: '#2f5f8a' }, { name: 'Noir', c: '#2a2830' }, { name: 'Crème', c: '#d9c7a4' }, { name: 'Vert', c: '#3c6650' }];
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
    if (d.skills === undefined) S.pts = Math.max(0, S.level - 1); // partie de la première version
    return true;
  } catch { return false; }
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* stockage indisponible */ } }
export function reset() { const o = S.opts; Object.assign(S, fresh()); S.opts = o; save(); }

export const PRODUCTS = {
  aiguilles: { name: 'Aiguilles stériles', short: 'AIGUILLES', qty: 10, price: 40, color: '#3f9bd8', shelf: 'stock' },
  noir: { name: 'Encre noire', short: 'NOIR', qty: 10, price: 45, color: '#3a3648', shelf: 'stock' },
  couleur: { name: 'Encres couleur', short: 'COULEURS', qty: 10, price: 70, color: '#e8517a', shelf: 'stock' },
  creme: { name: 'Crème cicatrisante', short: 'CRÈME', qty: 8, price: 56, color: '#4fb58a', shelf: 'vitrine', sell: 15 },
};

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
export const tier = k => GEAR[k].tiers[S.gear[k]];
export const xpNeed = l => Math.round(105 * Math.pow(l, 1.55));

export function earn(n) { S.money += n; S.today.income += n; }
export function spend(n) { if (S.money < n) return false; S.money -= n; S.today.spent += n; return true; }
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
