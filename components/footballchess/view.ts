/**
 * The picture: a stone chess table in the park, a marble pitch let into it, twelve carved men and a brass ball.
 * It draws only when something moves. What may be asked of it: place, act, mark, pick, fit, look, picture.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { asset } from "@/lib/gameAsset";
import { leaf, marks, dapple, netting, still } from "./skins";
import { GOAL, H, SQ, W, kindOf, man, sideOf, type Happened, type Pos, type Side } from "@/lib/footballchess/rules";

const NAME = ["", "keeper", "stopper", "winger", "playmaker", "trickster", "striker"], FOV = 24, R = 0.21;
const X = (s: number) => (s >= GOAL ? s - GOAL - 3 : (s % W) - 3), Z = (s: number, side = 0) => (s >= GOAL ? (side ? 5.05 : -5.05) : 4 - Math.floor(s / W));
const ease = (t: number) => t * t * (3 - 2 * t), out = (t: number) => 1 - (1 - t) ** 3, clamp = (t: number) => Math.max(0, Math.min(1, t));
export type Mark = "run" | "pass" | "take" | "goal";
export interface Marks { chosen?: number; to?: { s: number; k: Mark }[]; last?: number[]; /** the way the ball would go into our goal */ threat?: number[]; threatBy?: Side; /** a pulsing ring: tap here */ point?: number }
interface Man { g: THREE.Group; m: number; at: number }

