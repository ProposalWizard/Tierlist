/**
 * HOME FOR TEA, as you see and feel it: the camera running behind you, two kids, one thumb.
 * What happens is decided in lib/toss/dash/race.ts, a fixed step at a time; this asks it for a little more each
 * frame, draws the moment in between, and passes the thumb on. It borrows everything else from the game (game.ts).
 */
import * as T from "three";
import { pull } from "../../../lib/toss/aim";
import { CAR, DARE, END, GAPS, kind, MINE, PUDDLES, spot, TURN, way } from "../../../lib/toss/dash/course";
import { Dash, type Kid, type Tell } from "../../../lib/toss/dash/race";
import { aimPath, BALL_R, STEP, strike } from "../../../lib/toss/sim";
import type { Ev, Kick, Level } from "../../../lib/toss/types";
import { ALL_SHARP } from "../director";
import type { Bits } from "../scene/bits";
import type { Guide } from "../scene/guide";
import { surface, type Uniforms } from "../scene/materials";
import type { Shot, Stage } from "../scene/stage";
import type { Stars } from "../scene/stars";
import { dress, type Pose, shadowy } from "../scene/toys";
import type { Sound } from "../sound";
import type { Lean } from "../director";
import { Body, type Files } from "./kids";
import { CATS, WindowView } from "./views";

type V = { x: number; y: number; z: number };
export interface Host { stage: Stage; sound: Sound; bits: Bits; guide: Guide; hang: Stars; lean: Lean; calm: boolean; cast: Cast; size(): [number, number]; thumb(x0: number, y0: number, x: number, y: number, k: number): void; thumbOff(): void }
/** Where the pointing hand is, and what it is asking for (MindTheWindow.tsx draws it). */
export type Hand = { x: number; y: number; do: "steer" | "pull" } | null;

