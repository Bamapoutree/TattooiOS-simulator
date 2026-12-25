// Boucle principale : joueur, interactions, journée, passage au tatouage.
import * as THREE from '../vendor/three.module.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { LITE } from './device.js';
import * as World from './world.js';
import * as C from './clients.js';
import * as UI from './ui.js';
import { Session, tScene, tCam } from './tattoo.js';
import { loadPeople } from './people.js';
import { initIcons, img, icon } from './icons.js';
import { Post } from './post.js';
import { thumb, NEEDLES } from './designs.js';
import { S, load, save, reset, PRODUCTS, OPEN_MIN, CLOSE_MIN, earn, addXP, addRep, charges, euro, payFor, progress, challenge, prize, lacks, useUp, unpack, aftermath, day0, ambiance, SUPPLIES } from './state.js';
import { unlock, sfx, machine } from './audio.js';

const { $, toast } = UI, { scene, colliders, SPOT, W } = World;
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
const post = new Post(renderer);
canvas.addEventListener('webglcontextlost', () => { if ($('boot') || performance.now() < 40000) { try { localStorage.setItem('pe-qualite', Math.min(2, LITE + 1)); } catch { /* stockage indisponible */ } } if (!$('boot')) save(); location.reload(); }); // iPadOS peut couper le rendu en arrière-plan
const cam = new THREE.PerspectiveCamera(66, 1, 0.05, 90); cam.rotation.order = 'YXZ'; scene.add(cam);
{
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env; scene.environmentIntensity = 0.32; tScene.environment = env; tScene.environmentIntensity = 0.35;
  await loadPeople(); initIcons(renderer, env);
}

const G = { mode: 'title', open: false, session: null, client: null, target: null, carry: null, hold: null, deliveries: [], boxes: [] };
const me = { x: 0.2, z: 1.9, yaw: 0.35, pitch: -0.06, vx: 0, vz: 0, bob: 0 };
let vw = 1, vh = 1;
let ratio = Math.min(devicePixelRatio || 1, [2, 1.5, 1][LITE]);
function resize() {
  vw = innerWidth; vh = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(vw, vh, false);
  for (const c of [cam, tCam]) { c.aspect = vw / vh; c.updateProjectionMatrix(); }
  cam.fov = vw > vh ? 62 : 78; cam.updateProjectionMatrix();
}
addEventListener('resize', resize);

/* ---------- Cartons ---------- */
function addBox(kind) { const m = World.makeBox(kind), i = G.boxes.length; m.position.set(SPOT.drop[0] + (i % 3) * 0.55, Math.floor(i / 3) * 0.37, SPOT.drop[1]); m.rotation.y = (Math.random() - 0.5) * 0.3; scene.add(m); G.boxes.push({ kind, m }); }
function syncBoxes() { S.boxes = [...G.boxes.map(b => b.kind), ...G.deliveries.map(d => d.kind), ...(G.carry ? [G.carry.kind] : [])]; save(); }
function pickBox(b) { G.boxes.splice(G.boxes.indexOf(b), 1); G.carry = b; scene.remove(b.m); cam.add(b.m); b.m.position.set(0, -0.62, -0.78); b.m.rotation.set(0.1, 0, 0); sfx('tap'); }
function shelve(shelf) {
  const p = PRODUCTS[G.carry.kind]; if (p.shelf !== shelf) return toast(p.shelf === 'stock' ? 'Ce carton va dans la réserve.' : 'Ce carton va au rayon Soins et bijoux.');
  unpack(G.carry.kind); cam.remove(G.carry.m); G.carry = null; World.updateStock(); sfx('drop'); toast(G.carryName = `${p.name} : +${p.qty}${p.short === 'COMPLET' ? ' de chaque' : ''}`); syncBoxes();
}
/* ---------- Panier : de la réserve à la desserte ---------- */
const load_ = () => Object.values(S.basket).reduce((a, b) => a + b, 0);
function drawBasket() { if (G.basket) { cam.remove(G.basket); G.basket = null; } if (!load_()) return; const m = G.basket = World.makeBasket(S.basket); m.position.set(0.05, -0.40, -0.74); m.rotation.set(0.32, 0, 0); cam.add(m); }
function take(k) {
  const p = PRODUCTS[k], room = p.cap - S.tray[k] - (S.basket[k] ?? 0), n = Math.min(room, S.stock[k]); if (n < 1) return toast(S.stock[k] ? `${p.name} : la desserte est déjà pleine.` : `${p.name} : plus rien en réserve, commande sur l'ordinateur.`);
  S.stock[k] -= n; S.basket[k] = (S.basket[k] ?? 0) + n; World.updateStock(); drawBasket(); sfx('drop'); toast(`${p.name} : ${n} dans le panier`); save();
}
function fillTray() {
  if (!load_()) { const low = SUPPLIES.filter(k => S.tray[k] < 1); return toast(low.length ? `Desserte vide en : ${low.map(k => PRODUCTS[k].name.toLowerCase()).join(', ')}. Va te servir dans la réserve.` : 'La desserte est prête. Va te servir dans la réserve pour la compléter.'); }
  let n = 0; for (const k in S.basket) { const q = Math.min(S.basket[k], PRODUCTS[k].cap - S.tray[k]); S.tray[k] += q; S.stock[k] += S.basket[k] - q; n += q; } S.basket = {}; drawBasket(); World.updateStock(); World.updateTray(); sfx('drop'); toast(`Desserte garnie : ${n} articles`); save();
}
/* ---------- Rayon : un article en main, puis au client ---------- */
function hold(k) { if (G.hold) { cam.remove(G.hold.m); G.hold = null; } if (!k) return; const m = World.makeHeld(k); m.scale.setScalar(k === 'creme' ? 1.5 : 1); m.position.set(0.16, -0.31, -0.62); m.rotation.set(0.25, -0.3, 0); cam.add(m); G.hold = { k, m }; }
function pickGood(k) { if (G.hold?.k === k) { hold(null); sfx('drop'); return toast('Reposé au rayon.'); } if (S.stock[k] < 1) return toast(`${PRODUCTS[k].name} : rayon vide, commande sur l'ordinateur.`); hold(k); sfx('tap'); toast(`${PRODUCTS[k].name} : en main`); }
/** Le client reçoit ce qu'il a demandé, au comptoir ou après sa séance. */
function serve(c) {
  const w = c.wish ?? c.order.wish, shop = c.state === 'counter';
  if (G.hold?.k !== w.k) { const out = S.stock[w.k] < 1; sfx('tap'); return UI.open(`<div class="who">${img(w.k)}<div><h2>${c.name}</h2><p>« Il me faudrait ${w.what}. »</p></div></div><p>${G.hold ? 'Ce n\'est pas ce que tu as en main. ' : ''}${out ? `Le rayon est vide : ${PRODUCTS[w.k].name.toLowerCase()} se commandent sur l'ordinateur.` : `Prends l'article au rayon <b>Soins et bijoux</b>, mur de droite, et rapporte-le.`}</p><div class="btns"><button class="btn" data-a="close">${out ? 'Un instant' : 'J\'y vais'}</button><button class="btn ghost" data-a="no">Désolé, pas aujourd'hui</button></div>`, { no: () => { UI.close(); addRep(-1); toast(`${c.name} repart les mains vides.`); C.leave(c, shop); } }); }
  const quick = shop ? c.patience > 0.5 : c.wait > 0.5, tip = quick ? Math.max(1, Math.round(w.price * 0.15 * (1 + ambiance() / 150))) : 0; S.stock[w.k]--; hold(null); earn(w.price + tip); S.today.tips += tip; S.today.sales = (S.today.sales ?? 0) + 1; addRep(quick ? 1.5 : 0.5); addXP(4); World.updateStock(); sfx('coin'); c.mood = 5; toast(`${c.name} prend ${w.what} : +${euro(w.price)}${tip ? ` et ${euro(tip)} de pourboire` : ''}`); C.leave(c, true); save();
}
C.hooks.asks = c => { sfx('bell'); toast(`${c.name} : « Je peux avoir ${c.wish.what} ? »`); };
C.hooks.unserved = c => { addRep(-1.5); sfx('bad'); toast(`${c.name} repart sans ${c.wish.what}.`); };
/** Après une séance : le client demande un article, ou s'en va. */
function after(c, happy, kinds) { if (happy && kinds.length && C.asking().length < 3) C.toAsk(c, C.wish(kinds[(Math.random() * kinds.length) | 0])); else C.leave(c, happy); }
/** Piercing : un seul geste, puis le bijou est en place. */
function pierce(c) {
  const o = c.order; if (lacks(o).length) return; useUp(o); World.updateTray(); input.reset(); sitDown(() => { sfx('ouch'); UI.fade(() => {
    c.p.pierce(o.design.look); const tip = Math.round(c.price * (0.08 + Math.random() * 0.1) * (S.gear.tapis ? 1.1 : 1)); earn(c.price + tip); S.today.tips += tip; S.today.pierced = (S.today.pierced ?? 0) + 1; addRep(1.5); S.clock = Math.min(CLOSE_MIN, S.clock + 15); C.elapse(8);
    G.mode = 'shop'; $('shop').hidden = false; sfx('coin'); toast(`${o.design.name} posé : +${euro(c.price)} et ${euro(tip)} de pourboire`); after(c, true, Math.random() < 0.65 ? ['creme', 'bijpierce', 'bijpierce'] : []); if (addXP(20)) { sfx('level'); toast(`Niveau ${S.level} ! Nouveaux motifs et un point de technique.`); } save();
  }); });
}