/** What shiny things see: leaves overhead with sky in the gaps, pale ground below. */
function park(): THREE.Scene {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 p; float h(vec3 q){ return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5); }
    void main(){ vec3 d = normalize(p); vec3 c = mix(vec3(.42,.38,.31), vec3(.62,.70,.66), smoothstep(-.15, .15, d.y)); c = mix(c, vec3(.34,.46,.27), smoothstep(.25, .7, d.y)); float g = h(floor(d * 9.)); c += step(.72, g) * smoothstep(.2, .5, d.y) * vec3(1.5, 1.7, 1.8); c += pow(max(dot(d, normalize(vec3(-.55,.75,.35))), 0.), 40.) * vec3(9., 8., 6.); gl_FragColor = vec4(c, 1.); }` })));
  return s;
}

export class View {
  readonly gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(FOV, 1, 1, 80); private sun = new THREE.SpotLight("#ffe9c4", 4.6, 0, 0.42, 0.5, 0);
  private men = new Map<number, Man>(); private crew: Man[] = []; private ball = new THREE.Group(); private ballMesh: THREE.Mesh | null = null; private board = new THREE.Group(); private nets: { m: THREE.Mesh; rest: Float32Array; far: boolean }[] = [];
  private chalks = new THREE.Group(); private tex: Record<string, THREE.Texture> = {}; private geo: Record<string, THREE.BufferGeometry> = {}; private mats: THREE.MeshStandardMaterial[] = [];
  private acts: { t: number; d: number; f: (t: number) => void; done: () => void }[] = []; private raf = 0; private lastT = 0; private dead = false; private shade = true; private w = 1; private h = 1; private zoom = { k: 0, x: 0, z: 0 }; private base = { d: 30, ox: 0, oy: 0 }; private pulse: THREE.Mesh | null = null; private flip: Side = 0; private tilt = 1.06;
  /** quicker for people who asked their phone for less movement */ calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches; speed = 1; lost: () => void = () => undefined; drawn = 0;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = (this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 0.98;
    canvas.addEventListener("webglcontextlost", this.gone); const pm = new THREE.PMREMGenerator(gl), env = park(); this.scene.environment = pm.fromScene(env, 0.03).texture; this.scene.environmentIntensity = 0.5; pm.dispose(); this.scene.background = new THREE.Color("#a79c86");
    const s = this.sun; s.position.set(-11, 20, 7); s.target.position.set(0, 0, 0.2); s.map = dapple(); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.camera.near = 12; s.shadow.camera.far = 34; s.shadow.bias = -0.0008; s.shadow.normalBias = 0.02; s.shadow.radius = 2.5; this.scene.add(s, s.target, new THREE.HemisphereLight("#dfeaf0", "#8d8a6a", 0.75), this.board, this.chalks);
  }
  private gone = (e: Event) => { e.preventDefault(); this.lost(); };

  async load(): Promise<void> {
    const pic = (f: string, srgb = true) => new THREE.TextureLoader().loadAsync(asset(`/footballchess/${f}`)).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
    const [glb, pitch, stone, wood] = await Promise.all([withMeshopt(new GLTFLoader()).then((l) => l.loadAsync(asset("/footballchess/men.glb"))), pic("board.webp"), pic("stone.webp"), pic("wood.webp", false)]); if (this.dead) return; stone.wrapS = stone.wrapT = wood.wrapS = wood.wrapT = THREE.RepeatWrapping; stone.repeat.set(4, 4);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = false) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = cast; q.receiveShadow = true; this.board.add(q); return q; };
    // the table, and the slab standing a finger's width proud of it
    add(new THREE.PlaneGeometry(36, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: stone, roughness: 0.62 }), 0, -0.22, 0); const side = new THREE.MeshStandardMaterial({ color: "#1b3226", roughness: 0.35 }), top = new THREE.MeshStandardMaterial({ map: pitch, roughness: 0.3, color: "#e3dccb" }); const slab = new THREE.BoxGeometry(7.64, 0.24, 11.4); const q = new THREE.Mesh(slab, [side, side, top, side, side, side]); q.position.y = -0.12; q.castShadow = q.receiveShadow = true; this.board.add(q);
    for (const s of [-1, 1]) this.goal(s);
    // the men: boxwood, and boxwood stained red; both with gold leaf
    const grain = (color: string, rough: number, k: number) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, vertexColors: true }); m.onBeforeCompile = (sh) => { sh.uniforms.uWood = { value: wood }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform sampler2D uWood;").replace("#include <color_fragment>", `float wd = texture2D(uWood, vec2(vW.x * 1.1 + vW.z * .8, vW.y * .42)).r; float wr = .5 + .5 * sin((vW.x * 1.3 + vW.z + vW.y * .16 + wd * .12) * 46.); float ao = vColor.r; diffuseColor.rgb *= mix(vec3(.30, .25, .24), vec3(1.06), smoothstep(.12, .82, ao)) * (1. - ${k.toFixed(2)} * (1. - wd) * .9 - ${(k * 0.28).toFixed(3)} * wr);`).replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness + (1. - ao) * .3 - wr * .05;"); }; m.customProgramCacheKey = () => `wood${k}`; return m; };
    const gold = (color: string) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.75, vertexColors: true }); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "float ao = vColor.r; diffuseColor.rgb *= mix(vec3(.28, .2, .16), vec3(1.1), smoothstep(.1, .75, ao));"); }; return m; };
    this.mats = [grain("#f0dcae", 0.4, 0.3), gold("#c68a34"), grain("#a8241b", 0.36, 0.34), gold("#e2b457")]; glb.scene.updateMatrixWorld(true);
    glb.scene.traverse((o) => { if (o instanceof THREE.Mesh) { const g = o.geometry.clone(); if (!(g.attributes.position.array instanceof Float32Array)) { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i); a[i * 3 + 1] = p.getY(i); a[i * 3 + 2] = p.getZ(i); } g.setAttribute("position", new THREE.BufferAttribute(a, 3)); } g.applyMatrix4(o.matrixWorld); const n = g.attributes.normal; if (n) n.needsUpdate = true; this.geo[o.name] = g; } });
    for (const s of [0, 1] as Side[]) for (let k = 1; k <= 6; k++) { const g = this.figure(s, k); this.scene.add(g); const q = { g, m: man(s, k as 1), at: -1 }; this.men.set(q.m, q); this.crew.push(q); }
    const b = (this.ballMesh = new THREE.Mesh(this.geo.ball_trim, new THREE.MeshStandardMaterial({ color: "#f3c552", roughness: 0.2, metalness: 0.85, emissive: "#8a5a0c", emissiveIntensity: 0.35 }))); b.castShadow = true; b.scale.setScalar(R / 0.15); this.ball.add(b); this.scene.add(this.ball);
    this.tex = marks();
    this.leaves(); this.draw();
  }
  private figure(side: Side, k: number) { const g = new THREE.Group(), n = NAME[k]; for (const [p, i] of [["body", 0], ["trim", 1]] as const) { const q = new THREE.Mesh(this.geo[`${n}_${p}`], this.mats[side * 2 + i]); q.castShadow = q.receiveShadow = true; g.add(q); } g.rotation.y = side ? 0 : Math.PI; return g; }
  private goal(s: number) {
    const post = new THREE.MeshStandardMaterial({ color: "#fbf8ee", roughness: 0.3 }), z = s * 4.52, T = 0.86, D = 0.92, bar = (a: number[], b: number[], r = 0.042) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, p.distanceTo(q), 4, 10), post); m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); m.castShadow = true; this.board.add(m); };
    bar([-1.5, 0, z], [-1.5, T, z]); bar([1.5, 0, z], [1.5, T, z]); bar([-1.5, T, z], [1.5, T, z]); for (const x of [-1.5, 1.5]) { bar([x, T, z], [x, T * 0.93, z + s * 0.34], 0.018); bar([x, T * 0.93, z + s * 0.34], [x, 0.02, z + s * D], 0.018); bar([x, 0.02, z], [x, 0.02, z + s * D], 0.018); } bar([-1.5, 0.02, z + s * D], [1.5, 0.02, z + s * D], 0.018);
    const t = netting(), net = new THREE.MeshStandardMaterial({ map: t, alphaMap: null, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1, color: "#fffdf4", opacity: 0.85 });
    const piece = (pts: number[][], nx: number, ny: number, ru: number, rv: number) => { const q = new THREE.PlaneGeometry(1, 1, nx, ny), p = q.attributes.position as THREE.BufferAttribute, uv = q.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i), a = [0, 1, 2].map((k) => (pts[0][k] * (1 - u) + pts[1][k] * u) * (1 - v) + (pts[2][k] * (1 - u) + pts[3][k] * u) * v); p.setXYZ(i, a[0], a[1], a[2]); uv.setXY(i, u * ru, v * rv); } q.computeVertexNormals(); const m = new THREE.Mesh(q, net); m.renderOrder = 5; this.board.add(m); this.nets.push({ m, rest: (p.array as Float32Array).slice(), far: s < 0 }); };
    const y1 = T * 0.93, z1 = z + s * 0.34, z2 = z + s * D; piece([[-1.5, 0.02, z2], [1.5, 0.02, z2], [-1.5, y1, z1], [1.5, y1, z1]], 14, 6, 22, 7); piece([[-1.5, y1, z1], [1.5, y1, z1], [-1.5, T, z], [1.5, T, z]], 10, 1, 22, 2.6); for (const x of [-1.5, 1.5]) piece([[x, 0.02, z], [x, 0.02, z2], [x, T, z], [x, y1, z1]], 3, 3, 5, 6);
  }
  private leaves() {
    const t = leaf(), m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }), q = new THREE.PlaneGeometry(1, 1, 6, 6).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.05 + 0.26 * p.getX(i) ** 2 + 0.16 * p.getZ(i) ** 2 + 0.1 * p.getX(i) * p.getZ(i)); q.computeVertexNormals();
    for (const [x, y, z, r, k, tint] of [[-3.35, 0, -5.9, 0.7, 1.25, "#ffffff"], [3.9, -0.22, -7.1, 2.4, 1.5, "#ffe0b0"], [-1.2, -0.22, -7.6, 4, 1.2, "#e8c48a"], [2.9, -0.22, 7.2, 1.2, 1.5, "#fff0c8"], [-3.4, -0.22, 7.9, 5.1, 1.25, "#eab77a"], [0.9, -0.22, -9, 0.2, 1.4, "#ffffff"], [-2.6, -0.22, -9.6, 1.9, 1.5, "#ffd9a0"], [1.0, -0.22, 9.4, 3.3, 1.4, "#ffe0b0"]] as [number, number, number, number, number, string][]) { const l = new THREE.Mesh(q, tint === "#ffffff" ? m : Object.assign(m.clone(), { color: new THREE.Color(tint) })); l.position.set(x, y, z); l.rotation.y = r; l.scale.setScalar(k * 0.8); l.castShadow = l.receiveShadow = true; this.board.add(l); }
  }

  /* ---------- where things are ---------- */
  /** Which end is nearest to you. */
  turnTable(s: Side) { this.flip = s; this.aim(); this.draw(); }
  private ballAt(s: number): [number, number, number] { const f = this.flip ? -1 : 1; return [X(s) + 0.31 * f, R, Z(s) + 0.31 * f]; }
  private standAt(m: Man, s: number, has: boolean) { const f = this.flip ? -1 : 1; m.at = s; m.g.visible = true; m.g.position.set(X(s) - (has ? 0.05 * f : 0), 0, Z(s) - (has ? 0.06 * f : 0)); m.g.rotation.set(0, sideOf(m.m) ? 0 : Math.PI, 0); m.g.scale.setScalar(1.04); }
  private seat(m: Man): [number, number] { const i = [3, 2, 1, 4, 5, 6].indexOf(kindOf(m.m)), s = sideOf(m.m) ? -1 : 1; return [[-3.3, -2.65, -2.0, 2.0, 2.65, 3.3][i], s * 5.2]; }
  private benched(m: Man) { m.at = -1; const [x, z] = this.seat(m); m.g.visible = true; m.g.position.set(x, 0, z); m.g.rotation.set(0, sideOf(m.m) ? 0.3 : Math.PI + 0.3, 0); m.g.scale.setScalar(0.6); }
  place(p: Pos, only = false) {
    this.men.forEach((m) => { const s = p.men.indexOf(m.m); if (s < 0) { this.benched(m); if (only) m.g.visible = false; } else this.standAt(m, s, s === p.ball); }); this.ball.position.set(...this.ballAt(p.ball)); this.settle(); this.shadow(); this.draw();
  }
  private settle() { for (const n of this.nets) { (n.m.geometry.attributes.position.array as Float32Array).set(n.rest); n.m.geometry.attributes.position.needsUpdate = true; } this.board.position.set(0, 0, 0); this.zoom.k = 0; this.aim(); }

  /* ---------- moving ---------- */
  private shadow() { this.shade = true; }
  draw() { if (!this.raf && !this.dead) { this.lastT = 0; this.raf = requestAnimationFrame(this.tick); } }
  private tick = (now: number) => {
    this.raf = 0; if (this.dead) return; const dt = Math.min(0.05, this.lastT ? (now - this.lastT) / 1000 : 1 / 60) * this.speed; this.lastT = now;
    for (const a of this.acts.slice()) { if (a.t >= a.d) continue; a.t += dt; const t = clamp(a.t / a.d); if (a.t >= 0) a.f(t); if (a.t >= a.d) { this.acts.splice(this.acts.indexOf(a), 1); a.done(); } } if (this.acts.length) this.shade = true;
    if (this.pulse) { const k = 1 + 0.09 * Math.sin(now / 170); this.pulse.scale.setScalar(k); }
    if (this.shade) { this.gl.shadowMap.needsUpdate = true; this.shade = false; } this.gl.render(this.scene, this.cam); this.drawn++; if (this.acts.length || this.pulse) this.raf = requestAnimationFrame(this.tick);
  };
  private run(d: number, f: (t: number) => void, wait = 0): Promise<void> { return new Promise((done) => { this.acts.push({ t: -wait, d: this.calm ? d * 0.5 : d, f, done }); this.draw(); }); }
  get busy() { return this.acts.length > 0; }
  /** A knock through the whole table. */
  private shudder(k: number) { const a = Math.random() * 6; return this.run(0.42, (t) => { const e = (1 - t) ** 2 * k * Math.sin(t * 46); this.board.position.set(Math.cos(a) * e, 0, Math.sin(a) * e); if (t >= 1) this.board.position.set(0, 0, 0); }); }

  /** Shows one move, which has been played already; `after` is how things stand now. `say` is told each knock as it lands. */
  async act(h: Happened, after: Pos, side: Side, say: (what: "lift" | "set" | "hit" | "kick" | "net" | "off" | "back") => void): Promise<void> {
    const me = this.men.get(h.man)!, a = h.from, b = h.to, x0 = X(a), z0 = Z(a), x1 = X(b), z1 = Z(b, side), far = Math.hypot(x1 - x0, z1 - z0), hops = kindOf(h.man) === 5;
    if (h.what === "pass" || h.what === "goal") {
      say("kick"); const [bx, , bz] = this.ballAt(a), [cx, , cz] = h.what === "pass" ? this.ballAt(b) : [x1 * 0.92, 0, z1], d = h.what === "pass" ? 0.2 + far * 0.055 : 0.16 + far * 0.03, dir = Math.atan2(cx - bx, cz - bz), up = hops ? 1.1 : 0; void this.run(0.22, (t) => { me.g.rotation.x = Math.sin(t * Math.PI) * 0.16 * (sideOf(h.man) ? 1 : -1); });
      await this.run(d, (t) => { const k = h.what === "pass" ? out(t) * 0.5 + t * 0.5 : t; this.ball.position.set(bx + (cx - bx) * k, R + up * 4 * t * (1 - t), bz + (cz - bz) * k); this.ballMesh!.rotation.set(0, 0, 0); this.ballMesh!.rotateOnWorldAxis(new THREE.Vector3(Math.cos(dir), 0, -Math.sin(dir)), (far * k) / R); });
      if (h.what === "pass") { say("set"); this.men.forEach((m) => { if (m.at >= 0) this.standAt(m, m.at, m.at === b); }); this.draw(); return; }
      await this.celebrate(side, x1, say); return;
    }
    const vic = h.what === "take" ? this.men.get(h.hit)! : null, took = h.ball; say("lift"); const d = hops ? 0.42 : 0.2 + far * 0.06, start = this.ball.position.clone(), end = this.ballAt(b), carried = took && start.distanceTo(new THREE.Vector3(...this.ballAt(a))) < 0.05; let struck = false; me.at = b;
        await this.run(d, (t) => {
      const k = ease(t); me.g.position.set(x0 + (x1 - x0) * k, hops ? Math.sin(t * Math.PI) * 1.25 : Math.min(0.1, 0.4 * Math.sin(t * Math.PI)), z0 + (z1 - z0) * k); const lean = Math.sin(t * Math.PI) * 0.13, y = sideOf(h.man) ? 0 : Math.PI; me.g.rotation.set(((z1 - z0) / far) * lean * (hops ? 2 : 1), y, (-(x1 - x0) / far) * lean, "XZY");
      if (carried) { this.ball.position.set(start.x + (end[0] - start.x) * k, R + (hops ? Math.sin(t * Math.PI) * 1.1 : 0), start.z + (end[2] - start.z) * k); this.ballMesh!.rotation.x += 0.2; }
      if (vic && !struck && (hops ? t > 0.9 : k > 0.72)) { struck = true; say("hit"); void this.shudder(0.035); void this.sendOff(vic, x1 - x0, z1 - z0, say); }
    });
    say("set"); if (!h.offKind) { this.standAt(me, b, after.ball === b); if (after.ball === b) this.ball.position.set(...end); } this.draw();
    if (h.offKind) { await this.run(0.25, () => undefined); const gone = this.crew.filter((m) => kindOf(m.m) === h.offKind && m.at >= 0 && !after.men.includes(m.m)); if (gone.length) { say("off"); await Promise.all(gone.map((m, i) => this.sendOff(m, 0, 0, say, i * 0.12))); } const bs = this.ball.position.clone(), be = this.ballAt(after.ball); if (bs.distanceTo(new THREE.Vector3(...be)) > 0.1) await this.run(0.35, (t) => this.ball.position.set(bs.x + (be[0] - bs.x) * ease(t), R, bs.z + (be[2] - bs.z) * ease(t))); this.men.forEach((m) => { if (m.at >= 0) this.standAt(m, m.at, m.at === after.ball); }); this.draw(); }
  }
  /** Knocked over, up in the air, and down on his own bench. */
  private sendOff(v: Man, dx: number, dz: number, say: (w: "off") => void, wait = 0) {
    v.at = -1; const p = v.g.position.clone(), [x, z] = this.seat(v), l = Math.hypot(dx, dz) || 1, y0 = v.g.rotation.y, spin = dx || dz ? 6.283 : 0; return this.run(0.62, (t) => { const k = ease(t), up = 4 * t * (1 - t) * 1.7; v.g.position.set(p.x + (x - p.x) * k + (dx / l) * 0.35 * Math.sin(Math.min(1, t * 3) * Math.PI) * 0.5, up, p.z + (z - p.z) * k); v.g.scale.setScalar(0.98 - 0.38 * k); v.g.rotation.set((dz / l) * spin * k, y0 + 0.3 * k, (-dx / l) * spin * k); if (t >= 1) { this.benched(v); if (!wait) say("off"); } }, wait);
  }
  private async celebrate(side: Side, x: number, say: (w: "net" | "back") => void) {
    say("net"); void this.shudder(0.09); const nets = this.nets.filter((n) => n.far === !side), s = side ? 1 : -1, b0 = this.ball.position.clone();
    const look = this.zoom, bulge = this.run(1.0, (t) => { const k = t < 0.12 ? t / 0.12 : Math.exp(-(t - 0.12) * 5) * Math.cos((t - 0.12) * 20) * 0.9 + 0.1 * (1 - t); for (const n of nets) { const p = n.m.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array; for (let i = 0; i < a.length; i += 3) { const dx = n.rest[i] - x, y = n.rest[i + 1], w = Math.exp(-dx * dx * 1.6) * Math.sin(clamp(y / 0.86) * Math.PI * 0.85 + 0.25); a[i + 2] = n.rest[i + 2] + s * w * k * 0.42; a[i + 1] = y + w * k * 0.08; } p.needsUpdate = true; } this.ball.position.set(b0.x, R, b0.z + s * 0.12 * Math.sin(Math.min(1, t * 4) * Math.PI)); });
    void this.run(0.35, (t) => { look.k = ease(t); look.x = x * 0.5; look.z = s * 2.6; this.aim(); });
    const jump = this.crew.filter((m) => m.at >= 0).map((m, i) => { const mine = sideOf(m.m) === side, p = m.g.position.clone(), y = m.g.rotation.y, lag = 0.1 + 0.05 * (i % 5); return mine ? this.run(1.15, (t) => { m.g.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.42 * (1 - t * 0.6); m.g.rotation.y = y + Math.sin(t * Math.PI * 3) * 0.35 * (1 - t); }, lag) : this.run(1.0, (t) => { const k = ease(Math.min(1, t * 1.8)); m.g.rotation.x = (sideOf(m.m) ? 1 : -1) * 0.24 * k; m.g.position.set(p.x, 0, p.z); }, lag); });
    await Promise.all([bulge, ...jump]); void this.run(0.4, (t) => { look.k = 1 - ease(t); this.aim(); });
  }
  /** Everybody walks back for the kick-off. */
  async regroup(p: Pos, say: (w: "back") => void) {
    const jobs = this.crew.map((m) => { const s = p.men.indexOf(m.m); if (s < 0) return null; const a = m.g.position.clone(), k0 = m.g.scale.x, rx = m.g.rotation.x, far = Math.hypot(a.x - X(s), a.z - Z(s)); return this.run(0.55, (t) => { const k = ease(t); m.g.position.set(a.x + (X(s) - a.x) * k, Math.sin(t * Math.PI) * Math.min(1, far * 0.3), a.z + (Z(s) - a.z) * k); m.g.scale.setScalar(k0 + (0.98 - k0) * k); m.g.rotation.x = rx * (1 - k); if (t >= 1) say("back"); }, 0.03 * kindOf(m.m)); }); const b = this.ball.position.clone(), e = this.ballAt(p.ball);
    await Promise.all([...jobs, this.run(0.6, (t) => { const k = ease(t); this.ball.position.set(b.x + (e[0] - b.x) * k, R + Math.sin(t * Math.PI) * 0.9, b.z + (e[2] - b.z) * k); })]); this.place(p);
  }
  /** A man who may not do that shakes his head. */
  shake(s: number) { const m = this.crew.find((q) => q.at === s); if (!m) return; const y = sideOf(m.m) ? 0 : Math.PI; void this.run(0.32, (t) => { m.g.rotation.y = y + Math.sin(t * 19) * 0.16 * (1 - t); }); }

  /* ---------- chalk ---------- */
  mark(k: Marks) {
    this.chalks.clear(); this.pulse = null; const lay = (t: string, x: number, z: number, size: number, color: string, y = 0.012, rot = 0, a = 1) => { const m = new THREE.Mesh(this.plane, new THREE.MeshBasicMaterial({ map: this.tex[t], color, transparent: true, opacity: a, depthWrite: false, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = rot; m.scale.setScalar(size); const g = new THREE.Group(); g.position.copy(m.position); m.position.set(0, 0, 0); g.add(m); this.chalks.add(g); return m; };
    for (const s of k.last ?? []) if (s < GOAL) lay("square", X(s), Z(s), 1, "#ffe08a", 0.008, 0, 0.8);
    if (k.threat) for (let i = 0; i + 1 < k.threat.length; i++) { const a = k.threat[i], b = k.threat[i + 1], x0 = X(a), z0 = Z(a), x1 = X(b), z1 = b >= GOAL ? (k.threatBy ? 4.6 : -4.6) : Z(b), l = Math.hypot(x1 - x0, z1 - z0), r = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.floor((l - 0.7) / 0.3)); for (let q = 0; q < n; q++) { const t = (0.42 + (q + 0.5) * ((l - 0.75) / n)) / l; lay("dash", x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.3, "#ff8a5c", 0.02, r); } lay("head", x1 - ((x1 - x0) / l) * 0.32, z1 - ((z1 - z0) / l) * 0.32, 0.42, "#ff8a5c", 0.022, r); }
    this.men.forEach((m) => { if (m.at >= 0) m.g.position.y = m.at === k.chosen ? 0.13 : 0; }); if (k.chosen !== undefined && k.chosen >= 0) lay("ring", X(k.chosen), Z(k.chosen), 1.04, "#ffd75e", 0.016);
    for (const { s, k: w } of k.to ?? []) { const side = this.men.size && k.chosen !== undefined && k.chosen >= 0 ? sideOf(this.crew.find((q) => q.at === k.chosen)?.m ?? 0) : 0; if (w === "run") lay("run", X(s), Z(s), 1, "#ffffff", 0.016); else if (w === "pass") { lay("ring", X(s), Z(s), 1.02, "#ffffff", 0.016); lay("ring", X(s), Z(s), 0.86, "#ffffff", 0.016, 2); } else if (w === "take") lay("take", X(s), Z(s), 1.1, "#ffb08a", 0.016); else lay("goal", X(s), side ? 4.98 : -4.98, 0.92, "#ffd75e", 0.02); }
    if (k.point !== undefined) { const s = k.point; this.pulse = lay("ring", X(s), s >= GOAL ? -4.98 : Z(s), 1.18, "#ffd75e", 0.03); }
    this.shadow(); this.draw();
  }
  private plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  /* ---------- the camera ---------- */
  private aim() {
    const f = this.flip ? -1 : 1, z = this.zoom, k = z.k, d = this.base.d * (1 - 0.24 * k), tx = z.x * k, tz = z.z * k; this.cam.position.set(tx, Math.sin(this.tilt) * d, tz + Math.cos(this.tilt) * d * f); this.cam.lookAt(tx, 0, tz); this.cam.setViewOffset(this.w, this.h, this.base.ox * (1 - k), this.base.oy * (1 - k * 0.6), this.w, this.h); this.cam.updateMatrixWorld();
  }
  /** Fills the space between the top and the bottom of the screen (in points) with the board. */
  fit(w: number, h: number, top: number, bottom: number) {
    this.w = w; this.h = h; const px = Math.min(typeof devicePixelRatio === "number" ? devicePixelRatio : 1, 2.5); this.gl.setPixelRatio(px); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); const wasK = this.zoom.k; this.zoom.k = 0; this.base.ox = this.base.oy = 0;
    const pts = [[-3.6, 0, -5.7], [3.6, 0, -5.7], [-3.6, 0, 5.62], [3.6, 0, 5.62], [-3.3, 1.0, -5.4], [3.3, 1.0, -5.4]].map((p) => new THREE.Vector3(...(p as [number, number, number]))); this.tilt = ((58 + 6 * clamp(((h - top - bottom) / w - 1.25) / 0.55)) * Math.PI) / 180; let lo = 12, hi = 70, box = [0, 0, 0, 0];
    for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; this.base.d = d; this.aim(); box = [9, -9, 9, -9]; for (const p of pts) { const q = p.clone(); if (this.flip) { q.x = -q.x; q.z = -q.z; } q.project(this.cam); box = [Math.min(box[0], q.x), Math.max(box[1], q.x), Math.min(box[2], q.y), Math.max(box[3], q.y)]; } if (((box[1] - box[0]) / 2) * w <= w - 6 && ((box[3] - box[2]) / 2) * h <= h - top - bottom) hi = d; else lo = d; }
    const mid = (1 - (box[2] + box[3]) / 2) * h * 0.5; this.base.oy = mid - (top + (h - bottom)) / 2; this.zoom.k = wasK; this.aim(); this.shadow(); this.draw();
  }
  /** where a square is on the screen, in points; `up` = how high above the board */
  spot(s: number, up = 0, side: Side = 0): { x: number; y: number } { const v = new THREE.Vector3(X(s), up, s >= GOAL ? (side ? 4.9 : -4.9) : Z(s)).project(this.cam); return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h }; }
  /** The square meant by a touch: `want` (squares that would do something) are easier to hit than the rest. */
  pick(x: number, y: number, want: number[], side: Side): number {
    const size = Math.abs(this.spot(1).x - this.spot(0).x), near = (s: number, r: number) => { const a = this.spot(s, 0, side), full = s < GOAL && this.crew.some((m) => m.at === s), b = full ? this.spot(s, 0.75, side) : a, t = full ? clamp((y - a.y) / (b.y - a.y || 1)) : 0; return Math.hypot(x - a.x, (y - (a.y + (b.y - a.y) * t)) * 1.05) / (size * r); };
    let best = -1, d = 1; for (const s of want) { const q = near(s, 0.72); if (q < d) { d = q; best = s; } } if (best >= 0) return best; d = 1; for (let s = 0; s < SQ; s++) { const q = near(s, 0.6); if (q < d) { d = q; best = s; } } return best;
  }
  /** A still of one man on his own, for the menus. */
  picture(side: Side, k: number, px = 220): string {
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, 0.86, 0.1, 30), g = this.figure(side, k), l = new THREE.DirectionalLight("#ffe9c4", 2.6), t = new THREE.WebGLRenderTarget(px, Math.round(px / 0.86), { samples: 4, colorSpace: THREE.SRGBColorSpace });
    g.rotation.y = 0.32; l.position.set(-3, 5, 4); s.add(g, l, new THREE.HemisphereLight("#ffffff", "#8d8a6a", 0.9)); s.environment = this.scene.environment; s.environmentIntensity = 0.6; c.position.set(0, 1.75, 4.6); c.lookAt(0, 0.62, 0); g.traverse((o) => { o.castShadow = o.receiveShadow = false; });
    const buf = new Uint8Array(t.width * t.height * 4), bg = this.gl.getClearAlpha(); this.gl.setClearAlpha(0); this.gl.setRenderTarget(t); this.gl.clear(); this.gl.render(s, c); this.gl.readRenderTargetPixels(t, 0, 0, t.width, t.height, buf); this.gl.setRenderTarget(null); this.gl.setClearAlpha(bg); t.dispose(); return still(buf, t.width, t.height);
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.canvas.removeEventListener("webglcontextlost", this.gone); this.scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) { (m as THREE.MeshStandardMaterial).map?.dispose(); m.dispose(); } } }); this.scene.environment?.dispose(); this.gl.dispose(); }
}
export const rows = H;
