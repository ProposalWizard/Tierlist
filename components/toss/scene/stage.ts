/**
 * MIND THE WINDOW: THE STAGE. Loads the garden once, dresses it for a level, and draws one frame
 * from a plain description of where everything is. It knows nothing about rules or thumbs.
 */
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { withMeshopt } from "../../../lib/star/three3d/meshopt";
import LIGHTS from "../../../lib/toss/sets/garden.light.json";
import { BALL_R, type Sim } from "../../../lib/toss/sim";
import type { Level } from "../../../lib/toss/types";
import { asset } from "../asset";
import { BLOCKS } from "./glsl";
import { makeGobo } from "./gobo";
import { Grass } from "./grass";
import { glass, glow, LOOKS, sky, surface, type Uniforms } from "./materials";
import { Post } from "./post";
import { feetOf, type Kit, type Pose, SHADOW_LAYER, type View, viewOf } from "./toys";

/** How good the picture is: 0 = everything, 3 = a slow phone. */
export type Tier = 0 | 1 | 2 | 3;

export interface Shot { at: T.Vector3; look: T.Vector3; fov: number; roll?: number; /** metres: sharp from, sharp to, fully soft */ sharp: [number, number, number] }
export interface Moment {
  shot: Shot;
  ball: { p: { x: number; y: number; z: number }; q: T.Quaternion; /** pressed flatter along d: k = 1 is round */ squash?: { d: { x: number; y: number; z: number }; k: number }; show?: boolean };
  poses: Pose[];
  /** The level's clock and seconds since the kick. */
  t: number; air: number; dt: number;
}

const PIC_SRGB = /_d$/, PICS = ["brick_d", "brick_nr", "wood_d", "wood_nr", "slab_d", "slab_nr", "lawn_d", "soil_d", "soil_nr", "felt_d", "felt_nr", "bark_d", "bark_nr", "props_d", "props_nr", "leaves_d", "ball_d", "ball_nr", "wash_d"];

async function picture(url: string, o: { srgb?: boolean; one?: boolean; wrap?: boolean; mips?: boolean; aniso?: number } = {}): Promise<T.Texture> {
  const old = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) && !("OffscreenCanvas" in globalThis); let src: ImageBitmap | HTMLImageElement;
  if (typeof createImageBitmap === "function" && !old) { const r = await fetch(asset(url)); if (!r.ok) throw new Error(`${url}: ${r.status}`); src = await createImageBitmap(await r.blob()); }
  else { src = new Image(); src.crossOrigin = "anonymous"; src.src = asset(url); await src.decode(); }
  const t = new T.Texture(src as HTMLImageElement); t.flipY = false; t.colorSpace = o.srgb ? T.SRGBColorSpace : T.NoColorSpace; if (o.one) t.format = T.RedFormat;
  t.wrapS = t.wrapT = o.wrap ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.generateMipmaps = o.mips !== false; t.minFilter = o.mips === false ? T.LinearFilter : T.LinearMipmapLinearFilter; t.anisotropy = o.aniso ?? 1; t.needsUpdate = true; return t;
}

