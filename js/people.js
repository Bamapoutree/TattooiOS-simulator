// Personnages : pièces sculptées (assets/people.*) assemblées sur un squelette commun.
// Un « look » est un objet simple, sérialisable : le même look redonne toujours la même personne.
import * as THREE from 'three';
import { drawDesign, DESIGNS } from './designs.js';

const SKINS = ['#f1c7a6', '#e6b08a', '#d39a70', '#b27850', '#8a5636', '#6a4229', '#f6d6c1'];
const HAIRS = ['#1f1613', '#3a241a', '#5d3a22', '#8f5a2c', '#c99a55', '#a03a26', '#d9d2c8', '#2f6d8f', '#c4527f'];
const EYES = ['#4a2e1c', '#6b4526', '#3f6f4f', '#3c6d95', '#58606a'];
const TOPS = ['#c8453c', '#2f6f9f', '#d9a02f', '#3a8468', '#6a5596', '#e9e3d6', '#2c2b35', '#c9743a', '#8e9a72', '#b85f7c', '#45536b'];
const PANTS = ['#2c3c5c', '#3b4458', '#262730', '#6d5a42', '#4e5a46', '#7086a3'];
const NAMES = { f: ['Léa', 'Inès', 'Mila', 'Zoé', 'Aya', 'Jade', 'Nina', 'Lina', 'Rose', 'Kenza', 'Alma', 'Salomé', 'Iris', 'Maud'], m: ['Noé', 'Hugo', 'Yanis', 'Malo', 'Tom', 'Sacha', 'Eliott', 'Marius', 'Axel', 'Lou', 'Karim', 'Basile', 'Léon', 'Oscar'] };
const HAIR = { m: ['court', 'court', 'raie', 'raie', 'boucles', 'afro', 'rase', 'crete', 'bonnet', 'casquette', 'long'], f: ['long', 'long', 'ondule', 'ondule', 'carre', 'carre', 'queue', 'chignon', 'boucles', 'afro', 'bonnet'] };
const TOPK = ['tee', 'tee', 'tank', 'hoodie', 'jacket', 'shirt'];
const pick = a => a[(Math.random() * a.length) | 0];

