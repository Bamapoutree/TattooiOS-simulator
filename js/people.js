// Personnages procéduraux articulés.
import * as THREE from 'three';
import { mat } from './mats.js';

const SKINS = ['#f3c9a9', '#e8b088', '#c98d63', '#9a6240', '#6f4529', '#f7d7c0'];
const HAIRS = ['#2a1c17', '#5a3420', '#a8642c', '#d9b063', '#b3392f', '#e8e2d8', '#3b6fb5', '#d85c9a'];
const TOPS = ['#e4574c', '#2f7fb8', '#f0b429', '#3a9d76', '#7b5bb0', '#f4f0e6', '#33313f', '#e88a3c'];
const PANTS = ['#2f3b57', '#40403f', '#6b4f3a', '#1f2430', '#7288a8'];
const NAMES = ['Léa', 'Noé', 'Inès', 'Hugo', 'Mila', 'Yanis', 'Zoé', 'Malo', 'Aya', 'Tom', 'Jade', 'Sacha', 'Nina', 'Eliott', 'Lina', 'Marius', 'Rose', 'Kenza', 'Axel', 'Lou'];
const pick = a => a[(Math.random() * a.length) | 0];

const sph = new THREE.SphereGeometry(1, 20, 14);
const caps = new Map();
const capsule = (r, l) => {
  const k = r + '_' + l;
  if (!caps.has(k)) caps.set(k, new THREE.CapsuleGeometry(r, l, 6, 14));
  return caps.get(k);
};
const cap = new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
const smile = new THREE.TorusGeometry(0.045, 0.008, 6, 14, Math.PI * 0.8);

