/** A pale streak behind a ball that is far away, so your eye never loses it. Close by there is none. */
import * as T from "three";
import { BALL_R } from "../../../lib/star/play3d/constants";
import { FILM, LIGHT } from "./glsl";

const N = 14;
export class Streak {
  readonly mesh: T.Mesh; readonly material: T.ShaderMaterial; private pos = new T.BufferAttribute(new Float32Array(N * 6), 3); private a = new T.Vector3(); private b = new T.Vector3(); private s = new T.Vector3();
  constructor(u: Record<string, T.IUniform>) {
    const g = new T.BufferGeometry(), K: number[] = [], I: number[] = []; for (let i = 0; i < N; i++) { K.push(i / (N - 1), -1, i / (N - 1), 1); if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } g.setAttribute("position", this.pos); g.setAttribute("q", new T.Float32BufferAttribute(K, 2)); g.setIndex(I);
    this.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { ...u, uK: { value: 0 } }, vertexShader: "attribute vec2 q; varying vec2 vQ; void main() { vQ = q; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: `${LIGHT}${FILM} varying vec2 vQ; uniform float uK; void main() { float alpha = uK * (1. - vQ.x) * (1. - vQ.x) * (1. - vQ.y * vQ.y); vec3 col = vec3(1.05, 1., .9);
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
}` }); this.mesh = new T.Mesh(g, this.material); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.visible = false;
  }
  /** `at(t)`: where the ball was. `big`: how much bigger it is drawn than it is. */
  show(at: (t: number) => { x: number; y: number; z: number }, now: number, big: number, eye: T.Vector3) {
    const k = Math.min(1, Math.max(0, (big - 1.15) / 0.6)) * Math.min(1, now / 0.3); this.mesh.visible = k > 0.01; if (!this.mesh.visible) return; this.material.uniforms.uK.value = 0.55 * k; const up = (big - 1) * BALL_R, w = BALL_R * big * 0.8, P = this.pos.array as Float32Array;
    for (let i = 0; i < N; i++) { const e = i / (N - 1), t = Math.max(0, now - e * 0.42), p = at(t), q = at(Math.max(0, t - 0.03)); this.a.set(p.x, p.y + up, p.z); this.b.set(p.x - q.x, p.y - q.y, p.z - q.z); this.s.subVectors(eye, this.a).cross(this.b); if (this.s.lengthSq() < 1e-12) this.s.set(0, 0, 0); else this.s.setLength(w * (1 - 0.75 * e)); P.set([this.a.x - this.s.x, this.a.y - this.s.y, this.a.z - this.s.z, this.a.x + this.s.x, this.a.y + this.s.y, this.a.z + this.s.z], i * 6); } this.pos.needsUpdate = true;
  }
  hide() { this.mesh.visible = false; }
}
