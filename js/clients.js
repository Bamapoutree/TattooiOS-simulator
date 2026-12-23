// Passants et clients : arrivée, attente, commande, fauteuil, départ.
import * as THREE from 'three';
import { makePerson } from './people.js';
import { scene, SPOT } from './world.js';
import { DESIGNS, SIZES, SPOTS } from './designs.js';
import { S, addRep } from './state.js';
import { sfx } from './audio.js';

export const clients = [];
const walkers = [];
const pick = a => a[(Math.random() * a.length) | 0];
const PHRASES = ['Salut ! Je voudrais ce motif.', 'Bonjour, tu peux me faire ça ?', 'J\'en rêve depuis des mois.', 'C\'est mon tout premier tatouage !', 'On m\'a recommandé ton salon.', 'Un cadeau que je me fais.'];
let spawnT = 3, walkT = 0;
export const hooks = { lost: () => {} };

function newOrder() {
  const pool = DESIGNS.filter(d => d.level <= S.level);
  const design = Math.random() < 0.5 ? pick(pool.slice(-4)) : pick(pool), size = pick(SIZES), spot = pick(SPOTS);
  return { design, size, spot, price: Math.round((design.price * size.price * (1 + S.level * 0.03)) / 5) * 5, phrase: pick(PHRASES) };
}
const at = s => clients.find(c => c.slot === s);
export const atCounter = () => clients.find(c => c.state === 'counter');
export const inChair = () => clients.find(c => c.state === 'chair');
export const chairBusy = () => clients.some(c => c.slot === 'chair');

function go(c, pts, state, then) { c.path = pts.map(p => [...p]); c.state = 'move'; c.next = state; c.then = then; c.p.pose = 'walk'; }
function toCounter(c) {
  const pts = c.slot?.[0] === 's' ? [[c.p.root.position.x, 2.35], [0.2, 1.7], SPOT.counter] : [SPOT.out, SPOT.door, SPOT.inside, [0.4, 1.4], SPOT.counter];
  c.slot = 'counter'; go(c, pts, 'counter', () => { c.p.root.rotation.y = Math.PI / 2; c.p.pose = 'stand'; });
}
function toSeat(c, i) {
  const s = SPOT.seats[i]; c.slot = 'seat' + i;
  go(c, [SPOT.out, SPOT.door, [0, 2.4], [s[0], 2.4], [s[0], 3.1]], 'seat', () => { c.p.root.rotation.y = Math.PI; c.p.pose = 'sit'; });
}
export function toChair(c) {
  c.slot = 'chair';
  go(c, [[0.5, 0.4], [-1.2, -0.3], [-2.75, -0.45], [-3.1, -0.9]], 'chair', () => { c.p.root.position.set(-3.1, 0, -1.78); c.p.root.rotation.y = 0; c.p.pose = 'lie'; });
}
export function leave(c, happy) {
  const x = c.p.root.position.x, z = c.p.root.position.z, from = c.slot; c.slot = null; c.happy = happy;
  const inDoor = [[0, 2.3], [0, 3.4], [0, 5.4]], side = Math.random() < 0.5 ? -15 : 15;
  const pre = from === 'chair' ? [[-3.1, -0.5], [-1.2, -0.3], [0, 1]] : from === 'counter' ? [[0.4, 1.4]] : z > 2.6 && x < -1 ? [[x, 2.4]] : [];
  if (from === 'chair') c.p.root.position.z = -0.7;
  go(c, z > 4 ? [[side, 6]] : [...pre, ...inDoor, [side, 6]], 'gone');
}
function spawn(walker) {
  const p = makePerson(), side = Math.random() < 0.5 ? -1 : 1;
  p.root.position.set(16 * side, 0, 5.5 + Math.random() * 1.5); scene.add(p.root);
  const c = { p, name: p.name, slot: null, speed: 1.25 + Math.random() * 0.3, patience: 1, path: [], mood: 0 };
  if (walker) { c.state = 'move'; c.next = 'gone'; p.pose = 'walk'; c.path = [[-16 * side, p.root.position.z]]; walkers.push(c); return; }
  c.order = newOrder(); clients.push(c);
  const seat = [0, 1, 2].find(i => !at('seat' + i));
  if (!at('counter') && seat === 0) toCounter(c); else toSeat(c, seat);
}
function remove(list, c) { scene.remove(c.p.root); c.p.dispose(); list.splice(list.indexOf(c), 1); }
export function clearClients() { for (const c of [...clients]) remove(clients, c); spawnT = 3; }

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

export function updateClients(dt, open) {
  walkT -= dt;
  if (walkT <= 0 && walkers.length < 4) { spawn(true); walkT = 4 + Math.random() * 9; }
  if (open) {
    spawnT -= dt * (S.gear.neon ? 1.3 : 1);
    if (spawnT <= 0) { spawnT = (30 - S.rep * 0.16) * (0.6 + Math.random() * 0.8); if ([0, 1, 2].some(i => !at('seat' + i))) spawn(false); }
  }
  if (!at('counter')) { const c = clients.filter(q => q.state === 'seat').sort((a, b) => a.patience - b.patience)[0]; if (c) toCounter(c); }
  for (const c of [...clients]) {
    step(c, dt);
    if (c.state === 'counter' || c.state === 'seat') {
      c.patience -= dt / (S.gear.plante ? 170 : 115) * (c.state === 'counter' ? 1 : 0.6);
      if (c.patience <= 0) { addRep(-3); S.today.lost++; hooks.lost(c); leave(c, false); }
    }
    if (c.state === 'gone') remove(clients, c);
  }
  for (const c of [...walkers]) { step(c, dt); if (c.state === 'gone') remove(walkers, c); }
}
/** Position de la bulle au-dessus de la tête. */
export function headPos(c, v = new THREE.Vector3()) { return c.p.head.getWorldPosition(v).add(new THREE.Vector3(0, 0.48, 0)); }
