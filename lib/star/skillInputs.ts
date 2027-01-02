/**
 * THE SKILL STICK (RUL-3D-050; Harry, 31 Dec 2026: "different skill moves have different inputs like using the right stick on
 * fifa, a stop and turn would be down left, rainbow flick, down up, these would be decided by your skill rating").
 *
 * The right thumb draws one stroke, two, or a half circle, without lifting. The same drawing is always the same move. It
 * looks like what the foot does. Directions are read against the way he is running: up is forward. He runs up the picture
 * most of the time, and anything within 68 degrees of that counts as up (a move leaves him slanted for a moment); if he runs across it, forward is the way he runs.
 *
 * The first stroke starts its own easy move at once. A second one that follows in time turns it into the bigger move.
 * Pure: strokes in, moves out. Test: tests/star/skillInputs.mts.
 */
/** Eight ways, clockwise from straight on. */
export type Way = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export interface SkillInput {
  id: string; name: string;
  /** As drawn for a move that leaves to his left (or straight on); the other side is its mirror. */
  strokes: readonly Way[];
  /** One round drawing, not strokes with corners. */
  round?: boolean;
  /** The Technique it needs (0: everybody). */
  needs: number;
  /** The way he leaves with it, degrees off the way he was running. 0: straight on. */
  exit: number;
  /** One line for a player. */
  line: string;
}
/** Easy ones first. Every way has one stroke that everybody can do. */
export const INPUTS: readonly SkillInput[] = [
  { id: "stepover", name: "Step-over", strokes: [0], needs: 0, exit: 24, line: "Foot round the ball, then past him." },
  { id: "bodyfeint", name: "Body feint", strokes: [7], needs: 0, exit: 40, line: "Drop one shoulder, go the other way." },
  { id: "ballroll", name: "Ball roll", strokes: [6], needs: 0, exit: 32, line: "Drag it across you with the sole." },
  { id: "heelchop", name: "Heel chop", strokes: [5], needs: 0, exit: 98, line: "Chop it behind you with the heel." },
  { id: "stopgo", name: "Stop and go", strokes: [4], needs: 0, exit: 0, line: "Kill it dead, then away again." },
  { id: "dragback", name: "Stop and turn", strokes: [4, 6], needs: 55, exit: 88, line: "Sole on the ball, pull it back, turn." },
  { id: "stepburst", name: "Step-over and go", strokes: [0, 2], needs: 58, exit: 20, line: "One step-over, one big push." },
  { id: "fakeshot", name: "Fake shot", strokes: [0, 4], needs: 60, exit: 60, line: "Shape to shoot, cut it back." },
  { id: "croqueta", name: "La Croqueta", strokes: [6, 0], needs: 62, exit: 20, line: "Foot to foot, straight past him." },
  { id: "cruyff", name: "Cruyff turn", strokes: [6, 4], needs: 64, exit: 148, line: "Drag it behind your standing leg." },
  { id: "elastico", name: "Elastico", strokes: [2, 6], needs: 78, exit: 48, line: "Out and back in one touch." },
  { id: "roulette", name: "Roulette", strokes: [4, 6, 0], round: true, needs: 82, exit: 0, line: "Spin over the ball with both feet." },
  { id: "rainbow", name: "Rainbow flick", strokes: [4, 0], needs: 86, exit: 0, line: "Up your heel and over his head." },
];
/** Where every footballer's Technique starts: the bar on the Moves page is empty here. */
export const SKILL_START = 35;
export const mirrorWay = (w: Way): Way => ((8 - w) % 8) as Way;

/** Which way he runs, as the thumb means it: the picture's up while he goes roughly up it, else the way he goes. Degrees clockwise from the picture's up: 0, 90, 180, -90. */
export function runWay(h: { x: number; y: number }): number {
  const a = (Math.atan2(h.x, -h.y) * 180) / Math.PI;
  return Math.abs(a) <= INPUT.up ? 0 : Math.abs(a) >= 180 - 40 ? 180 : a > 0 ? 90 : -90;
}

