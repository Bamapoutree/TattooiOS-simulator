// La séance de tatouage : peau 3D, aiguille, encre et notation.
// Unité de travail : 1000 unités = largeur du calque de peau (1 unité de scène 3D).
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { geometry, tracePts } from './designs.js';
import { S, tier } from './state.js';
import { machine, sfx } from './audio.js';
import { mat } from './mats.js';

const RES = 1536, K = RES / 1000, FOV = 34, BLACK = '#17151f';
const LINE = { r: 3.7, lo: 60, hi: 430, step: 1.5 }, FILL = { r: 15, lo: 110, hi: 950, step: 5 };
const REACH = 11;                // distance max. entre l'aiguille et le tracé pour qu'il soit encré
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const layer = () => { const c = document.createElement('canvas'); c.width = c.height = RES; const x = c.getContext('2d'); x.scale(K, K); return x; };

let L;                           // calques, créés une seule fois
export const tScene = new THREE.Scene();
export const tCam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 30);
let limb, pivot, rig, tipShadow, texture, skinMat;

function initScene() {
  L = { out: layer(), stencil: layer(), red: layer(), color: layer(), line: layer(), puddle: layer() };
  tScene.background = new THREE.Color('#2b5a5b');
  tScene.add(new THREE.HemisphereLight('#fff4e2', '#7a5a50', 1.1));
  const k = new THREE.DirectionalLight('#fff1d8', 2.4); k.position.set(-2.2, 4, 1); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 6; k.shadow.bias = -0.0005; k.shadow.normalBias = 0.02;
  Object.assign(k.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 8 }); tScene.add(k);
  texture = new THREE.CanvasTexture(L.out.canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.generateMipmaps = false; texture.minFilter = THREE.LinearFilter; texture.anisotropy = 4;
  skinMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55, side: THREE.DoubleSide });
  pivot = new THREE.Group(); tScene.add(pivot);
  // plan de travail
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), mat('#23464a', { roughness: 1 })); cloth.rotation.x = -Math.PI / 2; cloth.position.y = -0.95; cloth.receiveShadow = true; tScene.add(cloth);
  // machine + main gantée
  rig = new THREE.Group(); tScene.add(rig);
  const tilt = new THREE.Group(); tilt.rotation.set(0.42, 0, -0.62); rig.add(tilt);
  const add = (g, m, x, y, z, p = tilt) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const steel = mat('#d5dae2', { metalness: 0.75, roughness: 0.25 }), dark = mat('#23212b', { roughness: 0.4 }), red = mat('#c8433c', { roughness: 0.35 }), glove = mat('#34313f', { roughness: 0.42 });
  add(new THREE.CylinderGeometry(0.0035, 0.0008, 0.05, 8), steel, 0, 0.025, 0); add(new THREE.CylinderGeometry(0.02, 0.006, 0.07, 16), steel, 0, 0.08, 0);
  add(new THREE.CylinderGeometry(0.03, 0.024, 0.2, 20), dark, 0, 0.21, 0); for (let i = 0; i < 5; i++) add(new THREE.TorusGeometry(0.029, 0.004, 6, 20), red, 0, 0.15 + i * 0.028, 0).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 20), red, 0, 0.39, 0); add(new RoundedBoxGeometry(0.09, 0.11, 0.07, 3, 0.015), steel, 0, 0.51, 0);
  const wire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.56, 0], [0.05, 0.75, 0], [0.3, 0.9, 0.1], [0.8, 0.8, 0.5]].map(p => new THREE.Vector3(...p))), 30, 0.008, 8); add(wire, dark, 0, 0, 0);
  const finger = (pts, r) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 18, r, 10), glove, 0, 0, 0);
  const tipBall = (x, y, z, r) => add(new THREE.SphereGeometry(r, 14, 10), glove, x, y, z);
  finger([[0.01, 0.16, 0.035], [0.08, 0.27, 0.075], [0.2, 0.28, 0.05]], 0.026); tipBall(0.01, 0.16, 0.035, 0.026);
  finger([[-0.012, 0.18, -0.036], [0.06, 0.29, -0.07], [0.19, 0.28, -0.04]], 0.026); tipBall(-0.012, 0.18, -0.036, 0.026);
  finger([[0.036, 0.13, -0.01], [0.12, 0.2, -0.05], [0.22, 0.22, -0.07]], 0.026); tipBall(0.036, 0.13, -0.01, 0.026);
  const palm = add(new THREE.SphereGeometry(0.1, 20, 14), glove, 0.26, 0.24, 0); palm.scale.set(1.15, 0.72, 1.05);
  const arm = add(new THREE.CapsuleGeometry(0.075, 0.9, 6, 16), glove, 0.7, 0.2, 0.18); arm.rotation.set(-0.42, 0, Math.PI / 2 + 0.08);
  tipShadow = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.012, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthTest: false })); tipShadow.rotation.x = -Math.PI / 2; tipShadow.renderOrder = 5; tScene.add(tipShadow);
}

