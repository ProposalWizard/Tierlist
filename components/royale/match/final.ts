/** The match inside, from the gate to the last whistle: keeps the time, reads the thumb, and tells the picture and the page. */
import { GOAL, Match, STEP, type End } from "@/lib/royale/pitch/match";
import { NEED } from "@/lib/royale/squad";
import type { Footballer } from "@/lib/royale/pitch/men";
import type { Sound } from "../sound";
import { Stage } from "./stage";
export interface Word { text: string; tone: "good" | "bad" | "plain"; id: number }
const ENDS: Record<End, string> = { goal: "GOAL!", saved: "Saved", wide: "Wide", over: "Over the bar", post: "Off the post", blocked: "Blocked", tackled: "Tackled", "cut out": "Cut out", time: "Too slow" };
export class Final {
  readonly m: Match; stage: Stage | null = null; word: Word | null = null; show: "pass" | "pull" | null = null; ready = false; over = false; won = false; aim: { ang: number; pull: number } | null = null; quick = 1; private down: { id: number; x: number; y: number; pull: boolean } | null = null; private acc = 0; private t = 0; private freeze = 0; private H = 1; private W = 1; private told = false; private words = 0; private dead = false; private wordAt = 0;
  constructor(private canvas: HTMLCanvasElement, us: Footballer[], them: Footballer[], goes: boolean[], seed: number, private learnt: Set<string>, private learn: (k: string) => void, private sound: Sound, private say: () => void, private done: (goals: number) => void, private paid: (goal: number) => void) { this.m = new Match(us, them, seed, goes); }
  async open() { const s = new Stage(this.canvas); await s.load(this.m); if (this.dead) { s.dispose(); return; } this.stage = s; s.fit(this.W, this.H); s.roar(1); this.ready = true; this.hint(); this.sound.crowd(0.3); this.say(); }
  fit(w: number, h: number) { this.W = w; this.H = h; this.stage?.fit(w, h); }
  private hint() { this.show = this.m.atk.length > 1 && !this.learnt.has("pass") ? "pass" : !this.learnt.has("pull") ? "pull" : null; }
  press(id: number, x: number, y: number) { if (!this.down && this.ready) this.down = { id, x, y, pull: false }; }
  move(id: number, x: number, y: number) { const d = this.down, m = this.m; if (!d || d.id !== id || m.phase !== "play") return; const dx = x - d.x, dy = y - d.y, l = Math.hypot(dx, dy); if (l > 16) d.pull = true; if (d.pull && m.has >= 0) { this.aim = dy > -10 ? this.read(dx, dy) : null; m.aiming = !!this.aim && l > 16; } }
  /** Pull back and it goes the other way: how far across, and how hard. */
  private read(dx: number, dy: number) { const b = this.m.ball, back = Math.max(12, dy); return { ang: Math.max(-1.25, Math.min(1.25, Math.atan2(-dx, back * 1.5) + Math.atan2(-b.x, b.y))), pull: Math.min(1.2, Math.hypot(dx, dy) / Math.min(190, this.H * 0.26)) }; }
  lift(id: number, x: number, y: number, lost = false) {
    const d = this.down; if (!d || d.id !== id) return; this.down = null; const m = this.m, a = this.aim; this.aim = null; m.aiming = false; if (lost || m.phase !== "play") return;
    if (d.pull) { if (a && a.pull > 0.14) { m.shoot(a.ang, a.pull); this.learn("pull"); this.learn("pass"); this.show = null; this.say(); } return; }
    let to = -1, near = 96; m.atk.forEach((q, i) => { if (i === m.has) return; const [sx, sy] = this.stage!.screen(q.x, 0.9, q.y), e = Math.hypot(sx - x, sy - y); if (e < near) { near = e; to = i; } }); if (to >= 0) this.pass(to);
  }
  pass(i: number) { if (this.m.pass(i)) { this.learn("pass"); this.hint(); this.say(); } }
  /** keys 1 to 4 find a man */
  key(n: number) { if (this.m.atk[n]) this.pass(n); }
  point(): { x: number; y: number; to?: [number, number] } | null { const m = this.m, s = this.stage; if (!s || !this.show || m.phase !== "play" || m.has < 0) return null; if (this.show === "pass") { let b = -1, v = -9; m.atk.forEach((_, i) => { if (i !== m.has && m.lane(i) > v) { v = m.lane(i); b = i; } }); if (b < 0) return null; const [x, y] = s.screen(m.atk[b].x, 0.6, m.atk[b].y); return { x, y }; } if (m.aiming) return null; const [x, y] = s.screen(m.ball.x, 0, m.ball.y); return { x, y: y + 16, to: [24, Math.min(110, this.H - y - 60)] }; }
  frame(dt: number) { const s = this.stage; if (!s || this.dead) return; this.tick(dt * this.quick); if (this.dead) return; s.frame(dt, this.m, this.aim, this.over, 0); }
  private tick(dt: number) {
    if (this.word && (this.wordAt += dt) > 1.6 && !this.over) { this.word = null; this.say(); } if (this.freeze > 0) { this.freeze -= dt; return; } this.t += dt; const m = this.m, s = this.stage!; if (this.over) { if (this.t > 2.1 && !this.told) { this.told = true; this.done(m.score[0]); } return; }
    const go = m.go, ph = m.phase; this.acc += dt * m.rate * (this.show && m.phase === "play" ? 0.4 : 1); while (this.acc >= STEP) { this.acc -= STEP; m.step(); } this.hear(); if (m.go !== go) { this.aim = null; this.down = null; s.jumpCut(); this.hint(); } if (m.go !== go || m.phase !== ph) this.say();
    if (m.phase === "done") { this.over = true; this.t = 0; this.won = m.score[0] >= NEED; this.show = null; this.sound.play("full", 0.5); this.put(this.won ? "You beat them!" : `${m.score[0]} of ${m.list.length}`, this.won ? "good" : "bad"); if (this.won) { this.sound.play("cheer", 0.7); s.shower(0, 4, 8); s.roar(0.2); } else this.sound.play("groan", 0.3); }
  }
  private put(text: string, tone: Word["tone"]) { this.word = { text, tone, id: ++this.words }; this.wordAt = 0; this.say(); }
  private hear() { const m = this.m, s = this.stage!; for (const e of m.heard.splice(0)) {
    if (e.kind === "kick") { this.sound.play(e.hard > 0.5 ? "hit" : "pass", 0.4 + e.hard * 0.4); if (e.hard > 0.5) { s.jolt(0.2); this.sound.thump(0.5); this.freeze = 0.03; } } else if (e.kind === "bounce") this.sound.play("kick", 0.1, 0.8); else if (e.kind === "frame") { this.sound.play("hit", 0.6, 1.8); s.jolt(0.45); this.freeze = 0.06; } else if (e.kind === "touch") this.sound.play("kick", 0.2, 1.2); else if (e.kind === "start") this.sound.play("start", 0.25);
    else if (e.kind === "end") { const g = e.end === "goal"; this.put(ENDS[e.end], g ? "good" : "bad"); if (g) { this.sound.play("net", 0.7); this.sound.play("few", 0.8); this.sound.play("groan", 0.25); this.sound.thump(1); s.jolt(0.7); this.freeze = 0.13; s.bulge(Math.max(GOAL.x1, Math.min(GOAL.x2, e.x)), e.z); s.shower(e.x, 1.4, 0.5); this.paid(m.score[0]); } else { if (e.end === "saved") { this.sound.play("save", 0.7); s.jolt(0.35); this.freeze = 0.07; } this.sound.play("cheer", 0.25); s.roar(1); } }
  } }
  dispose() { this.dead = true; this.stage?.dispose(); this.stage = null; this.sound.crowd(0); }
}
