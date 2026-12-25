// Personnages : pièces sculptées (assets/people.*) assemblées sur un squelette commun.
// Un « look » est un objet simple, sérialisable : le même look redonne toujours la même personne.
import * as THREE from '../vendor/three.module.js';
import { drawDesign, DESIGNS, byId } from './designs.js';

const SKINS = ['#f3cdb0', '#eab994', '#d8a27a', '#b87f58', '#8e5a3a', '#6b442c', '#f8dccb', '#f1d3c4'];
const HAIRS = ['#15121a', '#2c1c17', '#5a3322', '#9a5a2a', '#dcb671', '#b0402a', '#e6e2ea', '#6a35a8', '#d13f78', '#a3142f', '#1f7f86', '#3b4fb0'], VIVID = 6;
const EYES = ['#5a3520', '#7a5230', '#3f8a5c', '#3f86c0', '#6d7a88', '#7a4fc0', '#a8802c'];
const TOPS = ['#1b1922', '#1b1922', '#24202e', '#5c1730', '#3d2166', '#8f1f38', '#e6dfd2', '#2f3a34', '#3a3f58', '#6b6472'];
const PANTS = ['#1c1a23', '#1c1a23', '#26242f', '#2b3040', '#3a2530', '#4a4a55', '#2f2745'];
const NAMES = { f: ['Léa', 'Inès', 'Mila', 'Zoé', 'Aya', 'Jade', 'Nina', 'Lina', 'Rose', 'Kenza', 'Alma', 'Salomé', 'Iris', 'Maud', 'Morgane', 'Lilith', 'Ambre', 'Wendy'], m: ['Noé', 'Hugo', 'Yanis', 'Malo', 'Tom', 'Sacha', 'Eliott', 'Marius', 'Axel', 'Lou', 'Karim', 'Basile', 'Léon', 'Oscar', 'Damien', 'Edgar', 'Victor', 'Corbin'] };
const HAIR = { m: ['court', 'court', 'raie', 'raie', 'boucles', 'afro', 'rase', 'crete', 'pics', 'bonnet', 'casquette', 'libre', 'libre'], f: ['long', 'long', 'libre', 'ondule', 'ondule', 'carre', 'carre', 'queue', 'queue', 'couettes', 'couettes', 'chignon', 'boucles', 'afro', 'bonnet'] };
const TOPK = { m: ['tee', 'tee', 'tank', 'hoodie', 'jacket', 'jacket', 'shirt', 'maille'], f: ['tee', 'tank', 'corset', 'corset', 'jacket', 'jacket', 'hoodie', 'maille', 'maille'] };
const LIPS = ['#7a1230', '#2a1420', '#a81f3a', '#5a1f52', '#c25a62', '#b04a52'], SHADOW = ['#1a1220', '#3a1440', '#5a1428', '#201a34', '#6a3a3a'];
const pick = a => a[(Math.random() * a.length) | 0];