/** The two kids and the last bits of street only this level needs: made once for the world, and put away when you are not running. */
export class Cast {
  readonly group = new T.Group(); readonly you: Body; readonly deano: Body; readonly mats: T.ShaderMaterial[]; readonly theirs: WindowView;
  constructor(f: Files, stage: Stage) {
    const u = stage.u; CATS.sit = f.cat.sit; CATS.leap = f.cat.leap;
    this.you = new Body(f, u, { shirt: [0.62, 0.035, 0.03], stripe: [0.78, 0.74, 0.66], shorts: [0.72, 0.69, 0.62], hair: [0.085, 0.045, 0.022], skin: [1, 1, 1], cut: "curly", hoops: 0 });
    this.deano = new Body(f, u, { shirt: [0.03, 0.13, 0.50], stripe: [0.80, 0.77, 0.70], shorts: [0.03, 0.035, 0.06], hair: [0.50, 0.17, 0.035], skin: [1.12, 1.03, 0.98], cut: "crew", hoops: 1 });
    for (const b of [this.you, this.deano]) { b.group.children[0].traverse((o) => shadowy(o)); this.group.add(b.group); } const kit = stage.kit, brick = kit.own("dash brick", () => surface(u as Uniforms, kit.pics, false, { pic: "brick_d", bumps: "brick_nr", bump: 1.15, rough: 0.8, rich: 0.62 })), slate = kit.own("dash slate", () => surface(u as Uniforms, kit.pics, false, { pic: "slate_d", bumps: "slate_nr", bump: 1, rough: 0.36, shine: 1.3 }));
    // the two ends of the terrace are open to nothing at the far bend: a garden wall closes each
    for (const s of [1, -1]) for (const [h, y, d, m, c] of [[2.5, 1.25, 0.24, brick, [0.62, 0.66, 0.68]], [0.09, 2.54, 0.34, kit.mat("plain"), [0.20, 0.17, 0.15]]] as const) { const L = 18, g = new T.BoxGeometry(d, h, L), uv = g.getAttribute("uv"), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / 2.2, (p.getY(i) + y) / 2.2); const o = new T.Mesh(dress(g, [...c]), m); o.position.set(s * 4.98, y, -44.3); o.userData.own = true; this.group.add(o); }
    // and behind it the side of a tall house, with somebody in
    for (const s of [1, -1]) { const g = new T.BoxGeometry(0.3, 6.3, 24), uv = g.getAttribute("uv"), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / 2.2, p.getY(i) / 2.2); const o = new T.Mesh(dress(g, [0.44, 0.45, 0.47]), brick); o.position.set(s * 5.13, 3.15, -48); this.group.add(o); { const r = new T.BoxGeometry(4.2, 0.12, 24.5), q = r.getAttribute("position"), w = r.getAttribute("uv"); for (let i = 0; i < q.count; i++) w.setXY(i, q.getZ(i) / 2, q.getX(i) / 2); const roof = new T.Mesh(dress(r, [0.5, 0.5, 0.55]), slate); roof.position.set(s * 6.75, 7.4, -48); roof.rotation.z = s * 0.56; this.group.add(roof); } for (const [z, y] of [[-38.6, 5.1], [-42.2, 5.1], [-45.4, 5.1], [-50, 5.1]]) { const lit = new T.Mesh(dress(new T.BoxGeometry(0.06, 1.15, 0.8), z > -40 || z === -45.4 ? [1.5, 0.78, 0.3] : [0.05, 0.05, 0.07]), kit.mat(z > -40 || z === -45.4 ? "glow" : "plain")), sill = new T.Mesh(dress(new T.BoxGeometry(0.2, 0.09, 1.02), [0.42, 0.37, 0.29]), kit.mat("plain")), bars = [new T.Mesh(dress(new T.BoxGeometry(0.1, 1.2, 0.05), [0.5, 0.46, 0.4]), kit.mat("plain")), new T.Mesh(dress(new T.BoxGeometry(0.1, 0.05, 0.84), [0.5, 0.46, 0.4]), kit.mat("plain"))]; lit.position.set(s * 4.96, y, z); sill.position.set(s * 4.93, y - 0.62, z); for (const b of bars) b.position.set(s * 4.94, y, z); this.group.add(lit, sill, ...bars); } }
    this.theirs = new WindowView(kit, false); this.group.add(this.theirs.group); this.mats = [...this.you.mats, ...this.deano.mats]; this.group.visible = false;
  }
}

const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), AX = new T.Vector3(), DQ = new T.Quaternion(), PV = new T.Vector3();
const mix = (a: number, b: number, k: number) => a + (b - a) * k, turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, smooth = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
interface Still { ball: V; his: V; you: Kid; deano: Kid; poses: Pose[] }

export class DashPlay {
  readonly race: Dash; hand: Hand = null; /** the three stars have changed, or it is all over */ done = false; private clock = 0; private a!: Still; private b!: Still; private q = new T.Quaternion(); private q2 = new T.Vector3(); private told = 0; private evi = 0; private t = 0; private rate = 1; poses: Pose[] = [];
  private want: number; private finger: { id: number; x: number; y: number; from: number; dx: number; dy: number; pulling: boolean } | null = null; private hover: number | null = null; private aim: Kick | null = null; private held = { l: false, r: false, kick: -1, yaw: 0 }; private notch = 0;
  private yaw: number; private at = new T.Vector3(); private look = new T.Vector3(); private fov = 64; private near = 0; private first = true; private shake = 0; private taken = -1; private lost = 0; private in_ = 0; private steered = 0; private kicks = 0; private lit = 0; private squash = 0;
  constructor(private h: Host, readonly level: Level, private teach: boolean) {
    this.race = new Dash(level); this.want = this.race.lb; const w = way(0); this.yaw = Math.atan2(w.fx, w.fz); h.cast.group.visible = true; h.cast.theirs.lamp(0.55); h.stage.race(null);
    const P = h.stage.u.uPud?.value as T.Vector4[] | undefined; if (P) { PUDDLES.forEach((p, i) => P[i].set(p.x, p.z, p.rx, p.rz)); h.stage.u.uDry.value = 0.16; }
    h.hang.set([{ p: { x: DARE.x, y: 0.3, z: way(DARE.s).z }, d: 0.36, had: false }, { p: { x: MINE.x, y: 4.06, z: MINE.z - 0.45 }, d: 0.8, had: false }]);
  }
  /** The toys' own pictures are only there once the stage has laid the level out. */
  ready() { this.b = this.still(); this.a = this.b; this.poses = this.b.poses.map((p) => p.slice()); this.camera(1, true); return this.shot(); }
  private still(): Still { const r = this.race, p = r.sim.ball.p; return { ball: { ...p }, his: { ...r.his }, you: { ...r.you }, deano: { ...r.deano }, poses: this.h.stage.views.map((v) => v.read(r.sim.toy(v.id)!)) }; }
  /** Leave the street as it was found. */
  leave() { this.h.cast.group.visible = false; this.h.stage.race(null); this.h.guide.hide(); this.h.thumbOff(); const u = this.h.stage.u; (u.uPud?.value as T.Vector4[] | undefined)?.forEach((p) => p.set(0, 99, 0.1, 0.1)); if (u.uDry) { u.uDry.value = 0; u.uCas.value = 0; } }