function limbGeometry(R) {
  const nx = 60, ny = 70, X = 2.4, A = Math.min(Math.PI * 0.62, 2.4 / R), g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, uv = g.attributes.uv;
  for (let j = 0, i = 0; j <= ny; j++) for (let q = 0; q <= nx; q++, i++) {
    const x = (q / nx - 0.5) * 2 * X, a = (j / ny - 0.5) * 2 * A, r = R * (1 - 0.035 * Math.pow(clamp(Math.abs(x) - 0.5, 0, 2), 1.5) * (x > 0 ? 1.6 : -0.6));
    p.setXYZ(i, x, Math.cos(a) * r, Math.sin(a) * r); uv.setXY(i, 0.5 + x, 0.5 - a * R);
  }
  g.computeVertexNormals(); return g;
}

/** Prépare une séance. order : { design, size, spot } */
export class Session {
  constructor(order, skinHex) {
    if (!L) initScene();
    Object.assign(this, { order, skin: skinHex });
    this.tool = 'line'; this.R = order.spot.r;
    this.zoom = 1.1; this.cx = 0.5; this.cy = 0.5; this.pain = 0; this.flinch = new THREE.Vector2(); this.fv = new THREE.Vector2(); this.t = 0;
    this.ptr = null; this.down = false; this.speed = 0; this.last = null; this.depth = 1; this.warn = '';
    this.st = { prec: 0, n: 0, ok: 0, len: 0, spill: 0, fillN: 0, hurt: 0, wet: 0, flinches: 0 };
    this.prepare();
    for (const k in L) L[k].clearRect(0, 0, 1000, 1000);
    this.drawStencil(); this.dirty = [0, 0, 1000, 1000]; this.compose();
    limb?.geometry.dispose(); if (limb) pivot.remove(limb);
    limb = new THREE.Mesh(limbGeometry(this.R), skinMat); limb.castShadow = limb.receiveShadow = true; pivot.add(limb); pivot.position.y = -this.R;
    this.zoom = clamp(0.92 / order.size.k, 0.9, 1.5); this.update(0);
  }

  prepare() {
    const g = geometry(this.order.design), k = this.order.size.k, T = ([x, y]) => [500 + (x - 500) * k, 500 + (y - 500) * k];
    this.lines = g.lines.map(l => l.map(T)); this.fills = g.fills.map(f => ({ c: f.c, pts: f.pts.map(T), holes: f.holes.map(h => h.map(T)) }));
    this.colors = [...new Set(this.fills.map(f => f.c))]; this.color = this.colors[0] ?? BLACK;
    this.samples = this.lines.flat().map(([x, y]) => ({ x, y, ink: 0 }));
    const tc = document.createElement('canvas').getContext('2d'); this.grid = [];
    for (const f of this.fills) {
      const p = f.path = new Path2D(); tracePts(p, f.pts); p.closePath(); for (const h of f.holes) { tracePts(p, h); p.closePath(); }
      const xs = f.pts.map(q => q[0]), ys = f.pts.map(q => q[1]);
      for (let x = Math.min(...xs); x < Math.max(...xs); x += 9) for (let y = Math.min(...ys); y < Math.max(...ys); y += 9) if (tc.isPointInPath(p, x, y, 'evenodd')) this.grid.push({ x, y, c: f.c, ink: 0 });
    }
    // une zone recouverte par une autre prend la couleur du dessus
    const seen = new Map(); for (const q of this.grid) seen.set(`${Math.round(q.x / 9)}_${Math.round(q.y / 9)}`, q); this.grid = [...seen.values()];
    this.test = (x, y) => this.fills.some(f => f.c === this.color && tc.isPointInPath(f.path, x, y, 'evenodd'));
  }
  drawStencil() {
    const c = L.stencil; c.lineCap = c.lineJoin = 'round';
    c.globalAlpha = 0.26; for (const f of this.fills) { c.fillStyle = f.c; c.fill(f.path, 'evenodd'); }
    c.globalAlpha = 0.85; c.strokeStyle = parseInt(this.skin.slice(1, 3), 16) < 170 ? '#d6c8ff' : '#5b3fb0'; c.lineWidth = 3.4;
    for (const l of this.lines) { c.beginPath(); tracePts(c, l); c.stroke(); }
    c.globalAlpha = 1;
  }
  mark(x, y, r) { const d = this.dirty; if (!d) this.dirty = [x - r, y - r, x + r, y + r]; else { d[0] = Math.min(d[0], x - r); d[1] = Math.min(d[1], y - r); d[2] = Math.max(d[2], x + r); d[3] = Math.max(d[3], y + r); } }
  compose() {
    if (!this.dirty) return;
    let [a, b, c, d] = this.dirty.map(v => v * K); a = Math.max(0, Math.floor(a) - 2); b = Math.max(0, Math.floor(b) - 2); c = Math.min(RES, Math.ceil(c) + 2); d = Math.min(RES, Math.ceil(d) + 2);
    this.dirty = null; const w = c - a, h = d - b; if (w <= 0 || h <= 0) return;
    const o = L.out; o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.fillStyle = this.skin; o.fillRect(a, b, w, h);
    for (const k of ['red', 'stencil', 'color', 'line', 'puddle']) { if (k === 'stencil' && this.done) continue; o.globalAlpha = k === 'line' ? 0.94 : k === 'color' ? 0.88 : 1; o.drawImage(L[k].canvas, a, b, w, h, a, b, w, h); }
    o.restore(); texture.needsUpdate = true;
  }

