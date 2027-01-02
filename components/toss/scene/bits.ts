/** Small things that fly: grass at the kick, dust off a wall, water, leaves, and the motes that hang in the low sun. */
import * as T from "three";
import { FILM, LIGHT } from "./glsl";
import type { Uniforms } from "./materials";

type P = { x: number; y: number; z: number };
interface Chip { p: P; v: P; age: number; life: number; size: number; a: number; w: number; tilt: number; tw: number; col: [number, number, number]; kind: number; drag: number; g: number; rest: boolean }
interface Puff { p: P; v: P; age: number; life: number; r: number; grow: number; col: [number, number, number]; k: number; seed: number }
const MAXC = 180, MAXP = 70, MOTES = 90;
const KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const END = "\n#ifdef DIRECT\n  gl_FragColor = vec4(film(col), alpha);\n#else\n  gl_FragColor = vec4(squeeze(col), alpha);\n#endif\n";
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
const inst = (g: T.InstancedBufferGeometry, name: string, n: number) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };

/** What each surface throws up: colour of the dust, how much, and the crumbs that come with it. */
const DUST: Record<string, { col: [number, number, number]; k: number; crumb?: [number, number, number]; n?: number }> = {
  dust: { col: [0.8, 0.78, 0.74], k: 0.75, crumb: [0.62, 0.6, 0.56], n: 22 }, slab: { col: [0.5, 0.44, 0.35], k: 0.32 }, brick: { col: [0.42, 0.22, 0.14], k: 0.4, crumb: [0.3, 0.12, 0.07], n: 5 }, soil: { col: [0.16, 0.11, 0.07], k: 0.5, crumb: [0.05, 0.03, 0.02], n: 12 },
  fence: { col: [0.36, 0.28, 0.19], k: 0.34, crumb: [0.2, 0.13, 0.08], n: 3 }, shed: { col: [0.3, 0.28, 0.2], k: 0.3 }, wood: { col: [0.34, 0.25, 0.15], k: 0.2 }, felt: { col: [0.2, 0.2, 0.19], k: 0.3 }, bark: { col: [0.24, 0.17, 0.1], k: 0.34, crumb: [0.12, 0.08, 0.05], n: 7 }, clay: { col: [0.4, 0.3, 0.24], k: 0.2 }, rubber: { col: [0.2, 0.19, 0.17], k: 0.26 }, mat: { col: [0.3, 0.3, 0.3], k: 0.14 },
};

