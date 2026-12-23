// Boucle principale : joueur, interactions, journée, passage au tatouage.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import * as World from './world.js';
import * as C from './clients.js';
import * as UI from './ui.js';
import { Session, tScene, tCam } from './tattoo.js';
import { thumb } from './designs.js';
import { S, load, save, reset, PRODUCTS, OPEN_MIN, CLOSE_MIN, earn, addXP, addRep, rent, euro } from './state.js';
import { unlock, sfx, machine } from './audio.js';

const { $, toast } = UI, { scene, colliders, SPOT, W } = World;
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
const cam = new THREE.PerspectiveCamera(66, 1, 0.05, 90); cam.rotation.order = 'YXZ'; scene.add(cam);
{
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env; scene.environmentIntensity = 0.42; tScene.environment = env; tScene.environmentIntensity = 0.45;
}

const G = { mode: 'title', open: false, session: null, client: null, target: null, carry: null, deliveries: [], boxes: [] };
const me = { x: 0.2, z: 1.9, yaw: 0.35, pitch: -0.06, vx: 0, vz: 0, bob: 0 };
let vw = 1, vh = 1;
function resize() {
  vw = innerWidth; vh = innerHeight; renderer.setSize(vw, vh, false);
  for (const c of [cam, tCam]) { c.aspect = vw / vh; c.updateProjectionMatrix(); }
  cam.fov = vw > vh ? 62 : 78; cam.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- Cartons ---------- */
function addBox(kind) { const m = World.makeBox(kind), i = G.boxes.length; m.position.set(SPOT.drop[0] + (i % 3) * 0.55, Math.floor(i / 3) * 0.37, SPOT.drop[1]); m.rotation.y = (Math.random() - 0.5) * 0.3; scene.add(m); G.boxes.push({ kind, m }); }
function syncBoxes() { S.boxes = [...G.boxes.map(b => b.kind), ...G.deliveries.map(d => d.kind), ...(G.carry ? [G.carry.kind] : [])]; save(); }
function pickBox(b) { G.boxes.splice(G.boxes.indexOf(b), 1); G.carry = b; scene.remove(b.m); cam.add(b.m); b.m.position.set(0, -0.62, -0.78); b.m.rotation.set(0.1, 0, 0); sfx('tap'); }
function shelve(shelf) {
  const p = PRODUCTS[G.carry.kind]; if (p.shelf !== shelf) return toast(p.shelf === 'stock' ? 'Ce carton va dans la réserve.' : 'Les crèmes vont au rayon Soins.');
  S.stock[G.carry.kind] += p.qty; cam.remove(G.carry.m); G.carry = null; World.updateStock(); sfx('drop'); toast(`${p.name} : +${p.qty}`); syncBoxes();
}

/* ---------- Interactions ---------- */
const boxOf = (() => { const b = new THREE.Box3(); return (o, grow = 0) => b.setFromObject(o).expandByScalar(grow).clone(); })();
let fixed;
function targets() {
  fixed ??= { sign: boxOf(W.sign, 0.12), pc: boxOf(W.pc, 0.1), stock: boxOf(W.stock), vitrine: boxOf(W.vitrine), chair: boxOf(W.chair, 0.05) };
  const t = [], c = C.atCounter(), k = C.inChair();
  if (G.carry) { t.push([fixed.stock, 'Ranger ici', () => shelve('stock')], [fixed.vitrine, 'Ranger ici', () => shelve('vitrine')]); return t; }
  t.push([fixed.sign, G.open ? 'Fermer le salon' : 'Ouvrir le salon', toggleSign], [fixed.pc, 'Ordinateur', computer]);
  for (const b of G.boxes) t.push([boxOf(b.m, 0.08), 'Prendre', () => pickBox(b)]);
  if (c) t.push([boxOf(c.p.root, 0.1), 'Parler', () => talk(c)]);
  if (k) t.push([fixed.chair, 'Tatouer', () => startTattoo(k)]);
  return t;
}
const ray = new THREE.Ray(), hitP = new THREE.Vector3();
function findTarget(nx = 0, ny = 0, reach = 3.1) {
  const v = new THREE.Vector3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize(); ray.set(cam.position, v);
  let best = null, bd = reach;
  for (const t of targets()) { if (t[0].containsPoint(cam.position)) { best = t; break; } if (ray.intersectBox(t[0], hitP)) { const d = hitP.distanceTo(cam.position); if (d < bd) { bd = d; best = t; } } }
  return best;
}
function act(t = G.target) { if (G.mode === 'shop' && !UI.panelOpen() && t) { input.reset(); t[2](); } }

function toggleSign() {
  if (!G.open && S.clock >= CLOSE_MIN) return endDay();
  G.open = !G.open; World.setSign(G.open); sfx('bell');
  toast(G.open ? 'Le salon est ouvert !' : 'Le salon est fermé.');
  if (!G.open && S.clock >= CLOSE_MIN) endDay();
}
function computer() { UI.shopPanel('stock', { order: k => { G.deliveries.push({ kind: k, t: 6 }); syncBoxes(); toast('Commandé ! Livraison devant la porte.'); }, gear: World.updateGear }); }
function talk(c) {
  if (C.chairBusy()) return toast('Le fauteuil est déjà pris.');
  UI.orderPanel(c, {
    accept: (price, i) => {
      const p = [1, 0.94, 0.5, 0.22][i] + (i > 1 ? S.rep / 260 + (S.gear.affiches ? 0.1 : 0) : 0);
      if (Math.random() > p) { sfx('bad'); toast(`${c.name} trouve ça trop cher et s'en va.`); S.today.lost++; C.leave(c, false); return; }
      c.price = price; sfx('coin'); toast('Marché conclu ! Rejoins le fauteuil.'); C.toChair(c); S.tutoShop = Math.max(S.tutoShop, 2);
    },
    refuse: () => { toast(`${c.name} repart.`); C.leave(c, false); },
  });
}
function endDay() {
  G.mode = 'panel'; G.open = false; World.setSign(false); C.clearClients(); const r = rent(); S.money -= r;
  UI.dayPanel(r, () => {
    S.day++; S.clock = OPEN_MIN; S.today = { income: 0, spent: 0, tattoos: 0, stars: 0, lost: 0 };
    if (S.money < 40 && (!S.stock.aiguilles || !S.stock.noir)) { S.money += 120; toast('Ta tante te dépanne de 120 €.'); }
    save(); Object.assign(me, { x: 0.2, z: 1.9, yaw: 0.35, pitch: -0.06 }); G.mode = 'shop';
  });
}
C.hooks.lost = c => { sfx('bad'); toast(`${c.name} en a marre d'attendre.`); };

/* ---------- Séance de tatouage ---------- */
function startTattoo(c) {
  const colored = c.order.design.fills.length > 0;
  if (S.stock.aiguilles < 1 || S.stock.noir < 1 || (colored && S.stock.couleur < 1)) return toast('Il manque du matériel en réserve.');
  S.stock.aiguilles--; S.stock.noir--; if (colored) S.stock.couleur--;
  G.mode = 'fade'; G.client = c;
  UI.fade(() => {
    G.session = new Session(c.order, c.p.skinHex); G.mode = 'tattoo'; sure = false; T.pen = false; $('pedal').hidden = false; T.reset(); $('shop').hidden = true; $('tat').hidden = false;
    $('refImg').src = thumb(c.order.design); $('refName').textContent = c.order.design.name; $('refInfo').textContent = `${c.order.spot.name}, ${c.order.size.name.toLowerCase()}`;
    $('mFillBox').hidden = !colored; document.querySelector('[data-tool=fill]').hidden = !colored; $('done').textContent = 'Terminer';
    $('caps').innerHTML = G.session.colors.map(k => `<button data-c="${k}" style="background:${k}" aria-label="Encre"></button>`).join(''); setTool('line');
    if (!S.tutoTattoo) UI.tutoPanel(`<h2>Tatouer</h2><p><b>Au doigt :</b> pose un doigt sur la peau, l'aiguille apparaît au-dessus. Maintiens la <b>pédale</b> avec l'autre main pour piquer.</p><p><b>Au Pencil ou à la souris :</b> l'aiguille pique dès le contact.</p>
      <p>Suis le tracé violet en gardant la <b>vitesse dans le vert</b>. L'encre ne s'efface pas !</p><p>Si la douleur monte, lève l'aiguille, sinon le client sursaute. Le chiffon essuie les bavures d'encre. Deux doigts : zoomer et déplacer.</p>`, () => { S.tutoTattoo = 1; save(); });
  });
}
function setTool(t) { G.session.tool = t; G.session.last = null; document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); $('caps').hidden = t !== 'fill'; drawCaps(); }
function drawCaps() { document.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === G.session.color)); }
document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('pointerdown', () => { sfx('tap'); setTool(b.dataset.tool); }));
$('caps').addEventListener('pointerdown', e => { const c = e.target.dataset.c; if (c) { G.session.color = c; drawCaps(); sfx('tap'); } });
$('zIn').addEventListener('pointerdown', () => G.session.setZoom(G.session.zoom * 1.25)); $('zOut').addEventListener('pointerdown', () => G.session.setZoom(G.session.zoom / 1.25));
let sure = false;
$('done').addEventListener('click', () => {
  const s = G.session; if (!s || G.mode !== 'tattoo') return;
  if (!sure && (s.cover < 0.85 || s.fillCover < 0.8)) { sure = true; $('done').textContent = 'Pas fini, sûr ?'; setTimeout(() => { sure = false; $('done').textContent = 'Terminer'; }, 2500); return; }
  finishTattoo();
});
function finishTattoo() {
  const s = G.session, c = G.client, r = s.score(), { photo, ink } = s.finish(); G.mode = 'panel';
  const pay = r.stars > 1 ? c.price : Math.round(c.price * 0.5), tip = Math.round(c.price * [0, 0, 0, 0.05, 0.15, 0.3][r.stars] * (S.gear.tapis ? 1.1 : 1));
  sfx(r.stars > 3 ? 'level' : r.stars > 1 ? 'coin' : 'bad');
  UI.resultPanel(c, r, photo.toDataURL('image/jpeg', 0.85), pay, tip, () => {
    earn(pay + tip); addRep([0, -7, -2, 1, 3, 5][r.stars]); S.today.tattoos++; S.today.stars += r.stars; S.total++; S.best[c.order.design.id] = Math.max(S.best[c.order.design.id] ?? 0, r.stars);
    S.clock = Math.min(CLOSE_MIN, S.clock + 35 + c.order.size.k * 25);
    const small = document.createElement('canvas'); small.width = small.height = 160; small.getContext('2d').drawImage(photo, 0, 0, 160, 160); S.album.unshift({ img: small.toDataURL('image/jpeg', 0.8), who: c.name, stars: r.stars }); S.album.length = Math.min(S.album.length, 18);
    UI.fade(() => {
      $('tat').hidden = true; $('shop').hidden = false; G.session = null; G.client = null; G.mode = 'shop'; c.p.wearTattoo(ink);
      if (S.stock.creme > 0 && r.stars > 1) { S.stock.creme--; earn(PRODUCTS.creme.sell); setTimeout(() => toast(`${c.name} achète une crème : +${euro(PRODUCTS.creme.sell)}`), 1400); }
      C.leave(c, r.stars > 2); World.updateStock(); World.updateLight(); if (addXP(Math.round((12 + r.stars * 9) * (1 + c.order.design.level * 0.25)))) { sfx('level'); toast(`Niveau ${S.level} ! De nouveaux motifs peuvent être demandés.`); } save();
    });
  });
}

