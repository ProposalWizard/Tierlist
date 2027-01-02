/**
 * The two kids: you (from behind, mostly) and Deano from next door. One body and a few captured moves,
 * lit by the street's own evening like everything else in it. What they do is decided in lib/toss/dash/race.ts;
 * here they are only stood in the right place, in the right pose.
 */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { withMeshopt } from "../../../lib/star/three3d/meshopt";
import type { Kid } from "../../../lib/toss/dash/race";
import { asset } from "../asset";
import { FILM, LIGHT, OUT } from "../scene/glsl";
import type { Uniforms } from "../scene/materials";
import { picture } from "../scene/stage";

interface Clip { secs: number; frames: number; d: string; q: Int16Array }
interface Pack { bones: string[]; clips: Record<string, Clip> }
export interface Files { body: T.Object3D; hair: Record<string, T.BufferGeometry>; pack: Pack; skin: T.Texture; mask: T.Texture; cat: Record<string, T.BufferGeometry> }
export interface Style { shirt: [number, number, number]; stripe: [number, number, number]; shorts: [number, number, number]; hair: [number, number, number]; skin: [number, number, number]; cut: "curly" | "crew"; /** a number on the back, or hoops round the shirt */ hoops: number }
const DIR = "/mind-the-window/street/";

/** Everything the run needs beyond the street itself: fetched once, and only when it is needed. */
let got: Promise<Files> | null = null;
export function fetchKids(): Promise<Files> {
  return (got ??= (async () => {
    const loader = await withMeshopt(new GLTFLoader()), glb = (n: string) => loader.loadAsync(asset(DIR + n)), geo = (o: T.Object3D) => { let g: T.BufferGeometry | null = null; o.traverse((m) => { if ((m as T.Mesh).isMesh) g ??= (m as T.Mesh).geometry; }); return g!; };
    const [kid, curly, crew, cat, pack] = await Promise.all([glb("kid.glb"), glb("hair-curly.glb"), glb("hair-crew.glb"), glb("cat.glb"), fetch(asset(`${DIR}kids.json`)).then((r) => r.json() as Promise<Pack>)]);
    for (const c of Object.values(pack.clips)) { const s = atob(c.d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); c.q = new Int16Array(b.buffer); }
    let m: T.MeshStandardMaterial | null = null; kid.scene.traverse((o) => { if ((o as T.Mesh).isMesh) m = (o as T.Mesh).material as T.MeshStandardMaterial; }); const cats: Record<string, T.BufferGeometry> = {}; cat.scene.traverse((o) => { if ((o as T.Mesh).isMesh) cats[/leap/.test(o.name) ? "leap" : "sit"] = (o as T.Mesh).geometry; });
    return { body: kid.scene, hair: { curly: geo(curly.scene), crew: geo(crew.scene) }, pack, skin: m!.map!, mask: m!.aoMap!, cat: cats };
  })().catch((e) => { got = null; throw e; }));
}
void picture;

