/** The people who sit across from you (tools/footballchess/guests.py): one skinned body each, his light and colours in one picture.
 *  He has six poses: 0 calm, 1 and 2 his habit, 3 glad, 4 sorry, 5 thinking. This moves him from one to the next, and breathes, blinks and looks about. */
import * as THREE from "three";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { asset } from "@/lib/gameAsset";
export type Mood = "calm" | "think" | "happy" | "sad";
type Beat = [pose: number, hold: number];
interface Who { files: string[]; /** the colour of his eyelids */ lid: string; habit: Beat[]; /** how quick his hands are, in seconds */ quick: number; /** seconds he leaves it alone */ rest: number }
/** the eight regulars, in the order of the ladder */
export const WHO: Who[] = [
  { files: ["ned"], lid: "#d99a78", habit: [[1, 2.2], [2, 1.9]], quick: 0.7, rest: 2.5 },
  { files: ["doreen"], lid: "#d99a78", habit: [[2, 0.35], [1, 1.3], [2, 0.5]], quick: 0.6, rest: 6 },
  { files: ["postman"], lid: "#a06a48", habit: [[1, 1], [2, 0.14], [1, 0.12], [2, 0.14], [1, 0.8]], quick: 0.5, rest: 5 },
  { files: ["clive"], lid: "#c98462", habit: [[1, 0.2], [2, 0.28], [1, 0.2], [2, 0.28], [1, 0.2], [2, 0.7]], quick: 0.34, rest: 5 },
  { files: ["abara"], lid: "#7c4a30", habit: [[1, 0.4], [2, 0.1], [1, 0.1], [2, 0.1], [1, 0.1], [2, 0.1], [1, 1.6]], quick: 0.5, rest: 3.5 },
  { files: ["twina", "twinb"], lid: "#b47e62", habit: [[1, 2.2], [2, 2]], quick: 0.55, rest: 3 },
  { files: ["professor"], lid: "#b98a70", habit: [[1, 0.8], [2, 1.5]], quick: 0.5, rest: 5 },
  { files: ["walter"], lid: "#b27c60", habit: [[1, 0.5], [2, 0.45], [1, 0.4], [2, 0.7]], quick: 0.62, rest: 4 },
];
export const CARDS = ["ned", "doreen", "postman", "clive", "abara", "twins", "professor", "walter"].map((n) => `/footballchess/who/${n}-card.webp`);
const Q = new THREE.Quaternion(), E = new THREE.Euler(), ease = (t: number) => t * t * (3 - 2 * t);

