/** One away day from the coach to the result: keeps the time, passes the thumb to the rules, and tells the picture and the page what is so. */
import { GROUNDS, type Ground } from "@/lib/club/awayday/ground";
import { DT, GetIn, type Why } from "@/lib/club/awayday/getin";
import { Match, stars, STEP, type End } from "@/lib/club/awayday/match";
import { MINE, THEIRS, type Footballer } from "@/lib/club/awayday/teams";
import { RED } from "./view/men";
import { OURS, THEIR } from "./view/place";
import { Stage, type Shot } from "./view/stage";
import { Sound } from "./sound";
export type Phase = "load" | "broken" | "start" | "in" | "walk" | "match" | "result" | "nobody";
export type Show = "run" | "pass" | "pull" | "dive" | null;
export interface Word { text: string; tone: "good" | "bad" | "plain"; at: number; small?: string }
const SAID: Record<Why, string> = { torch: "seen by a steward", gate: "shut in the turnstile", water: "soaked", time: "too late" };
const ENDS: Record<End, [mine: string, theirs: string]> = { goal: ["GOAL!", "They score"], saved: ["Saved", "What a save!"], wide: ["Wide", "Wide!"], over: ["Over the bar", "Over the bar!"], post: ["Off the post", "Off the post!"], blocked: ["Blocked", "Blocked!"], tackled: ["Tackled", "Ball won!"], "cut out": ["Cut out", "Cut out!"], time: ["Too slow", "Held them off!"] };
const KEY = "kib-awayday-1";
const recall = (): { seen: string[]; ground: number } => { try { return { seen: [], ground: 0, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return { seen: [], ground: 0 }; } };
export class Day {
  phase: Phase = "load"; loaded = 0; ground: Ground; n: number; seed = 1; s: GetIn; m: Match | null = null; us: Footballer[] = []; them: Footballer[]; word: Word | null = null; show: Show = null; stars = 0; stage: Stage | null = null; readonly sound = new Sound(); version = 0; /** the thumb on the way in, for the page to draw */ thumb: { x: number; y: number; dx: number; dy: number } | null = null; private mem = recall(); private seen = new Set(this.mem.seen);
  private subs = new Set<() => void>(); private raf = 0; private last = 0; private acc = 0; private t = 0; private freeze = 0; private down: { id: number; x: number; y: number; t: number; pull: boolean } | null = null; private aim: { ang: number; pull: number } | null = null; private dead = false; private W = 1; private H = 1; private wait = 0; private quick = 1;
  constructor(private canvas: HTMLCanvasElement) { this.n = this.mem.ground % GROUNDS.length; this.ground = GROUNDS[this.n]; this.them = THEIRS(this.n); this.s = new GetIn(this.ground); }
  on = (f: () => void) => { this.subs.add(f); return () => void this.subs.delete(f); };
  say() { this.version++; this.subs.forEach((f) => f()); }
  async open() {
    try { this.stage = new Stage(this.canvas); this.fit(this.W, this.H); await this.stage.load((k) => { this.loaded = k; this.say(); }); if (this.dead) return; this.stage.lay(this.ground); this.home(); this.last = performance.now(); this.loop(this.last); } catch (e) { console.error(e); if (!this.dead) { this.phase = "broken"; this.say(); } }
  }
  fit(w: number, h: number) { this.W = w; this.H = h; this.stage?.fit(w, h); }
  private keep() { try { localStorage.setItem(KEY, JSON.stringify({ seen: Array.from(this.seen), ground: this.n })); } catch { /* a private window: nothing is kept */ } }
  private learnt(k: string) { if (!this.seen.has(k)) { this.seen.add(k); this.keep(); } this.show = null; }
  private home() { this.phase = "start"; this.s = new GetIn(this.ground); this.m = null; this.word = null; this.stage!.jumpCut(); this.stage!.half(false); this.say(); }
  /** A different ground, back at its front door. */
  another() { this.sound.play("tap"); this.n = (this.n + 1) % GROUNDS.length; this.keep(); this.ground = GROUNDS[this.n]; this.them = THEIRS(this.n); this.stage!.lay(this.ground); this.home(); }
  go() { this.sound.wake(); this.sound.play("tap"); this.seed = (Date.now() & 0xffff) + 1; this.s = new GetIn(this.ground); this.m = null; this.stage!.half(false); this.phase = "in"; this.acc = this.t = 0; this.word = null; this.stage!.under = 0; this.show = this.seen.has("run") ? null : "run"; this.sound.crowd(0.05); this.say(); }
  skip() { if (this.phase === "walk") this.kickOff(); }
  private kickOff() { this.phase = "match"; this.m = new Match(this.us, this.them, this.seed); this.t = this.acc = 0; this.word = null; this.sound.crowd(0.22); this.hint(); this.say(); }
  private hint() { const m = this.m!; if (m.now.mine) this.show = !this.seen.has("pass") && m.atk.length > 1 ? "pass" : !this.seen.has("pull") ? "pull" : null; else this.show = this.seen.has("dive") ? null : "dive"; }
  // ── the thumb
  press(id: number, x: number, y: number) { this.sound.wake(); if (this.phase === "walk") return this.skip(); if (this.down) return; this.down = { id, x, y, t: performance.now(), pull: false }; if (this.phase === "in") { this.thumb = { x, y, dx: 0, dy: 0 }; } }
  move(id: number, x: number, y: number) {
    const d = this.down; if (!d || d.id !== id) return; let dx = x - d.x, dy = y - d.y; const l = Math.hypot(dx, dy); if (this.phase === "in") { const R = 62; if (l > R * 1.25) { const k = (l - R * 1.25) / l; d.x += dx * k; d.y += dy * k; dx = x - d.x; dy = y - d.y; } const q = Math.hypot(dx, dy); this.s.push = q > 7 ? [dx / Math.max(R, q), -dy / Math.max(R, q)] : [0, 0]; this.thumb = { x: d.x, y: d.y, dx, dy }; if (q > 22 && this.show === "run") { this.learnt("run"); this.say(); } return; }
    const m = this.m; if (this.phase !== "match" || !m || m.phase !== "play") return; if (m.now.mine) { if (l > 16) d.pull = true; if (d.pull && m.has >= 0) { this.aim = this.read(dx, dy); m.aiming = l > 16; } } else if (l > 58) this.swipe(dx, dy);
  }
  /** Pull back and it goes the other way: how far across, and how hard. */
  private read(dx: number, dy: number) { const l = Math.hypot(dx, dy), b = this.m!.ball, back = Math.max(12, dy), reach = Math.atan2(-dx, back * 1.5); return { ang: Math.max(-1.25, Math.min(1.25, reach + Math.atan2(-b.x, b.y))), pull: Math.min(1.2, l / Math.min(190, this.H * 0.24)) }; }
  private swipe(dx: number, dy: number) { const m = this.m!; if (m.keeper.dive || (m.flying !== "shot" && m.wind < 0)) return; const l = Math.hypot(dx, dy) || 1; m.dive((dx / l) * 2.4, (-dy / l) * 1.5 - (dy > 0 ? 0 : 0.0)); this.learnt("dive"); this.down = null; this.say(); }
  lift(id: number, x: number, y: number, lost = false) {
    const d = this.down; if (!d || d.id !== id) return; this.down = null; this.thumb = null; this.s.push = [0, 0]; const m = this.m, dx = x - d.x, dy = y - d.y, l = Math.hypot(dx, dy); const a = this.aim; this.aim = null; if (this.phase !== "match" || !m) return; m.aiming = false; if (lost || m.phase !== "play") return;
    if (!m.now.mine) { if (l > 24) this.swipe(dx, dy); return; } if (d.pull) { if (a && a.pull > 0.14 && dy > -10) { m.shoot(a.ang, a.pull); this.seen.add("pass"); this.learnt("pull"); this.say(); } return; }
    let to = -1, near = 92; m.atk.forEach((q, i) => { if (i === m.has) return; const [sx, sy] = this.stage!.screen(q.x, 0.9, -(THEIR - q.y)), e = Math.hypot(sx - x, sy - y); if (e < near) { near = e; to = i; } }); if (to >= 0 && m.pass(to)) { if (this.show === "pass") { this.learnt("pass"); this.show = this.seen.has("pull") ? null : "pull"; } this.say(); }
  }
  /** Where the hand should point, in screen spots. */
  point(): { x: number; y: number; to?: [number, number] } | null {
    const m = this.m, st = this.stage; if (!st || !this.show) return null; if (this.show === "run") { const l = this.s.lead; if (!l) return null; const [x, y] = st.screen(l.x, 0, -l.y); return { x, y: y + 70, to: [0, -95] }; } if (!m || m.phase !== "play") return null;
    if (this.show === "pass") { if (m.has < 0 || m.flying) return null; let b = -1, v = -9; m.atk.forEach((_, i) => { if (i !== m.has && m.lane(i) > v) { v = m.lane(i); b = i; } }); if (b < 0) return null; const [x, y] = st.screen(m.atk[b].x, 0.6, -(THEIR - m.atk[b].y)); return { x, y }; }
    if (this.show === "pull") { if (m.has < 0 || m.aiming || m.atk[m.has].y > 17) return null; const [x, y] = st.screen(m.ball.x, 0, -(THEIR - m.ball.y)); return { x, y: y + 20, to: [30, 120] }; }
    if (m.flying !== "shot" || m.keeper.dive) return null; const p = m.meets(m.keeper); if (!p) return null; const [x, y] = st.screen(m.keeper.x, 1, -(OURS + m.keeper.y)); return { x, y: y + 70, to: [Math.max(-110, Math.min(110, p.side * 70)), -20 - p.z * 40] };
  }
  aiming() { return this.aim; }
  hidden(h: boolean) { this.sound.hush(h); if (!h) this.last = performance.now(); }
  // ── time
  private loop = (now: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.loop); const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now; this.tick(dt * this.quick); const shot: Shot = this.phase === "start" ? "far" : this.phase === "in" || this.phase === "nobody" ? "in" : this.phase === "walk" ? "walk" : this.phase === "result" ? "end" : "match"; try { this.stage!.frame(dt * this.quick, shot, this.s, this.m, this.us, this.them, this.t, this.aim); } catch (e) { console.error(e); cancelAnimationFrame(this.raf); this.phase = "broken"; this.say(); }
  };
  private tick(dt: number) {
    if (this.word && (this.word.at += dt) > 1.7) { this.word = null; this.say(); } if (this.freeze > 0) { this.freeze -= dt; return; } this.t += dt; const st = this.stage!;
    if (this.phase === "in") { this.acc += dt; while (this.acc >= DT) { this.acc -= DT; this.s.step(); } this.hearIn(); if (this.s.over) { this.wait += dt; if (this.wait > 0.9) { this.wait = 0; this.us = this.s.got.map((q) => MINE[q.i]); this.t = 0; if (this.us.length) { this.phase = "walk"; st.half(true); st.jumpCut(); this.sound.crowd(0.2); st.roar(0.6); this.sound.play("few", 0.4); } else { this.phase = "nobody"; this.stars = 0; this.sound.play("groan", 0.4); this.sound.crowd(0.04); } this.word = null; this.say(); } } return; }
    if (this.phase === "walk") { if (this.t > 1.9) this.kickOff(); return; } if (this.phase !== "match") return; const m = this.m!, go = m.go, ph = m.phase; this.acc += dt * m.rate * (this.show === "pass" || this.show === "pull" ? 0.45 : 1); /* the first go waits for a new player */ while (this.acc >= STEP) { this.acc -= STEP; m.step(); } this.hearMatch(); if (m.go !== go || m.phase !== ph) { if (m.go !== go) { this.aim = null; this.down = null; st.jumpCut(); this.hint(); } this.say(); }
    if (m.phase === "done") { this.phase = "result"; this.show = null; this.stars = stars(this.us.length, ...m.score); this.sound.play("full", 0.5); this.sound.crowd(0.1); if (this.stars > 1) { this.sound.play("cheer", 0.5); st.shower(0, 6, -(THEIR - 12), [...RED, "#ffc531"]); } this.say(); }
  }
  private hearIn() {
    const st = this.stage!; for (const e of this.s.news.splice(0)) { if (e.kind === "caught") { this.word = { text: `${MINE[e.i].short} is out`, small: SAID[e.why], tone: "bad", at: 0 }; this.sound.play("start", 0.3, 1.15); st.jolt(0.42); this.freeze = 0.07; if (e.why === "water") st.dust(e.x, e.y, 8, "#d8f1ff"); else st.dust(e.x, e.y, 5); this.say(); } else if (e.kind === "open") { this.word = { text: "Door open", tone: "good", at: 0 }; this.sound.play("open", 0.6); this.sound.play("good", 0.35); st.jolt(0.2); this.say(); } else if (e.kind === "in") { this.sound.play("good", 0.4, 0.9 + e.i * 0.07); this.say(); } else if (e.kind === "gate" && this.near(e.n)) this.sound.play("tap", 0.22, e.open ? 1.2 : 0.8); }
  }
  private near(i: number) { const l = this.s.lead, g = this.ground.turnstiles[i].gate; return !!l && Math.hypot(l.x - (g[0] + g[2]) / 2, l.y - g[1]) < 9; }
  private hearMatch() {
    const st = this.stage!, m = this.m!; for (const e of m.heard.splice(0)) {
      if (e.kind === "kick") { this.sound.play(e.hard > 0.5 ? "hit" : "pass", 0.35 + e.hard * 0.3); if (e.hard > 0.6) st.jolt(0.16); } else if (e.kind === "bounce") this.sound.play("kick", 0.1, 0.8); else if (e.kind === "frame") { this.sound.play("hit", 0.5, 1.7); st.jolt(0.4); } else if (e.kind === "touch") this.sound.play("kick", 0.2, 1.2); else if (e.kind === "start") this.sound.play("start", 0.28);
      else if (e.kind === "end") { const good = e.mine === (e.end === "goal"), w = ENDS[e.end][e.mine ? 0 : 1], scorer = m.now.scorer; this.word = { text: w, small: e.end === "goal" ? scorer?.name : undefined, tone: good ? "good" : e.mine && e.end !== "goal" ? "plain" : "bad", at: 0 }; if (e.end === "goal") { this.sound.play("net", 0.6); this.sound.play(e.mine ? "groan" : "cheer", e.mine ? 0.35 : 0.5); if (e.mine) this.sound.play("few", 0.6); st.jolt(0.62); this.freeze = 0.1; st.place!.bulge(e.mine ? 0 : 1, e.x, e.mine ? THEIR : OURS, e.z); if (e.mine) st.shower(e.x, 1.6, -(THEIR - 2), RED); else st.roar(1.4); } else if (e.end === "saved") { this.sound.play("save", 0.6); st.jolt(0.34); this.freeze = 0.06; if (!e.mine) this.sound.play("few", 0.5); else st.roar(0.8); } else { this.sound.play(e.end === "post" ? "hit" : "kick", 0.3); if (e.mine) st.roar(0.5); } this.say(); }
    }
  }
  /** For the checks: run faster. */
  speed(k: number) { this.quick = k; }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.sound.dispose(); this.stage?.dispose(); this.subs.clear(); }
}
