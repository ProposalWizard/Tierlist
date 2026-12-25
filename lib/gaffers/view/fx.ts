/**
 * lib/gaffers/view/fx.ts — puffs, sparks, confetti, rings and bars. One batch
 * for every particle, one for every ring on the grass, one for every bar.
 */
import type * as THREE from "three";
type T3 = typeof THREE;

/** Shapes in the picture strip: soft puff, star, paper, drop, spark line, speech "!?". */
export const SHAPE = { puff: 0, star: 1, paper: 2, drop: 3, streak: 4, sweat: 5, heart: 6, bang: 7 } as const;
function strip(T: T3): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineJoin = "round";
  const at = (i: number, f: () => void) => { g.save(); g.translate(i * 128 + 64, 64); f(); g.restore(); };
  at(0, () => { for (const [x, y, r] of [[-14, 8, 32], [16, 10, 30], [0, -12, 36]]) { const q = g.createRadialGradient(x, y - 6, 4, x, y, r); q.addColorStop(0, "#fff"); q.addColorStop(0.72, "rgba(255,255,255,.95)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  at(1, () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 23 : 54; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); });
  at(2, () => g.fillRect(-26, -38, 52, 76));
  at(3, () => { g.beginPath(); g.moveTo(0, -50); g.bezierCurveTo(8, -20, 34, 0, 34, 20); g.arc(0, 20, 34, 0, Math.PI); g.bezierCurveTo(-34, 0, -8, -20, 0, -50); g.fill(); });
  at(4, () => { const q = g.createLinearGradient(0, -58, 0, 58); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(0.5, "#fff"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 9, 58, 0, 0, 7); g.fill(); });
  at(5, () => { g.lineWidth = 15; g.beginPath(); g.moveTo(-32, 26); g.lineTo(-40, -30); g.moveTo(0, 14); g.lineTo(0, -48); g.moveTo(32, 26); g.lineTo(40, -30); g.stroke(); });
  at(6, () => { g.fillRect(-13, -42, 26, 84); g.fillRect(-42, -13, 84, 26); });
  at(7, () => { g.font = '900 104px "Arial Black", Impact, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!?", 0, 6); });
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; return t;
}
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; s0: number; s1: number; rot: number; vr: number; g: number; drag: number; shape: number; r: number; gr: number; b: number; a: number; floor: boolean; flip: number }
export interface Emit { shape: number; x: number; y: number; z: number; n?: number; col: string | string[]; speed?: number; up?: number; spread?: number; size?: number; grow?: number; life?: number; g?: number; drag?: number; alpha?: number; spin?: number; floor?: boolean; dir?: [number, number, number]; flip?: boolean }

export class Particles {
  mesh: THREE.InstancedMesh; private bits: Bit[] = []; private col: THREE.InstancedBufferAttribute; private inf: THREE.InstancedBufferAttribute; private M: THREE.Matrix4; private c: THREE.Color;
  constructor(T: T3, private max = 420) {
    const g = new T.PlaneGeometry(1, 1); this.col = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.inf = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    g.setAttribute("aC", this.col); g.setAttribute("aI", this.inf);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: strip(T) } }, vertexShader: `attribute vec4 aC; attribute vec4 aI; varying vec4 vC; varying vec2 vU; void main(){ vC = aC; vU = vec2((aI.x + uv.x) / 8.0, uv.y); vec4 p = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float c = cos(aI.y), s = sin(aI.y); vec2 q = position.xy * vec2(aI.w, 1.0); p.xy += mat2(c, s, -s, c) * q * aI.z; gl_Position = projectionMatrix * p; }`, fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec2 vU; void main(){ float a = texture2D(map, vU).a * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a);\n#include <colorspace_fragment>\n}` });
    this.mesh = new T.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 6; this.M = new T.Matrix4(); this.c = new T.Color();
  }
  emit(e: Emit) {
    const n = e.n ?? 1, cols = Array.isArray(e.col) ? e.col : [e.col];
    for (let i = 0; i < n; i++) {
      if (this.bits.length >= this.max) this.bits.shift();
      const a = Math.random() * 6.283, sp = (e.speed ?? 2) * (0.5 + Math.random() * 0.7), sd = e.spread ?? 1; this.c.set(cols[Math.floor(Math.random() * cols.length)]);
      const d = e.dir ?? [0, 0, 0], j = 0.12;
      this.bits.push({ x: e.x + (Math.random() - 0.5) * j, y: e.y, z: e.z + (Math.random() - 0.5) * j, vx: Math.cos(a) * sp * sd + d[0], vy: (e.up ?? 2) * (0.5 + Math.random() * 0.8) + d[1], vz: Math.sin(a) * sp * sd + d[2], t: 0, life: (e.life ?? 0.6) * (0.7 + Math.random() * 0.6), s0: (e.size ?? 0.5) * (0.7 + Math.random() * 0.6), s1: e.grow ?? 1, rot: e.spin === 0 ? 0 : Math.random() * 6.28, vr: (Math.random() - 0.5) * (e.spin ?? 4), g: e.g ?? 0, drag: e.drag ?? 2.5, shape: e.shape, r: this.c.r, gr: this.c.g, b: this.c.b, a: e.alpha ?? 1, floor: !!e.floor, flip: e.flip ? 2 + Math.random() * 6 : 0 });
    }
  }
  update(dt: number) {
    let k = 0; const C = this.col.array as Float32Array, I = this.inf.array as Float32Array;
    for (let i = 0; i < this.bits.length; i++) {
      const b = this.bits[i]; b.t += dt; if (b.t >= b.life) continue;
      const dr = Math.exp(-b.drag * dt); b.vx *= dr; b.vz *= dr; b.vy = b.vy * (b.g ? 1 - b.drag * 0.12 * dt * 4 : dr) - b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.vr * dt; if (b.floor && b.y < 0.06) { b.y = 0.06; b.vy *= -0.35; b.vx *= 0.6; b.vz *= 0.6; }
      const f = b.t / b.life, s = b.s0 * (1 + (b.s1 - 1) * (1 - (1 - f) * (1 - f))) * Math.min(1, b.t * 16 + 0.35), al = b.a * (f < 0.6 ? 1 : 1 - (f - 0.6) / 0.4);
      this.M.setPosition(b.x, b.y, b.z); this.mesh.setMatrixAt(k, this.M); C[k * 4] = b.r; C[k * 4 + 1] = b.gr; C[k * 4 + 2] = b.b; C[k * 4 + 3] = al; I[k * 4] = b.shape; I[k * 4 + 1] = b.rot; I[k * 4 + 2] = s; I[k * 4 + 3] = b.flip ? Math.cos(b.t * b.flip) : 1; this.bits[k++] = b;
    }
    this.bits.length = k; this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = this.col.needsUpdate = this.inf.needsUpdate = true;
  }
  clear() { this.bits.length = 0; }
}

/** Rings and discs painted on the grass: drop shadows of play, tactic circles, shock waves. */
export class Rings {
  mesh: THREE.InstancedMesh; private C: THREE.InstancedBufferAttribute; private I: THREE.InstancedBufferAttribute; private M: THREE.Matrix4; private c: THREE.Color; private n = 0;
  private waves: { x: number; z: number; r0: number; r1: number; t: number; life: number; col: string; w: number; a: number }[] = []; private u = { uT: { value: 0 } };
  constructor(T: T3, private max = 90) {
    const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); this.C = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.I = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute("aC", this.C); g.setAttribute("aI", this.I);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: this.u, vertexShader: `attribute vec4 aC; attribute vec4 aI; varying vec4 vC; varying vec4 vI; varying vec2 vP; void main(){ vC = aC; vI = aI; vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      // aI: line width, fill, dashes, spin
      fragmentShader: `uniform float uT; varying vec4 vC; varying vec4 vI; varying vec2 vP; void main(){ float d = length(vP), e = fwidth(d) * 1.4; float edge = smoothstep(1.0, 1.0 - e, d); float line = edge * smoothstep(1.0 - vI.x - e, 1.0 - vI.x, d); float an = atan(vP.y, vP.x); if (vI.z > 0.5) line *= smoothstep(0.32, 0.42, abs(fract(an / 6.2832 * vI.z + uT * vI.w) - 0.5) * 2.0 * 0.62 + 0.12); float fill = edge * vI.y * (0.45 + 0.55 * d * d); float a = max(line, fill) * vC.a; if (a < 0.008) discard; gl_FragColor = vec4(vC.rgb, a);\n#include <colorspace_fragment>\n}` });
    this.mesh = new T.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.M = new T.Matrix4(); this.c = new T.Color();
  }
  begin() { this.n = 0; }
  put(x: number, z: number, r: number, col: string | THREE.Color, a: number, width = 0.1, fill = 0.2, dashes = 0, spin = 0, y = 0.03) {
    if (this.n >= this.max || r <= 0) return; const k = this.n++; this.M.makeScale(r, 1, r); this.M.setPosition(x, y, z); this.mesh.setMatrixAt(k, this.M); this.c.set(col as string); this.C.setXYZW(k, this.c.r, this.c.g, this.c.b, a); this.I.setXYZW(k, width, fill, dashes, spin);
  }
  wave(x: number, z: number, r0: number, r1: number, col: string, life = 0.45, w = 0.22, a = 0.9) { this.waves.push({ x, z, r0, r1, t: 0, life, col, w, a }); }
  end(dt: number, t: number) {
    this.u.uT.value = t; this.waves = this.waves.filter((w) => (w.t += dt) < w.life);
    for (const w of this.waves) { const f = w.t / w.life, e = 1 - (1 - f) * (1 - f) * (1 - f); this.put(w.x, w.z, w.r0 + (w.r1 - w.r0) * e, w.col, w.a * (1 - f), w.w * (1 - f * 0.6), 0.12 * (1 - f), 0, 0, 0.05); }
    this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.C.needsUpdate = this.I.needsUpdate = true;
  }
}

/** Stamina bars that always face you. */
export class Bars {
  mesh: THREE.InstancedMesh; private A: THREE.InstancedBufferAttribute; private B: THREE.InstancedBufferAttribute; private M: THREE.Matrix4; private n = 0;
  constructor(T: T3, private max = 64) {
    const g = new T.PlaneGeometry(1, 1); this.A = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.B = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute("aA", this.A); g.setAttribute("aB", this.B);
    const m = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexShader: `attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB; varying vec2 vU; void main(){ vA = aA; vB = aB; vU = uv; vec4 p = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); p.xy += position.xy * vec2(aA.z, 0.27); gl_Position = projectionMatrix * p; }`,
      // aA: now, ghost, width, alpha   aB: colour, segments
      fragmentShader: `varying vec4 vA; varying vec4 vB; varying vec2 vU; float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; } void main(){ vec2 sz = vec2(vA.z, 0.27), p = (vU - 0.5) * sz; float d = box(p, sz * 0.5, 0.11), e = fwidth(d); float a = smoothstep(e, -e, d); if (a < 0.01) discard; float inn = smoothstep(e, -e, box(p, sz * 0.5 - 0.052, 0.06)); float x = (p.x + sz.x * 0.5 - 0.052) / (sz.x - 0.104); vec3 c = vec3(0.045, 0.03, 0.075); vec3 f = vB.rgb * (vU.y > 0.55 ? 1.35 : 0.92); c = mix(c, vec3(1.0, 0.95, 0.85), inn * step(x, vA.y)); c = mix(c, f, inn * step(x, vA.x)); gl_FragColor = vec4(c, a * vA.w);\n#include <colorspace_fragment>\n}` });
    this.mesh = new T.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.M = new T.Matrix4();
  }
  begin() { this.n = 0; }
  put(x: number, y: number, z: number, now: number, ghost: number, w: number, a: number, c: THREE.Color) { if (this.n >= this.max || a <= 0.01) return; const k = this.n++; this.M.setPosition(x, y, z); this.mesh.setMatrixAt(k, this.M); this.A.setXYZW(k, now, ghost, w, a); this.B.setXYZW(k, c.r, c.g, c.b, 0); }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.A.needsUpdate = this.B.needsUpdate = true; }
}
