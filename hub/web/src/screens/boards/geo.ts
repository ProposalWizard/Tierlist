/** Lines, places and lining up on a whiteboard. Pure. */
import { near, type Rect } from "../../../../shared/board";

export interface Pt { x: number; y: number }
/** Where an arrow starts or ends: at a thing (`tied`), or at a loose point (a box without a size). */
export interface End { r: Rect; tied: boolean }
export interface Curve { p: readonly [Pt, Pt, Pt, Pt]; box: Rect }

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const boxOf = (a: Pt, b: Pt): Rect => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
export const grow = (r: Rect, by: number): Rect => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 });
export const middle = (r: Rect): Pt => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const isIn = (r: Rect, p: Pt) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** The way an arrow runs: out of the side that faces the other thing, in a calm bend, with room for its head. */
export function curve(a: End, b: End, gap = 6): Curve {
  const A = a.r, B = b.r, ca = middle(A), cb = middle(B), gx = Math.max(B.x - A.x - A.w, A.x - B.x - B.w), gy = Math.max(B.y - A.y - A.h, A.y - B.y - B.h), flat = gx === gy ? Math.abs(cb.x - ca.x) >= Math.abs(cb.y - ca.y) : gx > gy;
  const side = (r: Rect, c: Pt, to: Pt): [Pt, Pt] => { const s = flat ? (to.x >= c.x ? 1 : -1) : to.y >= c.y ? 1 : -1; return flat ? [{ x: s > 0 ? r.x + r.w : r.x, y: c.y }, { x: s, y: 0 }] : [{ x: c.x, y: s > 0 ? r.y + r.h : r.y }, { x: 0, y: s }]; };
  const [sa, na] = a.tied ? side(A, ca, cb) : [ca, { x: 0, y: 0 }], [sb, nb] = b.tied ? side(B, cb, ca) : [cb, { x: 0, y: 0 }];
  const p0 = { x: sa.x + na.x * gap, y: sa.y + na.y * gap }, p3 = { x: sb.x + nb.x * gap, y: sb.y + nb.y * gap }, d = dist(p0, p3), pull = Math.max(8, Math.min(140, d * 0.42));
  let p1: Pt = { x: p0.x + na.x * pull, y: p0.y + na.y * pull }, p2: Pt = { x: p3.x + nb.x * pull, y: p3.y + nb.y * pull };
  if (!a.tied) p1 = b.tied ? mid(p0, p2) : mid(p0, p3); if (!b.tied) p2 = a.tied ? mid(p1, p3) : mid(p0, p3);
  const xs = [p0.x, p1.x, p2.x, p3.x], ys = [p0.y, p1.y, p2.y, p3.y], x = Math.min(...xs), y = Math.min(...ys);
  return { p: [p0, p1, p2, p3], box: { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y } };
}
export function along({ p: [a, b, c, d] }: Curve, t: number): Pt { const u = 1 - t, k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t; return { x: a.x * k0 + b.x * k1 + c.x * k2 + d.x * k3, y: a.y * k0 + b.y * k1 + c.y * k2 + d.y * k3 }; }
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Where the middle of the words on an arrow goes: on the line, or right beside it when they would hide nearly all of a short one. */
export function wordsAt(c: Curve, w: number, h: number): Pt {
  const m = along(c, 0.5), [a, , , d] = c.p, dx = Math.abs(d.x - a.x), dy = Math.abs(d.y - a.y), long = Math.hypot(dx, dy) || 1;
  if (long - Math.min(w / Math.max(dx / long, 1e-3), h / Math.max(dy / long, 1e-3)) >= 56) return m;
  return dx >= dy ? { x: m.x, y: m.y - h / 2 - 5 - Math.min(dy / 2, ((dy / Math.max(1, dx)) * w) / 2) } : { x: m.x + w / 2 + 6 + Math.min(dx / 2, ((dx / dy) * h) / 2), y: m.y };
}
/** How wide those words may get before they go on a new line: not wider than the gap they stand in. */
export const wordsWide = ({ p: [a, , , d] }: Curve) => { const dx = Math.abs(d.x - a.x); return dx >= Math.abs(d.y - a.y) ? Math.round(Math.max(88, Math.min(220, dx - 6))) : 220; };
/** The line and its head as SVG paths, measured from `o`. */
export function arrowPaths(c: Curve, o: Pt): { line: string; head: string } {
  const [a, b, d, e] = c.p, back = dist(d, e) > 0.5 ? d : dist(b, e) > 0.5 ? b : a, len = dist(back, e) || 1, ux = (e.x - back.x) / len, uy = (e.y - back.y) / len, size = 11, wide = 6;
  const f = (p: Pt) => `${r1(p.x - o.x)} ${r1(p.y - o.y)}`, root = { x: e.x - ux * size, y: e.y - uy * size }, short = { x: e.x - ux * (size - 3), y: e.y - uy * (size - 3) };
  return { line: `M${f(a)}C${f(b)} ${f(dist(d, short) < 4 ? short : d)} ${f(short)}`, head: `M${f(e)}L${f({ x: root.x - uy * wide, y: root.y + ux * wide })}L${f({ x: root.x + uy * wide, y: root.y - ux * wide })}Z` };
}

