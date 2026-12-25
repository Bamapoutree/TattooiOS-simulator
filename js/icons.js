// Icônes : photos des vrais modèles 3D, prises une fois au démarrage et gardées en mémoire.
import * as THREE from '../vendor/three.module.js';
import { group, box, cyl, M, flat, tube, plane } from './kit.js';
import * as I from './items.js';
import { makePerson } from './people.js';
import { goodie } from './goth.js';
import { GOODIES } from './state.js';

let rn, sc, cam; const memo = new Map(), N = 384;
export function initIcons(renderer, env) {
  rn = renderer; sc = new THREE.Scene(); sc.environment = env; sc.environmentIntensity = 0.62; cam = new THREE.PerspectiveCamera(24, 1, 0.01, 50);
  const k = new THREE.DirectionalLight('#fff0d8', 2.5); k.position.set(-2.4, 3, 2.4); const r = new THREE.DirectionalLight('#9fd4e8', 1.6); r.position.set(3, 1, -2); sc.add(k, r);
}
function snap(o, yaw, pitch, fit = 1, target) {
  const h = group(null); h.add(o); sc.add(h); h.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = target ?? b.getCenter(new THREE.Vector3()), r = target ? fit : b.getSize(new THREE.Vector3()).length() / 2 * 0.86 / fit, d = r / Math.sin((12 * Math.PI) / 180);
  cam.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * d, c.y + Math.sin(pitch) * d, c.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(c); cam.near = d * 0.1; cam.far = d * 4; cam.updateProjectionMatrix();
  const rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, colorSpace: THREE.SRGBColorSpace }), old = rn.getRenderTarget(), bg = rn.getClearAlpha(), sh = rn.shadowMap.enabled, tm = rn.toneMapping; rn.shadowMap.enabled = false; rn.setRenderTarget(rt); rn.setClearColor(0, 0); rn.clear(); rn.render(sc, cam);
  const px = new Uint8Array(N * N * 4); rn.readRenderTargetPixels(rt, 0, 0, N, N, px); rn.setRenderTarget(old); rn.setClearAlpha(bg); rn.shadowMap.enabled = sh; rn.toneMapping = tm; rt.dispose(); sc.remove(h);
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N); for (let j = 0; j < N; j++) im.data.set(px.subarray((N - 1 - j) * N * 4, (N - j) * N * 4), j * N * 4); x.putImageData(im, 0, 0); return cv.toDataURL();
}
const lay = (g, o, rz, x = 0, y = 0, z = 0) => { o.rotation.z = rz; o.position.set(x, y, z); return g; };
const BUILD = {
  tracer: g => { I.needleBox(g); for (const [x, z, r] of [[-0.018, 0.075, 1.35], [0.045, 0.085, 1.75]]) { const c = I.cartridge(g, false, x, 0.0145, z); c.scale.setScalar(1.25); c.rotation.set(0, 0, r); } return [-0.42, 0.34, 1.12]; },
  remplir: g => { I.needleBox(g, 0, 0, 0, true); for (const [x, z, r] of [[-0.018, 0.075, 1.35], [0.045, 0.085, 1.75]]) { const c = I.cartridge(g, true, x, 0.0145, z); c.scale.setScalar(1.25); c.rotation.set(0, 0, r); } return [-0.42, 0.34, 1.12]; },
  stencil: g => { I.stencilPack(g); I.sheet(g, 0.06, 0, 0.09).rotation.y = -0.5; return [0.35, 0.85, 1.1]; }, pack: g => { I.carton(g, '#17151f', 'COMPLET', 5); return [0.6, 0.35, 1.1]; },
  noir: g => { I.inkBottle(g, '#17151f'); return [0.12, 0.16, 0.92]; },
  couleur: g => { ['#c8262f', '#e8ae17', '#2b5fb8', '#2f8f4e'].forEach((c, i) => I.inkBottle(g, c, -0.075 + i * 0.05, 0, i % 2 ? 0.03 : -0.02)); return [0.06, 0.24, 1.14]; },
  piercing: g => { I.pierceBox(g); I.pierceBag(g, 0.05, 0, 0.08).rotation.y = -0.5; return [0.3, 0.45, 1.1]; }, bijpierce: g => { I.jewelCard(g, 0, 0, 0, 1); return [0.25, 0.1, 1.12]; }, bijoux: g => { I.jewelStand(g, 0, 0, 0, 0); I.jewelStand(g, 0.11, 0, 0.05, 1); return [0.2, 0.14, 1.12]; },
  creme: g => { I.cream(g, 0, 0, 0, true); return [0.12, 0.5, 1]; },
  machine0: g => { lay(g, I.machine(g, 0), -0.6); return [0.35, 0.12, 1]; }, machine1: g => { lay(g, I.machine(g, 1), -0.6); return [0.35, 0.12, 1]; }, machine2: g => { lay(g, I.machine(g, 2), -0.6); return [0.35, 0.12, 1]; },
  chaise0: g => { I.chair(g, 0); return [0.8, 0.28, 1.12]; }, chaise1: g => { I.chair(g, 1, '#2f6f9f'); return [0.8, 0.28, 1.12]; }, chaise2: g => { I.chair(g, 2, '#26242c'); return [0.8, 0.28, 1.12]; },
  lampe: g => { I.lampArm(g, 0, 0); return [0.2, 0.05, 1.1]; },
  plante: g => { I.plant(g, 0, 0); return [0.4, 0.2, 1.15]; },
  neon: g => { neonHeart(g); return [0.25, 0.05, 0.86]; },
  tapis: g => { const r = rugMesh(g, 2.4, 1.6); r.position.y = 0; return [0.5, 0.75, 0.9]; },
  affiches: g => { I.frame(g, [0, 1, 13, 14]); return [0.35, 0.05, 0.92]; },
  liner: g => { lay(g, I.cartridge(g, false), -0.7); return [0.2, 0.1, 1.15]; }, magnum: g => { lay(g, I.cartridge(g, true), -0.7); return [0.2, 0.1, 1.15]; },
  papier: g => { I.towels(g); return [0.15, 0.36, 0.95]; }, savon: g => { I.spray(g); return [0.42, 0.10, 0.9]; }, gants: g => { I.gloves(g); return [0.32, 0.52, 0.98]; },
  ...Object.fromEntries(Object.keys(GOODIES).map(k => [k, g => { goodie(g, k); return [0.5, k === 'chauves' ? -0.2 : 0.16, 0.98]; }])),
  godet: g => { I.cap(g, '#17151f'); return [0.3, 0.7, 1]; },
  local0: g => building(g, 1), local1: g => building(g, 2), local2: g => building(g, 3),
};
function building(g, n) { for (let i = 0; i < n; i++) { const m = M.bricks(['#b5654a', '#c98a56', '#8f5a4c'][i]); box(g, 1, 1.1 + i * 0.35, 1, m, (i - (n - 1) / 2) * 1.02, (1.1 + i * 0.35) / 2, 0, 0.01); const x = (i - (n - 1) / 2) * 1.02; box(g, 0.72, 0.42, 0.04, flat('#a9dcea', { roughness: 0.1 }), x, 0.36, 0.5); box(g, 0.9, 0.14, 0.1, flat('#1f6f6d'), x, 0.7, 0.52); const a = box(g, 0.9, 0.03, 0.28, flat(i % 2 ? '#e8ae17' : '#c8453c'), x, 0.63, 0.62); a.rotation.x = 0.4; for (let k = 0; k <= i; k++) for (const s of [-0.22, 0.22]) box(g, 0.22, 0.22, 0.03, flat('#ffe3a0', { emissive: '#7a5a20' }), x + s, 0.95 + k * 0.33, 0.5); } return [0.5, 0.3, 0.92]; }
export function neonHeart(p) {
  const n = group(p), a = M.glow('#ff5f86', 1.7), b = M.glow('#74efe2', 1.5); tube(n, [[0, -0.42, 0], [-0.32, -0.12, 0], [-0.45, 0.16, 0], [-0.28, 0.36, 0], [-0.06, 0.27, 0], [0, 0.14, 0], [0.06, 0.27, 0], [0.28, 0.36, 0], [0.45, 0.16, 0], [0.32, -0.12, 0]], 0.016, a, true, 90); tube(n, [[-0.8, -0.28, 0.02], [-0.4, -0.1, 0.02], [0.4, 0.18, 0.02], [0.8, 0.34, 0.02]], 0.014, b); tube(n, [[0.62, 0.38, 0.02], [0.8, 0.34, 0.02], [0.72, 0.18, 0.02]], 0.014, b, false, 12); for (const x of [-0.3, 0.3]) cyl(n, 0.006, 0.006, 0.08, M.steel(), x, 0, -0.03).rotation.x = Math.PI / 2; n.traverse(o => { o.castShadow = false; }); return n;
}
export function rugMesh(p, w, h) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#5c1730'; x.fillRect(0, 0, 768, 512); for (const [i, k] of [[14, '#cdbb98'], [22, '#1c1826'], [46, '#cdbb98'], [52, '#3d2160']]) { x.fillStyle = k; x.fillRect(i, i, 768 - i * 2, 512 - i * 2); }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const a = 128 + i * 128, b = 128 + j * 128; for (const [r, k] of [[60, '#cdbb98'], [54, '#1c1826'], [40, '#7a1c34'], [28, '#5c1730'], [14, '#cdbb98']]) { x.fillStyle = k; x.beginPath(); x.moveTo(a, b - r); x.lineTo(a + r, b); x.lineTo(a, b + r); x.lineTo(a - r, b); x.fill(); } }
  x.globalAlpha = 0.1; for (let i = 0; i < 512; i += 3) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(0, i, 768, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = group(p); box(g, w, 0.012, h, flat('#2a1420', { roughness: 1 }), 0, 0.006, 0, 0.004); const m = plane(g, w - 0.01, h - 0.01, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), 0, 0.0125, 0); m.rotation.x = -Math.PI / 2; for (const s of [-1, 1]) for (let i = 0; i < 26; i++) box(g, 0.05, 0.004, 0.012, flat('#cdbb98', { roughness: 1 }), s * (w / 2 + 0.022), 0.003, -h / 2 + 0.03 + i * ((h - 0.06) / 25), 0); return g;
}
export function icon(k) { if (!memo.has(k)) { const g = group(null), a = BUILD[k](g); memo.set(k, snap(g, ...a)); } return memo.get(k); }
export function portrait(look) { const p = makePerson({ ...look }); p.pose = 'stand'; p.blink = 9; for (let i = 0; i < 30; i++) { p.t = 1; p.blink = 9; p.update(0.05); } const y = p.head.getWorldPosition(new THREE.Vector3()); y.y += 0.085; y.z += 0.02; const u = snap(p.root, 0.35, 0.03, 0.24, y); p.dispose(); return u; }
export const img = (k, alt = '') => `<img src="${icon(k)}" alt="${alt}">`;