  /** Pointeur en pixels écran ; renvoie la position sur la peau. */
  locate(sx, sy, w, h) {
    this.ray ??= new THREE.Raycaster(); this.ray.setFromCamera(new THREE.Vector2((sx / w) * 2 - 1, 1 - (sy / h) * 2), tCam);
    const hit = this.ray.intersectObject(limb)[0]; if (!hit) return null;
    return { x: hit.uv.x * 1000, y: (1 - hit.uv.y) * 1000, w: hit.point };
  }
  pan(dx, dy) { this.cx = clamp(this.cx + dx, 0.1, 0.9); this.cy = clamp(this.cy + dy, 0.1, 0.9); }
  setZoom(z) { this.zoom = clamp(z, 0.8, 3.2); }

  /** p : {x, y, w}, on : aiguille active, depth : 0..1 (null si pas de pression), dt en secondes */
  move(p, on, depth, dt) {
    this.ptr = p; if (!p) { this.last = null; this.down = false; return; }
    if (this.tool === 'wipe') { if (on) this.wipe(p.x, p.y); this.down = on; this.last = p; return; }
    if (!on) { this.last = null; this.down = false; this.speed *= 0.8; return; }
    if (!this.down || !this.last) { this.down = true; this.last = p; this.carry = 0; this.lag = 0; this.speed = this.cfg().lo * 1.5; return; }
    const c = this.cfg(), dx = p.x - this.last.x, dy = p.y - this.last.y, dist = Math.hypot(dx, dy);
    if (dist > 160) { this.last = p; this.lag = 0; return; }
    this.lag = (this.lag ?? 0) + dt;   // temps écoulé depuis le dernier point encré
    if (this.lag > 0) this.speed += (dist / this.lag - this.speed) * clamp(dt * 14);
    this.depth = depth ?? 0.5; const tol = tier('machine').tol, hi = c.hi * tol, slow = clamp(this.speed / c.lo), deep = clamp((this.depth - 0.72) / 0.28), light = depth === null ? 1 : clamp(this.depth / 0.22, 0.15, 1);
    const ink = (this.speed > hi ? clamp(1 - (this.speed - hi) / (hi * 0.9), 0.12) : 1) * light, blow = Math.max(slow < 1 ? 1 - slow : 0, deep * 0.8), good = this.speed <= hi * 1.08 && this.speed >= c.lo * 0.7 && !deep && light > 0.9;
    this.warn = this.speed > hi * 1.08 ? 'Trop vite' : this.speed < c.lo * 0.7 ? 'Trop lent' : deep ? 'Trop fort' : light < 0.9 ? 'Appuie un peu plus' : '';
    this.st.len += dist; if (good) this.st.ok += dist;
    this.pain = clamp(this.pain + dt * (0.045 + blow * 0.16) * this.order.spot.pain * tier('chaise').pain);
    if (blow > 0.5) this.st.hurt += dt;
    if (dist < 0.4) { if (blow > 0.4) this.blot(p.x, p.y, blow, dt); return; }
    let s = c.step - this.carry; const j = tier('machine').jitter * (this.tool === 'line' ? 1 : 0.6);
    for (; s <= dist; s += c.step) { const q = s / dist; this.stamp(this.last.x + dx * q + (Math.random() - 0.5) * j, this.last.y + dy * q + (Math.random() - 0.5) * j, ink, blow, c); }
    this.carry = c.step - (s - dist); this.last = p; this.lag = 0;
  }
  cfg() { return this.tool === 'line' ? LINE : FILL; }
  blot(x, y, blow, dt) {
    const c = L[this.tool === 'line' ? 'line' : 'color']; c.globalAlpha = clamp(dt * 2.2 * blow, 0, 0.2); c.fillStyle = this.tool === 'line' ? BLACK : this.color; c.beginPath(); c.arc(x, y, this.cfg().r * 1.9, 0, 7); c.fill(); c.globalAlpha = 1;
    this.redden(x, y, 0.05); this.mark(x, y, 60);
  }
  redden(x, y, a) { const c = L.red, g = c.createRadialGradient(x, y, 0, x, y, 46); g.addColorStop(0, `rgba(214,52,48,${a})`); g.addColorStop(1, 'rgba(214,52,48,0)'); c.fillStyle = g; c.fillRect(x - 46, y - 46, 92, 92); }
  stamp(x, y, ink, blow, c) {
    if (x < 15 || y < 15 || x > 985 || y > 985) return;
    const st = this.st;
    if (this.tool === 'line') {
      let best = 1e9; for (const s of this.samples) { const d = (s.x - x) ** 2 + (s.y - y) ** 2; if (d < best) best = d; if (d < REACH * REACH) s.ink = Math.min(1, s.ink + ink * 0.095); }
      best = Math.sqrt(best); st.prec += clamp(1 - (best - 2.5) / 12); st.n++; this.live = best;
      const o = L.line; o.fillStyle = BLACK; o.globalAlpha = 0.6 * ink * ink; o.beginPath(); o.arc(x, y, c.r * (1 + blow * 0.35), 0, 7); o.fill();
      if (blow > 0.25) { o.globalAlpha = 0.03 * blow; o.beginPath(); o.arc(x, y, c.r * 2.6, 0, 7); o.fill(); }
      o.globalAlpha = 1;
    } else {
      let over = 0; for (const q of this.grid) { if ((q.x - x) ** 2 + (q.y - y) ** 2 < c.r * c.r) { if (q.c === this.color) { if (q.ink >= 1) over++; q.ink = Math.min(1, q.ink + ink * 0.2); } } }
      const inside = this.test(x, y); st.fillN++; if (!inside) st.spill++; this.live = inside ? 0 : 20;
      const o = L.color, g = o.createRadialGradient(x, y, c.r * 0.5, x, y, c.r); o.globalAlpha = 0.42 * ink; g.addColorStop(0, this.color); g.addColorStop(1, this.color + '00'); o.fillStyle = g; o.fillRect(x - c.r, y - c.r, c.r * 2, c.r * 2); o.globalAlpha = 1;
      if (over > 6) st.hurt += 0.002;
    }
    if (Math.random() < 0.1) this.redden(x, y, 0.022 + blow * 0.04);
    if (Math.random() < 0.006 * (this.tool === 'line' ? 1 : 2)) this.spit(x, y);
    this.mark(x, y, 60);
  }
  spit(x, y) {
    const o = L.puddle, a = Math.random() * 7, d = 6 + Math.random() * 20, r = 9 + Math.random() * 15; o.fillStyle = this.tool === 'line' ? BLACK : this.color; o.globalAlpha = 0.42;
    for (let i = 0; i < 4; i++) { o.beginPath(); o.ellipse(x + Math.cos(a + i) * d * (i ? 1.2 : 0.5), y + Math.sin(a + i) * d * (i ? 1.2 : 0.5), r / (1 + i * 0.7), r / (1.4 + i * 0.7), a, 0, 7); o.fill(); }
    o.globalAlpha = 1; this.st.wet++; this.mark(x, y, 75);
  }
  wipe(x, y) {
    const o = L.puddle, x0 = this.last?.x ?? x, y0 = this.last?.y ?? y; o.save(); o.globalCompositeOperation = 'destination-out'; o.lineCap = 'round'; o.lineWidth = 120; o.globalAlpha = 0.55; o.beginPath(); o.moveTo(x0, y0); o.lineTo(x + 0.1, y); o.stroke(); o.restore();
    this.st.wet = Math.max(0, this.st.wet - 0.25); this.mark(x, y, 90); this.mark(x0, y0, 90);
  }

