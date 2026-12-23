// État de la partie, sauvegardé dans le navigateur.
const KEY = 'point-dencre-v1';
export const OPEN_MIN = 9 * 60, CLOSE_MIN = 19 * 60;

const fresh = () => ({
  money: 250, xp: 0, level: 1, rep: 30, day: 1, clock: OPEN_MIN,
  stock: { aiguilles: 5, noir: 5, couleur: 4, creme: 0 },
  boxes: [], gear: { machine: 0, chaise: 0, plante: 0, neon: 0, tapis: 0, affiches: 0 },
  today: { income: 0, spent: 0, tattoos: 0, stars: 0, lost: 0 },
  best: {}, total: 0, album: [], tutoShop: 0, tutoTattoo: 0,
  opts: { offset: true, smooth: true, sound: true, look: 1 },
});

export const S = fresh();
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d) return false;
    const base = fresh();
    for (const k in base) S[k] = d[k] === undefined ? base[k]
      : (typeof base[k] === 'object' && !Array.isArray(base[k])) ? { ...base[k], ...d[k] } : d[k];
    return true;
  } catch { return false; }
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* stockage indisponible */ } }
export function reset() { const o = S.opts; Object.assign(S, fresh()); S.opts = o; save(); }

export const PRODUCTS = {
  aiguilles: { name: 'Aiguilles stériles', qty: 10, price: 40, color: '#3f9bd8', shelf: 'stock' },
  noir: { name: 'Encre noire', qty: 10, price: 45, color: '#3a3648', shelf: 'stock' },
  couleur: { name: 'Encres couleur', qty: 10, price: 70, color: '#e8517a', shelf: 'stock' },
  creme: { name: 'Crème cicatrisante', qty: 8, price: 56, color: '#4fb58a', shelf: 'vitrine', sell: 15 },
};

export const GEAR = {
  machine: { name: 'Machine à tatouer', tiers: [
    { label: 'Bobine d\'occasion', desc: 'Elle vibre beaucoup.', jitter: 2, tol: 1 },
    { label: 'Rotative Colibri', desc: 'Vibre deux fois moins, vitesse plus tolérante.', price: 450, level: 2, jitter: 1, tol: 1.2 },
    { label: 'Stylo sans fil Onyx', desc: 'Presque aucune vibration.', price: 1400, level: 5, jitter: 0.3, tol: 1.4 }] },
  chaise: { name: 'Fauteuil client', tiers: [
    { label: 'Fauteuil simple', desc: 'Correct, sans plus.', pain: 1 },
    { label: 'Fauteuil rembourré', desc: 'La douleur monte 25 % moins vite.', price: 350, level: 2, pain: 0.75 },
    { label: 'Fauteuil grand confort', desc: 'La douleur monte 45 % moins vite.', price: 1100, level: 4, pain: 0.55 }] },
  plante: { name: 'Plantes vertes', tiers: [{ label: 'Aucune' }, { label: 'Monstera et cactus', desc: 'Les clients patientent plus longtemps.', price: 120, level: 1 }] },
  tapis: { name: 'Tapis', tiers: [{ label: 'Aucun' }, { label: 'Tapis à losanges', desc: 'Pourboires +10 %.', price: 180, level: 2 }] },
  neon: { name: 'Néon mural', tiers: [{ label: 'Aucun' }, { label: 'Néon cœur percé', desc: 'Attire plus de passants.', price: 320, level: 3 }] },
  affiches: { name: 'Planches de flashs', tiers: [{ label: 'Un cadre' }, { label: 'Mur complet', desc: 'Les clients acceptent mieux tes prix.', price: 220, level: 2 }] },
};
export const tier = k => GEAR[k].tiers[S.gear[k]];
export const xpNeed = l => Math.round(80 * Math.pow(l, 1.35));

export function earn(n) { S.money += n; S.today.income += n; }
export function spend(n) { if (S.money < n) return false; S.money -= n; S.today.spent += n; return true; }
/** Ajoute de l'expérience ; renvoie true si un niveau est gagné. */
export function addXP(n) {
  S.xp += n; let up = false;
  while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; up = true; }
  return up;
}
export const addRep = n => { S.rep = Math.max(0, Math.min(100, S.rep + n)); };
export const rent = () => 30 + S.level * 10;
export const euro = n => `${Math.round(n)} €`;
export const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
