// Matériaux partagés et petites textures dessinées.
import * as THREE from 'three';
const store = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!store.has(k)) store.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }));
  return store.get(k);
}
export function tex(w, h, draw, rx = 0, ry = 0) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  return t;
}
export const texMat = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.75, ...o });
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