export const INPUT = {
  /** Up to this far off the picture's up he still runs up it (degrees). */
  up: 68,
  /** A stroke is one from this far (share of the phone's width); the second one from this far. */
  first: 0.075, next: 0.055,
  /** A second stroke may begin this long after the first has stopped (ms), with the thumb still down or put down again. */
  waitMs: 250,
  /** A drawing is over when the thumb has all but stopped this long (ms), or lifts. */
  stillMs: 90,
  /** A drawing with a corner or a bend is read this long after it turned (ms): long enough for a half circle to show itself. */
  turnMs: 70,
};

type P2 = { x: number; y: number };
const N = 20;
const DIR = (w: number): P2 => { const a = (w * Math.PI) / 4; return { x: Math.sin(a), y: -Math.cos(a) }; };
const dist = (a: P2, b: P2) => Math.hypot(b.x - a.x, b.y - a.y);
/** The same drawing as N points evenly along it. */
function even(path: readonly P2[]): P2[] {
  let all = 0; for (let i = 1; i < path.length; i++) all += dist(path[i - 1], path[i]);
  const step = all / (N - 1) || 1e-6, out: P2[] = [{ ...path[0] }]; let left = step, a = path[0];
  for (let i = 1; i < path.length; i++) { const b = path[i]; let d = dist(a, b); while (d >= left && out.length < N) { const u = left / d; a = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }; out.push({ ...a }); d -= left; left = step; } left -= d; a = b; }
  while (out.length < N) out.push({ ...path[path.length - 1] });
  return out;
}
/** The way the pen goes at each step, as unit steps: what a drawing looks like whatever its size and place. */
const steps = (p: readonly P2[]): P2[] => p.slice(1).map((q, i) => { const d = dist(p[i], q) || 1; return { x: (q.x - p[i].x) / d, y: (q.y - p[i].y) / d }; });
const unlike = (a: readonly P2[], b: readonly P2[]) => a.reduce((s, q, i) => s + 1 - (q.x * b[i].x + q.y * b[i].y), 0) / a.length;

interface Shape { input: SkillInput; side: 1 | -1; steps: P2[] }
/** Every drawing, both sides, with the first stroke longer, the same, and shorter. `side`: 1 = he leaves to his right. */
const SHAPES: Shape[] = INPUTS.flatMap((input) => ([-1, 1] as const).flatMap((side) => {
  const ways = side < 0 ? input.strokes : input.strokes.map(mirrorWay);
  if (side > 0 && ways.every((w, i) => w === input.strokes[i])) return [];
  // a "U": down, round and up again, thin or fat
  if (input.round) return [0.6, 1, 1.5].map((fat) => ({ input, side, steps: steps(even(Array.from({ length: 40 }, (_, k) => { const a = (k / 39) * Math.PI; return { x: side * (1 - Math.cos(a)) * fat, y: Math.sin(a) }; }))) }));
  if (ways.length === 1) return [{ input, side, steps: steps(even([{ x: 0, y: 0 }, DIR(ways[0])])) }];
  return [0.6, 1, 1.6].map((k) => { const a = DIR(ways[0]), b = DIR(ways[1]), m = { x: a.x * k, y: a.y * k }; return { input, side, steps: steps(even([{ x: 0, y: 0 }, m, { x: m.x + b.x, y: m.y + b.y }])) }; });
}));