/* ---------------------------------------------------------------- the pen */
export function penPath(p: readonly number[]): string {
  if (p.length < 2) return ""; if (p.length < 4) return `M${p[0]} ${p[1]}h.1`;
  let d = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${r1((p[i]! + p[i + 2]!) / 2)} ${r1((p[i + 1]! + p[i + 3]!) / 2)}`;
  return `${d}L${p.at(-2)} ${p.at(-1)}`;
}
/** Leaves out the points that make no difference to the line. */
export function thin(p: readonly number[], off: number): number[] {
  const n = p.length / 2; if (n < 3) return [...p]; const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const todo: [number, number][] = [[0, n - 1]];
  while (todo.length) {
    const [s, e] = todo.pop()!, ax = p[s * 2]!, ay = p[s * 2 + 1]!, bx = p[e * 2]! - ax, by = p[e * 2 + 1]! - ay, len = Math.hypot(bx, by); let far = 0, at = -1;
    for (let i = s + 1; i < e; i++) { const x = p[i * 2]! - ax, y = p[i * 2 + 1]! - ay, d = len ? Math.abs(x * by - y * bx) / len : Math.hypot(x, y); if (d > far) { far = d; at = i; } }
    if (far > off && at > 0) { keep[at] = 1; todo.push([s, at], [at, e]); }
  }
  const out: number[] = []; for (let i = 0; i < n; i++) if (keep[i]) out.push(p[i * 2]!, p[i * 2 + 1]!); return out;
}
/** Points on the whiteboard → a box, and the same points measured from its corner. */
export function boxed(p: readonly number[]): { r: Rect; points: number[] } {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity; for (let i = 0; i < p.length; i += 2) { l = Math.min(l, p[i]!); r = Math.max(r, p[i]!); t = Math.min(t, p[i + 1]!); b = Math.max(b, p[i + 1]!); }
  return { r: { x: l, y: t, w: Math.max(1, r - l), h: Math.max(1, b - t) }, points: p.map((v, i) => r1(v - (i % 2 ? t : l))) };
}

/* ---------------------------------------------------------------- lining up */
/** A thin line shown while things line up. `gap`: two equal spaces instead. */
export interface Guide { flat: boolean; at: number; from: number; to: number; gap?: boolean }
type Axis = "x" | "y"; const SIZE = { x: "w", y: "h" } as const, OTHER = { x: "y", y: "x" } as const;
/** How far to nudge a moving box so it lines up with its neighbours, or sits at the same distance as they do. */
export function snap(m: Rect, others: readonly Rect[], reach: number): { dx: number; dy: number; guides: Guide[] } {
  const move = { x: 0, y: 0 }, found: Record<Axis, boolean> = { x: false, y: false };
  for (const a of ["x", "y"] as const) {
    const s = SIZE[a], mine = [m[a], m[a] + m[s] / 2, m[a] + m[s]]; let best = reach + 1e-6;
    for (const o of others) { const theirs = [o[a], o[a] + o[s] / 2, o[a] + o[s]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if ((i === 1) !== (j === 1)) continue; const d = theirs[j]! - mine[i]!; if (Math.abs(d) < Math.abs(best) - 1e-6) { best = d; found[a] = true; move[a] = d; } } }
    if (!found[a]) { const g = evenly(m, others, a, reach); if (g !== null) { found[a] = true; move[a] = g; } }
  }
  const at: Rect = { ...m, x: m.x + move.x, y: m.y + move.y }, guides: Guide[] = [];
  for (const a of ["x", "y"] as const) {
    if (!found[a]) continue; const s = SIZE[a], b = OTHER[a], t = SIZE[b], lines = new Map<number, [number, number]>();
    // One line for each neighbour says enough: two notes of the same size would show three.
    for (const o of others) { const v = [at[a], at[a] + at[s], at[a] + at[s] / 2].find((v) => [o[a], o[a] + o[s] / 2, o[a] + o[s]].some((w) => Math.abs(w - v) < 0.6)); if (v === undefined) continue; const k = Math.round(v * 2) / 2, l = lines.get(k) ?? [at[b], at[b] + at[t]]; lines.set(k, [Math.min(l[0], o[b]), Math.max(l[1], o[b] + o[t])]); }
    for (const [v, [from, to]] of lines) guides.push({ flat: a === "y", at: v, from, to });
    for (const g of gaps(at, others, a)) guides.push(g);
  }
  return { dx: move.x, dy: move.y, guides };
}
/** Neighbours in the same row (or column), nearest first on each side. */
function beside(m: Rect, others: readonly Rect[], a: Axis) {
  const s = SIZE[a], b = OTHER[a], t = SIZE[b], line = others.filter((o) => o[b] < m[b] + m[t] && m[b] < o[b] + o[t] && !near(o, m, -Math.min(o[s], m[s]) * 0.4)), before = line.filter((o) => o[a] + o[s] / 2 < m[a] + m[s] / 2).sort((p, q) => q[a] + q[s] - p[a] - p[s]), after = line.filter((o) => o[a] + o[s] / 2 >= m[a] + m[s] / 2).sort((p, q) => p[a] - q[a]);
  return { before, after };
}
function evenly(m: Rect, others: readonly Rect[], a: Axis, reach: number): number | null {
  const s = SIZE[a], { before: [p, pp], after: [n, nn] } = beside(m, others, a), want: number[] = [];
  if (p && n) want.push((p[a] + p[s] + n[a] - m[s]) / 2);
  if (p && pp && p[a] - pp[a] - pp[s] > 0) want.push(p[a] + p[s] + (p[a] - pp[a] - pp[s]));
  if (n && nn && nn[a] - n[a] - n[s] > 0) want.push(n[a] - (nn[a] - n[a] - n[s]) - m[s]);
  const best = want.map((w) => w - m[a]).sort((x, y) => Math.abs(x) - Math.abs(y))[0]; return best !== undefined && Math.abs(best) <= reach ? best : null;
}
function gaps(m: Rect, others: readonly Rect[], a: Axis): Guide[] {
  const s = SIZE[a], b = OTHER[a], t = SIZE[b], { before: [p, pp], after: [n, nn] } = beside(m, others, a), at = m[b] + m[t] / 2, out: Guide[] = [], eq = (x: number, y: number) => x > 0 && Math.abs(x - y) < 1.2;
  const g = (l: Rect, r: Rect): Guide => ({ flat: a === "x", at, from: l[a] + l[s], to: r[a], gap: true }), space = (l: Rect, r: Rect) => r[a] - l[a] - l[s];
  if (p && n && eq(space(p, m), space(m, n))) out.push(g(p, m), g(m, n)); else if (p && pp && eq(space(p, m), space(pp, p))) out.push(g(pp, p), g(p, m)); else if (n && nn && eq(space(m, n), space(n, nn))) out.push(g(m, n), g(n, nn));
  return out;
}

/** The free place nearest to `at` (its middle) for something this big. Null when there is none within `far`. */
export function freeSpot(at: Pt, w: number, h: number, walls: readonly Rect[], far: number, gap = 16): Pt | null {
  const step = 20, x0 = Math.round(at.x - w / 2), y0 = Math.round(at.y - h / 2), ok = (x: number, y: number) => { const r = { x, y, w, h }; return !walls.some((b) => near(r, b, gap)); };
  if (ok(x0, y0)) return { x: x0, y: y0 };
  for (let ring = 1; ring * step <= far; ring++) {
    let best: Pt | null = null, d = Infinity; const e = ring * step, see = (dx: number, dy: number) => { const k = dx * dx + dy * dy; if (k < d && ok(x0 + dx, y0 + dy)) { d = k; best = { x: x0 + dx, y: y0 + dy }; } };
    for (let i = -ring; i <= ring; i++) { see(i * step, -e); see(i * step, e); see(-e, i * step); see(e, i * step); } if (best) return best;
  }
  return null;
}
