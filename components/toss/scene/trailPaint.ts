/** The paint on the ground along the way through a place: fat dashes, and a ring where each level stands. Gold where you have been, chalk where you can go, faint where you cannot yet. */
import * as T from "three";
import { LEAD, TAIL, type Trail } from "../trail";
import { FILM, LIGHT } from "./glsl";
import type { Uniforms } from "./materials";

const KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const END = "\n#ifdef DIRECT\n  gl_FragColor = vec4(film(col), alpha);\n#else\n  gl_FragColor = vec4(squeeze(col), alpha);\n#endif\n";

export class TrailPaint {
  readonly mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  constructor(u: Uniforms, t: Trail) {
    const P: number[] = [], Q: number[] = [], S: number[] = [], w = t.plan.wide, lift = 0.02 + w * 0.12, tri = (a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, q: number[][], s: number, ring: number) => { for (const [v, k] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]] as [T.Vector3, number][]) { P.push(v.x, v.y + lift, v.z); Q.push(q[k][0], q[k][1]); S.push(s, ring); } };
    const side = (s: number) => { const d = t.at(s + 0.03).sub(t.at(s - 0.03)); return new T.Vector3(-d.z, 0, d.x).normalize(); }, per = Math.max(3, Math.round(t.step / (w * 4.2))), R = w * 2.5;
    for (let i = 0; i <= (t.n - 1 + LEAD + TAIL) * per; i++) { const s = -LEAD + (i + 0.5) / per, half = (w * 1.15) / t.step, near = Math.abs(s - Math.round(s)) * t.step; if (s > t.n - 1 + TAIL - 0.1 || (near < R + w * 1.2 && Math.round(s) >= 0 && Math.round(s) < t.n)) continue;
      const a = t.at(s - half), b = t.at(s + half), x = side(s).multiplyScalar(w * 0.5); tri(a.clone().sub(x), a.clone().add(x), b.clone().add(x), b.clone().sub(x), [[-1, -2.3], [1, -2.3], [1, 2.3], [-1, 2.3]], s, 0); }
    for (let k = 0; k < t.n; k++) { const c = t.at(k), o = (x: number, z: number) => new T.Vector3(c.x + x * R * 1.3, c.y, c.z + z * R * 1.3); tri(o(-1, 1), o(1, 1), o(1, -1), o(-1, -1), [[-1, 1], [1, 1], [1, -1], [-1, -1]], k, 1); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("aQ", new T.Float32BufferAttribute(Q, 2)); g.setAttribute("aS", new T.Float32BufferAttribute(S, 2));
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ ...KEEP, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { ...u, uDone: { value: 0 }, uOpen: { value: 0 }, uHere: { value: -9 } }, vertexShader: "attribute vec2 aQ, aS; varying vec2 q, vS; void main() { q = aQ; vS = aS; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
      fragmentShader: `${LIGHT}${FILM} varying vec2 q, vS; uniform float uDone, uOpen, uHere; void main() { float gold = step(vS.x, uDone), open = step(vS.x, uOpen), a;
  if (vS.y < .5) { float d = length(vec2(q.x, max(abs(q.y) - 1.3, 0.))), w = fwidth(d); a = 1. - smoothstep(.94 - w, .94 + w * .3, d); }
  else { float d = length(q) * 1.3, w = fwidth(d), e = abs(vS.x - uHere) < .5 ? .5 + .5 * sin(uTime * 4.) : 0.; a = (1. - smoothstep(.13 - w, .13 + w, abs(d - .84))) + (1. - smoothstep(.72 - w, .72 + w, d)) * mix(.16, .5, gold) + e * .45 * (1. - smoothstep(0., .3, abs(d - 1.02))); }
  vec3 col = mix(vec3(1.5, 1.42, 1.22), vec3(1.75, .95, .12), gold); float alpha = min(a, 1.) * mix(.34, .96, open); if (alpha < .01) discard; ${END} }` })); this.mesh.material.toneMapped = false; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  /** Levels of this place: done up to here, open up to here, and the one you are on. */
  set(done: number, open: number, here: number) { const u = this.mesh.material.uniforms; u.uDone.value = done + 0.01; u.uOpen.value = open + 0.01; u.uHere.value = here; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
