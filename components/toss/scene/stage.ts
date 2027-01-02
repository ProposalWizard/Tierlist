/**
 * MIND THE WINDOW: THE STAGE. Loads one world at a time, dresses it for a level, and draws one frame
 * from a plain description of where everything is. It knows nothing about rules or thumbs.
 */
import * as T from "three";
import { lookAt } from "../../../lib/toss/gifts";
import { facing } from "./ballLook";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { withMeshopt } from "../../../lib/star/three3d/meshopt";
import { BALL_R, type Sim } from "../../../lib/toss/sim";
import type { Level, Toy } from "../../../lib/toss/types";
import type { Extra, WorldArt } from "../worlds/art";
import { asset } from "../asset";
import { atMost, file, shape } from "./files";
import { BLOCKS, QUICK, useLight } from "./glsl";
import { makeGobo } from "./gobo";
import { LOOKS, sky, surface, type Uniforms } from "./materials";
import { Post } from "./post";
import { type Kit, type Pose, SHADOW_LAYER, type View, viewOf } from "./toys";

/** How good the picture is: 0 = everything, 3 = a slow phone. */
export type Tier = 0 | 1 | 2 | 3;

export interface Shot { at: T.Vector3; look: T.Vector3; fov: number; roll?: number; /** metres: sharp from, sharp to, fully soft */ sharp: [number, number, number]; /** a view of everything: nothing in it goes soft */ wide?: true }
export interface Moment {
  shot: Shot;
  ball: { p: { x: number; y: number; z: number }; q: T.Quaternion; /** pressed flatter along d: k = 1 is round */ squash?: { d: { x: number; y: number; z: number }; k: number }; show?: boolean; /** drawn this much bigger (the map) */ size?: number };
  poses: Pose[];
  /** The level's clock and seconds since the kick. */
  t: number; air: number; dt: number;
}

const PIC_SRGB = /_d$/;

export async function picture(url: string, o: { srgb?: boolean; one?: boolean; wrap?: boolean; mips?: boolean; aniso?: number } = {}): Promise<T.Texture> {
  const old = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) && !("OffscreenCanvas" in globalThis); let src: ImageBitmap | HTMLImageElement;
  if (typeof createImageBitmap === "function" && !old) src = await createImageBitmap(await file(url));
  else { src = new Image(); src.crossOrigin = "anonymous"; src.src = asset(url); await src.decode(); }
  const t = new T.Texture(src as HTMLImageElement); t.flipY = false; t.colorSpace = o.srgb ? T.SRGBColorSpace : T.NoColorSpace; if (o.one) t.format = T.RedFormat;
  t.wrapS = t.wrapT = o.wrap ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.generateMipmaps = o.mips !== false; t.minFilter = o.mips === false ? T.LinearFilter : T.LinearMipmapLinearFilter; t.anisotropy = o.aniso ?? 1; t.needsUpdate = true; if (typeof ImageBitmap !== "undefined" && src instanceof ImageBitmap) { const b = src; t.onUpdate = () => { b.close(); t.onUpdate = () => {}; }; } /* the chip has its own copy now: on a phone the unpacked one is as much room again */ return t;
}