  // ------------------------------------------------------------ one thumb, or a mouse, or keys
  private go() { this.h.sound.wake(); if (this.race.mode === "ready") { this.race.go(); this.h.sound.play("whoosh", 0.4, 1.2); } }
  down(id: number, x: number, y: number) { this.go(); if (this.finger) return; this.hover = null; this.finger = { id, x, y, from: this.want, dx: 0, dy: 0, pulling: false }; }
  move(id: number, x: number, y: number) {
    const [W, H] = this.h.size(), f = this.finger, far = Math.min(W, 560); if (!f) { /* a mouse steers without being pressed */ if (this.hover !== null && this.race.mode !== "ready") this.want += ((x - this.hover) / far) * 4.4; this.hover = x; this.keep(); return; } if (f.id !== id) return; f.dx = x - f.x; f.dy = y - f.y;
    if (this.race.gap && this.race.aim() && f.dy > H * 0.035 && (f.pulling || f.dy > Math.abs(f.dx) * 0.5)) f.pulling = true; else if (!f.pulling) { this.want = f.from + (f.dx / far) * 4.9; this.keep(); if (Math.abs(f.dx) > 14) this.steered += 0.1; }
    if (f.pulling) this.draw(f.dx / H, f.dy / H, f.x, f.y, x, y);
  }
  private keep() { this.want = Math.min(2.6, Math.max(-2.6, this.want)); }
  up(id: number, gone = false) { const f = this.finger; if (!f || f.id !== id) return; this.finger = null; if (f.pulling && !gone) this.fire(); this.drop(); }
  key(k: string, on: boolean) {
    const h = this.held, K = k.toLowerCase(); if (K === "arrowleft" || K === "a") h.l = on; else if (K === "arrowright" || K === "d") h.r = on; else if (K === " " || K === "arrowdown" || K === "s") { if (on) { this.go(); if (h.kick < 0 && this.race.gap && this.race.aim()) { h.kick = 0; h.yaw = 0; } } else if (h.kick >= 0) { h.kick = -1; this.fire(); this.drop(); } return true; } else return false; if (on) this.go(); return true;
  }
  private draw(dx: number, dy: number, x0 = 0, y0 = 0, x = 0, y = 0) {
    const g = this.race.gap, l = this.race.aim(); if (!g || !l) { this.drop(); return; } const k = pull(l, dx, dy); this.aim = k && kind(g, k, this.race.tries); if (x0 || y0) this.h.thumb(x0, y0, x, y, this.aim?.power ?? 0); if (!this.aim) { this.h.guide.hide(); return; } this.h.guide.show(aimPath(l, this.aim, g.id === "window" ? 1.15 : 0.9)); const n = Math.floor(this.aim.power * 12); if (n !== this.notch) { this.notch = n; this.h.sound.play("notch", 0.1 + this.aim.power * 0.16, 0.8 + this.aim.power * 0.5); navigator.vibrate?.(3); }
  }
  private drop() { this.aim = null; this.h.guide.hide(); this.h.thumbOff(); }
  private fire() {
    const l = this.race.aim(), k = this.aim; this.aim = null; if (!l || !k) return; const s = strike(l, k), p = this.race.sim.ball.p, n = Math.hypot(s.v.x, s.v.z) || 1; if (!this.race.kick(s.v, s.w, k)) return; this.kicks++; this.squash = 0.12; this.h.sound.play("kick", 0.6 + 0.4 * k.power, 0.95 + 0.06 * (this.kicks % 3)); this.h.bits.kick({ x: p.x, y: 0, z: p.z }, { x: s.v.x / n, y: 0, z: s.v.z / n }, k.power * 0.7, "wet"); this.h.lean.shake(0.2 + 0.3 * k.power); navigator.vibrate?.(10 + Math.round(k.power * 14)); this.want = this.race.lb;
  }

