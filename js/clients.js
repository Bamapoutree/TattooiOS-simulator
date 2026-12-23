// Passants, clients, habitués et équipe : arrivée, attente, commande, fauteuil, départ.
import * as THREE from '../vendor/three.module.js';
import { makePerson, randomLook } from './people.js';
import { scene, SPOT, STATIONS, stationPath } from './world.js';
import { DESIGNS, SIZES, SPOTS, STYLES, byId } from './designs.js';
import { PIERCINGS, WISHES } from './piercing.js';
import { S, addRep, ROOMS, lacks, useUp, flair, ambiance } from './state.js';
import { sfx } from './audio.js';

export const clients = [], staff = [];
const walkers = [];
const pick = a => a[(Math.random() * a.length) | 0], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const PHRASES = ['Salut ! Je voudrais ce motif.', 'Bonjour, tu peux me faire ça ?', 'J\'en rêve depuis des mois.', 'C\'est mon tout premier tatouage !', 'Un cadeau que je me fais.', 'J\'ai vu tes flashs en vitrine.'];
const BACK = ['Me revoilà ! J\'ai une nouvelle idée.', 'Le dernier a tellement plu que j\'en veux un autre.', 'Personne d\'autre ne touche à ma peau.'];
const REC = ['On m\'a recommandé ton salon.', 'Un ami porte un de tes tatouages, je veux pareil.'];
export const EXIG = ['Facile à vivre', 'Regard attentif', 'Très exigeant'], TOL = v => (v < 0.85 ? 'Sensible' : v > 1.2 ? 'Solide' : 'Normale'), BUDGET = v => (v < 0.97 ? 'Serré' : v > 1.2 ? 'Large' : 'Correct');
let spawnT = 3, walkT = 0;
export const hooks = { lost: () => {}, staffDone: () => {} };

/** Endroit et angle précis demandés, dans la zone de peau. */
const aim = k => { const d = Math.max(12, 480 - 1.3 * (500 * k + 14)), s = () => (Math.random() * 2 - 1) * d; return { x: s(), y: s(), rot: (Math.random() * 2 - 1) * (k > 0.7 ? 0.2 : 0.36) }; };
const REDO = ['Je viens pour la retouche promise.', 'On rattrape le tatouage de l\'autre jour ?'];
function redoOrder(r) { const design = byId(r.design), size = SIZES.find(s => s.id === r.size) ?? SIZES[1], spot = SPOTS.find(s => s.id === r.spot); return { design, size, spot, at: pick(spot.at), place: aim(size.k), exig: 1, wealth: 1, tol: 0.9, price: 0, redo: true, phrase: pick(REDO) }; }
const recent = []; // on évite de redemander trop vite le même motif
const PIC = { creme: 'creme', bijpierce: 'bijpierce', bijoux: 'bijoux' };
/** Un article du rayon : k, la clé du produit ; what, ce que dit le client. */
export function wish(k) { const [what, price] = pick(WISHES[k]); return { k, what, price, pic: PIC[k] }; }
function pierceOrder(p) { const free = PIERCINGS.filter(d => !d.look || Object.entries(d.look).every(([k, v]) => p.look[k] !== v)), design = pick(free); return { kind: 'pierce', design, size: SIZES[0], spot: { id: 'piercing', name: design.spot, pain: design.pain }, at: [''], exig: 0, wealth: 0.85 + Math.random() * 0.4, tol: 0.7 + Math.random() * 0.75, price: Math.round((design.price * (1 + S.level * 0.03) * flair()) / 5) * 5, phrase: pick(['Tu fais aussi les piercings ?', 'J\'ai enfin osé, tu me perces ?', 'Vite, avant que je change d\'avis.']) }; }
function shopOrder() { const w = wish(pick(['bijoux', 'bijoux', 'bijpierce', 'creme'])); return { kind: 'shop', wish: w, design: { fills: [], diff: 1 }, exig: 0, wealth: 1, tol: 1, price: w.price, phrase: `Je cherche ${w.what}.` }; }
function newOrder(reg, rec, man) {
  const pool = DESIGNS.filter(d => d.level <= S.level + (reg?.visits > 2 ? 1 : 0)).sort((a, b) => a.level - b.level), liked = reg ? pool.filter(d => d.style === reg.style && !reg.done.includes(d.id)) : [];
  const fresh = pool.filter(d => !recent.includes(d.id)), from = fresh.length > 3 ? fresh : pool, design = liked.length && Math.random() < 0.6 ? pick(liked.slice(-3)) : Math.random() < 0.6 ? pick(from.slice(-8)) : pick(from), spot = pick(SPOTS.filter(s => (!s.men || man) && (s.max ?? 3) >= design.min)), sizes = SIZES.slice(design.min, Math.min(spot.max ?? 3, design.min + 2) + 1), size = pick(sizes.length ? sizes : SIZES.slice(0, 1)), v = reg?.visits ?? 0;
  recent.unshift(design.id); recent.length = Math.min(recent.length, 7);
  const exig = clamp(Math.floor(Math.random() * 1.6 + S.rep / 75 + S.room * 0.35), 0, 2), wealth = 0.8 + Math.random() * 0.42 + v * 0.07 + S.room * 0.08 + exig * 0.06;
  return { design, size, spot, at: pick(spot.at), place: aim(size.k), exig, wealth, tol: 0.7 + Math.random() * 0.75, price: Math.round((design.price * size.price * (1 + S.level * 0.03) * (0.9 + exig * 0.12) * flair()) / 5) * 5, phrase: pick(reg ? BACK : rec ? REC : PHRASES) };
}
/** Chance que le client accepte ce prix. */
export function accepts(c, price) {
  if (c.order.redo) return 1; const max = c.order.price * c.order.wealth * (1 - S.shame * 0.03) * (0.94 + S.rep / 550 + (S.gear.affiches ? 0.08 : 0) + S.skills.charme * 0.04); return clamp(1 - (price / max - 0.98) * 4.5);
}
const at = s => clients.find(c => c.slot === s);
export const atCounter = () => clients.find(c => c.state === 'counter');
export const inChair = () => clients.find(c => c.state === 'chair' && c.post === 0);
export const chairBusy = () => clients.some(c => c.slot === 'chair' && c.post === 0);
export const waiting = () => clients.filter(c => c.state === 'counter' || c.state === 'seat').length;

