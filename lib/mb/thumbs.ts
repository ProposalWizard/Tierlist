/**
 * lib/mb/thumbs.ts — playing on a phone with no buttons (Mikey, 27 Dec 2026: "no controls ui … no buttons!").
 * Left of the screen: wherever the thumb lands a small stick begins; the further it is pushed the faster you go, past its edge is a full run.
 * Right of the screen: swipe up jump (keep the finger down: higher) · swipe down slam, or duck while held · swipe sideways spin ·
 * press and hold: pick your friend up, letting go puts them down, letting go with a flick throws them · tap: use your power · both thumbs tap together: the puff.
 * Everything here is plain sums on (finger, place, time), so tests/mb/thumbs.mts can play it. Distances are screen points (about 160 to the inch).
 */
import type { Input } from "./sim";
/** Every number that decides how it feels. */
export const FEEL = {
  /** the left part of the screen that is the stick */ split: 0.44,
  /** nothing happens closer than this; full run at `edge`; the stick comes along when the thumb goes past `lead` */ dead: 5, edge: 34, lead: 44,
  /** pulling back this far this quickly turns you round at once */ turn: 24, turnMs: 110,
  /** a swipe is only what the finger did in the last moment, so a resting or drifting thumb does nothing */ recent: 240,
  /** how far a swipe has to go. Up is the easiest because it matters most; `quick` when it is clearly a flick. Sideways is the hardest to do by accident. */ up: 17, quick: 11, fast: 0.7, down: 21, side: 28,
  /** in the same touch, after something else: the thumb coming back must not count */ again: 40, againSpeed: 0.35, /** the same with a friend in your arms */ armed: 60,
  /** a tap: short and still */ tapMs: 260, slop: 12, /** press and hold */ holdMs: 190,
  /** the shortest jump, duck and slam a flick gives */ hop: 110, duckMs: 170, slamMs: 230, /** any one press */ press: 60, /** between two jumps, so the second one counts */ gap: 28,
  /** with a friend in your arms a swipe up waits until the thumb stops (`rest`), at most this long: let go inside it and it is a throw, not a jump */ toss: 140, rest: 34, tossUp: 0.35, tossSide: 0.5,
};
/** What the one you play can do at this moment. */
export interface Now { ground: boolean; slide: boolean; carry: boolean; /** the friend is close enough to pick up */ near: boolean; swim: boolean; /** in a puff, or carried: a tap helps too */ float: boolean; /** something to throw */ power: boolean }
export const STILL: Now = { ground: true, slide: false, carry: false, near: false, swim: false, float: false, power: false };
export type Did = "move" | "up" | "down" | "side" | "tap" | "hold" | "throw" | "drop" | "pair" | "idle";
interface Spot { x: number; y: number; t: number }
interface Finger { id: number; x0: number; y0: number; t0: number; x: number; y: number; far: number; path: Spot[]; /** the last thing this touch did */ did: "" | "up" | "down" | "side"; /** where the last swipe got to; the same way counts again only after the thumb has come back or rested */ top: Spot; ready: boolean; /** it is the hand that holds the friend */ hold: boolean; held: boolean; /** a jump that may still turn into a throw */ pend: number; /** when it last went up */ rose: number; pair: boolean }
const now0 = -1e9;
/** One thing being pressed. It always lasts until it has been looked at once, and a second press always lets go in between, however slow the phone is. */
class Press {
  private from = now0; private till = now0; private by = -1; private was = false; private seen = true; private open = false;
  on(t: number, min: number, by = -1) { if (this.was) { this.open = true; this.from = t + FEEL.gap; } else this.from = t; this.till = this.from + min; this.by = by; this.seen = false; }
  is(t: number) { let a = t >= this.from && (!this.seen || t < this.till || this.by >= 0); if (this.open) { this.open = false; a = false; } if (a) this.seen = true; this.was = a; return a; }
  off(id: number) { if (this.by === id) this.by = -1; }
  clear() { this.from = this.till = now0; this.by = -1; this.seen = true; this.open = false; }
}

export class Thumbs {
  /** the stick: where it stands, where the thumb is */ stick: { id: number; bx: number; by: number; x: number; y: number; t0: number; far: number; path: Spot[] } | null = null;
  private f = new Map<number, Finger>(); private jump = new Press(); private duck = new Press(); private spin = new Press(); private act = new Press(); private shot = new Press(); private puff = new Press(); private low = false; private pal = now0; /** let go before the friend was even up */ private late = now0; /** a tap that may be half of two thumbs */ private maybe = now0; private now: Now = STILL;
  /** tells the screen what was understood (for the hints) */ on: (d: Did) => void = () => {};
  get busy() { return !!this.stick || this.f.size > 0; }
  clear() { this.stick = null; this.f.clear(); this.late = this.maybe = now0; for (const p of [this.jump, this.duck, this.spin, this.act, this.shot, this.puff]) p.clear(); }

