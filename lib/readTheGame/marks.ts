/** The marking: every round is out of 100, the test out of 500, and that makes your football IQ. */
import type { Moment } from "./moment";
import { ballAt, manAt } from "./moment";
import { clamp, type Spot } from "./view";

const near = (d: number, free: number, scale: number) => (d <= free ? 100 : 100 * Math.exp(-Math.pow((d - free) / scale, 1.2)));
const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

export interface Verdict { pts: number; why: string; does?: "stop" | "block"; left?: number; pairs?: { at: Spot; real: Spot; d: number }[]; metres?: number }

/** The marking grid under a spot: soft between its squares, and what would really have happened there. */
export function onGrid(m: Moment, p: Spot): { pts: number; left: number; does: number } {
  const g = m.grid!, h = (g.n - 1) / 2, fx = clamp((p.x - g.c.x) / 0.8 + h, 0, g.n - 1), fy = clamp((p.y - g.c.y) / 0.8 + h, 0, g.n - 1), x = Math.min(g.n - 2, Math.floor(fx)), y = Math.min(g.n - 2, Math.floor(fy));
  let s = 0, w = 0, best = -1, i = 0;
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const j = (y + dy) * g.n + x + dx, k = (dx ? fx - x : 1 - fx + x) * (dy ? fy - y : 1 - fy + y);
    if (g.pts[j] >= 0) { s += g.pts[j] * k; w += k; if (k > best) { best = k; i = j; } }
  }
  return w < 0.05 ? { pts: 0, left: -1, does: 0 } : { pts: clamp(Math.round((s / w) * 100), 0, 100), left: g.left[i], does: g.does[i] };
}
/** The best square of the grid. */
export function bestSpot(m: Moment): Spot {
  const g = m.grid!, h = (g.n - 1) / 2; let b = 0, x = 0, y = 0, w = 0;
  g.pts.forEach((v) => { if (v > b) b = v; });
  // the middle of the squares that are nearly as good and close to the very best one
  const i0 = g.pts.indexOf(b), x0 = i0 % g.n, y0 = Math.floor(i0 / g.n);
  g.pts.forEach((v, i) => { const cx = i % g.n, cy = Math.floor(i / g.n); if (v > b * 0.95 && Math.hypot(cx - x0, cy - y0) < 2.3) { x += cx * v; y += cy * v; w += v; } });
  const at = (cx: number, cy: number) => ({ x: g.c.x + (cx - h) * 0.8, y: g.c.y + (cy - h) * 0.8 }), q = at(x / w, y / w);
  return onGrid(m, q).pts >= b * 95 ? q : at(x0, y0);
}
/** Pairs your taps with the real men so that the total is the kindest it can be. */
export function pairUp(taps: Spot[], real: Spot[]): { at: Spot; real: Spot; d: number }[] {
  let best: number[] = [], low = Infinity;
  const go = (i: number, used: number, sum: number, way: number[]) => {
    if (sum >= low) return;
    if (i === taps.length) { low = sum; best = way; return; }
    real.forEach((r, j) => { if (!(used & (1 << j))) go(i + 1, used | (1 << j), sum + Math.min(9, gap(taps[i], r)), [...way, j]); });
  };
  go(0, 0, 0, []);
  return taps.map((at, i) => ({ at, real: real[best[i]], d: gap(at, real[best[i]]) }));
}
/** What happened next, in the words on the buttons. */
export const ENDS = ["Goal", "Saved", "Off target"];
export const endOf = (m: Moment) => ({ Goal: "Goal", Saved: "Saved"})[m.outcome] ?? "Off target";
export const short = (n: string) => { const s = n.slice(n.indexOf(" ") + 1); return s.length > 15 ? s.slice(s.lastIndexOf(" ") + 1) : s; };
export type Answer = { spots: Spot[]; man?: number };
const metres = (d: number) => (d < 10 ? d.toFixed(1) : String(Math.round(d)));

