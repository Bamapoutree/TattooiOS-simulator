// La séance de tatouage : vraie partie du corps, préparation, aiguille, encre, notation.
// Unité de travail : 1000 unités = largeur du calque de peau (1 unité de scène 3D).
import * as THREE from '../vendor/three.module.js';
import { LITE } from './device.js';
import { geometry, tracePts, paintOps, SHADE, BLACK, NEEDLES, bestNeedle } from './designs.js';
import { S, tier, CHAIRS } from './state.js';
import { machine, sfx } from './audio.js';
import { limbGeometry, partMat } from './people.js';
import { skinNormal, fabricNormal, noise } from './textures.js';
import { M, flat, box, cyl, ball, torus, group, bake, memoMat } from './kit.js';
import * as I from './items.js';

const RES = LITE ? 1344 : 1792, K = RES / 1000, FOV = 34, HAND = 5, INK = [0, 1.7, 2.9, 4.2]; // INK : épaisseur du tracé violet
const TOOLS = { line: { r: 3.6, lo: 46, hi: 400, step: 1.5, cap: 4200 }, fill: { r: 15, lo: 110, hi: 950, step: 5, cap: 9000 }, shade: { r: 19, lo: 150, hi: 1100, step: 6, cap: 11000 } };
const UP = new THREE.Vector3(0, 1, 0), qv = new THREE.Vector3(), qq = new THREE.Quaternion();
const REACH = 6;                 // distance max. entre l'aiguille et le tracé pour qu'il soit encré
const CELL = 24;                 // maille de la grille de recherche
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const layer = () => { const c = document.createElement('canvas'); c.width = c.height = RES; const x = c.getContext('2d'); x.scale(K, K); return x; };

let L;                           // calques, créés une seule fois
export const tScene = new THREE.Scene();
export const tCam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
let limb, pick, pivot, rig, tilt, ring, texture, skinMat, table, rag, built = '';

