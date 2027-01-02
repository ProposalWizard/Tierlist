/** The paint on the ground along the way through a place: fat dashes, and a ring where each level stands. Gold where you have been, chalk where you can go, faint where you cannot yet. */
import * as T from "three";
import { HATCH, LEAD, TAIL, type Trail } from "../trail";
import { FILM, LIGHT } from "./glsl";
import type { Uniforms } from "./materials";

const KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const END = "\n#ifdef DIRECT\n  gl_FragColor = vec4(film(col), alpha);\n#else\n  gl_FragColor = vec4(squeeze(col), alpha);\n#endif\n";

/** THE LAST LEVEL, set into the ground: a round steel lid with a great gold star on it. Shut, light leaks out of its seams, and the
 * lamps round its rim come on one by one as the stars come in; open, the star is a hole full of light. `q`: 1 is its edge. */
const STAR = /* glsl */ ` varying vec2 q, vS; uniform float uDone, uOpen, uHere, uShare; varying vec3 vW; uniform vec4 uBallAt;
float star(vec2 p, float r) { const vec2 a = vec2(.809017, -.587785), b = vec2(-.809017, -.587785); p.x = abs(p.x); p -= 2. * max(dot(a, p), 0.) * a; p -= 2. * max(dot(b, p), 0.) * b; p.x = abs(p.x); p.y -= r; vec2 c = .42 * vec2(.587785, .809017) - vec2(0., 1.); float h = clamp(dot(p, c) / dot(c, c), 0., r); return length(p - c * h) * sign(p.y * c.x - p.x * c.y); }
vec4 hatch(vec2 p, float open) {
  float d = length(p), w = fwidth(d) * 1.2, an = atan(p.x, p.y), beat = .5 + .5 * sin(uTime * 1.7), warm = mix(.16 + .84 * uShare, 1., open);
  vec3 gold = vec3(1.75, .98, .16), hot = vec3(2.6, 2.1, 1.1);
  // light on the ground round it: slow rays, turning
  float ray = pow(.5 + .5 * sin(an * 9. + uTime * .35), 2.) * .6 + pow(.5 + .5 * sin(an * 5. - uTime * .23), 3.) * .7, out_ = max(d - .98, 0.);
  float halo = exp(-out_ * 3.2) * (.3 + .5 * ray) * (.55 + .25 * beat) * warm * smoothstep(2., 1.45, d);
  vec3 col = gold * 1.15; float a = halo;
  if (d < 1. + w) {
    vec2 n = p / max(d, 1e-3); float lit = dot(n, normalize(vec2(-.6, .8)));
    // the steel: a raised rim, then a dished plate with turned rings in it
    float rim = smoothstep(.8 - w, .8 + w, d), tube = (d - .9) / .1; vec3 steel = mix(vec3(.085, .09, .11) * (1. + .1 * sin(d * 90.)) * (1. - .35 * lit * smoothstep(.3, .8, d)), vec3(.19, .2, .23) * (1. + 1.1 * lit * tube), rim);
    // eighteen lamps in the rim
    float k = an / 6.2831853; k = fract(k + 1.); float i = floor(k * 18.), on = open > .5 ? 1. : step(i + .5, uShare * 18. + .01), la = (i + .5) / 18. * 6.2831853; float ld = length(p - .9 * vec2(sin(la), cos(la)));
    steel = mix(steel, vec3(.05), 1. - smoothstep(.055, .055 + w, ld)); steel = mix(steel, mix(vec3(.12, .11, .1), hot, on), 1. - smoothstep(.042 - w, .042, ld)); steel += gold * on * exp(-ld * 16.) * .7;
    // the star: each arm folded down the middle, like a metal one
    float s = star(p, .74), e = fwidth(s) * 1.2, fold = 6.2831853 / 10., f = mod(an + fold, fold * 2.) - fold, face = sign(f) * .5, tip = an - f; vec2 fn = vec2(sin(tip + face * 1.9), cos(tip + face * 1.9)); float sh = dot(fn, normalize(vec2(-.6, .8)));
    vec3 metal = gold * (.62 + .42 * sh); metal += hot * .5 * pow(max(0., 1. - abs(p.x * .8 - p.y * .5 - (fract(uTime * .16) * 5. - 2.5)) * 5.), 2.); metal *= 1. - .45 * smoothstep(-.05, 0., s);
    float seam = (fold - abs(f)) * d; float leak = (1. - smoothstep(0., .02 + .012 * warm, seam)) * step(s, 0.);
    metal = mix(metal, hot * (.55 + .6 * warm + .25 * beat), leak);
    vec3 hole = mix(hot * 1.25, gold * 1.3, smoothstep(0., .62, d)) * (1. + .22 * ray); metal = mix(metal, hole, open);
    steel = mix(vec3(.02), steel, smoothstep(.0, .035, s)); steel += gold * exp(-max(s, 0.) * 11.) * (.12 + .5 * warm) * (.75 + .25 * beat) * smoothstep(.0, .03, s);
    vec3 lid = mix(metal, steel, smoothstep(-e, e, s)); float in_ = 1. - smoothstep(1. - w, 1. + w * .5, d); col = mix(col, lid, in_); a = mix(a, 1., in_);
  }
  return vec4(col, a);
}
`;

