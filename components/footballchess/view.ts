/**
 * The picture: a marble board with a goal at each end, twelve carved men and a ball, in the middle of a small ground full of pawns.
 * What may be asked of it: place, act, mark, hover, drag, pick, fit, front, replay, picture. The ground is stadium.ts, what flies is sparks.ts.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { asset } from "@/lib/gameAsset";
import { letters, marks, netting, still } from "./skins";
import { PAINT, WHO } from "./rivals";
import { Stadium, type Mood } from "./stadium";
import { Sparks } from "./sparks";
import { GOAL, H, SQ, W, kindOf, man, sideOf, type Happened, type Pos, type Side } from "@/lib/footballchess/rules";

const NAME = ["", "keeper", "stopper", "winger", "playmaker", "trickster", "striker"], FOV = 24, R = 0.215, SIZE = 1.13, LEAN = 0.34;
const X = (s: number) => (s >= GOAL ? s - GOAL - 3 : (s % W) - 3), Z = (s: number, side = 0) => (s >= GOAL ? (side ? 5.05 : -5.05) : 4 - Math.floor(s / W));
const ease = (t: number) => t * t * (3 - 2 * t), out = (t: number) => 1 - (1 - t) ** 3, back = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, clamp = (t: number, a = 0, b = 1) => Math.max(a, Math.min(b, t)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
export type Mark = "run" | "pass" | "take" | "goal";
export type Noise = "lift" | "set" | "hit" | "kick" | "net" | "off" | "back";
export interface Marks { chosen?: number; to?: { s: number; k: Mark }[]; last?: number[]; /** who has the ball */ ball?: number; /** the way the ball would go into the goal */ threat?: number[]; threatBy?: Side; /** a pulsing ring: tap here */ point?: number; /** a move to look at: from, to */ hint?: [number, number] }
export interface Room { top: number; bottom: number; left: number; right: number }
interface Man { g: THREE.Group; r: THREE.Group; m: number; at: number }
interface Pose { x: number; y: number; z: number; d: number; tilt: number; yaw: number; ox: number; oy: number }

