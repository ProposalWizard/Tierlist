/** The back room of the clubhouse: an oak table, what lies on it, the chair across from you and the room behind, all with their light baked in (tools/footballchess/room.py).
 *  The room is one picture taken from over the table, laid on the walls and the floor. 1 square of the board = .2 m. */
import * as THREE from "three";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { asset } from "@/lib/gameAsset";
import type { Guest, Mood } from "./guest";
import { footprint } from "./wood";
export type { Mood } from "./guest";
const M = 5, EDGE = -1.36, clamp = (t: number) => Math.max(0, Math.min(1, t)), mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class Room3D {
  readonly group = new THREE.Group(); private back = new THREE.Group(); private chair: THREE.Object3D | null = null; private guest: Guest | null = null; private cup: THREE.Group; mood: Mood = "calm"; private dims = new THREE.Group(); private m = new THREE.Matrix4(); private m2 = new THREE.Matrix4();
  private u = { uT: { value: 0 }, uMap: { value: null as THREE.Texture | null }, uNear: { value: 0 }, uGoal: { value: 0 } }; private lit: THREE.MeshBasicMaterial | null = null; private glow = 0; private want = 0;
  constructor() {
    // the walls, the floor and the ceiling: every point looks up its own direction in the picture
    const X = 3.3, Y0 = -0.8, Y1 = 1.95, Z1 = 3.6, zs = [Z1, 1, -1.5, -1.8, -2.4, -3.5], p: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], b = zs[i + 1]; quad([-X, Y0, a], [X, Y0, a], [X, Y0, b], [-X, Y0, b]); quad([-X, Y1, b], [X, Y1, b], [X, Y1, a], [-X, Y1, a]); quad([-X, Y0, a], [-X, Y0, b], [-X, Y1, b], [-X, Y1, a]); quad([X, Y0, b], [X, Y0, a], [X, Y1, a], [X, Y1, b]); } quad([-X, Y0, -3.5], [X, Y0, -3.5], [X, Y1, -3.5], [-X, Y1, -3.5]);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); const mat = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.FrontSide,
      vertexShader: "varying vec3 vQ; uniform float uNear; void main(){ vQ = position; vec3 p = position; float z = p.z; if (z < -1.5) p.z = -1.5 + (z + 1.5) * mix(1., .30, uNear); gl_Position = projectionMatrix * modelViewMatrix * vec4(p * 5., 1.); }",
      fragmentShader: `varying vec3 vQ; uniform sampler2D uMap; uniform float uT, uGoal, uNear; void main(){ vec3 d = normalize(vQ - vec3(0., 1., 1.)); float lo = atan(d.x, -d.z), la = asin(d.y); vec2 uv = vec2((lo + 1.91986) / 3.83972, (la + 1.308997) / 2.007129); vec3 c = texture2D(uMap, clamp(uv, .001, .999)).rgb;
        float f = .5 + .25 * sin(uT * 9.) + .15 * sin(uT * 23. + 1.) + .1 * sin(uT * 41.); vec2 s = vec2(lo, la) - vec2(-.86, -.36); c *= 1. + (f - .5) * .30 * exp(-dot(s, s) * 5.); // the stove
        vec2 w = vec2(lo + .365, la - .0) / vec2(.24, .24); c *= 1. + uGoal * .8 * smoothstep(1.4, .6, max(abs(w.x), abs(w.y))); // somebody scores across the road too
        c *= 1. + uGoal * .12 + uNear * .55; gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
      }`.replace("#include <colorspace_fragment>", "\n#include <colorspace_fragment>\n") }); const q = new THREE.Mesh(g, mat); q.frustumCulled = false; this.back.add(q); this.back.matrixAutoUpdate = false; this.group.add(this.back);
    const sm = new THREE.MeshBasicMaterial({ map: footprint(), color: "#000000", transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }); for (let i = 0; i < 2; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.3).rotateX(-Math.PI / 2), sm); d.position.set(0, 0.004, 0.24); this.dims.add(d); } this.back.add(this.dims);
    // the cup: in his place when nobody sits there
    const gold = new THREE.MeshStandardMaterial({ color: "#eab445", metalness: 0.95, roughness: 0.2 }), cup = (this.cup = new THREE.Group()), bowl: [number, number][] = [[0, 0.5], [0.12, 0.5], [0.1, 0.62], [0.07, 0.74], [0.13, 0.84], [0.34, 1.0], [0.46, 1.25], [0.5, 1.62], [0.53, 1.66], [0.49, 1.68], [0.44, 1.3], [0.3, 1.08], [0, 1.0]], foot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.34, 28), new THREE.MeshStandardMaterial({ color: "#2a1408", roughness: 0.3 })); foot.position.y = 0.17; const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.18, 28), gold); rim.position.y = 0.43; cup.add(foot, rim, new THREE.Mesh(new THREE.LatheGeometry(bowl.map(([r, y]) => new THREE.Vector2(r, y)), 40), gold)); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 10, 28, 3.9), gold); h.position.set(s * 0.5, 1.33, 0); h.rotation.z = s > 0 ? -1.95 : 1.19; cup.add(h); } cup.scale.setScalar(0.27); this.back.add(cup);
  }
  async load(loader: GLTFLoader, near: THREE.Texture): Promise<void> {
    near.flipY = false; const lit = (this.lit = new THREE.MeshBasicMaterial({ map: near, toneMapped: false })), [t, far] = await Promise.all([loader.loadAsync(asset("/footballchess/table.glb")), new THREE.TextureLoader().loadAsync(asset("/footballchess/room.webp"))]); far.colorSpace = THREE.SRGBColorSpace; far.generateMipmaps = false; far.minFilter = THREE.LinearFilter; this.u.uMap.value = far;
    const parts: THREE.Mesh[] = []; t.scene.updateMatrixWorld(true); t.scene.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); }); for (const o of parts) { const mw = o.matrixWorld.clone(); o.removeFromParent(); o.material = lit; const g = new THREE.Group(); o.matrix.copy(mw); o.matrix.decompose(o.position, o.quaternion, o.scale); g.add(o); g.scale.setScalar(M); if (o.name.startsWith("chair")) { this.chair = g; this.back.add(g); } else this.group.add(g); }
  }
  /** who sits there, or (null) the cup */
  invite(g: Guest | null) { if (this.guest) this.back.remove(this.guest.root); this.guest = g; if (g) { g.root.scale.setScalar(M * 0.98); this.back.add(g.root); g.feel("calm"); } this.cup.visible = !g; this.mood = "calm"; this.seats(); }
  private seats() { const z = (EDGE - 0.205) * M; this.guest?.root.position.set(0, -0.24, z); this.cup.scale.setScalar(1.35); this.cup.position.set(0, -0.24, (EDGE + 0.17) * M); this.dims.position.set(0, -0.24, z); this.dims.scale.setScalar(M); this.dims.visible = !!this.guest; const two = (this.guest?.many ?? 1) > 1; this.dims.children.forEach((d, i) => { d.position.x = two ? (i ? 0.27 : -0.27) : 0; d.visible = two || !i; }); }
  feel(m: Mood) { this.mood = m; this.guest?.feel(m); }
  /** which way you look from. `high` (0 to 1) = from above: then the far side comes close and leans back, so that you see his face and the wall behind him. */
  look(yaw: number, front: number, high: number) { const turn = (front > 0 ? 0 : Math.PI), side = Math.sin(yaw - turn), k = 0.44 * high * (1 - Math.abs(side)), s = mix(1, 0.455, high), q = this.back.matrix; this.group.rotation.y = turn; this.u.uNear.value = high; q.makeTranslation(0, -0.24, EDGE * M).multiply(this.m.set(1, 0, 0, 0, 0, 1, 0, 0, 0, -k, 1, 0, 0, 0, 0, 1)).multiply(this.m.makeScale(s, s, s)).multiply(this.m2.makeTranslation(0, 0.24, -EDGE * M)); this.back.matrixWorldNeedsUpdate = true; if (this.guest) { this.guest.root.rotation.set(-0.10 * high, side * 0.5, 0); this.guest.up = 0.46 * high; } }
  /** the crowd of the big game across the road: heard, not seen */
  noise(pale: number, red: number) { void pale; void red; }
  shock(k: number) { this.glow = Math.min(1, this.glow + k * 0.5); }
  goal(on: boolean) { this.want = on ? 1 : 0; }
  get sitter() { return this.guest; }
  tick(dt: number) { this.u.uT.value += dt; const g = (this.glow += (this.want - this.glow) * (1 - Math.exp(-dt * (this.want ? 9 : 2)))); this.u.uGoal.value = g * (0.8 + 0.2 * Math.sin(this.u.uT.value * 17)); if (this.lit) this.lit.color.setScalar(1 + g * 0.1); if (this.guest) { this.guest.glow = 1.1 + g * 0.08; this.guest.tick(dt); } else this.cup.rotation.y += dt * 0.35; }
}
