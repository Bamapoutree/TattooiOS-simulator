// Briques de modélisation : formes de base, tournage, fusion des objets fixes.
import * as THREE from '../vendor/three.module.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { surfaceMat, wood, leatherTex, plaster, concrete, bricks, planks, asphalt, painted, canvas, damask, checker, cobbles } from './textures.js';

const mats = new Map();
export const memoMat = (k, f) => { if (!mats.has(k)) mats.set(k, f()); return mats.get(k); };
/** Couleur unie. */
export const flat = (color, o = {}) => memoMat('f' + color + JSON.stringify(o), () => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o }));
/** Matière texturée posée à l'échelle réelle : tile = taille en mètres d'un motif. */
const tiled = (k, s, tile, o) => memoMat(k, () => { const m = surfaceMat(s(), 1, 1, o); m.userData.tile = tile; return m; });
export const M = {
  wood: (c = '#a8683a') => tiled('w' + c, () => wood(c), 0.9, { envMapIntensity: 0.8 }),
  /** Bois peint : satiné, fines traces de pinceau, sans veines colorées. */
  paint: c => tiled('pt' + c, () => painted(c), 0.8, { envMapIntensity: 0.9 }),
  planks: (c = '#b07a4a') => tiled('p' + c, () => planks(c), 1.7, { envMapIntensity: 0.9 }),
  bricks: (c = '#b5654a') => tiled('b' + c, () => bricks(c), 0.95, {}),
  plaster: (c = '#efe4d0') => tiled('pl' + c, plaster, 1.6, { color: c }),
  concrete: (c = '#ffffff') => tiled('c' + c, concrete, 1.2, { color: c }),
  damask: (a, b) => tiled('dm' + a + b, () => damask(a, b), 1.25, { envMapIntensity: 0.9 }), checker: (a = '#d8cfc2', b = '#1c1922') => tiled('ck' + a + b, () => checker(a, b), 1.6, { envMapIntensity: 1.2 }), cobbles: (c = '#7a7480') => tiled('cb' + c, () => cobbles(c), 1.9, {}),
  velvet: c => memoMat('vv' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.35) })), gold: () => flat('#b08a4a', { metalness: 0.95, roughness: 0.34 }), iron: () => flat('#2b2932', { metalness: 0.7, roughness: 0.45 }), bone: () => flat('#e2d6bd', { roughness: 0.55 }), wax: (c = '#efe4cc') => memoMat('wx' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, sheen: 0.5, sheenColor: new THREE.Color('#ffb060'), emissive: '#5a2a0a', emissiveIntensity: 0.35 })),
  asphalt: () => tiled('as', asphalt, 2.2, {}),
  leather: (c = '#a53a32') => tiled('l' + c, leatherTex, 0.32, { color: c, envMapIntensity: 1.1 }),
  steel: () => flat('#d3d8df', { metalness: 0.9, roughness: 0.26 }), chrome: () => flat('#eef1f5', { metalness: 1, roughness: 0.1 }), brass: () => flat('#d2a24c', { metalness: 0.9, roughness: 0.28 }),
  black: () => flat('#1f1e25', { roughness: 0.42 }), rubber: () => flat('#26252c', { roughness: 0.85 }), white: () => flat('#f6f2ea', { roughness: 0.45 }),
  glow: (c = '#fff0cf', k = 1) => memoMat('g' + c + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })),
  glass: () => memoMat('glass', () => new THREE.MeshPhysicalMaterial({ color: '#e6f5f7', transparent: true, opacity: 0.13, roughness: 0.03, metalness: 0, depthWrite: false, envMapIntensity: 1.8 })),
};

