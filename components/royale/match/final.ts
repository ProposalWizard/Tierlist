/** The match inside, from the gate to the last whistle: keeps the time, reads the thumb, and tells the picture and the page. Yours to win, yours to defend, or a go at practice. */
import { GOAL, Match, STEP, type End } from "@/lib/royale/pitch/match";
import { NEED } from "@/lib/royale/squad";
import type { Footballer } from "@/lib/royale/pitch/men";
import type { Sound } from "../sound";
import { Stage } from "./stage";
export interface Word { text: string; tone: "good" | "bad" | "plain"; id: number }
/** raid: break them; defend: keep them out; practice: three goes at a school */
export type Part = "raid" | "defend" | "practice";
export type Show = "pass" | "pull" | "send" | "dive" | null;
const ENDS: Record<End, string> = { goal: "GOAL!", saved: "Saved", wide: "Wide", over: "Over the bar", post: "Off the post", blocked: "Blocked", tackled: "Tackled", "cut out": "Cut out", time: "Too slow" };
const BACK: Record<End, string> = { goal: "They score", saved: "SAVED!", wide: "Wide!", over: "Over!", post: "Off the post!", blocked: "BLOCKED!", tackled: "WON IT!", "cut out": "CUT OUT!", time: "Kept out!" };
export interface Plan { us: Footballer[]; them: Footballer[]; goes: boolean[]; seed: number; part: Part; /** win this one and the cup goes up */ cup?: boolean; learnt: Set<string>; learn: (k: string) => void; sound: Sound; say: () => void; /** the whole story: how many went in, and how many goes ended well for you */ done: (goals: number, good: number) => void; paid: () => void }
export class Final {
  readonly m: Match; readonly part: Part; readonly back: boolean; stage: Stage | null = null; word: Word | null = null; show: Show = null; ready = false; over = false; won = false; lifting = false; good = 0; aim: { ang: number; pull: number } | null = null; quick = 1; private down: { id: number; x: number; y: number; pull: boolean } | null = null; private acc = 0; private t = 0; private freeze = 0; private H = 1; private W = 1; private told = false; private words = 0; private dead = false; private wordAt = 0; private whistled = false;
  constructor(private canvas: HTMLCanvasElement, private p: Plan) { this.m = new Match(p.us, p.them, p.seed, p.goes); this.part = p.part; this.back = !p.goes[0]; }
  async open() { const s = new Stage(this.canvas, this.part !== "raid"); await s.load(this.m); if (this.dead) { s.dispose(); return; } this.stage = s; s.fit(this.W, this.H); s.roar(1); this.ready = true; this.hint(); this.p.sound.crowd(this.part === "practice" ? 0.08 : 0.3); this.p.say(); }
  fit(w: number, h: number) { this.W = w; this.H = h; this.stage?.fit(w, h); }
  private get shot() { return this.m.wind >= 0 || this.m.flying === "shot"; }
  private hint() { const L = this.p.learnt, was = this.show; this.show = this.back ? (this.shot ? (L.has("dive") ? null : "dive") : this.m.def.length && !L.has("send") ? "send" : null) : this.m.atk.length > 1 && !L.has("pass") ? "pass" : !L.has("pull") ? "pull" : null; if (was !== this.show) this.p.say(); }
  private know(k: string) { this.p.learnt.add(k); this.p.learn(k); this.hint(); this.p.say(); }
  press(id: number, x: number, y: number) { if (this.lifting && this.t > 2.5) { this.t = 99; return; } if (!this.down && this.ready) this.down = { id, x, y, pull: false }; }
  move(id: number, x: number, y: number) {
    const d = this.down, m = this.m; if (!d || d.id !== id || m.phase !== "play") return; const dx = x - d.x, dy = y - d.y, l = Math.hypot(dx, dy); if (l > 16) d.pull = true;
    if (this.back) { if (l > 42 && this.shot) { this.leap(dx, dy); this.down = null; } return; }
    if (d.pull && m.has >= 0) { this.aim = dy > -10 ? this.read(dx, dy) : null; m.aiming = !!this.aim && l > 16; }
  }
  /** Pull back and it goes the other way: how far across, and how hard. */
  private read(dx: number, dy: number) { const b = this.m.ball, back = Math.max(12, dy); return { ang: Math.max(-1.25, Math.min(1.25, Math.atan2(-dx, back * 1.5) + Math.atan2(-b.x, b.y))), pull: Math.min(1.2, Math.hypot(dx, dy) / Math.min(190, this.H * 0.26)) }; }
  /** A swipe near enough the right way goes the right way: his reach and your timing do the rest. */
  private leap(dx: number, dy: number) { const m = this.m, k = m.keeper, real = m.flying === "shot" ? m.meets(k) : null, ax = real ? real.side : m.mark[0] - k.x, az = (real ? real.z : m.mark[1]) - 1, a = Math.atan2(-dy, dx), b = Math.atan2(az, ax), off = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), ok = off < 0.95 || (Math.abs(az) < 0.75 && Math.sign(dx) === Math.sign(ax) && Math.abs(dx) > Math.abs(dy) * 0.7), n = k.reach; if (m.dive(ok ? ax : Math.cos(a) * n, ok ? az : Math.sin(a) * n)) this.know("dive"); }
  lift(id: number, x: number, y: number, lost = false) {
    const d = this.down; if (!d || d.id !== id) return; this.down = null; const m = this.m, a = this.aim, s = this.stage!; this.aim = null; m.aiming = false; if (lost || m.phase !== "play") return;
    if (this.back) {
      if (this.shot) { if (d.pull) this.leap(x - d.x, y - d.y); else { const [kx, ky] = s.screen(m.keeper.x, 1, m.keeper.y); this.leap(x - kx, y - ky); } return; }
      let on = -1, near = 70; m.atk.forEach((q, i) => { const [sx, sy] = s.screen(q.x, 0.9, q.y), e = Math.hypot(sx - x, sy - y); if (e < near) { near = e; on = i; } }); const g = on >= 0 ? ([m.atk[on].x, m.atk[on].y] as [number, number]) : s.ground(x, y); if (g && m.send(g[0], Math.max(1, Math.min(28, g[1])), on) >= 0) this.know("send"); return;
    }
    if (d.pull) { if (a && a.pull > 0.14) { m.shoot(a.ang, a.pull); this.p.learnt.add("pass"); this.p.learn("pass"); this.know("pull"); } return; }
    let to = -1, near = 96; m.atk.forEach((q, i) => { if (i === m.has) return; const [sx, sy] = s.screen(q.x, 0.9, q.y), e = Math.hypot(sx - x, sy - y); if (e < near) { near = e; to = i; } }); if (to >= 0) this.pass(to);
  }
  pass(i: number) { if (this.m.pass(i)) this.know("pass"); }
  /** keys: 1 to 4 find a man when you attack; the arrows dive, and space sends the nearest man in, when you defend */
  key(k: string) { const m = this.m, n = Number(k); if (this.lifting) { if (this.t > 2.5) this.t = 99; return; } if (!this.back) { if (n >= 1 && m.atk[n - 1]) this.pass(n - 1); return; } const a = ({ arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], a: [-1, 0], d: [1, 0], w: [0, -1] } as Record<string, [number, number]>)[k]; if (a && this.shot) this.leap(a[0] * 50, a[1] * 50); if (k === " " && m.has >= 0 && m.send(m.atk[m.has].x, m.atk[m.has].y, m.has) >= 0) this.know("send"); }
  point(): { x: number; y: number; to?: [number, number] } | null {
    const m = this.m, s = this.stage; if (!s || !this.show || m.phase !== "play") return null; if (this.show === "dive") { const [x, y] = s.screen(m.keeper.x, 0.8, m.keeper.y), [u, v] = s.screen(m.mark[0], m.mark[1], 0), l = Math.hypot(u - x, v - y) || 1; return { x, y, to: [((u - x) / l) * 90, ((v - y) / l) * 90] }; } if (m.has < 0) return null; if (this.show === "send") { const [x, y] = s.screen(m.atk[m.has].x, 0.6, m.atk[m.has].y); return { x, y }; }
    if (this.show === "pass") { let b = -1, v = -9; m.atk.forEach((_, i) => { if (i !== m.has && m.lane(i) > v) { v = m.lane(i); b = i; } }); if (b < 0) return null; const [x, y] = s.screen(m.atk[b].x, 0.6, m.atk[b].y); return { x, y }; } if (m.aiming) return null; const [x, y] = s.screen(m.ball.x, 0, m.ball.y); return { x, y: y + 16, to: [24, Math.min(110, this.H - y - 60)] };
  }
  frame(dt: number) { const s = this.stage; if (!s || this.dead) return; this.tick(dt * this.quick); if (this.dead) return; s.frame(dt, this.m, this.aim, this.over, 0); }
  private tick(dt: number) {
    if (this.word && (this.wordAt += dt) > 1.6 && !this.over) { this.word = null; this.p.say(); } if (this.freeze > 0) { this.freeze -= dt; return; } this.t += dt; const m = this.m, s = this.stage!, S = this.p.sound;
    if (this.lifting) { if (!this.whistled && this.t > 0.9) { this.whistled = true; S.play("cheer", 1); S.play("good", 0.8); S.thump(1.2); this.put("CHAMPIONS!", "good"); } if (this.t > 9 && !this.told) { this.told = true; this.p.done(m.score[0], this.good); } return; }
    if (this.over) { if (this.t > 2.1 && !this.told) { if (this.won && this.p.cup) { this.lifting = true; this.t = 0; this.word = null; s.lift(); S.crowd(0.7); this.p.say(); return; } this.told = true; this.p.done(m.score[this.back ? 1 : 0], this.good); } return; }
    const go = m.go, ph = m.phase; this.acc += dt * m.rate * (this.show && m.phase === "play" ? (this.show === "dive" ? 0.55 : 0.4) : 1); while (this.acc >= STEP) { this.acc -= STEP; m.step(); } if (this.back) this.hint(); this.hear(); if (m.go !== go) { this.aim = null; this.down = null; s.jumpCut(); this.hint(); } if (m.go !== go || m.phase !== ph) this.p.say();
    if (m.phase === "done") { const P = this.part, n = m.score[this.back ? 1 : 0]; this.over = true; this.t = 0; this.won = P === "practice" ? this.good >= 2 : this.back ? n < NEED : n >= NEED; this.show = null; S.play("full", 0.5); this.put(P === "practice" ? `${this.good} of ${m.list.length}` : this.back ? (this.won ? "Kept them out!" : "They win") : this.won ? "You beat them!" : `${n} of ${m.list.length}`, this.won ? "good" : "bad"); if (this.won) { S.play("cheer", 0.7); s.shower(0, 4, 8); s.roar(0.2); } else S.play("groan", 0.3); }
  }
  private put(text: string, tone: Word["tone"]) { this.word = { text, tone, id: ++this.words }; this.wordAt = 0; this.p.say(); }
  private hear() { const m = this.m, s = this.stage!, S = this.p.sound; for (const e of m.heard.splice(0)) {
    if (e.kind === "kick") { S.play(e.hard > 0.5 ? "hit" : "pass", 0.4 + e.hard * 0.4); if (e.hard > 0.5) { s.jolt(0.2); S.thump(0.5); this.freeze = 0.03; } } else if (e.kind === "bounce") S.play("kick", 0.1, 0.8); else if (e.kind === "frame") { S.play("hit", 0.6, 1.8); s.jolt(0.45); this.freeze = 0.06; } else if (e.kind === "touch") S.play("kick", 0.2, 1.2); else if (e.kind === "start") S.play("start", 0.25);
    else if (e.kind === "end") { const g = e.end === "goal", nice = g !== this.back; if (nice) this.good++; this.put((this.back ? BACK : ENDS)[e.end], nice ? "good" : "bad"); if (e.end === "saved") { S.play("save", 0.7); s.jolt(0.35); this.freeze = this.back ? 0.12 : 0.07; }
      if (g) { S.play("net", 0.7); S.thump(1); s.jolt(0.7); this.freeze = 0.13; s.bulge(Math.max(GOAL.x1, Math.min(GOAL.x2, e.x)), e.z); } if (nice) { S.play("few", 0.8); if (g) S.play("groan", 0.25); s.shower(e.x, 1.4, g ? 0.5 : 2); if (this.back) s.roar(1); this.p.paid(); } else if (g) S.play("groan", 0.5); else { S.play("cheer", 0.25); s.roar(1); } }
  } }
  dispose() { this.dead = true; this.stage?.dispose(); this.stage = null; this.p.sound.crowd(0); }
}
