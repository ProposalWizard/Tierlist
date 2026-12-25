/**
 * WET TUESDAY: computer players for the attacking side. They see what a person
 * sees and answer with the same finger moves, so their raids are ordinary
 * recordings. Used for the three managers who visit your ground overnight and
 * for the lab that checks no ground is unbeatable.
 */
import { DT, GOAL_X, HALF, K, LONG, PACE, RANGE, TICKS, aim, busAt, inMud, isLoud, newMatch, step, type Input, type Match, type Raid, type Role, type Setup, type Spot } from "./sim";

export interface Plan { name: string; five: Role[]; carry: number; pass: number; lob: number; thru: number; shoot: number }
export const PLANS: Record<"run" | "pass" | "lump" | "race" | "rip" | "mixed", Plan> = {
  run: { name: "Run it", five: ["pass", "run", "run", "run", "race"], carry: 1.35, pass: 0.9, lob: 0.7, thru: 0.85, shoot: 1 },
  pass: { name: "Pass it", five: ["pass", "pass", "pass", "run", "pass"], carry: 1, pass: 1.3, lob: 0.7, thru: 1.25, shoot: 1 },
  lump: { name: "Lump it", five: ["pass", "boot", "pass", "air", "air"], carry: 1, pass: 0.9, lob: 1.45, thru: 0.8, shoot: 1.35 },
  race: { name: "Race it", five: ["pass", "run", "pass", "race", "race"], carry: 0.9, pass: 0.9, lob: 0.9, thru: 1.6, shoot: 1 },
  rip: { name: "Rip it", five: ["pass", "boot", "boot", "boot", "run"], carry: 0.95, pass: 1, lob: 0.7, thru: 0.8, shoot: 1.5 },
  mixed: { name: "One of each", five: ["pass", "run", "boot", "air", "race"], carry: 1, pass: 1, lob: 1.05, thru: 1.05, shoot: 1.1 },
};
/** The three who come while you are away. */
export const MANAGERS = { reg: { name: "Route-One Reg", plan: "lump" }, carol: { name: "Carousel Carol", plan: "pass" }, nora: { name: "Nippy Nora", plan: "run" } } as const;
export type ManagerId = keyof typeof MANAGERS;