/* ---------- Interactions ---------- */
const boxOf = (() => { const b = new THREE.Box3(); return (o, grow = 0) => b.setFromObject(o).expandByScalar(grow).clone(); })();
let fixed; const shelfBox = (z, w) => new THREE.Box3(new THREE.Vector3(4.45, 0, z - w / 2), new THREE.Vector3(5, 2.3, z + w / 2));
function targets() {
  fixed ??= { sign: boxOf(W.sign, 0.12), name: boxOf(W.nameSign, 0.1), tray: World.trayBox(), pc: new THREE.Box3(new THREE.Vector3(2.5, 1.0, 0.1), new THREE.Vector3(2.95, 1.7, 0.95)), stock: shelfBox(-3, 1.7), vitrine: shelfBox(-1, 1.5), chair: boxOf(W.chair, 0.05) };
  const t = [], c = C.atCounter(), k = C.inChair();
  if (G.carry) { t.push([fixed.stock, 'Ranger ici', () => shelve('stock')], [fixed.vitrine, 'Ranger ici', () => shelve('vitrine')]); return t; }
  t.push([fixed.sign, G.open ? 'Fermer le salon' : 'Ouvrir le salon', toggleSign], [fixed.pc, 'Ordinateur', computer]);
  t.push([fixed.name, 'Renommer le salon', rename, 9], [fixed.tray, load_() ? 'Garnir la desserte' : 'Desserte', fillTray]);
  for (const q of World.CELLS) t.push([q.box, `Prendre : ${PRODUCTS[q.kind].name.toLowerCase()}`, () => take(q.kind)]);
  for (const s of World.slotBoxes()) t.push([s.box, s.item ? 'Changer la déco' : 'Emplacement libre', () => UI.slotPanel(s.id, refit), 2.4]);
  for (const q of World.RAYON) t.push([q.box, G.hold?.k === q.kind ? 'Reposer' : `Prendre : ${PRODUCTS[q.kind].name.toLowerCase()}`, () => pickGood(q.kind)]);
  for (const a of C.asking()) t.push([boxOf(a.p.root, 0.12), G.hold?.k === a.wish.k ? 'Donner' : 'Répondre', () => serve(a)]);
  if (!load_() && !G.hold) for (const b of G.boxes) t.push([boxOf(b.m, 0.08), 'Prendre', () => pickBox(b)]);
  if (c) t.push([boxOf(c.p.root, 0.1), c.order.kind === 'shop' && G.hold?.k === c.order.wish.k ? 'Vendre' : 'Parler', () => (c.order.kind === 'shop' ? serve(c) : talk(c))]);
  // un panier plein ou une desserte incomplète ne doivent jamais bloquer la séance
  if (k) { const miss = lacks(k.order); t.push([fixed.chair, miss.length && load_() ? 'Garnir la desserte' : miss.length ? 'Il manque du matériel' : k.order.kind === 'pierce' ? 'Percer' : 'Tatouer', miss.length && load_() ? fillTray : miss.length ? () => shortage(k, miss) : () => (k.order.kind === 'pierce' ? pierce(k) : startTattoo(k)), 3.1, 1]); }
  return t;
}
const ray = new THREE.Ray(), hitP = new THREE.Vector3();
function findTarget(nx = 0, ny = 0, reach = 3.1) {
  const v = new THREE.Vector3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize(); ray.set(cam.position, v);
  let best = null, bd = 99;
  for (const t of targets()) { // le fauteuil est large : il passe après tout objet visé plus précisément
    const inside = t[0].containsPoint(cam.position), hit = inside || ray.intersectBox(t[0], hitP); if (!hit) continue;
    const d = inside ? (t[4] ? 0 : -1) : hitP.distanceTo(cam.position); if (d >= (t[3] ?? reach)) continue; const rank = d + (t[4] ? 10 : 0); if (rank < bd) { bd = rank; best = t; }
  }
  return best;
}
function act(t = G.target) { if (G.mode === 'shop' && !UI.panelOpen() && t) { input.reset(); t[2](); } }

