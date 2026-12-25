// Le salon, la rue, les meubles et les stocks visibles.
import { LITE } from './device.js';
import * as THREE from '../vendor/three.module.js';
import { M, flat, box, cyl, ball, torus, lathe, tube, plane, group, art, bake, memoMat, detail, FONT, GOTH } from './kit.js';
import * as I from './items.js';
import { neonHeart, rugMesh } from './icons.js';
import { rng, canvas } from './textures.js';
import { S, PRODUCTS, GOODIES, SLOTS, CLOSE_MIN, OPEN_MIN, WALLS, FLOORS, CHAIRS, ROOMS } from './state.js';
import { goodie, freeMark, skull, ogive } from './goth.js';
import { sky, skyMats, city, building, drive, CITY, winMats, lampMats } from './city.js';

export const scene = new THREE.Scene();
export const colliders = [];     // { x0, x1, z0, z1 }
const fixedCol = [], roomCol = [];
export const SPOT = {
  counter: [1.72, 1.0], door: [0, 3.45], inside: [0, 2.3], out: [0, 5.3],
  seats: [[-1.75, 3.05], [-2.55, 3.05], [-3.35, 3.05]], drop: [1.75, 5.0],
};
/** Postes de tatouage : le premier est celui du joueur. x, z du fauteuil. */
export const STATIONS = [[-3.1, -1.75], [-3.1, -5.55], [2.7, -5.7], [-3.1, -9.2], [2.7, -9.3]];
/** Chemin du comptoir au poste i. */
export function stationPath(i) { const [x, z] = STATIONS[i]; return i === 0 ? [[0.5, 0.4], [-1.2, -0.3], [-2.55, -0.35], [x, z + 0.85]] : [[0.6, 0.2], [0, -1.2], [0, z + 1.35], [x, z + 1.3], [x, z + 0.85]]; }
export const W = {};             // références utiles aux autres modules
export const backZ = () => ROOMS[S.room].back;

let col = fixedCol;
const solid = (x, z, w, d) => col.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
const NOIR = '#1b1724', PRUNE = '#4b2a6b';
const goth = (c, t, x, y, s, f = '#fff', a = 'center') => { c.fillStyle = f; c.font = `${s}px ${GOTH}`; c.textAlign = a; c.textBaseline = 'middle'; c.fillText(t, x, y); };
const text = (c, t, x, y, s, f = '#fff', a = 'center') => { c.fillStyle = f; c.font = `900 ${s}px ${FONT}`; c.textAlign = a; c.textBaseline = 'middle'; c.fillText(t, x, y); };

export function buildWorld() {
  sky(scene); scene.fog = new THREE.Fog('#b9a6b8', 16, 62);
  lights(); const ct = group(scene); city(ct, scene); CITY.solids.forEach(q => solid(...q)); bake(ct); const st = group(scene); facade(st); bake(st);
  // la lampe du salon n'éclaire pas la rue : inutile de la dessiner dans son ombre
  ct.children.forEach(o => { o.onBeforeShadow = (r, q, cam, sc, g) => g.setDrawRange(0, sc === W.key.shadow.camera ? 0 : Infinity); o.onBeforeRender = (r, s, cam, g) => g.setDrawRange(0, Infinity); }); door(); const f = group(scene); reception(f); waiting(f); shelves(f); bake(f); live(); nameSign(); setName(); buildRoom(); updateStock(); updateTray(); updateGear();
}

function lights() {
  W.hemi = new THREE.HemisphereLight('#ffeeda', '#8a6448', 0.55); scene.add(W.hemi);
  const sun = W.sun = new THREE.DirectionalLight('#ffe2b4', 3); sun.target.position.set(0, 0, 2.5); scene.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.setScalar(LITE ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 8, bottom: -9, near: 1, far: 34 });
  // éclairage principal du salon : un grand spot doux qui ancre les meubles au sol
  const k = W.key = new THREE.SpotLight('#ffe2bb', 20, 13, 1.15, 0.95, 0.9); k.position.set(-0.4, 2.98, 0.2); k.target.position.set(-0.9, 0, -0.5); scene.add(k, k.target); k.castShadow = true; k.shadow.mapSize.setScalar(LITE ? 1024 : 2048); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.02; k.shadow.radius = 6; k.shadow.camera.near = 0.2;
  W.bulbs = [[-2.7, -1.35, 7], [2.6, 0.9, 5], [-0.2, -6.0, 0], [-0.2, -9.6, 0]].map(([x, z, i]) => { const p = new THREE.PointLight('#ffcf94', i, 7.5, 1.4); p.position.set(x, 2.38, z); scene.add(p); return p; });
  W.moods = [0, 1].map(() => { const p = new THREE.PointLight('#b45cff', 0, 4.2, 1.4); scene.add(p); return p; });
  const v = new THREE.PointLight('#a06cff', 5, 7, 1.3); v.position.set(-3.9, 2.6, 2.0); scene.add(v); const v2 = new THREE.PointLight('#ff5a7a', 2.6, 5, 1.3); v2.position.set(3.6, 2.5, -1.9); scene.add(v2);
}