/** Finesse des formes rondes : 1 en gros plan, moins pour les stocks répétés sur les étagères. */
export const detail = { k: 1 }; const seg_ = s => Math.max(12, Math.round(s * detail.k));
const geo = new Map(); const G = (k, f) => { if (!geo.has(k)) geo.set(k, f()); return geo.get(k); };
function put(g, m, p, x, y, z) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
export const box = (p, w, h, d, m, x = 0, y = 0, z = 0, r = 0.01) => put(G(`b${w},${h},${d},${r},${detail.k < 0.55}`, () => (r && !(detail.k < 0.55 && r < 0.03) ? new RoundedBoxGeometry(w, h, d, detail.k < 0.55 ? 1 : r > 0.03 ? 5 : r > 0.012 ? 3 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d))), m, p, x, y, z);
export const cyl = (p, r0, r1, h, m, x = 0, y = 0, z = 0, s = seg_(32)) => put(G(`c${r0},${r1},${h},${s}`, () => new THREE.CylinderGeometry(r0, r1, h, s)), m, p, x, y, z);
export const ball = (p, r, m, x = 0, y = 0, z = 0, s = seg_(28)) => put(G(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, (s * 0.7) | 0)), m, p, x, y, z);
export const torus = (p, r, t, m, x = 0, y = 0, z = 0, arc = Math.PI * 2) => put(G(`t${r},${t},${arc},${detail.k}`, () => new THREE.TorusGeometry(r, t, Math.max(6, Math.round(14 * detail.k)), Math.max(18, Math.round(56 * detail.k)), arc)), m, p, x, y, z);
/** Objet tourné : profil [[rayon, hauteur], ...] */
export const lathe = (p, prof, m, x = 0, y = 0, z = 0, n = 40, s = seg_(n)) => put(G('l' + JSON.stringify(prof) + s, () => new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0], q[1])), s)), m, p, x, y, z);
export const tube = (p, pts, r, m, close = false, seg = 40) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), close), seg, r, 10, close), m, p, 0, 0, 0);
export const plane = (p, w, h, m, x = 0, y = 0, z = 0, ry = 0) => { const o = put(G(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), m, p, x, y, z); o.rotation.y = ry; o.castShadow = false; return o; };
export const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p?.add(g); return g; };
/** Image dessinée. */
export function art(w, h, draw, o = {}) { const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, ...o }); }
export const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif';
export const GOTH = '"Pirata One", "UnifrakturCook", Georgia, serif';

/** Fusionne les objets fixes par matière et pose les textures à l'échelle du monde. Les objets marqués userData.live restent à part. */
export function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map(), drop = [];
  (function walk(o) { if (o.userData.live) return; if (o.isMesh && !o.isSkinnedMesh) { const k = o.material.uuid + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + o.renderOrder; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); drop.push(o); } o.children.forEach(walk); })(root);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), mx = new THREE.Matrix4(), nm = new THREE.Matrix3();
  for (const list of sets.values()) {
    let nv = 0, ni = 0; for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let a = 0, b = 0; const m = list[0].material, tile = m.userData.tile;
    for (const o of list) {
      const g = o.geometry, gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv; mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx); const c = gp.count, flip = mx.determinant() < 0;
      const size = tile ? new THREE.Box3().setFromBufferAttribute(gp).getSize(v.clone()) : null, long = size ? (size.x >= size.y && size.x >= size.z ? 0 : size.y >= size.z ? 1 : 2) : 0, off = tile ? (o.id * 0.377) % 1 : 0, sc = o.getWorldScale(new THREE.Vector3());
      for (let i = 0; i < c; i++) {
        const j = a + i; v.fromBufferAttribute(gp, i); n.fromBufferAttribute(gn, i);
        if (tile) { // le fil du bois suit la plus grande longueur de la pièce
          const l = [v.x * sc.x, v.y * sc.y, v.z * sc.z], q = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], ax = q[0] > q[1] && q[0] > q[2] ? 0 : q[1] > q[2] ? 1 : 2; let e = [0, 1, 2].filter(k => k !== ax); if (e[1] === long) e = [e[1], e[0]]; const w = o.userData.up; if (w) e = ax === 1 ? [0, 2] : [ax === 0 ? 2 : 0, 1]; U[j * 2] = l[e[0]] / tile + off; U[j * 2 + 1] = l[e[1]] / tile + off * 0.7;
        } else if (gu) { U[j * 2] = gu.getX(i); U[j * 2 + 1] = gu.getY(i); }
        v.applyMatrix4(mx); n.applyMatrix3(nm).normalize(); P.set([v.x, v.y, v.z], j * 3); N.set([n.x, n.y, n.z], j * 3);
      }
      const ix = g.index, cnt = ix ? ix.count : c; for (let i = 0; i < cnt; i += 3) for (let k = 0; k < 3; k++) { const s = flip ? 2 - k : k; I[b++] = a + (ix ? ix.getX(i + s) : i + s); }
      a += c;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const o = new THREE.Mesh(g, m); o.castShadow = list[0].castShadow; o.receiveShadow = list[0].receiveShadow; o.renderOrder = list[0].renderOrder; o.userData.baked = true; root.add(o);
  }
  drop.forEach(o => o.removeFromParent()); return root;
}