export class Bits {
  /** How hard this place pulls things down: 1 on Earth. */ pull = 1;
  readonly group = new T.Group(); private chips: Chip[] = []; private puffs: Puff[] = []; private cg = quad(); private pg = quad(); private cA: T.InstancedBufferAttribute; private cB: T.InstancedBufferAttribute; private cC: T.InstancedBufferAttribute; private pA: T.InstancedBufferAttribute; private pB: T.InstancedBufferAttribute; private mg = quad(); readonly materials: T.ShaderMaterial[] = [];
  constructor(u: Uniforms) {
    this.cA = inst(this.cg, "iA", MAXC); this.cB = inst(this.cg, "iB", MAXC); this.cC = inst(this.cg, "iC", MAXC); this.pA = inst(this.pg, "iA", MAXP); this.pB = inst(this.pg, "iB", MAXP);
    const add = (g: T.BufferGeometry, m: T.ShaderMaterial, order: number) => { m.toneMapped = false; const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; this.materials.push(m); this.group.add(o); };
    // iA: place + size · iB: colour + kind (0 blade, 1 leaf, 2 crumb, 3 drop, 4 petal) · iC: spin, tilt, fade
    add(this.cg, new T.ShaderMaterial({ ...KEEP, side: T.DoubleSide, uniforms: { ...u }, vertexShader: `${LIGHT} attribute vec4 iA, iB, iC; varying vec2 q; varying vec4 vC; varying float vK; void main() { q = position.xy; vK = iB.w; float s = iA.w; vec2 z = vK < .5 ? vec2(.15, 1.) : vK < 1.5 ? vec2(.62, 1.) : vec2(1.); vec3 p;
  if (vK > 2.5 && vK < 3.5) { vec4 c = viewMatrix * vec4(iA.xyz, 1.); vC = vec4(iB.rgb, iC.z); float sun = sunAt(iA.xyz) * dapple(iA.xyz); vC.rgb = allRound(vec3(0., 1., 0.)) * .55 + uSunK * sun * 2.2; c.xy += q * s; gl_Position = projectionMatrix * c; return; }
  float a = iC.x, b = iC.y; vec3 e = vec3(cos(a), sin(a) * .6, sin(a)), f = normalize(vec3(-sin(a) * cos(b), sin(b), cos(a) * cos(b))); p = iA.xyz + e * q.x * z.x * s + f * q.y * z.y * s; vec3 n = normalize(cross(e, f)), v = normalize(uEye - p); if (dot(n, v) < 0.) n = -n; float sun = sunAt(p) * dapple(p) * ballSun(p), back = max(dot(-n, uSunDir), 0.); vC = vec4(iB.rgb * (allRound(n) * here(p) + uSunK * sun * (max(dot(n, uSunDir), 0.) + back * .9)), iC.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec4 vC; varying float vK; void main() { float s = vK < .5 ? 1. - abs(q.x) - max(0., q.y) * .9 : vK < 1.5 ? 1. - abs(q.x) * 1.15 - q.y * q.y : 1. - dot(q, q); float w = fwidth(s) + 1e-4, alpha = smoothstep(0., w * 1.5, s) * vC.a; vec3 col = vC.rgb; if (vK > 2.5 && vK < 3.5) { alpha *= .55; col *= .5 + 1.6 * smoothstep(.35, 0., length(q - vec2(-.3, .35))); } if (alpha < .01) discard; ${END} }` }), 9);
    add(this.pg, new T.ShaderMaterial({ ...KEEP, uniforms: { ...u }, vertexShader: `${LIGHT} attribute vec4 iA, iB; varying vec2 q; varying vec4 vC; varying float vS; void main() { q = position.xy; vS = fract(iB.w * 7.31) * 40.; vec4 c = viewMatrix * vec4(iA.xyz, 1.); vec3 v = normalize(uEye - iA.xyz); float sun = sunAt(iA.xyz) * dapple(iA.xyz), f = pow(max(dot(-v, uSunDir), 0.), 4.); vC = vec4(iB.rgb * (allRound(vec3(0., 1., 0.)) * here(iA.xyz) + uSunK * sun * (.45 + 1.4 * f)), floor(iB.w) * .001); c.xy += q * iA.w; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec4 vC; varying float vS; void main() { float d = length(q), n = textureLod(uGobo, q * .11 + vS, 1.).r * .7 + textureLod(uGobo, q * .27 - vS, 1.).g * .5; float alpha = vC.a * smoothstep(1., .15, d + (n - .55) * .7); if (alpha < .004) discard; vec3 col = vC.rgb; ${END} }` }), 10);
    // motes: each one drifts in its own small loop inside a box that follows the eye
    const s = inst(this.mg, "iS", MOTES); for (let i = 0; i < MOTES * 4; i++) (s.array as Float32Array)[i] = Math.random(); this.mg.instanceCount = MOTES;
    add(this.mg, new T.ShaderMaterial({ ...KEEP, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, uniforms: { ...u }, vertexShader: `${LIGHT} attribute vec4 iS; varying vec2 q; varying vec3 vC; void main() { q = position.xy; vec3 box = vec3(6., 2.6, 6.), o = iS.xyz * box + vec3(uTime * .05 * (iS.w - .3), sin(uTime * .3 + iS.w * 40.) * .12 + uTime * .02 * (iS.x - .5), uTime * .04 * (iS.y - .5)); vec3 lo = vec3(uEye.x - 3., .05, uEye.z - 3.); vec3 p = lo + mod(o - lo, box); vec3 d = p - uEye; float l = length(d); d /= l; float f = max(dot(d, uSunDir), 0.); float a = sunAt(p) * dapple(p) * (.10 + 2.6 * f * f * f * f) * smoothstep(1., 1.9, l) * (1. - smoothstep(3.6, 5.6, l)); vC = uSunK * a * (.6 + .8 * iS.w); vec4 c = viewMatrix * vec4(p, 1.); c.xy += q * max(.0016 + .0022 * iS.w, -c.z * .0011); gl_Position = a < .02 ? vec4(2., 2., 2., 1.) : projectionMatrix * c; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec3 vC; void main() { float alpha = 1.; vec3 col = vC * smoothstep(1., .1, length(q)); ${END} }` }), 11);
  }

  private chip(c: Partial<Chip> & { p: P; v: P }) { if (this.chips.length >= MAXC) this.chips.shift(); this.chips.push({ age: 0, life: 1, size: 0.02, a: rnd(0, 6.28), w: rnd(-14, 14), tilt: rnd(0, 6.28), tw: rnd(-9, 9), col: [0.1, 0.16, 0.03], kind: 0, drag: 2.2, g: 9.8, rest: false, ...c }); }
  private puff(p: P, v: P, r: number, col: [number, number, number], k: number, life = 0.7) { if (this.puffs.length >= MAXP) this.puffs.shift(); this.puffs.push({ p: { ...p }, v, age: 0, life, r, grow: r * 2.4, col, k, seed: Math.random() }); }

