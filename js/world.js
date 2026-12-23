// Le salon, la rue, les meubles et les stocks visibles.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { mat, tex, texMat, shade } from './mats.js';
import { DESIGNS, drawDesign } from './designs.js';
import { S, PRODUCTS, CLOSE_MIN, OPEN_MIN } from './state.js';

export const scene = new THREE.Scene();
export const colliders = [];     // { x0, x1, z0, z1 }
export const SPOT = {
  counter: [1.75, 1.0], door: [0, 3.45], inside: [0, 2.3], out: [0, 5.3], chair: [-2.65, -1.75], chairSide: [-1.35, -0.75],
  seats: [[-1.75, 3.05], [-2.55, 3.05], [-3.35, 3.05]], drop: [1.75, 5.0],
};
export const W = {};             // références utiles aux autres modules

const geoCache = new Map();
function box(w, h, d, m, x, y, z, parent = scene, r = 0.025) {
  const k = [w, h, d, r].join();
  if (!geoCache.has(k)) geoCache.set(k, r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d));
  const o = new THREE.Mesh(geoCache.get(k), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
function cyl(r0, r1, h, m, x, y, z, parent = scene, seg = 24) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
function ball(r, m, x, y, z, parent = scene, sy = 1) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m);
  o.position.set(x, y, z); o.scale.y = sy; o.castShadow = true; parent.add(o); return o;
}
function plane(w, h, m, x, y, z, ry = 0, parent = scene) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; parent.add(o); return o;
}
const group = (x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
const solid = (x, z, w, d) => colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });

const rnd = (i => () => { i = (i * 16807) % 2147483647; return i / 2147483647; })(77);
const planks = (base, rx, ry) => tex(512, 512, (c, w, h) => {
  for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++) {
    const y = r * 64, x = ((r % 2) * 128 + k * 256), a = 0.88 + rnd() * 0.22;
    for (const ox of [0, -w]) {
      c.fillStyle = shade(base, a); c.fillRect(x + ox, y, 256, 64);
      c.strokeStyle = shade(base, a * 0.9); c.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const yy = y + 8 + rnd() * 48; c.beginPath(); c.moveTo(x + ox + 6, yy); c.bezierCurveTo(x + ox + 80, yy + 6, x + ox + 170, yy - 6, x + ox + 250, yy); c.stroke(); }
      c.strokeStyle = shade(base, 0.62); c.lineWidth = 2.5; c.strokeRect(x + ox, y, 256, 64);
    }
  }
}, rx, ry);
const bricks = (base, rx, ry) => tex(256, 256, (c, w) => {
  c.fillStyle = shade(base, 0.72); c.fillRect(0, 0, w, w);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 4; k++) { c.fillStyle = shade(base, 0.9 + rnd() * 0.2); c.fillRect(k * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); }
}, rx, ry);
const slabs = tex(256, 256, (c, w) => {
  c.fillStyle = '#c9c4bb'; c.fillRect(0, 0, w, w); c.strokeStyle = '#a9a49b'; c.lineWidth = 5; c.strokeRect(0, 0, w, w);
  for (let i = 0; i < 90; i++) { c.fillStyle = rnd() > 0.5 ? '#d2cdc4' : '#beb9b0'; c.fillRect(rnd() * w, rnd() * w, 4, 4); }
}, 18, 3);

const cream = mat('#f4ead8'), teal = mat('#1f7a78'), tealD = mat('#175e5d'), wood = mat('#b9793f', { roughness: 0.6 }), woodD = mat('#8a5528', { roughness: 0.6 }),
  metal = mat('#c9ced6', { metalness: 0.7, roughness: 0.3 }), black = mat('#23212b', { roughness: 0.45 }), leather = mat('#c8433c', { roughness: 0.42 }), white = mat('#fbf8f1', { roughness: 0.5 });
const glass = new THREE.MeshPhysicalMaterial({ color: '#d8f1f6', transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false });

