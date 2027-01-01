/** Every ball in the picture, what men drop, and the streaks fast balls leave. */
import * as THREE from "three";
import { Carve } from "./figure";
import { LIGHT } from "./men";
import { Pieces, plain } from "./ground";

/** the look: a twelve-patch match ball, painted by the shader on a plain sphere */
const BALL_FRAG = `varying vec3 vN, vP, vO; varying vec4 vC; ${LIGHT}
const float f = .8506508, h = .5257311;
void main(){ vec3 o = normalize(vO), a = abs(o); float m = max(max(a.x * f + a.y * h, a.y * f + a.z * h), a.z * f + a.x * h); // nearest of twelve corners
  float s = max(max(dot(o, normalize(vec3(sign(o.x) * f, sign(o.y) * h, 0.))), dot(o, normalize(vec3(0., sign(o.y) * f, sign(o.z) * h)))), dot(o, normalize(vec3(sign(o.x) * h, 0., sign(o.z) * f)))); s = max(s, m * 0.); float e = fwidth(s) + .004, p = smoothstep(.925 - e, .925 + e, s), seam = smoothstep(.905 - e, .905 + e, s) * (1. - p);
  vec3 c = mix(vC.rgb, vC.rgb * .72, seam); c = mix(c, vC.a > .5 ? vec3(.02, .022, .03) : vC.rgb * vec3(.32, .24, .2), p); vec3 N = normalize(vN), V = normalize(cameraPosition - vP), l = floodlit(c, N, V, .75 + .25 * N.y); l += pow(max(0., dot(reflect(-V, N), normalize(vec3(-.45, .8, .5)))), 24.) * .35; gl_FragColor = vec4(l, 1.);
  #include <colorspace_fragment>
}`;
export class BallSet {
  readonly mesh: THREE.Mesh; private g: THREE.InstancedBufferGeometry; private a: THREE.InstancedBufferAttribute[]; n = 0;
  constructor(private most: number, detail: number) { const b = new THREE.IcosahedronGeometry(1, detail), g = (this.g = new THREE.InstancedBufferGeometry()); g.setAttribute("position", b.attributes.position); this.a = ["iP", "iQ", "iC"].map((n) => { const q = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; }); g.instanceCount = 0; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: `attribute vec4 iP, iQ, iC; varying vec3 vN, vP, vO; varying vec4 vC; void main(){ vec3 p = position; vO = p; p += 2. * cross(iQ.xyz, cross(iQ.xyz, p) + iQ.w * p); vN = p; vC = iC; vP = p * iP.w + iP.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, fragmentShader: BALL_FRAG })); this.mesh.frustumCulled = false; }
  put(x: number, y: number, z: number, r: number, q: Float32Array, o: number, cr: number, cg: number, cb: number, dark: number) { if (this.n >= this.most) return; const i = this.n++ * 4, P = this.a[0].array as Float32Array, Q = this.a[1].array as Float32Array, C = this.a[2].array as Float32Array; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = r; Q[i] = q[o]; Q[i + 1] = q[o + 1]; Q[i + 2] = q[o + 2]; Q[i + 3] = q[o + 3]; C[i] = cr; C[i + 1] = cg; C[i + 2] = cb; C[i + 3] = dark; }
  end() { this.g.instanceCount = this.n; for (const q of this.a) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } }
  dispose() { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
/** turn a ball by how far it rolled: the axis lies across the way it goes */
export function roll(q: Float32Array, o: number, dx: number, dz: number, r: number) { const d = Math.hypot(dx, dz); if (d < 1e-5) return; const a = Math.min(1.2, d / r) / 2, s = Math.sin(a) / d, x = dz * s, z = -dx * s, w = Math.cos(a), X = q[o], Y = q[o + 1], Z = q[o + 2], W = q[o + 3]; q[o] = w * X + x * W - z * Y; q[o + 1] = w * Y + z * X - x * Z; q[o + 2] = w * Z + z * W + x * Y; q[o + 3] = w * W - x * X - z * Z; const l = Math.hypot(q[o], q[o + 1], q[o + 2], q[o + 3]) || 1; for (let i = 0; i < 4; i++) q[o + i] /= l; }

const boot = (a: string, b: string) => { const p = new Pieces(); p.put(a, (c: Carve) => c.loft(0, 0, [[-0.42, 0.13, 0.13, 0, 0.2], [-0.32, 0.19, 0.2, 0, 0.24], [-0.08, 0.2, 0.2, 0, 0.25], [0.16, 0.22, 0.15, 0, 0.19], [0.38, 0.21, 0.11, 0, 0.15], [0.52, 0.12, 0.07, 0, 0.12]], 9, 2.4, "z")); p.put(a, (c) => c.loft(0, 0, [[0.34, 0.17, 0.2, 0, -0.2], [0.5, 0.155, 0.18, 0, -0.21]], 9)); p.put(b, (c) => c.loft(0, 0, [[0.02, 0.2, 0.5, 0, 0.04], [0.08, 0.21, 0.52, 0, 0.04]], 10, 2.6)); for (let i = 0; i < 3; i++) p.box(b, 0, 0.36 - i * 0.045, 0.02 + i * 0.13, 0.27, 0.05, 0.05, 1, 0, 0.3); return p.done(); };
const orange = () => { const p = new Pieces(); p.put("#e8791c", (c) => { const g = new THREE.SphereGeometry(0.4, 14, 8, 0, 6.29, Math.PI / 2, Math.PI / 2); g.rotateX(0.5); g.translate(0, 0.42, 0); c.take(g, 0, 0); }); p.put("#fff0cf", (c) => { const g = new THREE.CircleGeometry(0.4, 18); g.rotateX(-Math.PI / 2 + 0.5); g.translate(0, 0.42, 0); c.take(g, 0, 0); }); for (let i = 0; i < 8; i++) p.put("#f6a13a", (c) => { const g = new THREE.CircleGeometry(0.3, 4, -0.33, 0.66); g.translate(0.045, 0, 0.012); g.rotateZ((i / 8) * 6.283); g.rotateX(-Math.PI / 2 + 0.5); g.translate(0, 0.42, 0); c.take(g, 0, 0); }); return p.done(); };
const coin = () => { const p = new Pieces(); p.put("#e6b64c", (c) => { const g = new THREE.CylinderGeometry(0.34, 0.34, 0.09, 18); g.rotateX(Math.PI / 2 - 0.35); g.translate(0, 0.36, 0); c.take(g, 0, 0); }); p.put("#a87420", (c) => { const g = new THREE.TorusGeometry(0.22, 0.03, 5, 18); g.rotateX(-0.35); g.translate(0, 0.375, 0.05); c.take(g, 0, 0); }); return p.done(); };
export const kitBag = () => { const p = new Pieces(); p.put("#b5342b", (c) => c.loft(0, 0, [[-1, 0.3, 0.3, 0, 0.44], [-0.94, 0.42, 0.42, 0, 0.45], [-0.3, 0.46, 0.45, 0, 0.47], [0.3, 0.46, 0.45, 0, 0.47], [0.94, 0.42, 0.42, 0, 0.45], [1, 0.3, 0.3, 0, 0.44]], 14, 2.3, "z")); for (const z of [-0.45, 0.45]) p.put("#f6efdc", (c) => c.loft(0, 0, [[z - 0.07, 0.475, 0.465, 0, 0.47], [z + 0.07, 0.475, 0.465, 0, 0.47]], 14, 2.3, "z")); p.put("#231d1e", (c) => { const g = new THREE.TorusGeometry(0.42, 0.045, 6, 14, Math.PI); g.rotateY(Math.PI / 2); g.scale(1, 0.85, 1); g.translate(0.12, 0.86, 0); c.take(g, 0, 0); }); p.box("#e6b64c", 0, 0.92, 0, 0.06, 0.03, 1.7); return p.done(); };
const whistle = () => { const p = new Pieces(); p.put("#c8ced0", (c) => { const g = new THREE.CylinderGeometry(0.28, 0.28, 0.3, 16); g.rotateX(Math.PI / 2); g.translate(0, 0.34, 0); c.take(g, 0, 0); }); p.box("#c8ced0", 0.36, 0.44, 0, 0.6, 0.17, 0.26); p.box("#20262a", 0.14, 0.575, 0, 0.16, 0.05, 0.22); p.put("#c9372c", (c) => { const g = new THREE.TorusGeometry(0.2, 0.045, 6, 12); g.translate(-0.36, 0.52, 0); c.take(g, 0, 0); }); return p.done(); };
/** boot, golden boot, orange, coin, bag, whistle */
export class Things {
  readonly group = new THREE.Group(); private m: THREE.InstancedMesh[]; private o = new THREE.Object3D();
  constructor() { const mat = plain(); this.m = [boot("#c9372c", "#f6efdc"), boot("#f0b429", "#7a4a12"), orange(), coin(), kitBag(), whistle()].map((g, i) => { const q = new THREE.InstancedMesh(g, mat, [200, 160, 24, 40, 6, 6][i]); q.count = 0; q.frustumCulled = false; this.group.add(q); return q; }); }
  begin() { for (const q of this.m) q.count = 0; }
  put(k: number, x: number, y: number, z: number, turn: number, s: number, tip = 0) { const q = this.m[k]; if (q.count >= q.instanceMatrix.count) return; const o = this.o; o.position.set(x, y, z); o.rotation.set(0, turn, tip); o.scale.setScalar(s); o.updateMatrix(); q.setMatrixAt(q.count++, o.matrix); }
  end() { for (const q of this.m) { q.instanceMatrix.clearUpdateRanges(); q.instanceMatrix.addUpdateRange(0, q.count * 16); q.instanceMatrix.needsUpdate = true; } }
  dispose() { for (const q of this.m) { q.geometry.dispose(); q.dispose(); } (this.m[0].material as THREE.Material).dispose(); }
}
/** Streaks: where each ball has just been, drawn as one ribbon mesh. */
const LONG = 9;
export class Streaks {
  readonly mesh: THREE.Mesh; private pos: Float32Array; private col: Float32Array; private idx: number; private g = new THREE.BufferGeometry(); private was: Float32Array; private len: Uint8Array; private n = 0;
  constructor(private most: number) {
    this.was = new Float32Array(most * LONG * 3); this.len = new Uint8Array(most); this.pos = new Float32Array(most * LONG * 6); this.col = new Float32Array(most * LONG * 8); this.g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute("aC", new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); const I: number[] = []; for (let k = 0; k < most; k++) for (let i = 0; i < LONG - 1; i++) { const a = (k * LONG + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.g.setIndex(I); this.idx = (LONG - 1) * 6;
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 aC; varying vec4 vC; void main(){ vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec4 vC; void main(){ gl_FragColor = vC;\n#include <colorspace_fragment>\n}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  forget(k: number) { this.len[k] = 0; }
  shift(dx: number, dz: number) { for (let i = 0; i < this.was.length; i += 3) { this.was[i] += dx; this.was[i + 2] += dz; } }
  begin() { this.n = 0; }
  /** ball k is here now; w how wide, a how strong */
  put(k: number, x: number, y: number, z: number, w: number, c: THREE.Color, a: number, move: boolean) {
    const h = this.was, b = k * LONG * 3; if (move || !this.len[k]) { for (let i = LONG - 1; i > 0; i--) for (let d = 0; d < 3; d++) h[b + i * 3 + d] = h[b + (i - 1) * 3 + d]; if (this.len[k] < LONG) this.len[k]++; } h[b] = x; h[b + 1] = y; h[b + 2] = z; const L = this.len[k], o = this.n++ * LONG; for (let i = 0; i < LONG; i++) { const j = Math.min(i, L - 1), p = b + j * 3, q = b + Math.max(0, j - 1) * 3, e = b + Math.min(L - 1, j + 1) * 3; let dx = h[q] - h[e], dz = h[q + 2] - h[e + 2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const s = w * (i ? 1 - i / LONG : 0.5), v = (o + i) * 6; this.pos[v] = h[p] - dz * s; this.pos[v + 1] = h[p + 1]; this.pos[v + 2] = h[p + 2] + dx * s; this.pos[v + 3] = h[p] + dz * s; this.pos[v + 4] = h[p + 1]; this.pos[v + 5] = h[p + 2] - dx * s; const t = (o + i) * 8, f = a * (1 - i / (LONG - 1)); for (const g of [0, 4]) { this.col[t + g] = c.r; this.col[t + g + 1] = c.g; this.col[t + g + 2] = c.b; this.col[t + g + 3] = f; } }
  }
  end() { this.g.setDrawRange(0, this.n * this.idx); for (const k of ["position", "aC"]) { const q = this.g.attributes[k] as THREE.BufferAttribute; q.clearUpdateRanges(); q.addUpdateRange(0, this.n * LONG * 2 * q.itemSize); q.needsUpdate = true; } }
  dispose() { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