  update(dt) {
    this.t += dt;
    const working = this.down && this.tool !== 'wipe';
    if (!working) this.pain = clamp(this.pain - dt * 0.13);
    if (working && this.pain > 0.72 && Math.random() < dt * (0.4 + (this.pain - 0.72) * 3)) { const a = Math.random() * 7; this.fv.set(Math.cos(a), Math.sin(a)).multiplyScalar(0.55 + this.pain * 0.5); this.st.flinches++; this.jolt = 0.7; sfx('ouch'); }
    this.jolt = Math.max(0, (this.jolt ?? 0) - dt);
    this.fv.addScaledVector(this.flinch, -160 * dt).multiplyScalar(Math.exp(-dt * 9)); this.flinch.addScaledVector(this.fv, dt);
    const br = Math.sin(this.t * 1.5) * 0.0022;
    pivot.position.set(this.flinch.x, -this.R + br, this.flinch.y); pivot.rotation.x = -(this.cy - 0.5) / this.R;
    rig.scale.setScalar(0.72 / Math.pow(this.zoom, 0.8));
    const D = 0.6 / Math.min(1, tCam.aspect) / this.zoom / Math.tan((FOV / 2) * Math.PI / 180), x = this.cx - 0.5;
    tCam.position.set(x, D * 0.955, D * 0.3); tCam.lookAt(x, 0, 0); tCam.updateMatrixWorld();
    const p = this.ptr; rig.visible = !!p && this.tool !== 'wipe'; tipShadow.visible = !!p;
    if (p) {
      const v = working ? (Math.random() - 0.5) * 0.0016 * tier('machine').jitter : 0; rig.position.set(p.w.x + v, p.w.y + (working ? 0 : 0.03), p.w.z + v);
      tipShadow.position.copy(p.w); tipShadow.position.y += 0.002; const r = this.tool === 'wipe' ? 6 : (this.tool === 'line' ? 0.9 : 1.5) / Math.sqrt(this.zoom); tipShadow.scale.setScalar(r); tipShadow.material.color.set(working ? (this.live > REACH ? '#ff4d4d' : '#7dffa8') : '#ffffff');
    }
    machine(working, this.pain); this.compose();
  }