const len = (x: number, y: number) => Math.sqrt(x * x + y * y), clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** How good a place is to have the ball. */
const worth = (p: Spot) => { const d = Math.max(0, len(p.x, p.y) - 4.5) / 5.2; return (0.45 / (1 + d + d * d * 0.5)) * (1 - 0.4 * Math.min(1, Math.abs(p.x) / HALF)); };
export interface Bot { plan: Plan; skill: number; s: number; wait: number; hx: number; hy: number; dodge: number }
export const newBot = (plan: Plan, seed: number, skill = 0.75): Bot => ({ plan, skill, s: seed | 0, wait: 0, hx: 0, hy: 0, dodge: 0 });
const r = (b: Bot) => { b.s = (b.s + 0x6d2b79f5) | 0; let t = Math.imul(b.s ^ (b.s >>> 15), 1 | b.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Chance a ball along the grass from a to b gets there. */
function through(m: Match, a: Spot, b: Spot, v: number) {
  if (busAt(m, a, b, 0.15) >= 0) return 0; const dx = b.x - a.x, dy = b.y - a.y, d = len(dx, dy) || 1; let p = 1;
  for (const e of m.def) { if (e.blown || e.mode === "beat") continue; let near = 9; for (let i = 2; i <= 10; i++) { const s = i / 10, q = len(a.x + dx * s - e.x, a.y + dy * s - e.y) - Math.max(0, (d * s) / v - 0.15) * 3.6; if (q < near) near = q; } if (near < 0.55) p *= e.k === "shadow" ? 0.35 : 0.48; else if (near < 1.1) p *= 0.78; }
  for (let i = 1; i < 8; i++) if (inMud(m, { x: a.x + (dx * i) / 8, y: a.y + (dy * i) / 8 })) { p *= 0.72; break; }
  return p;
}
const quant = (x: number, y: number, k: number): [number, number] => { const l = len(x, y) || 1; return [Math.round((x / l) * k), Math.round((y / l) * k)]; };

export function think(b: Bot, m: Match): Input[] {
  if (m.phase !== "play") return []; const out: Input[] = [], t = m.tick, B = m.ball;
  if (m.tricks[1] && B.own >= 0 && !m.armed && m.att[B.own].y < 13 && m.def.some((d) => d.mode === "set") && r(b) < 0.5) out.push([t, 2, 1]);
  if (m.tricks[2] && B.own >= 0 && m.quiet <= 0 && m.att[B.own].y < 14 && isLoud(m, m.att[B.own])) out.push([t, 2, 2]);
  if (B.own < 0) {
    // First time: tell him where to put it while it is still in the air.
    if (B.to >= 0 && !m.want && B.kind !== "shot" && B.kind !== "loose" && B.ty < (m.att[B.to].role === "air" ? 7 : m.att[B.to].role === "pass" ? 8 : 5) && B.T - B.t < 0.35 && !(B.offs & (1 << B.to))) { const gx = m.gk.x > 0 ? -1.7 : 1.7, [x, y] = quant(gx - B.tx, -B.ty, 100); out.push([t, 1, x, y, 12, 0, 0]); }
    return out;
  }
  const a = m.att[B.own], w = b.plan, near = clamp((len(a.x, a.y) - 6) / 6, 0, 1), we = (x: number) => 1 + (x - 1) * near, nz = () => 1 + (r(b) - 0.5) * (0.7 - b.skill * 0.45);
  // See the lunge coming and step off the line.
  if (b.dodge <= 0) for (const d of m.def) if ((d.mode === "set" || d.mode === "lunge") && len(d.x - a.x, d.y - a.y) < 2.2) { b.dodge = 0.34; if (r(b) < b.skill * 0.8) { const dx = a.x - d.x, dy = a.y - d.y, s = dx * a.vy - dy * a.vx > 0 ? -1 : 1, side = Math.abs(a.x + -dy * s) > 7 ? -s : s; const [x, y] = quant(-dy * side - dx * 0.1, dx * side - 0.6, 9); b.hx = x; b.hy = y; out.push([t, 0, x, y]); b.wait = Math.max(b.wait, 0.24); } break; }
  b.dodge -= DT; b.wait -= DT; if (b.wait > 0) return out; b.wait = 0.16 + (1 - b.skill) * 0.3 + r(b) * 0.12;
  const noisy = isLoud(m, a) && m.held > K.loudAfter; let best = -1, act: () => void = () => { };
  const say = (u: number, f: () => void) => { if (u > best) { best = u; act = f; } };
  const kick = (tx: number, ty: number, metres: number, bend: number, high: 0 | 1) => { const [x, y] = quant(tx - a.x, ty - a.y, 100); out.push([t, 1, x, y, Math.round(metres), bend, high]); b.wait = 0.3; };
  // Shoot: at the side he has left, bent round whoever is in the way.
  const d = len(a.x, a.y);
  if (a.y < RANGE[a.role] - 0.5) {
    for (const gx of [-1.75, 1.75]) { const D = len(a.x - gx, a.y), tm = D / (a.role === "boot" ? 24 : 19); let p = clamp(1.02 - (D - 3) * (a.role === "boot" ? 0.025 : 0.055), 0.1, 0.95) * (noisy ? 0.6 : 1);
      const bus = busAt(m, a, { x: gx, y: 0 }); if (bus >= 0) p *= a.role === "boot" ? 0.75 : 0.45; if (bus > 0 && a.y - (m.g.bus?.y ?? 0) < 2.3) p = 0;
      const cover = 0.75 + Math.max(0, tm - (m.g.comes ? 0.32 : 0.23) - (bus >= 0 ? 0.2 : 0)) * 4.4, s = 1 - m.gk.y / Math.max(1, a.y), line = a.x + (gx - a.x) * (1 - s * 0 - m.gk.y / Math.max(1, a.y)), off = Math.abs(line - m.gk.x); p *= off > cover ? 0.95 : 0.12 + 0.4 * (off / cover);
      let bend = 0; for (const e of m.def) { if (e.mode === "beat" || e.blown) continue; const vx = gx - a.x, vy = -a.y, q = ((e.x - a.x) * vx + (e.y - a.y) * vy) / (D * D); if (q <= 0.03 || q > 0.95) continue; const c = ((e.x - a.x) * vy - (e.y - a.y) * vx) / D; if (Math.abs(c) < 0.75) { p *= e.k === "stopper" ? 0.35 : 0.6; bend = c > 0 ? 6 : -6; } }
      say(p * w.shoot * nz(), () => kick(gx + (r(b) - 0.5) * (1 - b.skill) * 1.6, 0, 12, bend, m.g.comes && m.gk.y > 2.6 && a.y - m.gk.y > 2.5 && r(b) < 0.5 ? 1 : 0)); }
  }
  // Run: seven ways ahead.
  for (let i = -4; i <= 4; i++) {
    const s = i / 4, hx = s * 1.5, hy = -1 + s * s * 1.05, l = len(hx, hy), st = 2.3, q = { x: clamp(a.x + (hx / l) * st, -7.5, 7.5), y: Math.max(1.5, a.y + (hy / l) * st) }; if (busAt(m, a, { x: a.x + (hx / l) * 3, y: a.y + (hy / l) * 3 }, 0.55) >= 0) continue;
    let p = 1; for (const e of m.def) { if (e.mode === "beat" || e.mode === "down" || e.blown) continue; const dd = Math.min(len(e.x - q.x, e.y - q.y), len(e.x - (q.x + a.x) / 2, e.y - (q.y + a.y) / 2)); if (dd < 1.7) p *= a.role === "run" ? 0.72 : 0.6; else if (dd < 2.7) p *= a.role === "run" ? 0.9 : 0.84; }
    say(p * worth(q) * (inMud(m, q) ? 0.6 : 1) * (d < 4 ? 0.7 : 1) * we(w.carry) * nz() * 0.97, () => { const [x, y] = quant(hx, hy, 9); b.hx = x; b.hy = y; out.push([t, 0, x, y]); });
  }
  if (m.held > 0.12 || a.role === "pass") for (const q of m.att) {
    if (q.id === a.id) continue; const D = len(q.x - a.x, q.y - a.y); if (D < 2.4) continue; const flag = (q.off ? 0.08 : 1) * (q.y < a.y - 1 ? 0.95 : 0.62), v = a.role === "pass" ? 14 : 10, to = { x: q.x + q.vx * 0.5, y: q.y + q.vy * 0.5 }, tight = Math.min(...m.def.map((e) => len(e.x - to.x, e.y - to.y))), free = tight < 1.2 ? 0.75 : 1;
    const go = (tx: number, ty: number, metres: number, h: 0 | 1) => () => { const A = aim(m, a.id, tx - a.x, ty - a.y, metres, !!h); if (A.kind === "shot" || (A.kind !== "space" && A.to !== q.id)) { b.wait = 0.05; return; } kick(tx, ty, metres, 0, h); };
    say(through(m, a, to, v) * free * flag * worth(to) * we(w.pass) * nz() * (noisy ? 0.85 : 1), go(to.x, to.y, D, 0));
    const lead = q.role === "race" ? 5.2 : 3.2, sp = { x: clamp(q.x * 0.8, -6.8, 6.8), y: Math.max(2.2, q.y - lead) }, tr = len(sp.x - q.x, sp.y - q.y) / PACE[q.role]; let win = 1;
    for (const e of m.def) { if (e.mode === "beat" || e.blown) continue; const te = len(e.x - sp.x, e.y - sp.y) / 3.9 + (e.k === "stopper" ? 0.35 : 0.1); if (te < tr - 0.1) win *= 0.25; else if (te < tr + 0.3) win *= 0.62; } if (m.g.comes && sp.y < 7) win *= 0.4;
    if (busAt(m, a, sp, 0.4) < 0) say(through(m, a, sp, v) * win * flag * worth(sp) * we(w.thru) * nz(), go(sp.x, sp.y, len(sp.x - a.x, sp.y - a.y) + 2, 0)); else say(win * 0.7 * flag * worth(sp) * we(w.lob) * nz(), go(sp.x, sp.y, len(sp.x - a.x, sp.y - a.y) + 2, 1));
    if (D > 4.5) { const hd = q.role === "air" ? 6.2 : 0.8; let opp = 0; for (const e of m.def) if (len(e.x - to.x, e.y - to.y) < 2.2 && !e.blown) opp += e.k === "stopper" ? 11 : e.k === "terrier" ? 0.5 : 1.6; const wn = (opp ? hd / (hd + opp) : 0.9) * (m.g.comes && to.y < 7 ? 0.45 : 1); say(wn * flag * worth(to) * we(w.lob) * nz() * 0.95, go(to.x, to.y, D, 1)); }
  }
  if (m.tricks[0] && a.y < 20 && best < 0.1 && r(b) < 0.25) { out.push([t, 2, 0]); return out; }
  act(); return out;
}

/** A whole raid by a computer player, as a recording. */
export function playOut(o: Setup, plan: Plan, seed: number, skill = 0.75, seen?: (m: Match) => void): { raid: Raid; m: Match } {
  const m = newMatch({ ...o, five: o.five.length ? o.five : plan.five }), b = newBot(plan, seed, skill), log: Input[] = [];
  while (m.phase !== "over" && m.tick < TICKS * 240) { const i = think(b, m); log.push(...i); step(m, i); seen?.(m); }
  return { raid: { v: 1, seed: o.seed, ground: o.ground, five: o.five.length ? o.five : plan.five, lv: o.lv, in: log }, m };
}
export { GOAL_X, LONG };