function initScene() {
  L = { out: layer(), base: layer(), guide: layer(), sheet: layer(), stencil: layer(), red: layer(), shade: layer(), color: layer(), line: layer(), puddle: layer() };
  tScene.background = new THREE.Color('#17121f'); tScene.add(new THREE.HemisphereLight('#fff1dd', '#6a4a40', 0.55));
  const k = new THREE.SpotLight('#ffe9c9', 54, 14, 0.5, 0.7, 1.7); k.position.set(-2.6, 4.6, -1.2); k.castShadow = true; k.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048); k.shadow.radius = 5; k.shadow.bias = -0.0006; k.shadow.normalBias = 0.012; k.shadow.camera.near = 1; tScene.add(k, k.target);
  const f = new THREE.DirectionalLight('#b48aff', 0.75); f.position.set(3, 2, 2.5); tScene.add(f);
  texture = new THREE.CanvasTexture(L.out.canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.generateMipmaps = false; texture.minFilter = THREE.LinearFilter; texture.anisotropy = 4;
  skinMat = new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.52, normalMap: skinNormal(), normalScale: new THREE.Vector2(0.32, 0.32), sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9a7a') });
  pivot = group(tScene); rig = group(tScene); tilt = group(rig); tilt.rotation.set(0.42, 0, -0.62);
  ring = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.0115, 28), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.85, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 5; tScene.add(ring);
  rag = group(tScene); const cloth = new THREE.PlaneGeometry(0.30, 0.24, 24, 20), p = cloth.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.012 + 0.012 * Math.sin(x * 32 + y * 18) + 0.010 * Math.sin(y * 41 - x * 13)); } cloth.rotateX(-Math.PI / 2); cloth.computeVertexNormals();
  const r = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 1, normalMap: fabricNormal(), side: THREE.DoubleSide })); r.castShadow = r.receiveShadow = true; rag.add(r);
}
/** Main gantée et machine actuelle, puis support adapté à la zone : accoudoir pour un bras, lit pour le reste. */
function dress(b, rest) {
  const R = b.r, key = `${S.gear.machine}-${S.style.chair}-${R.toFixed(2)}-${rest}`; if (key === built) return; built = key;
  tilt.clear(); const m = I.machine(tilt, S.gear.machine); m.scale.setScalar(HAND); bake(m); const hand = new THREE.Mesh(limbGeometry('gant'), memoMat('gant', () => partMat(['#2d2b36', '#c98f6c'], { roughness: 0.38 }))); hand.castShadow = hand.receiveShadow = true; tilt.add(hand);
  if (table) { tScene.remove(table); table.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); }
  const t = table = group(tScene, 0, -R, 0), y = -Math.min(R, 0.9) * 0.62 + (R > 1 ? -0.25 : 0), leather = M.leather(CHAIRS[S.style.chair].c), arm = rest === 'bras', film = flat(arm ? '#3d2f52' : '#2c2a35', { roughness: 0.55 });
  if (arm) { box(t, 7.5, 0.42, 1.75, leather, 0, y - 0.23, 0, 0.16); for (const s of [-1, 1]) { const q = cyl(t, 0.02, 0.02, 7.2, flat('#0f0d13'), 0, y - 0.10, 0.80 * s, 10); q.rotation.z = Math.PI / 2; for (let i = -8; i <= 8; i++) ball(t, 0.045, M.brass(), i * 0.42, y - 0.24, 0.875 * s, 14); } cyl(t, 0.16, 0.16, 2, M.steel(), 0, y - 1.4, 0); box(t, 1.9, 0.012, 1.62, film, 0.1, y - 0.012, 0, 0.004); }
  else { for (const x of [-3.2, 0, 3.2]) box(t, 3.17, 0.5, 3.6, leather, x, y - 0.27, 0, 0.14); for (const s of [-1, 1]) for (let i = -10; i <= 10; i++) ball(t, 0.05, M.brass(), i * 0.45, y - 0.28, 1.8 * s, 14); box(t, 2.5, 0.012, 3.55, film, 0.1, y - 0.012, 0, 0.004); }
  const fl = box(t, 26, 0.1, 18, M.checker('#a59b9c', '#211d29'), 0, y - 2.6, 0, 0); fl.userData.up = 1;
  // desserte : ce qui sert vraiment pendant la séance
  const p = group(t, arm ? -1.7 : -2.0, y - 0.35, arm ? -1.75 : -2.75, 0.12), k = 9; box(p, 3.4, 0.05, 1.5, M.steel(), 0, 0, 0, 0.02); for (const s of [-1, 1]) { box(p, 3.4, 0.12, 0.03, M.steel(), 0, 0.05, 0.75 * s, 0.01); box(p, 0.03, 0.12, 1.5, M.steel(), 1.7 * s, 0.05, 0, 0.01); } const s = group(p, 0, 0.03, 0); s.scale.setScalar(k);
  ['#17151f', '#c8262f', '#e8ae17', '#2b5fb8', '#2f8f4e'].forEach((c, i) => { I.inkBottle(s, c, -0.15 + i * 0.045, 0, -0.045); I.cap(s, c, -0.14 + i * 0.032, 0, 0.03); }); I.towels(s, 0.135, 0, -0.02); I.spray(s, 0.07, 0, -0.03); I.cartridge(s, false, 0.03, 0.012, 0.05).rotation.set(0, 0.4, Math.PI / 2); I.cartridge(s, true, 0.05, 0.012, 0.03).rotation.set(0, 0.2, Math.PI / 2); bake(t);
}
function skinBase(hex) { // teint nuancé : marbrures, grains de beauté, estompés vers les bords
  const c = L.base, n = noise(256, 10, 3 + (parseInt(hex.slice(1), 16) % 90), 4), rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), v = document.createElement('canvas'); v.width = v.height = 256; const x = v.getContext('2d'), im = x.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const e = clamp(Math.min(i, j, 255 - i, 255 - j) / 40), t = (n[j * 256 + i] - 0.5) * e, q = (j * 256 + i) * 4; im.data[q] = rgb[0] * (1 + t * 0.10); im.data[q + 1] = rgb[1] * (1 + t * 0.20); im.data[q + 2] = rgb[2] * (1 + t * 0.17); im.data[q + 3] = 255; }
  x.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(v, 0, 0, 1000, 1000); c.fillStyle = hex; c.fillRect(0, 0, 1000, 4); c.fillRect(0, 996, 1000, 4); c.fillRect(0, 0, 4, 1000); c.fillRect(996, 0, 4, 1000);
  for (let i = 0; i < 5; i++) { const a = 60 + ((i * 397 + rgb[1]) % 880), b = i % 2 ? 50 + ((i * 113) % 90) : 860 + ((i * 71) % 90); c.fillStyle = `rgba(${rgb.map(q => (q * 0.45) | 0)},.55)`; c.beginPath(); c.arc(a, b, 2 + (i % 3), 0, 7); c.fill(); }
}
const bodies = new Map();
/** Peau de la zone, dépliée autour du point demandé (at : décalage, angle), et version légère pour viser. */
function body(spot, [, u, a]) {
  const g = limbGeometry(spot.id); if (!bodies.has(spot.id)) bodies.set(spot.id, g.index.array);
  const R = g.userData.R, p = g.attributes.position, uv = new Float32Array(p.count * 2), ix = bodies.get(spot.id), keep = [], turn = i => { const q = Math.atan2(p.getZ(i), p.getY(i) + R) - a; return Math.atan2(Math.sin(q), Math.cos(q)); };
  let r = R, y0 = 0, best = 9; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - u, spot.flat ? p.getZ(i) - a : turn(i) * R); if (d < best && g.attributes.normal.getY(i) > (spot.flat ? 0 : -1)) { best = d; r = Math.hypot(p.getZ(i), p.getY(i) + R); y0 = p.getY(i); } }
  for (let i = 0; i < p.count; i++) { uv[i * 2] = 0.5 + p.getX(i) - u; uv[i * 2 + 1] = spot.flat ? 0.5 - (p.getZ(i) - a) : 0.5 - turn(i) * r; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const ok = i => Math.abs(uv[i * 2] - 0.5) < 0.8 && Math.abs(uv[i * 2 + 1] - 0.5) < 0.8 && (!spot.flat || g.attributes.normal.getY(i) > -0.3), cut = (i, j) => Math.abs(uv[i * 2 + 1] - uv[j * 2 + 1]) > r * 2; for (let i = 0; i < ix.length; i += 3) if (!cut(ix[i], ix[i + 1]) && !cut(ix[i], ix[i + 2]) && (ok(ix[i]) || ok(ix[i + 1]) || ok(ix[i + 2]))) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', p); q.setAttribute('uv', g.attributes.uv); q.setIndex(keep); return { g, q, R, r, y0, u, a };
}
/** Index spatial : points par case. */
function buckets(list) { const m = new Map(); for (const s of list) { const k = ((s.x / CELL) | 0) * 1000 + ((s.y / CELL) | 0); if (!m.has(k)) m.set(k, []); m.get(k).push(s); } return m; }
function* near(m, x, y, r = CELL) { const a = ((x - r) / CELL) | 0, b = ((x + r) / CELL) | 0, c = ((y - r) / CELL) | 0, d = ((y + r) / CELL) | 0; for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = m.get(i * 1000 + j); if (l) yield* l; } }