  get cover() { let n = 0; for (const s of this.samples) if (s.ink >= 0.5) n++; return n / this.samples.length; }
  get fillCover() { if (!this.grid.length) return 1; let n = 0; for (const s of this.grid) if (s.ink >= 0.5) n++; return n / this.grid.length; }
  get precision() { return this.st.n ? this.st.prec / this.st.n : 1; }
  score() {
    const s = this.st, prec = s.n ? this.precision : 0, cov = clamp(this.cover / 0.97), reg = s.len ? s.ok / s.len : 0, care = clamp(1 - s.hurt * 0.1 - s.flinches * 0.05);
    const has = this.grid.length > 0, fill = has ? clamp(this.fillCover / 0.95) * (1 - clamp(s.fillN ? (s.spill / s.fillN) * 1.8 : 0)) : null;
    const base = has ? prec * 0.36 + cov * 0.22 + fill * 0.22 + reg * 0.12 + care * 0.08 : prec * 0.48 + cov * 0.28 + reg * 0.15 + care * 0.09;
    const total = base * (0.3 + 0.7 * cov) * (has ? 0.6 + 0.4 * clamp(this.fillCover / 0.95) : 1), stars = total >= 0.9 ? 5 : total >= 0.78 ? 4 : total >= 0.62 ? 3 : total >= 0.42 ? 2 : 1;
    return { total, stars, prec, cov, fill, reg, care };
  }
  /** Termine : nettoie la peau et renvoie la photo et le calque d'encre. */
  finish() {
    this.done = true; this.down = false; this.ptr = null; machine(false);
    L.puddle.clearRect(0, 0, 1000, 1000); this.dirty = [0, 0, 1000, 1000]; this.compose();
    const photo = document.createElement('canvas'); photo.width = photo.height = 420; const s = (this.order.size.k * 0.5 + 0.05) * RES; photo.getContext('2d').drawImage(L.out.canvas, RES / 2 - s, RES / 2 - s, s * 2, s * 2, 0, 0, 420, 420);
    const ink = document.createElement('canvas'); ink.width = ink.height = 256; const c = ink.getContext('2d'); for (const k of ['color', 'line']) c.drawImage(L[k].canvas, RES / 2 - s, RES / 2 - s, s * 2, s * 2, 0, 0, 256, 256);
    return { photo, ink };
  }
}
