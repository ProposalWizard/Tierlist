/** Down in the street: cars on the move and parked, the light they throw, and the light of the shops on the pavement. */
import * as T from "three";
import S from "../../../../lib/toss/sets/rooftops.json";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import { AV, OFF, seeded, SEA_Z, type Shop, ST, STREET_Y } from "./plan";

type Make = (o: T.ShaderMaterialParameters) => T.ShaderMaterial;
/** Where a car starts, which way it goes (metres a second), where on its way it is, and how long the way is (0 = parked). */
export interface Car { x: number; z: number; dx: number; dz: number; phase: number; way: number; hue: number }
export function cars(): Car[] {
  const out: Car[] = [], rnd = seeded(77), R = Object.values(S.roofs), free = (x: number, z: number) => !R.some((r) => x > r.x[0] - 2.4 && x < r.x[1] + 2.4 && z > r.z[0] - 2.2 && z < r.z[1] + 2.2);
  for (let i = -5; i <= 4; i++) for (let n = 0; n < (i ? 9 : 16); n++) { const s = n % 2 ? 1 : -1, way = i ? 190 : 112, z = i ? 20 : -59; out.push({ x: i * AV + s * 0.9, z: z - (s > 0 ? 0 : way), dx: 0, dz: s * -rnd(5, 9), phase: rnd(0, way), way, hue: rnd() }); }
  for (const j of [-1, 0, 1, 2, 4, 5]) for (let n = 0; n < (j ? 7 : 12); n++) { const s = j % 2 ? -1 : 1, way = 200, sp = j ? rnd(5, 8) : 6; out.push({ x: s > 0 ? -100 : 100, z: OFF - j * ST + 0.82, dx: s * sp, dz: 0, phase: j ? rnd(0, way) : (n + rnd(0.1, 0.8)) * (way / 12), way, hue: rnd() }); }
  for (let j = -1; j <= 5; j++) for (let x = -78; x < 80; x += 5.1) { const a = Math.abs(((x / AV + 100.5) % 1) - 0.5) * AV; if (a < 7 || rnd() < 0.3 || (j === 0 && x > -9.6 && x < -4.6)) continue; out.push({ x, z: OFF - j * ST - 1.05, dx: 1, dz: 0, phase: 0, way: 0, hue: rnd() }); }
  for (let i = -3; i <= 3; i++) for (let z = 12; z > SEA_Z + 12; z -= 5.3) for (const s of [-1, 1]) { const a = Math.abs((((z - OFF) / ST + 100.5) % 1) - 0.5) * ST, x = i * AV + s * 2.6; if (a < 6.4 || rnd() < 0.35 || !free(x, z)) continue; out.push({ x, z, dx: 0, dz: -s, phase: 0, way: 0, hue: rnd() }); }
  return out;
}
const GO = `vec3 along(vec3 p, vec4 b, float way) { return way > .5 ? p + normalize(b.xyz) * mod(b.w + length(b.xyz) * uTime, way) : p; }`;
function shape(): T.BufferGeometry {
  const P: number[] = [], K: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[], k: number) => { for (const p of [a, b, c, a, c, d]) { P.push(...p); K.push(k); } };
  const slab = (q: number[][], w0: number, w1: number, top: number[], side: number) => { const lo = Math.min(...q.map((p) => p[1])), hi = Math.max(...q.map((p) => p[1])), w = (y: number) => w0 + (w1 - w0) * ((y - lo) / (hi - lo)); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; quad([a[0], a[1], -w(a[1])], [a[0], a[1], w(a[1])], [b[0], b[1], w(b[1])], [b[0], b[1], -w(b[1])], top[i]); }); for (const s of [-1, 1]) for (let i = 1; i < q.length - 1; i++) { const t = [q[0], q[i], q[i + 1]].map((p) => [p[0], p[1], s * w(p[1])]); if (s < 0) t.reverse(); for (const p of t) { P.push(...p); K.push(side); } } };
  slab([[-2.02, 0.26], [-2.06, 0.66], [-1.92, 0.86], [1.0, 0.9], [1.9, 0.74], [2.04, 0.5], [1.98, 0.26]], 0.8, 0.78, [0, 0, 0, 0, 0, 0, 2], 0);
  slab([[-1.78, 0.86], [-1.3, 1.33], [0.1, 1.37], [0.95, 0.88]], 0.76, 0.58, [1, 0, 1, 2], 1);
  const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("kind", new T.Float32BufferAttribute(K, 1)); return g;
}
const inst = (g: T.InstancedBufferGeometry, name: string, a: number[], n: number) => g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(a), n));
export function bodies(mat: Make, list: Car[]): T.Mesh {
  const g = shape() as T.InstancedBufferGeometry; inst(g, "iA", list.flatMap((c) => [c.x, STREET_Y, c.z, c.way]), 4); inst(g, "iB", list.flatMap((c) => [c.dx, 0, c.dz, c.phase]), 4); inst(g, "iH", list.map((c) => c.hue), 1); g.instanceCount = list.length;
  const o = new T.Mesh(g, mat({ side: T.DoubleSide, vertexShader: `${LIGHT} attribute float kind, iH; attribute vec4 iA, iB; varying vec3 vP, vL; varying vec2 vK; ${GO} void main() { vec2 d = normalize(iB.xz); vL = position; vP = along(iA.xyz, iB, iA.w) + vec3(d.x * position.x - d.y * position.z, position.y, d.y * position.x + d.x * position.z); vK = vec2(kind, iH); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vL; varying vec2 vK; void main() { vec3 v = normalize(uEye - vP), n = normalize(cross(dFdx(vP), dFdy(vP))); if (dot(n, v) < 0.) n = -n; float h = vK.y;
  vec3 paint = h < .22 ? vec3(.62, .62, .60) : h < .40 ? vec3(.05, .055, .065) : h < .55 ? vec3(.30, .035, .03) : h < .70 ? vec3(.05, .11, .24) : h < .84 ? vec3(.24, .25, .27) : h < .93 ? vec3(.10, .20, .17) : vec3(.55, .36, .06);
  float glass = step(.5, vK.x) * step(vK.x, 1.5), wheel = smoothstep(.36, .32, min(length(vL.xy - vec2(-1.28, .32)), length(vL.xy - vec2(1.26, .32)))); vec3 alb = mix(paint, vec3(.02), max(glass, max(wheel * step(abs(n.y), .5), step(1.5, vK.x))));
  float F = (glass > .5 ? .05 : .03) + .9 * pow(1. - max(dot(n, v), 0.), 5.); vec3 col = alb * (allRound(n) * .7 + vec3(1., .52, .20) * (.10 + .75 * uNight) * .30 * grid(vP) * (.6 + .4 * n.y)) + mirror(reflect(-v, n), .12) * F * .8;
  float soft01 = blurOf(vP) * .8, alpha = 1.; ${OUT} }` })); o.frustumCulled = false; return o;
}
/** Headlight beams lying on the road, and shop windows on the pavement. */
export function beams(mat: Make, keep: T.ShaderMaterialParameters, list: Car[], shops: Shop[]): T.Mesh {
  const g = new T.InstancedBufferGeometry(), go = list.filter((c) => c.way); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, -1, 1, 0, -1, 1, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  inst(g, "iA", [...go.flatMap((c) => [c.x, STREET_Y + 0.04, c.z, c.way]), ...shops.flatMap((s) => [s.x, STREET_Y + 0.05, s.z, 0])], 4); inst(g, "iB", [...go.flatMap((c) => [c.dx, 0, c.dz, c.phase]), ...shops.flatMap((s) => [0, 0, s.dir, 0])], 4); inst(g, "iC", [...go.flatMap(() => [1, 0.86, 0.62]), ...shops.flatMap((s) => s.tone)], 3); g.instanceCount = go.length + shops.length;
  const o = new T.Mesh(g, mat({ ...keep, blendDst: T.OneFactor, side: T.DoubleSide, vertexShader: `${LIGHT} attribute vec4 iA, iB; attribute vec3 iC; varying vec2 q; varying vec4 vC; ${GO} void main() { bool car = iA.w > .5; vec2 d = normalize(iB.xz), s = car ? vec2(8.5, 1.9) : vec2(2.6, 2.1); float x = position.x * s.x + (car ? 1.9 : 0.), z = position.z * s.y; q = position.xz; vec3 p = along(iA.xyz, iB, iA.w) + vec3(d.x * x - d.y * z, 0., d.y * x + d.x * z); vC = vec4(iC, (car ? .75 : -.5 * grid(p)) * (.42 + .58 * uNight)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec4 vC; void main() { float a; if (vC.w > 0.) { float w = .22 + .75 * q.x; vec2 e = (vec2(q.y) + vec2(-.30, .30)) / w; a = (exp(-e.x * e.x * 3.) + exp(-e.y * e.y * 3.)) * exp(-q.x * 2.6) * smoothstep(1., .55, q.x) * smoothstep(1., .75, abs(q.y)); } else a = exp(-q.x * 2.4) * smoothstep(1., .5, q.x) * smoothstep(1., .55, abs(q.y)); float alpha = clamp(abs(vC.w) * a, 0., 1.); if (alpha < .004) discard; vec3 col = vC.rgb;
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
 }` })); o.frustumCulled = false; o.renderOrder = 7; return o;
}