  /** Boot meets ball: torn grass goes with it. */
  kick(p: P, d: P, power: number, on = "grass") {
    if (on !== "grass") return this.scuff(p, d, power, on);
    const n = 22 + Math.round(power * 34);
    for (let i = 0; i < n; i++) { const a = rnd(-1.1, 1.1), s = rnd(0.5, 3) * (0.5 + power), c = Math.cos(a), k = Math.sin(a), earth = i % 6 === 5; this.chip({ p: { x: p.x + rnd(-0.07, 0.07), y: rnd(0.01, 0.05), z: p.z + rnd(-0.07, 0.07) }, v: { x: (d.x * c - d.z * k) * s, y: rnd(0.9, 3.4) * (0.55 + power * 0.6), z: (d.z * c + d.x * k) * s }, size: earth ? rnd(0.003, 0.007) : rnd(0.016, 0.034), kind: earth ? 2 : 0, life: rnd(0.7, 1.3), drag: earth ? 0.5 : 3, col: earth ? [0.05, 0.035, 0.02] : Math.random() < 0.12 ? [0.32, 0.3, 0.12] : [rnd(0.12, 0.24), rnd(0.28, 0.44), rnd(0.03, 0.06)] }); }
    for (let i = 0; i < 4; i++) this.puff({ x: p.x + rnd(-0.06, 0.06), y: 0.04, z: p.z + rnd(-0.06, 0.06) }, { x: -d.x * rnd(0.1, 0.5), y: rnd(0.15, 0.4), z: -d.z * rnd(0.1, 0.5) }, rnd(0.03, 0.05), [0.30, 0.30, 0.19], 0.07 * (0.4 + power), 0.42);
  }
  /** Off anything harder than grass: a puff, and spray if it is wet. */
  private scuff(p: P, d: P, power: number, on: string) {
    if (on === "dust") for (let i = 0; i < 26 + power * 40; i++) { const a = rnd(-1.2, 1.2), s = rnd(0.2, 1.7) * (0.5 + power), c = Math.cos(a), k = Math.sin(a); this.chip({ p: { x: p.x + rnd(-0.08, 0.08), y: p.y + 0.02, z: p.z + rnd(-0.08, 0.08) }, v: { x: (d.x * c - d.z * k) * s, y: rnd(0.3, 1.5) * (0.5 + power * 0.7), z: (d.z * c + d.x * k) * s }, size: rnd(0.01, 0.024), kind: 2, col: [0.62, 0.6, 0.56], life: rnd(1.4, 2.6), drag: 0.6 }); }
    if (on === "wet") for (let i = 0; i < 18 + power * 34; i++) { const a = rnd(-1.2, 1.2), s = rnd(0.5, 3.4) * (0.5 + power), c = Math.cos(a), k = Math.sin(a); this.chip({ p: { x: p.x + rnd(-0.08, 0.08), y: p.y + 0.02, z: p.z + rnd(-0.08, 0.08) }, v: { x: (d.x * c - d.z * k) * s, y: rnd(0.6, 2.4) * (0.5 + power * 0.7), z: (d.z * c + d.x * k) * s }, size: rnd(0.003, 0.008), kind: 3, life: rnd(0.4, 0.8), drag: 0.8 }); }
    for (let i = 0; i < 4; i++) this.puff({ x: p.x + rnd(-0.06, 0.06), y: p.y + 0.04, z: p.z + rnd(-0.06, 0.06) }, { x: -d.x * rnd(0.1, 0.5), y: rnd(0.15, 0.4), z: -d.z * rnd(0.1, 0.5) }, rnd(0.03, 0.05), [0.4, 0.38, 0.34], 0.1 * (0.4 + power), 0.42);
  }
  /** Sparks a special ball leaves behind it. */
  trail(p: P, cols: [number, number, number][]) { this.chip({ p: { x: p.x + rnd(-0.06, 0.06), y: p.y + rnd(-0.06, 0.06), z: p.z + rnd(-0.06, 0.06) }, v: { x: rnd(-0.2, 0.2), y: rnd(-0.1, 0.35), z: rnd(-0.2, 0.2) }, size: rnd(0.008, 0.017), kind: 2, col: cols[Math.floor(Math.random() * cols.length)], life: rnd(0.35, 0.8), drag: 3, g: 0.8 }); }
  /** A gold star bursts: bits of it go everywhere. `d`: how wide it was. */
  spark(p: P, d: number) { for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), e = rnd(-1, 1), c = Math.sqrt(1 - e * e), s = rnd(1.2, 3.6) * d; this.chip({ p: { x: p.x + Math.cos(a) * c * d * 0.25, y: p.y + e * d * 0.25, z: p.z + Math.sin(a) * c * d * 0.25 }, v: { x: Math.cos(a) * c * s, y: e * s + 0.8 * d, z: Math.sin(a) * c * s }, size: rnd(0.02, 0.045) * d, kind: 2, col: [[2.2, 1.3, 0.25], [1.5, 0.75, 0.08], [2.4, 2, 1.1]][i % 3] as [number, number, number], life: rnd(0.35, 0.75), drag: 2.6, g: 3 }); } }
  /** The ball meets something. */
  hit(surf: string, p: P, n: P, speed: number) {
    const k = Math.min(1, speed / 7); if (surf === "water") return this.splash(p, k); if (k < 0.12) return;
    if (surf === "grass" || surf === "leaf") { const m = Math.round(4 + k * 12), dry = surf === "leaf"; for (let i = 0; i < m; i++) { const a = rnd(0, 6.28), s = rnd(0.3, 1.5) * (0.4 + k); this.chip({ p: { x: p.x + Math.cos(a) * 0.05, y: p.y + 0.02, z: p.z + Math.sin(a) * 0.05 }, v: { x: Math.cos(a) * s, y: rnd(0.6, 1.9) * (0.4 + k), z: Math.sin(a) * s }, size: rnd(0.012, 0.025), life: rnd(0.5, 0.9), col: dry ? [rnd(0.16, 0.26), rnd(0.2, 0.26), 0.06] : [rnd(0.11, 0.2), rnd(0.24, 0.38), rnd(0.03, 0.06)] }); } return; }
    if (surf === "tarmac" || surf === "pave" || surf === "canvas" || surf === "slate" || surf === "roof") { const m = Math.round(5 + k * 20); for (let i = 0; i < m; i++) { const a = rnd(0, 6.28), s = rnd(0.4, 2) * (0.35 + k); this.chip({ p: { x: p.x + Math.cos(a) * 0.06, y: p.y + 0.015, z: p.z + Math.sin(a) * 0.06 }, v: { x: Math.cos(a) * s, y: rnd(0.5, 1.9) * (0.35 + k * 0.9), z: Math.sin(a) * s }, size: rnd(0.003, 0.007), kind: 3, life: rnd(0.35, 0.7), drag: 0.8 }); } return; }
    if (surf === "bark") for (let i = 0; i < 5; i++) this.leaf({ x: p.x + rnd(-1.2, 1.2), y: rnd(2.4, 3.6), z: p.z + rnd(-1, 1.2) });
    const D = DUST[surf]; if (!D) return; const at = { x: p.x + n.x * 0.03, y: p.y + n.y * 0.03, z: p.z + n.z * 0.03 };
    for (let i = 0; i < 5; i++) this.puff(at, { x: n.x * rnd(0.2, 0.7) + rnd(-0.35, 0.35), y: n.y * rnd(0.1, 0.5) + rnd(-0.1, 0.35), z: n.z * rnd(0.2, 0.7) + rnd(-0.35, 0.35) }, rnd(0.03, 0.06) * (0.7 + k), D.col, D.k * (0.35 + k * 0.65));
    if (D.crumb) for (let i = 0; i < (D.n ?? 0) * (0.5 + k); i++) this.chip({ p: at, v: { x: n.x * rnd(0.3, 1.6) + rnd(-0.7, 0.7), y: n.y * rnd(0.3, 1.6) + rnd(-0.2, 1.1), z: n.z * rnd(0.3, 1.6) + rnd(-0.7, 0.7) }, size: rnd(0.003, 0.007) * (this.pull < 1 ? 2.8 : 1), kind: 2, col: D.crumb, life: rnd(0.6, 1.1) / Math.sqrt(this.pull), drag: 0.6 });
  }
  splash(p: P, k: number) {
    for (let i = 0; i < 26 + k * 26; i++) { const a = rnd(0, 6.28), s = rnd(0.15, 0.95) * (0.6 + k * 0.6), r = rnd(0.02, 0.1); this.chip({ p: { x: p.x + Math.cos(a) * r, y: p.y + 0.01, z: p.z + Math.sin(a) * r }, v: { x: Math.cos(a) * s, y: rnd(1.1, 3.3) * (0.6 + k * 0.55), z: Math.sin(a) * s }, size: rnd(0.003, 0.0095), kind: 3, life: rnd(0.5, 1), drag: 0.4 }); }
    for (let i = 0; i < 4; i++) this.puff({ x: p.x + rnd(-0.08, 0.08), y: p.y + 0.06, z: p.z + rnd(-0.08, 0.08) }, { x: rnd(-0.2, 0.2), y: rnd(0.4, 0.9), z: rnd(-0.2, 0.2) }, 0.05, [0.7, 0.72, 0.7], 0.16, 0.5);
  }
  leaf(p: P) { this.chip({ p, v: { x: rnd(-0.2, 0.2), y: rnd(-0.3, 0.1), z: rnd(-0.2, 0.2) }, size: rnd(0.028, 0.042), kind: 1, w: rnd(-3, 3), tw: rnd(-2.4, 2.4), life: rnd(4, 6), drag: 5.5, g: 4.2, col: Math.random() < 0.5 ? [0.62, 0.4, 0.05] : [0.42, 0.4, 0.07] }); }
  /** Three stars: a handful of petals and grass thrown up over the target. */
  /** Paper in the air. `big`: how many times bigger, for something far off. */
  cheer(p: P, big = 1) { const C: [number, number, number][] = [[0.85, 0.62, 0.12], [0.8, 0.75, 0.62], [0.72, 0.22, 0.08], [0.3, 0.42, 0.1]]; for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), s = rnd(0.2, 1.7) * big; this.chip({ p: { x: p.x, y: p.y + 0.1, z: p.z }, v: { x: Math.cos(a) * s, y: rnd(2, 4.6) * (big > 1 ? big * 0.6 : 1), z: Math.sin(a) * s }, size: rnd(0.013, 0.024) * big, kind: 1, col: C[i % 4], life: rnd(1.6, 2.8), drag: 2.4, g: 5.5 }); } }

  update(dt: number) {
    const A = this.cA.array as Float32Array, B = this.cB.array as Float32Array, C = this.cC.array as Float32Array; let n = 0;
    this.chips = this.chips.filter((c) => (c.age += dt) < c.life);
    for (const c of this.chips) {
      if (!c.rest) { const k = Math.exp(-c.drag * (this.pull < 1 ? 0.1 : 1) * dt); c.v.x *= k; c.v.z *= k; c.v.y = c.v.y * k - c.g * this.pull * dt; if (c.kind === 1) { c.v.x += Math.sin(c.age * 5 + c.tilt) * dt * 2.2; c.v.z += Math.cos(c.age * 4 + c.a) * dt * 2.2; } c.p = { x: c.p.x + c.v.x * dt, y: c.p.y + c.v.y * dt, z: c.p.z + c.v.z * dt }; c.a += c.w * dt; c.tilt += c.tw * dt; if (c.p.y < 0.012 && c.v.y < 0) { c.rest = true; c.p.y = 0.012; if (c.kind === 3) c.age = c.life; } }
      A.set([c.p.x, c.p.y, c.p.z, c.size], n * 4); B.set([...c.col, c.kind], n * 4); C.set([c.a, c.tilt, Math.min(1, (c.life - c.age) * 5), 0], n * 4); n++;
    }
    this.cg.instanceCount = n; this.cA.needsUpdate = this.cB.needsUpdate = this.cC.needsUpdate = n > 0; n = 0; const D = this.pA.array as Float32Array, E = this.pB.array as Float32Array;
    this.puffs = this.puffs.filter((p) => (p.age += dt) < p.life);
    for (const p of this.puffs) { const k = Math.exp(-3.4 * dt), a = p.age / p.life; p.v.x *= k; p.v.y *= k; p.v.z *= k; p.p.x += p.v.x * dt; p.p.y += p.v.y * dt; p.p.z += p.v.z * dt; D.set([p.p.x, p.p.y, p.p.z, p.r + p.grow * (1 - (1 - a) ** 2)], n * 4); E.set([...p.col, Math.round(p.k * (1 - a) ** 1.5 * 1000) + Math.min(0.98, p.seed)], n * 4); n++; }
    this.pg.instanceCount = n; this.pA.needsUpdate = this.pB.needsUpdate = n > 0;
  }
  clear() { this.chips = []; this.puffs = []; }
  dispose() { for (const g of [this.cg, this.pg, this.mg]) g.dispose(); for (const m of this.materials) m.dispose(); }
}