export function buildWorld() {
  scene.background = tex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4fa8e0'); g.addColorStop(0.6, '#bfe6f5'); g.addColorStop(1, '#f7eedb'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  lights(); room(); street(); reception(); waiting(); studio(); storage(); decor();
  updateStock(); updateGear();
}

function lights() {
  W.hemi = new THREE.HemisphereLight('#fff6e6', '#b98d62', 0.75); scene.add(W.hemi);
  const sun = W.sun = new THREE.DirectionalLight('#ffe9c4', 2.6);
  sun.position.set(-6, 8.5, 12); sun.target.position.set(0, 0, 2.5); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 32 });
  for (const [x, z] of [[-2.7, -1.5], [2.4, 0.6]]) {
    const p = new THREE.PointLight('#ffdcae', 9, 9, 1.8); p.position.set(x, 2.45, z); scene.add(p);
    cyl(0.008, 0.008, 0.5, black, x, 2.85, z); cyl(0.09, 0.26, 0.2, tealD, x, 2.56, z);
    ball(0.085, new THREE.MeshBasicMaterial({ color: '#fff0c8' }), x, 2.47, z).castShadow = false;
  }
}

function room() {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), texMat(planks('#c98f58', 5, 4), { roughness: 0.5 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), mat('#f6efe2')); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.05; scene.add(ceil);
  const roof = box(10.4, 0.2, 8.4, black, 0, 3.2, 0, scene, 0); roof.receiveShadow = false;
  // murs intérieurs : soubassement sarcelle, haut crème, brique au fond
  const wall = (w, x, z, ry, up) => {
    const g = group(x, 0, z, ry);
    plane(w, 3.05, up, 0, 1.525, 0, 0, g); plane(w, 1.0, teal, 0, 0.5, 0.012, 0, g);
    box(w, 0.07, 0.06, wood, 0, 1.02, 0.03, g); box(w, 0.13, 0.05, tealD, 0, 0.065, 0.03, g);
    for (let i = 0; i <= w / 0.5; i++) box(0.03, 0.82, 0.02, tealD, -w / 2 + i * 0.5, 0.56, 0.018, g, 0);
  };
  wall(10, 0, -4, 0, texMat(bricks('#d9785a', 10, 3)));
  wall(8, -5, 0, Math.PI / 2, cream); wall(8, 5, 0, -Math.PI / 2, cream);
  for (const x of [-5.1, 5.1]) box(0.18, 3.2, 8.2, cream, x, 1.6, 0, scene, 0).receiveShadow = false;
  box(10, 3.2, 0.18, cream, 0, 1.6, -4.1, scene, 0);
  // façade vitrée
  const fr = black;
  for (const s of [-1, 1]) {
    box(4.32, 0.7, 0.2, teal, 2.84 * s, 0.35, 4, scene, 0.02); box(4.32, 0.06, 0.34, wood, 2.84 * s, 0.73, 4);
    plane(4.3, 1.75, glass, 2.84 * s, 1.63, 4);
    for (const x of [0.72, 2.84, 4.95]) box(0.09, 1.8, 0.12, fr, x * s, 1.62, 4);
    box(4.32, 0.08, 0.12, fr, 2.84 * s, 2.5, 4);
  }
  box(10.4, 0.62, 0.24, texMat(bricks('#d9785a', 8, 0.6)), 0, 2.8, 4.02, scene, 0);
  for (const x of [-0.7, 0.7]) box(0.1, 2.5, 0.2, fr, x, 1.25, 4);
  solid(-2.85, 4, 4.3, 0.24); solid(2.85, 4, 4.3, 0.24);
  // porte
  const d = W.door = group(-0.64, 0, 4);
  box(0.1, 2.36, 0.06, woodD, 0.05, 1.2, 0, d); box(0.1, 2.36, 0.06, woodD, 1.23, 1.2, 0, d);
  box(1.1, 0.4, 0.06, woodD, 0.64, 0.22, 0, d); box(1.1, 0.12, 0.06, woodD, 0.64, 2.32, 0, d);
  plane(1.1, 1.9, glass, 0.64, 1.35, 0, 0, d); cyl(0.018, 0.018, 0.4, metal, 1.16, 1.2, -0.07, d); cyl(0.018, 0.018, 0.4, metal, 1.16, 1.2, 0.07, d);
  // panneau ouvert / fermé
  const signTex = (t, bg) => tex(512, 256, (c, w, h) => {
    c.fillStyle = '#fff6e5'; c.fillRect(0, 0, w, h); c.fillStyle = bg; c.beginPath(); c.roundRect(16, 16, w - 32, h - 32, 30); c.fill();
    c.fillStyle = '#fff'; c.font = '900 118px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h / 2 + 6);
  });
  W.signTex = [signTex('FERMÉ', '#e4574c'), signTex('OUVERT', '#3a9d76')];
  const sg = W.sign = group(1.32, 1.62, 3.9);
  W.signFaces = [0, Math.PI].map(r => { const p = plane(0.62, 0.31, texMat(W.signTex[0]), 0, 0, r ? -0.016 : 0.016, r, sg); return p; });
  box(0.65, 0.34, 0.025, woodD, 0, 0, 0, sg, 0.01);
  for (const x of [-0.2, 0.2]) cyl(0.004, 0.004, 0.5, black, x, 0.4, 0, sg, 6);
}