  start(id: number, x: number, y: number, t: number, W: number) {
    if (x < W * FEEL.split) { if (!this.stick) this.stick = { id, bx: x, by: y, x, y, t0: t, far: 0, path: [{ x, y, t }] }; return; }
    this.f.set(id, { id, x0: x, y0: y, t0: t, x, y, far: 0, path: [{ x, y, t }], did: "", top: { x, y, t }, ready: true, hold: false, held: false, pend: 0, rose: 0, pair: false });
  }
  move(id: number, x: number, y: number, t: number) {
    const s = this.stick; if (s?.id === id) return this.steer(s, x, y, t); const f = this.f.get(id); if (!f) return;
    const quiet = t - f.path[f.path.length - 1].t > 90; if (f.y - y > 0.8) f.rose = t; f.x = x; f.y = y; f.far = Math.max(f.far, Math.hypot(x - f.x0, y - f.y0)); while (f.path.length > 1 && t - f.path[0].t > FEEL.recent) f.path.shift(); f.path.push({ x, y, t });
    if (!f.ready) { const o = f.top, on = f.did === "up" ? o.y - y : f.did === "down" ? y - o.y : Math.sign(o.t) * (x - o.x); if (on > 0) { f.top = { ...o, x, y }; } if (on < -10 || quiet) { f.ready = true; f.path = [{ x, y, t }]; } }
    const d = this.swipe(f, t); if (!d || (d === f.did && !f.ready)) return; const was = f.did, way = x - f.path[0].x; f.did = d; f.ready = false; f.top = { x, y, t: way }; f.path = [{ x, y, t }]; if (d === "up") this.up(f, t); else if (d === "down") this.down(f, t); else if (f.hold) f.did = was; else { this.spin.on(t, FEEL.press); this.on("side"); }
  }
  /** Which way the finger has just gone, once it is far enough to be sure. */
  private swipe(f: Finger, t: number): "" | "up" | "down" | "side" {
    let up = 0, upX = 0, upT = 0, dn = 0, dnX = 0, dnT = 0, sd = 0, sdY = 0, sdT = 0; for (const q of f.path) { const dx = f.x - q.x, dy = f.y - q.y; if (-dy > up) { up = -dy; upX = Math.abs(dx); upT = t - q.t; } if (dy > dn) { dn = dy; dnX = Math.abs(dx); dnT = t - q.t; } if (Math.abs(dx) > sd) { sd = Math.abs(dx); sdY = Math.abs(dy); sdT = t - q.t; } }
    const v = (d: number, ms: number) => d / Math.max(8, ms), back = (d: number, ms: number) => d >= (f.hold ? FEEL.armed : FEEL.again) && v(d, ms) >= FEEL.againSpeed, vu = v(up, upT);
    if (up > upX * 0.75 && up >= dn && (f.did && f.did !== "down" ? up >= FEEL.down : up >= (vu > FEEL.fast ? FEEL.quick : FEEL.up))) return "up";
    if (f.did !== "down" && dn > dnX * 0.95 && dn > up && (f.did ? back(dn, dnT) : dn >= FEEL.down)) return "down";
    if (sd > sdY * 1.7 && (f.did ? back(sd, sdT) : sd >= FEEL.side)) return "side";
    return "";
  }
  private leap(id: number, t: number) { this.duck.clear(); this.jump.on(t, FEEL.hop, id); }
  private up(f: Finger, t: number) { this.duck.off(f.id); if (f.hold && this.now.carry) { f.pend = t; return; } this.leap(f.id, t); this.on("up"); }
  private down(f: Finger, t: number) { this.jump.off(f.id); f.pend = 0; this.low = this.now.ground; this.duck.on(t, this.low ? FEEL.duckMs : FEEL.slamMs, f.id); this.on("down"); }
  end(id: number, t: number, lost = false) {
    const s = this.stick; if (s?.id === id) { this.stick = null; if (!lost && s.far <= FEEL.slop && t - s.t0 <= FEEL.tapMs) { if (this.maybe > now0) this.both(t); else for (const o of Array.from(this.f.values())) if (!o.did && !o.hold && Math.abs(o.t0 - s.t0) < 150) o.pair = true; } return; } const f = this.f.get(id); if (!f) return; this.f.delete(id); this.jump.off(id); this.duck.off(id); if (lost) { if (f.hold && this.now.carry) this.act.on(t, FEEL.press); return; }
    if (f.hold) { if (!this.now.carry) { this.late = t; return; } const q = f.path.find((o) => t - o.t < 100) ?? f.path[f.path.length - 1], ms = Math.max(16, t - q.t), vy = (q.y - f.y) / ms, vx = Math.abs(f.x - q.x) / ms; if (f.pend || vy > FEEL.tossUp || vx > FEEL.tossSide) { this.spin.on(t, FEEL.press); this.on("throw"); } else { this.act.on(t, FEEL.press); this.on("drop"); } return; }
    if (f.did || f.far > FEEL.slop || t - f.t0 > FEEL.tapMs) return;
    if (f.pair) { this.both(t); return; } if (s && s.far <= FEEL.slop && Math.abs(s.t0 - f.t0) < 150) { this.maybe = t; return; } for (const o of Array.from(this.f.values())) if (!o.did && !o.hold && Math.abs(o.t0 - f.t0) < 150) { o.pair = true; return; }
    this.tap(t);
  }
  private both(t: number) { this.maybe = now0; this.puff.on(t, FEEL.press); this.on("pair"); }
  private tap(t: number) {
    if (this.now.carry) { this.act.on(t, FEEL.press); this.on("drop"); return; }
    if (this.now.float || (this.now.swim && !this.now.power)) { this.jump.on(t, FEEL.hop); this.on("up"); return; }
    if (this.now.power) { this.shot.on(t, FEEL.press); this.on("tap"); } else this.on("idle");
  }
  private steer(s: NonNullable<Thumbs["stick"]>, x: number, y: number, t: number) {
    while (s.path.length > 1 && t - s.path[0].t > FEEL.turnMs) s.path.shift(); s.x = x; s.y = y; s.far = Math.max(s.far, Math.hypot(x - s.path[0].x, y - s.path[0].y)); const side = Math.sign(x - s.bx), far = s.path.reduce((m, q) => (side > 0 ? Math.max(m, q.x) : Math.min(m, q.x)), x), back = (far - x) * side; s.path.push({ x, y, t });
    if (back >= FEEL.turn && Math.abs(far - s.bx) > FEEL.turn) { s.bx = x + side * FEEL.edge * 0.8; s.path = [{ x, y, t }]; }
    const dx = x - s.bx, dy = y - s.by; if (Math.abs(dx) > FEEL.lead) s.bx = x - Math.sign(dx) * FEEL.lead; if (Math.abs(dy) > FEEL.lead) s.by = y - Math.sign(dy) * FEEL.lead; if (Math.abs(x - s.bx) > FEEL.dead) this.on("move");
  }
  /** a finger is resting on the right */ get holding() { return Array.from(this.f.values()).some((f) => f.held && !f.did); }
  /** Sideways, -1 to 1: how fast to go, as a share of a full run. */
  get x() { const s = this.stick; if (!s) return 0; const d = x0(s.x - s.bx); return d; }
  /** Both ways, for climbing: at most 1 long, y up. */
  get way() { const s = this.stick; if (!s) return { x: 0, y: 0 }; const dx = s.x - s.bx, dy = s.by - s.y, l = Math.hypot(dx, dy); if (l < FEEL.dead + 2) return { x: 0, y: 0 }; const k = Math.min(1, l / FEEL.edge) / l; return { x: dx * k, y: dy * k }; }
  /** Time passes: holds and jumps that were waiting. Then what the fingers ask for now. */
  read(t: number, now: Now): Input {
    this.now = now; if (this.maybe > now0 && (t - this.maybe > 140 || !this.stick || this.stick.far > FEEL.slop)) { this.maybe = now0; this.tap(t); }
    if (now.carry && t - this.late < 500) { this.late = now0; this.act.on(t, FEEL.press); }
    for (const f of Array.from(this.f.values())) {
      if (f.pend && (t - f.pend >= FEEL.toss || t - f.rose >= FEEL.rest)) { f.pend = 0; this.leap(f.id, t); this.on("up"); }
      if (!f.did && !f.held && f.far <= FEEL.slop * 1.6 && t - f.t0 >= FEEL.holdMs) { f.held = true; this.on("hold"); }
      if (f.held && !f.hold && !f.did && now.carry && t - this.pal > 600) f.hold = true; else if (f.held && !f.hold && !f.did && now.near && !now.carry && t - this.pal > 160) { this.pal = t; f.hold = true; this.act.on(t, FEEL.press); } else if (f.hold && !now.carry && t - this.pal > 400) f.hold = false;
    }
    const v = this.x, a = Math.abs(v), walk = 6 / 9.4, run = a > walk, duck = this.duck.is(t) && !(this.low && !now.ground && !now.slide), shot = this.shot.is(t);
    return { x: run ? v : v / walk, run, jump: this.jump.is(t), down: duck, spin: this.spin.is(t), act: this.act.is(t) || shot, fire: shot, puff: this.puff.is(t) };
  }
}
/** From how far the thumb is to how fast: a slow walk just off the middle, a full run at the edge. */
const SLOW = 0.15; function x0(d: number) { const m = Math.abs(d); return m <= FEEL.dead ? 0 : Math.sign(d) * Math.min(1, SLOW + ((1 - SLOW) * (m - FEEL.dead)) / (FEEL.edge - FEEL.dead)); }
