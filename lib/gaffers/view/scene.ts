/**
 * lib/gaffers/view/scene.ts — shows a Gaffers match (Leo, 24 Dec 2026).
 * It only draws. The engine (../sim) decides everything; this reads its state
 * twenty times a second, smooths between steps, and dresses up what happened.
 * `me` is whoever is holding the phone: always blue, always at the bottom.
 */
import type * as THREE from "three";
import { CARDS, type CardId, type PlayerStats, type TacticStats } from "../cards";
import { DEPLOY_SECS, GOAL_HALF, HALF_L, HALF_W, NERVE, canPlace, lineOf, snapPlace, type Ev, type Match, type Side } from "../sim";
import { BLUE, ORANGE, buildArena, skyDome, type Arena } from "./arena";
import { frame, type Fit } from "./camera";
import { Bars, Particles, Rings, SHAPE } from "./fx";
import { clipFor, loadLibrary, makeFigure, type Figure, type Library } from "./figures";

type T3 = typeof THREE;
/** Players are drawn bigger than life so a phone can read them. */
export const FIG = 1.76;
const BALL_R = 0.3;
const STATIC = new Set<CardId>(["dummies", "ballmachine"]);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

interface Snap { x: number; y: number }
interface Actor {
  id: number; side: Side; card: CardId | "keeper"; fig: Figure; now: Snap; was: Snap; face: number; hp: number; ghost: number; flash: number; squash: number; sqV: number;
  base: string; one: string; oneT: number; acts: Map<string, THREE.AnimationAction>; landed: boolean; act: string; lean: number; barA: number; dying: number; deploy: number; stun: number; bang: number; v: number; nudgeX: number; nudgeZ: number; seed: number;
}
/** The moment in each recording when the foot (or hand) meets the ball. */
const HIT: Record<string, number> = { shot_r: 0.42, pass_inside: 0.43, poke_tackle: 0.25, sliding_tackle: 0.39, throw_out: 0.49, volley: 0.51, kick_r: 1.38 };
/** How fast a man covers ground when the clip plays at normal speed. */
const PACE: Record<string, number> = { jog: 1.35, run: 1.75, sprint: 3.1, dribble_run: 1.7 };

export interface Ghost { card: CardId; x: number; y: number }
export interface ViewOptions { quality?: number; reduceMotion?: boolean }

export class MatchView {
  T: T3; renderer: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; arena: Arena; lib: Library;
  parts: Particles; rings: Rings; bars: Bars; time = 0; f = 1;
  private actors = new Map<number, Actor>(); private leaving: Actor[] = []; private pool = new Map<string, Figure[]>(); private keepers: [Actor, Actor];
  private ball: THREE.Group; private ballMesh: THREE.Mesh; private bNow = { x: 0, y: 0, z: 0 }; private bWas = { x: 0, y: 0, z: 0 }; private bShow = { x: 0, y: 0, z: 0 }; private tick = -1; private trail: { x: number; y: number; z: number }[] = []; private trailMesh: THREE.Mesh; private trailHot = 0;
  private arrow: THREE.Mesh; private fit: Fit = { x: 0, y: 40, z: 20, look: [0, 0, 0] }; private W = 1; private H = 1; private trauma = 0; private punch = 0; private freeze = 0; private goalT = -1; private goalSide: Side = 0; private mood = 0; private wantMood = 0; private margins: [number, number] = [0.075, 0.2];
  private balls: THREE.InstancedMesh; private forbid: THREE.Mesh; private front: THREE.Mesh; private ghosts = new Map<CardId, Figure[]>(); private ghost: Ghost | null = null; private ghostOk = false; private forbidA = 0;
  private props: { mesh: THREE.Object3D; t: number; life: number; step(t: number, f: number): void }[] = []; private nerve: [number, number] = [1, 1]; private nerveGhost: [number, number] = [1, 1]; private dpr = 1; private slow = 0; private cols: { blue: THREE.Color; orange: THREE.Color; low: THREE.Color }; private V: THREE.Vector3; private reduce: boolean; private me: Side; private intro = 0;

