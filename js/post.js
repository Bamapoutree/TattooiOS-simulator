// Rendu final : occlusion ambiante de contact, halo léger des néons, étalonnage chaud et vignettage.
import * as THREE from 'three';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mat = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });
const U = v => ({ value: v });

const AO = mat({ tD: U(null), P: U(new THREE.Matrix4()), I: U(new THREE.Matrix4()), px: U(new THREE.Vector2()), R: U(0.42) }, `
varying vec2 vUv; uniform sampler2D tD; uniform mat4 P, I; uniform vec2 px; uniform float R;
vec3 vp(vec2 u){ vec4 c = I * vec4(vec3(u, texture2D(tD, u).x) * 2.0 - 1.0, 1.0); return c.xyz / c.w; }
void main(){
  float z = texture2D(tD, vUv).x; if (z >= 0.99999) { gl_FragColor = vec4(1.0); return; }
  vec3 p = vp(vUv); vec2 e = px;
  vec3 l = p - vp(vUv - vec2(e.x, 0.0)), r = vp(vUv + vec2(e.x, 0.0)) - p, d = p - vp(vUv - vec2(0.0, e.y)), t = vp(vUv + vec2(0.0, e.y)) - p;
  vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(t.z) ? d : t));
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, o = 0.0, s = clamp(R * P[1][1] * 0.5 / -p.z, 0.004, 0.16);
  for (int i = 0; i < 12; i++) { float f = (float(i) + 0.5) / 12.0, b = a + float(i) * 2.39996; vec2 u = vUv + vec2(cos(b) * px.x / px.y, sin(b)) * s * sqrt(f) * f; vec3 v = vp(u) - p; float q = length(v); o += max(0.0, dot(v / max(q, 1e-4), n) - 0.09) * smoothstep(R, R * 0.25, q); }
  gl_FragColor = vec4(vec3(clamp(1.0 - o / 12.0 * 2.1, 0.0, 1.0)), 1.0); }`);