export interface Read { input: SkillInput; /** 1: he leaves to his right, -1 to his left, 0: straight on (he picks the open side). */ side: 1 | -1 | 0; /** How far off the drawing it was (0: spot on). */ off: number }
const DIFF = (s: Shape): Read["side"] => (s.input.strokes.every((w) => mirrorWay(w) === w) ? 0 : s.side);
/** What this drawing is. `path`: glass points, y down; `run`: runWay. `single`: only one-stroke moves (the left thumb's snap, a short swipe). Always something, if it is a stroke at all. */
export function readDrawing(path: readonly P2[], run = 0, single = false): Read | null {
  if (path.length < 2) return null;
  const a = (-run * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), t = steps(even(path.map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }))));
  let best: Read | null = null;
  for (const q of SHAPES) { if (single && q.input.strokes.length > 1) continue; const off = unlike(t, q.steps); if (!best || off < best.off) best = { input: q.input, side: DIFF(q), off }; }
  return best;
}
/** What he does for it: the move itself, or, if he has not got it yet, the easy one its first stroke is. */
export function forHim(r: Read, technique: number): Read {
  if (technique >= r.input.needs) return r;
  const w = r.side > 0 ? mirrorWay(r.input.strokes[0]) : r.input.strokes[0], easy = INPUTS.find((i) => i.strokes.length === 1 && (i.strokes[0] === w || mirrorWay(i.strokes[0]) === w))!;
  return { input: easy, side: mirrorWay(w) === w ? 0 : w > 4 ? -1 : 1, off: r.off };
}

/** THE THUMB, as it draws. `move`/`up` give what to do now: a first stroke's own easy move at once, then the bigger one it turned into. */
export interface Drawing {
  path: (P2 & { t: number })[]; down: boolean;
  /** What has been asked for so far; when it turned (ms, 0: not yet); which way he ran as it began. */
  got: Read | null; turned: number; run: number;
  /** Read to its end: the next stroke is a new drawing. */
  over: boolean;
  /** A second touch carries on from where the first one ended, wherever on the glass it lands: how far to move it. */
  dx: number; dy: number;
}
export function drawDown(at: P2 & { t: number }, run: number, was?: Drawing | null): Drawing {
  const e = was?.path[was.path.length - 1];
  if (was && e && !was.down && !was.over && was.got && !was.turned && at.t - e.t <= INPUT.waitMs) { was.path.push({ ...e, t: at.t }); return Object.assign(was, { down: true, dx: e.x - at.x, dy: e.y - at.y }); }
  return { path: [{ ...at }], down: true, got: null, turned: 0, run, over: false, dx: 0, dy: 0 };
}
const long = (p: readonly P2[], i0 = 0) => { let l = 0; for (let i = i0 + 1; i < p.length; i++) l += dist(p[i - 1], p[i]); return l; };
/** How far (px) the newest stretch goes a different way from the start of the drawing: its second stroke so far. */
function second(p: readonly P2[], w: number): number {
  const o = p[0]; let k = p.length - 1; for (let i = 1; i < p.length; i++) if (dist(o, p[i]) >= INPUT.first * w * 0.8) { k = i; break; }
  const x = p[k].x - o.x, y = p[k].y - o.y, l = Math.hypot(x, y) || 1;
  // the furthest it got along the first stroke, or the last place it still went that way
  let turn = k; for (let i = k + 1; i < p.length; i++) { const dx = p[i].x - p[i - 1].x, dy = p[i].y - p[i - 1].y, d = Math.hypot(dx, dy); if (d < 0.5 || (dx * x + dy * y) / (d * l) > 0.6) turn = i; }
  return turn >= p.length - 1 ? 0 : dist(p[turn], p[p.length - 1]);
}
export function drawMove(d: Drawing, at: P2 & { t: number }, w: number): Read | null {
  const q = { x: at.x + d.dx, y: at.y + d.dy, t: at.t }, last = d.path[d.path.length - 1];
  if (d.over) { if (dist(last, q) < 2) return null; Object.assign(d, { path: [q], got: null, turned: 0, over: false, dx: 0, dy: 0 }); return null; }
  // a thumb that lay still and then went on: the wait counts from when it stopped
  if (d.got && !d.turned && at.t - last.t > INPUT.waitMs) { Object.assign(d, { path: [last, q].map((p) => ({ ...p, t: at.t })), got: null }); return null; }
  d.path.push(q);
  if (!d.got) return dist(d.path[0], q) >= INPUT.first * w ? (d.got = readDrawing(d.path, d.run, true)) : null;
  if (!d.turned) { if (second(d.path, w) >= INPUT.next * w) d.turned = at.t; return null; }
  // (read again as it goes on: two strokes can still turn out to be a half circle)
  return at.t - d.turned >= INPUT.turnMs && !bends(d.path) ? again(d) : null;
}
/** Still going round: the last stretch does not go the way of the one just before it. */
function bends(p: readonly (P2 & { t: number })[]): boolean {
  const e = p[p.length - 1], b = p.find((q) => e.t - q.t <= 45) ?? e, a = p.find((q) => e.t - q.t <= 90) ?? b, x = e.x - b.x, y = e.y - b.y, u = b.x - a.x, v = b.y - a.y, l = Math.hypot(x, y) * Math.hypot(u, v);
  return l > 4 && (x * u + y * v) / l < 0.86;
}
function again(d: Drawing, whole = false): Read | null {
  const r = readDrawing(d.path, d.run), was = d.got; if (!r || (was && r.input === was.input && r.side === was.side) || (!whole && r.input.strokes.length < 2)) return null;
  return (d.got = r);
}
const finish = (d: Drawing): Read | null => { d.over = true; return again(d, true); };
/** Nothing new for a moment: has it stopped? (Every picture, the thumb down or up.) */
export function drawRest(d: Drawing, now: number): Read | null {
  if (d.over || !d.got) return null;
  const t = d.path[d.path.length - 1].t;
  if (d.turned && now - t > INPUT.stillMs) return finish(d);
  return null;
}
export function drawUp(d: Drawing, at: P2 & { t: number }, w: number): Read | null {
  const m = d.over ? null : drawMove(d, at, w); d.down = false;
  if (d.over) return m;
  if (!d.got) { const r = long(d.path) >= INPUT.next * w && at.t - d.path[0].t < 700 ? readDrawing(d.path, d.run, long(d.path) < INPUT.first * w * 1.5) : null; d.got = r; d.over = !r || r.input.strokes.length > 1; return r; } // (a phone that lags hands over a whole drawing at once)
  if (d.turned || second(d.path, w) >= INPUT.next * w * 0.75) return finish(d) ?? m;
  // one stroke: read again by the whole of it (it may have started crooked)
  const r = readDrawing(d.path, d.run, true), was = d.got; d.got = r; return r && (r.input !== was.input || r.side !== was.side) ? r : m;
}