let data, geos = {};
/** Ajoute après les triangles d'origine une version allégée, pour les ombres et les personnages éloignés. */
function addLod(g, cell) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, rep = new Uint16Array(P.count), map = new Map(), keys = [], A = g.attributes.aPart, out = [];
  for (let i = 0; i < P.count; i++) { // une cellule par orientation : les deux faces d'un tissu ne se mélangent pas
    const k = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)},${N.getX(i) > 0 ? 1 : 0}${N.getZ(i) > 0 ? 1 : 0}`; keys[i] = k; if (!map.has(k) || A.getY(i) > A.getY(map.get(k))) map.set(k, i);
  }
  for (let i = 0; i < P.count; i++) rep[i] = map.get(keys[i]);
  for (let i = 0; i < I.length; i += 3) { const a = rep[I[i]], b = rep[I[i + 1]], c = rep[I[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const all = new Uint16Array(I.length + out.length); all.set(I); all.set(out, I.length); g.setIndex(new THREE.BufferAttribute(all, 1)); g.userData.full = I.length; g.userData.low = out.length;
}
const camP = new THREE.Vector3(), objP = new THREE.Vector3();
function useLod(m) {
  const near = g => g.setDrawRange(0, g.userData.full), far = g => g.setDrawRange(g.userData.full, g.userData.low);
  m.onBeforeRender = (r, s, cam, g) => { if (g.userData.full) (camP.setFromMatrixPosition(cam.matrixWorld).distanceToSquared(objP.setFromMatrixPosition(m.matrixWorld)) > 42 ? far : near)(g); };
  m.onBeforeShadow = (r, o, cam, sc, g) => { if (g.userData.full) far(g); }; return m;
}
export async function loadPeople() {
  const url = f => new URL(`../assets/people.${f}`, import.meta.url);
  const [j, b] = await Promise.all([fetch(url('json')).then(r => r.json()), fetch(url('bin')).then(r => r.arrayBuffer())]);
  data = j;
  for (const [name, m] of Object.entries(j.parts)) {
    const q = new Int16Array(b, m.p, m.v * 4), nn = new Int8Array(b, m.n, m.v * 4), pos = new Float32Array(m.v * 3), nor = new Float32Array(m.v * 3), part = new Float32Array(m.v * 2), uv = new Float32Array(m.v * 2);
    for (let i = 0; i < m.v; i++) {
      for (let k = 0; k < 3; k++) { pos[i * 3 + k] = q[i * 4 + k] / m.s; nor[i * 3 + k] = nn[i * 4 + k] / 127; }
      part[i * 2] = nn[i * 4 + 3]; part[i * 2 + 1] = name.includes('_head_') ? 0.5 + 0.5 * q[i * 4 + 3] / 32767 : q[i * 4 + 3] / 32767; uv[i * 2] = pos[i * 3] + pos[i * 3 + 2]; uv[i * 2 + 1] = pos[i * 3 + 1];
    }
    const g = geos[name] = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aPart', new THREE.BufferAttribute(part, 2)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (m.b === undefined) { g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, m.i, m.t * 3), 1)); g.userData.R = m.R; continue; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, m.b, m.v * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, m.w, m.v * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, m.i, m.t * 3), 1));
    addLod(g, name.includes('head') || name.includes('hair') || name.includes('beard') || name.includes('brow') ? 0.008 : 0.0125);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
  }
}

/** Détail fin calculé à l'écran, dans la pose de référence : pores, mailles, sergé, mèches. h : relief, t : teinte. */
const DETAIL = {
  skin: `float n = fbm(P * 38.0), m = vn(P * 900.0) * near(900.0); h = m * 0.00006 + vn(P * 330.0) * near(330.0) * 0.00007; t *= mix(vec3(0.955, 0.90, 0.88), vec3(1.03, 1.03, 1.02), n); t *= 1.0 - 0.05 * m; float fr = smoothstep(0.80, 0.86, vn(P * 260.0 + 7.0)) * smoothstep(0.45, 0.65, vn(P * 21.0)) * near(260.0); t *= mix(vec3(1.0), vec3(0.80, 0.68, 0.60), fr * uFreck); rg = mix(0.92, 1.12, vn(P * 60.0));`,
  hair: `float a = atan(P.x, P.z + 0.02); float s1 = vn(vec3(a * 95.0, P.y * 9.0, P.z * 14.0)), s2 = vn(vec3(a * 240.0, P.y * 16.0, 3.0)) * near(900.0); h = (s1 + s2 * 0.7) * 0.0011; t *= mix(0.62, 1.38, s1 * 0.6 + s2 * 0.4); rg = mix(0.8, 1.35, s2);`,
  knit: `vec2 u = vec2(atan(P.x, P.z) * 0.13 + P.y * 0.03, P.y) * 620.0; float k = near(620.0); float w = abs(sin(u.x)) * (0.6 + 0.4 * abs(sin(u.y + step(0.0, sin(u.x)) * 1.57))); h = w * k * 0.00045; t *= mix(1.0, 0.80 + 0.28 * w, k); t *= 0.93 + 0.13 * fbm(P * 26.0);`,
  jersey: `vec2 u = vec2(atan(P.x, P.z) * 0.13, P.y) * 1500.0; float k = near(1500.0), w = abs(sin(u.x)) * (0.7 + 0.3 * abs(sin(u.y))); h = w * k * 0.00016; t *= mix(1.0, 0.90 + 0.16 * w, k) * (0.93 + 0.13 * fbm(P * 24.0));`,
  denim: `float u = (atan(P.x - sign(P.x) * 0.1, P.z) * 0.09 + P.y) * 1500.0, k = near(1500.0), w = 0.5 + 0.5 * sin(u); h = w * k * 0.0003; float f = fbm(P * vec3(70.0, 14.0, 70.0)), wear = smoothstep(0.02, 0.09, P.z) * (exp(-pow((P.y - 0.72) / 0.14, 2.0)) + 0.8 * exp(-pow((P.y - 0.5) / 0.05, 2.0))); t *= mix(0.94, 0.78 + 0.4 * w, k) * (0.86 + 0.26 * f); t = mix(t, vec3(0.62, 0.70, 0.80), wear * 0.13 * f);`,
  weave: `vec2 u = vec2(atan(P.x, P.z) * 0.13, P.y) * 1100.0; float k = near(1100.0), w = 0.5 + 0.5 * sin(u.x) * sin(u.y); h = w * k * 0.0003; t *= mix(1.0, 0.86 + 0.24 * w, k) * (0.94 + 0.12 * fbm(P * 22.0));`,
  leather: `float c = fbm(P * 190.0), d = fbm(P * 28.0); h = c * near(400.0) * 0.0007; t *= 0.75 + 0.55 * d; rg = 0.75 + 0.6 * c;`,
};
/** Matière teintée par pièce : palette[partie] x occlusion. blush : hauteur de la tête, pour rosir les joues. */
export function partMat(palette, o = {}, blush = 0, kind = '', freck = 0) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...o }), pal = palette.map(c => new THREE.Color(c)); while (pal.length < 4) pal.push(pal[0]);
  m.onBeforeCompile = s => {
    s.uniforms.uPal = { value: pal }; s.uniforms.uBlush = { value: blush }; s.uniforms.uFreck = { value: freck };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPart; uniform vec3 uPal[4]; uniform float uBlush; varying vec3 vPal; varying vec3 vP; varying float vPt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vP = position; vPt = aPart.x; vPal = uPal[int(aPart.x + 0.5)];
        if (uBlush > 0.0) { vec3 h = position - vec3(0.0, uBlush, 0.0); vec3 a = vec3(abs(h.x), h.yz);
          float r = exp(-dot(a - vec3(0.043, 0.082, 0.058), a - vec3(0.043, 0.082, 0.058)) * 2200.0) + 0.9 * exp(-dot(a - vec3(0.0, 0.077, 0.096), a - vec3(0.0, 0.077, 0.096)) * 5200.0) + 0.7 * exp(-dot(a - vec3(0.08, 0.11, -0.01), a - vec3(0.08, 0.11, -0.01)) * 1800.0);
          vPal *= mix(vec3(1.0), vec3(1.04, 0.80, 0.77), min(r, 1.0) * 0.6); }
        vPal *= mix(vec3(0.42, 0.33, 0.33), vec3(1.0), aPart.y);`);
    if (!kind) { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPal;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vPal;'); return; }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPal, vP; varying float vPt; uniform float uFreck; float pxl;
      float hs(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ return vn(p) * 0.55 + vn(p * 2.1) * 0.29 + vn(p * 4.3) * 0.16; }
      float near(float f){ return clamp(1.6 - pxl * f * 0.9, 0.0, 1.0); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 P = vP + 10.0 * vec3(0.0), t = vPal; float h = 0.0, rg = 1.0; pxl = max(length(dFdx(vP)), length(dFdy(vP)));
      { ${DETAIL[kind]} } diffuseColor.rgb *= t;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * rg, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec2 dh = clamp(vec2(dFdx(h), dFdy(h)), -pxl, pxl); normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }`);
    if (kind === 'skin') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rim = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.035, 0.02) * (0.25 + rim * rim); }');
  };
  m.customProgramCacheKey = () => 'part' + kind;
  return m;
}
const dark = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

export function randomLook(o = {}) {
  const g = o.g ?? pick(['m', 'f']), skin = pick(SKINS), afro = ['#8a5636', '#6a4229', '#b27850'].includes(skin), hair = pick(afro ? HAIRS.slice(0, 3) : Math.random() < (g === 'f' ? 0.2 : 0.06) ? HAIRS.slice(7) : HAIRS.slice(0, 7));
  return { g, name: pick(NAMES[g]), skin, hair, style: pick(afro && Math.random() < 0.6 ? ['afro', 'boucles', 'rase'] : HAIR[g]), head: (Math.random() * 3) | 0, eye: pick(EYES), top: pick(TOPK), topC: pick(TOPS), trim: pick(TOPS), bot: pick(['jeans', 'jeans', 'cargo', 'shorts']), botC: pick(PANTS), shoe: pick(['sneakers', 'sneakers', 'boots']), shoeC: pick(['#efe9dd', '#2a2932', '#b8453c', '#3f6a94']),
    print: Math.random() < 0.45 ? pick(DESIGNS).id : '', beard: g === 'm' && Math.random() < 0.45 ? pick(['courte', 'longue']) : '', glasses: Math.random() < 0.2, freck: Math.random() < 0.25 ? 1 : 0, h: 0.95 + Math.random() * 0.09, ink: Math.random() < 0.5 ? [pick(DESIGNS).id, Math.random() < 0.5 ? 'armR' : 'foreR'] : null, ...o };
}

let irisTex = {};
function eyeMat(c) {
  if (!irisTex[c]) {
    const v = document.createElement('canvas'); v.width = v.height = 256; const x = v.getContext('2d'); x.scale(2, 2); const sc = x.createRadialGradient(64, 64, 30, 64, 64, 64); sc.addColorStop(0, '#f6f1ec'); sc.addColorStop(0.7, '#eadfd8'); sc.addColorStop(1, '#d3aea2'); x.fillStyle = sc; x.fillRect(0, 0, 128, 128);
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 37); g.addColorStop(0, dark(c, 1.9)); g.addColorStop(0.75, c); g.addColorStop(1, dark(c, 0.35)); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 37, 0, 7); x.fill(); x.lineWidth = 0.8; for (let i = 0; i < 90; i++) { const a = i * 0.0698 + Math.sin(i * 7) * 0.03, q = 20 + (i % 5) * 1.5; x.strokeStyle = i % 2 ? 'rgba(255,235,200,.22)' : 'rgba(0,0,0,.24)'; x.beginPath(); x.moveTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); x.lineTo(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34); x.stroke(); } x.strokeStyle = 'rgba(10,8,12,.55)'; x.lineWidth = 3; x.beginPath(); x.arc(64, 64, 36, 0, 7); x.stroke();
    x.fillStyle = '#0b090c'; x.beginPath(); x.arc(64, 64, 17, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(76, 51, 7.5, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; irisTex[c] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.12 });
  }
  return irisTex[c];
}
const eyeGeo = (() => { const g = new THREE.SphereGeometry(1, 32, 24), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); uv.setXY(i, z > 0 ? 0.5 + p.getX(i) * 0.5 : 0.02, z > 0 ? 0.5 + p.getY(i) * 0.5 : 0.02); } return g; })();
const lidGeo = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
const rim = new THREE.TorusGeometry(0.0215, 0.0016, 8, 28), black = new THREE.MeshStandardMaterial({ color: '#1b1a20', roughness: 0.3 });

const A = (28 * Math.PI) / 180, qx = new THREE.Quaternion(), qz = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const AXL = new THREE.Vector3(Math.cos(A), Math.sin(A), 0), AXR = new THREE.Vector3(Math.cos(A), -Math.sin(A), 0);

export function makePerson(o = {}) {
  const L = o.g ? o : randomLook(o), g = L.g, J = data.joints[g], hy = data.headY[g];
  const root = new THREE.Group(), bones = data.bones.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), B = Object.fromEntries(bones.map(b => [b.name, b]));
  const at = { hips: [0, 0.93, 0], spine: [0, 1.06, 0], chest: [0, 1.24, 0], neck: [0, 1.48, -0.02], head: [0, hy, -0.015] };
  for (const [s, k] of [['L', 1], ['R', -1]]) for (const [n, j] of [['arm', 'sh'], ['fore', 'el'], ['hand', 'wr'], ['leg', 'hip'], ['shin', 'kn'], ['foot', 'an']]) at[n + s] = [J[j][0] * k, J[j][1], J[j][2]];
  const par = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', armL: 'chest', armR: 'chest', foreL: 'armL', foreR: 'armR', handL: 'foreL', handR: 'foreR', legL: 'hips', legR: 'hips', shinL: 'legL', shinR: 'legR', footL: 'shinL', footR: 'shinR' };
  for (const n of data.bones) { const p = par[n]; if (p) { B[p].add(B[n]); B[n].position.set(at[n][0] - at[p][0], at[n][1] - at[p][1], at[n][2] - at[p][2]); } else B[n].position.set(...at[n]); }
  root.add(B.hips); root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones), mats = [], meshes = [];
  const add = (name, m, shadow = true) => { if (!geos[name]) return null; const s = new THREE.SkinnedMesh(geos[name], m); s.bind(skel, new THREE.Matrix4()); s.castShadow = shadow; s.receiveShadow = true; s.frustumCulled = false; useLod(s); root.add(s); if (!mats.includes(m)) mats.push(m); meshes.push(s); return s; };

  const lip = g === 'f' && !o.plain ? new THREE.Color(L.skin).lerp(new THREE.Color('#a8323c'), 0.55) : new THREE.Color(L.skin).lerp(new THREE.Color('#9c4a44'), 0.38);
  const skin = partMat([L.skin, '#' + lip.getHexString(), '#2a1716'], { roughness: 0.52 }, hy, 'skin', L.freck ?? 0), limb = partMat([L.skin], { roughness: 0.55 }, 0, 'skin', (L.freck ?? 0) * 0.6);
  const hair = partMat([L.hair], { roughness: 0.55 }, 0, 'hair'), hat = partMat([L.topC, L.trim], { roughness: 0.92 }, 0, 'jersey');
  const leather = L.top === 'jacket', topM = partMat([leather ? '#25232b' : L.topC, leather ? '#1c1b22' : dark(L.topC, L.top === 'tee' ? 0.72 : 0.85)], { roughness: leather ? 0.45 : 0.93 }, 0, leather ? 'leather' : L.top === 'shirt' ? 'weave' : L.top === 'hoodie' ? 'knit' : 'jersey');
  const botM = partMat([L.botC, '#33241a', dark(L.botC, 1.35)], { roughness: 0.94 }, 0, L.bot === 'jeans' ? 'denim' : 'weave'), shoeM = partMat([L.shoeC, L.shoe === 'boots' ? '#1c1a1f' : '#f5f1e8'], { roughness: 0.62 }, 0, L.shoe === 'boots' ? 'leather' : 'weave');
  add(`${g}_head_${g}${L.head}`, skin); add(`${g}_bust`, limb); add(`${g}_arms`, limb);
  add(`${g}_top_${L.top}`, topM); if (leather) add(`${g}_top_tank`, partMat([L.topC, dark(L.topC, 0.75)], { roughness: 0.92 }, 0, 'jersey'), false);
  add(`${g}_bot_${L.bot}`, botM); if (L.bot === 'shorts') add(`${g}_shins`, limb); add(`${g}_shoe_${L.shoe}`, shoeM);
  const capped = L.style === 'bonnet' || L.style === 'casquette', off = hy - data.headY.m;
  // les coiffures sont sculptées à la hauteur masculine
  const hg = new THREE.Group(); hg.position.y = -hy + data.headY.m - data.headY.m; B.head.add(hg);
  const rigid = (name, m) => { if (!geos[name]) return; const s = new THREE.Mesh(geos[name], m); s.position.set(0, -data.headY.m, 0.015); s.castShadow = s.receiveShadow = true; B.head.add(useLod(s)); if (!mats.includes(m)) mats.push(m); return s; };
  B.head.remove(hg); void off;
  rigid('hair_' + L.style, capped ? hat : hair); if (capped) rigid('hair_dessous', hair); add(`${g}_brow`, HAIRS.indexOf(L.hair) > 5 ? partMat(['#3a2a22'], { roughness: 0.7 }) : hair, false);
  if (L.beard) rigid('beard_' + L.beard, hair);

  const e = data.eyes[g + L.head], lids = [];
  for (const s of [-1, 1]) {
    const y = new THREE.Mesh(eyeGeo, eyeMat(L.eye)); y.position.set(data.eye[0] * s, data.eye[1], data.eye[2] + 0.015); y.scale.setScalar(0.0172 * e); B.head.add(y);
    const l = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ color: dark(L.skin, 0.8), roughness: 0.6 })); l.position.copy(y.position); l.scale.setScalar(0.0179 * e); l.rotation.x = -0.55; B.head.add(l); lids.push(l); mats.push(l.material); y.userData.eye = 1; lids.push();
    if (L.glasses) { const r = new THREE.Mesh(rim, black); r.position.set(0.0335 * s, 0.112, 0.1115); r.rotation.y = 0.16 * s; r.castShadow = true; B.head.add(r); const t = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.003, 0.085), black); t.position.set(0.0615 * s, 0.117, 0.066); t.rotation.y = 0.17 * s; B.head.add(t); }
  }
  if (L.glasses) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.0025, 0.0025), black); t.position.set(0, 0.116, 0.114); B.head.add(t); }
  root.scale.setScalar(L.h); B.head.scale.setScalar(1.06);

  const p = { root, body: B.hips, head: B.head, B, look: L, skinHex: L.skin, name: L.name, pose: 'stand', t: Math.random() * 9, blink: Math.random() * 4, look2: null };

  const project = (src, canvas, c, dir, out, size, rough) => {
    const side = new THREE.Vector3().crossVectors(dir, out), G = new THREE.BufferGeometry(), P = src.attributes.position, N = src.attributes.normal, uv = new Float32Array(P.count * 2), v = new THREE.Vector3(), n = new THREE.Vector3(), id = src.index.array, keep = [];
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(c); uv[i * 2] = 0.5 - v.dot(side) / size; uv[i * 2 + 1] = 0.5 - v.dot(dir) / size; }
    for (let i = 0; i < src.userData.full; i += 3) { let ok = 0; for (let q = 0; q < 3; q++) { const j = id[i + q]; n.fromBufferAttribute(N, j); if (n.dot(out) > 0.05 && uv[j * 2] > -0.3 && uv[j * 2] < 1.3 && uv[j * 2 + 1] > -0.3 && uv[j * 2 + 1] < 1.3) ok++; } if (ok === 3) keep.push(id[i], id[i + 1], id[i + 2]); }
    for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) G.setAttribute(k, src.attributes[k].clone()); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setIndex(keep);
    const tx = new THREE.CanvasTexture(canvas); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SkinnedMesh(G, new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: rough, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
    m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; m.receiveShadow = true; root.add(m); (p.decals ??= []).push(m);
  };
  /** Projette une image d'encre sur la peau. spot : foreL, armL, foreR, armR, shinL */
  p.ink = (canvas, spot = 'foreL') => {
    const src = geos[spot.startsWith('shin') ? `${g}_shins` : `${g}_arms`], s = spot.endsWith('L') ? 1 : -1, k = spot.slice(0, -1), a = new THREE.Vector3(...J[k === 'arm' ? 'sh' : k === 'fore' ? 'el' : 'kn']), b = new THREE.Vector3(...J[k === 'arm' ? 'el' : k === 'fore' ? 'wr' : 'an']); a.x *= s; b.x *= s;
    const dir = b.clone().sub(a).normalize(), c = a.lerp(b, k === 'arm' ? 0.5 : 0.42), out = k === 'shin' ? new THREE.Vector3(s, 0, 0.2) : new THREE.Vector3(s, 0, k === 'arm' ? 0.35 : 0.25); out.addScaledVector(dir, -out.dot(dir)).normalize();
    project(src, canvas, c, dir, out, k === 'arm' ? 0.115 : 0.105, 0.6);
  };
  const sketch = (id, light) => { const d = DESIGNS.find(q => q.id === id), c = document.createElement('canvas'); c.width = c.height = 128; if (d) drawDesign(c.getContext('2d'), d, 8, 8, 112, { width: 26, ink: light ? '#f3ecdd' : '#1d2430' }); return c; };
  if (L.top === 'tee' && L.print) project(geos[`${g}_top_tee`], sketch(L.print, new THREE.Color(L.topC).getHSL({}).l < 0.42), new THREE.Vector3(0, 1.27, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), 0.2, 0.9);
  p.wearTattoo = (canvas, spot = 'avant-bras') => p.ink(canvas, spot === 'epaule' ? 'armL' : spot === 'mollet' && L.bot === 'shorts' ? 'shinL' : 'foreL');
  if (L.ink && !['hoodie', 'jacket', 'shirt'].includes(L.top)) p.ink(sketch(L.ink[0]), L.ink[1]);

  // --- animation ---
  const cur = {}; const val = (k, v, r) => (cur[k] = cur[k] === undefined ? v : cur[k] + (v - cur[k]) * r);
  const arm = (s, swing, out, bend, twist, r) => { const k = s > 0 ? 'L' : 'R', sw = val('s' + k, swing, r), ou = val('o' + k, out, r), be = val('b' + k, bend, r), tw = val('t' + k, twist, r); B['arm' + k].quaternion.setFromAxisAngle(X, sw).multiply(qz.setFromAxisAngle(Z, (-(A - 0.13) + ou) * s)); if (tw) B['arm' + k].quaternion.multiply(qx.setFromAxisAngle(Y, tw * s)); B['fore' + k].quaternion.setFromAxisAngle(s > 0 ? AXL : AXR, -be); };
  const leg = (s, swing, out, bend, foot, r) => { const k = s > 0 ? 'L' : 'R'; B['leg' + k].rotation.set(val('l' + k, swing, r), 0, val('lo' + k, out, r) * s); B['shin' + k].rotation.x = val('k' + k, bend, r); B['foot' + k].rotation.x = val('f' + k, foot, r); };
  p.update = dt => {
    p.t += dt; const t = p.t, r = Math.min(1, dt * 7), W = p.pose === 'walk'; let y = 0.93, lean = 0, chest = 0, hx = 0, hyw = Math.sin(t * 0.55) * 0.18, sway = 0;
    if (W) {
      const w = t * 7.2, a = Math.sin(w), c = Math.cos(w);
      leg(1, -a * 0.46, 0, 0.12 + Math.max(0, c) * 0.85, a > 0 ? -0.12 * a : 0.15, 1); leg(-1, a * 0.46, 0, 0.12 + Math.max(0, -c) * 0.85, a < 0 ? 0.12 * a : 0.15, 1);
      arm(1, a * 0.42, 0, 0.28 + Math.max(0, -a) * 0.25, 0, 0.6); arm(-1, -a * 0.42, 0, 0.28 + Math.max(0, a) * 0.25, 0, 0.6); y = 0.915 + Math.abs(c) * 0.022; chest = 0; sway = a * 0.07; lean = 0.03; hyw = 0;
    } else if (p.pose === 'sit') { y = 0.56; leg(1, -1.5, 0.12, 1.45, 0, r); leg(-1, -1.46, 0.12, 1.5, 0, r); arm(1, -0.55, 0.05, 0.75, -0.35, r); arm(-1, -0.5, 0.05, 0.85, -0.35, r); lean = -0.05; hx = Math.sin(t * 0.4 + 1) > 0.2 ? 0.28 : 0; }
    else if (p.pose === 'lie') { y = 0.665; lean = -0.72; leg(1, -0.62, 0.05, 0.16, 0.2, r); leg(-1, -0.62, 0.05, 0.16, 0.2, r); arm(1, 0.32, 0.42, 0.72, 0, r); arm(-1, 0.32, 0.42, 0.72, 0, r); hx = 0.38; }
    else if (p.pose === 'work') { y = 0.6; leg(1, -1.42, 0.3, 1.4, 0, r); leg(-1, -1.42, 0.3, 1.4, 0, r); lean = 0.22; chest = 0.2; hx = 0.35; hyw = 0; arm(1, -0.75, 0.1, 0.8, -0.3, r); arm(-1, -0.8 + Math.sin(t * 3.1) * 0.02, 0.1, 0.85 + Math.sin(t * 2.3) * 0.03, -0.3, r); }
    else { const q = Math.sin(t * 0.5) * 0.04; leg(1, 0, 0.03, 0.02, 0, r); leg(-1, 0, 0.05, 0.02, 0, r); const g_ = p.gesture > 0; if (g_) p.gesture -= dt; arm(1, 0.02 + q * 0.5, 0, 0.18, 0, r); arm(-1, g_ ? -0.75 : 0.02 - q * 0.5, 0.05, g_ ? 1.1 + Math.sin(t * 7) * 0.18 : 0.18, g_ ? 0.2 : 0, r); sway = q; }
    y += Math.sin(t * 1.9) * 0.0025; B.hips.position.y = val('y', y, W ? 0.5 : r); B.hips.rotation.set(val('lean', lean, r), 0, 0); B.spine.rotation.set(val('ch', chest, r), sway * 0.5, 0); const br = Math.sin(t * 1.9) * 0.012; B.chest.rotation.set(br, sway, 0);
    B.neck.rotation.set(val('nx', hx * 0.4, r) - br, val('ny', hyw * 0.4, r), 0); B.head.rotation.set(val('hx', hx * 0.6 - (p.pose === 'lie' ? 0 : lean * 0.5), r), val('hy', hyw * 0.6, r), Math.sin(t * 0.37) * 0.03);
    p.blink -= dt; if (p.blink < 0) p.blink = 1.8 + Math.random() * 3.5; const bl = p.blink < 0.13 ? Math.sin((p.blink / 0.13) * Math.PI) : 0; for (const l of lids) l.rotation.x = -0.55 + bl * 1.45;
  };
  p.update(0); 
  p.dispose = () => { mats.forEach(m => m.dispose()); p.decals?.forEach(d => { d.material.map.dispose(); d.material.dispose(); d.geometry.dispose(); }); skel.dispose(); };
  return p;
}

export const limbGeometry = id => geos['limb_' + id];