function toggleSign() {
  if (!G.open && S.clock >= CLOSE_MIN) return endDay();
  G.open = !G.open; World.setSign(G.open); sfx('bell');
  toast(G.open ? 'Le salon est ouvert !' : 'Le salon est fermé.');
  if (!G.open && S.clock >= CLOSE_MIN) endDay();
}
/** Client installé mais matériel absent : le joueur peut toujours aller se servir ou libérer le fauteuil. */
function shortage(c, miss) {
  const names = miss.map(k => PRODUCTS[k].name.toLowerCase()).join(', '), can = miss.every(k => S.stock[k] > 0);
  UI.open(`<h2>Il manque du matériel</h2><p>Sur la desserte : <b>${names}</b>.</p><p>${can ? 'Tout est dans la réserve : prends-le sur les étagères et pose-le ici. Le client patiente.' : 'La réserve est vide pour une partie : commande sur l\'ordinateur, la livraison prend quelques secondes.'}</p><div class="btns"><button class="btn" data-a="close">J'y vais</button><button class="btn ghost" data-a="free">Libérer le fauteuil</button></div>`,
    { free: () => { UI.close(); addRep(-2); S.today.lost++; toast(`${c.name} repart sans son rendez-vous.`); C.leave(c, false); } });
}
function refit() { World.refit(); C.syncStaff(); fixed = null; }
function rename() { UI.namePanel(() => { World.setName(); save(); }); }
function computer() {
  UI.shopPanel('stock', {
    order: k => { G.deliveries.push({ kind: k, t: 6 }); syncBoxes(); toast('Commandé ! Livraison devant la porte.'); }, refit, staff: refit,
    fire: k => { if (C.staff.find(s => s.t === S.team[k])?.job) { toast('Attends la fin de sa séance.'); return false; } S.team.splice(k, 1); refit(); return true; },
  });
}
function talk(c) {
  const deal = (price, then) => { if (Math.random() > C.accepts(c, price)) { sfx('bad'); toast(`${c.name} trouve ça trop cher et s'en va.`); S.today.lost++; C.leave(c, false); } else { c.price = price; sfx('coin'); then(); } };
  UI.orderPanel(c, {
    accept: price => deal(price, () => { toast('Marché conclu ! Rejoins le fauteuil.'); C.toChair(c); S.tutoShop = Math.max(S.tutoShop, 2); }),
    give: price => deal(price, () => { const s = C.freeStaff(); useUp(c.order, S.stock); World.updateStock(); toast(`${s.t.name} s'en occupe.`); C.assign(c, s, price); }),
    refuse: () => { if (c.order.redo) { addRep(-5); toast(`${c.name} raconte que tu refuses de réparer ton travail.`); } else toast(`${c.name} repart.`); C.leave(c, false); },
  }, { busy: C.chairBusy(), free: C.freeStaff() });
}
C.hooks.staffStart = () => World.updateStock();
C.hooks.staffDone = (s, c, r, price) => { const { news } = C.judge(c, r, price); earn(price); addRep([0, -3, -1, 1, 2, 3][r.stars]); S.today.tattoos++; S.today.stars += r.stars; S.today.by++; S.today.best = Math.max(S.today.best, r.stars); sfx('coin'); toast(`${s.t.name} : ${UI.starStr(r.stars)}, +${euro(price)}. ${news}`); save(); };
function endDay() {
  G.mode = 'panel'; G.open = false; World.setSign(false); C.clearClients(); hold(null); for (const k in S.basket) S.stock[k] += S.basket[k]; S.basket = {}; drawBasket(); World.updateStock(); const cost = charges(); S.money -= cost;
  const t = S.today; S.hist.push({ day: S.day, net: Math.round(t.income - t.spent - cost), n: t.tattoos, avg: t.tattoos ? t.stars / t.tattoos : 0 }); S.hist = S.hist.slice(-14);
  UI.dayPanel(() => {
    S.day++; S.clock = OPEN_MIN; S.buzz = Math.floor(S.buzz * 0.6); S.shame = Math.max(0, S.shame - 1); S.today = day0(); S.shots = [];
    if (S.money < 0 || (S.money < 60 && lacks({ design: { fills: [] } }, Object.fromEntries(SUPPLIES.map(k => [k, S.stock[k] + S.tray[k]]))).length)) { S.money = Math.max(0, S.money) + 160; toast('Ta tante éponge tes dettes et te prête 160 €.'); } else toast(`Défi du jour : ${challenge().text}. Prime : ${euro(prize())}`);
    save(); Object.assign(me, { x: 0.2, z: 1.9, yaw: 0.35, pitch: -0.06 }); G.mode = 'shop';
  });
}
C.hooks.lost = c => { sfx('bad'); toast(`${c.name} en a marre d'attendre.`); };

