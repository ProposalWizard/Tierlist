/** GETTING IN: five men in a line, one thumb. Pure and stepped at 60 a second; the same thumb always gives the same day. */
import type { Ground, P2, Wall } from "./ground";
export const DT = 1 / 60, MAN = 0.42, GAP = 1.15, RUN = 4.8;
/** how long a torch must rest on a man before he is caught */
export const NOTICE = 0.28;
export type State = "run" | "led" | "sat" | "in";
export interface Raider { i: number; x: number; y: number; face: number; moving: boolean; state: State; /** along the trail, metres */ s: number; lit: number; by: Why | null; bench: P2; ph: number; t: number }
export type Why = "torch" | "gate" | "water" | "time";
export interface Steward { x: number; y: number; face: number; leg: number; wait: number; busy: number; moving: boolean; ph: number; /** who they are taking away */ with: number }
export type News = { kind: "caught"; i: number; why: Why; x: number; y: number } | { kind: "open"; n: number } | { kind: "gate"; n: number; open: boolean } | { kind: "water"; n: number; on: boolean } | { kind: "in"; i: number } | { kind: "over" };
const len = Math.hypot, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), turnTo = (a: number, b: number, k: number) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + clamp(d, -k, k); };
/** nearest point on a wall */
const on = (w: Wall, x: number, y: number): P2 => { const dx = w[2] - w[0], dy = w[3] - w[1], l = dx * dx + dy * dy, t = l ? clamp(((x - w[0]) * dx + (y - w[1]) * dy) / l, 0, 1) : 0; return [w[0] + dx * t, w[1] + dy * t]; };
const cross = (a: P2, b: P2, w: Wall) => { const d = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), c: P2 = [w[0], w[1]], e: P2 = [w[2], w[3]]; return d(a, b, c) * d(a, b, e) < 0 && d(c, e, a) * d(c, e, b) < 0; };