export class TrailPaint {
  readonly mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  constructor(u: Uniforms, t: Trail) {
    const P: number[] = [], Q: number[] = [], S: number[] = [], w = t.wide, lift = 0.02 + w * 0.12, tri = (a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, q: number[][], s: number, ring: number) => { for (const [v, k] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]] as [T.Vector3, number][]) { P.push(v.x, v.y + lift, v.z); Q.push(q[k][0], q[k][1]); S.push(s, ring); } };
    const side = (s: number) => { const d = t.at(s + 0.03).sub(t.at(s - 0.03)); return new T.Vector3(-d.z, 0, d.x).normalize(); }, R = w * 2.5;
    // short dashes, the same gap all the way, clear of the rings: walk along it by the metre
    let gone = 0; for (let s = -LEAD, was = t.at(s); s < t.n - 1 + TAIL - 0.1; s += 0.01) { const c = t.at(s); gone += c.distanceTo(was); was = c; if (gone < w * 2.6) continue; gone = 0; const k = Math.round(s); if (k >= 0 && k < t.n && c.distanceTo(t.at(k)) < (k === t.n - 1 ? HATCH * (s > k ? 1.9 : 1.12) * t.step : R + w * 1.1)) continue;
      const x = side(s), along = new T.Vector3(x.z, 0, -x.x).multiplyScalar(w * 0.68); x.multiplyScalar(w * 0.5); const a = c.clone().sub(along), b = c.clone().add(along); tri(a.clone().sub(x), a.clone().add(x), b.clone().add(x), b.clone().sub(x), [[-1, -1.36], [1, -1.36], [1, 1.36], [-1, 1.36]], s, 0); }
    for (let k = 0; k < t.n - 1; k++) { const c = t.at(k), o = (x: number, z: number) => new T.Vector3(c.x + x * R * 1.3, c.y, c.z + z * R * 1.3); tri(o(-1, 1), o(1, 1), o(1, -1), o(-1, -1), [[-1, 1], [1, 1], [1, -1], [-1, -1]], k, 1); }
    { const c = t.at(t.n - 1), r = HATCH * t.step * 2, o = (x: number, z: number) => new T.Vector3(c.x + x * r, c.y, c.z + z * r); tri(o(-1, 1), o(1, 1), o(1, -1), o(-1, -1), [[-2, -2], [2, -2], [2, 2], [-2, 2]], t.n - 1, 2); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("aQ", new T.Float32BufferAttribute(Q, 2)); g.setAttribute("aS", new T.Float32BufferAttribute(S, 2));
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ ...KEEP, side: T.DoubleSide, depthTest: false, /* it lies over everything: a tree or a bus never hides the way */ uniforms: { ...u, uDone: { value: 0 }, uOpen: { value: 0 }, uHere: { value: -9 }, uShare: { value: 0 }, uBallAt: { value: new T.Vector4(0, -99, 0, 0.1) } }, vertexShader: "attribute vec2 aQ, aS; varying vec2 q, vS; varying vec3 vW; void main() { q = aQ; vS = aS; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
      fragmentShader: `${LIGHT}${FILM}${STAR} void main() {
  /* the ball stands on the paint: nothing of it shows through */ vec3 ry = normalize(vW - uEye), tb = uBallAt.xyz - uEye; float off = length(tb - ry * dot(tb, ry)) / uBallAt.w, hid = smoothstep(.97, 1.01, off); if (hid < .01) discard;
  if (vS.y > 1.5) { vec4 h = hatch(q, uOpen > vS.x ? 1. : 0.); vec3 col = h.rgb; float alpha = h.a * hid; if (alpha < .01) discard; ${END} return; } float gold = step(vS.x, uDone), open = step(vS.x, uOpen), a;
  if (vS.y < .5) { float d = length(vec2(q.x, max(abs(q.y) - .36, 0.))), w = fwidth(d); a = 1. - smoothstep(.94 - w, .94 + w * .3, d); }
  else { float d = length(q) * 1.3, w = fwidth(d), e = abs(vS.x - uHere) < .5 ? .5 + .5 * sin(uTime * 4.) : 0.; a = (1. - smoothstep(.13 - w, .13 + w, abs(d - .84))) + (1. - smoothstep(.72 - w, .72 + w, d)) * mix(.16, .5, gold) + e * .45 * (1. - smoothstep(0., .3, abs(d - 1.02))); }
  vec3 col = mix(vec3(1.5, 1.42, 1.22), vec3(1.75, .95, .12), gold); float alpha = min(a, 1.) * mix(.34, .96, open) * hid; if (alpha < .01) discard; ${END} }` })); this.mesh.material.toneMapped = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  /** Levels of this place: done up to here, open up to here, and the one you are on. */
  set(done: number, open: number, here: number, share: number) { const u = this.mesh.material.uniforms; u.uDone.value = done + 0.01; u.uOpen.value = open + 0.01; u.uHere.value = here; u.uShare.value = share; }
  /** Where the ball is, and how big. */
  ball(p: T.Vector3, r: number) { (this.mesh.material.uniforms.uBallAt.value as T.Vector4).set(p.x, p.y, p.z, r); }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