/* ---------- Séance de tatouage ---------- */
function startTattoo(c) {
  const o = c.order, miss = lacks(o); if (miss.length) { sfx('bad'); return toast(`Il manque sur la desserte : ${miss.map(k => PRODUCTS[k].name.toLowerCase()).join(', ')}.`); }
  useUp(o); World.updateTray(); G.client = c; input.reset(); sitDown(() => UI.fade(() => {
    const s = G.session = new Session(o, c.p.skinHex); G.mode = 'tattoo'; sure = false; T.reset(); $('shop').hidden = true; $('tat').hidden = false;
    $('refImg').src = thumb(o.design); $('refName').textContent = o.design.name; $('refInfo').textContent = `${o.spot.name}, ${o.at[0]}`;
    $('mFillBox').hidden = !o.design.fills.length; document.querySelector('[data-tool=fill]').hidden = !s.colors.length; document.querySelector('[data-tool=shade]').hidden = !s.shaded; s.onready = () => { setTool('line'); phase(); sfx('tap'); }; s.onplace = () => { phase(); sfx('tap'); }; phase(); $('done').textContent = 'Terminer';
    $('caps').innerHTML = s.colors.map(k => `<button data-c="${k}" style="background:${k}" aria-label="Encre"></button>`).join(''); drawTools(); sfx('drop');
    if (S.tutoTattoo < 3) UI.tutoPanel(`<h2>Tatouer</h2><ol><li>Essuie le <b>savon</b> avec le papier.</li><li>Fais glisser la feuille de <b>stencil</b> sur le repère du client, tourne-la, puis colle-la.</li><li>Le dessin a trois épaisseurs de trait : change de <b>cartouche</b> (3RL, 5RL, 9RL) selon la ligne. Celle qu'il faut clignote en doré.</li><li>Suis le tracé, vitesse <b>dans le vert</b>. Un tapotement fait un point. L'<b>ombrage</b> se monte en passes légères, plus foncé là où le modèle l'est.</li></ol><p>Touche le modèle en haut à gauche pour l'agrandir. L'encre ne s'efface pas !</p><p><b>Au doigt :</b> l'aiguille apparaît au-dessus et pique après un court instant, le temps de viser. <b>Au Pencil :</b> elle pique au contact, et plus tu le couches, plus le trait s'élargit.</p><p>Lève la main si la douleur monte. Trempe l'aiguille quand le <b>godet</b> est vide. Deux doigts : zoomer, déplacer, tourner.</p>`, () => { S.tutoTattoo = 3; save(); });
  }));
}
/** Savon, puis pose du stencil, puis encre : l'interface suit. */
function phase() { const p = G.session.phase, ink = p === 'ink'; $('tat').classList.toggle('prep', !ink); $('placeBar').hidden = p !== 'place'; document.querySelectorAll('[data-tool]').forEach(b => { b.disabled = !ink && b.dataset.tool !== 'wipe'; }); $('tools').hidden = p === 'place'; }
function setTool(t) { if (G.session.phase !== 'ink' && t !== 'wipe') return; G.session.tool = t; G.session.last = null; drawTools(); }
/** Vue de face d'une cartouche : faisceau rond pour le tracé, deux rangées pour le remplissage. */
function needleDots(id, fam) {
  const n = parseInt(id, 10), P = []; if (fam === 'tracer') { const out = n > 6 ? n - 2 : n > 4 ? n - 1 : n; for (let i = 0; i < n - out; i++) P.push([20 + (n - out > 1 ? i * 4 - 2 : 0), 10]); const r = n > 6 ? 5.6 : n > 4 ? 3.8 : 2.4; for (let i = 0; i < out; i++) P.push([20 + Math.sin(i * 6.283 / out) * r, 10 - Math.cos(i * 6.283 / out) * r]); }
  else { const a = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const top = i < a, k = top ? i : i - a, m = top ? a : n - a; P.push([20 + (k - (m - 1) / 2) * 3.6, top ? 8 : 12]); } }
  return `<svg class="dots" viewBox="8 2 24 16">${P.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.55"/>`).join('')}</svg>`;
}
function drawTools() {
  const s = G.session, t = s.tool, fam = t === 'line' ? 'tracer' : t === 'wipe' ? null : 'remplir'; document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); $('caps').hidden = t !== 'fill'; drawCaps();
  wantN = -1; $('sizes').hidden = !fam || s.phase !== 'ink'; if (fam) $('sizes').innerHTML = NEEDLES[fam].map((n, i) => `<button data-n="${i}" class="${s.size[fam] === i ? 'on' : ''}">${needleDots(n.id, fam)}<b>${n.id}</b><small>${n.name}</small></button>`).join('');
}
$('sizes').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; const s = G.session, fam = s.tool === 'line' ? 'tracer' : 'remplir', i = +b.dataset.n; s.size[fam] = i; s.last = null; sfx('tap'); drawTools();
});
function drawCaps() { document.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === G.session.color)); }
document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('pointerdown', () => { sfx('tap'); setTool(b.dataset.tool); }));
$('caps').addEventListener('pointerdown', e => { const c = e.target.dataset.c; if (c) { G.session.color = c; drawCaps(); sfx('tap'); } });
$('rotL').addEventListener('pointerdown', () => G.session.slide(0, 0, -0.07)); $('rotR').addEventListener('pointerdown', () => G.session.slide(0, 0, 0.07));
$('stick2').addEventListener('click', () => { G.session.apply(); phase(); });
$('peel').addEventListener('click', () => { if (S.tray.stencil < 1) return toast('Plus de papier stencil sur la desserte.'); if (G.session.peel()) { S.tray.stencil--; World.updateTray(); phase(); toast('Nouvelle feuille de stencil.'); } });
$('zIn').addEventListener('pointerdown', () => G.session.setZoom(G.session.goal.zoom * 1.25)); $('zOut').addEventListener('pointerdown', () => G.session.setZoom(G.session.goal.zoom / 1.25)); $('zHome').addEventListener('pointerdown', () => { G.session.home(); sfx('tap'); });
$('well').addEventListener('pointerdown', () => G.session.refill());
for (const [id, k] of [['line', 'liner'], ['fill', 'magnum'], ['shade', 'magnum'], ['wipe', 'papier']]) document.querySelector(`[data-tool=${id}] i`).innerHTML = img(k);
$('well').querySelector('i').innerHTML = img('godet');
let sure = false;
$('done').addEventListener('click', () => {
  const s = G.session; if (!s || G.mode !== 'tattoo') return;
  if (!sure && (s.cover < 0.85 || s.fillCover < 0.8)) { sure = true; $('done').textContent = 'Pas fini, sûr ?'; setTimeout(() => { sure = false; $('done').textContent = 'Terminer'; }, 2500); return; }
  finishTattoo();
});
function finishTattoo() {
  const s = G.session, c = G.client, o = c.order, r = s.score(), { photo, ink } = s.finish(); G.mode = 'panel';
  const j = C.judge(c, r, c.price), pay = payFor(r.stars, c.price), tip = Math.round(c.price * [0, 0, 0, 0.05, 0.15, 0.3][r.stars] * (0.5 + j.sat * 0.7) * (S.gear.tapis ? 1.1 : 1) * (1 + ambiance() / 150));
  const effects = aftermath(r.stars, c.price, { name: c.name, look: c.p.look, design: o.design.id, size: o.size.id, spot: o.spot.id, day: S.day }, o.redo); c.mood = r.stars;
  sfx(r.stars > 3 ? 'level' : r.stars > 1 ? 'coin' : 'bad');
  UI.resultPanel(c, r, photo.toDataURL('image/jpeg', 0.85), pay, tip, j, effects, () => {
    earn(pay + tip); addRep([0, -7, -2, 2, 3, 5][r.stars] + (o.exig === 2 && r.stars > 3 ? 2 : 0)); S.today.tattoos++; S.today.stars += r.stars; S.today.tips += tip; S.today.best = Math.max(S.today.best, r.stars); S.total++; S.best[o.design.id] = Math.max(S.best[o.design.id] ?? 0, r.stars);
    const spent = Math.min(120, 30 + o.design.work * o.size.k * 3); S.clock = Math.min(CLOSE_MIN, S.clock + spent); C.elapse(Math.min(60, spent) / 1.35); const won = progress(r.stars > 3 && 'propre', r.stars > 2 && !s.st.flinches && 'calme', r.stars > 2 && s.colors.length && 'couleur', r.prec >= 0.85 && 'trait', r.stars > 4 && 'parfait'); if (won) setTimeout(() => { sfx('level'); toast(`Défi réussi : +${euro(won)}`); }, 2600);
    const small = document.createElement('canvas'); small.width = small.height = 200; small.getContext('2d').drawImage(photo, 0, 0, 200, 200); const shot = { img: small.toDataURL('image/jpeg', 0.8), who: c.name, stars: r.stars, name: o.design.name }; S.album.unshift(shot); S.album.length = Math.min(S.album.length, 18); S.shots.push(shot); S.shots = S.shots.slice(-8);
    UI.fade(() => {
      $('tat').hidden = true; $('shop').hidden = false; G.session = null; G.client = null; G.mode = 'shop'; c.p.wearTattoo(ink, o.spot.id);
      const w = Math.random(); after(c, r.stars > 2, w < 0.7 ? ['creme'] : w < 0.85 ? ['bijoux'] : []); if (r.stars > 2) c.mood = 0; World.updateStock(); World.updateLight(); if (addXP(Math.round((16 + r.stars * 12) * (1 + o.design.level * 0.25)))) { sfx('level'); toast(`Niveau ${S.level} ! Nouveaux motifs et un point de technique.`); } save();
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
/** Inclinaison du stylet : alt, angle avec l'écran ; az, direction où il penche. */
function lean(e) {
  if (e.altitudeAngle !== undefined && (e.altitudeAngle || e.azimuthAngle)) return { alt: e.altitudeAngle, az: e.azimuthAngle };
  const x = Math.tan(((e.tiltX || 0) * Math.PI) / 180), y = Math.tan(((e.tiltY || 0) * Math.PI) / 180); return x || y ? { alt: Math.atan(1 / Math.hypot(x, y)), az: Math.atan2(y, x) } : { alt: Math.PI / 2, az: 0.7 };
}
const T = {
  pts: new Map(), main: null, pen: false, penId: null, downAt: 0, sm: null, lastT: 0, pLo: 1, pHi: 0, pinch: null,
  reset() { this.pts.clear(); this.main = this.penId = null; this.sm = null; this.pinch = null; G.session?.move(null); },
  down(e) {
    if (e.pointerType === 'pen') { this.pen = true; this.pts.clear(); this.main = this.penId = e.pointerId; this.sm = null; this.feed(e, true); return; }
    if (this.penId !== null) return; // paume posée pendant le tracé
    this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (this.pts.size === 2) { this.main = null; G.session.move(null); this.pinch = null; return; }
    if (this.pts.size === 1 && (!this.pen || G.session.phase !== 'ink')) { this.downAt = e.timeStamp; this.main = e.pointerId; this.sm = null; this.feed(e, true); }
  },
  drag(e) {
    const p = this.pts.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (this.pts.size === 2 && this.main === null) return this.zoom();
    if (e.pointerId === this.main) { const l = e.getCoalescedEvents?.() ?? []; for (const q of l.length ? l : [e]) this.feed(q); }
    else if (this.main === null && !this.pts.size && e.pointerType !== 'touch') this.hover(e);
  },
  up(e) { if (e.pointerId === this.penId) this.penId = null; this.pts.delete(e.pointerId); if (this.pts.size < 2) this.pinch = null; if (e.pointerId === this.main) { this.main = null; this.sm = null; G.session?.move(null); } },
  zoom() {
    const [a, b] = [...this.pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, s = G.session, r = Math.atan2(b.y - a.y, b.x - a.x);
    if (this.pinch && s.phase === 'place') { let q = r - this.pinch.r; q = Math.atan2(Math.sin(q), Math.cos(q)); const a = s.locate(x, y, vw, vh), b = s.locate(this.pinch.x, this.pinch.y, vw, vh); s.slide(a && b ? a.x - b.x : 0, a && b ? a.y - b.y : 0, d > 50 ? q : 0); }
    else if (this.pinch) { s.setZoom((s.goal.zoom * d) / this.pinch.d); let q = r - this.pinch.r; q = Math.atan2(Math.sin(q), Math.cos(q)); if (d > 70) s.turn(q); const u = 1.2 / s.zoom / vh / Math.min(1, vw / vh); s.pan(-(x - this.pinch.x) * u, -(y - this.pinch.y) * u); }
    this.pinch = { d, x, y, r };
  },
  hover(e) { const p = G.session.locate(e.clientX, e.clientY, vw, vh); G.session.move(p, false, null, 0); },
  /** Un échantillon de pointeur. La position est lissée si l'option est active. */
  feed(e, first) {
    const s = G.session, touch = e.pointerType === 'touch', now = e.timeStamp, dt = first ? 0 : Math.min(0.1, Math.max(0.001, (now - this.lastT) / 1000)); if (!first && now <= this.lastT) return; this.lastT = now;
    const ty = e.clientY - (touch && S.opts.offset && s.tool !== 'wipe' && s.phase === 'ink' ? 78 : 0), k = S.opts.smooth && !first && this.sm ? 1 - Math.exp(-dt * (touch ? 22 : 38)) : 1;
    this.sm = this.sm ? { x: this.sm.x + (e.clientX - this.sm.x) * k, y: this.sm.y + (ty - this.sm.y) * k } : { x: e.clientX, y: ty };
    let depth = null;
    if (e.pointerType === 'pen' && e.pressure > 0) { this.pLo = Math.min(this.pLo, e.pressure); this.pHi = Math.max(this.pHi, e.pressure); if (this.pHi - this.pLo > 0.06) depth = e.pressure; }
    s.move(s.locate(this.sm.x, this.sm.y, vw, vh), this.active(touch, now), depth, dt, e.pointerType === 'pen' ? lean(e) : null); this.moved = performance.now(); this.touch = touch;
  },
  /** Au doigt, un court instant pour viser avant que l'aiguille pique. */
  active(touch, now) { const s = G.session; return s.tool === 'wipe' || s.phase !== 'ink' || !touch || now - this.downAt > 220; },
  /** Doigt immobile : la machine continue de piquer sur place. */
  idle(dt) {
    const s = G.session; if (this.main === null || !this.sm || performance.now() - this.moved < 45) return;
    s.move(s.locate(this.sm.x, this.sm.y, vw, vh), this.active(this.touch, performance.now()), null, dt, this.touch ? null : s.lean);
  },
};
const route = () => (UI.panelOpen() ? null : G.mode === 'shop' ? input : G.mode === 'tattoo' ? T : null);
canvas.addEventListener('pointerdown', e => { unlock(); try { canvas.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } route()?.down(e); });
canvas.addEventListener('pointermove', e => route()?.drag(e));
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { input.up(e); T.up(e); });
document.addEventListener('pointerdown', unlock, true); document.addEventListener('pointerup', unlock, true);
for (const n of ['touchstart', 'touchmove', 'touchend']) canvas.addEventListener(n, e => e.preventDefault(), { passive: false });
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); if (G.mode === 'tattoo' && G.session.phase === 'place') G.session.slide(0, 0, e.deltaY * 0.0012); else if (G.mode === 'tattoo') G.session.setZoom(G.session.goal.zoom * Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
addEventListener('keydown', e => { if (!UI.panelOpen()) { keys[e.code] = true; if (e.code === 'KeyE' && !e.repeat) act(); } });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { input.reset(); if (G.session) T.reset(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { machine(false); save(); } });
$('act').addEventListener('pointerdown', e => { e.preventDefault(); act(); });
$('menu').addEventListener('click', () => { input.reset(); UI.optionsPanel(title); });

/* ---------- Joueur ---------- */
/** La caméra glisse vers le tabouret avant la séance. */
let glide = null;
function sitDown(then) { const [x, z] = World.STATIONS[0]; G.mode = 'glide'; $('shop').hidden = true; const e = cam.clone(); e.position.set(x + 0.72, 1.28, z + 0.12); e.up.set(0, 1, 0); e.lookAt(x, 0.72, z - 0.1); glide = { t: 0, p0: cam.position.clone(), q0: cam.quaternion.clone(), p1: e.position, q1: e.quaternion.clone(), then }; }
function updateGlide(dt) { const g = glide; if (!g) return; g.t = Math.min(1, g.t + dt / 0.9); const e = g.t * g.t * (3 - 2 * g.t); cam.position.lerpVectors(g.p0, g.p1, e); cam.quaternion.slerpQuaternions(g.q0, g.q1, e); cam.updateMatrixWorld(); C.clients.forEach(c => c.p.update(dt)); if (g.t === 1 && g.then) { const f = g.then; g.then = null; f(); } }
function walk(dt) {
  const k = (a, b) => (keys[a] || keys[b] ? 1 : 0);
  const sx = input.jx + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), sz = input.jy + k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'), l = Math.max(1, Math.hypot(sx, sz)), sp = 2.9;
  const c = Math.cos(me.yaw), s = Math.sin(me.yaw), tx = ((sx * c + sz * s) / l) * sp, tz = ((-sx * s + sz * c) / l) * sp, e = Math.min(1, dt * 12);
  me.vx += (tx - me.vx) * e; me.vz += (tz - me.vz) * e;
  const R = 0.27, free = (x, z) => x > -7.5 && x < 7.5 && z > World.backZ() + R && z < 7.7 && (z > 4 || Math.abs(x) < 5 - R) && !colliders.some(b => x > b.x0 - R && x < b.x1 + R && z > b.z0 - R && z < b.z1 + R);
  if (free(me.x + me.vx * dt, me.z)) me.x += me.vx * dt; else me.vx = 0;
  if (free(me.x, me.z + me.vz * dt)) me.z += me.vz * dt; else me.vz = 0;
  me.bob += Math.hypot(me.vx, me.vz) * dt * 4.2;
  cam.position.set(me.x, 1.6 + Math.sin(me.bob) * 0.018, me.z); cam.rotation.set(me.pitch, me.yaw, 0); cam.updateMatrixWorld();
}
function goal() {
  const c = C.atCounter();
  if (G.carry) return `Range le carton : ${PRODUCTS[G.carry.kind].shelf === 'stock' ? 'réserve, au fond à droite' : 'rayon Soins et bijoux, mur de droite'}`;
  const ask = C.asking()[0] ?? (c?.order.kind === 'shop' ? c : null), aw = ask && (ask.wish ?? ask.order.wish); if (G.hold && !aw) return 'Personne n\'attend cet article, repose-le au rayon';
  if (aw) return G.hold?.k === aw.k ? `Donne ${aw.what} à ${ask.name}` : `${ask.name} voudrait ${aw.what} : rayon Soins et bijoux`;
  if (load_()) return 'Pose ton panier sur la desserte, à côté du fauteuil';
  const k = C.inChair(), miss = k ? lacks(k.order) : []; if (miss.length) return `Garnis la desserte : ${miss.map(q => PRODUCTS[q].name.toLowerCase()).join(', ')}`;
  if (k) return `${k.name} t'attend au fauteuil`;
  if (S.clock >= CLOSE_MIN) return 'Il est 19 h : ferme avec le panneau de la porte';
  if (G.boxes.length) return 'Une livraison t\'attend devant la porte';
  if (!C.clients.length) { const low = SUPPLIES.filter(q => S.tray[q] < 1); if (low.length) return `Desserte à garnir : ${low.map(q => PRODUCTS[q].name.toLowerCase()).slice(0, 3).join(', ')}${low.length > 3 ? '…' : ''}`; }
  if (!G.open) return 'Ouvre le salon avec le panneau à droite de la porte';
  if (c && !C.chairBusy()) return `${c.name} attend au comptoir`;
  return S.total < 1 ? 'Un client va bientôt arriver' : S.chal.day === S.day && S.chal.done ? '' : `Défi : ${challenge().text} (${S.chal.day === S.day ? S.chal.n : 0}/${challenge().n})`;
}