function street() {
  const flat = (w, d, m, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(0, y, z); p.receiveShadow = true; scene.add(p); };
  flat(60, 4, texMat(slabs), -0.005, 6); box(60, 0.14, 0.2, mat('#b5b0a6'), 0, -0.05, 8.05, scene, 0);
  flat(60, 7, mat('#55565e'), -0.1, 11.6); flat(60, 3, texMat(slabs), -0.005, 16.6); box(60, 0.14, 0.2, mat('#b5b0a6'), 0, -0.05, 15.1, scene, 0);
  for (let x = -27; x < 30; x += 4) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.14), mat('#f1ead7')); p.rotation.x = -Math.PI / 2; p.position.set(x, -0.09, 11.6); scene.add(p); }
  // façades voisines
  const facade = (base, trim) => tex(256, 384, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h); c.fillStyle = shade(base, 0.92); for (let y = 0; y < h; y += 12) c.fillRect(0, y, w, 2);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) {
      const x = 34 + k * 112, y = 24 + r * 84; c.fillStyle = trim; c.fillRect(x - 6, y - 6, 88, 66); c.fillStyle = '#8fc3d8'; c.fillRect(x, y, 76, 54);
      c.fillStyle = '#c9e8f2'; c.beginPath(); c.moveTo(x + 10, y); c.lineTo(x + 36, y); c.lineTo(x + 14, y + 54); c.lineTo(x, y + 54); c.lineTo(x, y + 24); c.fill(); c.fillStyle = trim; c.fillRect(x + 35, y, 6, 54); c.fillRect(x - 10, y + 58, 96, 8);
    }
    c.fillStyle = shade(base, 0.6); c.fillRect(0, 280, w, 104); c.fillStyle = '#f2d9a0'; c.fillRect(20, 304, 130, 80); c.fillStyle = trim; c.fillRect(172, 296, 60, 88);
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff6e5' : trim; c.fillRect(i * 32, 270, 32, 24); }
  });
  [['#e9a27c', '#7c3b2e'], ['#f0d08a', '#3d6b66'], ['#a9c9b4', '#2f4b57'], ['#d98f8f', '#5b2f45'], ['#b9b4dc', '#3f3b66'], ['#f1c9a4', '#a3483f']].forEach((p, i) => {
    const h = 7 + (i % 3), m = texMat(facade(...p)); box(6, h, 3, m, -15 + i * 6, h / 2, 19.6, scene, 0).castShadow = false;
    box(6.2, 0.3, 3.2, mat(p[1]), -15 + i * 6, h + 0.1, 19.6, scene, 0);
  });
  for (const s of [-1, 1]) box(7, 6.5, 8, texMat(facade(s > 0 ? '#f0d08a' : '#a9c9b4', '#3d4f57')), 8.75 * s, 3.25, 0, scene, 0);
  box(10.5, 3.4, 8, texMat(bricks('#d9785a', 8, 3)), 0, 5, 0, scene, 0);
  // enseigne extérieure
  const sign = tex(1024, 160, (c, w, h) => {
    c.fillStyle = '#1f7a78'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffc93c'; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = '#fff6e5'; c.font = '900 92px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText("POINT D'ENCRE", w / 2, h / 2 + 6);
  });
  box(6.2, 0.96, 0.1, texMat(sign), 0, 3.25, 4.22, scene, 0);
  for (let i = 0; i < 10; i++) { const a = box(1, 0.05, 1.0, i % 2 ? cream : leather, -4.5 + i, 2.62, 4.6, scene, 0.02); a.rotation.x = 0.38; }
  // arbres, lampadaires, voitures
  const tree = (x, z) => { cyl(0.09, 0.13, 1.7, woodD, x, 0.85, z); for (const [a, b, c, r] of [[0, 2.4, 0, 0.75], [0.45, 2.1, 0.2, 0.5], [-0.45, 2.15, -0.1, 0.52], [0.05, 2.95, 0.1, 0.5]]) ball(r, mat(r > 0.6 ? '#4f9e57' : '#66b565'), x + a, b, z + c); box(0.9, 0.12, 0.9, woodD, x, 0.04, z); };
  tree(-4.4, 7.3); tree(5.4, 7.3); tree(-10, 7.3); tree(-7, 16); tree(1, 16); tree(8, 16);
  for (const x of [-1.9, 10.5]) { cyl(0.045, 0.07, 3.4, black, x, 1.7, 7.6); ball(0.19, new THREE.MeshBasicMaterial({ color: '#fff0c8' }), x, 3.5, 7.6); }
  const car = (x, z, c) => {
    const g = group(x, -0.1, z), m = mat(c, { roughness: 0.3 }); box(3.5, 0.6, 1.55, m, 0, 0.62, 0, g, 0.2); box(1.95, 0.58, 1.35, mat('#2b3440', { roughness: 0.15 }), -0.15, 1.12, 0, g, 0.2); box(1.7, 0.1, 1.25, m, -0.15, 1.42, 0, g, 0.05);
    for (const a of [-1.1, 1.1]) for (const b of [-0.7, 0.7]) { const w = cyl(0.31, 0.31, 0.22, black, a, 0.31, b, g); w.rotation.x = Math.PI / 2; const q = cyl(0.16, 0.16, 0.24, metal, a, 0.31, b, g); q.rotation.x = Math.PI / 2; }
  };
  car(-6.2, 14, '#f0b429'); car(3.6, 14, '#4a9ad0'); car(8.6, 9.3, '#e4574c');
  for (const s of [-1, 1]) solid(8.4 * s, 4, 6.9, 0.3);
  solid(-4.4, 7.3, 0.6, 0.6); solid(5.4, 7.3, 0.6, 0.6);
}