/* ---------- Entrées : salon ---------- */
const keys = {};
const input = {
  move: null, look: null, jx: 0, jy: 0,
  reset() { this.move = this.look = null; this.jx = this.jy = 0; $('stick').firstElementChild.style.transform = ''; for (const k in keys) keys[k] = false; },
  down(e) {
    const st = $('stick').getBoundingClientRect(), touch = e.pointerType !== 'mouse';
    if (touch && !this.move && Math.hypot(e.clientX - st.x - st.width / 2, e.clientY - st.y - st.height / 2) < st.width) { this.move = { id: e.pointerId, x: st.x + st.width / 2, y: st.y + st.height / 2, r: st.width / 2 }; this.stick(e); }
    else if (!this.look) this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, t: performance.now() };
  },
  stick(e) { const m = this.move, dx = (e.clientX - m.x) / m.r, dy = (e.clientY - m.y) / m.r, l = Math.max(1, Math.hypot(dx, dy)); this.jx = dx / l; this.jy = dy / l; $('stick').firstElementChild.style.transform = `translate(${this.jx * m.r * 0.7}px,${this.jy * m.r * 0.7}px)`; },
  drag(e) {
    if (this.move?.id === e.pointerId) this.stick(e);
    else if (this.look?.id === e.pointerId) { const l = this.look, dx = e.clientX - l.x, dy = e.clientY - l.y; l.x = e.clientX; l.y = e.clientY; l.d += Math.hypot(dx, dy); me.yaw -= dx * 0.0042 * S.opts.look; me.pitch = Math.max(-1.2, Math.min(1.1, me.pitch - dy * 0.0036 * S.opts.look)); }
  },
  up(e) {
    if (this.move?.id === e.pointerId) { this.move = null; this.jx = this.jy = 0; $('stick').firstElementChild.style.transform = ''; }
    else if (this.look?.id === e.pointerId) { const l = this.look; this.look = null; if (l.d < 9 && performance.now() - l.t < 350 && e.type === 'pointerup') act(findTarget((e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2)); }
  },
};