/* ---------- Bulles d'attente ---------- */
const bubbles = new Map(), seen_ = c => c.mood || ['ask', 'counter', 'seat', 'chair'].includes(c.state);
const FACE = ['', '💀', '😖', '🙂', '🖤', '🤩'];
function drawBubbles(show) {
  for (const [c, b] of bubbles) if (!show || !C.clients.includes(c) || !seen_(c)) { scene.remove(b.s); b.s.material.map.dispose(); b.s.material.dispose(); bubbles.delete(c); }
  if (!show) return;
  for (const c of C.clients) {
    if (!seen_(c)) continue;
    let b = bubbles.get(c);
    if (!b) { const v = document.createElement('canvas'); v.width = v.height = 160; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(v), depthTest: true, toneMapped: false })); s.material.map.colorSpace = THREE.SRGBColorSpace; s.scale.setScalar(0.3); s.center.set(0.5, 0); scene.add(s); b = { s, v, p: -1, img: new Image() }; b.src = '';  b.img.onload = () => { b.p = -1; }; bubbles.set(c, b); }
    const w = c.state === 'ask' ? c.wish : c.order.wish, src = w ? icon(w.k) : thumb(c.order.design); if (src !== b.src) { b.src = src; b.img.src = src; b.p = -1; }
    const left = c.state === 'ask' ? c.wait : c.patience, q = c.mood ? 9 : c.state === 'chair' ? 2 : Math.ceil(left * 24);
    if (q !== b.p || b.st !== c.state) {
      b.p = q; b.st = c.state; const x = b.v.getContext('2d'); x.clearRect(0, 0, 160, 160); x.fillStyle = '#fff6e5'; x.beginPath(); x.moveTo(62, 130); x.lineTo(80, 158); x.lineTo(98, 130); x.fill(); x.beginPath(); x.arc(80, 72, 66, 0, 7); x.fill();
      x.lineWidth = 10; x.strokeStyle = c.state === 'chair' ? '#ffc93c' : left > 0.5 ? '#3a9d76' : left > 0.25 ? '#ffb02e' : '#ff5a5f'; x.beginPath(); x.arc(80, 72, 62, -Math.PI / 2, -Math.PI / 2 + (c.state === 'chair' ? 1 : left) * Math.PI * 2); x.stroke(); if (c.mood) { x.font = '84px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#17151f'; x.fillText(FACE[c.mood], 80, 78); } else if (b.img.complete) x.drawImage(b.img, 36, 28, 88, 88); b.s.material.map.needsUpdate = true;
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
  World.drive(dt);
  const near = Math.hypot(me.x, me.z - 4) < 1.7 || C.clients.some(c => c.state === 'move' && Math.hypot(c.p.root.position.x, c.p.root.position.z - 4) < 1.6);
  doorA += ((near ? 1.45 : 0) - doorA) * Math.min(1, dt * 6); W.door.rotation.y = doorA;
  G.target = paused ? null : findTarget(); $('act').hidden = !G.target; if (G.target && $('act').textContent !== G.target[1]) $('act').textContent = G.target[1];
  World.updateLight(); drawBubbles(true); UI.hud(goal());
}
function updateTattooHud() {
  const s = G.session, pc = v => `${Math.round(v * 100)} %`, put = (id, v) => { if ($(id).textContent !== v) $(id).textContent = v; };
  put('mPrec', s.st.n ? pc(s.precision) : '–'); if ((hudT = !hudT)) { put('mCov', pc(s.cover || 0)); put('mFill', pc(s.fillCover)); } $('mPain').style.width = `${Math.round(s.pain * 100)}%`; $('mPain').parentElement.classList.toggle('hot', s.pain > 0.7);
  const c = s.cfg(), hi = s.hi, max = hi * 1.7; $('gOk').style.left = `${(c.lo / max) * 100}%`; $('gOk').style.width = `${((hi - c.lo) / max) * 100}%`; $('gNow').style.left = `${Math.min(98, (s.down ? s.speed / max : 0) * 100)}%`;
  $('wellBar').style.height = `${s.well * 100}%`; $('well').classList.toggle('low', s.well < 0.2);
  document.querySelector('#gauge .track').style.visibility = s.tool === 'wipe' || s.phase !== 'ink' ? 'hidden' : '';
  $('peel').hidden = s.phase !== 'ink' || s.st.n + s.st.fillN > 0; if (s.phase === 'place') { const q = s.placing; put('placeMsg', q > 0.9 ? 'Parfaitement placé' : q > 0.7 ? 'Presque, ajuste encore' : 'Fais glisser la feuille sur le repère, deux doigts pour tourner'); $('placeBar').className = q > 0.9 ? 'ok' : ''; }
  if (s.tool === 'line' && s.phase === 'ink' && s.want !== wantN) { wantN = s.want; document.querySelectorAll('#sizes [data-n]').forEach(b => b.classList.toggle('want', +b.dataset.n === wantN && wantN !== s.size.tracer)); }
  put('gMsg', s.phase === 'place' ? '' : s.phase === 'prep' ? `Essuie le savon : ${pc(Math.min(1, s.clean / 0.93))}` : s.phase === 'stencil' ? 'Le stencil se décolle…' : s.jolt > 0 ? 'Le client a sursauté !' : s.down && s.warn && s.tool !== 'wipe' ? s.warn : s.pain > 0.7 ? 'Fais une pause' : s.tool === 'wipe' ? 'Essuie les gouttes d\'encre' : 'Vitesse');
}
let hudT = false, wantN = -1;
$('ref').addEventListener('click', () => { const s = G.session; if (!s || s.down || UI.panelOpen()) return; T.reset(); UI.open(`<h2>${s.order.design.name}</h2><img class="bigref" src="${thumb(s.order.design, 1200)}" alt=""><p class="hint">Fin : 3RL. Moyen : 5RL. Épais : 9RL.</p>`); card_(); });
const card_ = () => $('card').classList.add('auto');
/** Baisse la définition si l'appareil peine, sans toucher au rendu choisi. */
let slow = 0, seen = 0;
function adapt(ms) { if (++seen < 90 || ms > 200) return; slow += ((ms > 24 ? 1 : 0) - slow) * 0.02; if (slow > 0.75 && ratio > 1) { ratio = Math.max(1, ratio - 0.25); slow = 0; seen = 0; resize(); } }
let tick = 0;
/** Dans le salon, les ombres sont recalculées une image sur trois : invisible à l'œil, bien plus léger. */
const draw = (sc, c, o) => { renderer.shadowMap.autoUpdate = false; const lit = sc === tScene, n = tick++ % 4; if (!lit) { W.key.shadow.autoUpdate = W.sun.shadow.autoUpdate = false; if (n === 0) W.key.shadow.needsUpdate = true; if (n === 2) W.sun.shadow.needsUpdate = true; } renderer.shadowMap.needsUpdate = lit || n % 2 === 0; post.on = S.opts.fx; post.render(sc, c, o); };
let last = performance.now();
const TV = { radius: 0.3, glow: 0.3 };
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); adapt(now - last); last = now; G.tick?.(dt);
  if (G.mode === 'tattoo') {
    if (!UI.panelOpen()) T.idle(dt); G.session.update(dt); updateTattooHud(); draw(tScene, tCam, TV);
  } else if (G.mode === 'panel' && G.session) { G.session.update(dt); draw(tScene, tCam, TV); }
  else {
    if (G.mode === 'shop') updateShop(dt); else if (G.mode === 'glide') updateGlide(dt);
    else if (G.mode === 'title') { titleT += dt; const a = Math.sin(titleT * 0.12) * 0.5; cam.position.set(1.7 + Math.sin(a) * 0.6, 1.62, 2.7); cam.lookAt(-2.3, 1.05, -1.9); cam.updateMatrixWorld(); C.updateClients(dt, false); }
    draw(scene, cam);
  }
}
function title() {
  G.mode = 'title'; $('shop').hidden = true; drawBubbles(false); save();
  UI.titlePanel(S.total > 0 || S.day > 1 || S.today.spent > 0, { play: begin, fresh: () => { for (const b of G.boxes) scene.remove(b.m); if (G.carry) cam.remove(G.carry.m); hold(null); G.boxes = []; G.deliveries = []; G.carry = null; G.open = false; World.setSign(false); C.clearClients(); reset(); World.setName(); World.updateTray(); refit(); World.updateStock(); begin(); } });
}
function begin() {
  G.mode = 'shop'; $('shop').hidden = false;
  if (!S.tutoShop) UI.tutoPanel('<h2>Bienvenue au salon</h2><p>Joystick à gauche pour marcher, glisse à droite pour regarder. Vise un objet puis touche le bouton rouge.</p><p>Prends tes <b>consommables dans la réserve</b> et garnis la <b>desserte</b> près du fauteuil. Ouvre le salon, fixe ton prix au comptoir, puis tatoue.</p><p>Commande sur l\'ordinateur, range les cartons livrés, et place des goodies où tu vois un repère au sol ou au mur.</p>', () => { S.tutoShop = 1; save(); });
}

load(); try { await Promise.all([document.fonts.load('40px "Pirata One"'), document.fonts.ready]); } catch { /* police de secours */ } World.buildWorld(); drawBasket(); C.syncStaff(); for (const k of S.boxes) addBox(k); resize(); title(); $('boot').remove();
renderer.setAnimationLoop(frame);
if (location.hash === '#debug') window.game = { findTarget, computer, post, refit, G, S, C, T, World, me, cam, startTattoo, finishTattoo, take, fillTray, renderer, frame, endDay, UI };
if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.includes('claude')) navigator.serviceWorker.register('sw.js').catch(() => {});