function reception() {
  const g = W.desk = group(2.65, 0, 1.0);
  box(0.72, 0.98, 2.1, teal, 0, 0.49, 0, g, 0.05); box(0.86, 0.07, 2.24, wood, 0, 1.01, 0, g);
  for (let i = 0; i < 7; i++) box(0.03, 0.8, 0.2, i % 2 ? wood : woodD, -0.37, 0.5, -0.9 + i * 0.3, g, 0.01);
  solid(2.65, 1.0, 0.86, 2.24);
  const pc = W.pc = new THREE.Group(); pc.position.set(0.02, 1.05, -0.45); g.add(pc);
  const scr = tex(320, 200, (c, w, h) => {
    c.fillStyle = '#fff6e5'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff5a5f'; c.fillRect(0, 0, w, 40); c.fillStyle = '#fff'; c.font = '900 24px system-ui, sans-serif'; c.fillText('FOURNI-TATOU', 14, 29);
    ['#3f9bd8', '#3a3648', '#e8517a', '#4fb58a'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.roundRect(14 + i * 75, 58, 66, 66, 10); c.fill(); c.fillStyle = '#ffc93c'; c.beginPath(); c.roundRect(14 + i * 75, 136, 66, 24, 8); c.fill(); });
  });
  box(0.05, 0.4, 0.62, black, -0.06, 0.36, 0, pc, 0.02);
  plane(0.57, 0.35, new THREE.MeshBasicMaterial({ map: scr }), -0.03, 0.36, 0, Math.PI / 2, pc);
  box(0.05, 0.2, 0.08, black, -0.08, 0.1, 0, pc); box(0.2, 0.02, 0.26, black, -0.06, 0.01, 0, pc, 0.008); box(0.16, 0.02, 0.44, white, 0.2, 0.012, 0, pc, 0.008);
  box(0.26, 0.17, 0.3, black, 0.05, 1.13, 0.55, g); box(0.18, 0.04, 0.24, metal, 0.07, 1.23, 0.55, g);
  cyl(0.05, 0.04, 0.11, leather, -0.2, 1.1, 0.15, g); for (let i = 0; i < 4; i++) { const p = cyl(0.007, 0.007, 0.17, mat(['#ffc93c', '#4a9ad0', '#e4574c', '#3a9d76'][i]), -0.2 + Math.cos(i * 1.6) * 0.02, 1.2, 0.15 + Math.sin(i * 1.6) * 0.02, g, 8); p.rotation.set(Math.sin(i) * 0.2, 0, Math.cos(i * 2) * 0.2); }
  const st = group(3.95, 0, 1.15); cyl(0.24, 0.26, 0.09, leather, 0, 0.68, 0, st); cyl(0.03, 0.03, 0.6, metal, 0, 0.35, 0, st); cyl(0.2, 0.23, 0.04, black, 0, 0.03, 0, st);
  solid(4.05, 1.15, 0.4, 0.4);
}

