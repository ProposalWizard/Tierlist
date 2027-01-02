/**
 * The lawn: real blades, thousands of them, lit by the same light as everything else.
 *
 * Tufts sit on a grid that never changes (each square's tuft is worked out from its own place), and
 * only the squares the camera can see are filled in: thick curved blades close by, single slivers
 * further off, fewer and wider far away. So any camera, any replay, the same lawn.
 */
import * as T from "three";
import { GARDEN } from "../../../../lib/toss/sets/garden";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import type { Uniforms } from "../../scene/materials";

/** Something the grass does not grow under (x, z, radius). */
export type Stand = [number, number, number];

const hash = (a: number, b: number, k: number) => { let h = (a * 374761393 + b * 668265263 + k * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Slow patches across the lawn, −1..1. */
function patch(x: number, z: number, k: number) { const X = Math.floor(x), Z = Math.floor(z), u = smooth(0, 1, x - X), v = smooth(0, 1, z - Z), h = (i: number, j: number) => hash(X + i, Z + j, k); return ((h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v) * 2 - 1; }

interface Lod { cell: number; from: number; to: number; blades: number; segs: number; wide: number; spread: number; max: number }
const LODS: Lod[] = [
  { cell: 0.056, from: 0, to: 2.7, blades: 24, segs: 3, wide: 0.0021, spread: 0.05, max: 2600 },
  { cell: 0.068, from: 2.7, to: 5.0, blades: 24, segs: 1, wide: 0.0034, spread: 0.062, max: 5200 },
  { cell: 0.108, from: 5.0, to: 14, blades: 24, segs: 1, wide: 0.0068, spread: 0.095, max: 7600 },
];

const VERT = /* glsl */ `
attribute vec4 aBlade, iA, iB; varying vec3 vC; varying float vS; uniform float uSpread;
void main() {
  float t = position.y, c = cos(iA.z), s = sin(iA.z); vec2 o = vec2(aBlade.x * c - aBlade.y * s, aBlade.x * s + aBlade.y * c) * uSpread, root = iA.xy + o;
  float a = aBlade.z + iA.z, h = iA.w * aBlade.w, r = fract(aBlade.z * 3.71 + iA.z * 1.37); vec2 dir = vec2(cos(a), sin(a));
  vec2 bend = dir * iB.y * (.3 + .9 * r) + vec2(0., iB.z * .34);
  bend += vec2(.10, .06) * (sin(uTime * 1.6 + root.x * 2.1 + root.y * 1.3) * .6 + sin(uTime * 3.3 + root.x * 6.3 - root.y * 4.7) * .3);
  vec3 p = vec3(root.x, 0., root.y); p.xz += bend * h * t * t; p.y = h * t * (1. - .26 * min(dot(bend, bend), 2.) * t);
  // the ball flattens what it sits on and parts what it passes
  vec2 q = root - uBall.xz; float d = length(q) + 1e-4, low = 1. - smoothstep(uBall.w * 1.02, uBall.w * 1.7, uBall.y), near = (1. - smoothstep(uBall.w * .35, uBall.w * 1.3, d)) * low; p.xz += q / d * near * .05 * t; p.y *= 1. - .82 * near;
  for (int i = 0; i < 6; i++) { vec4 b = uBlock[i]; if (b.z > 0. && b.w < .5) p.y *= mix(.15, 1., smoothstep(b.z * .75, b.z * 1.02, length(root - b.xy))); }
  vec2 e = normalize(uEye.xz - root), ac = vec2(-dir.y, dir.x), ey = vec2(-e.y, e.x); ac = normalize(mix(ac * (dot(ac, ey) < 0. ? -1. : 1.), ey, .6)); p.xz += ac * position.x * iB.w * (.75 + .5 * r) * (1. - .86 * t * t);
  // light
  vec3 v = normalize(uEye - p), n = normalize(vec3(dir.x * .55 + bend.x * -.3, .8, dir.y * .55 - bend.y * .3)), up = vec3(0., 1., 0.);
  float un = under(p), sun = un * sunAt(vec3(root.x, .015, root.y)) * dapple(p) * ballSun(p) * toySun(p + up * .01, up), deep = mix(.12, 1., smoothstep(.05, .9, t));
  vec3 soft = softGround(root) * mix(.16, 1.06, t) * ballSky(p, up) * feet(root) * un;
  float dry = clamp(iB.x, 0., 1.), lush = clamp(-iB.x, 0., 1.), odd = step(.955, fract(r * 17.3 + iA.z));
  vec3 base = mix(vec3(.040, .070, .013), vec3(.088, .150, .028), t); base = mix(base, base * vec3(1.55, 1.12, 1.05), dry * .8); base = mix(base, base * vec3(.66, .86, .78), lush * .8); base = mix(base, vec3(.21, .17, .075), odd * .8 * t); base *= .8 + .42 * r;
  float into = max(dot(-v, uSunDir), 0.), thru = into * into * 1.35 + .12; vec3 hv = normalize(uSunDir + v);
  vec3 col = base * (soft + uSunK * sun * deep * (.75 * max(dot(n, uSunDir), 0.) + .12)) + base * vec3(1.55, 1.28, .55) * uSunK * sun * deep * thru * (.35 + .65 * t) + uSunK * sun * t * t * .022 * pow(max(dot(n, hv), 0.), 14.);
  vC = air(col, p); vS = blurOf(p); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

export class Grass {
  readonly group = new T.Group(); private meshes: T.Mesh[] = []; private geos: T.InstancedBufferGeometry[] = []; private at = new Float64Array(8).fill(1e9);
  /** 1 = all of it; slow phones grow less. */
  density = 1;
  stands: Stand[] = [];
  material: T.ShaderMaterial[] = [];

  constructor(u: Uniforms) {
    for (const l of LODS) {
      const g = new T.InstancedBufferGeometry(), P: number[] = [], B: number[] = [], I: number[] = []; let n = 0;
      for (let b = 0; b < l.blades; b++) {
        const q = b * 2.39996, r = Math.sqrt((b + 0.5) / l.blades), blade = [Math.cos(q) * r, Math.sin(q) * r, hash(b, 7, 1) * 6.283, 0.62 + 0.5 * hash(b, 3, 2)];
        const put = (x: number, t: number) => { P.push(x, t, 0); B.push(...blade); return n++; };
        if (l.segs === 1) { const a = put(-1, 0), c = put(1, 0), d = put(0, 1); I.push(a, c, d); }
        else { const a = put(-1, 0), c = put(1, 0), d = put(-1, 0.52), e = put(1, 0.52), f = put(0, 1); I.push(a, c, e, a, e, d, d, e, f); }
      }
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("aBlade", new T.Float32BufferAttribute(B, 4)); g.setIndex(I);
      for (const k of ["iA", "iB"]) { const a = new T.InstancedBufferAttribute(new Float32Array(l.max * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); }
      g.instanceCount = 0;
      const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...u, uSpread: { value: l.spread } }, vertexShader: "#define BLADE\n" + LIGHT + VERT, fragmentShader: `precision highp float; ${FILM} varying vec3 vC; varying float vS; void main() { vec3 col = vC; float alpha = 1., soft01 = vS; ${OUT} }` }); m.toneMapped = false;
      const o = new T.Mesh(g, m); o.frustumCulled = false; this.geos.push(g); this.meshes.push(o); this.material.push(m); this.group.add(o);
    }
  }

  /** Blades drawn right now (for the budget). */
  get tris() { return this.geos.reduce((s, g, i) => s + g.instanceCount * LODS[i].blades * (LODS[i].segs === 1 ? 1 : 3), 0); }

  /** Fill in what this camera sees. Cheap to call every frame: does nothing until the camera has really moved. */
  fill(cam: T.PerspectiveCamera, force = false) {
    const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14]; let fx = -e[8], fz = -e[10]; const now = [x, y, z, fx, fz, cam.fov, cam.aspect, this.density]; let far = force;
    for (let i = 0; i < 8; i++) if (Math.abs(now[i] - this.at[i]) > (i < 3 ? 0.12 : i < 5 ? 0.03 : 0.02)) far = true; if (!far) return; this.at.set(now);
    const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl; const rx = -fz, rz = fx, half = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect / Math.max(0.35, fl) + 0.03;
    const [lx0, lx1] = GARDEN.lawn.x, [lz0, lz1] = GARDEN.lawn.z, S = GARDEN.shed, TR = GARDEN.tree.at, beds = GARDEN.beds;
        LODS.forEach((l, li) => {
      const thin = li ? this.density : Math.pow(this.density, 0.3), fat = Math.pow(thin, -0.62); /* fewer blades, each a little wider: the same lawn. At your feet nearly all of them stay */
      const cell = l.cell / Math.sqrt(thin), A = this.geos[li].getAttribute("iA") as T.InstancedBufferAttribute, B = this.geos[li].getAttribute("iB") as T.InstancedBufferAttribute, a = A.array as Float32Array, b = B.array as Float32Array; let n = 0;
      // corners of what is seen at this distance
      const c: [number, number][] = []; for (const d of [Math.max(0, l.from - 0.4), l.to + 0.4]) for (const s of [-1, 0, 1]) c.push([x + fx * d + rx * s * (half * d + 0.3), z + fz * d + rz * s * (half * d + 0.3)]);
      const X0 = Math.max(lx0, Math.min(...c.map((q) => q[0]))), X1 = Math.min(lx1, Math.max(...c.map((q) => q[0]))), Z0 = Math.max(lz0, Math.min(...c.map((q) => q[1]))), Z1 = Math.min(lz1 - 0.07, Math.max(...c.map((q) => q[1])));
      for (let i = Math.floor(X0 / cell); i <= Math.floor(X1 / cell) && n < l.max; i++) for (let j = Math.floor(Z0 / cell); j <= Math.floor(Z1 / cell) && n < l.max; j++) {
        const h1 = hash(i, j, li + 1), h2 = hash(i, j, li + 11), px = (i + h1) * cell, pz = (j + h2) * cell; if (px < lx0 + 0.05 || px > lx1 - 0.05 || pz > lz1 - 0.09 || pz < lz0 + 0.05) continue;
        const dx = px - x, dz = pz - z, ahead = dx * fx + dz * fz, side = Math.abs(dx * rx + dz * rz); if (ahead < 0.1 || side > half * ahead + 0.16) continue;
        const d = Math.hypot(dx, dz) + (hash(i, j, 31) - 0.5) * 0.5; if (d < l.from || d >= l.to) continue;
        let edge = Math.min(lx1 - 0.04 - px, 9), out = false;
        for (const q of beds) if (px > q.x[0] && px < q.x[1] + 0.02 && pz > q.z[0] && pz < q.z[1] + 0.02) out = true;
        for (const q of beds) { const ex = Math.max(q.x[0] - px, px - q.x[1]), ez = Math.max(q.z[0] - pz, pz - q.z[1]); edge = Math.min(edge, Math.max(ex, ez) - 0.03); }
        const sx = Math.max(S.x[0] - px, px - S.x[1]), sz = Math.max(S.z[0] - pz, pz - S.z[1]), sd = Math.max(sx, sz); if (sd < 0.04) out = true; edge = Math.min(edge, sd - 0.05);
        const td = Math.hypot(px - TR[0], pz - TR[1]) - GARDEN.tree.r * 1.5; if (td < 0) out = true; edge = Math.min(edge, td);
        for (const s of this.stands) if (Math.hypot(px - s[0], pz - s[1]) < s[2]) out = true;
        if (out) continue;
        const wild = 1 - smooth(0.02, 0.2, edge), p1 = patch(px * 0.8, pz * 0.8, 1) * 0.6 + patch(px * 2.7, pz * 2.7, 2) * 0.4, p2 = patch(px * 1.9 + 9, pz * 1.9, 3), stripe = Math.sin((px + 0.1) * (Math.PI / 0.54)) > 0 ? 1 : -1, k = n * 4;
        a[k] = px; a[k + 1] = pz; a[k + 2] = hash(i, j, 41) * 6.283; a[k + 3] = (0.034 + 0.012 * p2 + 0.012 * hash(i, j, 43)) * (1 + wild * (0.6 + 1.5 * hash(i, j, 44)));
        b[k] = p1 + stripe * 0.16; b[k + 1] = 0.5 + 0.35 * hash(i, j, 45) + wild * 0.25; b[k + 2] = stripe * (1 - wild); b[k + 3] = l.wide * fat * (1 + (li === 2 ? Math.max(0, d - 5) * 0.09 : 0)); n++;
      }
      A.needsUpdate = true; B.needsUpdate = true; this.geos[li].instanceCount = n;
    });
  }
  dispose() { for (const g of this.geos) g.dispose(); for (const m of this.material) m.dispose(); }
}