/* ---------- Pièce, reconstruite à chaque agrandissement ou changement de décor ---------- */
export function buildRoom() {
  if (W.room) { scene.remove(W.room); W.room.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); } roomCol.length = 0; col = roomCol; W.moods.forEach(l => { l.intensity = 0; l.userData.used = false; });
  const g = W.room = group(scene), zb = backZ(), D = 4 - zb, zc = (4 + zb) / 2, wallC = WALLS[S.style.wall], floorC = FLOORS[S.style.floor], up = M.damask(wallC.up, wallC.fg), low = M.paint(wallC.low), trim = M.wood(wallC.trim), dk = M.black();
  const fl = plane(g, 10, D, floorC.kind === 'beton' ? M.concrete(floorC.c) : floorC.kind === 'damier' ? M.checker(floorC.c, floorC.d) : M.planks(floorC.c), 0, 0, zc); fl.rotation.x = -Math.PI / 2; fl.userData.up = 1; const ce = plane(g, 10, D, M.plaster('#4d4559'), 0, 3.15, zc); ce.rotation.x = Math.PI / 2; box(g, 10.4, 0.2, D + 0.4, dk, 0, 3.27, zc, 0).receiveShadow = false;
  const wall = (w, x, z, ry, m) => { // lambris en bois à cadres, cimaise, haut texturé, corniche
    const q = group(g, x, 0, z, ry), a = plane(q, w, 2.1, m, 0, 2.1, 0); a.userData.up = 1; box(q, w, 1.06, 0.03, low, 0, 0.53, 0.0, 0); box(q, w, 0.05, 0.075, trim, 0, 1.075, 0.03, 0.012); box(q, w, 0.025, 0.05, trim, 0, 1.035, 0.03, 0.006); box(q, w, 0.14, 0.05, trim, 0, 0.07, 0.03, 0.012); box(q, w, 0.09, 0.09, trim, 0, 3.10, 0.03, 0.02);
    const n = Math.round(w / 0.8), s = w / n; for (let i = 0; i < n; i++) { const cx = -w / 2 + (i + 0.5) * s; for (const k of [-1, 1]) { box(q, 0.022, 0.72, 0.022, trim, cx + k * (s / 2 - 0.09), 0.59, 0.022, 0.006); box(q, s - 0.18, 0.022, 0.022, trim, cx, 0.59 + k * 0.35, 0.022, 0.006); } } return q;
  };
  wall(10, 0, zb, 0, M.bricks(wallC.brick)); wall(D, -5, zc, Math.PI / 2, up); wall(D, 5, zc, -Math.PI / 2, up);
  for (const x of [-5.12, 5.12]) box(g, 0.2, 3.3, D + 0.2, flat('#8a5b48'), x, 1.65, zc, 0).receiveShadow = false; box(g, 10.4, 3.3, 0.2, flat('#8a5b48'), 0, 1.65, zb - 0.12, 0);
  // poutres, rail de spots, gaine de ventilation
  for (let z = 2.4; z > zb + 0.4; z -= 2.1) box(g, 9.98, 0.17, 0.15, M.wood('#2a1a1a'), 0, 3.06, z, 0.012);
  const duct = cyl(g, 0.16, 0.16, D - 0.3, flat('#3a3644', { metalness: 0.8, roughness: 0.4 }), 3.7, 2.82, zc, 28); duct.rotation.x = Math.PI / 2; for (let z = 3.2; z > zb + 0.3; z -= 1.3) torus(g, 0.165, 0.012, M.iron(), 3.7, 2.82, z);
  for (const x of [-1.3]) { box(g, 0.035, 0.03, D - 1.2, dk, x, 2.93, zc, 0.004); for (let z = 2.2; z > zb + 0.8; z -= 1.5) { const s = group(g, x, 2.85, z); cyl(s, 0.009, 0.009, 0.08, dk, 0, 0.03, 0, 8); const h = group(s, 0, -0.04, 0); h.rotation.z = -0.55; cyl(h, 0.04, 0.05, 0.13, dk, 0, -0.03, 0); const e = cyl(h, 0.042, 0.042, 0.004, M.glow('#ffe2b0', 1.6), 0, -0.096, 0); e.castShadow = false; } }
  const pend = (x, z) => { const k = M.iron(), y = 2.36; cyl(g, 0.006, 0.006, 0.36, k, x, 2.94, z, 8); for (let i = 0; i < 5; i++) torus(g, 0.016, 0.004, k, x, 2.80 + i * 0.05, z).rotation.y = i % 2 ? Math.PI / 2 : 0; lathe(g, [[0, 0], [0.02, 0.02], [0.012, 0.05], [0.10, 0.08], [0.115, 0.095]], k, x, y - 0.12, z, 6); const v = lathe(g, [[0.105, 0], [0.165, 0.27]], memoMat('lant', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc47a').multiplyScalar(1.15), transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })), x, y - 0.02, z, 6); v.castShadow = false; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; tube(g, [[x + Math.sin(a) * 0.112, y - 0.03, z + Math.cos(a) * 0.112], [x + Math.sin(a) * 0.172, y + 0.26, z + Math.cos(a) * 0.172]], 0.008, k, false, 1).castShadow = false; } const t = lathe(g, [[0.20, 0], [0.19, 0.03], [0.12, 0.09], [0.09, 0.17], [0.03, 0.21], [0.02, 0.26], [0, 0.27]], k, x, y + 0.25, z, 6); t.castShadow = false; const b = ball(g, 0.055, M.glow('#ffe0a0', 2.4), x, y + 0.10, z); b.castShadow = false; };
  pend(-2.7, -1.35); pend(2.6, 0.9); if (S.room > 0) { pend(-2.6, -5.4); pend(2.2, -5.6); } if (S.room > 1) { pend(-2.6, -9.1); pend(2.2, -9.2); }
  // cloisons ajourées entre les zones
  for (const z of S.room > 1 ? [-4, -7.6] : S.room ? [-4] : []) for (const s of [-1, 1]) { box(g, 3.5, 0.12, 0.12, trim, 3.22 * s, 0.06, z); box(g, 3.5, 0.09, 0.12, trim, 3.22 * s, 2.3, z); for (let i = 0; i <= 24; i++) box(g, 0.045, 2.2, 0.075, low, (1.52 + i * 0.14) * s, 1.18, z, 0.008); solid(3.22 * s, z, 3.5, 0.2); }
  // mur du fond : évier, miroir, étagères et objets
  const k = group(g, 0.9, 0, zb + 0.32); box(k, 1.7, 0.84, 0.52, low, 0, 0.42, 0, 0.012); box(k, 1.78, 0.05, 0.58, M.concrete('#d9d4ca'), 0, 0.875, 0.01, 0.01); for (const x of [-0.56, 0, 0.56]) { box(k, 0.52, 0.66, 0.02, trim, x, 0.44, 0.265, 0.01); cyl(k, 0.007, 0.007, 0.14, M.brass(), x + 0.18, 0.62, 0.29, 10).rotation.z = Math.PI / 2; } lathe(k, [[0, 0.02], [0.12, 0.03], [0.19, 0.10], [0.21, 0.125], [0.20, 0.13], [0, 0.13]], M.white(), 0.44, 0.895, 0.02); lathe(k, [[0.185, 0.1315], [0, 0.10]], flat('#dfe9ea', { roughness: 0.15 }), 0.44, 0.896, 0.02); tube(k, [[0.44, 0.9, -0.2], [0.44, 1.18, -0.2], [0.44, 1.24, -0.12], [0.44, 1.17, -0.04]], 0.012, M.brass()); I.towels(k, -0.62, 0.91, -0.06); I.spray(k, -0.42, 0.9, -0.05); I.gloves(k, -0.24, 0.9, -0.08); solid(0.9, zb + 0.32, 1.8, 0.62);
  const mi = group(g, 1.28, 1.72, zb + 0.03); torus(mi, 0.36, 0.022, M.brass(), 0, 0, 0.02); const mg = cyl(mi, 0.355, 0.355, 0.01, flat('#cfe0e4', { metalness: 1, roughness: 0.06 }), 0, 0, 0.01, 48); mg.rotation.x = Math.PI / 2;
  for (const y of [1.55, 1.95]) { box(g, 0.95, 0.035, 0.2, trim, 0.2, y, zb + 0.13); for (const x of [-0.18, 0.58]) box(g, 0.02, 0.10, 0.15, M.brass(), x, y - 0.06, zb + 0.1, 0.004); } skull(g, 0.0, 1.57, zb + 0.13); ['#c8262f', '#2b5fb8', '#e8ae17', '#2f8f4e', '#17151f'].forEach((c, i) => I.inkBottle(g, c, 0.24 + i * 0.075, 1.568, zb + 0.13, 1.15)); [['#c8453c', 0.22], ['#e9d9b4', 0.25], ['#1f6f6d', 0.2], ['#d99a2f', 0.24]].forEach(([c, h], i) => box(g, 0.035, h, 0.15, flat(c), -0.2 + i * 0.04, 1.968 + h / 2, zb + 0.13, 0.004)); const cam = group(g, 0.35, 1.97, zb + 0.13); box(cam, 0.15, 0.09, 0.06, M.black(), 0, 0.045, 0); cyl(cam, 0.032, 0.036, 0.05, M.steel(), 0, 0.045, 0.05).rotation.x = Math.PI / 2;
  // poste du joueur : tapis de travail au sol
  const mat = box(g, 2.5, 0.012, 2.7, flat('#211d2a', { roughness: 0.95 }), -2.95, 0.006, -1.9, 0.004); mat.castShadow = false;
  I.frame(g, [0, 1, 2, 3, 4, 5], 0.84, 1.08, -4.965, 1.88, -1.2, Math.PI / 2); wallArt(g); details(g, zb); decor(g, zb);
  bake(g); col = fixedCol; colliders.length = 0; colliders.push(...fixedCol, ...roomCol);
  W.bulbs[2].intensity = S.room > 0 ? 12 : 0; W.bulbs[3].intensity = S.room > 1 ? 12 : 0; stations();
  if (W.gearNeon) W.gearNeon.position.set(-2.9, 2.1, zb + 0.09); if (W.stock) updateGear();
}
/** Petits objets du quotidien, qui rendent le salon habité. */
function details(g, zb) {
  const w = M.white(), bk = M.black(), st = M.steel(), co = flat('#c47a45', { metalness: 1, roughness: 0.32 }), br = M.brass(), A = (k, ...a) => memoMat('det' + k, () => art(...a));
  const plug = (x, y, z, ry, n = 1) => { const q = group(g, x, y, z, ry); box(q, 0.082 * n, 0.082, 0.011, w, 0, 0, 0.005, 0.004); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.08; torus(q, 0.024, 0.002, flat('#d8d2c6'), a, 0, 0.011); const c = cyl(q, 0.022, 0.022, 0.002, flat('#e4ded2'), a, 0, 0.0105, 24); c.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const h = cyl(q, 0.003, 0.003, 0.003, bk, a + s * 0.0095, 0, 0.0115, 10); h.rotation.x = Math.PI / 2; } } return q; };
  plug(-4.95, 0.24, -2.9, Math.PI / 2, 2); plug(-4.95, 0.24, 1.5, Math.PI / 2); plug(4.95, 0.24, 0.35, -Math.PI / 2, 2); plug(-0.6, 1.24, zb + 0.012, 0, 2);
  const sw = group(g, 4.955, 1.3, 3.55, -Math.PI / 2); box(sw, 0.085, 0.12, 0.012, w, 0, 0, 0.004, 0.004); box(sw, 0.03, 0.055, 0.012, flat('#e9e3d6'), 0, 0, 0.012, 0.003).rotation.x = 0.12;
  // radiateur en fonte
  const ra = group(g, -4.86, 0, 0.55, Math.PI / 2), iron = flat('#d9d0bd', { roughness: 0.45, metalness: 0.15 }); for (let i = 0; i < 11; i++) { const x = (i - 5) * 0.074; for (const d of [-0.035, 0.035]) { cyl(ra, 0.019, 0.019, 0.56, iron, x, 0.43, d, 14); } for (const y of [0.15, 0.71]) { const b = ball(ra, 0.04, iron, x, y, 0, 18); b.scale.set(0.84, 0.95, 1.5); } } for (const y of [0.15, 0.71]) cyl(ra, 0.014, 0.014, 0.88, iron, 0, y, 0, 14).rotation.z = Math.PI / 2; for (const s of [-1, 1]) box(ra, 0.03, 0.13, 0.12, iron, 0.37 * s, 0.065, 0, 0.01); tube(ra, [[0.42, 0.15, 0], [0.52, 0.15, 0], [0.53, 0.13, 0], [0.53, 0, 0]], 0.011, co); cyl(ra, 0.024, 0.02, 0.05, br, 0.49, 0.18, 0, 18);
  // tuyauterie en cuivre contre la brique
  for (const [x, h] of [[-4.72, 3.0], [-4.63, 3.0]]) { cyl(g, 0.013, 0.013, h, co, x, h / 2, zb + 0.07, 16); for (const y of [0.9, 1.9, 2.8]) { torus(g, 0.016, 0.004, br, x, y, zb + 0.07).rotation.x = Math.PI / 2; box(g, 0.02, 0.02, 0.06, br, x, y, zb + 0.035, 0.004); } } torus(g, 0.045, 0.008, flat('#c8262f', { roughness: 0.4 }), -4.72, 1.35, zb + 0.125); cyl(g, 0.009, 0.009, 0.06, br, -4.72, 1.35, zb + 0.10, 12).rotation.x = Math.PI / 2; for (const a of [0, 1.57]) { const q = box(g, 0.085, 0.009, 0.006, flat('#c8262f', { roughness: 0.4 }), -4.72, 1.35, zb + 0.125, 0.002); q.rotation.z = a; }
  // extincteur
  const ex = group(g, 4.86, 0.42, 3.05), rd = flat('#c4241f', { roughness: 0.22 }); lathe(ex, [[0, 0], [0.062, 0], [0.068, 0.012], [0.068, 0.36], [0.058, 0.41], [0.024, 0.44], [0.022, 0.47], [0, 0.47]], rd); cyl(ex, 0.024, 0.024, 0.03, br, 0, 0.485, 0, 20); box(ex, 0.03, 0.014, 0.13, bk, 0, 0.525, 0.02, 0.004); box(ex, 0.03, 0.012, 0.12, st, 0, 0.500, 0.02, 0.004); tube(ex, [[0, 0.49, -0.02], [-0.03, 0.47, -0.075], [-0.05, 0.3, -0.09], [-0.045, 0.14, -0.08]], 0.009, bk, false, 24); cyl(ex, 0.014, 0.02, 0.07, bk, -0.045, 0.11, -0.08, 16); plane(ex, 0.09, 0.15, A(1, 180, 300, (c, W, H) => { c.fillStyle = '#f7f1e3'; c.fillRect(0, 0, W, H); text(c, 'EAU', W / 2, 40, 50, '#c4241f'); c.fillStyle = '#c4241f'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(44 + i * 46, 110, 18, 0, 7); c.fill(); } c.fillStyle = '#8a8276'; for (let i = 0; i < 8; i++) c.fillRect(24, 156 + i * 15, 130 - (i % 3) * 26, 5); }), -0.0685, 0.23, 0, -Math.PI / 2);
  // coin hygiène : autoclave, bocal de coton, collecteur d'aiguilles, poubelle à pédale
  const au = group(g, 0.62, 0.9, zb + 0.30); au.position.x = 0.94; au.scale.setScalar(0.78); box(au, 0.40, 0.27, 0.36, flat('#e6e4de', { roughness: 0.35 }), 0, 0.145, -0.02, 0.025); const dr = cyl(au, 0.105, 0.105, 0.03, st, -0.05, 0.15, 0.17, 44); dr.rotation.x = Math.PI / 2; torus(au, 0.105, 0.008, bk, -0.05, 0.15, 0.18); box(au, 0.028, 0.10, 0.03, bk, 0.055, 0.15, 0.195, 0.008); plane(au, 0.085, 0.045, A(2, 170, 90, (c, W, H) => { c.fillStyle = '#10231f'; c.fillRect(0, 0, W, H); text(c, '134°', W / 2, H / 2 + 3, 54, '#7ff0c4'); }), 0.135, 0.215, 0.1615); for (let i = 0; i < 3; i++) { const b = cyl(au, 0.010, 0.010, 0.008, [flat('#c8453c'), flat('#2f8a66'), bk][i], 0.108 + i * 0.027, 0.155, 0.163, 16); b.rotation.x = Math.PI / 2; } for (const a of [-0.15, 0.15]) cyl(au, 0.014, 0.014, 0.012, bk, a, 0.004, 0.10, 12);
  const jar = group(g, 0.62, 0.9, zb + 0.30); jar.position.x = 1.69; const gls = memoMat('jar', () => new THREE.MeshPhysicalMaterial({ color: '#eaf5f6', transparent: true, opacity: 0.24, roughness: 0.04, envMapIntensity: 1.7, depthWrite: false })); lathe(jar, [[0, 0], [0.042, 0], [0.046, 0.006], [0.046, 0.105], [0.040, 0.118]], gls, 0, 0, 0, 36).castShadow = false; lathe(jar, [[0.044, 0.116], [0.045, 0.128], [0.02, 0.134], [0.008, 0.138], [0.012, 0.152], [0, 0.156]], st, 0, 0, 0, 32); const cot = flat('#ffffff', { roughness: 1 }); for (let i = 0; i < 16; i++) ball(jar, 0.0165, cot, Math.cos(i * 2.4) * 0.025 * ((i % 4) ? 1 : 0.2), 0.018 + ((i / 5) | 0) * 0.024, Math.sin(i * 2.4) * 0.025 * ((i % 4) ? 1 : 0.2), 14);
  const sh = group(g, -0.38, 0, zb + 0.36), ye = flat('#e9b92a', { roughness: 0.4 }); lathe(sh, [[0, 0], [0.135, 0], [0.14, 0.02], [0.15, 0.50], [0, 0.50]], st, 0, 0, 0, 44); lathe(sh, [[0.153, 0.50], [0.155, 0.525], [0.13, 0.56], [0.05, 0.58], [0, 0.582]], bk, 0, 0, 0, 44); box(sh, 0.10, 0.016, 0.07, bk, 0, 0.03, 0.17, 0.006); void ye; solid(-0.38, zb + 0.36, 0.3, 0.3);
  const ne = group(g, -4.80, 0, -3.05); box(ne, 0.30, 0.62, 0.34, M.wood('#4a2c26'), 0, 0.31, 0, 0.012); for (const y of [0.17, 0.44]) { box(ne, 0.012, 0.22, 0.29, M.wood('#a8683a'), 0.152, y, 0, 0.006); ball(ne, 0.013, br, 0.168, y, 0, 16); } lathe(ne, [[0, 0.62], [0.06, 0.62], [0.066, 0.64], [0.055, 0.75], [0.04, 0.76], [0.038, 0.752], [0, 0.752]], ye, 0, 0, 0.06, 36); plane(ne, 0.07, 0.07, A(3, 128, 128, (c, W) => { c.fillStyle = '#e9b92a'; c.fillRect(0, 0, W, W); c.strokeStyle = '#1c1922'; c.lineWidth = 9; c.beginPath(); c.moveTo(64, 18); c.lineTo(114, 104); c.lineTo(14, 104); c.closePath(); c.stroke(); text(c, '!', 64, 74, 56, '#1c1922'); }), 0.063, 0.69, 0.06, Math.PI / 2); solid(-4.80, -3.05, 0.34, 0.38);
  // enceinte, pile de livres
  const sp = group(ne, 0, 0.62, -0.085); box(sp, 0.15, 0.22, 0.13, M.wood('#2f1d1b'), 0, 0.11, 0, 0.01); for (const [y, r] of [[0.075, 0.046], [0.17, 0.022]]) { const c = cyl(sp, r, r, 0.006, bk, 0.075, y, 0, 32); c.rotation.z = Math.PI / 2; const t = torus(sp, r, 0.004, st, 0.078, y, 0); t.rotation.y = Math.PI / 2; ball(sp, r * 0.42, st, 0.074, y, 0, 18); }
  // paillasson, tableau des tarifs
  const pm = plane(g, 1.05, 0.6, A(4, 700, 400, (c, W, H) => { c.fillStyle = '#2c2530'; c.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#3a3140' : '#201a25'; c.fillRect(Math.random() * W, Math.random() * H, 2, 5); } c.strokeStyle = '#8d2440'; c.lineWidth = 12; c.strokeRect(26, 26, W - 52, H - 52); goth(c, 'Entrez,', W / 2, H / 2 - 50, 130, '#e2d6bd'); goth(c, 'si vous osez', W / 2, H / 2 + 66, 96, '#e2d6bd'); }, { roughness: 1 }), 0, 0.0155, 3.0); pm.rotation.x = -Math.PI / 2; pm.rotation.z = Math.PI;
  const ar = group(g, 4.955, 1.72, 1.15, -Math.PI / 2); box(ar, 0.62, 0.86, 0.03, M.wood('#2f1d1b'), 0, 0, 0.005); plane(ar, 0.55, 0.79, A(5, 550, 790, (c, W, H) => { c.fillStyle = '#1c1922'; c.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { c.fillStyle = '#ffffff06'; c.fillRect(Math.random() * W, Math.random() * H, 160, 14); } goth(c, 'Tarifs', W / 2, 76, 104, '#f3dfae'); c.fillStyle = '#d8ab52'; c.fillRect(110, 132, W - 220, 5); [['Petit motif', 'dès 40 €'], ['Moyen', 'dès 60 €'], ['Grand', 'dès 90 €'], ['Couleur', 'sur devis'], ['Ombrage', 'sur devis'], ['Retouche', 'offerte']].forEach(([a, b], i) => { text(c, a, 40, 204 + i * 84, 42, '#efe9dc', 'left'); text(c, b, W - 40, 204 + i * 84, 38, '#8fd0c0', 'right'); }); text(c, 'Aucun remboursement après minuit', W / 2, 736, 28, '#b8b0a0'); }), 0, 0, 0.0215);
}
function wallArt(g) {
  // horloge, diplôme, planche de skate, fanions
  const c = group(g, 4.955, 2.50, 1.15, -Math.PI / 2); torus(c, 0.19, 0.018, M.black(), 0, 0, 0.015); const f = cyl(c, 0.19, 0.19, 0.01, M.white(), 0, 0, 0.008, 40); f.rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const t = box(c, 0.008, i % 3 ? 0.018 : 0.034, 0.003, M.black(), Math.sin(i * 0.5236) * 0.155, Math.cos(i * 0.5236) * 0.155, 0.016, 0); t.rotation.z = -i * 0.5236; } const h1 = box(c, 0.01, 0.10, 0.003, M.black(), 0.034, 0.034, 0.018, 0); h1.rotation.z = -0.78; box(c, 0.007, 0.14, 0.003, flat('#c8453c'), 0, 0.06, 0.02, 0);
  const dip = art(420, 300, (x, w, h) => { x.fillStyle = '#fbf4e2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b98a3a'; x.lineWidth = 8; x.strokeRect(16, 16, w - 32, h - 32); text(x, 'DIPLÔME', w / 2, 70, 38, '#2b2733'); text(x, 'Hygiène et salubrité', w / 2, 120, 24, '#6a5a48'); x.fillStyle = '#c8453c'; x.beginPath(); x.arc(w - 90, h - 80, 30, 0, 7); x.fill(); x.fillStyle = '#8d8474'; for (let i = 0; i < 3; i++) x.fillRect(70, 160 + i * 24, 200 - i * 30, 5); }); const d = group(g, 4.96, 1.75, 1.95, -Math.PI / 2); box(d, 0.56, 0.42, 0.025, M.wood('#2f1d1b'), 0, 0, 0.005); plane(d, 0.49, 0.35, dip, 0, 0, 0.019);
}

const STAFF_TRAY = { gants: 4, stencil: 5, tracer: 4, remplir: 4, noir: 3, couleur: 4, savon: 2, papier: 5 };
/* ---------- Goodies et emplacements ---------- */
const slotPos = s => [s.x, s.y ?? 0, s.bz === undefined ? s.z : backZ() + s.bz];
const usable = s => (s.room ?? 0) <= S.room;
function decor(g) {
  for (const s of SLOTS) {
    if (!usable(s)) continue; const [x, y, z] = slotPos(s), id = S.place[s.id];
    if (id && GOODIES[id]) { const o = goodie(g, id); o.position.set(x, y, z); o.rotation.y = s.ry; if (s.kind === 'sol') { const b = new THREE.Box3().setFromObject(o); solid((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, Math.min(1.1, b.max.x - b.min.x), Math.min(1.1, b.max.z - b.min.z)); } if (id === 'pentacle' || id === 'chauve_neon' || id === 'chaudron') { const l = W.moods.find(q => !q.userData.used); if (l) { l.userData.used = true; l.color.set({ pentacle: '#b45cff', chauve_neon: '#ff6a3a', chaudron: '#6dff7a' }[id]); l.intensity = 2.4; l.position.set(x, s.kind === 'sol' ? 0.9 : y, z).add(new THREE.Vector3(Math.sin(s.ry) * 0.5, 0, Math.cos(s.ry) * 0.5)); } } }
    else if (s.kind === 'sol') { const m = plane(g, 0.62, 0.62, freeMark(), x, 0.014, z); m.rotation.x = -Math.PI / 2; m.receiveShadow = false; } else if (s.kind === 'mur') { const n = [Math.sin(s.ry) * 0.012, Math.cos(s.ry) * 0.012], m = plane(g, 0.46, 0.46, freeMark(), x + n[0], y, z + n[1], s.ry); m.receiveShadow = false; }
  }
}
/** Zones à viser pour placer ou changer un goodie. */
export function slotBoxes() {
  return SLOTS.filter(usable).map(s => { const [x, y, z] = slotPos(s), item = S.place[s.id], r = { sol: 0.42, mur: 0.36, plafond: 0.5, table: 0.13 }[s.kind], y0 = s.kind === 'sol' ? 0 : s.kind === 'mur' ? y - r : s.kind === 'plafond' ? 2.3 : y, y1 = s.kind === 'sol' ? (item ? 1.6 : 0.25) : s.kind === 'mur' ? y + r : s.kind === 'plafond' ? 3.1 : y + 0.3; return { id: s.id, item, box: new THREE.Box3(new THREE.Vector3(x - r, y0, z - r), new THREE.Vector3(x + r, y1, z + r)) }; });
}
export const trayBox = () => new THREE.Box3(new THREE.Vector3(-2.45, 0.1, -2.62), new THREE.Vector3(-1.79, 1.1, -2.12));
export function makeHeld(k) { const g = group(null); if (k === 'creme') I.cream(g).scale.setScalar(1.3); else if (k === 'bijpierce') I.jewelCard(g, 0, 0, 0, 1); else I.jewelStand(g, 0, 0, 0, 0); return bake(g); }
export function makeBasket(load) { return bake(I.basket(null, load)); }
export function updateTray() { if (W.tray) { scene.remove(W.tray); W.tray.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); } const [x, z] = STATIONS[0]; W.tray = group(scene, x + 0.98, 0, z - 0.62); I.trayLoad(W.tray, S.tray); bake(W.tray); }

/* ---------- Postes ---------- */
function stations() {
  if (W.posts) { W.posts.forEach(p => { scene.remove(p); p.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); }); } W.posts = []; col = roomCol;
  STATIONS.forEach(([x, z], i) => { if (i > 0 && !S.team.some(t => t.post === i)) return; detail.k = i ? 0.6 : 1; const g = group(scene, x, 0, z), t = i ? Math.min(1, S.gear.chaise) : S.gear.chaise; I.chair(g, t, CHAIRS[i ? (S.style.chair + i) % CHAIRS.length : S.style.chair].c); const tr = I.trolley(g, 0.98, -0.62, i ? 1 : S.gear.machine); if (i) I.trayLoad(tr, STAFF_TRAY); I.stool(g, 1.02, 0.18); I.lampArm(g, -1.05, -0.75); bake(g); W.posts.push(g); if (i === 0) W.chair = g; solid(x, z + 0.05, 0.98, 1.9); solid(x + 0.98, z - 0.62, 0.68, 0.48); });
  detail.k = 1; col = fixedCol; colliders.length = 0; colliders.push(...fixedCol, ...roomCol);
}