/** THE ARROW KEYS, the same drawings: each press is a stroke; two at once a slanted one. */
export const keyWay = (code: string): Way | null => ({ ArrowUp: 0, ArrowRight: 2, ArrowDown: 4, ArrowLeft: 6 } as Record<string, Way>)[code] ?? null;
export interface KeyDraw { ways: Way[]; t: number; /** This press went on from the one before it. */ more: boolean }
/** A press. `st` is changed. Gives what to do now. */
export function keyPress(st: KeyDraw, way: Way, now: number, run: number): Read | null {
  const last = st.ways[st.ways.length - 1], both = st.ways.length === 1 && now - st.t < 45 && last % 2 === 0 && Math.abs(last - way) % 4 === 2;
  if (both) st.ways = [((last + way === 6 && (last === 0 || way === 0) ? 14 : last + way) / 2) as Way];
  else if (st.ways.length && now - st.t <= INPUT.waitMs + 80 && st.ways.length < 3 && last !== way) st.ways.push(way);
  else st.ways = [way];
  st.t = now; st.more = both || st.ways.length > 1;
  const turn = (w: Way) => (((w - run / 45) % 8) + 8) % 8, ways = st.ways.map(turn);
  for (const i of INPUTS) for (const side of [-1, 1] as const) {
    const s = side < 0 ? i.strokes : i.strokes.map(mirrorWay);
    if (s.length === ways.length && s.every((w, k) => w === ways[k])) return { input: i, side: s.every((w) => w === mirrorWay(w)) ? 0 : side, off: 0 };
  }
  // not a drawing: the last press begins a new one
  st.ways = [way]; st.more = false; const w = turn(way), i = INPUTS.find((q) => q.strokes.length === 1 && (q.strokes[0] === w || mirrorWay(q.strokes[0]) === w))!;
  return { input: i, side: mirrorWay(w as Way) === w ? 0 : w > 4 ? -1 : 1, off: 0 };
}