export class GetIn {
  t = 0; left: number; over = false; men: Raider[]; stewards: Steward[]; doors: boolean[]; /** where the thumb points, 0 to 1 long */ push: P2 = [0, 0]; news: News[] = [];
  private trail: P2[]; private marks: number[] = [0]; private wasGate: boolean[]; private wasWater: boolean[];
  constructor(readonly g: Ground, n = 5) {
    this.left = g.time; this.doors = g.locks.map(() => false); this.trail = [[g.start[0], g.start[1] - 8]]; const [x, y] = g.start;
    // the line they come off the coach in is already a trail
    this.trail = [[x - 4.6 * (x < 0 ? 1 : -1), y], [x, y]]; this.marks = [0, 4.6];
    this.men = Array.from({ length: n }, (_, i) => { const s = Math.max(0, 4.6 - i * GAP), p = this.at(s); return { i, x: p[0], y: p[1], face: x < 0 ? Math.PI / 2 : -Math.PI / 2, moving: false, state: "run", s, lit: 0, by: null, bench: [0, 0], ph: i, t: 0 }; });
    this.stewards = g.stewards.map((b) => ({ x: b.path[0][0], y: b.path[0][1], face: this.aim(b.path[0], b.path[1]), leg: 1, wait: b.wait, busy: 0, moving: false, ph: 0, with: -1 })); this.wasGate = g.turnstiles.map((_, i) => this.gateOpen(i)); this.wasWater = g.sprinklers.map((_, i) => this.wet(i));
  }
  private aim(a: P2, b: P2) { return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  /** The turnstile and the sprinklers keep their own time. */
  private cyc(t: { from: number }, a: number, b: number) { return (((this.t + t.from) % (a + b)) + a + b) % (a + b); }
  gateOpen(i: number) { const q = this.g.turnstiles[i]; return this.cyc(q, q.open, q.shut) < q.open; }
  /** 0 to 1: how much of the time it is now in has gone */
  gateLeft(i: number) { const q = this.g.turnstiles[i], c = this.cyc(q, q.open, q.shut); return c < q.open ? c / q.open : (c - q.open) / q.shut; }
  wet(i: number) { const q = this.g.sprinklers[i]; return this.cyc(q, q.off, q.on) >= q.off; }
  waterLeft(i: number) { const q = this.g.sprinklers[i], c = this.cyc(q, q.off, q.on); return c < q.off ? c / q.off : (c - q.off) / q.on; }
  /** Everything that stops a man or a torch right now. */
  solid(): Wall[] { return [...this.g.walls, ...this.g.locks.filter((_, i) => !this.doors[i]).map((l) => l.door), ...this.g.turnstiles.filter((_, i) => !this.gateOpen(i)).map((t) => t.gate)]; }
  sees(s: Steward, i: number, x: number, y: number, walls: Wall[]) { const b = this.g.stewards[i], d = len(x - s.x, y - s.y); if (d > b.see) return false; const a = Math.atan2(x - s.x, y - s.y) - s.face; if (d > 0.9 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > (b.wide * Math.PI) / 180) return false; return !walls.some((w) => cross([s.x, s.y], [x, y], w)); }
  private at(s: number): P2 { const m = this.marks; let i = m.length - 1; while (i > 0 && m[i - 1] > s) i--; if (i === 0) return this.trail[0]; const k = clamp((s - m[i - 1]) / (m[i] - m[i - 1] || 1), 0, 1), a = this.trail[i - 1], b = this.trail[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
  get lead() { return this.men.find((m) => m.state === "run") ?? null; }
  get got() { return this.men.filter((m) => m.state === "in"); }
  private take(m: Raider, why: Why, bench: P2) { if (m.state !== "run") return; const head = this.lead === m; m.state = "led"; m.by = why; m.bench = [bench[0], bench[1]]; m.t = 0; this.news.push({ kind: "caught", i: m.i, why, x: m.x, y: m.y });
    if (head) this.hand(); }
  /** The next man picks the line up from where he is. */
  private hand() { const n = this.lead; if (!n) return; let i = this.marks.length; while (i > 1 && this.marks[i - 1] > n.s) i--; this.trail.length = this.marks.length = i; this.trail.push([n.x, n.y]); this.marks.push(n.s); }
  step() {
    if (this.over) return; this.t += DT; this.left -= DT; const g = this.g, walls = this.solid(), lead = this.lead;
    g.turnstiles.forEach((_, i) => { const o = this.gateOpen(i); if (o !== this.wasGate[i]) { this.wasGate[i] = o; this.news.push({ kind: "gate", n: i, open: o }); } }); g.sprinklers.forEach((_, i) => { const o = this.wet(i); if (o !== this.wasWater[i]) { this.wasWater[i] = o; this.news.push({ kind: "water", n: i, on: o }); } });
    if (lead) {
      let [px, py] = this.push; const l = len(px, py), home = lead.y > g.goal; if (home) { px = g.tunnel[0] - lead.x; py = g.tunnel[1] + 4 - lead.y; const q = len(px, py) || 1; px /= q; py /= q; } else if (l > 1) { px /= l; py /= l; } const go = home || l > 0.12; lead.moving = go;
      if (go) {
        const v = home ? RUN : RUN * clamp(len(px, py) * 1.15, 0.45, 1), q = len(px, py) || 1; let x = lead.x + (px / q) * v * DT, y = lead.y + (py / q) * v * DT;
        for (let k = 0; k < 3; k++) for (const w of walls) { const [wx, wy] = on(w, x, y), d = len(x - wx, y - wy), r = MAN + 0.22; if (d < r && d > 1e-6) { x = wx + ((x - wx) / d) * r; y = wy + ((y - wy) / d) * r; } }
        x = clamp(x, -17, 17); y = clamp(y, -1, 99); const c = g.coach, near = [Math.max(0, Math.abs(x - c.at[0]) - 4.6), Math.max(0, Math.abs(y - c.at[1]) - 1.5)]; if (len(near[0], near[1]) < MAN) { y = c.at[1] + (y > c.at[1] ? 1 : -1) * (1.5 + MAN); }
        const d = len(x - lead.x, y - lead.y); if (d > 1e-5) { lead.face = turnTo(lead.face, Math.atan2(px, py), 14 * DT); lead.x = x; lead.y = y; lead.s += d; lead.ph += d * 2.2; const m = this.marks, a = this.trail; if (lead.s - (m[m.length - 2] ?? 0) < 0.2 && m.length > 2) { m[m.length - 1] = lead.s; a[a.length - 1] = [x, y]; } else { m.push(lead.s); a.push([x, y]); } } else lead.moving = false;
      }
      let before = lead; for (const m of this.men) { if (m.state !== "run" || m === lead) continue; const want = before.s - GAP; m.moving = false; if (want > m.s + 0.02) { const n = Math.min(want, m.s + RUN * 1.18 * DT), p = this.at(n), shut = g.turnstiles.some((t, i) => !this.gateOpen(i) && len(p[0] - on(t.gate, p[0], p[1])[0], p[1] - on(t.gate, p[0], p[1])[1]) < 0.62 && len(m.x - on(t.gate, m.x, m.y)[0], m.y - on(t.gate, m.x, m.y)[1]) >= 0.62); if (!shut) { if (len(p[0] - m.x, p[1] - m.y) > 1e-4) m.face = turnTo(m.face, Math.atan2(p[0] - m.x, p[1] - m.y), 14 * DT); m.ph += (n - m.s) * 2.2; m.s = n; m.x = p[0]; m.y = p[1]; m.moving = true; } } before = m; }
    }
    for (const m of this.men) {
      if (m.state === "led") { m.t += DT; const dx = m.bench[0] - m.x, dy = m.bench[1] - m.y, d = len(dx, dy); if (d < 0.15 || m.t > 6) { m.state = "sat"; m.moving = false; } else { m.moving = true; m.x += (dx / d) * 2.4 * DT; m.y += (dy / d) * 2.4 * DT; m.face = turnTo(m.face, Math.atan2(dx, dy), 8 * DT); m.ph += 5.5 * DT; } continue; } if (m.state !== "run") continue;
      g.locks.forEach((k, i) => { if (!this.doors[i] && len(m.x - k.button[0], m.y - k.button[1]) < 1.15) { this.doors[i] = true; this.news.push({ kind: "open", n: i }); } });
      g.turnstiles.forEach((t, i) => { if (this.gateOpen(i)) return; const p = on(t.gate, m.x, m.y); if (len(m.x - p[0], m.y - p[1]) < 0.5) this.take(m, "gate", t.bench); });
      g.sprinklers.forEach((q, i) => { if (this.wet(i) && this.waterLeft(i) > 0.12 && len(m.x - q.at[0], m.y - q.at[1]) < q.r - 0.2) this.take(m, "water", q.bench); });
      if (m.state === "run" && m.y >= g.tunnel[1]) { const head = this.lead === m; m.state = "in"; this.news.push({ kind: "in", i: m.i }); if (head) this.hand(); }
    }
    this.stewards.forEach((s, i) => {
      const b = g.stewards[i]; s.moving = false; if (s.with >= 0) { const m = this.men[s.with]; const dx = m.x - s.x, dy = m.y - s.y, d = len(dx, dy); if (m.state !== "led") { s.with = -1; s.wait = 0.5; } else { if (d > 1) { s.x += (dx / d) * 3.4 * DT; s.y += (dy / d) * 3.4 * DT; s.moving = true; s.ph += 7 * DT; } s.face = turnTo(s.face, Math.atan2(dx, dy), 6 * DT); } return; }
      const to = b.path[s.leg], dx = to[0] - s.x, dy = to[1] - s.y, d = len(dx, dy); if (s.wait > 0) { s.wait -= DT; if (s.wait < b.wait * 0.55 || d > 0.1) s.face = turnTo(s.face, Math.atan2(dx, dy), 4.2 * DT); } else if (d < 0.08) { s.leg = (s.leg + 1) % b.path.length; s.wait = b.wait; } else { const v = Math.min(d, b.speed * DT); s.x += (dx / d) * v; s.y += (dy / d) * v; s.moving = true; s.ph += v * 2.6; s.face = turnTo(s.face, Math.atan2(dx, dy), 5 * DT); }
      for (const m of this.men) if (m.state === "run") { if (this.sees(s, i, m.x, m.y, walls)) { m.lit += DT; if (m.lit >= NOTICE && s.with < 0) { this.take(m, "torch", b.bench); if ((m.state as State) === "led") s.with = m.i; } } }
    });
    const lit = (m: Raider) => this.stewards.some((s, i) => s.with < 0 && this.sees(s, i, m.x, m.y, walls)); for (const m of this.men) if (m.lit > 0 && m.state === "run" && !lit(m)) m.lit = Math.max(0, m.lit - DT * 1.5);
    if (this.left <= 0) for (const m of this.men) if (m.state === "run") this.take(m, "time", [m.x, m.y]);
    if (!this.men.some((m) => m.state === "run") && !this.men.some((m) => m.state === "led" && m.t < 1.4)) { this.over = true; this.news.push({ kind: "over" }); }
  }
}