function waiting() {
  const g = group(-2.55, 0, 3.3);
  box(2.6, 0.24, 0.72, mat('#e0a030', { roughness: 0.9 }), 0, 0.3, 0, g, 0.07); box(2.6, 0.55, 0.2, mat('#e0a030', { roughness: 0.9 }), 0, 0.62, 0.32, g, 0.08);
  for (const s of [-1, 1]) box(0.18, 0.48, 0.76, mat('#c78a22', { roughness: 0.9 }), 1.38 * s, 0.38, 0, g, 0.07);
  for (let i = -1; i < 2; i++) box(0.8, 0.12, 0.6, mat('#edb044', { roughness: 0.9 }), i * 0.82, 0.45, -0.05, g, 0.055);
  for (const a of [-1.3, 1.3]) for (const b of [-0.28, 0.28]) cyl(0.03, 0.02, 0.18, woodD, a, 0.09, b, g, 10);
  const c = box(0.36, 0.36, 0.13, leather, 1.05, 0.66, 0.12, g, 0.06); c.rotation.set(-0.25, 0, 0.12);
  solid(-2.55, 3.35, 2.95, 0.8);
}

function studio() {
  const g = W.chair = group(-3.1, 0, -1.75);
  W.chairMats = [leather, mat('#2f7fb8', { roughness: 0.42 }), mat('#33313f', { roughness: 0.35 })];
  const pads = W.chairPads = [];
  cyl(0.34, 0.38, 0.06, metal, 0, 0.03, 0, g); cyl(0.07, 0.07, 0.42, metal, 0, 0.24, 0, g);
  pads.push(box(0.58, 0.13, 0.62, leather, 0, 0.47, 0, g, 0.06));
  const back = box(0.58, 0.9, 0.13, leather, 0, 0.82, -0.52, g, 0.06); back.rotation.x = -0.75; pads.push(back);
  const legs = box(0.54, 0.11, 0.8, leather, 0, 0.36, 0.65, g, 0.05); legs.rotation.x = 0.3; pads.push(legs);
  for (const s of [-1, 1]) { pads.push(box(0.15, 0.08, 0.55, leather, 0.42 * s, 0.7, -0.08, g, 0.035)); cyl(0.02, 0.02, 0.3, metal, 0.42 * s, 0.55, 0, g, 10); }
  solid(-3.1, -1.75, 0.95, 1.9);
  const t = group(-2.15, 0, -2.35);
  box(0.62, 0.05, 0.42, metal, 0, 0.8, 0, t, 0.02); box(0.62, 0.04, 0.42, metal, 0, 0.4, 0, t, 0.02);
  for (const a of [-0.27, 0.27]) for (const b of [-0.17, 0.17]) { cyl(0.012, 0.012, 0.8, metal, a, 0.42, b, t, 8); ball(0.03, black, a, 0.03, b, t); }
  ['#17151f', '#d8262f', '#f2b705', '#2b5fb8', '#2f8f4e'].forEach((c, i) => { cyl(0.026, 0.026, 0.09, mat(c, { roughness: 0.3 }), -0.22 + i * 0.075, 0.87, -0.1, t, 14); cyl(0.01, 0.018, 0.035, white, -0.22 + i * 0.075, 0.93, -0.1, t, 10); });
  const m = cyl(0.018, 0.026, 0.17, black, 0.05, 0.85, 0.1, t, 14); m.rotation.z = Math.PI / 2; box(0.14, 0.09, 0.12, leather, 0.22, 0.87, -0.04, t);
  solid(-2.15, -2.35, 0.65, 0.45);
  const st = group(-1.95, 0, -1.2); cyl(0.2, 0.2, 0.08, black, 0, 0.5, 0, st); cyl(0.025, 0.025, 0.45, metal, 0, 0.26, 0, st); for (let i = 0; i < 5; i++) { const a = i * 1.257; const l = box(0.22, 0.03, 0.04, metal, Math.cos(a) * 0.11, 0.05, Math.sin(a) * 0.11, st, 0.01); l.rotation.y = -a; }
  // lampe loupe
  const l = group(-4.15, 0, -2.5); cyl(0.17, 0.2, 0.05, black, 0, 0.025, 0, l); cyl(0.018, 0.018, 1.7, black, 0, 0.87, 0, l, 10);
  const arm = cyl(0.014, 0.014, 0.95, black, 0.4, 1.83, 0.22, l, 10); arm.rotation.set(0, -0.5, Math.PI / 2 + 0.22); const hd = cyl(0.17, 0.17, 0.05, white, 0.86, 1.92, 0.46, l); hd.rotation.x = 0.35;
  const gl = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), new THREE.MeshBasicMaterial({ color: '#fffbe8' })); gl.position.set(0.86, 1.892, 0.45); gl.rotation.x = Math.PI / 2 + 0.35; l.add(gl);
}