class Body {
  readonly root = new THREE.Group(); private bones: { o: THREE.Object3D; poses: THREE.Quaternion[]; from: THREE.Quaternion; now: THREE.Quaternion }[] = []; private skin: THREE.SkinnedMesh | null = null; private u: { uShut: { value: number }; uLid: { value: THREE.Color }; uGlow: { value: number } }; private at = 0; private t = 1; private d = 1;
  constructor(scene: THREE.Group, clips: THREE.AnimationClip[], pic: THREE.Texture, lids: THREE.Texture, lid: string, x: number) {
    const u = (this.u = { uShut: { value: 0 }, uLid: { value: new THREE.Color(lid) }, uGlow: { value: 1 } }), mat = new THREE.MeshBasicMaterial({ map: pic, toneMapped: false });
    mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u, { uB: { value: lids } }); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uB; uniform float uShut, uGlow; uniform vec3 uLid;").replace("#include <map_fragment>", `#include <map_fragment>
      float li = texture2D(uB, vMapUv).b, cov = smoothstep(-.05, .05, li - (1.04 - uShut * .92)) * smoothstep(.10, .22, li); diffuseColor.rgb = mix(diffuseColor.rgb, uLid * (1. - .45 * smoothstep(.10, .0, li - (1.04 - uShut * .92))), cov); diffuseColor.rgb *= uGlow;`); };
    let sit = 1; scene.traverse((o) => { if (o instanceof THREE.SkinnedMesh) { o.material = mat; o.frustumCulled = false; this.skin = o; } if (typeof o.userData.sit === "number") sit = o.userData.sit; });
    const clip = clips[0], t0 = clip ? Math.min(...clip.tracks.map((t) => t.times[0])) : 0, t1 = clip ? Math.max(...clip.tracks.map((t) => t.times[t.times.length - 1])) : 1;
    for (const t of clip?.tracks ?? []) { if (!t.name.endsWith(".quaternion")) continue; const o = scene.getObjectByName(t.name.slice(0, -11)); if (!o) continue; const f = (t as unknown as { createInterpolant(): THREE.Interpolant }).createInterpolant(), poses = [0, 1, 2, 3, 4, 5].map((i) => { const v = f.evaluate(t0 + ((t1 - t0) * i) / 5) as ArrayLike<number>; return new THREE.Quaternion(v[0], v[1], v[2], v[3]); }); this.bones.push({ o, poses, from: poses[0].clone(), now: poses[0].clone() }); }
    scene.position.set(x, -sit, 0); this.root.add(scene); this.still();
  }
  to(pose: number, secs: number) { if (pose === this.at) return; this.at = pose; this.t = 0; this.d = secs; for (const b of this.bones) b.from.copy(b.now); }
  private still() { for (const b of this.bones) b.o.quaternion.copy(b.now); }
  tick(dt: number, clock: number, look: THREE.Vector2, shut: number, face: number[], glow: number) {
    this.t = Math.min(1, this.t + dt / this.d); const k = ease(this.t), breath = Math.sin(clock * 1.5) * 0.012;
    for (const b of this.bones) { b.now.slerpQuaternions(b.from, b.poses[this.at], k); b.o.quaternion.copy(b.now); const n = b.o.name; if (n === "Spine01") b.o.quaternion.multiply(Q.setFromEuler(E.set(breath, 0, 0))); else if (n === "Head") b.o.quaternion.multiply(Q.setFromEuler(E.set(look.y - breath, look.x, 0))); }
    this.u.uShut.value = shut; this.u.uGlow.value = glow; const m = this.skin?.morphTargetInfluences, d = this.skin?.morphTargetDictionary; if (m && d) ["smile", "sorry", "brows"].forEach((n, i) => { if (d[n] !== undefined) m[d[n]] = face[i]; });
  }
}

export class Guest {
  readonly root = new THREE.Group(); private bodies: Body[] = []; private mood: Mood = "calm"; private clock = Math.random() * 9; private beat = -1; private wait = 1.2; private face = [0, 0, 0]; private look = new THREE.Vector2(); private aim = new THREE.Vector2(); private seen = new THREE.Vector2(); private glance = 1; private blink = 2; private hop = 0; glow = 1.1; /** how far he looks up at you, in radians */ up = 0;
  private constructor(private who: Who) {}
  static async load(i: number, loader: GLTFLoader): Promise<Guest> {
    const w = WHO[i], g = new Guest(w), pic = (f: string, srgb: boolean) => new THREE.TextureLoader().loadAsync(asset(`/footballchess/who/${f}.webp`)).then((t) => { t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
    const all = await Promise.all(w.files.map(async (n) => Promise.all([loader.loadAsync(asset(`/footballchess/who/${n}.glb`)), pic(n, true), pic(`${n}-b`, false)]))); all.forEach(([m, a, b], k) => { const q = new Body(m.scene as unknown as THREE.Group, m.animations, a, b, w.lid, w.files.length > 1 ? (k ? 0.27 : -0.27) : 0); g.bodies.push(q); g.root.add(q.root); }); g.tick(0); return g;
  }
  feel(m: Mood) { if (m === this.mood) return; this.mood = m; this.beat = -1; this.hop = 0; const pose = m === "happy" ? 3 : m === "sad" ? 4 : m === "think" ? 5 : 0; this.bodies.forEach((b, i) => b.to(pose, m === "happy" ? 0.32 + i * 0.1 : 0.7)); this.wait = m === "calm" ? 1.5 : 1e9; }
  tick(dt: number) {
    this.clock += dt; const w = this.who, m = this.mood;
    if ((this.wait -= dt) < 0 && m === "calm") { this.beat++; const b = w.habit[this.beat]; if (b) { this.bodies.forEach((q) => q.to(b[0], this.beat === 0 || b[1] >= 0.3 ? w.quick : Math.min(w.quick, b[1]))); this.wait = (this.beat === 0 || b[1] >= 0.3 ? w.quick : Math.min(w.quick, b[1])) + b[1]; } else { this.beat = -1; this.bodies.forEach((q) => q.to(0, w.quick * 1.3)); this.wait = w.rest * (0.8 + Math.random() * 0.8); } }
    if ((this.glance -= dt) < 0) { this.glance = m === "think" ? 0.9 + Math.random() : 1.5 + Math.random() * 3; this.aim.set((Math.random() - 0.5) * (m === "think" ? 0.34 : 0.22), (m === "think" ? 0.08 : 0) + (Math.random() - 0.4) * 0.1); if (Math.random() < 0.5) this.blink = 0; }
    this.look.lerp(this.aim, 1 - Math.exp(-dt * 5)); if ((this.blink -= dt) < -0.17) this.blink = 1.8 + Math.random() * 3.2; const shut = this.blink < 0 ? 1 - Math.abs(this.blink + 0.085) / 0.085 : 0;
    const to = m === "happy" ? [1, 0, 0.8] : m === "sad" ? [0, 1, 0.3] : m === "think" ? [0, 0.15, -0.3] : [this.beat >= 0 ? 0.25 : 0.1, 0, 0]; for (let i = 0; i < 3; i++) this.face[i] += (to[i] - this.face[i]) * (1 - Math.exp(-dt * 7)); this.hop += dt;
    this.bodies.forEach((b, i) => { b.root.position.y = m === "happy" ? Math.abs(Math.sin(this.hop * 7 + i)) * 0.045 * Math.max(0, 1 - this.hop / 3.5) : 0; b.tick(dt, this.clock + i * 1.3, this.seen.set(this.look.x, this.look.y - this.up), shut, this.face, this.glow); });
  }
  /** the soft dark under his arms, one for each body */
  get many() { return this.bodies.length; }
}
