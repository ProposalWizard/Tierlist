/** What a boot does to a pitch: turf in the air, lime dust, marks left in the grass, and the chalk that warns you. */
import * as THREE from "three";
import { G } from "@/lib/star/play3d/constants";
import { plain, Pieces } from "./ground";
const BITS = 260, MARKS = 72;
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; s: number; a: number; w: number; paper: boolean }
export class Bits {
  readonly mesh: THREE.InstancedMesh; private l: Bit[] = []; private at = 0; private o = new THREE.Object3D(); private c = new THREE.Color(); busy = false;
  constructor() { const p = new Pieces(); p.put("#ffffff", (c) => c.blob(0, 0, 0, 0, 0, 0.14, 0.09, 0.12, 5, 3)); const m = plain(); m.vertexShader = m.vertexShader.replace("vC = aTint.rgb", "vC = instanceColor"); this.mesh = new THREE.InstancedMesh(p.done(), m, BITS); this.mesh.frustumCulled = false; this.mesh.setColorAt(0, this.c); for (let i = 0; i < BITS; i++) { this.l.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 9, life: 1, s: 1, a: 0, w: 0, paper: false }); } this.mesh.count = 0; this.off(); }
  private off() { const o = this.o; o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < BITS; i++) this.mesh.setMatrixAt(i, o.matrix); this.mesh.instanceMatrix.needsUpdate = true; }
  /** n pieces from a point, thrown out at `out` and up at `up` */
  burst(x: number, y: number, z: number, n: number, out: number, up: number, col: string | string[], size = 1, paper = false, dx = 0, dz = 0) { for (let i = 0; i < n; i++) { const k = this.at++ % BITS, b = this.l[k], a = Math.random() * 6.283, v = out * (0.35 + Math.random() * 0.75); b.x = x; b.y = y; b.z = z; b.vx = Math.cos(a) * v + dx; b.vz = Math.sin(a) * v + dz; b.vy = up * (0.5 + Math.random() * 0.7); b.t = 0; b.life = paper ? 2.6 + Math.random() : 0.7 + Math.random() * 0.6; b.s = size * (0.55 + Math.random() * 0.9); b.a = a; b.w = (Math.random() - 0.5) * 18; b.paper = paper; this.mesh.setColorAt(k, this.c.set(typeof col === "string" ? col : col[i % col.length])); } this.busy = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; this.mesh.count = Math.min(BITS, this.at); }
  step(dt: number) { if (!this.busy) return; let on = false; const o = this.o; for (let i = 0; i < this.mesh.count; i++) { const b = this.l[i]; if (b.t > b.life + 0.1) continue; b.t += dt; on = true; const f = b.paper ? Math.exp(-dt * 1.7) : 1; b.vy -= G * (b.paper ? 0.55 : 1.25) * dt; b.vx *= f; b.vz *= f; b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.04) { b.y = 0.04; b.vy *= -0.3; b.vx *= 0.55; b.vz *= 0.55; b.w *= 0.5; } b.a += b.w * dt; const s = b.s * Math.max(0, Math.min(1, (b.life - b.t) * 5)); o.position.set(b.x, b.y, b.z); o.rotation.set(b.a, b.a * 1.3, b.a * 0.6); o.scale.set(s, b.paper ? s * 0.25 : s, s * (b.paper ? 1.5 : 1)); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); } this.mesh.instanceMatrix.needsUpdate = true; this.busy = on; if (!on) { this.at = 0; this.mesh.count = 0; } }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
