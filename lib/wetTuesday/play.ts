/**
 * WET TUESDAY: a raid being played or watched. Turns a finger into the short
 * whole-number inputs the rules understand, keeps the recording, runs the
 * clock (slow motion is only how fast we feed the rules) and tells the screen
 * and the speakers what happened.
 *
 * One finger does it all. Drag slowly: run that way. Flick: kick that way,
 * mid-run or from standing. Flick and hold the end for a moment: high ball.
 * Tap a team-mate: pass to him. A second finger can flick while the first runs.
 */
import { DT, TICKS, isLoud, newMatch, step, type Ev, type Input, type Match, type Raid, type Setup } from "./sim";
import type { Drag, View } from "./view/scene";
import type { Sound } from "./sound";
import { buzz } from "./sound";

const REACH = 44, FAST = 620, SLOW = 0.36, BUDGET = 0.95;
interface Pt { x: number; y: number; t: number }
interface Finger { id: number; h: Pt[]; bx: number; by: number; sx: number; sy: number; t0: number; swipe: number; still: number; fast: boolean; lead: boolean; far: number }
export interface Told { ev: Ev; m: Match }
export class Play {
  m: Match; log: Input[] = []; private q: Input[] = []; private acc = 0; private f: Finger[] = []; private steer = "0,0"; private left = BUDGET; private rate = 1; private stop = 0; private i = 0; drag: Drag | null = null; over = false; paused = false; speed = 1; heard = 0; used = { run: 0, pass: 0, shot: 0 }; slow = false; private off: (() => void)[] = []; private wait = 0;
  constructor(private v: View, private s: Sound, public o: Setup, private tell: (e: Ev, m: Match) => void, private rec?: Raid) { this.m = newMatch(o); }
  /** Listen for fingers on this element. */
  hands(el: HTMLElement) {
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void) => { el.addEventListener(k, f, { passive: false }); this.off.push(() => el.removeEventListener(k, f)); }; if (this.rec) return;
    on("pointerdown", (e) => { if (this.f.length > 1 || (e.pointerType === "mouse" && e.button)) return; e.preventDefault(); this.s.wake(); try { el.setPointerCapture(e.pointerId); } catch { /* fine */ } const p = { x: e.clientX, y: e.clientY, t: performance.now() }; this.f.push({ id: e.pointerId, h: [p], bx: p.x, by: p.y, sx: p.x, sy: p.y, t0: p.t, swipe: 0, still: 0, fast: false, lead: !this.f.length, far: 0 }); });
    on("pointermove", (e) => { const f = this.f.find((q) => q.id === e.pointerId); if (!f) return; e.preventDefault(); for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) this.moved(f, c.clientX, c.clientY); }); const up = (e: PointerEvent) => { const f = this.f.find((q) => q.id === e.pointerId); if (!f) return; this.f = this.f.filter((q) => q !== f); this.lift(f, e.type === "pointercancel"); }; on("pointerup", up); on("pointercancel", up); on("contextmenu", (e) => e.preventDefault());
  }
  private moved(f: Finger, x: number, y: number) {
    const t = performance.now(), l = f.h[f.h.length - 1]; if (Math.abs(x - l.x) + Math.abs(y - l.y) < 0.5) return; f.h.push({ x, y, t }); if (f.h.length > 90) f.h.shift(); f.far = Math.max(f.far, Math.hypot(x - f.h[0].x, y - f.h[0].y));
    let j = f.h.length - 1; while (j > 0 && t - f.h[j].t < 70) j--; const p = f.h[j], v = Math.hypot(x - p.x, y - p.y) / Math.max(16, t - p.t) * 1000;
    if (v > FAST) { if (!f.fast && !f.swipe) { f.sx = p.x; f.sy = p.y; } f.fast = true; f.swipe = t; f.still = 0; } else if (f.fast && v < FAST * 0.35) { f.fast = false; f.still = t; }
    const d = Math.hypot(x - f.bx, y - f.by); if (d > REACH) { f.bx = x - ((x - f.bx) / d) * REACH; f.by = y - ((y - f.by) / d) * REACH; }
  }
  /** The flick as a kick, or null if it is not one. */
  private stroke(f: Finger, now: number): Drag | null {
    if (!f.swipe) return null; const e = f.h[f.h.length - 1], len = Math.hypot(e.x - f.sx, e.y - f.sy), idle = now - Math.max(f.swipe, e.t); if (len < 26) return null; const up = idle > 130 && len > 60; if (idle > 620 || (idle > 130 && !up)) return null;
    let dev = 0; const cx = e.x - f.sx, cy = e.y - f.sy; for (const p of f.h) { if (p.t < f.swipe - 700) continue; const s = ((p.x - f.sx) * cx + (p.y - f.sy) * cy) / (len * len); if (s < 0 || s > 1) continue; const d = (cx * (p.y - f.sy) - cy * (p.x - f.sx)) / len; if (Math.abs(d) > Math.abs(dev)) dev = d; }
    const w = this.world(cx, cy), r = dev / len; return { ...w, bend: Math.abs(r) < 0.05 ? 0 : Math.max(-10, Math.min(10, Math.round(-r * 42))), up };
  }
  /** A finger movement on the glass, as a direction on the grass from your man. */
  private world(dx: number, dy: number) { const b = this.m.ball, a = b.own >= 0 ? this.m.att[b.own] : b.to >= 0 ? this.m.att[b.to] : b, o = this.v.over(a.x, a.y), r = this.v.canvas.getBoundingClientRect(), k = Math.min(1, 90 / (Math.hypot(dx, dy) || 1)), p = this.v.under(r.left + o.x + dx * k, r.top + o.y + dy * k) ?? { x: a.x + dx, y: a.y + dy }, X = p.x - a.x, Y = p.y - a.y, l = Math.hypot(X, Y) || 1; return { x: Math.round((X / l) * 100), y: Math.round((Y / l) * 100), m: Math.round(Math.min(26, (l / k) * 1.7)) }; }
  private lift(f: Finger, cancel: boolean) {
    const now = performance.now(), k = cancel ? null : this.stroke(f, now); if (k) this.kick(k);
    else if (!cancel && f.far < 11 && now - f.t0 < 260) { const r = this.v.canvas.getBoundingClientRect(); let b = -1, bd = 52; for (const a of this.m.att) { if (a.id === this.m.ball.own || (this.m.ball.own < 0 && a.id === this.m.ball.to)) continue; const o = this.v.over(a.x, a.y, 1.2), d = Math.hypot(o.x + r.left - f.h[0].x, o.y + r.top - f.h[0].y); if (d < bd) { bd = d; b = a.id; } } if (b >= 0) { const o = this.m.ball.own >= 0 ? this.m.att[this.m.ball.own] : this.m.ball.to >= 0 ? this.m.att[this.m.ball.to] : this.m.ball, a = this.m.att[b], X = a.x - o.x, Y = a.y - o.y, l = Math.hypot(X, Y) || 1; this.kick({ x: Math.round((X / l) * 100), y: Math.round((Y / l) * 100), m: Math.round(l), bend: 0, up: false }); } }
    if (f.lead) { if (this.f[0]) { this.f[0].lead = true; } else this.push(0, 0); }
  }
  private kick(k: Drag) { if (this.m.phase !== "play") return; if (k.x || k.y) this.q.push([0, 1, k.x, k.y, k.m, k.bend, k.up ? 1 : 0]); this.left = Math.min(this.left, 0.25); buzz(8); }
  trick(n: number) { if (this.m.tricks[n] && this.m.phase === "play") { this.q.push([0, 2, n]); buzz(20); } }
  private push(x: number, y: number) { const k = `${x},${y}`; if (k === this.steer) return; this.steer = k; this.q.push([0, 0, x, y]); }

  /** Real seconds since the last picture. */
  tick(real: number) {
    const m = this.m, now = performance.now(), lead = this.f.find((f) => f.lead); this.drag = null; if (this.paused) { this.v.frame(real, m, 1, 0); return; }
    if (!this.rec) {
      for (const f of this.f) { const k = this.stroke(f, now); if (k) this.drag = k; else if (f.swipe && now - f.swipe > 640) { f.swipe = 0; f.still = 0; } }
      if (lead) { const p = lead.h[lead.h.length - 1], dx = p.x - lead.bx, dy = p.y - lead.by, l = Math.hypot(dx, dy), busy = lead.fast && now - lead.swipe < 130; if (!busy && l > 9 && m.phase === "play") { const w = this.world(dx, dy); this.push(Math.round(w.x / 10), Math.round(w.y / 10)); if (m.ball.own >= 0) this.used.run += real; } }
    }
    const loud = m.ball.own >= 0 && isLoud(m, m.att[m.ball.own]), look = !this.rec && this.f.length > 0 && this.left > 0 && !loud && m.phase === "play"; this.slow = look; if (look) this.left -= real; else if (!this.f.length) this.left = Math.min(BUDGET, this.left + real * 0.3);
    const want = this.rec ? this.speed : look ? SLOW : 1; this.rate += (want - this.rate) * Math.min(1, real * 16); if (this.stop > 0) this.stop -= real; const rate = this.stop > 0 ? 0.06 : this.wait > 0 ? 0.3 : this.rate; if (this.wait > 0) this.wait -= real;
    this.acc += Math.min(real, 0.1) * rate; while (this.acc >= DT && !this.over) {
      this.acc -= DT; let put: Input[] = []; if (this.rec) { while (this.i < this.rec.in.length && this.rec.in[this.i][0] <= m.tick) put.push(this.rec.in[this.i++]); } else { put = this.q.map((q) => { q[0] = m.tick; return q; }); this.q = []; this.log.push(...put); }
      this.v.keep(m); const ev = step(m, put); this.v.events(ev, m); for (const e of ev) { this.noise(e); this.tell(e, m); } if (m.phase === "over") { this.over = true; }
    }
    const was = this.v.shot; this.v.shot = m.phase === "dead" && m.owed === 1 && m.dead > 0.42 ? (m.dead > 2.05 ? "goal" : "joy") : "raid"; if (this.v.shot === "joy" && was === "goal") this.v.snap = true; if (m.dead > 0 && m.dead < 0.42 && this.v.shot === "raid") this.v.snap = m.dead < 0.08; this.v.frame(real, m, Math.min(1, this.acc / DT), rate, this.drag);
    this.s.air(0.8, 0.1 + this.v.u.uJoy.value * 0.32 + (loud ? 0.35 : 0), look);
  }
  private noise(e: Ev) {
    const s = this.s; switch (e.e) {
      case "whistle": s.play("start", 0.5); break; case "over": s.play("end", 0.6); break; case "last": s.play("half", 0.4); break;
      case "kick": if (e.kind === "shot" || e.kind === "chip" || e.kind === "lob") s.play("kick", 0.75, 0.95 + Math.random() * 0.1); else if (e.kind === "head" || e.kind === "headpass") s.play("head", 0.8); else s.play("pass", 0.7, 0.95 + Math.random() * 0.12); this.used[e.kind === "shot" || e.kind === "chip" || e.kind === "head" ? "shot" : "pass"]++; break;
      case "take": this.left = BUDGET; s.play("soft", 0.35); break; case "tackle": this.wait = 0.16; s.play("kick", 0.5, 0.75); s.play("cheer", 0.45); buzz([30, 30, 30]); break; case "cut": case "block": case "head": s.play("kick", 0.45, 0.85); s.play("cheer", 0.22); break; case "bus": s.play("save", 0.8, 0.6); break;
      case "save": this.stop = 0.05; s.play("save", 0.9); s.play("cheer", 0.5, 1, 0.1); buzz(30); break; case "claim": s.play("save", 0.6); s.play("cheer", 0.35); break; case "post": this.stop = 0.07; s.play("save", 1, 1.7); s.play("groan", 0.5, 1, 0.1); buzz([20, 40, 20]); break; case "goal": this.stop = 0.09; s.play("net", 1); s.play("groan", 0.6, 1, 0.15); s.play("roar", 0.32, 1.1, 0.2); buzz([60, 40, 120]); break; case "flag": s.play("half", 0.4, 1.3); break; case "trick": s.play("up", 0.35, 1.4); break; case "beat": if (e.trick) s.play("cheer", 0.3); break; default:
    }
  }
  /** The recording so far. */
  raid(): Raid { return { v: 1, seed: this.o.seed, ground: this.o.ground, five: this.o.five, lv: this.o.lv, in: this.log }; }
  free() { this.off.forEach((f) => f()); this.off = []; }
}
export { TICKS };