export function mark(m: Moment, a: Answer): Verdict {
  const p = a.spots[0];
  if (m.kind === "P") {
    const k = a.man === undefined ? undefined : m.marks![a.man];
    if (!k) return { pts: 0, why: "You kept it, and lost it" };
    return { pts: k.pts, why: { real: "Same as the pro", off: "Offside", cut: "A red gets there first", tight: "He has a red on his back", safe: "Safe, but it goes nowhere", good: k.pts > 65 ? "Good ball. The pro saw better" : "On, but there was better" }[k.why] };
  }
  if (m.kind === "N") { const real = ENDS.indexOf(endOf(m)); return { pts: a.man === real ? 100 : a.man === undefined ? 0 : 10, why: `${m.player ? short(m.player) : "He"} ${["scores", "is stopped by the keeper", "misses the target"][real]}` }; }
  if (!p) return { pts: 0, why: "Too slow" };
  if (m.kind === "S") {
    // five to find, but any red on the pitch counts: remembering one more than we asked for is never wrong
    const n = m.find!.length, side = m.men[m.find![0]].side, real = m.men.flatMap((o, i) => (o.side === side ? [manAt(m, i, m.go)] : [])), pairs = pairUp(a.spots, real), pts = Math.round(pairs.reduce((s, q) => s + near(q.d, 1, 3.2), 0) / n), hit = pairs.filter((q) => q.d <= 2.5).length;
    return { pts, why: hit === n ? "Nothing gets past you" : `${hit} of ${n} right`, pairs };
  }
  const g = onGrid(m, p), does = g.does === 1 ? "stop" : g.does === 2 ? "block" : undefined, beat = g.pts >= 75 && m.pro !== undefined && m.pro <= g.pts - 10;
  // the keeper: which side of the goal did he leave, or was he too deep, or too far out
  const best = bestSpot(m), b = ballAt(m, 4), to = { x: 34 - b.x, y: -b.y }, L = Math.hypot(to.x, to.y), side = ((p.x - b.x) * to.y - (p.y - b.y) * to.x) / L, want = ((best.x - b.x) * to.y - (best.y - b.y) * to.x) / L, off = side - want, out = p.y - best.y;
  const post = (off < 0) === (b.x > 34) ? "near" : "far", why = g.pts >= 75 ? (beat ? "Better than the pro" : !does && m.outcome === "Goal" ? "Right place. Just too good" : g.pts >= 88 ? "Perfect angle" : "Good angle") : Math.abs(off) > 0.8 ? `The ${post === "near" ? "far" : "near"} post is open` : out > 1.6 ? "Too far off your line" : out < -1.2 ? "Too deep in your goal" : "Nearly the perfect angle";
  return { pts: g.pts, does, why };
}

/** 0..500 -> a football IQ. 100 is an ordinary fan's day (tests/readTheGame.mts plays it at every level). */
const CURVE: [number, number][] = [[0, 50], [90, 61], [150, 71], [230, 84], [310, 100], [385, 116], [435, 130], [475, 145], [500, 160]];
export function iq(total: number): number {
  const i = Math.max(1, CURVE.findIndex(([x]) => x >= total)), [a, p] = CURVE[i - 1], [b, q] = CURVE[i];
  return Math.round(p + ((total - a) / (b - a)) * (q - p));
}
export const RANKS: [number, string][] = [[0, "Sunday League"], [80, "Non-League"], [90, "League Two"], [98, "League One"], [106, "Championship"], [115, "Premier League"], [125, "Champions League"], [135, "World class"], [148, "Football genius"]];
export function rank(q: number): { name: string; next: string | null; part: number } {
  let i = RANKS.length - 1; while (i > 0 && q < RANKS[i][0]) i--;
  const lo = i ? RANKS[i][0] : 55, hi = RANKS[i + 1]?.[0] ?? 160;
  return { name: RANKS[i][1], next: RANKS[i + 1]?.[1] ?? null, part: clamp((q - lo) / (hi - lo), 0, 1) };
}
export const tone = (pts: number) => (pts >= 85 ? 4 : pts >= 65 ? 3 : pts >= 40 ? 2 : pts >= 15 ? 1 : 0);
export const SQUARES = ["🟥", "🟧", "🟨", "🟩", "🟢"];