/** What the polished stone sees: a dark sky and four banks of lamps. */
function night(): THREE.Scene {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec3 p; void main(){ vec3 d = normalize(p); vec3 c = mix(vec3(.20,.15,.10), vec3(.16,.24,.27), smoothstep(-.1, .35, d.y)); c = mix(c, vec3(.30,.42,.48), smoothstep(.4, 1., d.y)); c += smoothstep(.0, .5, d.y) * smoothstep(.75, .4, d.y) * vec3(.10,.07,.03); for (int i = 0; i < 4; i++) { vec3 l = normalize(vec3(i < 2 ? -.8 : .8, .62, (i == 0 || i == 2) ? -.9 : .9)); vec3 q = abs(d - l); c += step(q.x, .17) * step(q.y, .10) * step(q.z, .17) * vec3(11., 10., 8.4); } gl_FragColor = vec4(c, 1.); }" })));
  return s;
}
const VEIN = `float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

export class View {
  readonly gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(FOV, 1, 1, 90); private sun = new THREE.SpotLight("#fff1d6", 5.2, 0, 0.5, 0.75, 0); private rim = new THREE.DirectionalLight("#bfe3ff", 1.5);
  private men = new Map<number, Man>(); private crew: Man[] = []; private ball = new THREE.Group(); private ballMesh: THREE.Mesh | null = null; private board = new THREE.Group(); private nets: { m: THREE.Mesh; rest: Float32Array; far: boolean }[] = []; private coords: THREE.Mesh[] = [];
  private chalks = new THREE.Group(); private hov = new THREE.Group(); private tex: Record<string, THREE.Texture> = {}; private geo: Record<string, THREE.BufferGeometry> = {}; private mats: THREE.MeshStandardMaterial[] = []; private busts: THREE.Group[] = []; private loader: Promise<GLTFLoader> | null = null;
  ground: Stadium | null = null; private sparks: Sparks | null = null; private leanM = new THREE.Matrix4(); private acts: { t: number; d: number; f: (t: number) => void; done: () => void; real: boolean }[] = []; private raf = 0; private lastT = 0; private drawnAt = 0; private dead = false; private shade = true;
  private w = 1; private h = 1; private room: Room = { top: 0, bottom: 0, left: 0, right: 0 }; private home: Pose = { x: 0, y: 0, z: 0, d: 30, tilt: 1.1, yaw: 0, ox: 0, oy: 0 }; private now: Pose = { ...this.home }; private at: () => Pose = () => this.home; private trip = 0; private tripping = false; private trauma = 0; private freeze = 0; private slow = 0; private clock = 0;
  private pulse: THREE.Object3D[] = []; private flow: { m: THREE.Object3D; a: THREE.Vector3; b: THREE.Vector3; t: number; n: number }[] = []; private held: Man | null = null; private px = 2; private late = 0; private paused = false;
  /** whose end is nearest to you */ private mine: Side = 0; private sideways = false; private isFront = false;
  /** quicker for people who asked their phone for less movement */ calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches; speed = 1; lost: () => void = () => undefined; drawn = 0; /** draws fewer dots when the phone falls behind */ govern = true;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = (this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.02;
    canvas.addEventListener("webglcontextlost", this.gone); const pm = new THREE.PMREMGenerator(gl), env = night(); this.scene.environment = pm.fromScene(env, 0.015).texture; this.scene.environmentIntensity = 0.62; pm.dispose(); this.scene.background = new THREE.Color("#0c1d20"); this.scene.fog = new THREE.Fog("#0c1d20", 60, 90);
    const s = this.sun; s.position.set(-9, 21, 9); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.camera.near = 12; s.shadow.camera.far = 38; s.shadow.bias = -0.0008; s.shadow.normalBias = 0.02; s.shadow.radius = 2.2; this.rim.position.set(6, 7, -13); this.scene.add(s, s.target, this.rim, new THREE.HemisphereLight("#cfe6ee", "#5f6b4c", 0.85), this.board, this.chalks, this.hov);
  }
  private gone = (e: Event) => { e.preventDefault(); this.lost(); };

  async load(): Promise<void> {
    const pic = (f: string, srgb = true) => new THREE.TextureLoader().loadAsync(asset(`/footballchess/${f}`)).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }); this.loader = withMeshopt(new GLTFLoader());
    const [glb, pitch, stone, wood] = await Promise.all([this.loader.then((l) => l.loadAsync(asset("/footballchess/men.glb"))), pic("board.webp"), pic("stone.webp"), pic("wood.webp")]); if (this.dead) return; stone.wrapS = stone.wrapT = wood.wrapS = wood.wrapT = THREE.RepeatWrapping; this.tex = marks();
    const side = new THREE.MeshStandardMaterial({ color: "#1b3226", roughness: 0.25 }), top = new THREE.MeshStandardMaterial({ map: pitch, roughness: 0.34, color: "#f2efe2", envMapIntensity: 0.5 }), q = new THREE.Mesh(new THREE.BoxGeometry(7.64, 0.24, 11.4), [side, side, top, side, side, side]); q.position.y = -0.12; q.castShadow = q.receiveShadow = true; this.board.add(q);
    for (const t of [false, true]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(7.64, 11.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: letters(t), transparent: true, depthWrite: false })); l.position.y = 0.006; l.rotation.y = t ? Math.PI : 0; l.visible = false; this.board.add(l); this.coords.push(l); }
    this.ground = new Stadium(wood, stone, this.tex.glow); this.scene.add(this.ground.group); this.sparks = new Sparks(this.tex.glow); this.scene.add(this.sparks.group);
    for (const s of [-1, 1]) this.goal(s);
    // the men: ivory marble and red marble; what each man does is in gold
    const stoneOf = (color: string, vein: string, key: string, rough: number) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, vertexColors: true, envMapIntensity: 1.1 }); m.onBeforeCompile = (sh) => { sh.uniforms.uVein = { value: new THREE.Color(vein) }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform vec3 uVein; ${VEIN}`).replace("#include <color_fragment>", "float ao = vColor.r; vec3 wp = vW * 3.1; float wa = n3(wp), wb = n3(wp * 2.3 + 4.); float vn = pow(1. - abs(sin((vW.x * 1.3 + vW.y * 1.1 + vW.z * .9) * 4.2 + wa * 4.6 + wb * 1.6)), 16.); diffuseColor.rgb = mix(diffuseColor.rgb * (.93 + .12 * wb), uVein, vn * .5); diffuseColor.rgb *= mix(vec3(.34, .29, .30), vec3(1.05), smoothstep(.1, .8, ao));").replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness + (1. - ao) * .35;"); }; m.customProgramCacheKey = () => `stone${key}`; return m; };
    const gold = (color: string) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.82, vertexColors: true, emissive: color, emissiveIntensity: 0.16 }); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "float ao = vColor.r; diffuseColor.rgb *= mix(vec3(.28, .2, .16), vec3(1.1), smoothstep(.1, .75, ao));"); }; return m; };
    this.mats = [stoneOf("#f7eedb", "#b79c6c", "a", 0.26), gold("#cf8f2c"), stoneOf("#b3151b", "#ee9a78", "b", 0.22), gold("#f0bf55")]; this.take(glb.scene, "");
    for (const s of [0, 1] as Side[]) for (let k = 1; k <= 6; k++) { const g = new THREE.Group(), l = new THREE.Group(), r = this.figure(s, k); l.matrixAutoUpdate = false; l.matrix = this.leanM; l.add(r); g.add(l); this.scene.add(g); const q = { g, r, m: man(s, k as 1), at: -1 }; this.men.set(q.m, q); this.crew.push(q); }
    const bm = new THREE.MeshStandardMaterial({ color: "#fffdf6", roughness: 0.22, emissive: "#fff6dd", emissiveIntensity: 0.16 }); bm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <color_fragment>", "vec3 bu = normalize(vW); float bc = 0.; const float g1 = .52573, g2 = .85065; bc = max(bc, abs(bu.y * g1 + bu.z * g2)); bc = max(bc, abs(bu.y * g1 - bu.z * g2)); bc = max(bc, abs(bu.x * g1 + bu.y * g2)); bc = max(bc, abs(bu.x * g1 - bu.y * g2)); bc = max(bc, abs(bu.x * g2 + bu.z * g1)); bc = max(bc, abs(bu.x * g2 - bu.z * g1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .035, .05), smoothstep(.925, .935, bc));").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= 1. - smoothstep(.925, .935, bc);"); };
    const b = (this.ballMesh = new THREE.Mesh(this.geo.ball_trim, bm)); b.castShadow = true; b.scale.setScalar(R / 0.15); b.rotation.set(0.5, 0.3, 0.2); this.ball.add(b); this.scene.add(this.ball);
    this.lookFrom(); this.draw();
  }
  private take(root: THREE.Object3D, pre: string) { root.updateMatrixWorld(true); root.traverse((o) => { if (o instanceof THREE.Mesh) { const g = o.geometry.clone(); if (!(g.attributes.position.array instanceof Float32Array)) { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i); a[i * 3 + 1] = p.getY(i); a[i * 3 + 2] = p.getZ(i); } g.setAttribute("position", new THREE.BufferAttribute(a, 3)); } g.applyMatrix4(o.matrixWorld); this.geo[pre + o.name] = g; } }); }
  /** the eight regulars, who come in a moment after the board */
  async loadRivals(): Promise<void> {
    const glb = await (await this.loader!).loadAsync(asset("/footballchess/rivals.glb")); if (this.dead) return; this.take(glb.scene, "r:");
    this.busts = WHO.map((n) => { const g = new THREE.Group(), { size, c } = PAINT[n]; for (const [part, color] of Object.entries(c)) { const q = this.geo[`r:${n}_${part}`]; if (!q) continue; const m = new THREE.MeshStandardMaterial({ color, roughness: part === "ink" ? 0.15 : part === "skin" ? 0.5 : 0.6, metalness: part === "gold" ? 0.85 : 0, vertexColors: true }); if (part === "gold") m.roughness = 0.25; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "float ao = vColor.r; diffuseColor.rgb *= mix(vec3(.38, .28, .30), vec3(1.06), smoothstep(.08, .78, ao));"); }; const k = new THREE.Mesh(q, m); k.castShadow = k.receiveShadow = true; g.add(k); } g.scale.setScalar(size * 1.8); const h = new THREE.Group(); h.add(g); return h; });
  }
  /** who sits across the board from you; null = the cup */
  guest(i: number | null) { this.ground?.invite(i === null ? null : this.busts[i] ?? null); this.shadow(); this.draw(); }
  feel(m: Mood) { this.ground?.feel(m); this.draw(); }
  private figure(side: Side, k: number) { const g = new THREE.Group(), n = NAME[k]; for (const [p, i] of [["body", 0], ["trim", 1]] as const) { const q = new THREE.Mesh(this.geo[`${n}_${p}`], this.mats[side * 2 + i]); q.castShadow = q.receiveShadow = true; g.add(q); } g.rotation.y = side ? 0 : Math.PI; return g; }
  private lastShot = 0; private goals: { s: number; post: THREE.MeshStandardMaterial; net: THREE.MeshStandardMaterial }[] = [];
  private goal(s: number) {
    const post = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2, emissive: "#ffffff", emissiveIntensity: 0.12 }), z = s * 4.52, T = 0.95, D = 0.96, bar = (a: number[], b: number[], r = 0.055) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, p.distanceTo(q), 4, 10), post); m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); m.castShadow = true; this.board.add(m); };
    bar([-1.5, 0, z], [-1.5, T, z]); bar([1.5, 0, z], [1.5, T, z]); bar([-1.5, T, z], [1.5, T, z]); for (const x of [-1.5, 1.5]) { bar([x, T, z], [x, T * 0.93, z + s * 0.34], 0.018); bar([x, T * 0.93, z + s * 0.34], [x, 0.02, z + s * D], 0.018); bar([x, 0.02, z], [x, 0.02, z + s * D], 0.018); } bar([-1.5, 0.02, z + s * D], [1.5, 0.02, z + s * D], 0.018);
    post.transparent = true; const t = netting(), net = new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1, color: "#ffffff", opacity: 0.72 }); this.goals.push({ s, post, net });
    const piece = (pts: number[][], nx: number, ny: number, ru: number, rv: number) => { const q = new THREE.PlaneGeometry(1, 1, nx, ny), p = q.attributes.position as THREE.BufferAttribute, uv = q.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i), a = [0, 1, 2].map((k) => (pts[0][k] * (1 - u) + pts[1][k] * u) * (1 - v) + (pts[2][k] * (1 - u) + pts[3][k] * u) * v); p.setXYZ(i, a[0], a[1], a[2]); uv.setXY(i, u * ru, v * rv); } q.computeVertexNormals(); const m = new THREE.Mesh(q, net); m.renderOrder = 5; this.board.add(m); this.nets.push({ m, rest: (p.array as Float32Array).slice(), far: s < 0 }); };
    const y1 = T * 0.93, z1 = z + s * 0.34, z2 = z + s * D; piece([[-1.5, 0.02, z2], [1.5, 0.02, z2], [-1.5, y1, z1], [1.5, y1, z1]], 24, 10, 20, 6.5); piece([[-1.5, y1, z1], [1.5, y1, z1], [-1.5, T, z], [1.5, T, z]], 24, 2, 20, 2.4); for (const x of [-1.5, 1.5]) piece([[x, 0.02, z], [x, 0.02, z2], [x, T, z], [x, y1, z1]], 4, 4, 5, 6);
  }

  /* ---------- where things are ---------- */
  /** Which end is nearest to you. */
  turnTable(s: Side) { if (this.mine === s) return; this.mine = s; this.refit(); }
  private get front() { return this.mine ? -1 : 1; }
  private ballAt(s: number): [number, number, number] { const y = this.home.yaw, c = Math.cos(y), n = Math.sin(y), a = 0.33, b = 0.33; return [X(s) + c * a + n * b, R, Z(s) - n * a + c * b]; }
  /** which way he faces: up the pitch, or half turned to you when the pitch lies on its side */
  private stance(m: Man) { const a = this.sideways ? Math.sign(Math.sin(this.home.yaw)) * 0.85 : 0; return sideOf(m.m) ? a : Math.PI - a; }
  private standAt(m: Man, s: number) { m.at = s; m.g.visible = true; m.g.position.set(X(s), 0, Z(s)); m.r.rotation.set(0, this.stance(m), 0); m.r.scale.setScalar(SIZE); }
  private seat(m: Man): [number, number] { const i = [3, 2, 1, 4, 5, 6].indexOf(kindOf(m.m)), s = sideOf(m.m) ? -1 : 1; return [[-3.35, -2.72, -2.08, 2.08, 2.72, 3.35][i], s * 5.15]; }
  private benched(m: Man) { m.at = -1; const [x, z] = this.seat(m); m.g.visible = true; m.g.position.set(x, 0, z); m.r.rotation.set(0, sideOf(m.m) ? 0.3 : Math.PI + 0.3, 0); m.r.scale.setScalar(0.62); }
  place(p: Pos, only = false) { this.lastShot = 0;
    this.acts = []; this.tripping = false; /* whoever was waiting for a move that is no longer shown waits for ever */ this.freeze = this.slow = this.trauma = 0; this.held = null; this.sparks?.clear(); this.men.forEach((m) => { const s = p.men.indexOf(m.m); if (s < 0) { this.benched(m); if (only) m.g.visible = false; } else this.standAt(m, s); }); this.ball.position.set(...this.ballAt(p.ball)); this.settle(); this.shadow(); this.draw();
  }
  private settle() { for (const n of this.nets) { (n.m.geometry.attributes.position.array as Float32Array).set(n.rest); n.m.geometry.attributes.position.needsUpdate = true; } this.ground?.goal(false); this.ground?.noise(0.06, 0.06); if (!this.isFront) this.at = () => this.home; this.now = { ...this.at() }; this.aim(); }

  /* ---------- moving ---------- */
  private shadow() { this.shade = true; }
  /** nothing is drawn while a page covers the board */
  pause(p: boolean) { this.paused = p; if (!p) this.draw(); }
  draw() { if (!this.raf && !this.dead) { this.lastT = 0; this.raf = requestAnimationFrame(this.tick); } }
  private tick = (t: number) => {
    this.raf = 0; if (this.dead) return; const live = !this.calm && !this.paused, moving = this.acts.length > 0 || this.trauma > 0 || (this.sparks?.busy ?? false) || this.held !== null;
    // at rest the ground is drawn about 30 times a second: smooth enough for a crowd, easy on the battery
    if (live && !moving && this.lastT && t - this.drawnAt < 30) { this.raf = requestAnimationFrame(this.tick); return; }
    const real = Math.min(0.05, this.lastT ? (t - this.lastT) / 1000 : 1 / 60); if (moving && this.lastT && this.govern) { this.late = this.late * 0.93 + (t - this.lastT) * 0.07; if (this.late > 27 && this.px > 1.3) { this.px = Math.max(1.3, this.px * 0.85); this.late = 16; this.gl.setPixelRatio(this.px); this.gl.setSize(this.w, this.h, false); this.ground?.point(this.px); } } this.lastT = this.drawnAt = t;
    let dt = real * this.speed; if (this.freeze > 0) { this.freeze -= real; dt = 0; } else if (this.slow > 0) { this.slow -= real; dt *= 0.28; } this.clock += real;
    for (const a of this.acts.slice()) { if (a.t >= a.d) continue; a.t += a.real ? real * this.speed : dt; const k = clamp(a.t / a.d); if (a.t >= 0) a.f(k); if (a.t >= a.d) { const i = this.acts.indexOf(a); if (i >= 0) this.acts.splice(i, 1); a.done(); } } if (moving || this.acts.length) this.shade = true;
    if (this.isFront && !this.tripping) this.now = { ...this.at() };
    for (const p of this.pulse) { const k = 1 + 0.09 * Math.sin(this.clock * 6); p.scale.setScalar(k); } for (const f of this.flow) { const k = (f.t + this.clock * 0.9 / Math.max(1, f.n * 0.3)) % 1; f.m.position.lerpVectors(f.a, f.b, k); const s = Math.min(1, k * 6, (1 - k) * 6); f.m.scale.setScalar(Math.max(0.01, s)); }
    this.trauma = Math.max(0, this.trauma - real * 1.5); this.sparks?.tick(dt, this.cam.position); this.ground?.tick(real); this.aim(); if (this.ground && this.ground.mood !== "calm") this.shade = true;
    if (this.shade) { this.gl.shadowMap.needsUpdate = true; this.shade = false; } this.gl.render(this.scene, this.cam); this.drawn++; if (live || this.acts.length || this.trauma > 0 || this.sparks?.busy || (!this.paused && (this.pulse.length || this.flow.length))) this.raf = requestAnimationFrame(this.tick);
  };
  private run(d: number, f: (t: number) => void, wait = 0, real = false): Promise<void> { return new Promise((done) => { this.acts.push({ t: -wait, d: this.calm ? d * 0.5 : d, f, done, real }); this.draw(); }); }
  get busy() { return this.acts.length > 0; }
  private shake(k: number) { if (!this.calm) this.trauma = Math.min(1, this.trauma + k); this.draw(); }

  /** Shows one move, which has been played already; `after` is how things stand now. `say` is told each knock as it lands. */
  async act(h: Happened, after: Pos, side: Side, say: (what: Noise) => void, again = false): Promise<void> {
    const me = this.men.get(h.man)!, a = h.from, b = h.to, x0 = me.g.position.x, z0 = me.g.position.z, x1 = X(b), z1 = Z(b, side), far = Math.max(0.01, Math.hypot(x1 - x0, z1 - z0)), hops = kindOf(h.man) === 5, y0 = this.stance(me); this.held = null; this.lastShot = h.what === "goal" ? (side ? 1 : -1) : 0;
    if (h.what === "pass" || h.what === "goal") {
      const [bx, , bz] = this.ballAt(a), shot = h.what === "goal", [cx, , cz] = shot ? [x1 * 0.94, 0, z1 - Math.sign(z1) * 0.06] : this.ballAt(b), dir = Math.atan2(cx - bx, cz - bz), dx = Math.sin(dir), dz = Math.cos(dir), turnTo = Math.atan2(dx, dz); if (this.chalks.children.length) this.mark({});
      const turn = Math.atan2(Math.sin(turnTo - y0), Math.cos(turnTo - y0)) * 0.55; if (shot) { this.ground?.noise(side ? 0.1 : 0.45, side ? 0.45 : 0.1); void this.go(() => this.shotFrom(x0, z0, x1, z1, side, 0, again), 0.42); }
      await this.run(shot ? 0.42 : 0.1, (t) => { const k = out(t); me.r.rotation.set(-0.3 * k * dz, y0 + turn * k, 0.3 * k * dx, "XZY"); }); void this.run(0.3, (t) => { const k = t < 0.3 ? mix(-0.3, 0.42, t / 0.3) : 0.42 * (1 - ease((t - 0.3) / 0.7)); me.r.rotation.set(k * dz, y0 + turn * (1 - t), -k * dx, "XZY"); });
      say("kick"); this.sparks?.puff(bx, bz, shot ? 1.9 : 1.1, "#ffe7ad", 0.3); this.sparks?.trail(true); if (shot) { this.freeze = this.calm ? 0 : 0.07; this.shake(0.3); void this.go(() => this.shotFrom(x0, z0, x1, z1, side, 1, again), 0.5); }
      const d = shot ? 0.24 + far * 0.036 : 0.17 + far * 0.05, up = hops ? 1.15 : shot ? 0 : 0.1, axis = new THREE.Vector3(dz, 0, -dx); let was = 0;
      await this.run(d, (t) => { const k = shot ? t : out(t) * 0.5 + t * 0.5; this.ball.position.set(bx + (cx - bx) * k, R + up * 4 * t * (1 - t) + (shot ? 0.34 * k * k : 0), bz + (cz - bz) * k); this.ballMesh!.rotateOnWorldAxis(axis, (far * (k - was)) / R); was = k; this.sparks?.follow(this.ball.position); });
      if (!shot) { say("set"); this.sparks?.trail(false); this.sparks?.puff(cx, cz, 1.3, "#8fe4ff", 0.36); const mate = this.crew.find((m) => m.at === b); if (mate) void this.squash(mate); return; }
      await this.celebrate(side, x1, say, again); return;
    }
    const vic = h.what === "take" ? this.men.get(h.hit)! : null, took = h.ball; say("lift"); const d = (hops ? 0.44 : 0.2 + far * 0.055) * (vic ? 0.92 : 1), start = this.ball.position.clone(), end = this.ballAt(b), carried = took && start.distanceTo(new THREE.Vector3(...this.ballAt(a))) < 0.05, lift = me.g.position.y; let struck = false; me.at = b; if (vic && far > 0.3) void this.go(() => ({ ...this.home, x: x1 * 0.8, z: z1 * 0.8, d: this.home.d * 0.72, tilt: this.home.tilt - 0.16, oy: this.home.oy * 0.3 }), 0.34);
    const won = vic !== null && took && !carried;
    await this.run(Math.max(0.12, d), (t) => {
      const k = vic ? t * t * (2.2 - 1.2 * t) : ease(t); me.g.position.set(x0 + (x1 - x0) * k, (hops ? Math.sin(t * Math.PI) * 1.35 : Math.min(0.14, 0.5 * Math.sin(t * Math.PI))) + lift * (1 - t), z0 + (z1 - z0) * k); const lean = Math.sin(t * Math.PI) * (vic ? 0.3 : 0.16); me.r.rotation.set(((z1 - z0) / far) * lean * (hops ? 1.5 : 1), y0, (-(x1 - x0) / far) * lean, "XZY");
      if (carried) { this.ball.position.set(start.x + (end[0] - start.x) * k, R + (hops ? Math.sin(t * Math.PI) * 1.15 : 0), start.z + (end[2] - start.z) * k); this.ballMesh!.rotation.x += 0.2; }
      if (vic && !struck && (hops ? t > 0.9 : k > 0.66)) { struck = true; say("hit"); if (!this.calm) this.freeze = won ? 0.13 : 0.09; this.shake(won ? 0.75 : 0.55); const l = Math.hypot(x1 - x0, z1 - z0) || 1; this.sparks?.smash(x1, z1, (x1 - x0) / l, (z1 - z0) / l, sideOf(vic.m) ? ["#b3151b", "#d8302c", "#7d0f14", "#f0bf55"] : ["#f7eedb", "#e4d3ae", "#cf8f2c", "#fffaf0"], this.calm ? 10 : 36); this.ground?.shock(0.3); void this.sendOff(vic, x1 - x0, z1 - z0, say); }
    });
    say("set"); if (!h.offKind) { this.standAt(me, b); if (after.ball === b) this.ball.position.set(...end); } void this.squash(me); if (won) { this.sparks?.puff(end[0], end[2], 2.4, "#ffd75e", 0.5); void this.run(0.34, (t) => { this.ball.position.y = R + Math.sin(t * Math.PI) * 0.5; }); } this.draw();
    if (vic) { await this.run(0.26, () => undefined); void this.go(() => this.home, 0.42); await this.run(0.1, () => undefined); }
    if (h.offKind) { await this.run(0.25, () => undefined); const gone = this.crew.filter((m) => kindOf(m.m) === h.offKind && m.at >= 0 && !after.men.includes(m.m)); if (gone.length) { say("off"); await Promise.all(gone.map((m, i) => this.sendOff(m, 0, 0, say, i * 0.12))); } const bs = this.ball.position.clone(), be = this.ballAt(after.ball); if (bs.distanceTo(new THREE.Vector3(...be)) > 0.1) await this.run(0.35, (t) => this.ball.position.set(bs.x + (be[0] - bs.x) * ease(t), R, bs.z + (be[2] - bs.z) * ease(t))); this.men.forEach((m) => { if (m.at >= 0) this.standAt(m, m.at); }); this.draw(); }
  }
  /** he comes down with his weight */
  private squash(m: Man) { return this.run(0.24, (t) => { const k = Math.sin(t * Math.PI) * (1 - t) * 0.26; m.r.scale.set(SIZE * (1 + k * 0.6), SIZE * (1 - k), SIZE * (1 + k * 0.6)); if (t >= 1) m.r.scale.setScalar(SIZE); }); }
  /** Knocked over, up in the air, and down on his own bench. */
  private sendOff(v: Man, dx: number, dz: number, say: (w: "off") => void, wait = 0) {
    v.at = -1; const p = v.g.position.clone(), [x, z] = this.seat(v), l = Math.hypot(dx, dz) || 1, y0 = v.r.rotation.y, spin = dx || dz ? 12.566 : 0; return this.run(0.74, (t) => { const k = ease(t), up = 4 * t * (1 - t) * 2.3; v.g.position.set(p.x + (x - p.x) * k + (dx / l) * 0.9 * Math.sin(Math.min(1, t * 2) * Math.PI), up, p.z + (z - p.z) * k + (dz / l) * 0.9 * Math.sin(Math.min(1, t * 2) * Math.PI)); v.r.scale.setScalar(mix(SIZE, 0.62, k)); v.r.rotation.set((dz / l) * spin * k, y0 + 0.3 * k, (-dx / l) * spin * k); if (t >= 1) { this.benched(v); if (!wait) say("off"); } }, wait);
  }
  /** low, behind the ball, with the goal in front of you (or behind your own net when it is coming at you) */
  private shotFrom(x0: number, z0: number, x1: number, z1: number, side: Side, k: number, again: boolean): Pose {
    const mine = side === this.mine, dx = x1 - x0, dz = Math.abs(z1 - z0), swing = clamp(Math.atan2(dx, dz) * 0.5, -0.4, 0.4) * (mine ? -1 : 1) * this.front * (this.sideways ? 0 : 1), x = mix((x0 + x1) / 2, x1 * 0.8, k), z = mix((z0 + z1) / 2, z1 * (mine ? 0.98 : 0.86), k), wide = this.sideways ? mix(dz + 3.2, 6, k) : mix(5.2, 4.5, k); return { ...this.spotlight(x, 0.35, z, wide, 3.6), tilt: again ? 0.26 : mix(0.5, 0.34, k), yaw: this.home.yaw + (again ? this.front * 0.95 * (mine ? 1 : -1) * (x1 >= x0 ? 1 : -1) * (this.sideways ? 0.2 : 1) : swing) };
  }
  /** a place to look at, `wide` squares across in the free part of the screen */
  private spotlight(x: number, y: number, z: number, wide: number, tall = 3): Pose { const r = this.room, fw = this.w - r.left - r.right, fh = this.h - r.top - r.bottom, t = Math.tan((FOV * Math.PI) / 360) * 2; return { ...this.home, x, y, z, d: Math.max((wide / t) * (this.h / fw), (tall / t) * (this.h / fh)), ox: this.w / 2 - (r.left + fw / 2), oy: (this.h / 2 - (r.top + fh / 2)) }; }
  private async celebrate(side: Side, x: number, say: (w: "net" | "back") => void, again = false) {
    say("net"); if (!this.calm) { this.slow = 0.3; } this.shake(0.85); this.sparks?.trail(false); const g = this.ground, nets = this.nets.filter((n) => n.far === !side), s = side ? 1 : -1, b0 = this.ball.position.clone(), colors = side ? ["#d8302c", "#ffce4a", "#ffffff", "#8e1116"] : ["#fff6e0", "#ffce4a", "#3fae72", "#ffffff"];
    g?.goal(true); g?.noise(side ? 0.05 : 1, side ? 1 : 0.05); g?.feel(side === this.mine ? "sad" : "happy"); this.sparks?.paper(0, s * 4.6, s, colors, this.calm ? 20 : 150);
    const bulge = this.run(1.3, (t) => { const k = t < 0.1 ? out(t / 0.1) : Math.exp(-(t - 0.1) * 4.5) * Math.cos((t - 0.1) * 21) * 0.8 + 0.2 * (1 - t); for (const n of nets) { const p = n.m.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array; for (let i = 0; i < a.length; i += 3) { const dx = n.rest[i] - x, y = n.rest[i + 1], w = Math.exp(-dx * dx * 1.9) * Math.sin(clamp(y / 0.95) * Math.PI * 0.8 + 0.35); a[i + 2] = n.rest[i + 2] + s * w * k * 0.8; a[i + 1] = y + w * k * 0.16; } p.needsUpdate = true; } const f = Math.min(1, t * 2.4); this.ball.position.set(b0.x, Math.max(R, mix(b0.y, R, f * f) + Math.abs(Math.sin(f * Math.PI * 2)) * 0.1 * (1 - f)), b0.z + s * (0.42 * Math.sin(Math.min(1, t * 7) * Math.PI * 0.5) * (1 - f) + 0.16 * f)); });
    const jump = this.crew.filter((m) => m.at >= 0).map((m, i) => { const mine = sideOf(m.m) === side, p = m.g.position.clone(), y = m.r.rotation.y, lag = 0.06 + 0.05 * (i % 5); return mine ? this.run(1.5, (t) => { m.g.position.y = Math.abs(Math.sin(t * Math.PI * 4)) * 0.62 * (1 - t * 0.6); m.r.rotation.y = y + t * 6.283; m.r.rotation.z = Math.sin(t * Math.PI * 4) * 0.12 * (1 - t); }, lag) : this.run(1.0, (t) => { const k = t < 0.5 ? back(t * 2) : 1; m.r.rotation.x = (sideOf(m.m) ? 1 : -1) * 0.34 * k; m.g.position.set(p.x, 0, p.z); }, lag); });
    await Promise.all([bulge, ...jump]); if (again) return; await this.run(0.25, () => undefined); g?.goal(false); g?.noise(side ? 0.06 : 0.3, side ? 0.3 : 0.06);
  }
  /** back to looking at the whole board, and everybody walks back for the kick-off. */
  async regroup(p: Pos, say: (w: "back") => void) { this.lastShot = 0;
    void this.go(() => this.home, 0.7); this.ground?.feel("calm"); const jobs = this.crew.map((m) => { const s = p.men.indexOf(m.m); if (s < 0) return null; const a = m.g.position.clone(), k0 = m.r.scale.x, rx = m.r.rotation.x, far = Math.hypot(a.x - X(s), a.z - Z(s)); return this.run(0.55, (t) => { const k = ease(t); m.g.position.set(a.x + (X(s) - a.x) * k, Math.sin(t * Math.PI) * Math.min(1, far * 0.3), a.z + (Z(s) - a.z) * k); m.r.scale.setScalar(k0 + (SIZE - k0) * k); m.r.rotation.x = rx * (1 - k); if (t >= 1) say("back"); }, 0.15 + 0.03 * kindOf(m.m)); }); const b = this.ball.position.clone(), e = this.ballAt(p.ball);
    await Promise.all([...jobs, this.run(0.75, (t) => { const k = ease(t); this.ball.position.set(b.x + (e[0] - b.x) * k, R + Math.sin(t * Math.PI) * 1.4, b.z + (e[2] - b.z) * k); })]); this.place(p);
  }
  /** A man who may not do that shakes his head. */
  refuse(s: number) { const m = this.crew.find((q) => q.at === s); if (!m) return; const y = this.stance(m); void this.run(0.34, (t) => { m.r.rotation.y = y + Math.sin(t * 19) * 0.3 * (1 - t); }); }

  /* ---------- lit squares ---------- */
  private tile(to: THREE.Group, t: string, x: number, z: number, size: number, color: string, a = 1, y = 0.012, rot = this.home.yaw) { const m = new THREE.Mesh(this.plane, new THREE.MeshBasicMaterial({ map: this.tex[t], color, transparent: true, opacity: a, depthWrite: false, toneMapped: false })), g = new THREE.Group(); m.rotation.y = rot; m.scale.setScalar(size); m.renderOrder = 1; g.position.set(x, y, z); g.add(m); to.add(g); return g; }
  private arrow(to: THREE.Group, a: number, b: number, side: Side, color: string, moving: boolean) { const x0 = X(a), z0 = Z(a), x1 = X(b), z1 = b >= GOAL ? (side ? 4.75 : -4.75) : Z(b), l = Math.hypot(x1 - x0, z1 - z0), r = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round((l - 0.6) / 0.36)), A = new THREE.Vector3(x0 + ((x1 - x0) / l) * 0.36, 0.024, z0 + ((z1 - z0) / l) * 0.36), B = new THREE.Vector3(x1 - ((x1 - x0) / l) * 0.5, 0.024, z1 - ((z1 - z0) / l) * 0.5); for (let q = 0; q < n; q++) { const m = this.tile(to, "dash", 0, 0, 0.42, color, 1, 0.024, r); m.position.lerpVectors(A, B, (q + 0.5) / n); if (moving) this.flow.push({ m, a: A, b: B, t: q / n, n }); } this.tile(to, "head", x1 - ((x1 - x0) / l) * 0.3, z1 - ((z1 - z0) / l) * 0.3, 0.56, color, 1, 0.026, r); }
  private wipe(g: THREE.Group) { g.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose(); }); g.clear(); }
  mark(k: Marks) {
    this.wipe(this.chalks); this.wipe(this.hov); this.pulse = []; this.flow = []; const c = this.chalks, side = k.chosen !== undefined && k.chosen >= 0 ? sideOf(this.crew.find((q) => q.at === k.chosen)?.m ?? 0) : 0;
    (k.last ?? []).forEach((s, i) => { if (s < GOAL) this.tile(c, "fill", X(s), Z(s), 1, "#ffdf3f", i ? 0.5 : 0.34, 0.008); }); if (k.ball !== undefined && k.ball >= 0) this.tile(c, "ring", X(k.ball), Z(k.ball), 1, "#ffe9a8", 0.85, 0.014);
    if (k.threat) { for (let i = 0; i + 1 < k.threat.length; i++) this.arrow(c, k.threat[i], k.threat[i + 1], k.threatBy ?? 0, "#ff3b24", true); const z = k.threatBy ? 4.98 : -4.98; for (const x of [-1, 0, 1]) this.tile(c, "fill", x, z, 0.96, "#ff3b24", 0.42, 0.012); this.tile(c, "fill", X(k.threat[0]), Z(k.threat[0]), 1, "#ff3b24", 0.5, 0.01); }
    this.men.forEach((m) => { if (m.at >= 0 && m !== this.held) m.g.position.y = m.at === k.chosen ? 0.2 : 0; }); if (k.chosen !== undefined && k.chosen >= 0) { this.tile(c, "fill", X(k.chosen), Z(k.chosen), 1, "#ffd23c", 0.62, 0.011); this.tile(c, "edge", X(k.chosen), Z(k.chosen), 1, "#fff3c0", 1, 0.016); }
    if (k.hint) { this.arrow(c, k.hint[0], k.hint[1], this.mine, "#5fe3ff", true); this.tile(c, "fill", X(k.hint[0]), Z(k.hint[0]), 1, "#5fe3ff", 0.5, 0.01); }
    const fresh: [THREE.Object3D, number][] = []; for (const { s, k: w } of k.to ?? []) { const x = X(s), z = Z(s), far = Math.hypot(x - X(k.chosen ?? 0), z - Z(k.chosen ?? 0)), put = (...a: Parameters<View["tile"]>) => { fresh.push([this.tile(...a), far]); };
      if (w === "run") { put(c, "fill", x, z, 1, "#fff7c8", 0.3, 0.01); put(c, "run", x, z, 1, "#ffffff", 1, 0.016); } else if (w === "pass") { put(c, "fill", x, z, 1, "#39c6ff", 0.42, 0.01); put(c, "pass", x, z, 1, "#aef0ff", 1, 0.016); } else if (w === "take") { put(c, "fill", x, z, 1, "#ff3b24", 0.5, 0.01); put(c, "take", x, z, 1, "#ff6a4d", 1, 0.016); } else { const q = side ? 4.98 : -4.98; for (const gx of [-1, 0, 1]) put(c, "fill", gx, q, 0.98, "#ffcb2e", gx === x ? 0.85 : 0.3, 0.012); const g = this.tile(c, "goal", x, q, 0.95, "#ffffff", 1, 0.03, side ? Math.PI : 0); this.pulse.push(g); this.arrow(c, k.chosen ?? 0, s, side, "#ffd75e", true); } }
    if (fresh.length && !this.calm) { for (const [g] of fresh) g.scale.setScalar(0.01); void this.run(0.3, (t) => { for (const [g, far] of fresh) { const q = clamp((t * 0.3 - far * 0.014) / 0.17); g.scale.setScalar(Math.max(0.01, q >= 1 ? 1 : back(q))); } }, 0, true); }
    if (k.point !== undefined) { const s = k.point; this.pulse.push(this.tile(c, "ring", X(s), s >= GOAL ? -4.98 : Z(s), 1.3, "#ffe27a", 1, 0.03)); } this.shadow(); this.draw();
  }
  /** the mouse is over a square: what would happen there. `s` -1 = nowhere. */
  hover(s: number, chosen: number, side: Side, lit: boolean, show: number[] = []) { this.wipe(this.hov); if (s >= 0) { const z = s >= GOAL ? (side ? 4.98 : -4.98) : Z(s); this.tile(this.hov, "edge", X(s), z, 1, lit ? "#ffffff" : "#ffe9a8", 1, 0.02); if (lit && chosen >= 0 && s < GOAL) this.arrow(this.hov, chosen, s, side, "#ffffff", false); for (const q of show) this.tile(this.hov, "run", X(q), q >= GOAL ? (side ? 4.98 : -4.98) : Z(q), 0.8, "#ffffff", 0.5, 0.018); } this.draw(); }
  private plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  /* ---------- a man in your hand ---------- */
  /** he follows your finger, a little above it */
  drag(s: number, x: number, y: number) { const m = this.held ?? this.crew.find((q) => q.at === s); if (!m) return; this.held = m; const v = new THREE.Vector3((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).unproject(this.cam).sub(this.cam.position), t = (0.3 - this.cam.position.y) / v.y, n = this.home.yaw; m.g.position.set(clamp(this.cam.position.x + v.x * t - Math.sin(n) * 0.25, -4, 4), 0.42, clamp(this.cam.position.z + v.z * t - Math.cos(n) * 0.25, -5.4, 5.4)); this.draw(); }
  /** let go over nothing: he goes back */
  drop() { const m = this.held; if (!m) return; this.held = null; const p = m.g.position.clone(), x = X(m.at), z = Z(m.at); void this.run(0.18, (t) => { const k = out(t); m.g.position.set(mix(p.x, x, k), mix(p.y, 0.2, k), mix(p.z, z, k)); }); }
  /** the square under the finger, wherever the men are */
  under(x: number, y: number): number { const v = new THREE.Vector3((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, 0.5).unproject(this.cam).sub(this.cam.position), t = -this.cam.position.y / v.y, px = this.cam.position.x + v.x * t, pz = this.cam.position.z + v.z * t, c = Math.round(px) + 3, r = Math.round(4 - pz); if (c >= 2 && c <= 4 && Math.abs(pz) > 4.5 && Math.abs(pz) < 5.9) return GOAL + c; return c >= 0 && c < W && r >= 0 && r < H ? r * W + c : -1; }

  /* ---------- the camera ---------- */
  private async go(p: () => Pose, d: number) { const n = ++this.trip, a = { ...this.now }; this.tripping = true; this.at = p; await this.run(d, (t) => { if (n !== this.trip || !this.tripping) return; const b = p(), k = ease(t), turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)); this.now = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), d: mix(a.d, b.d, k), tilt: mix(a.tilt, b.tilt, k), yaw: a.yaw + turn * k, ox: mix(a.ox, b.ox, k), oy: mix(a.oy, b.oy, k) }; }, 0, true); if (n === this.trip) this.tripping = false; }
  private aim() {
    const p = this.now, j = this.trauma ** 2, t = this.clock * 31, sx = j * 0.22 * Math.sin(t * 1.7), sy = j * 0.16 * Math.sin(t * 2.3), c = Math.cos(p.tilt) * p.d; this.cam.position.set(p.x + Math.sin(p.yaw) * c + sx, p.y + Math.sin(p.tilt) * p.d + sy, p.z + Math.cos(p.yaw) * c); this.cam.lookAt(p.x + sx, p.y + sy, p.z); this.cam.rotateZ(j * 0.02 * Math.sin(t * 1.1)); this.cam.setViewOffset(this.w, this.h, p.ox, p.oy, this.w, this.h); this.cam.updateMatrixWorld();
    // from high up the men lean back a little, so you see faces and hands and not the tops of heads; the lower you look from, the straighter they stand
    // you look over the nearer goal: it thins out so your keeper stands clear of it
    for (const g of this.goals) { const k = clamp((Math.cos(p.yaw) * g.s - 0.35) / 0.4) * (this.lastShot === g.s ? 0 : 1); g.post.opacity = 1 - 0.68 * k; g.net.opacity = 0.72 - 0.58 * k; g.post.depthWrite = k < 0.5; }
    this.rim.intensity = this.isFront ? 1.2 : mix(0.12, 1.5, clamp((p.tilt - 0.5) / 0.4)); // low down, the far light would turn the marble white
    const k = LEAN * clamp((p.tilt - 0.35) / 0.65), y = p.yaw; this.leanM.set(1, -Math.sin(y) * k, 0, 0, 0, 1, 0, 0, 0, -Math.cos(y) * k, 1, 0, 0, 0, 0, 1); this.ground?.look(this.home.yaw, this.front, k, 1 - 0.3 * clamp((p.tilt - 0.6) / 0.4));
  }
  private lookFrom() { const y = this.home.yaw, c = Math.cos(y), s = Math.sin(y), a = (x: number, h: number, z: number) => [x * c + z * s, h, -x * s + z * c] as const; this.sun.position.set(...a(-9, 21, 8)); this.rim.position.set(...a(6, 7, -13)); this.coords.forEach((l, i) => { l.visible = i === this.mine && !this.sideways && this.w > 900; }); this.shadow(); }
  /** the board and the men as a picture behind the first page */
  get isOpening() { return this.isFront; }
  opening(on: boolean) { if (on === this.isFront) return; this.isFront = on; if (on) { const t0 = this.clock; this.at = () => { const r = this.room, fw = this.w - r.left - r.right, tall = fw < this.h * 0.8, t = this.calm ? 0 : this.clock - t0; return { ...this.spotlight(0, 0.5, tall ? -0.9 : -0.3, tall ? 8.7 : 11.2, tall ? 7 : 7), tilt: 0.5 + 0.03 * Math.sin(t * 0.21), yaw: 0.34 * Math.sin(t * 0.13 + 0.5) }; }; this.now = { ...this.at() }; this.ground?.noise(0.14, 0.14); } else { this.ground?.noise(0.06, 0.06); void this.go(() => this.home, 0.9); } this.draw(); }
  private refit() { this.fit(this.w, this.h, this.room); }
  /** Fills the free part of the screen (in points) with the board. */
  fit(w: number, h: number, room: Room) {
    const same = w === this.w && h === this.h; this.w = w; this.h = h; this.room = room; if (!same) { this.px = Math.min(typeof devicePixelRatio === "number" ? devicePixelRatio : 1, w * h > 1.4e6 ? 1.5 : 2.5); this.gl.setPixelRatio(this.px); this.gl.setSize(w, h, false); this.ground?.point(this.px); } this.cam.aspect = w / h; this.cam.clearViewOffset(); this.cam.updateProjectionMatrix();
    const fw = w - room.left - room.right, fh = h - room.top - room.bottom, ratio = fh / fw, side = (this.sideways = ratio < (h < 560 ? 1.05 : 0.7)), keep = this.now, yaw = (this.mine ? Math.PI : 0) + (side ? Math.PI / 2 : 0), p: Pose = { x: 0, y: 0, z: 0, d: 30, tilt: 0, yaw, ox: 0, oy: 0 };
    const f = this.front, pts = (side ? [[-3.75, 0, -5.6], [3.75, 0, -5.6], [-3.75, 0, 5.6], [3.75, 0, 5.6]] : [[-3.66, 0, -5.55 * f], [3.66, 0, -5.55 * f], [-3.66, 0, 5.5 * f], [3.66, 0, 5.5 * f], /* the far keeper's raised hands */ [-0.6, 1.75, -4.25 * f], [0.6, 1.75, -4.25 * f]]).map((q) => new THREE.Vector3(...(q as [number, number, number]))); p.tilt = ((side ? 60 : 56 + 11 * clamp((ratio - 1.05) / 0.5) - 14 * clamp((1.05 - ratio) / 0.35)) * Math.PI) / 180; let lo = 10, hi = 90, box = [0, 0, 0, 0];
    for (let i = 0; i < 26; i++) { p.d = (lo + hi) / 2; this.now = p; this.trauma = 0; this.aim(); box = [9, -9, 9, -9]; for (const q of pts) { const v = q.clone().project(this.cam); box = [Math.min(box[0], v.x), Math.max(box[1], v.x), Math.min(box[2], v.y), Math.max(box[3], v.y)]; } if (((box[1] - box[0]) / 2) * w <= fw - 4 && ((box[3] - box[2]) / 2) * h <= fh) hi = p.d; else lo = p.d; }
    // what is left over goes to the far end, where the other player sits
    const size = ((box[3] - box[2]) / 2) * h, spare = fh - size, mid = (1 - (box[2] + box[3]) / 2) * h * 0.5, low = h - room.bottom - size / 2 - spare * (spare > 30 ? 0.2 : 0.5); p.oy = mid - low; p.ox = ((1 + (box[0] + box[1]) / 2) * w) / 2 - (room.left + fw / 2); this.home = p; if (!this.acts.length) for (const m of this.crew) if (m.at >= 0) m.r.rotation.y = this.stance(m); this.lookFrom(); this.now = this.tripping ? keep : { ...this.at() };
    const b = this.ballSquare(); if (b >= 0 && !this.acts.length) this.ball.position.set(...this.ballAt(b)); this.aim(); this.shadow(); this.draw();
  }
  private ballSquare() { let best = -1, d = 0.8; for (const m of this.crew) if (m.at >= 0) { const q = Math.hypot(X(m.at) - this.ball.position.x, Z(m.at) - this.ball.position.z); if (q < d) { d = q; best = m.at; } } return best; }
  /** where a square is on the screen, in points; `up` = how high above the board, `tall` = on the man standing there */
  spot(s: number, up = 0, side: Side = 0): { x: number; y: number } { const k = this.leanM.elements, v = new THREE.Vector3(X(s) + k[4] * up, up, (s >= GOAL ? (side ? 4.9 : -4.9) : Z(s)) + k[6] * up).project(this.cam); return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h }; }
  /** The square meant by a touch: `want` (squares that would do something) are easier to hit than the rest. */
  pick(x: number, y: number, want: number[], side: Side): number {
    const A = this.spot(0), B = this.spot(1), size = Math.hypot(B.x - A.x, B.y - A.y), near = (s: number, r: number) => { const a = this.spot(s, 0, side), full = s < GOAL && this.crew.some((m) => m.at === s), b = full ? this.spot(s, 0.7, side) : a, t = full ? clamp((y - a.y) / (b.y - a.y || 1)) : 0; return Math.hypot(x - (a.x + (b.x - a.x) * t), (y - (a.y + (b.y - a.y) * t)) * 1.05) / (size * r); };
    let best = -1, d = 1; for (const s of want) { const q = near(s, s >= GOAL ? 0.95 : 0.72); if (q < d) { d = q; best = s; } } if (best >= 0) return best; d = 1; for (let s = 0; s < SQ; s++) { const q = near(s, 0.6); if (q < d) { d = q; best = s; } } return best;
  }
  /** A still of one man on his own, for the menus: a piece (side and kind), or one of the eight regulars. */
  picture(what: { side: Side; k: number } | { rival: number }, px = 240): string {
    const bust = "rival" in what, wide = bust ? 1 : 0.86, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, wide, 0.1, 30), g = bust ? this.busts[what.rival] : this.figure(what.side, what.k), l = new THREE.DirectionalLight("#ffe9c4", 2.7), r2 = new THREE.DirectionalLight("#a8d8ff", 1.6), t = new THREE.WebGLRenderTarget(px, Math.round(px / wide), { samples: 4, colorSpace: THREE.SRGBColorSpace }); if (!g) return "";
    const home = g.parent, ry = g.rotation.y, rx = g.rotation.x; g.rotation.y = bust ? 0.24 : 0.32; l.position.set(-3, 5, 4); r2.position.set(4, 3, -4); s.add(g, l, r2, new THREE.HemisphereLight("#ffffff", "#8d8a6a", 0.9)); s.environment = this.scene.environment; s.environmentIntensity = 0.7; if (bust) { c.position.set(0, 2.1, 8.2); c.lookAt(0, 1.3, 0); } else { c.position.set(0, 1.8, 4.9); c.lookAt(0, 0.67, 0); } const cast: THREE.Object3D[] = []; g.traverse((o) => { if (o.castShadow) cast.push(o); o.castShadow = o.receiveShadow = false; });
    const buf = new Uint8Array(t.width * t.height * 4), bg = this.gl.getClearAlpha(); this.gl.setClearAlpha(0); this.gl.setRenderTarget(t); this.gl.clear(); this.gl.render(s, c); this.gl.readRenderTargetPixels(t, 0, 0, t.width, t.height, buf); this.gl.setRenderTarget(null); this.gl.setClearAlpha(bg); t.dispose(); cast.forEach((o) => { o.castShadow = o.receiveShadow = true; }); if (bust) { g.rotation.y = ry; g.rotation.x = rx; if (home) home.add(g); else s.remove(g); } return still(buf, t.width, t.height);
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.acts = []; this.canvas.removeEventListener("webglcontextlost", this.gone); this.scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) { o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) { (m as THREE.MeshStandardMaterial).map?.dispose(); m.dispose(); } } }); this.scene.environment?.dispose(); this.gl.dispose(); }
}
export const rows = H;