export class Stage {
  readonly gl: T.WebGLRenderer; readonly scene = new T.Scene(); readonly cam = new T.PerspectiveCamera(60, 0.46, 0.06, 60); readonly u: Uniforms; readonly post = new Post();
  grass!: Grass; ball!: T.Group; views: View[] = []; private kit!: Kit; private still: { m: T.Mesh; box: T.Box3 }[] = []; private mats: T.ShaderMaterial[] = []; private toys = new T.Group(); private level: Level | null = null;
  private sunCam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30); private map: T.WebGLRenderTarget; private flat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }); private lastPose = ""; tier: Tier = 0; private w = 0; private h = 0; private dpr = 1;
  readonly sunDir = new T.Vector3(...(LIGHTS.sunward as [number, number, number]));

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false }); this.gl.outputColorSpace = T.LinearSRGBColorSpace; this.gl.toneMapping = T.NoToneMapping; this.gl.autoClear = false; this.gl.info.autoReset = false;
    const S = this.sunDir, across = new T.Vector3(0, 1, 0).cross(S).normalize(), along = S.clone().cross(across).normalize(), k = LIGHTS.sunE / Math.PI, sh = LIGHTS.sh.map((c) => new T.Vector3(...(c as [number, number, number])));
    const mid = sh[0].clone().multiplyScalar(0.282095).addScaledVector(sh[1], 0.488603).addScaledVector(sh[6], -0.315392).addScaledVector(sh[8], 0); // straight up
    const depth = new T.DepthTexture(1024, 1024, T.UnsignedIntType); depth.compareFunction = T.LessEqualCompare; depth.minFilter = depth.magFilter = T.LinearFilter; this.map = new T.WebGLRenderTarget(1024, 1024, { depthTexture: depth, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    this.u = {
      uSunDir: { value: S }, uSunK: { value: new T.Vector3(...(LIGHTS.sunCol as [number, number, number])).multiplyScalar(k) }, uEye: { value: new T.Vector3() }, uHaze: { value: new T.Vector3(1.0, 0.70, 0.42) }, uSh: { value: sh }, uAcross: { value: across }, uAlong: { value: along },
      uSheet: { value: null }, uGround: { value: null }, uGobo: { value: makeGobo() }, uPano: { value: null }, uShadow: { value: depth }, uShadowM: { value: new T.Matrix4() }, uShadowOn: { value: 0 }, uShadowSoft: { value: 0.002 }, uBall: { value: new T.Vector4(0, -9, 0, 0) },
      uBlock: { value: Array.from({ length: BLOCKS }, () => new T.Vector4()) }, uSway: { value: new T.Vector4() }, uFocus: { value: new T.Vector4(0.9, 9, 26, 1) }, uTime: { value: 0 }, uMid: { value: mid.x * 0.2126 + mid.y * 0.7152 + mid.z * 0.0722 },
    };
    (this.post.last.sunCol.value as T.Vector3).copy(this.u.uSunK.value); this.scene.add(this.toys);
  }

  /** Fetch and build everything. `step` hears 0..1. */
  async load(step?: (k: number) => void) {
    let done = 0; const jobs = PICS.length + 6, tick = <X,>(p: Promise<X>) => p.then((x) => { step?.(++done / jobs); return x; }), an = Math.min(4, this.gl.capabilities.getMaxAnisotropy());
    const loader = await withMeshopt(new GLTFLoader()), dir = "/mind-the-window/";
    const [set, toys, sheet, ground, pano, sk, ...pics] = await Promise.all([
      tick(loader.loadAsync(asset(`${dir}garden/set.glb`))), tick(loader.loadAsync(asset(`${dir}toys.glb`))), tick(picture(`${dir}garden/sun.webp`, { one: true, mips: false })), tick(picture(`${dir}garden/ground.webp`, { mips: false })), tick(picture(`${dir}garden/pano.webp`, {})), tick(picture(`${dir}garden/sky.webp`, { srgb: true, mips: true, aniso: 1 })),
      ...PICS.map((n) => tick(picture(`${dir}tex/${n}.webp`, { srgb: PIC_SRGB.test(n), wrap: true, aniso: /slab|brick|wood/.test(n) ? an : 1 }))),
    ]);
    pano.wrapS = T.RepeatWrapping; sk.wrapS = T.RepeatWrapping; this.u.uSheet.value = sheet; this.u.uGround.value = ground; this.u.uPano.value = pano;
    const P: Record<string, T.Texture> = {}; PICS.forEach((n, i) => (P[n] = pics[i]));
    const keep = new Map<string, T.ShaderMaterial>(), mat = (kind: string, still: boolean, zone = "") => { const near = kind === "wood" && zone === "e", far = zone === "b", key = `${kind}${still}${near}${far}`; let m = keep.get(key); if (!m) { const k = LOOKS[kind] ?? LOOKS.plain; m = kind === "glass" ? glass(this.u) : kind === "glow" ? glow(this.u) : surface(this.u, P, still, near ? { ...k, def: [...(k.def ?? []), "SHEET"] } : far ? { ...k, def: [] } : k); keep.set(key, m); this.mats.push(m); } return m; };
    set.scene.updateMatrixWorld(true); set.scene.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const [kind, zone] = nameOf(m).split("@"); m.material = mat(kind, true, zone); m.matrixAutoUpdate = false; if (kind === "glass") m.renderOrder = 6; if (kind === "leaf") m.renderOrder = 1; m.frustumCulled = false; this.still.push({ m, box: new T.Box3().setFromObject(m) }); });
    const dome = sky(this.u, sk); this.mats.push(dome.material as T.ShaderMaterial); this.scene.add(set.scene, dome);
    const parts = new Map<string, { geo: T.BufferGeometry; kind: string }[]>(); toys.scene.updateMatrixWorld(true); toys.scene.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const name = nameOf(m).replace(/\.wood$/, ""); m.geometry.userData.at = m.matrixWorld.clone(); const l = parts.get(name) ?? []; l.push({ geo: m.geometry, kind: (m.material as T.Material).name }); parts.set(name, l); });
    this.kit = { u: this.u, pics: P, get: (n) => { const l = parts.get(n); if (!l) throw new Error(`no toy part called ${n}`); return l.map((x) => x.geo); }, kinds: (n) => parts.get(n)!.map((x) => x.kind), mat: (k) => mat(k, false), own: (n, make) => { let m = keep.get(`own ${n}`); if (!m) { m = make(); m.toneMapped = false; if (this.tier === 3) m.defines.DIRECT = ""; keep.set(`own ${n}`, m); this.mats.push(m); } return m; } };
    this.ball = new T.Group(); for (const x of parts.get("ball")!) { const m = new T.Mesh(x.geo, mat("ball", false)); m.applyMatrix4(x.geo.userData.at); this.ball.add(m); } this.scene.add(this.ball);
    this.grass = new Grass(this.u); this.mats.push(...this.grass.material); this.scene.add(this.grass.group);
    this.gl.setRenderTarget(this.map); this.gl.clear(); this.gl.setRenderTarget(null); // every shader reads this map: it has to exist even in a level that has no toys
  }

  /** Other things to draw (dots, dust): their shaders follow the quality tier too. */
  add(o: T.Object3D, mats: T.ShaderMaterial[]) { this.scene.add(o); this.mats.push(...mats); if (this.tier === 3) for (const m of mats) { m.defines.DIRECT = ""; m.needsUpdate = true; } }
  /** Build every shader now, while the loading ring is up, so nothing hitches later. */
  async warm(levels: Level[], make: (l: Level) => Sim) { const seen = new Set<string>(); for (const l of levels) if (l.toys.some((t) => !seen.has(t.kind))) { for (const t of l.toys) seen.add(t.kind); this.setLevel(l, make(l)); await (this.gl as T.WebGLRenderer & { compileAsync?: (s: T.Object3D, c: T.Camera) => Promise<unknown> }).compileAsync?.(this.scene, this.cam); } }

  /** Put a level's toys out. */
  setLevel(level: Level, sim: Sim) {
    for (const v of this.views) { this.toys.remove(v.group); v.dispose(); } this.level = level;
    this.views = level.toys.map((t) => viewOf(this.kit, t, sim.toy(t.id)!)); for (const v of this.views) this.toys.add(v.group);
    const { block, stand } = feetOf(level), B = this.u.uBlock.value as T.Vector4[]; B.forEach((b, i) => b.set(...(block[i] ?? [0, 0, 0, 0]))); this.grass.stands = stand; this.fitSun(level); this.lastPose = "none yet";
    this.grass.fill(this.cam, true);
  }
  /** The live shadow only covers where the toys are, so it stays sharp. */
  private fitSun(l: Level) {
    const b = new T.Box3(), add = (x: number, y: number, z: number, r: number) => b.union(new T.Box3(new T.Vector3(x - r, Math.max(0, y - r), z - r), new T.Vector3(x + r, y + r, z + r)));
    for (const t of l.toys) { if (t.kind === "tyre") { add(t.at[0], t.at[1] - t.rope - 0.4, t.at[2], 0.85); add(t.at[0], t.at[1], t.at[2], 0.1); } else if (t.kind === "washing") { add(t.from[0], 1, t.from[2], 1.05); add(t.to[0], 1, t.to[2], 1.05); } else if (t.kind === "mower") { add(t.from[0], 0.3, t.from[2], 0.45); add(t.to[0], 0.3, t.to[2], 0.45); } else if (t.kind === "trampoline") add(t.at[0], 0.3, t.at[2], t.r + 0.25); else if (t.kind === "goal") add(t.at[0], 0.4, t.at[2], 0.9); else if (t.kind === "bin") add(t.at[0], 0.8, t.at[2], 0.95); else if (t.kind === "gnome") add(t.at[0], 0.3, t.at[2], 0.7); else add(t.at[0], 0.2, t.at[2], 0.42); }
    this.u.uShadowOn.value = b.isEmpty() ? 0 : 1; if (b.isEmpty()) return;
    const c = b.getCenter(new T.Vector3()), cam = this.sunCam; cam.position.copy(c).addScaledVector(this.sunDir, 9); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(true); const inv = cam.matrixWorld.clone().invert(); let x = 0, y = 0, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) { const p = new T.Vector3(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z).applyMatrix4(inv); x = Math.max(x, Math.abs(p.x)); y = Math.max(y, Math.abs(p.y)); z0 = Math.min(z0, -p.z); z1 = Math.max(z1, -p.z); }
    cam.left = -x; cam.right = x; cam.top = y; cam.bottom = -y; cam.near = Math.max(0.1, z0 - 1); cam.far = z1 + 6; cam.updateProjectionMatrix(); (this.u.uShadowM.value as T.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); this.u.uShadowSoft.value = 0.0085 / Math.max(x, y);
    this.sunCam.layers.set(SHADOW_LAYER);
  }

  setTier(t: Tier, dprMax = 2) {
    this.tier = t; const direct = t === 3; this.post.blur = t < 2; this.post.samples = t < 3 ? 4 : 0; this.grass && (this.grass.density = [1, 1, 0.62, 0.36][t]);
    for (const m of this.mats) { const has = "DIRECT" in m.defines; if (has !== direct) { if (direct) m.defines.DIRECT = ""; else delete m.defines.DIRECT; m.needsUpdate = true; } }
    this.size(this.w, this.h, Math.min(dprMax, [2, 2, 1.5, 1.35][t]));
  }
  size(w: number, h: number, dpr = this.dpr) { if (!w || !h) return; this.w = w; this.h = h; this.dpr = dpr; this.gl.setPixelRatio(1); this.gl.setSize(Math.round(w * dpr), Math.round(h * dpr), false); this.cam.aspect = w / h; if (this.tier < 3) this.post.size(Math.round(w * dpr), Math.round(h * dpr)); }

  /** Point the camera. A very thin phone gets a slightly taller view so the sides still fit. */
  look(s: Shot): number { const { cam, u } = this, tall = Math.tan((s.fov * Math.PI) / 360) * Math.max(1, 0.45 / cam.aspect); cam.fov = (Math.atan(tall) * 360) / Math.PI; cam.position.copy(s.at); cam.up.set(0, 1, 0); cam.lookAt(s.look); if (s.roll) cam.rotateZ(s.roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); (u.uEye.value as T.Vector3).copy(s.at); return tall; }
  /** Draw one moment. */
  draw(m: Moment, to: T.WebGLRenderTarget | null = null) {
    const { cam, u, gl } = this, s = m.shot, tall = this.look(s);
    const t = (u.uTime.value = m.t); (u.uSway.value as T.Vector4).set(Math.sin(t * 0.7) * 0.012 + Math.sin(t * 1.9) * 0.004, Math.cos(t * 0.53) * 0.012, Math.sin(t * 0.41 + 1) * 0.014, Math.cos(t * 0.6) * 0.01); (u.uFocus.value as T.Vector4).set(...s.sharp, this.post.blur ? 1 : 0);
    const b = m.ball; this.ball.visible = b.show !== false; this.ball.position.set(b.p.x, b.p.y, b.p.z); this.ball.quaternion.copy(b.q); if (b.squash && Math.abs(b.squash.k - 1) > 1e-3) {
      const { d, k } = b.squash, w = 1 / Math.sqrt(k), g = k - w, sink = (1 - k) * BALL_R; SQ.set(w + g * d.x * d.x, g * d.x * d.y, g * d.x * d.z, 0, g * d.x * d.y, w + g * d.y * d.y, g * d.y * d.z, 0, g * d.x * d.z, g * d.y * d.z, w + g * d.z * d.z, 0, 0, 0, 0, 1);
      SM.compose(ZERO, b.q, ONE); this.ball.matrixAutoUpdate = false; this.ball.matrix.makeTranslation(b.p.x - d.x * sink, b.p.y - d.y * sink, b.p.z - d.z * sink).multiply(SQ).multiply(SM); this.ball.matrixWorldNeedsUpdate = true;
    } else this.ball.matrixAutoUpdate = true;
    (u.uBall.value as T.Vector4).set(b.p.x, b.p.y, b.p.z, this.ball.visible ? BALL_R : 0);
    this.views.forEach((v, i) => m.poses[i] && v.show(m.poses[i], m.air)); this.moveFeet(m); this.grass.fill(cam);
    SEEN.setFromProjectionMatrix(SM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const s of this.still) s.m.visible = SEEN.intersectsBox(s.box); // half the garden is behind you: do not draw it
    gl.info.reset();
    if (u.uShadowOn.value) { const key = m.poses.map((p) => p.length < 40 ? p.map((x) => x.toFixed(3)).join() : t.toFixed(3)).join("|"); if (key !== this.lastPose) { this.lastPose = key; const hid = this.ball.visible; this.ball.visible = false; this.scene.overrideMaterial = this.flat; gl.setRenderTarget(this.map); gl.clear(); gl.render(this.scene, this.sunCam); this.scene.overrideMaterial = null; this.ball.visible = hid; } }
    if (this.tier === 3) { gl.setRenderTarget(to); gl.clear(); gl.render(this.scene, cam); }
    else { const L = this.post.last; (L.sunAt.value as T.Vector3).copy(this.sunDir).transformDirection(cam.matrixWorldInverse); (L.view.value as T.Vector2).set(tall * cam.aspect, tall); L.time.value = t; this.post.begin(gl); gl.render(this.scene, cam); this.post.end(gl, to); }
  }
  /** The mower carries its dark patch with it; a gnome that has fallen leaves his. */
  private moveFeet(m: Moment) { const l = this.level; if (!l) return; const B = this.u.uBlock.value as T.Vector4[]; let k = 0; l.toys.forEach((t, i) => { const p = m.poses[i]; if (t.kind === "mower" && p) B[k].set(p[0], p[2], B[k].z, B[k].w); if (t.kind === "gnome" && p) B[k].set(p[0], p[2], B[k].z, 0.12 + p[1] * 1.5); if (["barrel", "bucket", "bin", "gnome", "mower", "trampoline"].includes(t.kind)) k++; }); }
  dispose() { this.post.dispose(); this.grass?.dispose(); for (const v of this.views) v.dispose(); this.map.dispose(); for (const m of this.mats) m.dispose(); this.scene.traverse((o) => (o as T.Mesh).geometry?.dispose()); this.gl.dispose(); }
}
const ZERO = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), SQ = new T.Matrix4(), SM = new T.Matrix4(), SEEN = new T.Frustum();
const nameOf = (o: T.Object3D): string => (o.userData.name as string) ?? (o.parent?.userData.name as string) ?? o.name;