/* ---------- Entrées : tatouage ---------- */
const T = {
  pts: new Map(), main: null, pen: false, penId: null, pedal: false, sm: null, lastT: 0, pLo: 1, pHi: 0, pinch: null,
  reset() { this.pts.clear(); this.main = this.penId = null; this.pedal = false; this.sm = null; this.pinch = null; $('pedal').classList.remove('on'); G.session?.move(null); },
  down(e) {
    if (e.pointerType === 'pen') { if (!this.pen) { this.pen = true; $('pedal').hidden = true; } this.pts.clear(); this.main = this.penId = e.pointerId; this.sm = null; this.feed(e, true); return; }
    if (this.penId !== null) return; // paume posée pendant le tracé
    this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (this.pts.size === 2) { this.main = null; G.session.move(null); this.pinch = null; return; }
    if (this.pts.size === 1 && !this.pen) { this.main = e.pointerId; this.sm = null; this.feed(e, true); }
  },
  drag(e) {
    const p = this.pts.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (this.pts.size === 2 && this.main === null) return this.zoom();
    if (e.pointerId === this.main) { const l = e.getCoalescedEvents?.() ?? []; for (const q of l.length ? l : [e]) this.feed(q); }
    else if (this.main === null && !this.pts.size && e.pointerType !== 'touch') this.hover(e);
  },
  up(e) { if (e.pointerId === this.penId) this.penId = null; this.pts.delete(e.pointerId); if (this.pts.size < 2) this.pinch = null; if (e.pointerId === this.main) { this.main = null; this.sm = null; G.session?.move(null); } },
  zoom() {
    const [a, b] = [...this.pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, s = G.session;
    if (this.pinch) { s.setZoom((s.zoom * d) / this.pinch.d); const u = 1.2 / s.zoom / vh; s.pan(-(x - this.pinch.x) * u, -(y - this.pinch.y) * u); }
    this.pinch = { d, x, y };
  },
  hover(e) { const p = G.session.locate(e.clientX, e.clientY, vw, vh); G.session.move(p, false, null, 0); },
  /** Un échantillon de pointeur. La position est lissée si l'option est active. */
  feed(e, first) {
    const s = G.session, touch = e.pointerType === 'touch', now = e.timeStamp, dt = first ? 0 : Math.min(0.1, Math.max(0.001, (now - this.lastT) / 1000)); if (!first && now <= this.lastT) return; this.lastT = now;
    const ty = e.clientY - (touch && S.opts.offset && s.tool !== 'wipe' ? 78 : 0), k = S.opts.smooth && !first && this.sm ? 1 - Math.exp(-dt * (touch ? 22 : 38)) : 1;
    this.sm = this.sm ? { x: this.sm.x + (e.clientX - this.sm.x) * k, y: this.sm.y + (ty - this.sm.y) * k } : { x: e.clientX, y: ty };
    let depth = null;
    if (e.pointerType === 'pen' && e.pressure > 0) { this.pLo = Math.min(this.pLo, e.pressure); this.pHi = Math.max(this.pHi, e.pressure); if (this.pHi - this.pLo > 0.06) depth = e.pressure; }
    s.move(s.locate(this.sm.x, this.sm.y, vw, vh), this.active(touch), depth, dt); this.moved = performance.now(); this.touch = touch;
  },
  active(touch) { return G.session.tool === 'wipe' || !touch || this.pedal; },
  /** Doigt immobile : la machine continue de piquer sur place. */
  idle(dt) {
    const s = G.session; if (this.main === null || !this.sm || performance.now() - this.moved < 45) return;
    s.move(s.locate(this.sm.x, this.sm.y, vw, vh), this.active(this.touch), null, dt);
  },
};
const ped = v => e => { e.preventDefault(); T.pedal = v; $('pedal').classList.toggle('on', v); };
$('pedal').addEventListener('pointerdown', e => { $('pedal').setPointerCapture(e.pointerId); ped(true)(e); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('pedal').addEventListener(n, ped(false));

const route = () => (UI.panelOpen() ? null : G.mode === 'shop' ? input : G.mode === 'tattoo' ? T : null);
canvas.addEventListener('pointerdown', e => { unlock(); try { canvas.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } route()?.down(e); });
canvas.addEventListener('pointermove', e => route()?.drag(e));
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { input.up(e); T.up(e); });
document.addEventListener('pointerdown', unlock, true); document.addEventListener('pointerup', unlock, true);
for (const n of ['touchstart', 'touchmove', 'touchend']) canvas.addEventListener(n, e => e.preventDefault(), { passive: false });
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); if (G.mode === 'tattoo') G.session.setZoom(G.session.zoom * Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
addEventListener('keydown', e => { if (!UI.panelOpen()) { keys[e.code] = true; if (e.code === 'KeyE' && !e.repeat) act(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { input.reset(); if (G.session) T.reset(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { machine(false); save(); } });
$('act').addEventListener('pointerdown', e => { e.preventDefault(); act(); });
$('menu').addEventListener('click', () => { input.reset(); UI.optionsPanel(title); });

/* ---------- Joueur ---------- */
function walk(dt) {
  const k = (a, b) => (keys[a] || keys[b] ? 1 : 0);
  const sx = input.jx + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), sz = input.jy + k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'), l = Math.max(1, Math.hypot(sx, sz)), sp = 2.9;
  const c = Math.cos(me.yaw), s = Math.sin(me.yaw), tx = ((sx * c + sz * s) / l) * sp, tz = ((-sx * s + sz * c) / l) * sp, e = Math.min(1, dt * 12);
  me.vx += (tx - me.vx) * e; me.vz += (tz - me.vz) * e;
  const R = 0.27, free = (x, z) => x > -7.5 && x < 7.5 && z > -4 + R && z < 7.7 && (z > 4 || Math.abs(x) < 5 - R) && !colliders.some(b => x > b.x0 - R && x < b.x1 + R && z > b.z0 - R && z < b.z1 + R);
  if (free(me.x + me.vx * dt, me.z)) me.x += me.vx * dt; else me.vx = 0;
  if (free(me.x, me.z + me.vz * dt)) me.z += me.vz * dt; else me.vz = 0;
  me.bob += Math.hypot(me.vx, me.vz) * dt * 4.2;
  cam.position.set(me.x, 1.58 + Math.sin(me.bob) * 0.018, me.z); cam.rotation.set(me.pitch, me.yaw, 0); cam.updateMatrixWorld();
}
function goal() {
  const c = C.atCounter();
  if (G.carry) return `Range le carton : ${PRODUCTS[G.carry.kind].shelf === 'stock' ? 'réserve, au fond à droite' : 'rayon Soins, mur de droite'}`;
  if (C.inChair()) return `${C.inChair().name} t'attend au fauteuil`;
  if (S.clock >= CLOSE_MIN) return 'Il est 19 h : ferme avec le panneau de la porte';
  if (G.boxes.length) return 'Une livraison t\'attend devant la porte';
  if (!G.open) return 'Ouvre le salon avec le panneau à droite de la porte';
  if (S.stock.aiguilles < 1 || S.stock.noir < 1) return 'Réserve vide : commande sur l\'ordinateur';
  if (c && !C.chairBusy()) return `${c.name} attend au comptoir`;
  return S.total < 1 ? 'Un client va bientôt arriver' : '';
}

/* ---------- Bulles d'attente ---------- */
const bubbles = new Map();
function drawBubbles(show) {
  for (const [c, b] of bubbles) if (!show || !C.clients.includes(c) || !['counter', 'seat', 'chair'].includes(c.state)) { scene.remove(b.s); b.s.material.map.dispose(); b.s.material.dispose(); bubbles.delete(c); }
  if (!show) return;
  for (const c of C.clients) {
    if (!['counter', 'seat', 'chair'].includes(c.state)) continue;
    let b = bubbles.get(c);
    if (!b) { const v = document.createElement('canvas'); v.width = v.height = 160; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(v), depthTest: true, toneMapped: false })); s.material.map.colorSpace = THREE.SRGBColorSpace; s.scale.setScalar(0.36); s.center.set(0.5, 0); scene.add(s); b = { s, v, p: -1, img: new Image() }; b.img.src = thumb(c.order.design); b.img.onload = () => { b.p = -1; }; bubbles.set(c, b); }
    const q = c.state === 'chair' ? 2 : Math.ceil(c.patience * 24);
    if (q !== b.p || b.st !== c.state) {
      b.p = q; b.st = c.state; const x = b.v.getContext('2d'); x.clearRect(0, 0, 160, 160); x.fillStyle = '#fff6e5'; x.beginPath(); x.moveTo(62, 130); x.lineTo(80, 158); x.lineTo(98, 130); x.fill(); x.beginPath(); x.arc(80, 72, 66, 0, 7); x.fill();
      x.lineWidth = 10; x.strokeStyle = c.state === 'chair' ? '#ffc93c' : c.patience > 0.5 ? '#3a9d76' : c.patience > 0.25 ? '#ffb02e' : '#ff5a5f'; x.beginPath(); x.arc(80, 72, 62, -Math.PI / 2, -Math.PI / 2 + (c.state === 'chair' ? 1 : c.patience) * Math.PI * 2); x.stroke(); if (b.img.complete) x.drawImage(b.img, 36, 28, 88, 88); b.s.material.map.needsUpdate = true;
    }
    C.headPos(c, b.s.position); b.s.position.y -= 0.12;
  }
}

/* ---------- Boucle ---------- */
let doorA = 0, titleT = 0;
function updateShop(dt) {
  const paused = UI.panelOpen();
  if (!paused) {
    walk(dt);
    if (S.clock < CLOSE_MIN && G.open) { S.clock = Math.min(CLOSE_MIN, S.clock + dt * 1.35); if (S.clock >= CLOSE_MIN) { sfx('bell'); toast('19 h : les derniers clients, puis on ferme.'); } }
    C.updateClients(dt, G.open && S.clock < CLOSE_MIN - 20);
    for (const d of [...G.deliveries]) { d.t -= dt; if (d.t <= 0) { G.deliveries.splice(G.deliveries.indexOf(d), 1); addBox(d.kind); sfx('drop'); toast('Livraison devant la porte !'); } }
  }
  const near = Math.hypot(me.x, me.z - 4) < 1.7 || C.clients.some(c => c.state === 'move' && Math.hypot(c.p.root.position.x, c.p.root.position.z - 4) < 1.6);
  doorA += ((near ? 1.45 : 0) - doorA) * Math.min(1, dt * 6); W.door.rotation.y = doorA;
  G.target = paused ? null : findTarget(); $('act').hidden = !G.target; if (G.target && $('act').textContent !== G.target[1]) $('act').textContent = G.target[1];
  World.updateLight(); drawBubbles(true); UI.hud(goal());
}
function updateTattooHud() {
  const s = G.session, pc = v => `${Math.round(v * 100)} %`, put = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
  put('mPrec', s.st.n ? pc(s.precision) : '–'); put('mCov', pc(s.cover)); put('mFill', pc(s.fillCover)); $('mPain').style.width = pc(s.pain).replace(' ', '');
  const c = s.cfg(), hi = c.hi * [1, 1.2, 1.4][S.gear.machine], max = hi * 1.7; $('gOk').style.left = `${(c.lo / max) * 100}%`; $('gOk').style.width = `${((hi - c.lo) / max) * 100}%`; $('gNow').style.left = `${Math.min(98, (s.down ? s.speed / max : 0) * 100)}%`;
  $('gauge').style.visibility = s.tool === 'wipe' ? 'hidden' : ''; put('gMsg', s.jolt > 0 ? 'Le client a sursauté !' : s.down && s.warn ? s.warn : s.pain > 0.7 ? 'Fais une pause' : 'Vitesse');
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.tick?.(dt);
  if (G.mode === 'tattoo') {
    if (!UI.panelOpen()) T.idle(dt); G.session.update(dt); updateTattooHud(); renderer.render(tScene, tCam);
  } else if (G.mode === 'panel' && G.session) { G.session.update(dt); renderer.render(tScene, tCam); }
  else {
    if (G.mode === 'shop') updateShop(dt);
    else if (G.mode === 'title') { titleT += dt; const a = Math.sin(titleT * 0.12) * 0.5; cam.position.set(3.2 + Math.sin(a) * 0.7, 1.95, 3.1); cam.lookAt(-2.4, 0.9, -1.9); cam.updateMatrixWorld(); C.updateClients(dt, false); }
    renderer.render(scene, cam);
  }
}
function title() {
  G.mode = 'title'; $('shop').hidden = true; drawBubbles(false); save();
  UI.titlePanel(S.total > 0 || S.day > 1 || S.today.spent > 0, { play: begin, fresh: () => { for (const b of G.boxes) scene.remove(b.m); if (G.carry) cam.remove(G.carry.m); G.boxes = []; G.deliveries = []; G.carry = null; G.open = false; World.setSign(false); C.clearClients(); reset(); World.updateStock(); World.updateGear(); begin(); } });
}
function begin() {
  G.mode = 'shop'; $('shop').hidden = false;
  if (!S.tutoShop) UI.tutoPanel('<h2>Bienvenue chez Point d\'Encre</h2><p>Joystick à gauche pour marcher, glisse à droite pour regarder. Vise un objet puis touche le bouton jaune.</p><p>Ouvre le salon, accueille les clients au comptoir, fixe ton prix, puis tatoue-les au fauteuil. Commande ton matériel sur l\'ordinateur et range les cartons livrés.</p>', () => { S.tutoShop = 1; save(); });
}

load(); World.buildWorld(); for (const k of S.boxes) addBox(k); resize(); title(); $('boot').remove();
renderer.setAnimationLoop(frame);
if (location.hash === '#debug') window.game = { G, S, C, T, World, me, cam, startTattoo, finishTattoo, renderer, frame, endDay, UI };
if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.includes('claude')) navigator.serviceWorker.register('sw.js').catch(() => {});