/** Prépare une séance. order : { design, size, spot, tol } */
export class Session {
  constructor(order, skinHex, { prep = true } = {}) {
    if (!L) initScene();
    order.at ??= order.spot.at[0]; order.place ??= { x: 0, y: 0, rot: 0 };
    Object.assign(this, { order, skin: skinHex }); const b = this.b = body(order.spot, order.at); this.R = b.r; this.tool = prep ? 'wipe' : 'line'; this.phase = prep ? 'prep' : 'ink'; this.reveal = prep ? 0 : 1;
    this.cx = 0.5; this.cy = 0.5; this.yaw = 0; this.pain = 0; this.flinch = new THREE.Vector2(); this.fv = new THREE.Vector2(); this.t = 0; this.well = 1; this.dip = 0; this.wipes = 0;
    this.ptr = null; this.down = false; this.speed = 0; this.last = null; this.depth = 1; this.warn = ''; this.wide = 1; this.lean = null; this.size = { tracer: bestNeedle(order.design), remplir: 1 };
    this.st = { prec: 0, n: 0, ok: 0, len: 0, spill: 0, fillN: 0, hurt: 0, wet: 0, flinches: 0, sp: 0, sp2: 0, spn: 0, fit: 0 }; this.lines = []; this.fills = []; this.samples = []; this.grid = []; this.tones = []; this.flats = [];
    this.colors = order.design.inks.filter(c => c !== SHADE).sort(c => (c === BLACK ? -1 : 1)); this.color = this.colors[0] ?? BLACK; this.shaded = order.design.inks.includes(SHADE); this.big = order.design.work * order.size.k; this.free = [0, 1.9, 1.6, 1.3, 1.05, 0.85][order.design.diff];
    for (const k in L) L[k].clearRect(0, 0, 1000, 1000);
    skinBase(skinHex); this.dirty = [0, 0, 1000, 1000]; dress(b, order.spot.rest);
    if (limb) pivot.remove(limb); limb = new THREE.Mesh(b.g, skinMat); limb.position.y = b.R; limb.castShadow = limb.receiveShadow = true; pivot.add(limb); pick = new THREE.Mesh(b.q, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); pick.position.y = b.R; pick.visible = false; if (pivot.userData.pick) pivot.remove(pivot.userData.pick); pivot.userData.pick = pick; pivot.add(pick);
    const s = Math.random() < 0.5 ? -1 : 1; this.sheet = prep ? { x: clamp(order.place.x - s * 190, -140, 140), y: order.place.y > 0 ? -70 : 70, rot: order.place.rot + s * 0.45 } : { ...order.place };
    if (prep) this.foam(); else this.settle(); this.compose(); this.home(); this.zoom = this.goal.zoom; this.update(0);
  }
  /** Revient au cadrage confortable. */
  home() { const p = this.phase === 'ink' ? this.sheet : { x: 0, y: 0 }; this.goal = { zoom: this.phase === 'ink' ? clamp(0.92 / this.order.size.k, 0.9, 1.9) : 0.6, cx: 0.5 + p.x / 1000, cy: 0.5 + p.y / 1000, yaw: 0 }; }