  private constructor(T: T3, canvas: HTMLCanvasElement, lib: Library, me: Side, o: ViewOptions) {
    this.T = T; this.lib = lib; this.me = me; this.f = me === 0 ? 1 : -1; this.reduce = !!o.reduceMotion; const q = o.quality ?? 1;
    const r = (this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })); r.shadowMap.enabled = true; r.shadowMap.type = q >= 1 ? T.PCFSoftShadowMap : T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.14; this.dpr = Math.min(typeof devicePixelRatio === "number" ? devicePixelRatio : 1, q >= 1 ? 2 : 1.5);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(27, 1, 1, 420); this.arena = buildArena(T, q); this.scene.add(this.arena.group, skyDome(T, this.arena)); this.scene.fog = new T.Fog(this.arena.sky.fog, 90, 230);
    this.parts = new Particles(T); this.rings = new Rings(T); this.bars = new Bars(T); this.scene.add(this.parts.mesh, this.rings.mesh, this.bars.mesh); this.V = new T.Vector3();
    this.cols = { blue: new T.Color("#4da0ff"), orange: new T.Color("#ff8432"), low: new T.Color("#ff4a4a") };
    // The ball: white with inked panels, plus a shine.
    const bg = new T.IcosahedronGeometry(BALL_R, 4), pc = new Float32Array(bg.attributes.position.count * 3), ico = new T.IcosahedronGeometry(1, 0).attributes.position, dirs: THREE.Vector3[] = [];
    for (let i = 0; i < ico.count; i++) { const v = new T.Vector3().fromBufferAttribute(ico, i).normalize(); if (!dirs.some((d) => d.dot(v) > 0.99)) dirs.push(v); }
    for (let i = 0; i < pc.length / 3; i++) { this.V.fromBufferAttribute(bg.attributes.position, i).normalize(); const n = Math.max(...dirs.map((d) => d.dot(this.V))); const k = n > 0.925 ? 0.05 : 1; pc.set([k, k, k * (k < 1 ? 1.4 : 1)], i * 3); }
    bg.setAttribute("color", new T.BufferAttribute(pc, 3)); this.ballMesh = new T.Mesh(bg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: "#ffffff", emissiveIntensity: 0.12 })); this.ballMesh.castShadow = true; this.ball = new T.Group(); this.ball.add(this.ballMesh); this.scene.add(this.ball);
    const tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(new Float32Array(20 * 2 * 3), 3)); tg.setAttribute("aA", new T.BufferAttribute(new Float32Array(20 * 2), 1)); const ix: number[] = []; for (let i = 0; i < 19; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ix);
    this.trailMesh = new T.Mesh(tg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uC: { value: new T.Color("#ffffff") } }, vertexShader: "attribute float aA; varying float a; void main(){ a = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform vec3 uC; varying float a; void main(){ gl_FragColor = vec4(mix(uC, vec3(1.0), a * a * 0.8), a * 0.85);\n#include <colorspace_fragment>\n}" })); this.trailMesh.frustumCulled = false; this.trailMesh.renderOrder = 4; this.scene.add(this.trailMesh);
    const ag = new T.ConeGeometry(0.34, 0.5, 4); ag.rotateX(Math.PI); this.arrow = new T.Mesh(ag, new T.MeshBasicMaterial({ color: "#ffe14a" })); this.scene.add(this.arrow);
    this.balls = new T.InstancedMesh(new T.SphereGeometry(0.2, 10, 8), new T.MeshStandardMaterial({ color: "#fff7dc", roughness: 0.4, emissive: "#fff2c0", emissiveIntensity: 0.35 }), 24); this.balls.frustumCulled = false; this.balls.count = 0; this.scene.add(this.balls);
    // The half you may not use yet.
    this.forbid = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 }, uT: { value: 0 } }, vertexShader: "varying vec3 w; varying vec2 u; void main(){ u = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }", fragmentShader: "uniform float uA; uniform float uT; varying vec3 w; varying vec2 u; void main(){ float s = smoothstep(0.42, 0.5, abs(fract((w.x + w.z) * 0.42 - uT * 0.25) - 0.5) * 2.0 * 0.6 + 0.12); gl_FragColor = vec4(mix(vec3(0.75, 0.02, 0.06), vec3(1.0, 0.16, 0.14), s), uA * (0.24 + 0.14 * s));\n#include <colorspace_fragment>\n}" })); this.forbid.rotation.x = -Math.PI / 2; this.forbid.position.y = 0.02; this.forbid.renderOrder = 1; this.scene.add(this.forbid);
    this.front = new T.Mesh(new T.PlaneGeometry(HALF_W * 2, 0.5), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 }, uT: { value: 0 }, uC: { value: new T.Color("#9ad0ff") } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float uA; uniform float uT; uniform vec3 uC; varying vec2 u; void main(){ float d = abs(u.y - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d) * 0.45 + smoothstep(0.3, 0.12, d); a *= 0.7 + 0.3 * step(0.3, fract(u.x * 14.0 - uT)); gl_FragColor = vec4(uC, a * uA);\n#include <colorspace_fragment>\n}" })); this.front.rotation.x = -Math.PI / 2; this.front.renderOrder = 1; this.scene.add(this.front);
    this.keepers = [0, 1].map((k) => { const a = this.actor(-1 - k, k as Side, "keeper", 0, -14.1 * (k === 0 ? 1 : -1)); a.landed = true; a.deploy = 0; return a; }) as [Actor, Actor];
  }
  static async create(canvas: HTMLCanvasElement, me: Side, o: ViewOptions = {}, onProgress?: (f: number) => void): Promise<MatchView> {
    const T = await import("three"); onProgress?.(0.3); const lib = await loadLibrary(T); onProgress?.(0.75); const v = new MatchView(T, canvas, lib, me, o); return v;
  }
  /** Make copies ahead of time so nothing stutters when a card lands. */
  warm(decks: CardId[][]) {
    decks.forEach((d, k) => d.forEach((c) => { const s = CARDS[c].stats; if (s.kind !== "player") return; const key = `${c}/${k}`, L = this.pool.get(key) ?? []; while (L.length < s.count) L.push(this.fresh(c, k as Side)); this.pool.set(key, L); }));
    for (const L of Array.from(this.pool.values())) for (const f of L) { this.scene.add(f.root); f.root.visible = true; } this.renderer.compile(this.scene, this.cam); this.renderer.render(this.scene, this.cam); for (const L of Array.from(this.pool.values())) for (const f of L) this.scene.remove(f.root);
  }

  /* ── places ── */
  X(x: number) { return x * this.f; }
  Z(y: number) { return -y * this.f; }
  resize(W: number, H: number, top = this.margins[0], bottom = this.margins[1]) { this.W = W; this.H = H; this.margins = [top, bottom]; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(W, H, false); this.fit = frame(this.cam, W, H, top, bottom); }
  /** Pitch metres (engine's own) under a finger. */
  pick(px: number, py: number): { x: number; y: number } | null {
    this.cam.position.set(this.fit.x, this.fit.y, this.fit.z); this.cam.lookAt(this.fit.look[0], this.fit.look[1], this.fit.look[2]); this.cam.updateMatrixWorld();
    const v = this.V.set((px / this.W) * 2 - 1, 1 - (py / this.H) * 2, 0.5).unproject(this.cam), p = this.cam.position, d = v.sub(p); if (d.y >= -1e-4) return null; const t = -p.y / d.y; return { x: (p.x + d.x * t) * this.f, y: -(p.z + d.z * t) * this.f };
  }
  /** Where on the glass a spot on the pitch is. */
  project(x: number, y: number, h = 0): { x: number; y: number } { const v = this.V.set(this.X(x), h, this.Z(y)).project(this.cam); return { x: ((v.x + 1) / 2) * this.W, y: ((1 - v.y) / 2) * this.H }; }
  setGhost(g: Ghost | null) { this.ghost = g; }

  /* ── people ── */
  private team(side: Side) { return side === this.me ? BLUE : ORANGE; }
  private fresh(card: CardId | "keeper", side: Side): Figure { const k = this.team(side), f = makeFigure(this.T, this.lib, card, card === "keeper" ? { shirt: side === this.me ? "#28c7a0" : "#ffc52e", trim: side === this.me ? "#12324a" : "#3b1d5a" } : k); f.root.scale.setScalar(FIG); f.mesh.receiveShadow = false; return f; }
  private actor(id: number, side: Side, card: CardId | "keeper", x: number, y: number): Actor {
    const L = this.pool.get(`${card}/${side}`), fig = L?.pop() ?? this.fresh(card, side); fig.root.visible = true; fig.u.uFlash.value = 0; fig.u.uGhost.value = 0; fig.mixer.stopAllAction(); this.scene.add(fig.root);
    const a: Actor = { id, side, card, fig, now: { x, y }, was: { x, y }, face: (side === 0 ? 1 : -1) * this.f > 0 ? Math.PI : 0, hp: 1, ghost: 1, flash: 0, squash: 1, sqV: 0, base: "", one: "", oneT: 0, acts: new Map(), landed: false, act: "", lean: 0, barA: 0, dying: 0, deploy: DEPLOY_SECS, stun: 0, bang: 0, v: 0, nudgeX: 0, nudgeZ: 0, seed: (id * 0.37) % 1 };
    if (!STATIC.has(card as CardId)) this.play(a, card === "keeper" ? "ready_shuffle" : "idle_relaxed", 0); return a;
  }
  private action(a: Actor, clip: string) { let x = a.acts.get(clip); if (!x) { const c = clipFor(this.T, this.lib, a.fig.name, clip); if (!c) return undefined; x = a.fig.mixer.clipAction(c); a.acts.set(clip, x); } return x; }
  private play(a: Actor, clip: string, fade = 0.14, rate = 1) {
    if (a.base === clip) { const x = a.acts.get(clip); if (x) x.timeScale = rate; return; } const x = this.action(a, clip); if (!x) return; const old = a.acts.get(a.base); a.base = clip; x.enabled = true; x.setLoop(this.T.LoopRepeat, Infinity); x.timeScale = rate; if (a.one) return; x.reset(); x.time = a.seed * x.getClip().duration; x.setEffectiveWeight(1); x.play(); if (old && fade > 0) x.crossFadeFrom(old, fade, false); else old?.stop();
  }
  /** A single move on top of running: `lead` seconds from now it must connect. */
  private once(a: Actor, clip: string, lead = 0, rate = 1.2, hold = 0) {
    if (STATIC.has(a.card as CardId)) return; const x = this.action(a, clip); if (!x) return; const hit = HIT[clip] ?? 0; const from = lead > 0 ? Math.max(0, hit - lead * Math.max(rate, hit / Math.max(lead, 0.05) > 3 ? 1.6 : rate)) : 0;
    const d = x.getClip().duration, prev = a.one ? a.acts.get(a.one) : a.acts.get(a.base); x.reset(); x.enabled = true; x.setLoop(this.T.LoopOnce, 1); x.clampWhenFinished = true; x.timeScale = lead > 0 ? (hit - from) / lead : rate; x.time = from; x.setEffectiveWeight(1); x.play(); if (prev && prev !== x) x.crossFadeFrom(prev, 0.07, false); a.one = clip; a.oneT = hold > 0 ? hold : lead > 0 ? lead + 0.22 : (d - from) / rate - 0.12;
  }
  private endOne(a: Actor) { const x = a.acts.get(a.one); a.one = ""; const b = a.acts.get(a.base); if (b) { b.reset(); b.enabled = true; b.setEffectiveWeight(1); b.play(); if (x) b.crossFadeFrom(x, 0.16, false); } }
  private bump(a: Actor, s: number) { a.sqV -= s; }

  /* ── the engine's news ── */
  sync(m: Match) {
    if (m.tick === this.tick) return; this.tick = m.tick;
    const seen = new Set<number>();
    for (const u of m.units) {
      seen.add(u.id); let a = this.actors.get(u.id); if (!a) { a = this.actor(u.id, u.side, u.card, u.x, u.y); this.actors.set(u.id, a); if (u.deploy <= 0) a.landed = true; }
      a.was = a.now; a.now = { x: u.x, y: u.y }; a.v = u.v; const hp = u.hp / u.maxHp; a.hp = hp; a.deploy = u.deploy; a.stun = u.stun;
      if (u.act !== a.act) { if (u.act === "shoot") this.once(a, "shot_r", Math.max(0.12, u.wind)); else if (u.act === "pass") this.once(a, "pass_inside", Math.max(0.1, u.wind)); else if (u.act === "tackle") this.once(a, "poke_tackle", Math.max(0.1, u.wind)); else if (u.act === "throw") this.once(a, u.card === "metronome" ? "shot_r" : "throw_out", Math.max(0.12, u.wind)); a.act = u.act; }
      const g = Math.atan2(this.X(u.fx) , this.Z(u.fy)); let d = g - a.face; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; a.face += d * 0.42; a.lean = clamp(d * 0.5, -0.22, 0.22);
      if (a.one || STATIC.has(u.card)) continue;
      const has = m.ball.owner === u.id, sp = u.v / FIG;
      if (u.stun > 0.05) this.play(a, u.stun > 0.6 ? "talk" : "dejected", 0.12, 1.6); else if (u.v < 0.25) this.play(a, "ready_shuffle", 0.18, 0.9); else { const c = has ? (u.v > 3 ? "run" : "dribble_run") : u.v > 3.5 ? "sprint" : u.v > 2.2 ? "run" : "jog"; this.play(a, c, 0.16, clamp((sp * (0.52 / this.lib.meta[a.fig.name].hips)) / PACE[c], 0.75, 1.75)); }
    }
    for (const [id, a] of Array.from(this.actors)) if (!seen.has(id)) { this.actors.delete(id); a.dying = 0.001; this.leaving.push(a); if (m.phase === "kickoff") this.puff(this.X(a.now.x), this.Z(a.now.y), 4, "#ffffff"); }
    for (const k of [0, 1] as Side[]) { const a = this.keepers[k], t = m.teams[k]; a.was = a.now; a.now = { x: t.kx, y: -14.1 * (k === 0 ? 1 : -1) }; this.nerve[k] = t.nerve / NERVE; const bx = this.X(m.ball.x) - this.X(t.kx), bz = this.Z(m.ball.y) - this.Z(a.now.y); let d = Math.atan2(bx, bz) - a.face; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; a.face += d * 0.2; if (!a.one) { const v = (a.now.x - a.was.x) * 20; this.play(a, Math.abs(v) > 0.6 ? ((v * this.f > 0) === (k === this.me) ? "shuffle_r" : "shuffle_l") : "ready_shuffle", 0.15); } }
    const jump = Math.abs(m.ball.x - this.bNow.x) + Math.abs(m.ball.y - this.bNow.y) > 4; this.bWas = jump ? { x: m.ball.x, y: m.ball.y, z: m.ball.z } : this.bNow; this.bNow = { x: m.ball.x, y: m.ball.y, z: m.ball.z };
    this.wantMood = m.extra ? 2 : m.t > 120 ? 1 : clamp((m.t - 80) / 80, 0, 0.5);
  }
  private find(id: number) { return this.actors.get(id); }
  shake(t: number) { if (!this.reduce) this.trauma = Math.min(1, this.trauma + t); }
  private stop(s: number) { this.freeze = Math.max(this.freeze, s); }
  private puff(x: number, z: number, n: number, col: string | string[] = ["#f4ecd8", "#d9ceb0", "#ffffff"], size = 0.8) { this.parts.emit({ shape: SHAPE.puff, x, y: 0.25, z, n, col, speed: 2.6, up: 1.1, size, grow: 1.9, life: 0.5, alpha: 0.85, drag: 4 }); }
  confetti(side: Side) { const c = side === this.me ? ["#2f7dff", "#ffffff", "#8fd6ff", "#ffd23e"] : ["#ff6d1f", "#ffffff", "#ffd23e", "#ff5fa2"]; for (const s of [-1, 1]) this.parts.emit({ shape: SHAPE.paper, x: s * 8, y: 1, z: this.Z(side === 0 ? 11 : -11), n: 60, col: c, speed: 5, up: 10, size: 0.34, life: 2.4, g: 9, drag: 1.3, spin: 9, flip: true, floor: true, dir: [-s * 5, 3, 0] }); }

  event(e: Ev, m: Match) {
    const P = this.parts, x = "x" in e ? this.X(e.x) : 0, z = "y" in e ? this.Z(e.y) : 0;
    switch (e.e) {
      case "land": { const a = this.find(e.id); if (!a) return; a.landed = true; const X = this.X(a.now.x), Z = this.Z(a.now.y), big = a.card === "bigunit" || STATIC.has(a.card as CardId); a.squash = 0.62; a.sqV = 0; this.puff(X, Z, big ? 14 : 7, undefined, big ? 1.2 : 0.8); this.rings.wave(X, Z, 0.4, big ? 2.9 : 1.9, "#ffffff", 0.4, 0.2, 0.8); if (a.card === "bigunit") { this.shake(0.5); for (const o of Array.from(this.actors.values())) if (o !== a) this.bump(o, 2.5); } else if (big) this.shake(0.16); break; }
      case "tactic": this.tactic(e.card, e.side, x, z, e.r); break;
      case "tackle": { const v = this.find(e.to), h = 0.75; if (v) { v.flash = 1; this.bump(v, 2.2); const by = this.find(e.by); if (by) { const dx = this.X(v.now.x - by.now.x), dz = this.Z(v.now.y - by.now.y), d = Math.hypot(dx, dz) || 1; v.nudgeX = (dx / d) * 0.25; v.nudgeZ = (dz / d) * 0.25; } } P.emit({ shape: SHAPE.star, x, y: h, z, n: e.won ? 6 : 2, col: ["#ffffff", "#ffe14a"], speed: e.won ? 5 : 3, up: 2.4, size: e.won ? 0.55 : 0.36, life: 0.34, g: 5 }); P.emit({ shape: SHAPE.puff, x, y: 0.2, z, n: 2, col: "#cfe8a8", speed: 2, up: 0.8, size: 0.5, grow: 1.5, life: 0.35, alpha: 0.7 }); if (e.dmg > 150) { this.shake(0.14); this.stop(0.03); } if (e.won) this.rings.wave(x, z, 0.2, 1.4, "#ffffff", 0.3, 0.2, 0.7); break; }
      case "nutmeg": { const v = this.find(e.to), u = this.find(e.by); if (v) { this.once(v, "sliding_tackle", 0, 1.5, 1); v.flash = 0.6; } P.emit({ shape: SHAPE.star, x, y: 1, z, n: 10, col: ["#ff8af0", "#ffe14a", "#ffffff"], speed: 4, up: 4, size: 0.5, life: 0.7, g: 6 }); if (u) this.rings.wave(this.X(u.now.x), this.Z(u.now.y), 0.3, 2, "#ff8af0", 0.5); break; }
      case "hit": { const v = this.find(e.to); if (v) { v.flash = 1; this.bump(v, 1.8); } P.emit({ shape: SHAPE.star, x, y: 1, z, n: 3, col: ["#fff7dc", "#ffd23e"], speed: 3, up: 2, size: 0.4, life: 0.3 }); break; }
      case "down": { const c = this.team(e.side).shirt; this.puff(x, z, 9, ["#ffffff", c, "#efe6cf"], 0.9); P.emit({ shape: SHAPE.star, x, y: 1.1, z, n: 5, col: [c, "#ffffff"], speed: 4, up: 4, size: 0.42, life: 0.55, g: 8 }); if (e.card === "bigunit") { this.shake(0.4); this.rings.wave(x, z, 0.5, 3.4, "#ffffff", 0.5); } break; }
      case "pickup": { const a = this.find(e.id); if (a) { this.bump(a, 0.8); this.rings.wave(this.X(a.now.x), this.Z(a.now.y), 0.3, 1.2, this.team(e.side).glow, 0.3, 0.2, 0.9); } break; }
      case "pass": P.emit({ shape: SHAPE.puff, x: this.X(m.ball.x), y: 0.15, z: this.Z(m.ball.y), n: 2, col: "#e9f6cf", speed: 1.5, up: 0.7, size: 0.42, grow: 1.6, life: 0.3, alpha: 0.75 }); break;
      case "shot": { this.trailHot = 1; this.trail.length = 0; this.rings.wave(x, z, 0.3, 1.6 + e.pow / 220, "#ffffff", 0.32, 0.25); this.puff(x, z, 4, "#e9f6cf", 0.6); this.shake(0.08 + e.pow / 2600); if (e.pow > 270) this.stop(0.045); this.arena.cheer(e.side === this.me ? 0 : 1, 0.45); break; }
      case "block": P.emit({ shape: SHAPE.star, x, y: 0.9, z, n: 7, col: ["#ffffff", "#ffe14a"], speed: 5, up: 3, size: 0.5, life: 0.35, g: 6 }); { const v = this.find(e.by); if (v) { v.flash = 1; this.bump(v, 3); } } this.shake(0.18); break;
      case "save": { const k = this.keepers[e.side], bx = this.X(e.x), kz = this.Z(k.now.y), dx = this.X(e.x) - this.X(k.was.x), left = (dx > 0) === (e.side === this.me); k.flash = 0.8; if (Math.abs(dx) > 0.75) this.once(k, left ? "dive_right" : "dive_left", 0, 1.9, e.held ? 0.85 : 0.95); else this.once(k, "catch_chest", 0, 1.5, 0.6); P.emit({ shape: SHAPE.star, x: bx, y: 1.2, z: kz, n: e.held ? 6 : 11, col: ["#ffffff", "#ffe14a", this.team(e.side).glow], speed: 5, up: 3.5, size: 0.55, life: 0.4, g: 6 }); this.shake(0.14 + e.pow / 1500); this.stop(e.held ? 0 : 0.05); this.arena.cheer(e.side === this.me ? 0 : 1, 0.55); break; }
      case "claim": this.once(this.keepers[e.side], "catch_chest", 0, 1.6, 0.5); break;
      case "throwout": this.once(this.keepers[e.side], "throw_out", 0.08, 1.8, 0.5); break;
      case "goal": this.goal(e.side, e.x); break;
      case "wall": if (e.v > 5) { P.emit({ shape: SHAPE.star, x, y: 0.5, z, n: 3, col: "#ffffff", speed: 3, up: 2, size: 0.32, life: 0.25 }); this.shake(0.06); } break;
      case "heal": { const a = this.find(e.id); if (a && e.amount > 1) P.emit({ shape: SHAPE.heart, x: this.X(a.now.x), y: 1.5, z: this.Z(a.now.y), n: 2, col: ["#7dff9a", "#d6ffe0"], speed: 0.7, up: 2, size: 0.42, life: 0.7, spin: 0, drag: 1 }); break; }
      case "phase": if (e.what === "press") { this.arena.cheer(-1, 0.7); } if (e.what === "extra") this.arena.cheer(-1, 1); break;
      default: break;
    }
  }
  private goal(side: Side, bx: number) {
    this.goalT = 0; this.goalSide = side; const end = side === 0 ? 1 : -1, z = this.Z(HALF_L * end), x = this.X(bx); this.shake(0.75); this.stop(0.09); this.arena.cheer(side === this.me ? 0 : 1, 1); this.arena.ripple((side === this.me ? 1 : 0) as 0 | 1, x, 1); this.rings.wave(x, z * 0.94, 0.5, 4.2, "#ffffff", 0.7, 0.15); this.parts.emit({ shape: SHAPE.star, x, y: 1, z: z * 0.97, n: 26, col: ["#ffffff", "#ffe14a", this.team(side).glow], speed: 9, up: 7, size: 0.7, life: 0.7, g: 9 }); this.confetti(side);
    const k = this.keepers[side === 0 ? 1 : 0]; const dx = this.X(bx) - this.X(k.was.x); this.once(k, (dx > 0) === (k.side === this.me) ? "dive_right" : "dive_left", 0, 1.35, 2.6);
    const joy = ["celebrate_jump", "celebrate_roar", "celebrate_pump", "celebrate_airplane", "celebrate_backflip"]; let i = Math.floor(Math.random() * 5);
    for (const a of Array.from(this.actors.values())) if (!STATIC.has(a.card as CardId) && a.landed) this.once(a, a.side === side ? joy[i++ % 5] : "frustrated", 0, 1.15, 4); this.once(this.keepers[side], "celebrate_pump", 0, 1.1, 2.4);
  }
  private prop(mesh: THREE.Object3D, life: number, step: (t: number, f: number) => void) { this.scene.add(mesh); step(0, 0); this.props.push({ mesh, t: 0, life, step }); }
  private tactic(card: CardId, side: Side, x: number, z: number, r: number) {
    const T = this.T, P = this.parts, col = this.team(side).glow;
    if (card === "hoof") { this.rings.wave(x, z, 2, 0.4, "#ffe14a", 0.6, 0.18); this.trailHot = 0.7; this.trail.length = 0; const b = this.bShow; this.puff(b.x, b.z, 5, "#e9f6cf", 0.7); this.shake(0.12); }
    else if (card === "booking") { const c = new T.Mesh(new T.BoxGeometry(1.5, 2.1, 0.12), new T.MeshStandardMaterial({ color: "#ffd21f", emissive: "#ffb800", emissiveIntensity: 0.45, roughness: 0.4 })); c.castShadow = true; this.prop(c, 0.95, (t) => { const f = Math.min(1, t / 0.16), e = f * f; c.position.set(x, 2.9 + (1 - e) * 5 + Math.sin(Math.min(1, t * 5) * 9) * 0.08, z); c.rotation.set(-0.5, (1 - e) * 7, 0.12); c.scale.setScalar(t > 0.75 ? Math.max(0.001, 1 - (t - 0.75) / 0.2) : 1); }); this.rings.wave(x, z, 0.4, r + 0.6, "#ffd21f", 0.5); this.shake(0.15); P.emit({ shape: SHAPE.star, x, y: 2.2, z, n: 8, col: ["#ffd21f", "#ffffff"], speed: 4, up: 3, size: 0.5, life: 0.45 }); }
    else if (card === "flare") { this.rings.wave(x, z, 0.4, r, col, 0.5); this.puff(x, z, 16, [col, "#ffffff"], 1.6); this.shake(0.12); }
    else if (card === "crunch") { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: "#1f1a2b", roughness: 0.3 }), s = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5 }); for (const e of [-1, 1]) { const b = new T.Group(), toe = new T.Mesh(new T.SphereGeometry(0.8, 18, 12), m), heel = new T.Mesh(new T.SphereGeometry(0.72, 18, 12), m), leg = new T.Mesh(new T.CylinderGeometry(0.62, 0.58, 1.5, 16), new T.MeshStandardMaterial({ color: this.team(side).shirt, roughness: 0.8 })), st = new T.Mesh(new T.TorusGeometry(0.66, 0.1, 8, 20), s); toe.scale.set(0.95, 0.72, 1.35); toe.position.set(0, 0.5, 0.75); heel.position.set(0, 0.62, -0.15); leg.position.set(0, 1.7, -0.2); st.rotation.x = Math.PI / 2; st.position.set(0, 1.15, -0.2); b.add(toe, heel, leg, st); for (const c of b.children) (c as THREE.Mesh).castShadow = true; b.position.x = e * 0.85; g.add(b); } g.rotation.y = side === this.me ? Math.PI : 0; this.prop(g, 0.7, (t) => { const f = Math.min(1, t / 0.08); g.position.set(x, (1 - f) * 6 + (t > 0.45 ? (t - 0.45) * (t - 0.45) * 90 : 0), z); g.scale.set(1.25, t < 0.08 ? 1.5 : 1.25 * (1 - Math.max(0, 0.16 - t) * 2.4), 1.25); }); this.rings.wave(x, z, 0.5, r + 1.4, "#ffffff", 0.45, 0.3); this.rings.wave(x, z, 0.2, r + 0.4, "#ff5a3c", 0.6, 0.16); this.puff(x, z, 18, undefined, 1.4); P.emit({ shape: SHAPE.puff, x, y: 0.4, z, n: 14, col: ["#6a4a2c", "#8a6a3c", "#4fae53"], speed: 7, up: 6, size: 0.32, life: 0.7, g: 16, floor: true }); this.shake(0.7); this.stop(0.07); }
    else if (card === "roar") { for (let i = 0; i < 3; i++) this.rings.wave(x, z, 0.3 + i * 0.6, r + i * 0.35, "#ffd23e", 0.5 + i * 0.18, 0.16); P.emit({ shape: SHAPE.star, x, y: 0.6, z, n: 16, col: ["#ffd23e", "#fff2b0"], speed: 5, up: 4, size: 0.5, life: 0.7, g: 3 }); this.arena.cheer(side === this.me ? 0 : 1, 1); this.shake(0.2); }
    else if (card === "bottles") { const g = new T.Group(), bm = new T.MeshStandardMaterial({ color: "#7fd4ff", roughness: 0.15, transparent: true, opacity: 0.85 }), cm = new T.MeshStandardMaterial({ color: "#ffffff" }); const B: THREE.Group[] = []; for (let i = 0; i < 6; i++) { const b = new T.Group(), bd = new T.Mesh(new T.CapsuleGeometry(0.2, 0.4, 4, 10), bm), cp = new T.Mesh(new T.CylinderGeometry(0.09, 0.11, 0.18, 8), cm); cp.position.y = 0.46; b.add(bd, cp); g.add(b); B.push(b); } this.prop(g, 1.1, (t) => B.forEach((b, i) => { const a = i * 1.05, R = i ? r * 0.62 : 0, tt = t - i * 0.035, f = clamp(tt / 0.26, 0, 1), y = (1 - f * f) * 7 + 0.3 + (tt > 0.26 ? Math.abs(Math.sin((tt - 0.26) * 11)) * 0.7 * Math.exp(-(tt - 0.26) * 5) : 0); b.position.set(x + Math.cos(a) * R, y, z + Math.sin(a) * R); b.rotation.set(tt * 7, a, f < 1 ? tt * 9 : 1.4); b.scale.setScalar(t > 0.85 ? Math.max(0.001, 1 - (t - 0.85) * 4) : 1); })); this.rings.wave(x, z, 0.3, r, "#7fe0ff", 0.55); P.emit({ shape: SHAPE.drop, x, y: 0.5, z, n: 18, col: ["#7fe0ff", "#ffffff", "#bff0ff"], speed: 5, up: 5, size: 0.32, life: 0.6, g: 12, spin: 0 }); }
  }

  /* ── every frame ── */
  render(m: Match, alpha: number, real: number) {
    const T = this.T, t0 = this.freeze > 0 ? 0 : real; this.freeze = Math.max(0, this.freeze - real); const dt = Math.min(0.05, t0); this.time += dt; const t = this.time, P = this.parts;
    this.mood = damp(this.mood, this.wantMood, 0.6, real); this.arena.setMood(this.mood); this.arena.update(dt, t); this.intro = Math.min(1, this.intro + real / 1.6);
    this.rings.begin(); this.bars.begin();
    // Spots under feet, circles, zones.
    for (const zn of m.zones) { const x = this.X(zn.x), z = this.Z(zn.y), c = this.team(zn.side).glow, f = Math.min(1, zn.t * 2); this.rings.put(x, z, zn.r, c, 0.75 * f, 0.05, 0.5, 12, 0.12); if (Math.random() < dt * 26) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * zn.r * 0.85; P.emit({ shape: SHAPE.puff, x: x + Math.cos(a) * r, y: 0.3, z: z + Math.sin(a) * r, n: 1, col: [c, "#ffffff", c], speed: 0.5, up: 0.9, size: 1.7, grow: 1.7, life: 1.1, alpha: 0.42 * f, drag: 0.8, spin: 1 }); } }
    for (const u of m.units) if (u.s.aura && u.deploy <= 0) { const a = this.find(u.id); if (a) this.rings.put(a.fig.root.position.x, a.fig.root.position.z, u.s.auraR as number, u.s.aura === "heal" ? "#7dff9a" : "#ffd23e", 0.5, 0.035, 0.12, 16, u.s.aura === "heal" ? 0.05 : -0.08); }
    for (const u of m.units) { const a = this.find(u.id); if (a) { this.drawActor(a, alpha, dt, m); if (u.deploy > 0) { const x = this.X(u.x), z = this.Z(u.y), f = clamp(u.deploy / DEPLOY_SECS, 0, 1); this.rings.put(x, z, u.s.radius * 1.9, this.team(u.side).glow, 0.9, 0.12, 0.25); this.rings.put(x, z, u.s.radius * (1.9 + f * 2), "#ffffff", 0.7 * (1 - f), 0.05, 0); } else { this.rings.put(a.fig.root.position.x, a.fig.root.position.z, u.s.radius * 1.45, this.team(u.side).shirt, 0.85, 0.16, 0.45); if (u.drive > 0) { this.rings.put(a.fig.root.position.x, a.fig.root.position.z, u.s.radius * 1.75, "#ffd23e", 0.9, 0.12, 0, 5, 0.5); if (Math.random() < dt * 9 && u.v > 1) P.emit({ shape: SHAPE.streak, x: a.fig.root.position.x, y: 0.6, z: a.fig.root.position.z, n: 1, col: "#ffe58a", speed: 0.4, up: 1.6, size: 0.8, life: 0.35, spin: 0 }); } if (u.stun > 0.4) { a.bang -= dt; if (a.bang <= 0) { a.bang = 0.55; P.emit({ shape: SHAPE.bang, x: a.fig.root.position.x, y: a.fig.height * FIG + 0.5, z: a.fig.root.position.z, n: 1, col: "#ffe14a", speed: 0.1, up: 0.9, size: 0.95, life: 0.6, spin: 0, drag: 1 }); } } } } }
    for (const k of this.keepers) this.drawActor(k, alpha, dt, m);
    for (const a of this.leaving) { a.dying += dt; const f = clamp(1 - a.dying / 0.26, 0, 1); a.fig.root.scale.set(FIG * (f + 0.3 * f * (1 - f)), FIG * f, FIG * (f + 0.3 * f * (1 - f))); a.fig.mixer.update(dt); if (a.dying > 0.27) this.retire(a); } this.leaving = this.leaving.filter((a) => a.dying <= 0.27);
    this.drawBall(m, alpha, dt); this.drawShots(m, alpha); this.drawGhost(m, real, t); this.drawComing(t); this.drawNerve(m, real);
    this.props = this.props.filter((p) => { p.t += dt; if (p.t >= p.life) { this.scene.remove(p.mesh); p.mesh.traverse((o) => { const q = o as THREE.Mesh; q.geometry?.dispose(); (q.material as THREE.Material | undefined)?.dispose?.(); }); return false; } p.step(p.t, p.t / p.life); return true; });
    this.rings.end(dt, t); this.bars.end(); P.update(dt); this.moveCam(real); this.renderer.render(this.scene, this.cam);
    // If the phone is struggling, draw fewer dots.
    if (real < 0.2) this.slow = damp(this.slow, real > 0.024 ? 1 : 0, 0.4, real); if (this.slow > 0.75 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.35); this.slow = 0; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.W, this.H, false); }
    void T;
  }
  private retire(a: Actor) { this.scene.remove(a.fig.root); a.fig.mixer.stopAllAction(); const k = `${a.card}/${a.side}`, L = this.pool.get(k) ?? []; if (L.length < 4) { a.fig.root.scale.setScalar(FIG); L.push(a.fig); this.pool.set(k, L); } }
  private drawActor(a: Actor, alpha: number, dt: number, m: Match) {
    const r = a.fig.root, x = this.X(a.was.x + (a.now.x - a.was.x) * alpha), z = this.Z(a.was.y + (a.now.y - a.was.y) * alpha), stat = STATIC.has(a.card as CardId); a.nudgeX *= Math.exp(-dt * 12); a.nudgeZ *= Math.exp(-dt * 12);
    // Dropping in: falls the last third of the wait, stretched, then squashes on landing.
    let y = 0; if (!a.landed && a.id > 0) { const f = clamp(a.deploy / 0.3, 0, 1); y = f * f * 9 + f * 2; r.visible = a.deploy < 0.36; if (r.visible && f > 0) a.squash = 1.25; } else r.visible = true;
    if (a.landed || a.id < 0) { a.sqV += ((1 - a.squash) * 420 - a.sqV * 17) * dt; a.squash = clamp(a.squash + a.sqV * dt, 0.55, 1.4); } const w = 1 / Math.sqrt(a.squash);
    r.position.set(x + a.nudgeX, y, z + a.nudgeZ); r.scale.set(FIG * w, FIG * a.squash, FIG * w); r.rotation.y = a.face; r.rotation.z = -a.lean * Math.min(1, a.v / 3);
    if (a.oneT > 0) { a.oneT -= dt; if (a.oneT <= 0 && a.one) this.endOne(a); } a.fig.mixer.update(dt);
    a.flash = Math.max(0, a.flash - dt * 8); a.fig.u.uFlash.value = a.flash * 0.75; a.fig.u.uRim.value.copy(this.arena.sky.rim).multiplyScalar(0.55);
    if (a.card === "ballmachine") { const h = a.fig.bones.Head; if (h) h.position.z = damp(h.position.z, a.act === "throw" ? -0.16 : 0, 22, dt); }
    if (a.id < 0) return;
    a.ghost = a.hp < a.ghost ? damp(a.ghost, a.hp, 5, dt) : a.hp; a.barA = damp(a.barA, a.landed && a.hp < 0.995 ? 1 : 0, 10, dt); const s = CARDS[a.card as CardId].stats as PlayerStats, wd = s.hp > 1500 ? 2 : s.count === 3 && !stat ? 0.95 : 1.35;
    this.bars.put(x, a.fig.height * FIG + 0.42, z, a.hp, a.ghost, wd, a.barA, a.side === this.me ? this.cols.blue : this.cols.orange);
    if (a.v > 3.2 && a.landed && Math.random() < dt * 7) this.parts.emit({ shape: SHAPE.puff, x, y: 0.1, z, n: 1, col: "#e4f0c4", speed: 0.5, up: 0.6, size: 0.36, grow: 1.6, life: 0.35, alpha: 0.55 }); void m;
  }
  private drawBall(m: Match, alpha: number, dt: number) {
    const b = m.ball, own = b.owner ? this.actors.get(b.owner) : undefined; let x: number, y: number, z: number;
    if (own) { const p = own.fig.root.position, c = Math.sin(own.face), s = Math.cos(own.face), u = CARDS[own.card as CardId].stats as PlayerStats, k = u.radius + 0.42 + Math.abs(Math.sin(this.time * 7.5)) * 0.26 * Math.min(1, own.v / 2); x = p.x + c * k; z = p.z + s * k; y = BALL_R; }
    else if (b.keeper >= 0) { const k = this.keepers[b.keeper as Side], p = k.fig.root.position; x = p.x + Math.sin(k.face) * 0.5; z = p.z + Math.cos(k.face) * 0.5; y = 1.25; }
    else { x = this.X(this.bWas.x + (this.bNow.x - this.bWas.x) * alpha); z = this.Z(this.bWas.y + (this.bNow.y - this.bWas.y) * alpha); y = (this.bWas.z + (this.bNow.z - this.bWas.z) * alpha) * 1.12 + BALL_R; }
    const o = this.bShow, k = own || b.keeper >= 0 ? 26 : 60, nx = damp(o.x, x, k, dt), ny = damp(o.y, y, k, dt), nz = damp(o.z, z, k, dt), dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz); if (Math.hypot(x - o.x, z - o.z) > 6) { o.x = x; o.y = y; o.z = z; this.trail.length = 0; } else { o.x = nx; o.y = ny; o.z = nz; }
    this.ball.position.set(o.x, o.y, o.z); if (d > 1e-4) this.ballMesh.rotateOnWorldAxis(this.V.set(dz / d, 0, -dx / d), Math.min(1.2, d / BALL_R));
    const loose = !own && b.keeper < 0; this.rings.put(o.x, o.z, 0.5 + Math.min(0.5, (o.y - BALL_R) * 0.12), own ? this.team(own.side).glow : "#ffe14a", loose ? 0.95 : 0.6, 0.2, 0.35); this.arrow.visible = loose && b.kind !== "shot" && m.phase === "play"; this.arrow.position.set(o.x, o.y + 1.25 + Math.sin(this.time * 7) * 0.16, o.z); this.arrow.rotation.y = this.time * 3;
    // The ribbon behind a struck ball.
    if (dt > 0) { this.trail.unshift({ x: o.x, y: o.y, z: o.z }); if (this.trail.length > 20) this.trail.pop(); } const flying = b.kind === "shot" || (b.kind === "pass" && !own); this.trailHot = damp(this.trailHot, b.kind === "shot" ? 1 : flying ? 0.45 : 0, flying ? 20 : 9, dt); const g = this.trailMesh.geometry, pa = g.attributes.position as THREE.BufferAttribute, aa = g.attributes.aA as THREE.BufferAttribute; (this.trailMesh.material as THREE.ShaderMaterial).uniforms.uC.value.set(b.side >= 0 ? this.team(b.side as Side).glow : "#ffffff"); const L = this.trail.length;
    for (let i = 0; i < 20; i++) { const p = this.trail[Math.min(i, L - 1)] ?? o, q = this.trail[Math.min(i + 1, L - 1)] ?? p; const vx = p.x - q.x, vz = p.z - q.z, n = Math.hypot(vx, vz) || 1, w = BALL_R * 0.95 * (1 - i / 20) * this.trailHot; pa.setXYZ(i * 2, p.x - (vz / n) * w, p.y, p.z + (vx / n) * w); pa.setXYZ(i * 2 + 1, p.x + (vz / n) * w, p.y, p.z - (vx / n) * w); const al = (1 - i / 20) * this.trailHot * Math.min(1, n * 6); aa.setX(i * 2, al); aa.setX(i * 2 + 1, al); } pa.needsUpdate = aa.needsUpdate = true;
    if (b.kind === "shot" && b.pow > 260 && Math.random() < dt * 60) this.parts.emit({ shape: SHAPE.puff, x: o.x, y: o.y, z: o.z, n: 1, col: ["#ffb03a", "#ff6a2a", "#ffe14a"], speed: 0.8, up: 0.8, size: 0.55, grow: 0.3, life: 0.3 });
  }
  private drawShots(m: Match, alpha: number) { const M = new this.T.Matrix4(); let n = 0; for (const s of m.shots) { if (n >= 24) break; const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy) || 1; M.setPosition(this.X(s.x + (dx / d) * 0.7 * alpha), 0.95, this.Z(s.y + (dy / d) * 0.7 * alpha)); this.balls.setMatrixAt(n++, M); } this.balls.count = n; this.balls.instanceMatrix.needsUpdate = true; }
  private drawNerve(m: Match, real: number) { for (const k of [0, 1] as Side[]) { this.nerveGhost[k] = this.nerve[k] < this.nerveGhost[k] ? damp(this.nerveGhost[k], this.nerve[k], 2.4, real) : this.nerve[k]; } void m; }
  /** For the score strip: each keeper's nerve now and the slow white bit behind it. */
  nerveOf(k: Side) { return { now: this.nerve[k], ghost: this.nerveGhost[k] }; }
  private drawGhost(m: Match, real: number, t: number) {
    const g = this.ghost, s = g ? CARDS[g.card].stats : null, player = s?.kind === "player"; const line = lineOf(m, this.me); this.forbidA = damp(this.forbidA, g && player ? 1 : 0, 16, real); const fm = this.forbid.material as THREE.ShaderMaterial; fm.uniforms.uA.value = this.forbidA; fm.uniforms.uT.value = t; this.forbid.visible = this.forbidA > 0.02; const h = HALF_L - line; this.forbid.scale.set(HALF_W * 2, h, 1); this.forbid.position.z = -(line + h / 2);
    const fr = this.front.material as THREE.ShaderMaterial; fr.uniforms.uT.value = t * 0.8; fr.uniforms.uA.value = damp(fr.uniforms.uA.value, g && player ? 1 : line > 0.3 ? 0.5 : 0, 10, real); this.front.visible = fr.uniforms.uA.value > 0.02; this.front.position.set(0, 0.04, -line);
    for (const [c, L] of Array.from(this.ghosts)) if (!g || c !== g.card) for (const f of L) f.root.visible = false; if (!g || !s) return;
    const p = snapPlace(m, this.me, g.card, g.x, g.y); this.ghostOk = canPlace(m, this.me, g.card, p.x, p.y); const x = this.X(p.x), z = this.Z(p.y);
    if (s.kind === "tactic") { const r = (s as TacticStats).radius; this.rings.put(x, z, r, "#ffffff", 0.95, 0.05, 0.28, 14, 0.15); this.rings.put(x, z, r * (0.5 + 0.5 * ((t * 0.9) % 1)), "#ffffff", 0.5 * (1 - ((t * 0.9) % 1)), 0.08, 0); return; }
    let L = this.ghosts.get(g.card); if (!L) { L = []; for (let i = 0; i < s.count; i++) { const f = this.fresh(g.card, this.me); f.mat.transparent = true; f.mat.opacity = 0.72; f.mat.depthWrite = true; f.u.uGhost.value = 0.45; f.mesh.castShadow = false; const c = !STATIC.has(g.card) && clipFor(this.T, this.lib, g.card, "ready_shuffle"); if (c) f.mixer.clipAction(c).play(); this.scene.add(f.root); L.push(f); } this.ghosts.set(g.card, L); }
    const spots: [number, number][] = s.count === 1 ? [[0, 0]] : g.card === "twins" ? [[-3.2, 0], [3.2, 0]] : g.card === "dummies" ? [[-1.15, 0], [0, 0], [1.15, 0]] : [[0, 0.75], [-0.8, -0.5], [0.8, -0.5]];
    L.forEach((f, i) => { const gx = clamp(x + spots[i][0], -HALF_W + s.radius, HALF_W - s.radius), gz = z - spots[i][1]; f.root.visible = true; f.root.position.set(gx, 0.05 + Math.sin(t * 5 + i) * 0.05 + 0.1, gz); f.root.rotation.y = Math.PI; f.mixer.update(real); f.u.uRim.value.set("#bfe0ff"); this.rings.put(gx, gz, s.radius * 1.7, "#bfe0ff", 0.95, 0.14, 0.35); });
    if (s.aura) this.rings.put(x, z, s.auraR as number, "#ffffff", 0.6, 0.04, 0.12, 16, 0.1); if (s.reach > 3) this.rings.put(x, z, s.reach + s.radius, "#ffffff", 0.55, 0.03, 0.08, 18, 0.1);
  }
  private moveCam(real: number) {
    const c = this.cam, F = this.fit; this.trauma = Math.max(0, this.trauma - real * 1.5); const s = this.trauma * this.trauma, t = this.time * 31 + this.trauma * 9; let x = F.x, y = F.y, z = F.z, lx = F.look[0], ly = 0, lz = F.look[2], k = 0;
    if (this.goalT >= 0) { this.goalT += real; const T = this.goalT, a = clamp(T / 0.45, 0, 1), b = clamp((3.3 - T) / 0.7, 0, 1); k = a * a * (3 - 2 * a) * b * b * (3 - 2 * b); if (T > 3.4) this.goalT = -1; }
    if (this.reduce) k *= 0.3; const gz = this.Z(HALF_L * (this.goalSide === 0 ? 1 : -1)) * 0.72; const i = 1 - this.intro, e = i * i * i; lz += (gz - lz) * k * 0.8; const q = 1 - k * 0.42 + e * 0.35; x = lx + (x - lx) * q + Math.sin(this.time * 0.5) * k * 3; y *= q; z = lz + (F.z - F.look[2]) * q; ly = k * 1.2;
    c.position.set(x + Math.sin(t * 1.7) * s * 0.85, y + Math.sin(t * 2.3) * s * 0.6, z); c.lookAt(lx + Math.sin(t * 1.3) * s * 0.5, ly + Math.sin(t * 2.1) * s * 0.4, lz); c.rotateZ(Math.sin(t * 1.1) * s * 0.02); c.updateMatrixWorld();
  }
  /** Which side is holding this phone: always blue, always at the bottom. Call before reset(). */
  seat(me: Side) {
    if (me === this.me) return; this.me = me; this.f = me === 0 ? 1 : -1; for (const a of Array.from(this.actors.values())) this.retire(a); this.actors.clear();
    const p = new Map<string, Figure[]>(); for (const [k, L] of Array.from(this.pool)) p.set(k.slice(0, -1) + (k.endsWith("0") ? "1" : "0"), L); this.pool = p; // blue stays blue
    const [a, b] = this.keepers; this.keepers = [b, a]; for (const k of [0, 1] as Side[]) { const g = this.keepers[k]; g.id = -1 - k; g.side = k; g.now = g.was = { x: 0, y: -14.1 * (k === 0 ? 1 : -1) }; g.face = k === me ? Math.PI : 0; }
  }
  /** Players and tactics on their way: a ring where each will come on. */
  setComing(l: readonly { card: CardId; x: number; y: number }[]) { this.coming = l; }
  private coming: readonly { card: CardId; x: number; y: number }[] = [];
  private drawComing(t: number) { for (const g of this.coming) { const s = CARDS[g.card].stats, r = s.kind === "tactic" ? (s as TacticStats).radius : (s as PlayerStats).radius * 1.9, x = this.X(g.x), z = this.Z(g.y); this.rings.put(x, z, r, "#bfe0ff", 0.9, 0.12, 0.2, 8, 0.5); this.rings.put(x, z, r * (1.6 - 0.6 * ((t * 2) % 1)), "#ffffff", 0.7, 0.06, 0); } }
  /** Forget the last match, keep everything loaded. */
  reset() { this.coming = []; for (const a of Array.from(this.actors.values())) this.retire(a); this.actors.clear(); for (const a of this.leaving) this.retire(a); this.leaving = []; this.parts.clear(); this.tick = -1; this.goalT = -1; this.mood = this.wantMood = 0; this.intro = 0; this.nerve = [1, 1]; this.nerveGhost = [1, 1]; for (const k of this.keepers) if (k.one) this.endOne(k); }
  dispose() { this.scene.traverse((o) => { const q = o as THREE.Mesh; q.geometry?.dispose?.(); const mt = q.material as THREE.Material | THREE.Material[] | undefined; for (const x of Array.isArray(mt) ? mt : mt ? [mt] : []) { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); } }); this.renderer.dispose(); this.renderer.forceContextLoss(); }
}
void GOAL_HALF;