export const enum Mark { Ring, Crater, Skid, Lane, Spot, Under, Aim }
/** Flat things on the grass, one draw: chalk rings that spread, holes, slide marks, warnings. */
export class Marks {
  readonly mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private A: THREE.InstancedBufferAttribute; private B: THREE.InstancedBufferAttribute; private C: THREE.InstancedBufferAttribute; private l: { k: Mark; x: number; z: number; w: number; h: number; a: number; t: number; life: number; r: number; g: number; b: number }[] = []; private at = 0; private n = 0; private c = new THREE.Color();
  constructor() {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], 3)); this.g.setIndex([0, 2, 1, 1, 2, 3]); const mk = (n: string) => { const a = new THREE.InstancedBufferAttribute(new Float32Array((MARKS + 8) * 4), 4).setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, a); return a; }; this.A = mk("iA"); this.B = mk("iB"); this.C = mk("iC"); for (let i = 0; i < MARKS; i++) this.l.push({ k: 0, x: 0, z: 0, w: 1, h: 1, a: 0, t: 9, life: 1, r: 1, g: 1, b: 1 });
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 iA, iB, iC; varying vec2 vQ, vS; varying vec4 vB, vC; void main(){ vQ = position.xz; vS = iA.zw; vB = iB; vC = iC; vec2 q = position.xz * iA.zw; float c = cos(iB.x), s = sin(iB.x); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); gl_Position = projectionMatrix * viewMatrix * vec4(iA.x + q.x, .035, iA.y + q.y, 1.); }`,
      fragmentShader: `varying vec2 vQ, vS; varying vec4 vB, vC; float hash(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
      void main(){ float k = vB.y, t = vB.z, a = 0.; vec2 m = vQ * vS; float gr = noise(m * 5.) * .6 + noise(m * 13.) * .4, r = length(vQ); vec3 c = vC.rgb;
        if (k < .5) { float e = mix(.16, .035, t); a = smoothstep(e, e * .3, abs(r - .93)) * (1. - t) * step(.3, gr + (1. - t) * .35); a += (1. - r) * step(r, 1.) * (1. - t) * (1. - t) * .28 * gr; }
        else if (k < 1.5) { float q = r + (noise(m * 2.3) - .5) * .55; a = smoothstep(.95, .62, q) * (1. - smoothstep(.7, 1., t)) * .85; c = mix(c, c * 1.9, smoothstep(.55, .85, q)) * (.65 + gr * .7); }
        else if (k < 2.5) { a = smoothstep(1., .55, abs(vQ.x) + (gr - .5) * .7) * smoothstep(1., .8, abs(vQ.y)) * (1. - smoothstep(.65, 1., t)) * .75; c *= .6 + gr * .7; }
        else if (k < 3.5) { float ed = min((1. - abs(vQ.x)) * vS.x, (1. - abs(vQ.y)) * vS.y), h = step(.5, fract((m.x + m.y) * .55 - t * 1.5)); a = max(smoothstep(.16, .1, abs(ed - .14)), step(.14, ed) * h * .38 * step(vQ.y, -1. + 2.2 * min(1., t * 1.4))) * step(.28, gr + .1); }
        else if (k < 4.5) { float ed = (1. - r) * vS.x, h = step(.5, fract((m.x + m.y) * .55)); a = max(smoothstep(.16, .1, abs(ed - .14)), step(r, min(1., t * 1.1)) * h * .42) * step(0., ed) * step(.28, gr + .1); }
        else if (k < 5.5) { a = smoothstep(.09, .05, abs(r - .86)) * step(.36, gr + .16) * .9; float an = atan(vQ.x, vQ.y) / 6.2832 + .5; a *= 1.; }
        else { a = smoothstep(.12, .06, abs(r - .8)) + step(max(abs(vQ.x), abs(vQ.y)), .75) * step(min(abs(vQ.x - vQ.y), abs(vQ.x + vQ.y)), .16) * step(r, .62); }
        a *= vB.w; if (a < .01) discard; gl_FragColor = vec4(c, min(1., a));
        #include <colorspace_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  add(k: Mark, x: number, z: number, w: number, h: number, a: number, life: number, col: string) { const q = this.l[this.at++ % MARKS]; q.k = k; q.x = x; q.z = z; q.w = w; q.h = h; q.a = a; q.t = 0; q.life = life; this.c.set(col); q.r = this.c.r; q.g = this.c.g; q.b = this.c.b; }
  private put(k: number, x: number, z: number, w: number, h: number, a: number, t: number, s: number, r: number, g: number, b: number) { const o = this.n++ * 4, A = this.A.array as Float32Array, B = this.B.array as Float32Array, C = this.C.array as Float32Array; A[o] = x; A[o + 1] = z; A[o + 2] = w; A[o + 3] = h; B[o] = a; B[o + 1] = k; B[o + 2] = t; B[o + 3] = s; C[o] = r; C[o + 1] = g; C[o + 2] = b; C[o + 3] = 1; }
  /** one drawn for this picture only (warnings, the ring under you) */
  now(k: Mark, x: number, z: number, w: number, h: number, a: number, t: number, s: number, col: string) { if (this.n >= MARKS + 8) return; this.c.set(col); this.put(k, x, z, w, h, a, t, s, this.c.r, this.c.g, this.c.b); }
  begin(dt: number) { this.n = 0; for (const q of this.l) { if (q.t >= q.life) continue; q.t += dt; const t = Math.min(1, q.t / q.life), grow = q.k === Mark.Ring ? 0.35 + 0.65 * (1 - Math.pow(1 - t, 3)) : 1; this.put(q.k, q.x, q.z, q.w * grow, q.h * grow, q.a, t, 1, q.r, q.g, q.b); } }
  end() { this.g.instanceCount = this.n; for (const q of [this.A, this.B, this.C]) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } }
  dispose() { this.g.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