let data, geos = {};
/** Ajoute après les triangles d'origine deux versions allégées : personnages éloignés, puis ombres. */
function addLod(g, cell) {
  const I = g.index.array, a = thin(g, cell), b = thin(g, cell * 2.2), all = new Uint16Array(I.length + a.length + b.length); all.set(I); all.set(a, I.length); all.set(b, I.length + a.length); g.setIndex(new THREE.BufferAttribute(all, 1)); Object.assign(g.userData, { full: I.length, low: a.length, shade: b.length });
}
function thin(g, cell) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, rep = new Uint16Array(P.count), map = new Map(), keys = [], A = g.attributes.aPart, out = [];
  for (let i = 0; i < P.count; i++) { // une cellule par orientation : les deux faces d'un tissu ne se mélangent pas
    const k = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)},${N.getX(i) > 0 ? 1 : 0}${N.getZ(i) > 0 ? 1 : 0}`; keys[i] = k; if (!map.has(k) || A.getY(i) > A.getY(map.get(k))) map.set(k, i);
  }
  for (let i = 0; i < P.count; i++) rep[i] = map.get(keys[i]);
  for (let i = 0; i < I.length; i += 3) { const a = rep[I[i]], b = rep[I[i + 1]], c = rep[I[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  return out;
}
const camP = new THREE.Vector3(), objP = new THREE.Vector3();
function useLod(m) {
  const near = g => g.setDrawRange(0, g.userData.full), far = g => g.setDrawRange(g.userData.full, g.userData.low);
  m.onBeforeRender = (r, s, cam, g) => { if (g.userData.full) (camP.setFromMatrixPosition(cam.matrixWorld).distanceToSquared(objP.setFromMatrixPosition(m.matrixWorld)) > 42 ? far : near)(g); };
  m.onBeforeShadow = (r, o, cam, sc, g) => { if (g.userData.full) g.setDrawRange(g.userData.full + g.userData.low, g.userData.shade); }; return m;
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
    addLod(g, name.includes('head') || name.includes('hair') || name.includes('beard') || name.includes('brow') ? 0.0105 : 0.0165);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
  }
}

/** Détail fin calculé à l'écran, dans la pose de référence : pores, mailles, sergé, mèches. h : relief, t : teinte. */
const DETAIL = {
  skin: `float n = fbm(P * 38.0), m = vn(P * 900.0) * near(900.0); h = m * 0.00006 + vn(P * 330.0) * near(330.0) * 0.00007; t *= mix(vec3(0.955, 0.90, 0.88), vec3(1.03, 1.03, 1.02), n); t *= 1.0 - 0.05 * m; float fr = smoothstep(0.78, 0.90, vn(P * 420.0 + 7.0)) * smoothstep(0.45, 0.70, vn(P * 21.0)) * near(420.0); t *= mix(vec3(1.0), vec3(0.86, 0.74, 0.66), fr * uFreck); rg = mix(0.92, 1.12, vn(P * 60.0));`,
  hair: `float a = atan(P.x, P.z + 0.02); float s1 = vn(vec3(a * 60.0, P.y * 5.0, P.z * 8.0)), s2 = vn(vec3(a * 210.0, P.y * 9.0, 3.0)) * near(700.0); h = (s1 * 0.5 + s2 * 0.6) * 0.00045; float vy = P.y - uBlush; t *= mix(0.86, 1.12, s1 * 0.4 + s2 * 0.6) * mix(0.62, 1.10, smoothstep(-0.10, 0.20, vy)); float hl = exp(-sq((vy - 0.185 + 0.012 * s1) / 0.020)); t += (0.05 + t * 0.55) * hl * (0.5 + 0.5 * s2); rg = mix(0.75, 1.2, s2);`,
  resille: `float th = atan(P.x - sign(P.x) * 0.09, P.z), k = clamp(1.5 - pxl * 150.0, 0.0, 1.0); vec2 u = vec2(th * 0.052, P.y) * 170.0; vec2 w = abs(sin(vec2(u.x + u.y, u.x - u.y))); float net = 1.0 - smoothstep(0.10, 0.22, min(w.x, w.y)); t = mix(t, vec3(0.012, 0.010, 0.016), mix(0.40, net, k)); h = net * k * 0.0004;`,
  mailles: `float th = abs(P.y - 0.9), k = clamp(1.6 - pxl * 170.0, 0.0, 1.0); bool arm = abs(P.x) > 0.17; vec2 u = (arm ? vec2(atan(P.z + 0.012, dot(vec2(abs(P.x) - 0.150, P.y - 1.376), vec2(0.883, 0.469))) * 0.040, dot(vec2(abs(P.x), -P.y), vec2(0.469, 0.883))) : vec2(atan(P.x, P.z) * 0.13, P.y)) * 210.0; vec2 w = abs(sin(vec2(u.x + u.y, u.x - u.y))); float net = 1.0 - smoothstep(0.10, 0.24, min(w.x, w.y)); if (P.y < 1.19 && abs(P.x) < 0.17) net = 1.0; if (net < 0.5 && k > 0.35) discard; h = net * 0.0004;`,
  knit: `vec2 u = vec2(atan(P.x, P.z) * 0.13 + P.y * 0.03, P.y) * 620.0; float k = near(620.0); float w = abs(sin(u.x)) * (0.6 + 0.4 * abs(sin(u.y + step(0.0, sin(u.x)) * 1.57))); h = w * k * 0.00045; t *= mix(1.0, 0.80 + 0.28 * w, k); t *= 0.93 + 0.13 * fbm(P * 26.0);`,
  jersey: `vec2 u = vec2(atan(P.x, P.z) * 0.13, P.y) * 1500.0; float k = near(1500.0), w = abs(sin(u.x)) * (0.7 + 0.3 * abs(sin(u.y))); h = w * k * 0.00016; t *= mix(1.0, 0.90 + 0.16 * w, k) * (0.93 + 0.13 * fbm(P * 24.0));`,
  denim: `float u = (atan(P.x - sign(P.x) * 0.1, P.z) * 0.09 + P.y) * 1500.0, k = near(1500.0), w = 0.5 + 0.5 * sin(u); h = w * k * 0.0003; float f = fbm(P * vec3(70.0, 14.0, 70.0)), wear = smoothstep(0.02, 0.09, P.z) * (exp(-sq((P.y - 0.72) / 0.14)) + 0.8 * exp(-sq((P.y - 0.5) / 0.05))); t *= mix(0.94, 0.78 + 0.4 * w, k) * (0.86 + 0.26 * f); t = mix(t, vec3(0.62, 0.70, 0.80), wear * 0.13 * f);`,
  weave: `vec2 u = vec2(atan(P.x, P.z) * 0.13, P.y) * 1100.0; float k = near(1100.0), w = 0.5 + 0.5 * sin(u.x) * sin(u.y); h = w * k * 0.0003; t *= mix(1.0, 0.86 + 0.24 * w, k) * (0.94 + 0.12 * fbm(P * 22.0));`,
  leather: `float c = fbm(P * 190.0), d = fbm(P * 28.0); h = c * near(400.0) * 0.0007; t *= 0.75 + 0.55 * d; rg = 0.75 + 0.6 * c;`,
};
/** Visage : la peau, plus lèvres, ombre à paupières, barbe naissante et ailes du nez dessinées au pixel près. */
DETAIL.face = DETAIL.skin + `
  { vec3 q = vec3(abs(vP.x), vP.y - uBlush, vP.z); float fz = smoothstep(0.045, 0.062, q.z), e = max(pxl, 0.0003), xx = q.x / 0.0190; float y0 = 0.0400 + 6.5 * q.x * q.x;
    float hu = 0.0056 * uMouth.y * pow(max(0.0, 1.0 - xx * xx), 0.7) * (1.0 - 0.24 * exp(-q.x * q.x / 0.000008)), hl = 0.0078 * uMouth.y * pow(max(0.0, 1.0 - q.x * q.x / 0.000289), 0.75);
    float lm = smoothstep(-e, e, y0 + hu - q.y) * smoothstep(-e, e, q.y - y0 + hl) * step(q.x, 0.0189) * fz; t = mix(t, uLip.rgb * (0.85 + 0.35 * smoothstep(0.0, -0.006, q.y - y0)), lm * uLip.a); rg = mix(rg, 0.62, lm);
    t *= mix(1.0, 0.30, exp(-sq((q.y - y0) / 0.0009)) * smoothstep(0.0215, 0.0180, q.x) * fz); t *= 1.0 - 0.10 * exp(-sq((q.y - y0 + hl + 0.0035) / 0.0028)) * smoothstep(0.016, 0.006, q.x) * fz;
    vec2 d = (q.xy - vec2(0.0360, 0.1085)) / vec2(0.0270, 0.0165); t = mix(t, uSha.rgb, exp(-dot(d, d) * 1.5) * uSha.a * smoothstep(0.03, 0.05, q.z)); vec2 d2 = (q.xy - vec2(0.0345, 0.0895)) / vec2(0.022, 0.007); t = mix(t, uSha.rgb, exp(-dot(d2, d2) * 1.6) * uSha.a * 0.5 * smoothstep(0.03, 0.05, q.z));
    t *= 1.0 - 0.45 * exp(-(sq((q.x - 0.0052) / 0.0026) + sq((q.y - 0.0600) / 0.0018))) * step(0.07, q.z);
    float st = smoothstep(0.066, 0.045, q.y - 0.018 * smoothstep(0.03, -0.01, q.z)) * smoothstep(-0.04, -0.01, q.y) * smoothstep(-0.03, 0.0, q.z) * (1.0 - lm); t = mix(t, t * vec3(0.62, 0.60, 0.62), st * uMouth.x * (0.6 + 0.6 * vn(P * 900.0) * near(900.0))); }`;
/** Matière teintée par pièce : palette[partie] x occlusion. blush : hauteur de la tête, pour rosir les joues. */
export function partMat(palette, o = {}, blush = 0, kind = '', freck = 0, mk = null) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...o }), pal = palette.map(c => new THREE.Color(c)); while (pal.length < 4) pal.push(pal[0]);
  m.onBeforeCompile = s => {
    s.uniforms.uPal = { value: pal }; s.uniforms.uBlush = { value: blush }; s.uniforms.uFreck = { value: freck }; if (mk) { const v4 = (c, a) => { const q = new THREE.Color(c); return new THREE.Vector4(q.r, q.g, q.b, a); }; s.uniforms.uLip = { value: v4(mk.lip, mk.lipA) }; s.uniforms.uSha = { value: v4(mk.sha, mk.shaA) }; s.uniforms.uMouth = { value: new THREE.Vector2(mk.stub, mk.full) }; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPart; uniform vec3 uPal[4]; uniform float uBlush; varying vec3 vPal; varying vec3 vP; varying float vPt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vP = position; vPt = aPart.x; vPal = uPal[int(aPart.x + 0.5)];
        if (uBlush > 0.0 && ${kind === 'hair' ? 'false' : 'true'}) { vec3 h = position - vec3(0.0, uBlush, 0.0); vec3 a = vec3(abs(h.x), h.yz);
          float r = exp(-dot(a - vec3(0.043, 0.074, 0.062), a - vec3(0.043, 0.074, 0.062)) * 1900.0) + 0.9 * exp(-dot(a - vec3(0.0, 0.067, 0.098), a - vec3(0.0, 0.067, 0.098)) * 5200.0) + 0.7 * exp(-dot(a - vec3(0.08, 0.11, -0.01), a - vec3(0.08, 0.11, -0.01)) * 1800.0);
          vPal *= mix(vec3(1.0), vec3(1.05, 0.76, 0.76), min(r, 1.0) * 0.6); }
        vPal *= mix(vec3(0.42, 0.33, 0.33), vec3(1.0), aPart.y);`);
    if (!kind) { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPal;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vPal;'); return; }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPal, vP; varying float vPt; uniform float uFreck, uBlush; float pxl; ${mk ? 'uniform vec4 uLip, uSha; uniform vec2 uMouth;' : ''}
      float hs(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float sq(float x){ return x * x; }
      float fbm(vec3 p){ return vn(p) * 0.55 + vn(p * 2.1) * 0.29 + vn(p * 4.3) * 0.16; }
      float near(float f){ return clamp(1.6 - pxl * f * 0.9, 0.0, 1.0); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 P = vP + 10.0 * vec3(0.0), t = vPal; float h = 0.0, rg = 1.0; pxl = max(length(dFdx(vP)), length(dFdy(vP)));
      { ${DETAIL[kind]} } diffuseColor.rgb *= t;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * rg, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { if (!(dot(normal, normal) > 0.01)) normal = normalize(cross(dFdx(-vViewPosition), dFdy(-vViewPosition))); vec3 n0 = normal, sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec2 dh = clamp(vec2(dFdx(h), dFdy(h)), -pxl, pxl); vec3 nb = abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2); normal = dot(nb, nb) > 1e-20 ? normalize(nb) : n0; }`);
    if (kind === 'skin' || kind === 'face') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float rim = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.035, 0.02) * (0.25 + rim * rim); }');
  };
  m.customProgramCacheKey = () => 'part' + kind;
  return m;
}
const dark = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

export function randomLook(o = {}) {
  const g = o.g ?? pick(['m', 'f']), f = g === 'f', skin = pick(SKINS), deep = ['#8e5a3a', '#6b442c', '#b87f58'].includes(skin), vivid = Math.random() < (f ? 0.45 : 0.22), hair = vivid ? pick(HAIRS.slice(VIVID)) : pick(deep ? HAIRS.slice(0, 3) : [HAIRS[0], HAIRS[0], ...HAIRS.slice(0, VIVID)]), goth = Math.random() < 0.7;
  const top = pick(TOPK[g]), bot = pick(f ? ['jeans', 'jeans', 'jupe', 'jupe', 'shorts', 'cargo'] : ['jeans', 'jeans', 'cargo', 'cargo', 'shorts']), ink = () => [pick(DESIGNS).id, pick(['armR', 'foreR', 'armL'])];
  return { g, name: pick(NAMES[g]), skin, hair, style: pick(deep && Math.random() < 0.5 ? ['afro', 'boucles', 'rase'].slice(0, f ? 2 : 3) : HAIR[g]), head: (Math.random() * 3) | 0, eye: pick(EYES), top, topC: pick(TOPS), trim: pick(['#8f1f38', '#4b2a6b', '#d8ab52', '#1b1922']), bot, botC: pick(PANTS), shoe: pick(['sneakers', 'boots', 'boots']), shoeC: pick(['#efe9dd', '#17151c', '#8f1f38', '#17151c']),
    print: Math.random() < 0.6 ? pick(DESIGNS).id : '', beard: !f && Math.random() < 0.4 ? pick(['courte', 'courte', 'longue']) : '', stub: !f && Math.random() < 0.6 ? 0.7 : 0, glasses: Math.random() < 0.14, freck: Math.random() < 0.3 ? 1 : 0, h: 0.95 + Math.random() * 0.09, ink: Math.random() < 0.7 ? ink() : null, ink2: Math.random() < 0.4 ? ink() : null,
    lip: f ? pick(goth ? LIPS : LIPS.slice(4)) : '', sha: f ? pick(goth ? SHADOW : SHADOW.slice(4)) : goth && Math.random() < 0.35 ? SHADOW[0] : '', net: bot !== 'jeans' && bot !== 'cargo' && Math.random() < 0.7 ? 1 : 0, choker: Math.random() < (f ? 0.6 : 0.2) ? pick(['velours', 'anneau', 'clous']) : '', chain: Math.random() < 0.4 ? pick(['croix', 'lune', 'crane']) : '', ears: Math.random() < 0.65 ? pick(['anneaux', 'clou', 'croix']) : '', pierce: Math.random() < 0.5 ? pick(['septum', 'narine', 'levre', 'arcade']) : '', cuff: Math.random() < 0.4 ? 1 : 0, belt: Math.random() < 0.5 ? 1 : 0, ...o };
}

let irisTex = {};
function eyeMat(c) {
  if (!irisTex[c]) {
    const v = document.createElement('canvas'); v.width = v.height = 256; const x = v.getContext('2d'); x.scale(2, 2); const sc = x.createRadialGradient(64, 64, 30, 64, 64, 64); sc.addColorStop(0, '#fbf8f5'); sc.addColorStop(0.8, '#efe6e2'); sc.addColorStop(1, '#cfaaa4'); x.fillStyle = sc; x.fillRect(0, 0, 128, 128);
    const g = x.createRadialGradient(64, 78, 4, 64, 64, 38); g.addColorStop(0, dark(c, 3.2)); g.addColorStop(0.55, dark(c, 1.5)); g.addColorStop(0.82, c); g.addColorStop(1, dark(c, 0.18)); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 38, 0, 7); x.fill(); x.lineWidth = 0.9; for (let i = 0; i < 70; i++) { const a = i * 0.0898 + Math.sin(i * 7) * 0.03, q = 18 + (i % 5) * 2; x.strokeStyle = i % 2 ? 'rgba(255,240,210,.26)' : 'rgba(0,0,0,.20)'; x.beginPath(); x.moveTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); x.lineTo(64 + Math.cos(a) * 33, 64 + Math.sin(a) * 33); x.stroke(); } x.strokeStyle = 'rgba(12,8,16,.85)'; x.lineWidth = 3.4; x.beginPath(); x.arc(64, 64, 36.8, 0, 7); x.stroke();
    x.fillStyle = '#08060a'; x.beginPath(); x.arc(64, 64, 17.5, 0, 7); x.fill(); const sh = x.createLinearGradient(0, 24, 0, 62); sh.addColorStop(0, 'rgba(10,6,16,.62)'); sh.addColorStop(1, 'rgba(10,6,16,0)'); x.fillStyle = sh; x.fillRect(0, 0, 128, 62); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(77, 48, 8.4, 7.4, 0.5, 0, 7); x.fill(); x.globalAlpha = 0.7; x.beginPath(); x.arc(51, 80, 3.6, 0, 7); x.fill(); x.globalAlpha = 1;
    const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; irisTex[c] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.12 });
  }
  return irisTex[c];
}
const eyeGeo = (() => { const g = new THREE.SphereGeometry(1, 32, 24), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); uv.setXY(i, z > 0 ? 0.5 + p.getX(i) * 0.5 : 0.02, z > 0 ? 0.5 + p.getY(i) * 0.5 : 0.02); } return g; })();
const lidGeo = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
/** Trait de cils : ruban sombre posé sur le bord de la paupière, avec une pointe vers la tempe. */
const lashGeo = (() => { const memo = {}; return (f, s, up) => memo[`${f}${s}${up}`] ??= (() => { const [ox, oy, tl] = f ? [0.0205, 0.0136, 0.16] : [0.0190, 0.0104, 0.05], R = 0.0252, n = 26, P = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, a = Math.PI * (1 - u), k = up ? 1 : -1, x = Math.cos(a) * ox, y = Math.sin(a) * oy * k + tl * x, w = up ? (f ? 0.0011 + 0.0034 * u * u : 0.0010 + 0.0008 * u) : 0.0002 + (f ? 0.0010 : 0.0004) * u, wing = up && f ? Math.max(0, u - 0.84) / 0.16 : 0, nx = Math.cos(a) * 0.55 + wing * 1.5, ny = Math.sin(a) * k + wing * 0.55, X0 = x * 1.0, Y0 = y - 0.0004 * k, X1 = x + nx * w * (1 + wing * 0.8), Y1 = y + ny * w * (1 + wing * 0.6), z = (q, r, e) => Math.sqrt(Math.max(1e-6, R * R - q * q - r * r)) + e; P.push(X0 * s, Y0, z(X0, Y0, 0.0002), X1 * s, Y1, z(Math.min(X1, 0.023), Y1, up ? 0.0016 : 0.0004)); if (i) { const b = i * 2; I.push(b - 2, b, b - 1, b, b + 1, b - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })(); })();
const lashMat = new THREE.MeshStandardMaterial({ color: '#0c090e', roughness: 0.6, side: THREE.DoubleSide }), silver = new THREE.MeshStandardMaterial({ color: '#d5d8e0', metalness: 1, roughness: 0.22 }), velvet = new THREE.MeshStandardMaterial({ color: '#120f16', roughness: 0.8 });
const rim = new THREE.TorusGeometry(0.0255, 0.0016, 8, 32), black = new THREE.MeshStandardMaterial({ color: '#1b1a20', roughness: 0.3 });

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

  const f = g === 'f', skinC = new THREE.Color(L.skin), nat = '#' + skinC.clone().lerp(new THREE.Color('#a8424a'), 0.42).getHexString(), mk = { lip: L.lip || nat, lipA: L.lip ? 0.92 : f ? 0.8 : 0.5, sha: L.sha || nat, shaA: L.sha ? (f ? 0.72 : 0.55) : 0.12, stub: L.beard ? 0.5 : L.stub ?? 0, full: f ? 1.05 : 0.86 };
  const skin = partMat([L.skin], { roughness: 0.50 }, hy, 'face', L.freck ?? 0, mk), limb = partMat([L.skin], { roughness: 0.55 }, 0, 'skin', (L.freck ?? 0) * 0.6);
  const hair = partMat([L.hair, L.hair], { roughness: 0.42, envMapIntensity: 1.4 }, data.headY.m, 'hair'), hat = partMat([L.topC, L.trim], { roughness: 0.92 }, 0, 'jersey');
  const leather = L.top === 'jacket', cor = L.top === 'corset', mesh_ = L.top === 'maille', topC = leather ? '#1e1c24' : mesh_ ? '#15131a' : L.topC, topM = partMat([topC, leather ? '#17161c' : cor ? (L.topC === '#1b1922' ? L.trim : '#17151c') : dark(L.topC, L.top === 'tee' ? 0.72 : 0.85)], { roughness: leather ? 0.40 : cor ? 0.48 : 0.93, side: mesh_ ? THREE.DoubleSide : THREE.FrontSide }, 0, leather ? 'leather' : mesh_ ? 'mailles' : L.top === 'shirt' || cor ? 'weave' : L.top === 'hoodie' ? 'knit' : 'jersey');
  const botM = partMat([L.botC, '#17131a', dark(L.botC, 1.35)], { roughness: 0.9, side: L.bot === 'jupe' ? THREE.DoubleSide : THREE.FrontSide }, 0, L.bot === 'jeans' ? 'denim' : 'weave'), shoeM = partMat([L.shoe === 'boots' && L.shoeC === '#efe9dd' ? '#17151c' : L.shoeC, L.shoe === 'boots' ? '#0f0e13' : '#f0ece2'], { roughness: L.shoe === 'boots' ? 0.38 : 0.62 }, 0, L.shoe === 'boots' ? 'leather' : 'weave');
  add(`${g}_head_${g}${L.head}`, skin); add(`${g}_bust`, limb); add(`${g}_arms`, limb);
  add(`${g}_top_${L.top}`, topM); if (leather || mesh_) add(`${g}_top_tank`, partMat([leather ? L.topC : '#17151c', dark(L.topC, 0.75)], { roughness: 0.92 }, 0, 'jersey'), false);
  add(`${g}_bot_${L.bot}`, botM); if (L.bot === 'shorts' || L.bot === 'jupe') add(`${g}_legs`, L.net ? partMat([L.skin], { roughness: 0.6 }, 0, 'resille') : limb); add(`${g}_shoe_${L.shoe}`, shoeM);
  const capped = L.style === 'bonnet' || L.style === 'casquette';
  // les coiffures sont sculptées à la hauteur masculine
  const rigid = (name, m) => { if (!geos[name]) return; const s = new THREE.Mesh(geos[name], m); s.position.set(0, -data.headY.m, 0.015); s.castShadow = s.receiveShadow = true; B.head.add(useLod(s)); if (!mats.includes(m)) mats.push(m); return s; };
  rigid('hair_' + L.style, capped ? hat : hair); if (capped) rigid('hair_dessous', hair); add(`${g}_brow`, partMat([HAIRS.indexOf(L.hair) >= VIVID ? '#241a22' : dark(L.hair, 0.7)], { roughness: 0.8 }), false);
  if (L.beard) rigid('beard_' + L.beard, hair);
  // bijoux
  const put = (bone, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); bone.add(o); return o; }, tor = (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 10, 36, arc), H = B.head, hz = 0.015, own = p_ => { p_.userData.own = 1; return p_; }; void own;
  const jewel = L => {
  if (L.ears) for (const s of [-1, 1]) { const x = 0.0815 * s, y = 0.0800; if (L.ears === 'anneaux') put(H, tor(0.0125, 0.0013), silver, x, y - 0.011, -0.006 + hz, 0, 1.2 * s); else if (L.ears === 'clou') for (const q of [0, 0.017]) put(H, new THREE.SphereGeometry(0.0028, 12, 10), silver, x + 0.001 * s, y + 0.003 + q, -0.004 + hz - q * 0.4); else { put(H, tor(0.005, 0.0008), silver, x, y - 0.004, -0.004 + hz, 0, 1.2 * s); put(H, new THREE.BoxGeometry(0.0022, 0.022, 0.0016), silver, x, y - 0.021, -0.004 + hz); put(H, new THREE.BoxGeometry(0.0020, 0.0022, 0.012), silver, x, y - 0.0165, -0.004 + hz); } }
  const nz = { m: [0.0957, 0.0967, 0.0945], f: [0.0935, 0.0945, 0.0925] }[g][L.head]; if (L.pierce === 'septum') put(H, tor(0.0040, 0.0007), silver, 0, 0.0585, nz + hz - 0.0015, 0.35); if (L.pierce === 'narine') put(H, tor(0.0032, 0.0006), silver, 0.0090, 0.0625, 0.0895 + hz, 0, 1.0); if (L.pierce === 'levre') put(H, tor(0.0036, 0.0007), silver, 0.0085, 0.0330, 0.0850 + hz, 0, 1.35); if (L.pierce === 'arcade') for (const q of [0, 0.007]) put(H, new THREE.SphereGeometry(0.0018, 10, 8), silver, 0.0500 + q * 0.5, 0.1325 + (f ? 0.005 : 0) + q, 0.0725 + hz - q * 0.3);
  }; jewel(L);
  if (L.choker) { const c = new THREE.Group(), [y, z, rx, rz] = f ? [1.510, -0.0215, 0.0420, 0.0450] : [1.532, -0.0185, 0.0515, 0.0540], n0 = at.neck; c.position.set(0, y - n0[1], z - n0[2]); c.rotation.x = 0.16; B.neck.add(c); const C = put(c, new THREE.CylinderGeometry(1, 1.03, L.choker === 'velours' ? 0.013 : 0.016, 40, 1, true), velvet, 0, 0, 0); C.scale.set(rx, 1, rz); C.material.side = THREE.DoubleSide;
    if (L.choker === 'anneau') put(c, tor(0.0085, 0.0015), silver, 0, -0.011, rz + 0.002); else if (L.choker === 'clous') for (let i = -4; i <= 4; i++) put(c, new THREE.ConeGeometry(0.0034, 0.010, 8), silver, Math.sin(i * 0.36) * (rx + 0.004), 0, Math.cos(i * 0.36) * (rz + 0.004), Math.PI / 2, 0, -i * 0.36); else put(c, new THREE.OctahedronGeometry(0.0055), silver, 0, -0.010, rz + 0.001); }
  if (L.chain && !['hoodie', 'shirt'].includes(L.top)) { const z0 = f ? 0.098 : 0.128, y0 = f ? 0.055 : 0.062, C = [[-0.062, 0.20, 0.002], [-0.048, 0.13, z0 * 0.72], [0, y0, z0], [0.048, 0.13, z0 * 0.72], [0.062, 0.20, 0.002]]; put(B.chest, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(C.map(q => new THREE.Vector3(...q))), 40, 0.0012, 6), silver, 0, 0, 0); if (L.chain === 'croix') { put(B.chest, new THREE.BoxGeometry(0.0045, 0.034, 0.003), silver, 0, y0 - 0.018, z0 + 0.002); put(B.chest, new THREE.BoxGeometry(0.020, 0.0045, 0.003), silver, 0, y0 - 0.011, z0 + 0.002); } else if (L.chain === 'lune') put(B.chest, tor(0.0095, 0.0023, Math.PI * 1.35), silver, 0, y0 - 0.012, z0 + 0.002, 0, 0, -0.6); else { put(B.chest, new THREE.SphereGeometry(0.0085, 16, 12), silver, 0, y0 - 0.010, z0 + 0.002); put(B.chest, new THREE.BoxGeometry(0.0085, 0.007, 0.008), silver, 0, y0 - 0.019, z0 + 0.003); for (const s of [-1, 1]) put(B.chest, new THREE.SphereGeometry(0.0023, 8, 6), velvet, 0.0033 * s, y0 - 0.010, z0 + 0.0097); } }
  if (L.cuff && !['hoodie', 'jacket', 'shirt'].includes(L.top)) { const s = 1, dir = new THREE.Vector3(...J.wr).sub(new THREE.Vector3(...J.el)), c = dir.clone().multiplyScalar(0.90), r = f ? 0.0235 : 0.0295, q = new THREE.Quaternion().setFromUnitVectors(Y, dir.normalize()), h = new THREE.Group(); void s; h.position.copy(c); h.quaternion.copy(q); B.foreL.add(h); put(h, new THREE.CylinderGeometry(r, r * 1.10, 0.026, 28, 1, true), velvet, 0, 0, 0); for (let i = 0; i < 10; i++) { const a = i * 0.628; put(h, new THREE.ConeGeometry(0.0036, 0.009, 8), silver, Math.sin(a) * (r + 0.005), 0, Math.cos(a) * (r + 0.005), Math.PI / 2, 0, -a); } }
  if (L.belt && ['tank', 'corset', 'maille'].includes(L.top) && L.bot !== 'jupe') { const e = { jeans: 0.030, shorts: 0.036, cargo: 0.042 }[L.bot], y0 = 0.965 - at.hips[1]; for (const d of [0, 1]) put(B.hips, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const u = i / 8, a = 0.45 + u * 2.0; return new THREE.Vector3(Math.sin(a) * (0.153 + e), y0 - Math.sin(u * Math.PI) * (0.075 + d * 0.028), Math.cos(a) * (a > 1.57 ? 0.125 : 0.097) + Math.cos(a) * e); })), 60, 0.0021, 6), silver, 0, 0, 0); put(B.hips, new THREE.BoxGeometry(0.036, 0.028, 0.006), silver, 0, y0, 0.097 + e * 0.75); }

  const e = data.eyes[g + L.head], lids = [];
  for (const s of [-1, 1]) {
    const y = new THREE.Mesh(eyeGeo, eyeMat(L.eye)); y.position.set(data.eye[0] * s, data.eye[1], data.eye[2] + 0.015); y.scale.setScalar(0.0232 * e); B.head.add(y);
    const l = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ color: L.sha ? '#' + new THREE.Color(L.skin).lerp(new THREE.Color(L.sha), 0.6).getHexString() : dark(L.skin, 0.8), roughness: 0.6 })); l.position.copy(y.position); l.scale.setScalar(0.0243 * e); l.rotation.x = -0.74; for (const up of [true, false]) { const q = new THREE.Mesh(lashGeo(g === 'f', s, up), lashMat); q.position.copy(y.position); q.scale.setScalar(e); B.head.add(q); } B.head.add(l); lids.push(l); mats.push(l.material); y.userData.eye = 1; lids.push();
    if (L.glasses) { const r = new THREE.Mesh(rim, black); r.position.set(0.0345 * s, 0.101, 0.1115); r.rotation.y = 0.16 * s; r.castShadow = true; B.head.add(r); const t = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.003, 0.085), black); t.position.set(0.0655 * s, 0.106, 0.066); t.rotation.y = 0.17 * s; B.head.add(t); }
  }
  if (L.glasses) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.0025, 0.0025), black); t.position.set(0, 0.106, 0.1155); B.head.add(t); }
  root.scale.setScalar(L.h); B.head.scale.setScalar(g === 'f' ? 1.20 : 1.16);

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
    const src = geos[spot.startsWith('shin') ? `${g}_legs` : `${g}_arms`], s = spot.endsWith('L') ? 1 : -1, k = spot.slice(0, -1), a = new THREE.Vector3(...J[k === 'arm' ? 'sh' : k === 'fore' ? 'el' : 'kn']), b = new THREE.Vector3(...J[k === 'arm' ? 'el' : k === 'fore' ? 'wr' : 'an']); a.x *= s; b.x *= s;
    const dir = b.clone().sub(a).normalize(), c = a.lerp(b, k === 'arm' ? 0.5 : 0.42), out = k === 'shin' ? new THREE.Vector3(s, 0, 0.2) : new THREE.Vector3(s, 0, k === 'arm' ? 0.35 : 0.25); out.addScaledVector(dir, -out.dot(dir)).normalize();
    project(src, canvas, c, dir, out, k === 'arm' ? 0.115 : 0.105, 0.6);
  };
  const sketch = (id, light) => { const d = byId(id), c = document.createElement('canvas'); c.width = c.height = 128; if (d) drawDesign(c.getContext('2d'), d, 8, 8, 112, { ink: light ? '#f3ecdd' : '#1d2430' }); return c; };
  if (L.top === 'tee' && L.print) project(geos[`${g}_top_tee`], sketch(L.print, new THREE.Color(L.topC).getHSL({}).l < 0.42), new THREE.Vector3(0, 1.27, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), 0.2, 0.9);
  /** Pose un bijou de piercing tout de suite visible. */
  p.pierce = look => { if (!look) return; Object.assign(L, look); jewel(look); };
  p.wearTattoo = (canvas, spot = 'avant-bras') => p.ink(canvas, spot === 'epaule' || spot === 'biceps' ? 'armL' : (spot === 'mollet' || spot === 'cheville' || spot === 'cuisse') && ['shorts', 'jupe'].includes(L.bot) ? 'shinL' : 'foreL');
  if (L.ink && !['hoodie', 'jacket', 'shirt', 'maille'].includes(L.top)) p.ink(sketch(L.ink[0]), L.ink[1]); if (L.ink2 && L.ink2[1] !== L.ink?.[1] && !['hoodie', 'jacket', 'shirt', 'maille'].includes(L.top)) p.ink(sketch(L.ink2[0]), L.ink2[1]);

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
    else { const q = Math.sin(t * 0.5) * 0.04; leg(1, 0, 0.015, 0.01, 0, r); leg(-1, -0.12, 0.07, 0.20, -0.06, r); const g_ = p.gesture > 0; if (g_) p.gesture -= dt; arm(1, 0.02 + q * 0.5, 0, 0.18, 0, r); arm(-1, g_ ? -0.75 : 0.02 - q * 0.5, 0.05, g_ ? 1.1 + Math.sin(t * 7) * 0.18 : 0.18, g_ ? 0.2 : 0, r); sway = q; }
    y += Math.sin(t * 1.9) * 0.0025; B.hips.position.y = val('y', y, W ? 0.5 : r); B.hips.rotation.set(val('lean', lean, r), 0, 0); B.spine.rotation.set(val('ch', chest, r), sway * 0.5, 0); const br = Math.sin(t * 1.9) * 0.012; B.chest.rotation.set(br, sway, 0);
    B.neck.rotation.set(val('nx', hx * 0.4, r) - br, val('ny', hyw * 0.4, r), 0); B.head.rotation.set(val('hx', hx * 0.6 - (p.pose === 'lie' ? 0 : lean * 0.5), r), val('hy', hyw * 0.6, r), Math.sin(t * 0.37) * 0.03);
    p.blink -= dt; if (p.blink < 0) p.blink = 1.8 + Math.random() * 3.5; const bl = p.blink < 0.13 ? Math.sin((p.blink / 0.13) * Math.PI) : 0; for (const l of lids) l.rotation.x = -0.74 + bl * 1.45;
  };
  p.update(0); 
  p.dispose = () => { mats.forEach(m => m.dispose()); p.decals?.forEach(d => { d.material.map.dispose(); d.material.dispose(); d.geometry.dispose(); }); skel.dispose(); };
  return p;
}

export const limbGeometry = id => geos['limb_' + id];