  // ------------------------------------------------------------ a frame
  step(dt: number, wall: number): { shot: Shot; ball: V; show: boolean; q: T.Quaternion; squash?: { d: V; k: number } } {
    const r = this.race, f = this.finger, H = this.held; this.t += dt; if (H.kick >= 0) { H.kick += dt; H.yaw += ((H.r ? 1 : 0) - (H.l ? 1 : 0)) * dt * 0.22; const u = (H.kick / 1.5) % 2, k = 0.06 + 0.3 * (u < 1 ? u : 2 - u); this.draw(-H.yaw, k); } else if (H.l !== H.r) { this.want += (H.r ? 1 : -1) * 4.6 * dt; this.keep(); this.steered += dt; }
    // time runs slower where there is something to do, and slower still while you are at it
    const calm = this.aim || f?.pulling; let want = r.slow; if (calm && r.gap && r.gap.id !== "window") want = 0.11; this.rate += (want - this.rate) * (1 - Math.exp(-dt / (want < this.rate ? 0.06 : 0.12))); this.clock += dt * this.rate; const g = r.gap;
    if (this.aim && g && g.id !== "window" && r.sb > g.b - 0.25) { this.fire(); this.finger = null; this.held.kick = -1; this.drop(); } // the chance is going: it goes with what you have
    const m = Math.min(12, Math.floor(this.clock / STEP)); for (let i = 0; i < m; i++) { r.step(this.want); this.clock -= STEP; if (i >= m - 2) { this.a = this.b; this.b = this.still(); } } if (r.mode === "loose" || r.mode === "kicked") { this.want = Math.max(-2.5, Math.min(2.5, r.lb)); if (f && !f.pulling) { f.from = this.want; f.x += f.dx; f.y += f.dy; f.dx = f.dy = 0; } }
    const k = Math.min(1, this.clock / STEP), a = this.a, b = this.b, jump = Math.hypot(b.ball.x - a.ball.x, b.ball.z - a.ball.z) > 0.6, e = jump ? 1 : k, ball = { x: mix(a.ball.x, b.ball.x, e), y: mix(a.ball.y, b.ball.y, e), z: mix(a.ball.z, b.ball.z, e) }, his = { x: mix(a.his.x, b.his.x, k), y: mix(a.his.y, b.his.y, k), z: mix(a.his.z, b.his.z, k) };
    let show = true; if (r.inn) { const { p, v } = r.inn, t = r.t - r.yourHome; ball.x = p.x + v.x * t; ball.y = p.y + v.y * t - 4.9 * t * t; ball.z = p.z + v.z * t; show = ball.z < MINE.z + 0.3; }
    this.poses = this.h.stage.views.map((v, i) => v.between(a.poses[i], b.poses[i], k, this.poses[i]?.length === b.poses[i].length ? this.poses[i] : []));
    const C_ = this.h.cast, put = (o: T.Object3D | Body, x: Kid, y: Kid, see: V) => (o as Body).show(y, mix(x.x, y.x, k), mix(x.z, y.z, k), turn(x.yaw, y.yaw, k), x.phase + (((y.phase - x.phase + 1.5) % 1) - 0.5) * k, dt * (this.rate < 0.9 && y.act !== "stand" ? Math.max(0.3, this.rate) : 1), wall, see);
    put(C_.you, a.you, b.you, r.mode === "stand" || r.mode === "kicked" ? { x: ball.x, y: ball.y, z: ball.z } : { x: b.you.x + Math.sin(b.you.yaw) * 4, y: 0, z: b.you.z + Math.cos(b.you.yaw) * 4 }); put(C_.deano, a.deano, b.deano, b.deano.act === "dare" ? ball : { x: b.deano.x + Math.sin(b.deano.yaw) * 4, y: 0, z: b.deano.z + Math.cos(b.deano.yaw) * 4 }); this.h.stage.race(r.hisHome >= 0 && r.t > r.hisHome + 0.2 ? null : his);
    // it rolls by how far it has gone
    if (!jump) { const x = ball.x - this.q2.x, z = ball.z - this.q2.z, d = Math.hypot(x, z); if (d > 1e-5) this.q.premultiply(DQ.setFromAxisAngle(AX.set(z / d, 0, -x / d), (d / BALL_R) * (ball.y > 0.3 ? 0.35 : 1))).normalize(); } this.q2.set(ball.x, ball.y, ball.z);
    this.tells(ball); this.evening(dt); this.stars(); this.camera(dt); this.pointing(ball); this.h.stage.sunOn(b.you.x + Math.sin(this.yaw) * 2.2, b.you.z + Math.cos(this.yaw) * 2.2, 5.2); this.squash = Math.max(0, this.squash - dt);
    (this.h.stage.views.find((v) => v.id === "home") as WindowView | undefined)?.blow(wall); C_.theirs.lamp(r.hisHome >= 0 ? 1 : 0.4); this.done = r.over; return { shot: this.shot(), ball, show, q: this.q, squash: this.squash > 0 ? { d: { x: 0, y: 1, z: 0 }, k: 1 - 0.13 * Math.sin((this.squash / 0.12) * Math.PI) } : undefined };
  }
  /** 0..1 along the way, for the line at the top. */
  along(who: "you" | "them") { const r = this.race; return who === "you" ? (r.yourHome >= 0 ? 1 : (0.9 * r.you.s) / END) : r.hisHome >= 0 ? 1 : (0.9 * r.deano.s) / END; }
  /** The sun goes as you run: gold on the way out, the lamps come on as you turn for home. */
  private evening(dt: number) {
    const r = this.race, u = this.h.stage.u, x = this.h.stage.extra as unknown as { to?: { night: number; lamps: number } } | null, k = smooth((r.you.s - TURN[0]) / (END - TURN[0] - 6)); if (x?.to) x.to.night = 0.02 + 0.33 * k; if (r.dusk >= 0) { this.lit += dt; const t = this.lit; u.uCas.value = t < 0.08 ? 1.3 : t < 0.14 ? 0.25 : 1; u.uFront.value = 60; } else u.uCas.value = 0;
  }
  private stars() {
    const r = this.race, H = this.h.hang, past = r.stars[2] ? 0 : r.deano.act === "dare" ? 0 : 1; if (r.stars[2] && this.taken < 0) this.taken = this.t; if (r.hisHome >= 0 && r.yourHome < 0) this.lost = Math.min(1, this.lost + 0.04); if (r.yourHome >= 0 && r.stars[1] && !this.in_) this.in_ = this.t; H.took(0, this.taken >= 0 ? this.t - this.taken : -1); H.passed(0, past); H.took(1, this.in_ ? this.t - this.in_ : -1); H.passed(1, r.you.s < TURN[1] ? 1 : this.lost); H.show(this.t, this.h.calm, true);
  }

