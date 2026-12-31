/** One match or one drill from the walk-out to the last whistle: keeps the time, passes the thumb to the rules, and tells the picture and the page what is so. */
import { Match, STEP, type End } from "@/lib/club/pitch/match";
import type { Footballer } from "@/lib/club/pitch/teams";
import { OURS, THEIR } from "./view/place";
import { Stage, type Shot } from "./view/stage";
import { Sound } from "./sound";
export type Phase = "load" | "broken" | "walk" | "match" | "over";
/** Who plays whom, in what, and which goes: true = you attack. */
export interface Fixture { us: Footballer[]; them: Footballer[]; kits: [[string, string], [string, string]]; names: [string, string]; goes: boolean[]; seed: number; /** a drill has no score: what counts is said here, and shown as ticks */ drill?: { name: string; say: string; good: "goal" | "stop" }; muted?: boolean }
export type Show = "pass" | "pull" | "dive" | null;
export interface Word { text: string; tone: "good" | "bad" | "plain"; at: number; small?: string }
const ENDS: Record<End, [mine: string, theirs: string]> = { goal: ["GOAL!", "They score"], saved: ["Saved", "What a save!"], wide: ["Wide", "Wide!"], over: ["Over the bar", "Over the bar!"], post: ["Off the post", "Off the post!"], blocked: ["Blocked", "Blocked!"], tackled: ["Tackled", "Ball won!"], "cut out": ["Cut out", "Cut out!"], time: ["Too slow", "Held them off!"] };
const KEY = "kib-pitch-1";
const recall = (): string[] => { try { const l = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(l) ? l : []; } catch { return []; } };
export class Day {
  phase: Phase = "load"; loaded = 0; m: Match; readonly us: Footballer[]; readonly them: Footballer[]; word: Word | null = null; show: Show = null; stage: Stage | null = null; readonly sound = new Sound(); version = 0; private seen = new Set(recall());
  private subs = new Set<() => void>(); private raf = 0; private last = 0; private acc = 0; private t = 0; private freeze = 0; private down: { id: number; x: number; y: number; t: number; pull: boolean } | null = null; private aim: { ang: number; pull: number } | null = null; private dead = false; private W = 1; private H = 1; private quick = 1;
  constructor(private canvas: HTMLCanvasElement, readonly fix: Fixture, private done: (score: [number, number], good: number) => void) { this.us = fix.us; this.them = fix.them; this.m = new Match(fix.us, fix.them, fix.seed, fix.goes); }
  on = (f: () => void) => { this.subs.add(f); return () => void this.subs.delete(f); };
  say() { this.version++; this.subs.forEach((f) => f()); }
  async open() {
    try { this.stage = new Stage(this.canvas); this.fit(this.W, this.H); await this.stage.load((k) => { this.loaded = k; this.say(); }); if (this.dead) return; this.stage.lay(this.fix.kits); if (!this.fix.muted) { this.sound.wake(); this.sound.crowd(0.2); } if (this.fix.drill) this.kickOff(); else { this.phase = "walk"; this.stage.jumpCut(); this.stage.roar(0.6); this.say(); } this.last = performance.now(); this.loop(this.last); } catch (e) { console.error(e); if (!this.dead) { this.phase = "broken"; this.say(); } }
  }
  fit(w: number, h: number) { this.W = w; this.H = h; this.stage?.fit(w, h); }
  private keep() { try { localStorage.setItem(KEY, JSON.stringify(Array.from(this.seen))); } catch { /* a private window: nothing is kept */ } }
  private learnt(k: string) { if (!this.seen.has(k)) { this.seen.add(k); this.keep(); } this.show = null; }
  /** Did this go count? In a match, a goal; in a keeper's drill, no goal. */
  good(end: End | null, mine: boolean) { return !!end && (this.fix.drill?.good === "stop" || !mine ? end !== "goal" : end === "goal"); }
  skip() { if (this.phase === "walk") this.kickOff(); }
  private kickOff() { this.phase = "match"; this.stage!.jumpCut(); this.t = this.acc = 0; this.word = null; this.sound.crowd(this.fix.muted ? 0 : 0.22); this.hint(); this.say(); }
  private hint() { const m = this.m!; if (m.now.mine) this.show = !this.seen.has("pass") && m.atk.length > 1 ? "pass" : !this.seen.has("pull") ? "pull" : null; else this.show = this.seen.has("dive") ? null : "dive"; }
  // ── the thumb
  press(id: number, x: number, y: number) { if (!this.fix.muted) this.sound.wake(); if (this.phase === "walk") return this.skip(); if (this.down) return; this.down = { id, x, y, t: performance.now(), pull: false }; }
  move(id: number, x: number, y: number) {
    const d = this.down; if (!d || d.id !== id) return; const dx = x - d.x, dy = y - d.y, l = Math.hypot(dx, dy);
    const m = this.m; if (this.phase !== "match" || m.phase !== "play") return; if (m.now.mine) { if (l > 16) d.pull = true; if (d.pull && m.has >= 0) { this.aim = this.read(dx, dy); m.aiming = l > 16; } } else if (l > 58) this.swipe(dx, dy);
  }
  /** Pull back and it goes the other way: how far across, and how hard. */
  private read(dx: number, dy: number) { const l = Math.hypot(dx, dy), b = this.m!.ball, back = Math.max(12, dy), reach = Math.atan2(-dx, back * 1.5); return { ang: Math.max(-1.25, Math.min(1.25, reach + Math.atan2(-b.x, b.y))), pull: Math.min(1.2, l / Math.min(190, this.H * 0.24)) }; }
  private swipe(dx: number, dy: number) { const m = this.m!; if (m.keeper.dive || (m.flying !== "shot" && m.wind < 0)) return; const l = Math.hypot(dx, dy) || 1; m.dive((dx / l) * 2.4, (-dy / l) * 1.5 - (dy > 0 ? 0 : 0.0)); this.learnt("dive"); this.down = null; this.say(); }
  lift(id: number, x: number, y: number, lost = false) {
    const d = this.down; if (!d || d.id !== id) return; this.down = null; const m = this.m, dx = x - d.x, dy = y - d.y, l = Math.hypot(dx, dy); const a = this.aim; this.aim = null; if (this.phase !== "match") return; m.aiming = false; if (lost || m.phase !== "play") return;
    if (!m.now.mine) { if (l > 24) this.swipe(dx, dy); return; } if (d.pull) { if (a && a.pull > 0.14 && dy > -10) { m.shoot(a.ang, a.pull); this.seen.add("pass"); this.learnt("pull"); this.say(); } return; }
    let to = -1, near = 92; m.atk.forEach((q, i) => { if (i === m.has) return; const [sx, sy] = this.stage!.screen(q.x, 0.9, -(THEIR - q.y)), e = Math.hypot(sx - x, sy - y); if (e < near) { near = e; to = i; } }); if (to >= 0 && m.pass(to)) { if (this.show === "pass") { this.learnt("pass"); this.show = this.seen.has("pull") ? null : "pull"; } this.say(); }
  }
  /** Where the hand should point, in screen spots. */
  point(): { x: number; y: number; to?: [number, number] } | null {
    const m = this.m, st = this.stage; if (!st || !this.show) return null; if (!m || m.phase !== "play") return null;
    if (this.show === "pass") { if (m.has < 0 || m.flying) return null; let b = -1, v = -9; m.atk.forEach((_, i) => { if (i !== m.has && m.lane(i) > v) { v = m.lane(i); b = i; } }); if (b < 0) return null; const [x, y] = st.screen(m.atk[b].x, 0.6, -(THEIR - m.atk[b].y)); return { x, y }; }
    if (this.show === "pull") { if (m.has < 0 || m.aiming || m.atk[m.has].y > 17) return null; const [x, y] = st.screen(m.ball.x, 0, -(THEIR - m.ball.y)); return { x, y: y + 20, to: [30, 120] }; }
    if (m.flying !== "shot" || m.keeper.dive) return null; const p = m.meets(m.keeper); if (!p) return null; const [x, y] = st.screen(m.keeper.x, 1, -(OURS + m.keeper.y)); return { x, y: y + 70, to: [Math.max(-110, Math.min(110, p.side * 70)), -20 - p.z * 40] };
  }
  aiming() { return this.aim; }
  hidden(h: boolean) { this.sound.hush(h); if (!h) this.last = performance.now(); }
  // ── time
  private loop = (now: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.loop); const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now; this.tick(dt * this.quick); const shot: Shot = this.phase === "walk" ? "walk" : this.phase === "over" ? "end" : "match"; try { this.stage!.frame(dt * this.quick, shot, this.m, this.us, this.them, this.t, this.aim); } catch (e) { console.error(e); cancelAnimationFrame(this.raf); this.phase = "broken"; this.say(); }
  };
  private tick(dt: number) {
    if (this.word && (this.word.at += dt) > 1.7) { this.word = null; this.say(); } if (this.freeze > 0) { this.freeze -= dt; return; } this.t += dt; const st = this.stage!;
    if (this.phase === "walk") { if (this.t > 1.9) this.kickOff(); return; } const m = this.m; if (this.phase === "over") { if (this.t > 1.7 && !this.told) { this.told = true; this.done(m.score, m.list.filter((g) => this.good(g.end, g.mine)).length); } return; } if (this.phase !== "match") return; const go = m.go, ph = m.phase; this.acc += dt * m.rate * (this.show === "pass" || this.show === "pull" ? 0.45 : 1); /* the first go waits for a new player */ while (this.acc >= STEP) { this.acc -= STEP; m.step(); } this.hearMatch(); if (m.go !== go || m.phase !== ph) { if (m.go !== go) { this.aim = null; this.down = null; st.jumpCut(); this.hint(); } this.say(); }
    if (m.phase === "done") { this.phase = "over"; this.t = 0; this.show = null; const [a, b] = m.score, k = m.list.filter((g) => this.good(g.end, g.mine)).length, won = this.fix.drill ? k > 1 : a > b; this.sound.play("full", 0.5); this.word = { text: this.fix.drill ? `${k} out of ${m.list.length}` : won ? "You beat them!" : a === b ? "A draw" : "Beaten", tone: won ? "good" : "bad", at: -9 }; if (won) { this.sound.play("cheer", 0.5); st.shower(0, 6, -(THEIR - 12), [...this.fix.kits[0], "#ffc531"]); } this.say(); }
  }
  private told = false;
  private hearMatch() {
    const st = this.stage!, m = this.m!; for (const e of m.heard.splice(0)) {
      if (e.kind === "kick") { this.sound.play(e.hard > 0.5 ? "hit" : "pass", 0.35 + e.hard * 0.3); if (e.hard > 0.6) st.jolt(0.16); } else if (e.kind === "bounce") this.sound.play("kick", 0.1, 0.8); else if (e.kind === "frame") { this.sound.play("hit", 0.5, 1.7); st.jolt(0.4); } else if (e.kind === "touch") this.sound.play("kick", 0.2, 1.2); else if (e.kind === "start") this.sound.play("start", 0.28);
      else if (e.kind === "end") { const good = e.mine === (e.end === "goal"), w = ENDS[e.end][e.mine ? 0 : 1], scorer = m.now.scorer; this.word = { text: w, small: e.end === "goal" ? scorer?.name : undefined, tone: good ? "good" : e.mine && e.end !== "goal" ? "plain" : "bad", at: 0 }; if (e.end === "goal") { this.sound.play("net", 0.6); this.sound.play(e.mine ? "groan" : "cheer", e.mine ? 0.35 : 0.5); if (e.mine) this.sound.play("few", 0.6); st.jolt(0.62); this.freeze = 0.1; st.place!.bulge(e.mine ? 0 : 1, e.x, e.mine ? THEIR : OURS, e.z); if (e.mine) st.shower(e.x, 1.6, -(THEIR - 2), this.fix.kits[0]); else st.roar(1.4); } else if (e.end === "saved") { this.sound.play("save", 0.6); st.jolt(0.34); this.freeze = 0.06; if (!e.mine) this.sound.play("few", 0.5); else st.roar(0.8); } else { this.sound.play(e.end === "post" ? "hit" : "kick", 0.3); if (e.mine) st.roar(0.5); } this.say(); }
    }
  }
  /** For the checks: run faster. */
  speed(k: number) { this.quick = k; }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.sound.dispose(); this.stage?.dispose(); this.subs.clear(); }
}