function go(c, pts, state, then) { c.path = pts.map(p => [...p]); c.state = 'move'; c.next = state; c.then = then; c.p.pose = 'walk'; }
function toCounter(c) {
  const pts = c.slot?.[0] === 's' ? [[c.p.root.position.x, 2.35], [0.2, 1.7], SPOT.counter] : [SPOT.out, SPOT.door, SPOT.inside, [0.4, 1.4], SPOT.counter];
  c.slot = 'counter'; go(c, pts, 'counter', () => { c.p.root.rotation.y = Math.PI / 2; c.p.pose = 'stand'; c.p.gesture = 1.4; });
}
function toSeat(c, i) {
  const s = SPOT.seats[i]; c.slot = 'seat' + i;
  go(c, [SPOT.out, SPOT.door, [0, 2.4], [s[0], 2.4], [s[0], 3.1]], 'seat', () => { c.p.root.position.z = 3.12; c.p.root.rotation.y = Math.PI; c.p.pose = 'sit'; });
}
/** Installe le client au poste i (0 : celui du joueur). */
export function toChair(c, post = 0) {
  const [x, z] = STATIONS[post], pre = c.slot?.startsWith('seat') ? [[c.p.root.position.x, 2.4], [0, 1.6]] : []; c.slot = 'chair'; c.post = post;
  go(c, [...pre, ...stationPath(post)], 'chair', () => { c.p.root.position.set(x, 0, z - 0.03); c.p.root.rotation.y = 0; c.p.pose = 'lie'; });
}
export function leave(c, happy) {
  const { x, z } = c.p.root.position, from = c.slot; c.slot = null; c.happy = happy;
  const inDoor = [[0, 2.3], [0, 3.4], [0, 5.4]], side = Math.random() < 0.5 ? -15 : 15;
  const pre = from === 'ask' ? [[0.4, 1.4]] : from === 'chair' ? [...stationPath(c.post).slice(0, -1).reverse(), [0, 1.4]] : from === 'counter' ? [[0.4, 1.4]] : z > 2.6 && x < -1 ? [[x, 2.4]] : [];
  if (from === 'chair') c.p.root.position.z = STATIONS[c.post][1] + 1.05;
  go(c, z > 4 ? [[side, 6]] : [...pre, ...inDoor, [side, 6]], 'gone');
}
/** Après la séance, le client patiente près du rayon et demande un article. */
export function toAsk(c, w) {
  const taken = clients.filter(q => q.slot === 'ask').map(q => q.askAt), i = [0, 1, 2].find(n => !taken.includes(n)) ?? 0, pre = c.post ? [[0, -1.2]] : []; c.askAt = i; c.wish = w; c.wait = 1; c.p.root.position.z = STATIONS[c.post][1] + 1.05; c.slot = 'ask';
  go(c, [...stationPath(c.post).slice(0, -1).reverse(), ...pre, [1.35 - i * 0.75, -0.75 + i * 0.2]], 'ask', () => { c.p.root.rotation.y = Math.PI * 0.3; c.p.pose = 'stand'; c.p.gesture = 1.4; hooks.asks?.(c); });
}
export const asking = () => clients.filter(c => c.state === 'ask');
/** Satisfaction de 0 à 1 selon la note, l'exigence, le prix et l'attente ; règle la fidélité. */
export function judge(c, r, price) {
  if (c.order.kind === 'pierce') return { sat: 0.9, news: '' };
  const o = c.order, want = [0.6, 0.74, 0.84][o.exig], deal = o.price ? clamp(1 - price / o.price, -0.3, 0.3) : 0.2, sat = clamp(0.6 + (r.total - want) * 1.7 + deal * 0.35 + (c.patience - 0.5) * 0.1), reg = c.reg; let news = '';
  if (sat > 0.62) {
    if (reg) { reg.visits++; reg.sat = (reg.sat + sat) / 2; reg.done.push(o.design.id); reg.last = S.day; news = `${c.name} reviendra.`; }
    else if (Math.random() < sat * 0.42) { S.regulars.unshift({ look: { ...c.p.look, ink: [o.design.id, 'foreL'] }, name: c.name, style: o.design.style, visits: 1, sat, done: [o.design.id], last: S.day }); S.regulars.length = Math.min(S.regulars.length, 24); news = `${c.name} devient un visage familier.`; }
    if (sat > 0.8) { S.buzz = Math.min(6, S.buzz + 1); news = `${c.name} parle de toi autour de soi.`; }
  } else if (reg && sat < 0.4) { S.regulars.splice(S.regulars.indexOf(reg), 1); news = `${c.name} ne reviendra plus.`; }
  return { sat, news };
}