const BLUR = mat({ t: U(null), tD: U(null), d: U(new THREE.Vector2()), nf: U(new THREE.Vector2()) }, `
varying vec2 vUv; uniform sampler2D t, tD; uniform vec2 d, nf; float lz(vec2 u){ float z = texture2D(tD, u).x * 2.0 - 1.0; return 2.0 * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }
void main(){ float c = lz(vUv), s = 0.0, w = 0.0; for (int i = -3; i <= 3; i++) { vec2 u = vUv + d * float(i); float k = exp(-float(i * i) * 0.12) * max(0.0, 1.0 - abs(lz(u) - c) * 5.0 / max(c * 0.4, 0.4)) + 1e-4; s += texture2D(t, u).x * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.0); }`);
const DOWN = mat({ t: U(null), px: U(new THREE.Vector2()), k: U(1) }, `
varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c = vec3(0.0); for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) c += min(texture2D(t, vUv + px * vec2(x, y)).rgb, vec3(6.0)); c *= 0.25; if (k > 0.5) c *= smoothstep(1.0, 1.9, max(c.r, max(c.g, c.b))); gl_FragColor = vec4(c, 1.0); }`);
const GLOW = mat({ t: U(null), d: U(new THREE.Vector2()) }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = vec3(0.0); float w = 0.0; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) * 0.055); c += texture2D(t, vUv + d * float(i)).rgb * k; w += k; } gl_FragColor = vec4(c / w, 1.0); }`);
const OUT = new THREE.ShaderMaterial({ uniforms: { t: U(null), tA: U(null), tG: U(null), ao: U(1), g: U(0.55), v: U(1), ex: U(1) }, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `
varying vec2 vUv; uniform sampler2D t, tA, tG; uniform float ao, g, v, ex;
vec3 neutral(vec3 c){ float s = 0.76, x = min(c.r, min(c.g, c.b)), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float d = 1.0 - s, n = 1.0 - d * d / (p + d - s); c *= n / p; float k = 1.0 - 1.0 / (0.15 * (p - n) + 1.0); return mix(c, vec3(n), k); }
void main(){ vec4 s = texture2D(t, vUv); float a = mix(1.0, texture2D(tA, vUv).x, ao); vec3 c = s.rgb * mix(vec3(0.16, 0.09, 0.10), vec3(1.0), a) + texture2D(tG, vUv).rgb * g; c *= ex;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 0.94); c *= mix(vec3(0.97, 0.985, 1.05), vec3(1.035, 1.0, 0.95), smoothstep(0.0, 0.55, l));
  vec2 q = vUv - 0.5; c *= 1.0 - v * dot(q, q) * 0.55; c = neutral(c); c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0); }` });

export class Post {
  constructor(r) { this.r = r; this.on = true; this.rt = {}; }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; Object.values(this.rt).forEach(t => { t.depthTexture?.dispose(); t.dispose(); });
    const T = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }), D = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.rt = { main: T(w, h, { samples: 4, depthBuffer: true, depthTexture: D }), a: T(w / 2, h / 2, { type: THREE.UnsignedByteType }), b: T(w / 2, h / 2, { type: THREE.UnsignedByteType }), g: T(w / 4, h / 4), h: T(w / 4, h / 4), i: T(w / 8, h / 8), j: T(w / 8, h / 8) };
  }
  pass(m, to) { quad.material = m; this.r.setRenderTarget(to); this.r.render(quad, ortho); }
  render(scene, cam, { radius = 0.42, ao = 1, glow = 0.55, vig = 1 } = {}) {
    const r = this.r; if (!this.on) { r.toneMapping = THREE.NeutralToneMapping; r.setRenderTarget(null); r.render(scene, cam); return; }
    const s = r.getDrawingBufferSize(new THREE.Vector2()); this.size(s.x, s.y); const t = this.rt, tm = r.toneMapping, ex = r.toneMappingExposure; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(t.main); r.render(scene, cam); const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    AO.uniforms.tD.value = t.main.depthTexture; AO.uniforms.P.value = cam.projectionMatrix; AO.uniforms.I.value = cam.projectionMatrixInverse; AO.uniforms.px.value.set(1 / s.x, 1 / s.y); AO.uniforms.R.value = radius; this.pass(AO, t.a);
    BLUR.uniforms.tD.value = t.main.depthTexture; BLUR.uniforms.nf.value.set(cam.near, cam.far); BLUR.uniforms.t.value = t.a.texture; BLUR.uniforms.d.value.set(2 / s.x, 0); this.pass(BLUR, t.b); BLUR.uniforms.t.value = t.b.texture; BLUR.uniforms.d.value.set(0, 2 / s.y); this.pass(BLUR, t.a);
    DOWN.uniforms.t.value = t.main.texture; DOWN.uniforms.px.value.set(1 / s.x, 1 / s.y); DOWN.uniforms.k.value = 1; this.pass(DOWN, t.g); DOWN.uniforms.t.value = t.g.texture; DOWN.uniforms.px.value.set(2 / s.x, 2 / s.y); DOWN.uniforms.k.value = 0; this.pass(DOWN, t.i);
    GLOW.uniforms.t.value = t.i.texture; GLOW.uniforms.d.value.set(8 / s.x, 0); this.pass(GLOW, t.j); GLOW.uniforms.t.value = t.j.texture; GLOW.uniforms.d.value.set(0, 8 / s.y); this.pass(GLOW, t.i);
    OUT.uniforms.t.value = t.main.texture; OUT.uniforms.tA.value = t.a.texture; OUT.uniforms.tG.value = t.i.texture; OUT.uniforms.ao.value = ao; OUT.uniforms.g.value = glow; OUT.uniforms.v.value = vig; OUT.uniforms.ex.value = ex; this.pass(OUT, null);
    r.toneMapping = tm; r.shadowMap.autoUpdate = auto;
  }
}