  /** Fait glisser ou tourner la feuille de stencil. */
  slide(dx, dy, rot = 0) { const s = this.sheet; const m = Math.max(60, 490 - 560 * this.order.size.k); s.x = clamp(s.x + dx, -m, m); s.y = clamp(s.y + dy, -m, m); s.rot += rot; this.drawSheet(); }
  /** Repère au feutre laissé par le client, puis feuille de stencil par-dessus. */
  drawSheet() {
    const g = L.guide, c = L.sheet, k = this.order.size.k, h = 500 * k + 14, o = this.order.place, light = parseInt(this.skin.slice(1, 3), 16) < 150; g.clearRect(0, 0, 1000, 1000); c.clearRect(0, 0, 1000, 1000);
    g.save(); g.translate(500 + o.x, 500 + o.y); g.rotate(o.rot); g.strokeStyle = light ? '#ffe9b0' : '#8c1f3a'; g.lineCap = 'round'; g.lineWidth = 5; g.setLineDash([16, 14]); g.beginPath(); g.roundRect(-h, -h, h * 2, h * 2, 40); g.stroke(); g.setLineDash([]); g.lineWidth = 7; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(a * h, b * (h - 60)); g.lineTo(a * h, b * h); g.lineTo(a * (h - 60), b * h); g.stroke(); } g.beginPath(); g.moveTo(-24, -h + 40); g.lineTo(0, -h + 12); g.lineTo(24, -h + 40); g.stroke(); g.restore();
    c.save(); c.translate(500 + this.sheet.x, 500 + this.sheet.y); c.rotate(this.sheet.rot); c.shadowColor = '#0008'; c.shadowBlur = 26; c.shadowOffsetY = 12; c.fillStyle = 'rgba(226,218,240,.72)'; c.beginPath(); c.roundRect(-h, -h, h * 2, h * 2, 8); c.fill(); c.shadowColor = 'transparent'; c.strokeStyle = '#ffffff90'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#6a4fb0'; c.beginPath(); c.moveTo(-20, -h + 34); c.lineTo(0, -h + 10); c.lineTo(20, -h + 34); c.fill();
    c.drawImage(this.art ??= this.transfer(), -500 * k, -500 * k, 1000 * k, 1000 * k); c.restore(); for (const q of [c, g]) { q.clearRect(0, 0, 1000, 5); q.clearRect(0, 995, 1000, 5); q.clearRect(0, 0, 5, 1000); q.clearRect(995, 0, 5, 1000); } this.dirty = [0, 0, 1000, 1000];
  }
  /** Motif à l'encre violette, tel qu'il apparaît sur la feuille. */
  transfer() { const v = document.createElement('canvas'), n = 1300; v.width = v.height = n; const c = v.getContext('2d'), g = geometry(this.order.design); c.scale(n / 1000, n / 1000); c.globalAlpha = 0.55; paintOps(c, g.ops, { ink: '#5b3fb0', tone: '#5b3fb0' }); c.globalAlpha = 1; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#5b3fb0'; for (const l of g.lines) { c.lineWidth = INK[l.w] / 0.8 * (l.dot ? 1.6 : 1); c.beginPath(); tracePts(c, l.p); c.stroke(); } return v; }
  /** Écart entre la feuille et la demande : 1 si c'est au bon endroit. */
  get placing() { const s = this.sheet, o = this.order.place; let r = s.rot - o.rot; r = Math.abs(Math.atan2(Math.sin(r), Math.cos(r))); return clamp(1.1 - Math.hypot(s.x - o.x, s.y - o.y) / 150) * clamp(1.12 - r / 0.7); }
  /** Colle le stencil : le motif est transféré là où se trouve la feuille. */
  apply() { if (this.phase !== 'place') return; this.placed = this.placing; this.settle(); L.guide.clearRect(0, 0, 1000, 1000); this.phase = 'stencil'; this.reveal = 0; this.last = null; this.down = false; sfx('drop'); this.dirty = [0, 0, 1000, 1000]; }
  /** Efface un stencil mal posé, tant qu'aucune encre n'est entrée. */
  peel() { if (this.phase !== 'ink' || this.st.n || this.st.fillN) return false; L.stencil.clearRect(0, 0, 1000, 1000); this.phase = 'place'; this.drawSheet(); this.goal = null; this.home(); return true; }
  settle() { this.prepare(); this.drawStencil(); }
  prepare() {
    const g = geometry(this.order.design), k = this.order.size.k, { x: ox, y: oy, rot } = this.sheet, C = Math.cos(rot) * k, D = Math.sin(rot) * k, T = ([x, y]) => [500 + ox + (x - 500) * C - (y - 500) * D, 500 + oy + (x - 500) * D + (y - 500) * C];
    this.lines = g.lines.map(l => ({ p: l.p.map(T), w: l.w, dot: l.dot }));
    this.samples = this.lines.flatMap((l, li) => (l.dot ? [l.p[0]] : l.p).map(([x, y], i) => ({ x, y, ink: 0, li, w: l.w, dot: l.dot, b: li * 1000 + ((i / 14) | 0), ox: 0, oy: 0, n: 0 })));
    // aplats et dégradés : une carte par encre, lue ensuite point par point
    const n = this.mapN = 500, q = n / 1000, m = new DOMMatrix([q * C, q * D, -q * D, q * C, q * (500 + ox - 500 * C + 500 * D), q * (500 + oy - 500 * D - 500 * C)]), step = 6; this.maps = {}; this.grid = [];
    for (const col of this.order.design.inks) {
      const v = document.createElement('canvas'); v.width = v.height = n; const x = v.getContext('2d', { willReadFrequently: true }); x.setTransform(m); paintOps(x, g.ops, { only: col }); const d = x.getImageData(0, 0, n, n).data, a = this.maps[col] = new Uint8Array(n * n); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
      for (let X = step; X < 1000; X += step) for (let Y = step; Y < 1000; Y += step) { const o = a[((Y * q) | 0) * n + ((X * q) | 0)]; if (o > (col === SHADE ? 10 : 127)) this.grid.push({ x: X, y: Y, c: col, ink: 0, h: 0, v: 0, t: col === SHADE ? Math.min(1, o / 184) : 1 }); }
    }
    this.bs = buckets(this.samples); this.bg = buckets(this.grid); this.tones = this.grid.filter(o => o.c === SHADE && o.t > 0.18); this.flats = this.grid.filter(o => o.c !== SHADE);
    this.test = (x, y, r = 0) => { const a = this.maps[this.pigment]; if (!a) return false; const at = (u, v) => a[((v * q) | 0) * n + ((u * q) | 0)] > 8; return at(x, y) || (r > 0 && (at(x + r, y) || at(x - r, y) || at(x, y + r) || at(x, y - r))); };
  }
  get pigment() { return this.tool === 'shade' ? SHADE : this.color; }
  drawStencil() {
    const c = L.stencil, k = this.order.size.k, dark = parseInt(this.skin.slice(1, 3), 16) < 170, hue = dark ? '#d6c8ff' : '#4a2fa6', g = geometry(this.order.design), v = document.createElement('canvas'); v.width = v.height = 1000; const x = v.getContext('2d');
    x.translate(500 + this.sheet.x, 500 + this.sheet.y); x.rotate(this.sheet.rot); x.scale(k, k); x.translate(-500, -500); paintOps(x, g.ops, { ink: hue, tone: hue }); c.globalAlpha = 0.34; c.drawImage(v, 0, 0, 1000, 1000);
    c.globalAlpha = 0.9; c.strokeStyle = c.fillStyle = hue; c.lineCap = c.lineJoin = 'round'; for (const l of this.lines) { c.beginPath(); if (l.dot) { c.arc(l.p[0][0], l.p[0][1], INK[l.w] * 0.75, 0, 7); c.fill(); continue; } c.lineWidth = INK[l.w]; tracePts(c, l.p); c.stroke(); }
    c.globalAlpha = 1;
  }
  /** Savon vert à essuyer avant de poser le stencil. */
  foam() {
    const c = L.puddle, k = this.order.size.k * 430; this.cells = [];
    for (let i = 0; i < 900; i++) { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * k * 1.12, x = 500 + Math.cos(a) * r, y = 500 + Math.sin(a) * r, q = 7 + Math.random() * 26; const g = c.createRadialGradient(x - q * 0.3, y - q * 0.3, q * 0.1, x, y, q); g.addColorStop(0, 'rgba(236,244,238,.7)'); g.addColorStop(0.7, 'rgba(226,246,232,.42)'); g.addColorStop(0.93, 'rgba(214,232,222,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
    for (let x = 80; x < 960; x += 55) for (let y = 80; y < 960; y += 55) if (Math.hypot(x - 500, y - 500) < k * 1.02) this.cells.push({ x, y, ok: 0 });
  }
  get clean() { return this.cells ? this.cells.filter(c => c.ok).length / this.cells.length : 1; }
  mark(x, y, r) { const d = this.dirty; if (!d) this.dirty = [x - r, y - r, x + r, y + r]; else { d[0] = Math.min(d[0], x - r); d[1] = Math.min(d[1], y - r); d[2] = Math.max(d[2], x + r); d[3] = Math.max(d[3], y + r); } }
  compose() {
    if (!this.dirty) return;
    let [a, b, c, d] = this.dirty.map(v => v * K); a = Math.max(0, Math.floor(a) - 2); b = Math.max(0, Math.floor(b) - 2); c = Math.min(RES, Math.ceil(c) + 2); d = Math.min(RES, Math.ceil(d) + 2);
    this.dirty = null; const w = c - a, h = d - b; if (w <= 0 || h <= 0) return;
    const o = L.out, A = { guide: this.phase === 'place' || this.phase === 'prep' ? 1 : 0, sheet: this.phase === 'place' ? 1 : this.phase === 'stencil' ? 1 - this.reveal : 0, stencil: this.done ? 0 : Math.min(1, this.reveal * 1.4), shade: 0.72, color: 0.9, line: 0.93 }; o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1;
    for (const k of ['base', 'guide', 'red', 'stencil', 'shade', 'color', 'line', 'sheet', 'puddle']) { o.globalAlpha = A[k] ?? 1; if (o.globalAlpha) o.drawImage(L[k].canvas, a, b, w, h, a, b, w, h); }
    o.restore(); texture.needsUpdate = true;
  }

  /** Pointeur en pixels écran ; renvoie la position sur la peau. */
  locate(sx, sy, w, h) {
    this.ray ??= new THREE.Raycaster(); this.ray.setFromCamera(new THREE.Vector2((sx / w) * 2 - 1, 1 - (sy / h) * 2), tCam);
    const hit = this.ray.intersectObject(pick)[0]; if (!hit) return null;
    return { x: hit.uv.x * 1000, y: (1 - hit.uv.y) * 1000, w: hit.point };
  }
  pan(dx, dy) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.goal.cx = clamp(this.goal.cx + dx * c + dy * s, 0.1, 0.9); this.goal.cy = clamp(this.goal.cy - dx * s + dy * c, 0.1, 0.9); }
  setZoom(z) { this.goal.zoom = clamp(z, 0.5, 5.5); }
  turn(a) { this.goal.yaw += a; }

  /** Trempe l'aiguille dans le godet. */
  refill() { if (this.dip <= 0 && this.phase === 'ink') { this.dip = 0.65; this.last = null; this.down = false; sfx('dip'); } }
  /** Réglages de l'outil avec la cartouche choisie ; un stylet couché élargit la pointe. */
  cfg() { const t = TOOLS[this.tool === 'wipe' ? 'line' : this.tool], line = t === TOOLS.line, r = (line ? NEEDLES.tracer[this.size.tracer].r : NEEDLES.remplir[this.size.remplir].r * (this.tool === 'shade' ? 1.25 : 1)) * this.wide; return { ...t, r, step: line ? 1.2 : r / 3, lo: t.lo / Math.max(1, this.zoom * 0.75) }; }

  /** p : {x, y, w}, on : aiguille active, depth : 0..1 (null si pas de pression), dt en secondes, pen : { alt, az } inclinaison du stylet */
  move(p, on, depth, dt, pen = null) {
    this.lean = pen; const w = pen ? 1 + clamp((1.08 - pen.alt) / 0.62) * 1.5 : 1; this.wide += (w - this.wide) * (this.down ? 0.18 : 1);
    if (this.phase === 'place') { if (p && on && this.last) this.slide(p.x - this.last.x, p.y - this.last.y); this.ptr = p; this.last = on ? p : null; return; }
    this.ptr = p; if (!p) { this.last = null; this.down = false; return; }
    if (this.phase === 'ink' && this.tool === 'line' && !this.down) { let b = 200, h = null; for (const s of near(this.bs, p.x, p.y)) { const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2; if (d < b) { b = d; h = s; } } if (h) this.want = h.w - 1; }
    if (this.tool === 'wipe') { if (on) this.wipe(p.x, p.y); this.down = on; this.last = on ? p : null; return; }
    if (!on || this.dip > 0 || this.phase !== 'ink') { this.last = null; this.down = false; this.speed *= 0.8; return; }
    if (!this.down || !this.last) { this.down = true; this.last = p; this.carry = 0; this.lag = 0; const c = this.cfg(); this.speed = c.lo * 1.5; if (this.tool === 'line') this.stamp(p.x, p.y, 1, 0, c, true); return; }
    const c = this.cfg(), dx = p.x - this.last.x, dy = p.y - this.last.y, dist = Math.hypot(dx, dy);
    if (dist > 160) { this.last = p; this.lag = 0; return; }
    this.lag = (this.lag ?? 0) + dt;   // temps écoulé depuis le dernier point encré
    if (this.lag > 0) this.speed += (dist / this.lag - this.speed) * clamp(dt * 14);
    this.depth = depth ?? 0.5; const hi = this.hi, slow = clamp(this.speed / c.lo), deep = clamp((this.depth - 0.72) / 0.28), light = depth === null ? 1 : clamp(this.depth / 0.22, 0.15, 1), flow = clamp(this.well / 0.14, 0.08, 1);
    const ink = (this.speed > hi ? clamp(1 - (this.speed - hi) / (hi * 0.9), 0.12) : 1) * light * flow, blow = Math.max(slow < 1 ? 1 - slow : 0, deep * 0.8), good = this.speed <= hi * 1.08 && this.speed >= c.lo * 0.7 && !deep && light > 0.9;
    this.warn = flow < 0.95 ? 'Plus d\'encre, trempe l\'aiguille' : this.speed > hi * 1.08 ? 'Trop vite' : this.speed < c.lo * 0.7 ? 'Trop lent' : deep ? 'Trop fort' : light < 0.9 ? 'Appuie un peu plus' : this.tool === 'line' && this.want !== undefined && Math.abs(this.want - this.size.tracer) > 0 && this.live < REACH ? `Ce trait demande une ${NEEDLES.tracer[this.want].id}` : '';
    this.st.len += dist; if (good) this.st.ok += dist; this.well = Math.max(0, this.well - dist / c.cap);
    this.pain = clamp(this.pain + (dt * (0.045 * clamp(7 / this.big, 0.3) + blow * 0.16) * this.order.spot.pain * tier('chaise').pain * (1 - S.skills.douceur * 0.08)) / (this.order.tol ?? 1));
    if (blow > 0.5) this.st.hurt += dt;
    if (dist < 0.4) { if (blow > 0.4) this.blot(p.x, p.y, blow, dt); return; }
    let s = c.step - this.carry; const j = this.shake * (this.tool === 'line' ? 1 : 0.6);
    for (; s <= dist; s += c.step) { const q = s / dist; this.stamp(this.last.x + dx * q + (Math.random() - 0.5) * j, this.last.y + dy * q + (Math.random() - 0.5) * j, ink, blow, c); }
    this.carry = c.step - (s - dist); this.last = p; this.lag = 0;
  }
  get hi() { return this.cfg().hi * tier('machine').tol * (1 + S.skills.rythme * 0.06); }
  get shake() { return tier('machine').jitter * (1 - S.skills.main * 0.15); }
  blot(x, y, blow, dt) {
    const c = L[this.tool === 'fill' ? 'color' : this.tool]; c.globalAlpha = clamp(dt * 2.2 * blow, 0, 0.2); c.fillStyle = this.tool === 'fill' ? this.color : BLACK; c.beginPath(); c.arc(x, y, this.cfg().r * 1.9, 0, 7); c.fill(); c.globalAlpha = 1;
    this.redden(x, y, 0.05); this.mark(x, y, 60);
  }
  redden(x, y, a) { const c = L.red, g = c.createRadialGradient(x, y, 0, x, y, 46); g.addColorStop(0, `rgba(214,52,48,${a})`); g.addColorStop(1, 'rgba(214,52,48,0)'); c.fillStyle = g; c.fillRect(x - 46, y - 46, 92, 92); }
  stamp(x, y, ink, blow, c, tap = false) {
    if (x < 15 || y < 15 || x > 985 || y > 985) return;
    const st = this.st;
    if (this.tool === 'line') {
      let best = 1e9, hit = null; for (const s of near(this.bs, x, y)) { const d = (s.x - x) ** 2 + (s.y - y) ** 2 + (s.dot && !tap ? 14 : 0); if (d < best) { best = d; hit = s; } }
      best = Math.sqrt(best); const w = c.r * (1 + blow * 0.35) * (0.82 + 0.18 * ink); if (hit && best < REACH) for (const s of near(this.bs, x, y, REACH)) { const d = (s.x - x) ** 2 + (s.y - y) ** 2; if (d < REACH * REACH && (s.li === hit.li || d < 6)) s.ink = Math.min(1, s.ink + (s.dot ? (tap ? 1 : 0.2) : ink * 0.15)); }
      if (hit?.dot && !tap) best = Math.min(best, 3); st.prec += clamp(1 - (best - this.free) / 3.8); st.n++; this.live = best; if (hit && best < 20) { if (!hit.dot) { hit.ox += x - hit.x; hit.oy += y - hit.y; hit.n++; } const i = NEEDLES.tracer[hit.w - 1].r; st.fit += clamp(1.25 - Math.abs(w - i) / i * 1.25); st.spn++; this.want = hit.w - 1; }
      const o = L.line; o.fillStyle = BLACK; o.globalAlpha = tap ? 0.9 : 0.6 * ink * ink; o.beginPath(); o.arc(x, y, tap ? w * 0.95 : w, 0, 7); o.fill();
      if (blow > 0.25) { o.globalAlpha = 0.03 * blow; o.beginPath(); o.arc(x, y, c.r * 2.6, 0, 7); o.fill(); }
      o.globalAlpha = 1;
    } else {
      const col = this.pigment, sh = this.tool === 'shade', a = (sh ? 0.085 : 0.42) * ink; let over = 0; for (const q of near(this.bg, x, y, c.r)) { if (q.c !== col) continue; const d = Math.hypot(q.x - x, q.y - y) / c.r; if (d >= 1) continue; const f = sh ? clamp((1 - d) / 0.8) : clamp((1 - d) / 0.5); q.v += (1 - q.v) * a * f; if (q.ink >= 1) over++; q.h += ink; q.ink = Math.min(1, q.ink + ink * 0.2); }
      const inside = this.test(x, y, c.r * 0.35); st.fillN++; if (!inside) st.spill++; this.live = inside ? 0 : 20;
      const o = sh ? L.shade : L.color, h = sh ? BLACK : this.color, g = o.createRadialGradient(x, y, c.r * (sh ? 0.2 : 0.5), x, y, c.r); o.globalAlpha = a; g.addColorStop(0, h); g.addColorStop(1, h + '00'); o.fillStyle = g; o.fillRect(x - c.r, y - c.r, c.r * 2, c.r * 2); o.globalAlpha = 1;
      if (over > 6 && !sh) st.hurt += 0.0015;
    }
    if (Math.random() < 0.1) this.redden(x, y, 0.016 + blow * 0.04);
    if (Math.random() < 0.013 / Math.max(5, this.big) * (this.tool === 'line' ? 1 : 2)) this.spit(x, y);
    this.mark(x, y, 60);
  }
  spit(x, y) {
    const o = L.puddle, a = Math.random() * 7, d = 6 + Math.random() * 20, r = 9 + Math.random() * 15; o.fillStyle = this.tool === 'fill' ? this.color : BLACK; o.globalAlpha = 0.42;
    for (let i = 0; i < 4; i++) { o.beginPath(); o.ellipse(x + Math.cos(a + i) * d * (i ? 1.2 : 0.5), y + Math.sin(a + i) * d * (i ? 1.2 : 0.5), r / (1 + i * 0.7), r / (1.4 + i * 0.7), a, 0, 7); o.fill(); }
    o.globalAlpha = 1; (this.drops ??= []).push({ x, y }); this.mark(x, y, 75);
  }
  wipe(x, y) {
    const o = L.puddle, x0 = this.last?.x ?? x, y0 = this.last?.y ?? y, d = Math.hypot(x - x0, y - y0); o.save(); o.globalCompositeOperation = 'destination-out'; o.lineCap = 'round'; o.lineWidth = 130; o.globalAlpha = this.phase === 'prep' ? 0.4 : 0.55; o.beginPath(); o.moveTo(x0, y0); o.lineTo(x + 0.1, y); o.stroke(); o.restore();
    const hit = q => { const t = d ? clamp(((q.x - x0) * (x - x0) + (q.y - y0) * (y - y0)) / (d * d)) : 0; return Math.hypot(q.x - x0 - (x - x0) * t, q.y - y0 - (y - y0) * t) < 62; };
    if (this.phase === 'prep') { for (const c of this.cells) if (!c.ok && hit(c)) c.ok = 1; if (this.clean > 0.93) { this.phase = 'place'; this.down = false; this.last = null; L.puddle.clearRect(0, 0, 1000, 1000); this.drawSheet(); sfx('drop'); this.onplace?.(); } }
    else { if (this.drops) this.drops = this.drops.filter(q => !hit(q)); this.wipes += d; }
    this.mark(x, y, 95); this.mark(x0, y0, 95);
  }

  update(dt) {
    this.t += dt; const e = 1 - Math.exp(-dt * 13); for (const k of ['zoom', 'cx', 'cy', 'yaw']) this[k] += (this.goal[k] - (this[k] ?? this.goal[k])) * e;
    if (this.phase === 'stencil') { this.reveal = Math.min(1, this.reveal + dt * 1.1); this.dirty = [0, 0, 1000, 1000]; if (this.reveal === 1) { L.puddle.clearRect(0, 0, 1000, 1000); this.phase = 'ink'; this.tool = 'line'; this.last = null; this.home(); this.onready?.(); } }
    if (this.dip > 0) { this.dip -= dt; if (this.dip <= 0) this.well = 1; }
    const working = this.down && this.tool !== 'wipe';
    if (!working) this.pain = clamp(this.pain - dt * 0.13);
    if (working && this.pain > 0.72 && Math.random() < dt * (0.4 + (this.pain - 0.72) * 3)) { const a = Math.random() * 7; this.fv.set(Math.cos(a), Math.sin(a)).multiplyScalar(0.35 + this.pain * 0.3); this.st.flinches++; this.jolt = 0.7; sfx('ouch'); }
    this.jolt = Math.max(0, (this.jolt ?? 0) - dt);
    this.fv.addScaledVector(this.flinch, -160 * dt).multiplyScalar(Math.exp(-dt * 9)); this.flinch.addScaledVector(this.fv, dt);
    const br = Math.sin(this.t * 1.5) * 0.0022, { u, a, y0, R } = this.b, flat_ = this.order.spot.flat;
    pivot.position.set(this.flinch.x - u, (flat_ ? -R - y0 : -this.R) + br, this.flinch.y - (flat_ ? this.cy - 0.5 + a : 0)); pivot.rotation.x = flat_ ? 0 : -a - (this.cy - 0.5) / this.R; pivot.updateMatrixWorld();
    const D = 0.6 / Math.min(1, tCam.aspect) / this.zoom / Math.tan((FOV / 2) * Math.PI / 180), x = this.cx - 0.5, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    tCam.position.set(x + D * 0.34 * s, D * 0.94, D * 0.34 * c); tCam.lookAt(x, 0, 0); tCam.updateMatrixWorld();
    const p = this.ptr, wipe = this.tool === 'wipe'; rig.visible = !!p && !wipe && this.phase === 'ink'; ring.visible = !!p && !wipe && this.phase === 'ink' && this.dip <= 0; rag.visible = !!p && wipe && (this.phase === 'prep' || this.phase === 'ink'); rig.rotation.y = rag.rotation.y = this.yaw;
    if (p) {
      const v = working ? (Math.random() - 0.5) * 0.0018 * this.shake : 0, k = 1 / Math.pow(this.zoom, 0.7), u = this.dip > 0 ? Math.sin((1 - this.dip / 0.65) * Math.PI) : 0; rig.scale.setScalar(0.74 * k); rig.position.set(p.w.x + v - u * 0.5, p.w.y + (working ? 0 : 0.03) + u * 0.45, p.w.z + v - u * 0.55);
      ring.position.copy(p.w); ring.position.y += 0.002; ring.scale.setScalar((this.cfg().r + 2.4 / this.zoom ** 0.5) / 9);
      if (this.lean) { const { alt, az } = this.lean; qv.set(Math.cos(az) * Math.cos(alt), Math.sin(alt), Math.sin(az) * Math.cos(alt)).normalize(); tilt.quaternion.slerp(qq.setFromUnitVectors(UP, qv), 0.25); } ring.material.color.set(working ? (this.live > REACH ? '#ff4d4d' : '#7dffa8') : '#ffffff');
      rag.position.copy(p.w); rag.position.y += 0.004;
    }
    machine(working, this.pain); this.compose();
  }

  get cover() { let n = 0; for (const s of this.samples) if (s.ink >= 0.5) n++; return n / this.samples.length; }
  /** Part des aplats noircis et des ombres posées. */
  get fillCover() { const m = this.flats.length + this.tones.length; if (!m) return 1; let n = 0; for (const s of this.flats) if (s.v >= 0.55) n++; for (const s of this.tones) if (s.v >= s.t * 0.45) n++; return n / m; }
  get precision() { return this.st.n ? this.st.prec / this.st.n : 1; }
  /** Justesse des valeurs : foncé là où le modèle est foncé, clair là où il s'éclaircit ; aplats sans trous. */
  get even() { let t = 0, n = 0; for (const s of this.tones) { t += clamp(1.35 - Math.abs(s.v - s.t * 0.85) / 0.34); n++; } for (const s of this.flats) { t += clamp((s.v - 0.3) / 0.5); n++; } return n ? t / n : 0; }
  /** Proportions : un tracé décalé ou penché sur toute une portion compte plus qu'un léger tremblement. */
  get shape() { const b = new Map(); for (const s of this.samples) if (s.n) { const q = b.get(s.b) ?? [0, 0, 0]; q[0] += s.ox; q[1] += s.oy; q[2] += s.n; b.set(s.b, q); } if (!b.size) return 0; let t = 0; for (const [x, y, n] of b.values()) t += clamp(1 - (Math.hypot(x, y) / n - 1.6) / 9); return t / b.size; }
  score() {
    const s = this.st, on = s.n > 0, prec = on ? this.precision : 0, cov = clamp(this.cover / 0.97), match = s.spn ? s.fit / s.spn : 0, reg = s.len ? clamp(s.ok / s.len / 0.92) * 0.45 + match * 0.55 : 0, place = this.placed ?? this.placing;
    const drops = this.drops?.length ?? 0, care = clamp(1 - s.hurt * 0.1 - s.flinches * 0.05 - drops * 0.05), has = this.grid.length > 0, fill = has ? clamp(this.fillCover / 0.95) * (1 - clamp(s.fillN ? (s.spill / s.fillN - 0.04) * 1.6 : 0)) : null, even = has ? this.even : null, shape = this.shape;
    const base = has ? prec * 0.29 + shape * 0.08 + cov * 0.18 + fill * 0.13 + even * 0.12 + reg * 0.13 + care * 0.07 : prec * 0.40 + shape * 0.10 + cov * 0.27 + reg * 0.14 + care * 0.09;
    const total = base * (0.3 + 0.7 * cov) * (has ? 0.6 + 0.4 * clamp(this.fillCover / 0.95) : 1) * (0.8 + 0.2 * place) * (0.82 + 0.18 * clamp(match / 0.92)) * (0.7 + 0.3 * clamp(prec / 0.86)), stars = total >= 0.92 ? 5 : total >= 0.82 ? 4 : total >= 0.66 ? 3 : total >= 0.42 ? 2 : 1;
    return { total, stars, prec, shape, cov, reg, fill, even, care, drops, place, match };
  }
  /** Termine : nettoie la peau et renvoie la photo et le calque d'encre. */
  finish() {
    this.done = true; this.down = false; this.ptr = null; machine(false); L.puddle.globalAlpha = 1; if (!this.drops?.length) L.puddle.clearRect(0, 0, 1000, 1000); this.dirty = [0, 0, 1000, 1000]; this.compose();
    const s = (this.order.size.k * 0.5 + 0.05) * RES, mx = clamp((0.5 + this.sheet.x / 1000) * RES, s, RES - s), my = clamp((0.5 + this.sheet.y / 1000) * RES, s, RES - s), cut = (n, ks) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); for (const [k, a] of ks) { x.globalAlpha = a; x.drawImage(L[k].canvas, mx - s, my - s, s * 2, s * 2, 0, 0, n, n); } return c; };
    return { photo: cut(560, [['out', 1]]), ink: cut(384, [['shade', 0.72], ['color', 0.9], ['line', 1]]) };
  }
}