function spawn(walker) {
  const free = S.regulars.filter(r => r.last < S.day && !clients.some(c => c.reg === r)), reg = !walker && free.length && Math.random() < 0.42 ? pick(free) : null, rec = !reg && S.buzz > 0 && Math.random() < 0.4, back = !walker && !reg && Math.random() < 0.5 ? S.redo.find(r => r.day < S.day) : null; if (back) S.redo.splice(S.redo.indexOf(back), 1);
  const p = makePerson(back ? back.look : reg ? reg.look : randomLook()), side = Math.random() < 0.5 ? -1 : 1;
  p.root.position.set(16 * side, 0, 5.5 + Math.random() * 1.2); scene.add(p.root);
  const c = { p, name: p.name, slot: null, post: 0, reg, speed: 1.25 + Math.random() * 0.3, patience: 1, path: [] };
  if (walker) { c.state = 'move'; c.next = 'gone'; p.pose = 'walk'; c.path = [[-16 * side, p.root.position.z]]; walkers.push(c); return; }
  const q = Math.random(); c.order = back ? redoOrder(back) : !reg && S.total + S.today.tattoos > 0 && q < 0.2 ? pierceOrder(p) : !reg && S.total > 0 && q < 0.32 ? shopOrder() : newOrder(reg, rec, p.look.g === 'm'); clients.push(c);
  const seat = [0, 1, 2].find(i => !at('seat' + i));
  if (!at('counter') && seat === 0) toCounter(c); else toSeat(c, seat);
}
function remove(list, c) { scene.remove(c.p.root); c.p.dispose(); list.splice(list.indexOf(c), 1); }
export function clearClients() { for (const c of [...clients]) remove(clients, c); staff.forEach(s => { s.job = null; }); spawnT = 3; }