const SURF = (body: boolean) => `${LIGHT}${FILM}
varying vec3 vP, vN; varying vec2 vU; varying vec3 vR; uniform vec3 uShirt, uStripe, uShorts, uHair, uSkin; uniform float uHoops; uniform sampler2D tSkin, tMask;
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP), alb; float rough = .72, wrap = .25;
  ${body ? `vec3 pic = texture2D(tSkin, vU).rgb, m = texture2D(tMask, vU).rgb; float y = vR.y, cloth = smoothstep(.35, .65, m.r), g = luma(pic) / .36;
  vec3 shirt = mix(uShirt, uStripe, uHoops * step(.5, fract(y * 7.2 + .1)) * step(.80, y)), shorts = uShorts;
  shirt = mix(shirt, uStripe, smoothstep(.006, .0, abs(y - .775)) * .0);
  vec3 wear = y > .735 ? shirt : y > .43 ? mix(shorts, uStripe, step(.125, abs(vR.x)) * .0) : y > .115 ? (y > .36 ? pic * 0. + uSkin * .42 : uStripe) : vec3(.60, .58, .54);
  if (y < .43 && y > .115 && y > .30) cloth *= .0; alb = mix(pic * uSkin * 1.05, wear * clamp(g, .55, 1.25), cloth);
  if (cloth < .5 && y < .43 && y > .30) alb = vec3(.56, .33, .21) * uSkin; if (y <= .30 && y > .115) alb = mix(uStripe, uShirt, step(.265, y)) * clamp(g, .7, 1.1); if (y <= .115 && y > .02) alb = vec3(.55, .54, .52) * clamp(g, .75, 1.1); if (y <= .02) alb = vec3(.05);
  alb = mix(alb, uHair * clamp(luma(pic) / .07, .5, .95), smoothstep(.4, .7, m.b) * step(1.2, y));
  float in_ = mix(1., .62, smoothstep(.11, .02, abs(vR.x)) * smoothstep(.76, .5, y) * step(.1, y)); rough = mix(.5, .85, cloth);` : `alb = uHair * (.75 + .5 * fract(sin(dot(floor(vR.xz * 260.), vec2(12.9, 78.2))) * 4375.5) * .5); float in_ = 1.; rough = .55;`}
  float sun = sunAt(vP), nl = dot(n, uSunDir); vec3 soft = allRound(n) * here(vP) + lampAt(vP, n) * .95 + uSunK * sun * max(0., (nl + wrap) / (1. + wrap) - max(nl, 0.)) * .55;
  soft += vec3(.10, .085, .10) * skyT() * (.5 + .5 * n.y); // the wet road and the windows send a little back
  vec3 col = lit(alb, rough, n, v, soft * in_ * mix(.55, 1., smoothstep(-.05, .5, vP.y)), sun, .5); float rim = pow(1. - max(dot(n, v), 0.), 3.); col += rim * (uSunK * sun * .22 * smoothstep(-.3, .6, dot(-v, uSunDir)) + skyT() * .035) * (.4 + alb); col = air(col, vP); float soft01 = 0., alpha = 1.; ${OUT} }`;
const VERT = `#include <skinning_pars_vertex>
varying vec3 vP, vN; varying vec2 vU; varying vec3 vR; uniform float uK;
void main() { vU = uv; vR = vec3(position.x, position.y + 1., position.z) * uK; vec3 objectNormal = normal; 
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w = modelMatrix * vec4(transformed, 1.); vP = w.xyz; vN = mat3(modelMatrix) * objectNormal; gl_Position = projectionMatrix * viewMatrix * w; }`;

const Q = new T.Quaternion(), R = new T.Quaternion(), W = new T.Quaternion(), AX = new T.Vector3(1, 0, 0), AZ = new T.Vector3(0, 0, 1), AY = new T.Vector3(0, 1, 0), V = new T.Vector3();
const TALL = 1.525, soft = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };

export class Body {
  readonly group = new T.Group(); readonly mats: T.ShaderMaterial[]; private bones: T.Bone[]; private rest: T.Quaternion[]; private hips: T.Vector3; private now: T.Quaternion[]; private from: T.Quaternion[]; private fade = 1; private was = ""; private shade: T.Mesh; private hipY = 0; private hitAt = 0.9; private strike = 1; private seen = 0;
  constructor(private f: Files, u: Uniforms, s: Style) {
    const own = { uShirt: { value: new T.Vector3(...s.shirt) }, uStripe: { value: new T.Vector3(...s.stripe) }, uShorts: { value: new T.Vector3(...s.shorts) }, uHair: { value: new T.Vector3(...s.hair) }, uSkin: { value: new T.Vector3(...s.skin) }, uHoops: { value: s.hoops }, tSkin: { value: f.skin }, tMask: { value: f.mask } }, mat = (k: number, body: boolean, two = false) => { const m = new T.ShaderMaterial({ uniforms: { ...u, ...own, uK: { value: k } }, vertexShader: VERT, fragmentShader: SURF(body), side: two ? T.DoubleSide : T.FrontSide }); m.toneMapped = false; return m; };
    const o = copyRig(f.body), skin = mat(TALL / 2, true), hair = mat(1, false, true); this.mats = [skin, hair]; let mesh!: T.SkinnedMesh; o.traverse((m) => { if ((m as T.SkinnedMesh).isSkinnedMesh) mesh = m as T.SkinnedMesh; }); mesh.material = skin; mesh.frustumCulled = false; const B = new Map(mesh.skeleton.bones.map((b) => [b.name, b])); this.bones = f.pack.bones.map((n) => B.get(n)!); this.rest = this.bones.map((b) => b.quaternion.clone()); this.now = this.rest.map((q) => q.clone()); this.from = this.rest.map((q) => q.clone()); this.hips = this.bones[0].position.clone();
    this.ends = [0, ...["LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase", "LeftHand", "RightHand"].map((n) => f.pack.bones.indexOf(n)).filter((i) => i > 0)]; o.updateMatrixWorld(true); const head = B.get("Head")!, h = new T.Mesh(f.hair[s.cut], hair); h.frustumCulled = false; h.matrixAutoUpdate = false; h.matrix.copy(head.matrixWorld).invert(); head.add(h); head.scale.setScalar(1.16); /* a big head on a small kid */ this.group.add(o);
    const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dark = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {}, vertexShader: "varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; void main() { float d = length(v); gl_FragColor = vec4(0., 0., 0., .72 * pow(max(1. - d, 0.), 1.4)); }" }); this.shade = new T.Mesh(g, dark); this.shade.userData.name = "tar shade"; this.shade.position.y = 0.012; this.shade.scale.set(0.95, 1, 1.15); this.shade.renderOrder = 2; this.mats.push(dark); this.group.add(this.shade);
    { /* when does the boot meet the ball in the captured kick? where the foot is going forward fastest */ let best = 0, z0 = 0; const c = f.pack.clips.kick, foot = this.bones[f.pack.bones.indexOf("RightFoot")]; for (let i = 0; i <= c.frames; i++) { this.clip("kick", (i / c.frames) * c.secs, 1); this.apply(this.now); o.updateMatrixWorld(true); const z = foot.getWorldPosition(V).z; if (i && z - z0 > best) { best = z - z0; this.strike = (i / c.frames) * c.secs; } z0 = z; } }
  }
  get kickAt() { return this.strike; }
  /** A captured move at a moment, into `now`. `ride`: how much of the up and down to keep. */
  private clip(n: string, t: number, ride: number) {
    const c = this.f.pack.clips[n], x = Math.min(c.frames - 1e-4, Math.max(0, (t / c.secs) * c.frames)), i = Math.floor(x), k = x - i, N = this.bones.length, W_ = N * 4 + 3, q = c.q; for (let b = 0; b < N; b++) { const a = i * W_ + b * 4, e = a + W_; this.now[b].set(q[a], q[a + 1], q[a + 2], q[a + 3]).normalize().slerp(Q.set(q[e], q[e + 1], q[e + 2], q[e + 3]).normalize(), k); }
    const a = i * W_ + N * 4 + 1; this.hipY = ((q[a] + (q[a + W_] - q[a]) * k) / 100 / 100.2) * this.hips.y * ride + this.hips.y * (1 - ride);
  }
  private apply(q: T.Quaternion[]) { this.bones.forEach((b, i) => b.quaternion.copy(q[i])); this.bones[0].position.set(this.hips.x, this.hipY, this.hips.z); }
  /** Turn a limb about one of the kid's own axes. */
  private turn(name: string, axis: T.Vector3, a: number) { const b = this.bones[this.f.pack.bones.indexOf(name)]; W.identity(); for (let p = b.parent; p && p !== this.group; p = p.parent) if ((p as T.Bone).isBone) W.premultiply(p.quaternion); b.quaternion.premultiply(R.copy(W).invert().multiply(Q.setFromAxisAngle(axis, a)).multiply(W)); }
  /** Stand him where the race says, doing what it says. */
  show(k: Kid, x: number, z: number, yaw: number, phase: number, dt: number, t: number, look?: { x: number; y: number; z: number }) {
    const act = k.act; if (act !== this.was) { this.bones.forEach((b, i) => this.from[i].copy(b.quaternion)); this.fade = 0; this.was = act; this.seen = this.hipNow; } this.fade = Math.min(1, this.fade + dt / (act === "sit" ? 0.3 : act === "kick" ? 0.07 : 0.15)); let drop = 0;
    if (act === "run" || act === "trip") this.clip(k.v > 5.2 ? "run" : "dribble", phase * this.f.pack.clips[k.v > 5.2 ? "run" : "dribble"].secs, 1); else if (act === "kick") this.clip("kick", this.strike - 0.03 + k.at * 1.05, 1); else if (act === "fist") this.clip("pump", Math.min(2.15, k.at), 1); else if (act === "sad") this.clip("sad", Math.min(3.4, k.at), 1); else this.clip("idle", (t * 0.9 + (act === "dare" ? 0.7 : 0)) % 2.45, 1); this.apply(this.now);
    if (act === "trip") { const e = Math.sin(Math.min(1, k.at / 0.5) * Math.PI); this.turn("Spine01", AX, 0.55 * e); this.turn("LeftArm", AZ, 0.9 * e); this.turn("RightArm", AZ, -0.9 * e); }
    if (act === "dare") { const s = Math.sin(t * 5.2) * 0.05; drop = 0.07; for (const [n, d] of [["Left", 1], ["Right", -1]] as const) { this.turn(`${n}UpLeg`, AX, -0.30); this.turn(`${n}UpLeg`, AZ, d * (0.44 + s * 0.3)); this.turn(`${n}Leg`, AX, 0.42); this.turn(`${n}Foot`, AX, -0.10); this.turn(`${n}Arm`, AZ, d * (0.75 + s * 2)); this.turn(`${n}ForeArm`, AX, -0.5); } this.turn("Spine01", AX, 0.28 + s); this.turn("Head", AX, -0.12); }
    if (act === "sit") { const e = soft(k.at / 0.34), up = soft((k.at - 1.85) / 0.45), a = e * (1 - up), jolt = Math.exp(-Math.max(0, k.at - 0.34) * 7) * Math.sin(Math.max(0, k.at - 0.34) * 26) * 0.05; drop = a * (this.hips.y / 100 - 0.135) - jolt * a; for (const [n, d] of [["Left", 1], ["Right", -1]] as const) { this.turn(`${n}UpLeg`, AX, -1.22 * a); this.turn(`${n}UpLeg`, AY, d * 0.42 * a); this.turn(`${n}Leg`, AX, 0.12 * a + up * (1 - up) * 2.4); this.turn(`${n}Arm`, AX, 0.75 * a); this.turn(`${n}Arm`, AZ, d * 0.35 * a); } this.turn("Hips", AX, -0.26 * a); this.turn("neck", AX, 0.3 * a); const sh = Math.sin(k.at * 15) * 0.22 * soft((k.at - 0.5) * 4) * soft((1.25 - k.at) * 4); this.turn("Head", AY, sh); }
    if (act === "run") this.turn("Spine01", AX, 0.08); if (look && act !== "sit") { const a = Math.atan2(look.x - x, look.z - z) - yaw, w = Math.atan2(Math.sin(a), Math.cos(a)); this.turn("Head", AY, Math.max(-0.9, Math.min(0.9, w)) * 0.6); }
    this.hipNow = this.hipY - drop * 100; if (this.fade < 1) { const e = soft(this.fade); this.bones.forEach((b, i) => b.quaternion.copy(Q.copy(this.from[i]).slerp(R.copy(b.quaternion), e))); this.hipNow = this.seen + (this.hipNow - this.seen) * e; } this.bones[0].position.y = this.hipNow;
    this.group.position.set(x, 0, z); this.group.rotation.set(0, yaw, 0); this.group.children[0].rotation.z = -k.lean;
    if (act === "sit" || act === "dare" || act === "trip" || this.fade < 1) { /* nothing goes into the road: whatever is lowest rests on it */ this.group.updateMatrixWorld(true); let low = 9; for (const i of this.ends) low = Math.min(low, this.bones[i].getWorldPosition(V).y - (i === 0 ? 0.12 : 0.035)); if (low < 0 || (act === "dare" && this.fade >= 1)) { this.hipNow -= low * 100; this.bones[0].position.y = this.hipNow; } }
  }
  private hipNow = 78.9; private ends: number[];
  /** Where a boot is, in the street. */
  foot(right: boolean, out = new T.Vector3()) { return this.bones[this.f.pack.bones.indexOf(right ? "RightToeBase" : "LeftToeBase")].getWorldPosition(out); }
}

/** Two kids from one file: each needs bones of his own. */
function copyRig(src: T.Object3D): T.Object3D {
  const o = src.clone(true), a: T.Object3D[] = [], b: T.Object3D[] = []; src.traverse((x) => a.push(x)); o.traverse((x) => b.push(x)); const to = new Map(a.map((x, i) => [x, b[i]])); a.forEach((x, i) => { const s = x as T.SkinnedMesh; if (!s.isSkinnedMesh) return; const m = b[i] as T.SkinnedMesh; m.bind(new T.Skeleton(s.skeleton.bones.map((q) => to.get(q) as T.Bone), s.skeleton.boneInverses), s.bindMatrix); }); return o;
}
