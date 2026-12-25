/** The aim dots, the faint ghost of your last kick, and the power ring that hugs the ball. */
import * as T from "three";
import { FILM, LIGHT } from "./glsl";
import type { Uniforms } from "./materials";

const KEEP = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;
const END = "\n#ifdef DIRECT\n  gl_FragColor = vec4(film(col), alpha);\n#else\n  gl_FragColor = vec4(col, alpha);\n#endif\n";
type P = { x: number; y: number; z: number };

class Dots {
  readonly mesh: T.Mesh; private a: T.InstancedBufferAttribute; private g = new T.InstancedBufferGeometry(); readonly m: T.ShaderMaterial;
  constructor(u: Uniforms, private max: number, frag: string) {
    this.g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.a.setUsage(T.DynamicDrawUsage); this.g.setAttribute("iP", this.a); this.g.instanceCount = 0;
    this.m = new T.ShaderMaterial({ ...KEEP, uniforms: { ...u, uShow: { value: 1 } }, vertexShader: `attribute vec4 iP; varying vec2 q; varying float vK; void main() { q = position.xy; vK = fract(iP.w); vec4 c = viewMatrix * vec4(iP.xyz, 1.); float r = floor(iP.w) * .001; r = max(r, -c.z * .0022); c.xy += position.xy * r * 1.6; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying float vK; uniform float uShow; void main() { float d = length(q) * 1.6; ${frag} if (alpha < .004) discard; ${END} }` });
    this.m.toneMapped = false; this.mesh = new T.Mesh(this.g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  /** Each point: where, radius in millimetres (whole) and how strong (0..1). */
  set(pts: P[], size: (i: number) => number, strength: (i: number) => number) { const n = Math.min(this.max, pts.length), a = this.a.array as Float32Array; for (let i = 0; i < n; i++) { a[i * 4] = pts[i].x; a[i * 4 + 1] = pts[i].y; a[i * 4 + 2] = pts[i].z; a[i * 4 + 3] = Math.round(size(i)) + Math.min(0.99, Math.max(0, strength(i))); } this.g.instanceCount = n; this.a.needsUpdate = true; }
  dispose() { this.g.dispose(); this.m.dispose(); }
}

export class Guide {
  readonly group = new T.Group(); private aim: Dots; private ghost: Dots; private ring: T.Mesh; private rm: T.ShaderMaterial;
  constructor(u: Uniforms) {
    // a white dot with a soft dark edge: it reads on grass, on brick and against the sky
    this.aim = new Dots(u, 40, `float core = 1. - smoothstep(.86, 1., d), edge = 1. - smoothstep(.95, 1.6, d); vec3 col = mix(vec3(.02, .015, .01), vec3(2.6, 2.45, 2.15), core); float alpha = max(core, edge * .28) * vK * uShow;`);
    this.ghost = new Dots(u, 220, `float core = 1. - smoothstep(.6, 1., d); vec3 col = vec3(1.7, 1.55, 1.25); float alpha = core * vK * uShow;`);
    this.rm = new T.ShaderMaterial({ ...KEEP, uniforms: { ...u, uK: { value: 0 }, uShow: { value: 0 }, uAt: { value: new T.Vector3() }, uR: { value: 0.11 } }, vertexShader: `uniform vec3 uAt; uniform float uR; varying vec2 q; void main() { q = position.xy * 1.75; vec4 c = viewMatrix * vec4(uAt, 1.); c.z -= uR; c.xy += q * uR * (1. + uR / max(.2, -c.z)); gl_Position = projectionMatrix * c; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; uniform float uK, uShow; void main() { float d = length(q), a = (atan(q.x, q.y) + 2.25) / 4.5; /* fills left to right over the top */ if (a < 0. || a > 1.) discard; float w = fwidth(d) * 1.2, band = smoothstep(1.27 - w, 1.27 + w, d) * (1. - smoothstep(1.40 - w, 1.40 + w, d)), on = 1. - smoothstep(uK - .006, uK + .006, a); vec3 col = mix(vec3(2.5, 2.35, 2.), vec3(3.4, 1.15, .22), smoothstep(.45, 1., uK)); float alpha = band * mix(.16, .96, on) * uShow; if (alpha < .004) discard; ${END} }` });
    this.rm.toneMapped = false; this.ring = new T.Mesh(new T.PlaneGeometry(2, 2), this.rm); this.ring.frustumCulled = false; this.ring.renderOrder = 7; this.group.add(this.ghost.mesh, this.aim.mesh, this.ring); this.hide();
  }
  get materials() { return [this.aim.m, this.ghost.m, this.rm]; }
  /** The first part of the flight. */
  show(pts: P[], power: number, at: P, r: number) {
    this.aim.set(pts, (i) => 25 - (i / pts.length) * 12, (i) => 0.99 * (1 - (i / pts.length) ** 2.2 * 0.75)); this.aim.mesh.visible = true;
    (this.rm.uniforms.uAt.value as T.Vector3).set(at.x, at.y, at.z); this.rm.uniforms.uR.value = r; this.rm.uniforms.uK.value = power; this.rm.uniforms.uShow.value = 1; this.ring.visible = true;
  }
  hide() { this.aim.mesh.visible = false; this.ring.visible = false; }
  /** Your last kick. */
  last(pts: P[] | null, strength = 1) { if (!pts) { this.ghost.mesh.visible = false; return; } this.ghost.set(pts, () => 9, (i) => 0.5 * (1 - (i / pts.length) * 0.55)); this.ghost.mesh.visible = true; this.ghost.m.uniforms.uShow.value = strength; }
  set ghostShow(k: number) { this.ghost.m.uniforms.uShow.value = k; this.ghost.mesh.visible = k > 0.01 && (this.ghost.mesh.geometry as T.InstancedBufferGeometry).instanceCount > 0; }
  dispose() { this.aim.dispose(); this.ghost.dispose(); this.ring.geometry.dispose(); this.rm.dispose(); }
}