/** The ball is never drawn smaller than this much of half the picture, and never more than so many times its size. */
const FAR_BALL = [0.019, 2.6] as const;
export class Stage {
  readonly gl: T.WebGLRenderer; readonly scene = new T.Scene(); readonly cam = new T.PerspectiveCamera(60, 0.46, 0.06, 170); readonly u: Uniforms; readonly post = new Post();
  /** The world that is up now, and its own moving parts (the garden's grass). */
  art: WorldArt | null = null; extra: Extra | null = null; ball!: T.Group; views: View[] = []; kit!: Kit; private still: { m: T.Mesh; box: T.Box3 }[] = []; private mats: T.ShaderMaterial[] = []; private pics: T.Texture[] = []; private toys = new T.Group(); private level: Level | null = null;
  private sunCam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30); private map: T.WebGLRenderTarget; private flat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }); private stale = true; tier: Tier = 0; private w = 0; private h = 0; private dpr = 1; private made = new Map<string, View>(); private fixed = new Map<string, Toy>();
  readonly sunDir = new T.Vector3(0, 1, 0);

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false }); this.gl.outputColorSpace = T.LinearSRGBColorSpace; this.gl.toneMapping = T.NoToneMapping; this.gl.autoClear = false; this.gl.setOpaqueSort(nearFirst as never); this.gl.info.autoReset = false;
    const depth = new T.DepthTexture(1024, 1024, T.UnsignedIntType); depth.compareFunction = T.LessEqualCompare; depth.minFilter = depth.magFilter = T.LinearFilter; this.map = new T.WebGLRenderTarget(1024, 1024, { depthTexture: depth, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    this.u = {
      uSunDir: { value: this.sunDir }, uSunK: { value: new T.Vector3() }, uEye: { value: new T.Vector3() }, uHaze: { value: new T.Vector3() }, uSh: { value: Array.from({ length: 9 }, () => new T.Vector3()) }, uAcross: { value: new T.Vector3() }, uAlong: { value: new T.Vector3() },
      uSheet: { value: null }, uGlow: { value: 0 }, uFloor: { value: 0 }, uGround: { value: null }, uGobo: { value: makeGobo() }, uPano: { value: null }, uShadow: { value: depth }, uShadowM: { value: new T.Matrix4() }, uShadowOn: { value: 0 }, uShadowSoft: { value: 0.002 }, uBall: { value: new T.Vector4(0, -9, 0, 0) },
      uBlock: { value: Array.from({ length: BLOCKS }, () => new T.Vector4()) }, uSway: { value: new T.Vector4() }, uFocus: { value: new T.Vector4(0.9, 9, 26, 1) }, uTime: { value: 0 }, uLook: { value: 0 }, uMid: { value: 1 },
    };
  }

  /** Put a world up: fetch and build everything in it (`step` hears 0..1), after taking the last one down. */
  async enter(art: WorldArt, step?: (k: number) => void) {
    const { files: F, light: L } = art, names = Object.keys(F.pics), flats = (["sheet", "ground", "pano", "sky"] as const).filter((k) => F[k]);
    let done = 0; const jobs = names.length + flats.length + F.shapes.length + 1, tick = <X,>(p: Promise<X>) => p.then((x) => { step?.(++done / jobs); return x; }), an = Math.min(4, this.gl.capabilities.getMaxAnisotropy()), loader = await withMeshopt(new GLTFLoader()), dir = "/mind-the-window/";
    const HOW = { sheet: { one: true, mips: false }, ground: { mips: false }, pano: {}, sky: { srgb: true } } as const;
    const [set, shapes, big, pics] = await Promise.all([
      tick(shape(loader, dir + F.set)), Promise.all(F.shapes.map((x) => tick(shape(loader, dir + x)))),
      Promise.all(flats.map((k) => tick(picture(dir + F[k], HOW[k])))), Promise.all(names.map((n) => tick(picture(`${dir}${F.pics[n]}/${n}.webp`, { srgb: PIC_SRGB.test(n), wrap: true, aniso: art.sharp?.test(n) ? an : 1 })))),
    ]);
    this.leave(); this.art = art; useLight({ lmax: L.lmax, panoMax: L.panoMax, glsl: art.glsl, thick: art.thick });
    const u = this.u, S = this.sunDir.set(...L.sunward), V = (x: T.IUniform) => x.value as T.Vector3, sh = u.uSh.value as T.Vector3[]; L.sh.forEach((c, i) => sh[i].set(...c)); V(u.uAcross).set(0, 1, 0).cross(S).normalize(); V(u.uAlong).copy(S).cross(V(u.uAcross)).normalize(); V(u.uSunK).set(...L.sunCol).multiplyScalar(L.sunE / Math.PI); V(u.uHaze).set(...art.haze);
    const mid = sh[0].clone().multiplyScalar(0.282095).addScaledVector(sh[1], 0.488603).addScaledVector(sh[6], -0.315392); /* straight up */ u.uMid.value = mid.x * 0.2126 + mid.y * 0.7152 + mid.z * 0.0722; (this.post.last.sunCol.value as T.Vector3).copy(V(u.uSunK)); Object.assign(u, art.uniforms?.() ?? {}); u.uFloor.value = 0; this.cam.far = art.far ?? 170;
    const B: Partial<Record<(typeof flats)[number], T.Texture>> = {}; flats.forEach((k, i) => (B[k] = big[i])); if (B.pano) B.pano.wrapS = T.RepeatWrapping; if (B.sky) B.sky.wrapS = T.RepeatWrapping; u.uSheet.value = B.sheet ?? null; u.uGround.value = B.ground ?? null; u.uPano.value = B.pano ?? null; this.pics = [...big, ...pics];
    const P: Record<string, T.Texture> = {}; names.forEach((n, i) => (P[n] = pics[i])); const looks = { ...LOOKS, ...art.looks };
    const keep = new Map<string, T.ShaderMaterial>(), once = (key: string, make: () => T.ShaderMaterial) => { let m = keep.get(key); if (!m) { m = make(); m.toneMapped = false; if (this.tier === 3) m.defines.DIRECT = ""; keep.set(key, m); this.mats.push(m); } return m; };
    set.scene.updateMatrixWorld(true); set.scene.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const [kind, zone = ""] = nameOf(m).split("@"), [key, make] = art.still(kind, zone, u, P); m.material = once(`still ${key}`, make); m.matrixAutoUpdate = false; if (kind.startsWith("glass")) m.renderOrder = 6; if (kind === "leaf") m.renderOrder = 1; m.frustumCulled = false; m.userData.name = nameOf(m); this.still.push({ m, box: new T.Box3().setFromObject(m) }); });
    this.scene.add(set.scene, this.toys); if (B.sky || art.dome) { const dome = art.dome?.(u, B.sky) ?? sky(u, B.sky!); this.mats.push(dome.material as T.ShaderMaterial); this.scene.add(dome); }
    const parts = new Map<string, { geo: T.BufferGeometry; kind: string }[]>(); for (const g of shapes) { g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const name = nameOf(m).replace(/\.wood$/, ""); m.geometry.userData.at = m.matrixWorld.clone(); const l = parts.get(name) ?? []; l.push({ geo: m.geometry, kind: (m.material as T.Material).name }); parts.set(name, l); }); } this.shapes = Array.from(parts.values()).flat().map((x) => x.geo);
    const mat = (k: string) => once(k, () => art.toy?.(k, u, P) ?? surface(u, P, false, looks[k] ?? looks.plain));
    this.kit = { u, pics: P, has: (n) => parts.has(n), get: (n) => { const l = parts.get(n); if (!l) throw new Error(`no toy part called ${n}`); return l.map((x) => x.geo); }, kinds: (n) => parts.get(n)!.map((x) => x.kind), mat, own: (n, make) => once(`own ${n}`, make) };
    this.ball = new T.Group(); for (const x of parts.get("ball")!) { facing(x.geo, x.geo.userData.at); const m = new T.Mesh(x.geo, mat("ball")); m.applyMatrix4(x.geo.userData.at); this.ball.add(m); } this.scene.add(this.ball);
    { /* the rival's ball in a race: the same ball in another skin, with its own soft shadow */ const own = { ...u, uLook: { value: lookAt("beach") }, uBall: { value: new T.Vector4(0, -99, 0, 0) } } as typeof u, skin = once("rival", () => art.toy?.("ball", own, P) ?? surface(own, P, false, looks.ball ?? looks.plain)); this.rival = new T.Group(); this.rivalBall = new T.Group(); for (const m of this.ball.children as T.Mesh[]) { const c = new T.Mesh(m.geometry, skin); c.applyMatrix4(m.matrix); this.rivalBall.add(c); }
      const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: "varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; uniform float k; void main() { gl_FragColor = vec4(0., 0., 0., k * (1. - smoothstep(.15, 1., length(v)))); }" }); this.mats.push(m); this.rivalShade = new T.Mesh(g, m); this.rival.add(this.rivalBall, this.rivalShade); this.rival.visible = false; this.scene.add(this.rival); }
    this.extra = art.extra?.({ kit: this.kit, stage: this }) ?? null; if (this.extra) { this.add(this.extra.group, this.extra.materials); this.extra.tier?.(this.tier); }
    this.gl.setRenderTarget(this.map); this.gl.clear(); this.gl.setRenderTarget(null); // every shader reads this map: it has to exist even in a level that has no toys
  }
  private shapes: T.BufferGeometry[] = [];
  /** Take the world down and give its memory back. */
  leave() {
    for (const v of this.views) this.toys.remove(v.group); this.made.forEach((v) => v.dispose()); this.views = []; this.made.clear(); this.fixed.clear(); this.extra?.dispose(); this.extra = null; this.level = null;
    this.scene.traverse((o) => (o as T.Mesh).geometry?.dispose()); for (const g of this.shapes) g.dispose(); this.scene.clear(); for (const m of this.mats) m.dispose(); for (const t of this.pics) { (t.image as ImageBitmap | null)?.close?.(); t.dispose(); } this.mats = []; this.pics = []; this.still = []; this.shapes = []; this.stale = true; this.art = null;
  }

  private rival!: T.Group; private rivalBall!: T.Group; private rivalShade!: T.Mesh; private rivalWas = new T.Vector3(); 
  /** Where the rival's ball is (null: no race). It rolls by how far it has moved. */
  race(p: { x: number; y: number; z: number } | null, floor = 0) {
    this.rival.visible = !!p; if (!p) return; const d = RV.set(p.x, p.y, p.z).sub(this.rivalWas), far = Math.hypot(d.x, d.z); if (far > 1e-4 && far < 2) this.rivalBall.quaternion.premultiply(RQ.setFromAxisAngle(RA.set(d.z / far, 0, -d.x / far), far / BALL_R / (p.y - floor > BALL_R * 2 ? 3 : 1)));
    this.rivalWas.set(p.x, p.y, p.z); this.rivalBall.position.set(p.x, p.y, p.z); const h = Math.max(0, p.y - floor - BALL_R); this.rivalShade.position.set(p.x, floor + 0.012, p.z); this.rivalShade.scale.setScalar(BALL_R * (2.6 + h * 0.9)); ((this.rivalShade.material as T.ShaderMaterial).uniforms.k as { value: number }).value = 0.62 / (1 + h * 1.1);
  }
  /** What the ball is dressed as: its place in LOOKS (lib/toss/gifts.ts). */
  dress(i: number) { this.u.uLook.value = i; }
  /** Other things to draw (dots, dust): their shaders follow the quality tier too. */
  /** How much bigger than it is the ball was drawn last. */ bigger = 1;
  add(o: T.Object3D, mats: T.ShaderMaterial[]) { this.scene.add(o); this.mats.push(...mats); if (this.tier === 3) for (const m of mats) { m.defines.DIRECT = ""; m.needsUpdate = true; } }
  /** Build every shader now, while the loading ring is up, so nothing hitches later. */
  async warm(levels: Level[], make: (l: Level) => Sim) { const seen = new Set<string>(); for (const l of levels) if (l.toys.some((t) => !seen.has(t.kind))) { for (const t of l.toys) seen.add(t.kind); this.setLevel(l, make(l)); if (this.gl.getContext().isContextLost()) throw new Error("the 3D stopped"); await atMost((this.gl as T.WebGLRenderer & { compileAsync?: (s: T.Object3D, c: T.Camera) => Promise<unknown> }).compileAsync?.(this.scene, this.cam), 4000); /* a graphics chip that never answers: go on, it is built when it is first drawn */ } }

  /** Put a level's toys out. A toy that was already out stays as it is. */
  setLevel(level: Level, sim: Sim) {
    const old = this.made, now = new Map<string, View>(); this.level = level;
    const own = this.art!.views ?? {}, fixed = sim.toys.filter((b) => !level.toys.some((t) => t.id === b.id) && own[b.kind as Toy["kind"]]).map((b) => { let t = this.fixed.get(b.id); if (!t) this.fixed.set(b.id, (t = { kind: b.kind, id: b.id } as Toy)); return t; }); // set pieces with a life of their own
    this.views = [...level.toys, ...fixed].map((t) => { const was = old.get(t.id) as (View & { toy?: unknown }) | undefined; if (was && was.toy === t) { now.set(t.id, was); return was; } const v = viewOf(this.kit, t, sim.toy(t.id)!, this.art!.views) as View & { toy?: unknown }; v.toy = t; now.set(t.id, v); this.toys.add(v.group); return v; });
    old.forEach((v, id) => { if (now.get(id) !== v) { this.toys.remove(v.group); v.dispose(); } }); this.made = now;
    const B = this.u.uBlock.value as T.Vector4[], feet = this.views.flatMap((v) => (v.foot ? [v.foot] : [])); B.forEach((b, i) => b.set(...(feet[i] ?? [0, 0, 0, 0]))); this.fitSun(); this.stale = true;
    this.extra?.level?.(level, this.views.flatMap((v) => (v.stand ? [v.stand] : []))); this.extra?.see?.(this.cam, true);
  }
  /** The live shadow only covers where the toys are, so it stays sharp. */
  private fitSun() {
    const b = new T.Box3(); for (const v of this.views) for (const [x, y, z, r] of v.size) b.union(new T.Box3(new T.Vector3(x - r, this.art!.far ? y - r : Math.max(0, y - r), z - r), new T.Vector3(x + r, y + r, z + r)));
    this.u.uShadowOn.value = b.isEmpty() || this.art!.shadows === false ? 0 : 1; if (!this.u.uShadowOn.value) return;
    const c = b.getCenter(new T.Vector3()), cam = this.sunCam; cam.position.copy(c).addScaledVector(this.sunDir, 9); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(true); const inv = cam.matrixWorld.clone().invert(); let x = 0, y = 0, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < 8; i++) { const p = new T.Vector3(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z).applyMatrix4(inv); x = Math.max(x, Math.abs(p.x)); y = Math.max(y, Math.abs(p.y)); z0 = Math.min(z0, -p.z); z1 = Math.max(z1, -p.z); }
    cam.left = -x; cam.right = x; cam.top = y; cam.bottom = -y; cam.near = Math.max(0.1, z0 - 1); cam.far = z1 + 6; cam.updateProjectionMatrix(); (this.u.uShadowM.value as T.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); this.u.uShadowSoft.value = 0.0085 / Math.max(x, y);
    this.sunCam.layers.set(SHADOW_LAYER);
  }

  /** A long run: the live shadow goes along with whoever is running, `r` metres round them. */
  sunOn(x: number, z: number, r: number) {
    const cam = this.sunCam, q = (r * 2) / 1024; if (this.art!.shadows === false) return; this.u.uShadowOn.value = 1; cam.position.set(x, 0.8, z).addScaledVector(this.sunDir, 9); cam.up.set(0, 1, 0); cam.lookAt(x, 0.8, z); cam.updateMatrixWorld(true);
    { /* in whole dots of the map, or every edge would shimmer as it goes */ const e = cam.matrixWorld.elements, px = cam.position, a = px.x * e[0] + px.y * e[1] + px.z * e[2], b = px.x * e[4] + px.y * e[5] + px.z * e[6], da = Math.round(a / q) * q - a, db = Math.round(b / q) * q - b; px.x += e[0] * da + e[4] * db; px.y += e[1] * da + e[5] * db; px.z += e[2] * da + e[6] * db; cam.updateMatrixWorld(true); }
    cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.near = 0.1; cam.far = 9 + r * 2.4; cam.updateProjectionMatrix(); (this.u.uShadowM.value as T.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); this.u.uShadowSoft.value = 0.0085 / r; this.stale = true;
  }
  setTier(t: Tier, dprMax = 2) {
    this.tier = t; const direct = t === 3; this.post.blur = t < 2; this.post.samples = t < 3 ? (QUICK ? 2 : 4) : 0; /* a phone: two looks at every edge, not four, for half the room (67 MB to 34); its dots are too small to tell */ this.extra?.tier?.(t);
    for (const m of this.mats) { const has = "DIRECT" in m.defines; if (has !== direct) { if (direct) m.defines.DIRECT = ""; else delete m.defines.DIRECT; m.needsUpdate = true; } }
    this.most = Math.min(dprMax, [2, 2, 1.5, 1.35][t]); this.size(this.w, this.h); this.lift(this.brightness);
  }
  /** The most pixels to draw at each step down: a phone is never near it, a big sharp computer screen would be five times over. */
  private static MOST = [2.3e6, 1.8e6, 1.3e6, 0.9e6];
  private brightness = 1; private was = -1;
  /** Brighter than it is (1 = as it is): the map from above. Part of the last pass; the plainest drawing has none, so there the page does it. */
  lift(k: number) { this.brightness = k; this.post.last.lift.value = k; const f = k > 1 && this.tier === 3 ? `brightness(${k}) saturate(1.08)` : "", s = this.gl.domElement.style; if (s.filter !== f) s.filter = f; }
  /** Pixels for every point of the screen: what this step of quality allows, and what this phone can colour in time (`share` falls by itself when pictures come late). */
  private most = 2; share = 1; cap = Infinity;
  size(w: number, h: number, dpr = this.dpr) { if (!w || !h) return; this.w = w; this.h = h; this.dpr = dpr; dpr = Math.max(Math.min(1, dpr), Math.min(dpr, this.most, this.cap) * this.share); dpr = Math.min(dpr, Math.sqrt(Stage.MOST[this.tier] / (w * h))); if (Math.round(w * dpr) === this.gl.domElement.width && Math.round(h * dpr) === this.gl.domElement.height && this.was === this.tier) return; this.was = this.tier; this.gl.setPixelRatio(1); this.gl.setSize(Math.round(w * dpr), Math.round(h * dpr), false); this.cam.aspect = w / h; if (this.tier < 3) this.post.size(Math.round(w * dpr), Math.round(h * dpr)); }

  /** Point the camera. A very thin phone gets a slightly taller view so the sides still fit. */
  look(s: Shot): number { const { cam, u } = this, tall = Math.tan((s.fov * Math.PI) / 360) * Math.max(1, 0.45 / cam.aspect); cam.fov = (Math.atan(tall) * 360) / Math.PI; cam.position.copy(s.at); cam.up.set(0, 1, 0); cam.lookAt(s.look); if (s.roll) cam.rotateZ(s.roll); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); (u.uEye.value as T.Vector3).copy(s.at); return tall; }
  /** Half the world is behind you: do not draw it. */
  cull(cam: T.Camera) { SEEN.setFromProjectionMatrix(SM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = cam.matrixWorld.elements; EYE.set(e[12], e[13], e[14]); for (const s of this.still) { s.m.visible = SEEN.intersectsBox(s.box); s.m.userData.near = s.box.distanceToPoint(EYE); } }
  /** Draw one moment. */
  draw(m: Moment, to: T.WebGLRenderTarget | null = null) {
    const { cam, u, gl } = this, s = m.shot, tall = this.look(s);
    const t = (u.uTime.value = m.t); (u.uSway.value as T.Vector4).set(Math.sin(t * 0.7) * 0.012 + Math.sin(t * 1.9) * 0.004, Math.cos(t * 0.53) * 0.012, Math.sin(t * 0.41 + 1) * 0.014, Math.cos(t * 0.6) * 0.01); (u.uFocus.value as T.Vector4).set(...s.sharp, this.post.blur ? 1 : 0);
    const b = m.ball, far = this.cam.position.distanceTo(b.p as T.Vector3) * Math.tan((this.cam.fov * Math.PI) / 360), big = b.size && b.size !== 1 ? b.size : Math.min(FAR_BALL[1], Math.max(1, (FAR_BALL[0] * far) / BALL_R)) /* far off it is drawn a little bigger than it is, or nobody could follow it; the ball that is played with stays the same */;
    this.bigger = big; this.ball.visible = b.show !== false; this.ball.position.set(b.p.x, b.p.y + (b.size && b.size !== 1 ? 0 : (big - 1) * BALL_R), b.p.z); this.ball.quaternion.copy(b.q); this.ball.scale.setScalar(big); if (b.squash && Math.abs(b.squash.k - 1) > 1e-3) {
      const { d, k } = b.squash, w = 1 / Math.sqrt(k), g = k - w, sink = (1 - k) * BALL_R; SQ.set(w + g * d.x * d.x, g * d.x * d.y, g * d.x * d.z, 0, g * d.x * d.y, w + g * d.y * d.y, g * d.y * d.z, 0, g * d.x * d.z, g * d.y * d.z, w + g * d.z * d.z, 0, 0, 0, 0, 1);
      SM.compose(ZERO, b.q, ONE); this.ball.matrixAutoUpdate = false; this.ball.matrix.makeTranslation(b.p.x - d.x * sink, b.p.y - d.y * sink, b.p.z - d.z * sink).multiply(SQ).multiply(SM); this.ball.matrixWorldNeedsUpdate = true;
    } else this.ball.matrixAutoUpdate = true;
    (u.uBall.value as T.Vector4).set(b.p.x, b.p.y, b.p.z, this.ball.visible ? BALL_R * big : 0);
    this.views.forEach((v, i) => m.poses[i] && v.show(m.poses[i], m.air)); this.moveFeet(m); this.extra?.see?.(cam); this.extra?.frame?.(m);
    this.cull(cam);
    gl.info.reset();
    if (u.uShadowOn.value) { if (this.stirred(m.poses, t) || this.stale) { this.stale = false; const hid = this.ball.visible; this.ball.visible = false; this.scene.overrideMaterial = this.flat; gl.setRenderTarget(this.map); gl.clear(); gl.render(this.scene, this.sunCam); this.scene.overrideMaterial = null; this.ball.visible = hid; } }
    if (this.tier === 3) { gl.setRenderTarget(to); gl.clear(); gl.render(this.scene, cam); }
    else { const L = this.post.last; (L.sunAt.value as T.Vector3).copy(this.sunDir).transformDirection(cam.matrixWorldInverse); (L.view.value as T.Vector2).set(tall * cam.aspect, tall); L.time.value = t; this.post.begin(gl); gl.render(this.scene, cam); this.post.end(gl, to); }
  }
  /** Has anything that throws a shadow moved since it was last drawn? */
  private stood = new Float32Array(512); private stirred(poses: Pose[], t: number) { const s = this.stood; let n = 0, yes = false; for (const p of poses) for (let i = 0, l = p.length < 40 ? p.length : 1; i < l && n < s.length; i++, n++) { const x = p.length < 40 ? p[i] : t; if (!(Math.abs(s[n] - x) < 1e-3)) { s[n] = x; yes = true; } } return yes; }
  /** The mower carries its dark patch with it; a gnome that has fallen leaves his. */
  private moveFeet(m: Moment) { const B = this.u.uBlock.value as T.Vector4[]; let k = 0; this.views.forEach((v, i) => { if (!v.foot || k >= B.length) return; const p = m.poses[i], f = p && v.footNow(p); if (f) B[k].set(...f); k++; }); }
  dispose() { this.leave(); this.post.dispose(); this.map.dispose(); this.gl.dispose(); }
}
/** What is near is drawn first and the sky last, so nothing is worked out that something else then covers. */
interface Sorted { object: T.Object3D; renderOrder: number; z: number; id: number; material: T.Material }
const nearFirst = (a: Sorted, b: Sorted) => { const p = a.renderOrder < 0 ? 1000 + a.renderOrder : a.renderOrder, q = b.renderOrder < 0 ? 1000 + b.renderOrder : b.renderOrder; if (p !== q) return p - q; const x = (a.object.userData.near as number | undefined) ?? 1, y = (b.object.userData.near as number | undefined) ?? 1; const i = Math.floor(x * 2), j = Math.floor(y * 2); return i !== j ? i - j : a.material.id !== b.material.id ? a.material.id - b.material.id : a.z !== b.z ? a.z - b.z : a.id - b.id; };
const EYE = new T.Vector3(), ZERO = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), SQ = new T.Matrix4(), SM = new T.Matrix4(), SEEN = new T.Frustum();
const nameOf = (o: T.Object3D): string => (o.userData.name as string) ?? (o.parent?.userData.name as string) ?? o.name;
const RV = new T.Vector3(), RA = new T.Vector3(), RQ = new T.Quaternion();
