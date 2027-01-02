/**
 * THE STARS IN THE AIR: two gold stars that hang on the clever way to the target (lib/toss/hang.ts says where).
 * They turn slowly and catch the light, so they read against grass, brick, a sunset and a crowd. The ball takes one by
 * flying through it: it swells, bursts and is gone; miss the target and it is back for the next go.
 * One you already have is only its outline, so what is left to get is what shines.
 */
import * as T from "three";
import { FILM, LIGHT } from "./glsl";
import type { Uniforms } from "./materials";

export interface Hanging { p: { x: number; y: number; z: number }; /** how wide, in metres */ d: number; had: boolean }
const KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const END = "\n#ifdef DIRECT\n  gl_FragColor = vec4(film(col), alpha);\n#else\n  gl_FragColor = vec4(squeeze(col), alpha);\n#endif\n";
const POP = 0.34;

/** A fat five-pointed star, one metre wide, each arm folded along its middle so that it always has a bright side and a dark side. */
function shape() {
  const N = 10, R = 0.5, r = 0.245, deep = 0.17, lip = 0.05, P: number[] = [], K: number[] = [], ring = (k: number, z: number) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2 + Math.PI / 2, q = (i % 2 ? r : R) * k; return new T.Vector3(Math.cos(a) * q, Math.sin(a) * q, z); });
  const tri = (a: T.Vector3, b: T.Vector3, c: T.Vector3, k: number) => { for (const v of [a, b, c]) P.push(v.x, v.y, v.z); K.push(k, k, k); };
  for (const s of [1, -1]) { const top = new T.Vector3(0, 0, deep * s), inn = ring(0.86, lip * s), out = ring(1, lip * 0.35 * s); for (let i = 0; i < N; i++) { const j = (i + 1) % N, [a, b] = s > 0 ? [i, j] : [j, i]; tri(top, inn[a], inn[b], 0); tri(inn[a], out[a], out[b], 1); tri(inn[a], out[b], inn[b], 1); } }
  const f = ring(1, lip * 0.35), b = ring(1, -lip * 0.35); for (let i = 0; i < N; i++) { const j = (i + 1) % N; tri(f[i], b[i], b[j], 1); tri(f[i], b[j], f[j], 1); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("aRim", new T.Float32BufferAttribute(K, 1)); g.computeVertexNormals(); return g;
}

export class Stars {
  readonly group = new T.Group(); private g = shape(); private q = new T.PlaneGeometry(2, 2); private one: { body: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; glow: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; at: Hanging | null; gone: number; past: number }[];
  constructor(u: Uniforms) {
    this.one = [0, 1].map((i) => {
      const own = { uHad: { value: 0 }, uPop: { value: 0 }, uAway: { value: 0 } }, body = new T.Mesh(this.g, new T.ShaderMaterial({ ...KEEP, depthWrite: true, uniforms: { ...u, ...own }, vertexShader: "attribute float aRim; varying vec3 vP, vN; varying float vRim; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vRim = aRim; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; varying float vRim; uniform float uHad, uPop, uAway;
void main() { vec3 n = normalize(vN), v = normalize(uEye - vP), r = reflect(-v, n); float nv = max(dot(n, v), 0.), key = max(dot(n, normalize(v * .6 + vec3(-.5, .75, .1))), 0.), F = pow(1. - nv, 3.), glint = pow(max(dot(r, normalize(v + vec3(-.4, .9, 0.))), 0.), 26.);
  vec3 deep = vec3(.62, .20, .012), gold = vec3(1.35, .68, .07), pale = vec3(2.3, 1.62, .55), col = mix(deep, gold, smoothstep(.05, .55, key)); col = mix(col, pale, smoothstep(.6, .98, key) * .75 + vRim * .5); col += vec3(1.7, 1.35, .7) * glint + vec3(.5, .24, .03) * F; col += uPop * vec3(2.4, 1.8, .9);
  float alpha = (1. - uPop) * mix(1., vRim > .5 ? .62 : .10, uHad); alpha *= 1. - uAway; if (alpha < .004) discard; ${END} }` }));
      const glow = new T.Mesh(this.q, new T.ShaderMaterial({ ...KEEP, uniforms: { ...u, uHad: own.uHad, uPop: own.uPop, uAway: own.uAway, uR: { value: 1 } }, vertexShader: "varying vec2 q; uniform float uR; void main() { q = position.xy; vec4 c = viewMatrix * vec4(modelMatrix[3].xyz, 1.); c.xy += q * uR * 1.5; c.z -= uR * .35; gl_Position = projectionMatrix * c; }",
        fragmentShader: `${LIGHT}${FILM} varying vec2 q; uniform float uHad, uPop, uAway; void main() { float d = length(q) * 1.5, a = atan(q.y, q.x), ray = pow(abs(cos(a * 2.5 + uTime * .25)), 14.) * .5; float halo = exp(-d * d * 3.4), ring = smoothstep(.10, 0., abs(d - .5 - uPop * .55)) * step(.001, uPop); vec3 col = vec3(1.7, .98, .28); float alpha = (halo * (.5 + ray) * (1. - uPop) + ring * (1. - uPop) * .9) * (1. - uHad) * smoothstep(1.5, 1.1, d); alpha *= 1. - uAway; if (alpha < .004) discard; ${END} }` }));
      for (const m of [body, glow]) { m.material.toneMapped = false; m.frustumCulled = false; } glow.renderOrder = 5 + i * 2; body.renderOrder = 6 + i * 2; this.group.add(glow, body); return { body, glow, at: null, gone: -1, past: 0 };
    });
  }
  get materials() { return this.one.flatMap((o) => [o.body.material, o.glow.material]); }
  /** What hangs here now (null = nothing). */
  set(at: (Hanging | null)[]) { this.one.forEach((o, i) => { o.at = at[i] ?? null; o.gone = -1; o.past = 0; }); }
  /** The ball has gone through this one, `t` seconds ago (below 0 = not yet). */
  took(i: number, t: number) { this.one[i].gone = t; }
  /** The ball has gone by this one without touching it (0..1): it fades, out of the way of what happens next. */
  passed(i: number, k: number) { this.one[i].past = k; }
  show(t: number, calm: boolean, on: boolean) {
    this.one.forEach((o, i) => { const a = o.at, pop = o.gone < 0 ? 0 : Math.min(1, o.gone / POP), see = !!a && on && pop < 1 && o.past < 1; o.body.visible = o.glow.visible = see; if (!a || !see) return;
      const bob = calm ? 0 : Math.sin(t * 1.7 + i * 2.1) * 0.045 * a.d, turn = calm ? 0.35 : Math.sin(t * 1.1 + i * 1.7) * 0.75, k = a.d * (1 + 0.3 * (1 - (1 - pop) ** 3)), m = o.body.material.uniforms; m.uHad.value = a.had ? 1 : 0; m.uAway.value = o.past; m.uPop.value = pop; o.glow.material.uniforms.uR.value = a.d * 0.95;
      o.body.position.set(a.p.x, a.p.y + bob, a.p.z); o.body.scale.setScalar(k); o.glow.position.copy(o.body.position); const e = (m.uEye as { value: T.Vector3 }).value; o.body.rotation.set(0, Math.atan2(e.x - a.p.x, e.z - a.p.z) + turn * (1 - pop), 0); });
  }
  dispose() { this.g.dispose(); this.q.dispose(); this.materials.forEach((m) => m.dispose()); }
}