function mesh(geo, m, parent, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true;
  parent.add(o); return o;
}
function joint(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

export function makePerson(o = {}) {
  const skinHex = o.skin ?? pick(SKINS), skin = mat(skinHex, { roughness: 0.6 }), top = mat(o.top ?? pick(TOPS)), pants = mat(pick(PANTS)), hair = mat(pick(HAIRS), { roughness: 0.75 });
  const shoe = mat('#f2efe8'), dark = mat('#1c1a24', { roughness: 0.3 }), white = mat('#ffffff', { roughness: 0.3 });
  const root = new THREE.Group(), body = joint(root, 0, 0.86, 0);

  mesh(capsule(0.155, 0.3), top, body, 0, 0.27, 0, 1.12, 1, 0.82);
  mesh(capsule(0.14, 0.08), pants, body, 0, 0.0, 0, 1.12, 1, 0.86);
  mesh(capsule(0.055, 0.08), skin, body, 0, 0.56, 0);
  const head = joint(body, 0, 0.62, 0.01);
  mesh(sph, skin, head, 0, 0.15, 0, 0.158, 0.175, 0.16);
  for (const s of [-1, 1]) {
    mesh(sph, skin, head, 0.155 * s, 0.14, 0, 0.026, 0.04, 0.03);
    mesh(sph, white, head, 0.056 * s, 0.17, 0.133, 0.03, 0.036, 0.022);
    mesh(sph, dark, head, 0.054 * s, 0.168, 0.15, 0.016, 0.021, 0.01);
    const b = mesh(capsule(0.009, 0.045), hair, head, 0.058 * s, 0.222, 0.146); b.rotation.z = Math.PI / 2 - 0.12 * s;
  }
  mesh(sph, skin, head, 0, 0.135, 0.158, 0.02, 0.024, 0.02);
  const m = mesh(smile, mat('#a3483f'), head, 0, 0.092, 0.142); m.rotation.z = Math.PI + 0.31;

  const style = (Math.random() * 6) | 0;
  if (style < 5) { const h = mesh(cap, hair, head, 0, 0.165, -0.012, 0.172, 0.182, 0.172); h.rotation.x = -0.36; }
  if (style === 1) mesh(sph, hair, head, 0, 0.36, -0.06, 0.075);
  if (style === 2) { mesh(capsule(0.12, 0.22), hair, head, 0, 0.05, -0.085, 1.2, 1, 0.6); }
  if (style === 3) for (let i = 0; i < 7; i++) mesh(sph, hair, head, Math.sin(i * 2.4) * 0.09, 0.3 + (i % 3) * 0.012, Math.cos(i * 2.4) * 0.09 - 0.02, 0.075);
  if (style === 4) { const b = mat(pick(TOPS)); const h = mesh(cap, b, head, 0, 0.18, -0.01, 0.178, 0.19, 0.178); h.rotation.x = -0.25; }
  if (Math.random() < 0.28) for (const s of [-1, 1]) { const g = mesh(new THREE.TorusGeometry(0.043, 0.007, 6, 18), dark, head, 0.058 * s, 0.168, 0.158); g.castShadow = false; }
  if (Math.random() < 0.25) mesh(sph, hair, head, 0, 0.055, 0.07, 0.115, 0.075, 0.09);

  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const sh = joint(body, 0.205 * s, 0.43, 0); sh.rotation.z = 0.1 * s;
    mesh(capsule(0.056, 0.13), top, sh, 0, -0.08, 0);
    const el = joint(sh, 0, -0.23, 0);
    mesh(capsule(0.043, 0.2), skin, el, 0, -0.1, 0);
    mesh(sph, skin, el, 0, -0.255, 0.005, 0.05, 0.062, 0.042);
    arms.push({ sh, el });
    const hip = joint(body, 0.088 * s, -0.02, 0);
    mesh(capsule(0.078, 0.26), pants, hip, 0, -0.19, 0);
    const kn = joint(hip, 0, -0.4, 0);
    mesh(capsule(0.064, 0.27), pants, kn, 0, -0.17, 0);
    mesh(capsule(0.056, 0.11), shoe, kn, 0, -0.385, 0.05).rotation.x = Math.PI / 2;
    legs.push({ hip, kn });
  }
  const k = 0.95 + Math.random() * 0.12; root.scale.setScalar(k);

  const p = { root, body, head, arms, legs, skinHex, name: o.name ?? pick(NAMES), pose: 'stand', t: Math.random() * 9 };
  /** Colle le tatouage terminé sur l'avant-bras. */
  p.wearTattoo = canvas => {
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.CylinderGeometry(0.0465, 0.0465, 0.13, 16, 1, true, -1.1, 2.2);
    const d = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 }));
    d.position.y = -0.1; arms[1].el.add(d); d.rotation.y = 0.9;
    p.decal = d;
  };
  p.update = dt => {
    p.t += dt;
    const w = Math.sin(p.t * 8.5), e = Math.min(1, dt * 9), to = (o, a, v) => { o.rotation[a] += (v - o.rotation[a]) * e; };
    let y = 0.86, lean = 0;
    if (p.pose === 'walk') {
      legs[0].hip.rotation.x = -w * 0.55; legs[1].hip.rotation.x = w * 0.55;
      legs[0].kn.rotation.x = Math.max(0, w) * 0.2 + Math.max(0, Math.cos(p.t * 8.5 + Math.PI)) * 0.7; legs[1].kn.rotation.x = Math.max(0, Math.cos(p.t * 8.5)) * 0.7;
      arms[0].sh.rotation.x = w * 0.5; arms[1].sh.rotation.x = -w * 0.5;
      arms.forEach(a => to(a.el, 'x', -0.35)); y += Math.abs(w) * 0.025;
    } else {
      const sit = p.pose === 'sit', lie = p.pose === 'lie';
      if (sit) y = 0.5; if (lie) { y = 0.6; lean = -0.75; }
      legs.forEach(l => { to(l.hip, 'x', sit ? -1.5 : lie ? -0.8 : 0); to(l.kn, 'x', sit ? 1.5 : lie ? 0.2 : 0); });
      arms.forEach((a, i) => { to(a.sh, 'x', sit ? -0.55 : lie ? -0.1 : Math.sin(p.t * 1.6 + i) * 0.05); to(a.el, 'x', sit ? -0.7 : lie ? -0.75 : -0.15); });
      y += Math.sin(p.t * 2) * 0.004;
    }
    body.position.y += (y - body.position.y) * e; to(body, 'x', lean);
    head.rotation.x += ((lean ? 0.35 : 0) - head.rotation.x) * e;
    head.rotation.y = p.pose === 'walk' ? 0 : Math.sin(p.t * 0.7) * 0.22;
  };
  p.dispose = () => { p.decal?.material.map.dispose(); p.decal?.material.dispose(); p.decal?.geometry.dispose(); };
  return p;
}