function shelfUnit(x, z, ry, w) {
  const g = group(x, 0, z, ry);
  for (const s of [-1, 1]) box(0.05, 1.9, 0.42, woodD, (w / 2) * s, 0.95, 0, g, 0.01);
  for (const y of [0.12, 0.7, 1.28, 1.86]) box(w, 0.045, 0.42, wood, 0, y, 0, g, 0.01);
  box(w, 1.9, 0.02, woodD, 0, 0.95, -0.2, g, 0);
  return g;
}
function storage() {
  W.stock = shelfUnit(2.9, -3.7, 0, 2.2); solid(2.9, -3.72, 2.3, 0.5);
  W.vitrine = shelfUnit(4.7, -1.4, -Math.PI / 2, 1.5); solid(4.72, -1.4, 0.5, 1.6);
  const lab = (t, w, g, bg) => plane(w, 0.2, texMat(tex(512, 100, (c, a, b) => { c.fillStyle = bg; c.fillRect(0, 0, a, b); c.fillStyle = '#fff'; c.font = '900 62px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(t, a / 2, 72); })), 0, 2.02, 0.12, 0, g);
  lab('RÉSERVE', 1.02, W.stock, '#1f7a78'); lab('SOINS', 1.02, W.vitrine, '#e4574c');
  W.stockItems = new THREE.Group(); W.stock.add(W.stockItems); W.vitItems = new THREE.Group(); W.vitrine.add(W.vitItems);
}
export function updateStock() {
  W.stockItems.clear(); W.vitItems.clear();
  ['aiguilles', 'noir', 'couleur'].forEach((k, r) => {
    const m = mat(PRODUCTS[k].color, { roughness: 0.4 }), y = 1.31 - r * 0.58;
    for (let i = 0; i < Math.min(S.stock[k], 24); i++) {
      const x = -0.95 + (i % 12) * 0.172, z = 0.09 - Math.floor(i / 12) * 0.17;
      if (r) { cyl(0.05, 0.05, 0.2, m, x, y + 0.1, z, W.stockItems, 12); cyl(0.018, 0.034, 0.07, white, x, y + 0.235, z, W.stockItems, 10); }
      else { box(0.14, 0.2, 0.11, m, x, y + 0.1, z, W.stockItems, 0.01); box(0.1, 0.07, 0.115, white, x, y + 0.11, z, W.stockItems, 0.005); }
    }
  });
  for (let i = 0; i < Math.min(S.stock.creme, 24); i++) {
    const x = -0.56 + (i % 8) * 0.16, y = 1.31 - Math.floor(i / 8) * 0.58;
    cyl(0.055, 0.055, 0.09, mat(PRODUCTS.creme.color), x, y + 0.045, 0.05, W.vitItems, 14); cyl(0.058, 0.058, 0.035, white, x, y + 0.107, 0.05, W.vitItems, 14);
  }
}

function plant(x, z, k = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(k);
  cyl(0.2, 0.15, 0.34, mat('#e8835a'), 0, 0.17, 0, g); cyl(0.18, 0.18, 0.02, woodD, 0, 0.34, 0, g);
  const leaf = new THREE.SphereGeometry(1, 12, 8), m = mat('#3f9457', { roughness: 0.55 }), m2 = mat('#58ad62', { roughness: 0.55 });
  for (let i = 0; i < 11; i++) { const a = i * 2.4, h = 0.6 + (i % 4) * 0.17, r = 0.2 + (i % 3) * 0.06; const s = cyl(0.008, 0.01, h, m, Math.cos(a) * r * 0.4, 0.34 + h / 2, Math.sin(a) * r * 0.4, g, 6); s.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); const l = new THREE.Mesh(leaf, i % 2 ? m : m2); l.scale.set(0.15, 0.015, 0.2); l.position.set(Math.cos(a) * r, 0.36 + h, Math.sin(a) * r); l.rotation.set(0.5, -a + Math.PI / 2, 0, 'YXZ'); l.castShadow = true; g.add(l); }
  return g;
}
function decor() {
  // planches de flashs
  const frame = (x, y, z, ry, set, parent) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    box(0.92, 1.16, 0.04, black, 0, 0, 0, g, 0.015);
    plane(0.84, 1.08, texMat(tex(420, 540, (c, w, h) => {
      c.fillStyle = '#fbf1dc'; c.fillRect(0, 0, w, h); set.forEach((i, k) => drawDesign(c, DESIGNS[i % DESIGNS.length], 20 + (k % 2) * 195, 16 + Math.floor(k / 2) * 172, 180, { width: 20 }));
    })), 0, 0, 0.024, 0, g);
  };
  frame(-4.95, 1.85, -1.2, Math.PI / 2, [0, 1, 2, 3, 4, 5], scene);
  const P = W.gearPosters = new THREE.Group(); scene.add(P);
  frame(-4.95, 1.85, -0.1, Math.PI / 2, [6, 7, 8, 9, 10, 11], P); frame(-4.95, 1.85, 1.0, Math.PI / 2, [12, 13, 14, 15, 3, 9], P); frame(0.3, 1.9, -3.95, 0, [13, 9, 12, 14, 15, 10], P);
  const pl = W.gearPlants = new THREE.Group(); scene.add(pl); pl.add(plant(-4.45, -3.4, 1.15), plant(-0.5, -3.5, 1), plant(4.4, 3.3, 1.2));
  const rug = W.gearRug = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.8), texMat(tex(540, 360, (c, w, h) => {
    c.fillStyle = '#b8383f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f4ead8'; c.lineWidth = 10; c.strokeRect(18, 18, w - 36, h - 36);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 90 + i * 120, y = 110 + j * 140; for (const [r, k] of [[56, '#f0b429'], [38, '#1f7a78'], [18, '#f4ead8']]) { c.fillStyle = k; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.fill(); } }
  }), { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-0.3, 0.008, 0.6); rug.receiveShadow = true; scene.add(rug);
  const n = W.gearNeon = new THREE.Group(); n.position.set(-2.9, 2.15, -3.92); scene.add(n);
  const tube = (pts, c, close) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), close), 80, 0.022, 8, close), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); n.add(o); };
  tube([[0, -0.42], [-0.32, -0.12], [-0.45, 0.16], [-0.28, 0.36], [-0.06, 0.27], [0, 0.14], [0.06, 0.27], [0.28, 0.36], [0.45, 0.16], [0.32, -0.12]], '#ff6f91', true);
  tube([[-0.8, -0.28], [-0.4, -0.1], [0.4, 0.18], [0.8, 0.34]], '#7df0e4'); tube([[0.62, 0.38], [0.8, 0.34], [0.72, 0.18]], '#7df0e4');
  const nl = new THREE.PointLight('#ff7f9f', 4, 4.5, 1.8); nl.position.z = 0.5; n.add(nl);
}
export function updateGear() {
  W.gearPlants.visible = !!S.gear.plante; W.gearRug.visible = !!S.gear.tapis; W.gearNeon.visible = !!S.gear.neon; W.gearPosters.visible = !!S.gear.affiches;
  W.chairPads.forEach(p => { p.material = W.chairMats[S.gear.chaise]; });
}
export function setSign(open) { W.signFaces.forEach(f => { f.material.map = W.signTex[open ? 1 : 0]; }); }