  // ------------------------------------------------------------ the camera: behind you, always
  private camera(dt: number, now = false) {
    const r = this.race, y = this.b.you, W = this.h.size(), wide = W[0] > W[1], w = way(y.s + 0.9), to = Math.atan2(w.fx, w.fz), k = (s: number) => (now ? 1 : 1 - Math.exp(-dt / s)); this.yaw = turn(this.yaw, to, k(0.24)); const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), m = way(y.s), off = y.lane * (wide ? 0.55 : 0.72) + 0.42; const back = wide ? 3.9 : 4.1;
    A.set(m.x - m.fz * off - fx * back, wide ? 2.15 : 2.45, m.z + m.fx * off - fz * back); B.set(m.x - m.fz * off * 0.85 + fx * 3.6, 0.72, m.z + m.fx * off * 0.85 + fz * 3.6); let fov = wide ? 56 : 66;
    { /* never through the van, nor over the roof of the car: the camera goes round them as you do */ const van = this.b.poses[this.h.stage.views.findIndex((v) => v.id === "van")], by = (x: number, z: number, d: number) => { const e = smooth((d + 1 - Math.abs(A.z - z)) / 1.2); A.x += Math.max(0, x - A.x) * e; }; if (van && van[1] > -100 && this.yaw * this.yaw > 2.4) { by(van[0] + 2.95, van[1], 1.5); } by(CAR.x + 1.5, CAR.z, 2.4); }
    if (r.mode === "ready") { A.set(0.42, wide ? 1.7 : 1.9, 13.35); B.set(0.25, 0.75, 7.5); } // both of them, side by side
    // the kick: behind the ball, looking at what it is for
    const l = r.aim(), g = r.gap, big = g?.id === "window" || (r.mode === "home"); const near = l && g ? (g.id === "window" ? smooth((r.you.s - g.a + 1.6) / 2.4) : this.aim || this.finger?.pulling ? 1 : 0.55) : big ? 1 : 0; this.near += (near - this.near) * k(big ? 0.28 : 0.16);
    if (this.near > 0.002) { const c = l?.cam ?? (this.cam ?? spot(this.level, GAPS[2], { x: 0, y: 0, z: 3.8 }, way(END)).cam); this.cam = c; C.set(...c.at); A.lerp(C, this.near); C.set(...c.look); B.lerp(C, this.near); fov = mix(fov, c.fov + (wide ? -4 : 2), this.near); }
    if (r.mode === "kicked" || r.mode === "home") { const p = r.sim.ball.p; C.set(p.x, Math.max(0.5, p.y), p.z); if (big) { const e = r.mode === "home" ? smooth((r.t - r.yourHome) / 0.9) : 0; B.lerp(C.set(MINE.x, 3.9, MINE.z), 0.5 * (1 - e)); B.lerp(C.set(0.5, 2.5, 19), e); A.lerp(C.set(0.5, 1.7, wide ? 0 : -0.45), e); } else B.lerp(C, 0.3); }
    A.z = Math.min(A.z, 13.45); /* the garden wall is behind you at the start */ const s = now || this.first ? 1 : k(big ? 0.2 : r.mode === "ready" ? 0.3 : 0.13); this.at.lerp(A, s); this.look.lerp(B, now || this.first ? 1 : k(0.11)); this.fov += (fov - this.fov) * (now ? 1 : k(0.2)); this.first = false; this.shake = Math.max(0, this.shake - dt * 2.4);
  }
  private cam: Level["cam"] | null = null;
  private shot(): Shot { const s = this.h.calm ? 0 : this.shake * this.shake * 0.05, L = this.look.clone(); L.x += Math.sin(this.t * 61) * s; L.y += Math.sin(this.t * 73 + 1.7) * s; return { at: this.at.clone(), look: L, fov: this.fov, sharp: ALL_SHARP, wide: true }; }
  /** The one pointing hand: on the ball, the first time only. */
  private pointing(ball: V) {
    const r = this.race; let d: "steer" | "pull" | null = null; if (r.mode === "ready") d = "steer"; else if (this.teach && r.gap && r.aim() && !this.kicks && !this.aim) d = "pull"; else if (r.gap?.id === "window" && r.mode === "stand" && !this.aim && (this.teach || this.t > 0) && !this.kicks) d = "pull"; if (!d) { this.hand = null; return; } const [W, H] = this.h.size(), c = this.h.stage.cam; PV.set(ball.x, ball.y, ball.z).project(c); this.hand = { x: (PV.x * 0.5 + 0.5) * W, y: (0.5 - PV.y * 0.5) * H, do: d };
  }

  // ------------------------------------------------------------ what it sounds like, and the mess it makes
  private pan(p: V) { return Math.max(-1, Math.min(1, PV.set(p.x, p.y, p.z).project(this.h.stage.cam).x || 0)) * 0.6; }
  private tells(ball: V) {
    const r = this.race, S = this.h.sound, bits = this.h.bits, ev: Ev[] = r.sim.events; for (; this.told < r.tells.length; this.told++) this.hear(r.tells[this.told], ball);
    for (; this.evi < ev.length; this.evi++) { const e = ev[this.evi]; if (e.e === "hit") { if (!e.bounce && e.speed < 0.8) continue; S.knock(e.surf, e.part, e.speed, this.pan(e.at), this.rate); if (e.speed > 1.2) bits.hit(e.surf, e.at, e.n, e.speed); } else if (e.e === "topple") { S.play("topple", 0.75); S.play("bin", 0.8, 0.8, 0, 0.05); this.shake = Math.min(1, this.shake + 0.5); } else if (e.e === "clunk") { S.play("lidback", Math.min(0.8, 0.2 + e.speed * 0.12), 0.9, this.pan(e.at)); bits.hit("dust", { x: e.at.x, y: 0.05, z: e.at.z }, { x: 0, y: 1, z: 0 }, 4); } else if (e.e === "does") S.does(e.toy, e.what, 0); }
  }
  private hear(e: Tell, ball: V) {
    const S = this.h.sound, bits = this.h.bits, r = this.race, d = r.deano; switch (e.e) {
      case "touch": S.play("slab", 0.2, 1.5 + 0.1 * (this.told % 3)); break; case "step": S.play("slab", e.who ? 0.1 / (1 + Math.abs(d.s - r.you.s) * 0.2) : 0.1, 2.1 + 0.16 * (this.told % 4), e.who ? this.pan(d as unknown as V) : 0); break;
      case "splash": bits.splash({ x: e.x, y: 0.02, z: e.z }, 0.55); S.play("splash", e.who ? 0.16 : 0.42, 1.15 + 0.1 * (this.told % 3)); break; case "lose": this.shake = Math.min(1, this.shake + 0.35); navigator.vibrate?.(18); S.play("cloth", 0.5, 0.8); break; case "got": S.play("slab", 0.35, 1.3); break;
      case "spill": S.play("box", 0.8, 0.8); S.play("wood", 0.7, 0.9, 0, 0.06); break; case "open": S.play("whoosh", 0.3, 0.55); break; case "turn": S.play("lamp", 0.7); break; case "fresh": S.play("slab", 0.5, 1); break; case "nick": S.play("kick", 0.6, 1.15); S.play("ooh", 0.3, 1.15); break;
      case "meg": S.play("whoosh", 0.8, 1.35); S.star(1); navigator.vibrate?.([10, 40, 20]); if (!this.h.calm) bits.spark({ x: ball.x, y: 0.3, z: ball.z }, 0.5); break; case "oof": S.play("cloth", 0.9, 0.6); S.play("ooh", 0.5, 1.2, 0, 0.1); S.play("cheer", 0.2, 1.15, 0, 0.3); break;
      case "home": if (e.who === 0) { S.play("whoosh", 0.7, 0.9); S.play("cheer", r.stars[1] ? 0.42 : 0.2, 1.05, 0, 0.1); if (r.stars[1] && !this.h.calm) bits.spark({ x: MINE.x, y: 4, z: MINE.z - 0.5 }, 1); } else S.play(r.yourHome >= 0 ? "slab" : "ooh", 0.35, 1.1); break; default: }
  }
}