/* ---------- Équipe ---------- */
export function candidates() {
  if (!S.cands.length || S.cands[0].day !== S.day) S.cands = Array.from({ length: 3 }, () => { const skill = clamp(0.5 + Math.random() * 0.26 + S.rep / 500, 0.5, 0.92), look = randomLook({ top: pick(['tank', 'tee', 'shirt']) }); return { day: S.day, name: look.name, look, skill, style: pick(Object.keys(STYLES)), wage: Math.round((25 + skill * skill * 95) / 5) * 5 }; });
  return S.cands;
}
export function syncStaff() {
  for (const s of [...staff]) if (!S.team.includes(s.t)) { scene.remove(s.p.root); s.p.dispose(); staff.splice(staff.indexOf(s), 1); }
  for (const t of S.team) if (!staff.some(s => s.t === t)) { const p = makePerson(t.look), [x, z] = STATIONS[t.post]; p.root.position.set(x + 1.02, 0, z + 0.2); p.root.rotation.y = -Math.PI / 2; p.pose = 'sit'; scene.add(p.root); staff.push({ t, p, job: null, time: 0 }); }
}
export function hire(k) {
  const used = S.team.map(t => t.post), post = [1, 2, 3, 4].slice(0, ROOMS[S.room].posts).find(i => !used.includes(i)); if (!post) return false;
  const [t] = S.cands.splice(k, 1); S.team.push({ ...t, post }); return true;
}
export const freeStaff = () => staff.find(s => !s.job);
export function assign(c, s, price) { s.job = c; s.time = 0; s.price = price; toChair(c, s.t.post); }
function updateStaff(dt) {
  for (const s of staff) {
    const c = s.job; s.p.pose = c?.state === 'chair' ? 'work' : 'sit'; s.p.update(dt);
    if (!c) { const w = clients.filter(q => q.state === 'seat' && q.sit > 5 && !q.reg && q.order.kind !== 'shop')[0], o = w?.order; if (w && !o.redo && !lacks(o, S.stock).length) { useUp(o, S.stock); assign(w, s, o.price); hooks.staffStart?.(); } continue; }
    if (c.state !== 'chair') continue;
    s.time += dt / (22 + c.order.design.diff * 6); if (s.time < 1) continue;
    const bonus = s.t.style === c.order.design.style ? 0.1 : 0, total = clamp(s.t.skill + 0.1 + bonus - c.order.design.diff * 0.025 + (Math.random() - 0.5) * 0.18, 0.2, 0.98); s.job = null; s.t.skill = Math.min(0.95, s.t.skill + 0.004);
    hooks.staffDone(s, c, { total, stars: total >= 0.92 ? 5 : total >= 0.82 ? 4 : total >= 0.66 ? 3 : total >= 0.42 ? 2 : 1 }, Math.round(s.price * (total < 0.42 ? 0.3 : 0.55))); leave(c, total > 0.6);
  }
}

function step(c, dt) {
  const r = c.p.root;
  if (c.state === 'move') {
    const t = c.path[0], dx = t[0] - r.position.x, dz = t[1] - r.position.z, d = Math.hypot(dx, dz), s = c.speed * dt;
    if (d <= s) {
      r.position.x = t[0]; r.position.z = t[1]; c.path.shift();
      if (!c.path.length) { c.state = c.next; c.then?.(); c.then = null; if (c.state === 'counter') sfx('tap'); }
    } else {
      r.position.x += (dx / d) * s; r.position.z += (dz / d) * s;
      let a = Math.atan2(dx, dz) - r.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); r.rotation.y += a * Math.min(1, dt * 9);
      if (!c.rang && c.order && r.position.z < 4.6) { c.rang = true; sfx('bell'); }
    }
  }
  c.p.update(dt);
}

/** Le temps passé à tatouer compte aussi pour ceux qui attendent. */
export function elapse(sec) { for (const c of clients) if (c.state === 'counter' || c.state === 'seat') c.patience -= sec * drain(c) * 0.75 / (1 + ambiance() / 60); for (const s of staff) if (s.job?.state === 'chair') s.time += sec / (22 + s.job.order.design.diff * 6); }
const drain = c => (c.state === 'counter' ? 1 : 0.6) * (c.reg ? 0.7 : 1) / (S.gear.plante ? 170 : 115) / (1 + ambiance() / 60);
export function updateClients(dt, open) {
  walkT -= dt;
  if (walkT <= 0 && walkers.length < 4) { spawn(true); walkT = 4 + Math.random() * 9; }
  if (open) {
    spawnT -= dt * (S.gear.neon ? 1.3 : 1) * (1 + S.room * 0.35 + S.buzz * 0.05) / (1 + S.shame * 0.16);
    if (spawnT <= 0) { spawnT = (33 - S.rep * 0.18) * (0.6 + Math.random() * 0.8); if ([0, 1, 2].some(i => !at('seat' + i))) spawn(false); }
  }
  if (!at('counter')) { const c = clients.filter(q => q.state === 'seat').sort((a, b) => a.patience - b.patience)[0]; if (c) toCounter(c); }
  for (const c of [...clients]) {
    step(c, dt); if (c.state === 'seat') c.sit = (c.sit ?? 0) + dt;
    if (c.state === 'counter' || c.state === 'seat') {
      c.patience -= dt * drain(c);
      if (c.patience <= 0) { addRep(-3); S.today.lost++; hooks.lost(c); leave(c, false); }
    }
    if (c.state === 'ask' && (c.wait -= dt / 75) <= 0) { hooks.unserved?.(c); leave(c, false); }
    if (c.state === 'gone') remove(clients, c);
  }
  for (const c of [...walkers]) { step(c, dt); if (c.state === 'gone') remove(walkers, c); }
  updateStaff(dt);
}
/** Position de la bulle au-dessus de la tête. */
export function headPos(c, v = new THREE.Vector3()) { v = c.p.head.getWorldPosition(v); v.y += 0.36; return v; }
