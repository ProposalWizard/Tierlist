/** A beaten building: the roof gives way, the shutters slam, a CLOSED board drops across the front. Nothing burns, nobody is hurt, it all comes back. */
import * as THREE from "three";
import type { Model } from "./set";
import { bars, type Bar } from "./extras";

/** The same building with its roof sunk in the middle and hanging to one side, its awnings and flags down. */
export function slump(m: Model, big: boolean): { near: THREE.BufferGeometry; far: THREE.BufferGeometry } {
  const g = m.geo.clone(), p = g.attributes.position as THREE.BufferAttribute, e = g.attributes.aExt, b = m.geo.boundingBox!, T = b.max.y, w = (b.max.x - b.min.x) / 2, cx = (b.max.x + b.min.x) / 2, from = T * (big ? 0.3 : 0.42), deep = Math.min(big ? 2.4 : 1.7, T * 0.24);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const lay = e.getX(i);
    if (lay === 14 && y > 1.3 && y < 4 && !big) y = 1.3 + (y - 1.3) * 0.3 + Math.sin(x * 2.1) * 0.12; // awnings and washing lines hang off their hooks
    if (y > from) { const t = (y - from) / (T - from), q = (x - cx) / w, dip = Math.exp(-(((q - 0.15) / 0.42) ** 2)); y -= Math.min(1, t * 1.7) * deep * (0.55 * dip + 0.42 * (q + 1) * 0.5) ; x += t * t * T * 0.09; z += t * T * 0.03; }
    p.setXYZ(i, x, y, z);
  }
  // only what moved gets new slopes; walls and yards keep their own
  const old = m.geo.attributes.normal, was = m.geo.attributes.position; g.deleteAttribute("normal"); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - was.getY(i)) < 0.02) nn.setXYZ(i, old.getX(i), old.getY(i), old.getZ(i)); else if (nn.getX(i) * old.getX(i) + nn.getY(i) * old.getY(i) + nn.getZ(i) * old.getZ(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
  const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(m.far.index); f.boundingSphere = m.geo.boundingSphere; return { near: g, far: f };
}
const TINNY = "#a3b0b5";
/** Steel shutters over every door, hatch and shop window you can see. */
export function shutters(m: Model): THREE.BufferGeometry | null {
  const L: Bar[] = []; for (const [x, y, z, w, h, a] of m.shuts.filter((s) => s[5] > -80 && s[5] < 135).sort((p, q) => q[3] * q[4] - p[3] * p[4]).slice(0, 10)) {
    const r = (a * Math.PI) / 180, off = (d: number, u: number): [number, number, number] => [x + Math.sin(r) * d, u, z + Math.cos(r) * d]; L.push([...off(0.02, y + h / 2), w, h, 0.09, TINNY, 0, 0, r]); const n = Math.max(2, Math.round(h / 0.36)); for (let i = 0; i < n; i++) L.push([...off(0.07, y + (h * (i + 0.5)) / n), w, 0.07, 0.07, i % 2 ? "#87959b" : "#c3cdd1", 0, 0, r]); L.push([...off(0.09, y + 0.07), w + 0.12, 0.16, 0.12, "#3c464c", 0, 0, r]);
  } return L.length ? bars(L) : null;
}
/** The board, and the coins and tickets left on the ground in front. Hangs round 0,0,0 facing the camera's corner a little. */
export function board(k: number): THREE.BufferGeometry {
  const W = 3.3 * k, H = 1.15 * k, g = bars([[0, 0, 0, W + 0.2 * k, H + 0.2 * k, 0.12, "#5a3a24", 2], [0, 0, 0.05, W, H, 0.12, "#c5281f"], ...[-1, 1].map((q): Bar => (k > 2 ? [q * W * 0.36, -1.75, -0.12, 0.3, 3.5, 0.2, "#5a3a24", 2] : [q * W * 0.36, H * 0.95, 0, 0.07 * k, H, 0.05, "#d9c9a4"]))]);
  // the word itself, from the sign writer's sheet
  const n = g.attributes.position.count, put = (name: string, size: number, v: number[]) => { const a = g.attributes[name] as THREE.BufferAttribute, o = new Float32Array(a.array.length + v.length); o.set(a.array as Float32Array); o.set(v, a.array.length); g.setAttribute(name, new THREE.Float32BufferAttribute(o, size)); }, q = W * 0.98, h = q / 4, z = 0.13, four = (v: number[]) => [...v, ...v, ...v, ...v];
  put("position", 3, [-q / 2, -h / 2, z, q / 2, -h / 2, z, q / 2, h / 2, z, -q / 2, h / 2, z]); put("normal", 3, four([0, 0, 1])); put("uv", 2, [0, 0.125, 0.5, 0.125, 0.5, 0.25, 0, 0.25]); put("aCol", 4, four([1, 0.98, 0.93, 0])); put("aExt", 4, four([15, 255, 0, 0]));
  g.setIndex([...Array.from(g.index!.array), n, n + 1, n + 2, n, n + 2, n + 3]); return g;
}
export function litter(w: number, d: number): THREE.BufferGeometry {
  const L: Bar[] = []; for (let i = 0; i < 16; i++) { const a = Math.sin(i * 12.9) * 0.5, b = Math.sin(i * 7.3 + 1); L.push(i % 3 ? [a * w * 1.05, 0.13, d / 2 - 0.2 + b * 0.7, 0.42, 0.03, 0.28, i % 2 ? "#fffaf0" : "#ffe08a", 0, 0, i] : [a * w, 0.14, d / 2 - 0.3 + b * 0.8, 0.3, 0.06, 0.3, "#ffc93a", 0, 0, i * 0.8]); } return bars(L);
}
/** 0 up in the air, 1 down: falls, bounces twice. */
export const drop = (t: number) => { if (t >= 1) return 1; if (t <= 0) return 0; const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984375; };

const PUFFS = 220;
interface Puff { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; age: number; life: number; a: number; col: THREE.Color }
/** Soft round smoke and dust. */
export class Smoke {
  readonly mesh: THREE.InstancedMesh; private list: Puff[] = []; private alpha: THREE.InstancedBufferAttribute; private o = new THREE.Object3D();
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2); this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 2), 2); g.setAttribute("aA", this.alpha);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
      vertexShader: "attribute vec2 aA; varying vec2 q; varying vec2 vA; varying vec3 vC; void main(){ q = uv * 2. - 1.; vA = aA; vC = instanceColor; vec4 c = viewMatrix * vec4(instanceMatrix[3].xyz, 1.); float s = sin(aA.y), k = cos(aA.y); c.xy += mat2(k, -s, s, k) * position.xy * instanceMatrix[0][0]; gl_Position = projectionMatrix * c; }",
      fragmentShader: "varying vec2 q; varying vec2 vA; varying vec3 vC; void main(){ float n = sin(q.x * 5. + vA.y * 9.) * sin(q.y * 6. + vA.y * 4.) * .13, d = length(q) + n; float a = smoothstep(1., .25, d) * vA.x; if (a < .01) discard; gl_FragColor = vec4(vC * (1.02 + .22 * q.y), a); }" }), PUFFS); this.mesh.setColorAt(0, new THREE.Color()); this.mesh.count = 0; this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  get busy() { return this.list.length > 0; }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, life: number, a: number, col: string) { if (this.list.length < PUFFS) this.list.push({ x, y, z, vx, vy, vz, r, life, a, age: 0, col: new THREE.Color(col) }); }
  /** round the feet of something w by d */
  ring(x: number, z: number, w: number, d: number, n: number, col = "#c9b48c") { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.random() * 0.3, c = Math.cos(a), s = Math.sin(a); this.add(x + c * w * 0.52, 0.35, z + s * d * 0.52, c * (2 + Math.random() * 2.5), 0.5 + Math.random(), s * (2 + Math.random() * 2.5), 0.7 + Math.random() * 0.7, 0.7 + Math.random() * 0.5, 0.75, col); } }
  step(dt: number) {
    let n = 0; const o = this.o; this.list = this.list.filter((q) => (q.age += dt) < q.life);
    for (const q of this.list) { const t = q.age / q.life, k = Math.exp(-dt * 1.8); q.vx *= k; q.vz *= k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; o.position.set(q.x, q.y, q.z); o.scale.setScalar(q.r * (0.6 + 1.2 * Math.sqrt(t))); o.updateMatrix(); this.mesh.setMatrixAt(n, o.matrix); this.mesh.setColorAt(n, q.col); this.alpha.setXY(n, q.a * Math.min(1, t * 9) * (1 - t) ** 1.3, q.r * 13 + t * 0.7); n++; }
    this.mesh.count = n; this.mesh.visible = n > 0; this.mesh.instanceMatrix.needsUpdate = this.alpha.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