export function makeBox(kind) {
  const p = PRODUCTS[kind], g = new THREE.Group();
  const face = tex(256, 256, (c, w) => { c.fillStyle = '#cf9a5e'; c.fillRect(0, 0, w, w); c.fillStyle = '#e6c08d'; c.fillRect(0, 106, w, 44); c.fillStyle = p.color; c.beginPath(); c.roundRect(48, 48, 160, 160, 24); c.fill(); c.fillStyle = '#fff'; c.font = '900 40px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('x' + p.qty, 128, 180); c.font = '900 30px system-ui, sans-serif'; c.fillText(p.name.split(' ').pop().slice(0, 9).toUpperCase(), 128, 112); });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.4), texMat(face)); b.castShadow = b.receiveShadow = true; b.position.y = 0.18; g.add(b);
  return g;
}

const cA = new THREE.Color(), cB = new THREE.Color('#ff9a5a');
export function updateLight() {
  const t = Math.max(0, Math.min(1, (S.clock - OPEN_MIN) / (CLOSE_MIN - OPEN_MIN))), dusk = Math.max(0, (t - 0.65) / 0.35);
  W.sun.position.set(-7 + t * 14, 9 - dusk * 4.5, 12); W.sun.color.copy(cA.set('#ffe9c4')).lerp(cB, dusk * 0.8); W.sun.intensity = 2.7 - dusk * 1.4;
  W.hemi.intensity = 0.8 - dusk * 0.3; scene.backgroundIntensity = 1 - dusk * 0.45;
}