/* ---------- Façade et rue ---------- */
function facade(p) {
  const fr = flat('#14111a', { roughness: 0.4 }), tl = M.paint(NOIR), wd = flat(PRUNE, { roughness: 0.5 });
  for (const s of [-1, 1]) { box(p, 4.32, 0.70, 0.2, tl, 2.84 * s, 0.35, 4, 0.01); for (let i = 0; i < 4; i++) for (const zz of [-0.105, 0.105]) { const cx = (1.24 + i * 1.07) * s; box(p, 0.88, 0.03, 0.02, wd, cx, 0.60, 4 + zz, 0.005); box(p, 0.88, 0.03, 0.02, wd, cx, 0.14, 4 + zz, 0.005); for (const k of [-0.43, 0.43]) box(p, 0.03, 0.48, 0.02, wd, cx + k, 0.37, 4 + zz, 0.005); } box(p, 4.36, 0.055, 0.40, wd, 2.84 * s, 0.73, 4, 0.012); const gl = plane(p, 4.3, 1.75, M.glass(), 2.84 * s, 1.63, 4); gl.receiveShadow = false; for (const x of [0.72, 2.84, 4.95]) box(p, 0.08, 1.8, 0.12, fr, x * s, 1.62, 4, 0.012); box(p, 4.32, 0.07, 0.12, fr, 2.84 * s, 2.5, 4, 0.012); box(p, 4.32, 0.03, 0.05, fr, 2.84 * s, 2.12, 4, 0.008); }
  box(p, 10.4, 1.1, 0.26, M.paint(NOIR), 0, 3.06, 4.02, 0); for (const x of [-0.7, 0.7]) box(p, 0.11, 2.52, 0.2, fr, x, 1.26, 4, 0.012); box(p, 1.5, 0.09, 0.2, fr, 0, 2.5, 4, 0.012);
  const go = M.gold(); for (const x of [-5.08, -0.82, 0.82, 5.08]) { lathe(p, [[0.09, 0], [0.09, 0.12], [0.055, 0.18], [0.05, 0.9], [0.05, 2.1], [0.075, 2.2], [0.09, 2.3], [0.10, 2.42], [0, 2.44]], fr, x, 0, 4.16, 24); torus(p, 0.058, 0.009, go, x, 0.95, 4.16).rotation.x = Math.PI / 2; torus(p, 0.074, 0.010, go, x, 2.2, 4.16).rotation.x = Math.PI / 2; }
  const og = new THREE.Shape([[-0.72, 0], [0.72, 0], [0.72, 0.62], [-0.72, 0.62]].map(q => new THREE.Vector2(...q))); void og;
  const t = W.vitrineMat = memoMat('vit', () => { const m = art(1024, 384, () => {}); m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; return m; }); plane(p, 2.3, 0.86, t, -2.84, 1.58, 4.03);
  const web = memoMat('toile', () => { const m = art(256, 256, (c, w) => { c.strokeStyle = '#efeaf6'; c.lineWidth = 2; for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 12; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * w, Math.sin(a) * w); c.stroke(); } for (let r = 1; r < 7; r++) { c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 12, q = r * 38; if (!i) c.moveTo(q, 0); else { const b = a - Math.PI / 24; c.quadraticCurveTo(Math.cos(b) * q * 0.88, Math.sin(b) * q * 0.88, Math.cos(a) * q, Math.sin(a) * q); } } c.stroke(); } }); m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; m.opacity = 0.75; return m; }); plane(p, 0.7, 0.7, web, 1.12, 2.10, 4.035); plane(p, 0.7, 0.7, web, -4.56, 2.10, 4.035);
  solid(-2.85, 4, 4.3, 0.3); solid(2.85, 4, 4.3, 0.3);
  box(p, 10.5, 3.6, 8, flat('#2a2430'), 0, 5.4, 0, 0); building(p, 0, 4.14, { w: 10.5, floors: 3, upper: true, wall: M.bricks('#4d434f'), stone: '#8f8797', trim: '#17141c', kind: 2, slate: '#3a3648', seed: 7 }); box(p, 10.7, 0.14, 0.42, M.concrete('#8f8797'), 0, 3.62, 4.18, 0.02); for (let i = 0; i < 24; i++) box(p, 0.12, 0.14, 0.24, M.concrete('#8f8797'), -5.06 + i * 0.44, 3.50, 4.2, 0.015);
  for (let i = 0; i < 20; i++) { const m = i % 2 ? flat(PRUNE, { roughness: 0.95 }) : flat('#17141c', { roughness: 0.95 }), x = -4.75 + i * 0.5; if (Math.abs(x) < 0.8) continue; const a = box(p, 0.5, 0.02, 1.0, m, x, 2.66, 4.60, 0); a.rotation.x = 0.36; const e = new THREE.Mesh(scallop(), m); e.position.set(x, 2.48, 5.065); e.castShadow = true; p.add(e); }
  // lanternes de part et d'autre de la porte
  for (const s of [-1, 1]) { const l = group(p, s * 1.0, 2.12, 4.34); tube(p, [[s * 1.0, 2.40, 4.14], [s * 1.0, 2.52, 4.24], [s * 1.0, 2.46, 4.34]], 0.012, M.iron(), false, 10); lathe(l, [[0.05, 0], [0.085, 0.22]], M.glow('#ffb45a', 1.35), 0, 0, 0, 6).castShadow = false; lathe(l, [[0.11, 0], [0.05, 0.09], [0.012, 0.13], [0, 0.14]], M.iron(), 0, 0.22, 0, 6); lathe(l, [[0, -0.05], [0.055, 0]], M.iron(), 0, 0, 0, 6); }
}
let scal; const scallop = () => { if (!scal) { const q = new THREE.Shape(); q.moveTo(-0.25, 0.06); q.lineTo(0.25, 0.06); q.lineTo(0.25, -0.06); q.quadraticCurveTo(0.12, -0.10, 0, -0.24); q.quadraticCurveTo(-0.12, -0.10, -0.25, -0.06); scal = new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false }); } return scal; };
/** Enseigne au nom du salon : pancarte à découpe gothique, néon violet, crâne et chauves-souris. */
function nameSign() {
  const g = W.nameSign = group(scene, 0, 3.12, 4.30), O = [[-2.5, -0.36], [2.5, -0.36], [2.72, -0.20], [2.72, 0.20], [2.5, 0.34], [1.0, 0.38], [0.5, 0.52], [0, 0.72], [-0.5, 0.52], [-1.0, 0.38], [-2.5, 0.34], [-2.72, 0.20], [-2.72, -0.20]], S2 = k => new THREE.Shape(O.map(([x, y]) => new THREE.Vector2(x * (1 - k * 0.012), y * (1 - k * 0.09)))), ex = (s, d, m, z) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), m); o.position.z = z; o.castShadow = true; g.add(o); };
  ex(S2(0), 0.07, M.wood('#2b1a18'), 0); ex(S2(1), 0.012, M.gold(), 0.075); ex(S2(1.5), 0.012, M.paint('#1d1628'), 0.085); W.nameMat = art(2048, 256, () => {}); Object.assign(W.nameMat, { transparent: true, emissive: new THREE.Color('#ffffff'), emissiveMap: W.nameMat.map, emissiveIntensity: 0.75 }); plane(g, 4.7, 0.5875, W.nameMat, 0, -0.03, 0.128).userData.live = true;
  const v = M.glow('#a45cff', 1.7); tube(g, [...O, O[0]].map(([x, y]) => [x * 1.02, y * 1.09, 0.04]), 0.014, v, false, 180).castShadow = false; skull(g, 0, 0.50, 0.12, 1.5); for (const s of [-1, 1]) { const b = new THREE.Shape([[0, 0.03], [0.05, 0.07], [0.16, 0.12], [0.34, 0.11], [0.50, 0.02], [0.36, -0.03], [0.27, 0.0], [0.20, -0.08], [0.12, -0.02], [0, -0.12]].map(([x, y]) => new THREE.Vector2(x * s * 0.9 + s * 0.09, y * 0.9))); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(b, { depth: 0.02, bevelEnabled: false }), flat('#120f18', { side: THREE.DoubleSide })); o.position.set(0, 0.56, 0.10); g.add(o); }
  bake(g); const l = new THREE.PointLight('#a45cff', 5, 6, 1.4); l.position.set(0, 3.0, 5.3); scene.add(l);
}
export function setName() {
  const n = S.name, c = W.nameMat.map.image, x = c.getContext('2d'); x.clearRect(0, 0, 2048, 256); let z = 210; x.font = `${z}px ${GOTH}`; const w = x.measureText(n).width; if (w > 1900) z *= 1900 / w; x.shadowColor = '#c89aff'; x.shadowBlur = 26; goth(x, n, 1024, 134, z, '#f6e8d0'); x.shadowBlur = 0; W.nameMat.map.needsUpdate = true;
  const d = W.vitrineMat.map.image, y = d.getContext('2d'); y.clearRect(0, 0, 1024, 384); let q = 170; y.font = `${q}px ${GOTH}`; const k = y.measureText(n).width; if (k > 960) q *= 960 / k; goth(y, n, 512, 130, q, '#ead9b0'); y.fillStyle = '#ead9b0'; y.fillRect(180, 226, 664, 4); goth(y, 'Tatouage sur mesure', 512, 300, 88, '#ead9b0'); W.vitrineMat.map.needsUpdate = true;
}
/* ---------- Mobilier fixe ---------- */
function reception(p) {
  const g = group(p, 2.65, 0, 1.0), wd = M.wood('#4a2c26'), tl = M.paint(NOIR), top = M.wood('#6b3a2a');
  box(g, 0.66, 0.96, 2.06, tl, 0.02, 0.50, 0, 0.02); box(g, 0.60, 0.08, 2.0, M.black(), 0.02, 0.04, 0, 0); box(g, 0.90, 0.055, 2.28, top, 0, 1.01, 0, 0.02); for (let i = 0; i < 26; i++) box(g, 0.035, 0.84, 0.048, wd, -0.325, 0.52, -0.99 + i * 0.0792, 0.008); box(g, 0.04, 0.02, 2.0, M.glow('#ffd08a', 1.5), -0.335, 0.975, 0, 0); for (let i = 0; i < 3; i++) { box(g, 0.02, 0.24, 0.56, wd, 0.36, 0.78, -0.66 + i * 0.66, 0.008); cyl(g, 0.007, 0.007, 0.16, M.brass(), 0.385, 0.80, -0.66 + i * 0.66, 10).rotation.x = Math.PI / 2; } solid(2.65, 1.0, 0.9, 2.28);
  const pc = W.pc = group(g, 0.04, 1.037, -0.5); const scr = memoMat('scr', () => { const m = art(512, 300, (c, w, h) => { c.fillStyle = '#1d1826'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1c34'; c.fillRect(0, 0, w, 56); goth(c, 'Fournitures du Corbeau', 24, 30, 40, '#fff', 'left'); ['#7a4fb8', '#b5303c', '#2f8a66', '#d9486f'].forEach((k, i) => { c.fillStyle = '#2d2639'; c.beginPath(); c.roundRect(22 + i * 120, 78, 108, 196, 14); c.fill(); c.fillStyle = k; c.beginPath(); c.roundRect(38 + i * 120, 94, 76, 90, 10); c.fill(); c.fillStyle = '#e8b13a'; c.beginPath(); c.roundRect(38 + i * 120, 222, 76, 34, 10); c.fill(); }); }); return new THREE.MeshBasicMaterial({ map: m.map, color: '#d8d4cc' }); });
  box(pc, 0.022, 0.37, 0.60, M.black(), -0.06, 0.35, 0, 0.008); plane(pc, 0.575, 0.337, scr, -0.0485, 0.355, 0, Math.PI / 2); box(pc, 0.02, 0.22, 0.05, M.steel(), -0.085, 0.14, 0, 0.006); cyl(pc, 0.11, 0.115, 0.012, M.steel(), -0.07, 0.006, 0, 32); box(pc, 0.13, 0.014, 0.40, M.white(), 0.17, 0.008, 0.02, 0.005); for (let i = 0; i < 4; i++) for (let j = 0; j < 13; j++) box(pc, 0.022, 0.006, 0.022, flat('#dcd5c6'), 0.125 + i * 0.029, 0.017, -0.15 + j * 0.0285, 0.002); const ms = ball(pc, 0.03, M.white(), 0.18, 0.01, 0.31, 16); ms.scale.set(1.4, 0.7, 0.9);
  // terminal, sonnette, pot à crayons, carnet, café
  const t = group(g, -0.1, 1.037, 0.42, -0.3); const tt = box(t, 0.09, 0.03, 0.17, M.black(), 0, 0.03, 0, 0.01); tt.rotation.z = 0.25; box(t, 0.05, 0.003, 0.07, M.glow('#9fe3d0'), -0.008, 0.049, -0.035, 0).rotation.z = 0.25; lathe(g, [[0, 0], [0.045, 0], [0.045, 0.006], [0.04, 0.01], [0.036, 0.03], [0.012, 0.042], [0, 0.043]], M.brass(), -0.25, 1.037, 0.08); ball(g, 0.007, M.brass(), -0.25, 1.086, 0.08, 10);
  lathe(g, [[0, 0], [0.038, 0], [0.042, 0.10], [0.037, 0.10], [0.034, 0.01], [0, 0.01]], flat('#a53a32', { roughness: 0.4 }), 0.05, 1.037, 0.82); ['#e8ae17', '#2b5fb8', '#c8453c', '#2f8f4e'].forEach((c, i) => { const q = cyl(g, 0.0045, 0.0045, 0.18, flat(c), 0.05 + Math.cos(i * 1.6) * 0.016, 1.14, 0.82 + Math.sin(i * 1.6) * 0.016, 6); q.rotation.set(Math.sin(i * 1.6) * 0.18, 0, -Math.cos(i * 1.6) * 0.18); }); const bk = group(g, 0.12, 1.04, 0.50, 0.35); for (const s of [-1, 1]) { const q = box(bk, 0.24, 0.012, 0.17, flat('#f7f0df'), 0, 0.012, s * 0.087, 0.003); q.rotation.x = s * -0.06; } box(bk, 0.25, 0.006, 0.36, flat('#3a2a22'), 0, 0.003, 0, 0.002); lathe(g, [[0, 0], [0.034, 0], [0.04, 0.085], [0.036, 0.085], [0.031, 0.01], [0, 0.01]], M.white(), 0.24, 1.037, 0.88); lathe(g, [[0.036, 0.07], [0, 0.07]], flat('#3a2214', { roughness: 0.2 }), 0.24, 1.037, 0.88);
  I.stool(p, 3.75, 1.25, '#6a1a34'); solid(3.85, 1.25, 0.4, 0.4); W.deskG = g;
}
function waiting(p) {
  const g = group(p, -2.55, 0, 3.32), L = M.velvet('#6a1a34'), wd = M.wood('#2f1d1b'); // canapé chesterfield en velours
  box(g, 2.62, 0.2, 0.74, L, 0, 0.27, 0, 0.05); for (let i = -1; i < 2; i++) box(g, 0.78, 0.15, 0.62, L, i * 0.79, 0.43, -0.05, 0.06); box(g, 2.62, 0.5, 0.17, L, 0, 0.60, 0.33, 0.07); const rl = cyl(g, 0.085, 0.085, 2.5, L, 0, 0.84, 0.35, 24); rl.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { box(g, 0.17, 0.42, 0.72, L, 1.27 * s, 0.42, 0, 0.06); const a = cyl(g, 0.10, 0.10, 0.70, L, 1.29 * s, 0.64, 0, 24); a.rotation.x = Math.PI / 2; const e = cyl(g, 0.05, 0.05, 0.01, M.brass(), 1.29 * s, 0.64, -0.352, 18); e.rotation.x = Math.PI / 2; } for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) ball(g, 0.013, M.brass(), -1.08 + i * 0.27 + (j ? 0.06 : 0), 0.60 + j * 0.13, 0.243, 8); for (const a of [-1.2, 1.2]) for (const b of [-0.3, 0.3]) lathe(g, [[0, 0], [0.018, 0], [0.035, 0.16], [0, 0.17]], wd, a, 0, b); const cu = box(g, 0.38, 0.38, 0.13, M.velvet('#4b2a6b'), 0.98, 0.68, 0.13, 0.06); cu.rotation.set(-0.25, -0.1, 0.12); const c2 = box(g, 0.34, 0.34, 0.12, M.velvet('#1d1a26'), -1.0, 0.66, 0.14, 0.055); c2.rotation.set(-0.25, 0.1, -0.1); solid(-2.55, 3.37, 2.95, 0.84);
  const t = group(p, -2.6, 0, 1.55); lathe(t, [[0, 0.40], [0.44, 0.40], [0.455, 0.415], [0.44, 0.43], [0, 0.43]], M.wood('#4a2c26'), 0, 0, 0, 40); for (let i = 0; i < 3; i++) { const a = i * 2.094; tube(t, [[Math.cos(a) * 0.12, 0.40, Math.sin(a) * 0.12], [Math.cos(a) * 0.3, 0.0, Math.sin(a) * 0.3]], 0.014, M.black(), false, 4); } solid(-2.6, 1.55, 0.8, 0.8);
  [['#c8453c', 0.2, 'ENCRES'], ['#1f6f6d', -0.35, 'PEAU'], ['#e8ae17', 0.7, 'FLASH']].forEach(([c, r, s], i) => { const b = group(t, -0.12 + i * 0.02, 0.436 + i * 0.012, -0.05, r); box(b, 0.21, 0.010, 0.28, flat(c, { roughness: 0.35 }), 0, 0, 0, 0.002); const m = memoMat('mag' + s, () => art(210, 280, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); text(x, s, w / 2, 40, 40); x.fillStyle = '#fff6e5'; x.beginPath(); x.arc(w / 2, 165, 66, 0, 7); x.fill(); x.fillStyle = '#26232d'; x.beginPath(); x.moveTo(w / 2, 115); x.lineTo(w / 2 + 30, 185); x.arc(w / 2, 185, 30, 0, Math.PI); x.fill(); }, { roughness: 0.3 })); const q = plane(b, 0.206, 0.276, m, 0, 0.0056, 0); q.rotation.x = -Math.PI / 2; }); lathe(t, [[0, 0], [0.032, 0], [0.038, 0.08], [0.034, 0.08], [0.029, 0.01], [0, 0.01]], M.white(), 0.2, 0.43, 0.12);
  const f = group(p, 0, 0, 3.0); box(f, 1.15, 0.014, 0.7, flat('#3b3631', { roughness: 1 }), 0, 0.007, 0, 0.004); const cm = group(p, 4.55, 0, 3.55); lathe(cm, [[0, 0], [0.17, 0], [0.17, 0.02], [0.03, 0.05], [0.022, 1.7], [0, 1.72]], wd); for (let i = 0; i < 6; i++) { const a = i * 1.047; tube(cm, [[0, 1.55, 0], [Math.cos(a) * 0.09, 1.56, Math.sin(a) * 0.09], [Math.cos(a) * 0.14, 1.64, Math.sin(a) * 0.14]], 0.010, M.brass(), false, 8); } const jk = box(cm, 0.34, 0.68, 0.13, M.leather('#1b1922'), -0.13, 1.2, -0.08, 0.06); jk.rotation.y = 0.6; solid(4.55, 3.55, 0.35, 0.35);
}
function unit(p, x, z, ry, w, title, c) {
  const g = group(p, x, 0, z, ry), wd = M.wood('#4a2c26'), dk = M.wood('#2f1d1b'); for (const s of [-1, 1]) for (const d of [-0.18, 0.18]) box(g, 0.035, 2.1, 0.035, M.black(), (w / 2) * s, 1.05, d, 0.005); for (const y of [0.14, 0.68, 1.22, 1.76]) { box(g, w, 0.035, 0.42, wd, 0, y, 0, 0.008); box(g, w, 0.05, 0.02, dk, 0, y - 0.005, 0.212, 0.004); } box(g, w - 0.02, 1.95, 0.015, memoMat('unitback', () => { const m = M.wood('#5a3a34').clone(); m.emissive.set('#3a2030'); m.emissiveIntensity = 0.4; return m; }), 0, 1.05, -0.2, 0); for (const y of [0.14, 0.68, 1.22, 1.76]) for (const q of [-1, 1]) box(g, 0.03, 0.05, 0.36, M.brass(), (w / 2 - 0.03) * q, y - 0.035, 0, 0.004); for (const y of [0.655, 1.195, 1.735]) box(g, w - 0.1, 0.006, 0.02, M.glow('#ffe0ac', 2.0), 0, y, 0.17, 0); box(g, Math.min(w, 1.1), 0.24, 0.05, dk, 0, 2.14, 0.12, 0.01); plane(g, Math.min(w, 1.1) - 0.06, 0.19, art(560, 104, (a, W_, h) => { a.fillStyle = c; a.fillRect(0, 0, W_, h); goth(a, title, W_ / 2, h / 2 + 4, 84, '#f7e9c8'); }), 0, 2.14, 0.147); return g;
}
function shelves(p) { unit(p, 4.72, -3.0, -Math.PI / 2, 1.7, 'Réserve', '#3b2350'); unit(p, 4.72, -1.0, -Math.PI / 2, 1.5, 'Soins et bijoux', '#6a1a34'); solid(4.74, -3.0, 0.5, 1.8); solid(4.74, -1.0, 0.5, 1.6); }

/* ---------- Éléments mobiles ---------- */
function door() {
  const d = W.door = group(scene, -0.64, 0, 4), w = M.wood('#2f1d1b'); for (const x of [0.055, 1.225]) box(d, 0.11, 2.38, 0.055, w, x, 1.21, 0, 0.012); box(d, 1.08, 0.46, 0.055, w, 0.64, 0.25, 0, 0.012); box(d, 1.08, 0.12, 0.055, w, 0.64, 2.33, 0, 0.012); box(d, 1.08, 0.07, 0.055, w, 0.64, 1.0, 0, 0.01); for (const s of [-1, 1]) { box(d, 0.8, 0.26, 0.02, M.wood(), 0.64, 0.25, s * 0.026, 0.008); tube(d, [[1.18, 1.0, s * 0.03], [1.18, 1.02, s * 0.08], [1.18, 1.38, s * 0.08], [1.18, 1.4, s * 0.03]], 0.012, M.brass(), false, 16); } plane(d, 1.08, 1.82, M.glass(), 0.64, 1.38, 0); bake(d);
}
function live() {
  const st = (t, bg) => art(512, 256, (c, w, h) => { c.fillStyle = '#17141c'; c.fillRect(0, 0, w, h); c.fillStyle = bg; c.beginPath(); c.roundRect(16, 16, w - 32, h - 32, 26); c.fill(); goth(c, t, w / 2, h / 2 + 4, 158, '#fff6e2'); });
  W.signMat = [st('Fermé', '#7a1c34'), st('Ouvert', '#2c6a50')]; const sg = W.sign = group(scene, 1.32, 1.62, 3.9); W.signFaces = [0, Math.PI].map(r => plane(sg, 0.62, 0.31, W.signMat[0], 0, 0, r ? -0.016 : 0.016, r)); box(sg, 0.66, 0.35, 0.026, M.wood('#2f1d1b'), 0, 0, 0, 0.008); for (const x of [-0.2, 0.2]) cyl(sg, 0.004, 0.004, 0.7, M.brass(), x, 0.5, 0, 6);
  W.stock = group(scene, 4.72, 0, -3.0, -Math.PI / 2); W.vitrine = group(scene, 4.72, 0, -1.0, -Math.PI / 2);
  const ds = [[-4.35, -3.2, 1.0, 0], [-0.62, 3.35, 0.8, 1], [3.4, 3.55, 0.8, 0]]; W.gearPlants = group(scene); ds.forEach(a => I.plant(W.gearPlants, ...a)); bake(W.gearPlants); W.gearRug = rugMesh(scene, 2.9, 1.95); W.gearRug.position.set(-0.4, 0, 0.55);
  W.gearNeon = neonHeart(scene); const nl = new THREE.PointLight('#ff6f90', 2.6, 4.5, 1.4); nl.position.z = 0.45; W.gearNeon.add(nl);
  const P = W.gearPosters = group(scene); I.frame(P, [6, 7, 8, 9, 10, 11], 0.84, 1.08, -4.965, 1.88, -0.05, Math.PI / 2); I.frame(P, [12, 13], 0.62, 0.62, -4.965, 2.1, 1.0, Math.PI / 2); I.frame(P, [15], 0.5, 0.62, -4.965, 1.85, 1.85, Math.PI / 2, '#8a6a34'); I.frame(P, [14], 0.5, 0.62, -4.965, 1.85, 2.55, Math.PI / 2, '#8a6a34'); I.frame(P, [13, 9, 12, 14], 0.8, 0.8, 4.965, 2.0, 2.85, -Math.PI / 2);
}
/** Rangement de la réserve : deux produits par rangée, chacun dans sa case étiquetée. */
const ROWS = [[1.7775, 'gants', 'stencil'], [1.2375, 'tracer', 'remplir'], [0.6975, 'noir', 'couleur'], [0.1575, 'savon', 'piercing', 'papier']], cellX = (i, n) => (n === 3 ? (i - 1) * 0.56 : i ? 0.42 : -0.42);
export const CELLS = ROWS.flatMap(([y, ...ks]) => ks.map((kind, i) => { const z = -3 + cellX(i, ks.length), w = ks.length === 3 ? 0.275 : 0.41; return { kind, box: new THREE.Box3(new THREE.Vector3(4.46, y - 0.04, z - w), new THREE.Vector3(4.98, y + 0.44, z + w)) }; }));
/** Rayon de vente : un article par étagère. */
const GOODS = [['creme', 1.24], ['bijpierce', 0.70], ['bijoux', 0.16]];
export const RAYON = GOODS.map(([kind, y]) => ({ kind, box: new THREE.Box3(new THREE.Vector3(4.46, y - 0.05, -1.72), new THREE.Vector3(4.98, y + 0.42, -0.28)) }));
/** Unités par article exposé, colonnes, pas en x, pas en z, étages. */
const SHOW = { gants: [5, 3, 0.25, 0, 3, 0.077], stencil: [4, 4, 0.19, 0, 5, 0.031], tracer: [2, 5, 0.15, 0.10, 2, 0.099], remplir: [2, 5, 0.15, 0.10, 2, 0.099], noir: [1, 9, 0.082, 0.085, 1, 0], couleur: [1, 9, 0.082, 0.085, 1, 0], savon: [2, 5, 0.105, 0.11, 1, 0], papier: [3, 3, 0.15, 0.14, 1, 0], piercing: [2, 3, 0.15, 0.12, 2, 0.071] };
export function updateStock() {
  detail.k = 0.6; for (const g of [W.stock, W.vitrine]) { g.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); g.clear(); }
  for (const [y, ...ks] of ROWS) ks.forEach((k, i) => {
    const cx = cellX(i, ks.length), [u, cols, dx, dz, lev, dy] = SHOW[k], n = Math.min(Math.ceil(S.stock[k] / u), cols * (dz ? 2 : 1) * lev); const per = cols * lev; for (let q = 0; q < n; q++) { const c = ((q / lev) | 0) % cols, l = q % lev, d = (q / per) | 0; I.retail[k](W.stock, cx + (c - (cols - 1) / 2) * dx, y + l * dy, (dz ? 0.10 : 0.04) - d * dz, q); }
    const lb = plane(W.stock, 0.34, 0.042, memoMat('et' + k, () => art(680, 84, (c, w, h) => { c.fillStyle = '#e2d6bd'; c.fillRect(0, 0, w, h); c.fillStyle = PRODUCTS[k].color; c.fillRect(0, 0, 18, h); goth(c, PRODUCTS[k].name, w / 2 + 8, h / 2 + 2, 62, '#1d1826'); })), cx, y - 0.022, 0.224); lb.receiveShadow = false;
  });
  GOODS.forEach(([k, y]) => {
    const n = Math.min(S.stock[k], k === 'creme' ? 16 : k === 'bijpierce' ? 14 : 8); for (let i = 0; i < n; i++) { if (k === 'creme') I.cream(W.vitrine, -0.58 + (i % 8) * 0.165, y, 0.1 - ((i / 8) | 0) * 0.13).scale.setScalar(1.4); else if (k === 'bijpierce') I.jewelCard(W.vitrine, -0.57 + (i % 7) * 0.19, y, 0.1 - ((i / 7) | 0) * 0.13, i); else I.jewelStand(W.vitrine, -0.58 + i * 0.166, y, 0.03, i); }
    const lb = plane(W.vitrine, 0.42, 0.046, memoMat('ry' + k, () => art(760, 84, (c, w, h) => { c.fillStyle = '#e2d6bd'; c.fillRect(0, 0, w, h); c.fillStyle = PRODUCTS[k].color; c.fillRect(0, 0, 18, h); goth(c, `${PRODUCTS[k].name}, dès ${{ creme: 15, bijpierce: 18, bijoux: 26 }[k]} €`, w / 2 + 8, h / 2 + 2, 54, '#1d1826'); })), 0, y - 0.022, 0.224); lb.receiveShadow = false;
  }); detail.k = 1; bake(W.stock); bake(W.vitrine);
}
export function updateGear() { W.gearPlants.visible = !!S.gear.plante; W.gearRug.visible = !!S.gear.tapis; W.gearNeon.visible = !!S.gear.neon; W.gearPosters.visible = !!S.gear.affiches; W.gearNeon.position.set(-2.9, 2.1, backZ() + 0.09); }
export function refit() { buildRoom(); updateGear(); }
export function setSign(open) { W.signFaces.forEach(f => { f.material = W.signMat[open ? 1 : 0]; }); }
export function makeBox(kind) { const p = PRODUCTS[kind]; return bake(I.carton(null, p.color, p.short, p.qty)); }

const cA = new THREE.Color(), cB = new THREE.Color('#ff7a4a'), fA = new THREE.Color('#b9a6b8'), fB = new THREE.Color('#5a3560');
export function updateLight() {
  const t = Math.max(0, Math.min(1, (S.clock - OPEN_MIN) / (CLOSE_MIN - OPEN_MIN))), dusk = Math.max(0, (t - 0.55) / 0.45);
  W.sun.position.set(-7 + t * 14, 9 - dusk * 5, 12); W.sun.color.copy(cA.set('#ffdcb8')).lerp(cB, dusk * 0.85); W.sun.intensity = 2.7 - dusk * 2.0; W.hemi.intensity = 0.62 - dusk * 0.26; W.key.intensity = 26 + dusk * 5;
  skyMats[1].opacity = dusk; scene.fog.color.copy(fA).lerp(fB, dusk); for (const m of winMats) m.emissiveIntensity = 0.25 + dusk * 0.95; for (const m of lampMats) m.emissiveIntensity = 0.5 + dusk * 2.2;
}
export { drive };
