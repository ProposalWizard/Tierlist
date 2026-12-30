/**
 * THE FEEL OF HOW MEN MOVE IN THE 3D MATCH: weight, the way in before a touch, and how one move becomes the next.
 *
 * The 2D match decides who is where and when the ball is met; none of this moves a man, a ball or a moment. It is what the
 * clips alone do not have: he leans into getting away and sits back to stop, banks into a bend, keeps his eyes on the
 * ball, and starts a kick, a header or a tackle BEFORE the ball is there, because the match already knows it is coming.
 * Pure (no three.js): tests/star/moveFeel.mts.
 */
export const MOVE_FEEL = {
  /** The share of a real lean (the body's own balance: acceleration against gravity) that shows, into a run or a stop, and in a bend. */
  lean: 0.62, bank: 0.6,
  /** Most of each (rad). */
  leanMax: 0.27, bankMax: 0.3,
  /** How fast his pace is read, and how fast his body answers (1/s). */
  read: 9, answer: 8,
  /** A change of pace no man can make (m/s2) is the picture's, not his. */
  real: 22,
  /**
   * ALWAYS SOMEWHAT FACING THE BALL (Harry, 28 Dec 2026, RUL-3D-032). His legs go where he goes; past `open` (rad) his chest comes
   * round after the ball, as far as `chest` at a jog and `chestFast` flat out, and his head the rest of the way, as far as `neck` off
   * his chest. A ball nearly straight behind him (`behind`) he watches over the shoulder he is already looking over. How fast (1/s).
   */
  open: 0.6, chest: 0.7, chestFast: 0.4, neck: 1.2, behind: 2.6, lookRate: 6, chestRate: 5,
};
export interface Feel { vx: number; vy: number; ax: number; ay: number; lean: number; bank: number; look: number; chest: number; on: boolean }
export const newFeel = (): Feel => ({ vx: 0, vy: 0, ax: 0, ay: 0, lean: 0, bank: 0, look: 0, chest: 0, on: false });
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
const wrap = (d: number) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/**
 * The way his hips go on (0 = +y, + to his left; null: as he is): where he runs, else down his aim, else at the ball, else at
 * the goal. His chest and eyes come round to the ball from there (feelStep). RUL-3D-032: tests/star/facesBall.mts.
 */
export function facesNow(o: { you: boolean; x: number; y: number; vx: number; vy: number; runs: boolean; ball: { x: number; y: number } | null; aim: { from: { x: number; y: number }; to: { x: number; y: number } } | null | undefined; phase: string; goalX: number; stance: boolean }): number | null {
  const to = (dx: number, dy: number) => Math.atan2(dx, dy), bx = o.ball ? o.ball.x - o.x : 0, by = o.ball ? o.ball.y - o.y : 0, d = Math.hypot(bx, by);
  if (o.runs) return to(o.vx, o.vy);
  if (o.you && o.aim) {
    // down his aim, but never with the ball more than 45 degrees off (stood wide for his run-up, he aimed right past it)
    const w = to(o.aim.to.x - o.aim.from.x, o.aim.to.y - o.aim.from.y), b = to(bx, by);
    return o.ball && d > 0.6 ? b + clamp(wrap(w - b), Math.PI / 4) : w;
  }
  if (o.you && o.phase === "aim" && o.ball && o.stance && d > 0.6) return to(bx, by); // the stance: looking down his run at the ball
  if (o.you && (o.phase === "aim" || o.phase === "runup")) return to(o.goalX - o.x, -o.y);
  return o.ball && d > 0.4 ? to(bx, by) : null;
}

/**
 * One picture on. `vx, vy`: his pace (pitch m/s); `yaw`: the way he faces (0 = +y, + to his left); `lookYaw`: where the ball is
 * (null: no ball to watch); `free`: 0 in a kick, a dive, a header (the clip has all of him), 1 otherwise.
 * `lean` + forward, `bank` + to his left, `chest` round from his hips and `look` round from his chest, + to his left (rad).
 */
export function feelStep(m: Feel, vx: number, vy: number, yaw: number, lookYaw: number | null, free: number, dt: number): Feel {
  if (!(dt > 0)) return m;
  if (!m.on) return { ...m, vx, vy, on: true };
  const F = MOVE_FEEL;
  let ax = (vx - m.vx) / dt, ay = (vy - m.vy) / dt;
  if (Math.hypot(ax, ay) > F.real) { ax = 0; ay = 0; }
  const r = 1 - Math.exp(-dt * F.read), q = 1 - Math.exp(-dt * F.answer), s = Math.sin(yaw), c = Math.cos(yaw);
  const x = m.ax + (ax - m.ax) * r, y = m.ay + (ay - m.ay) * r;
  const lean = clamp(Math.atan((x * s + y * c) / 9.81) * F.lean, F.leanMax) * free, bank = clamp(Math.atan((x * c - y * s) / 9.81) * F.bank, F.bankMax) * free;
  const d = lookYaw === null ? 0 : wrap(lookYaw - yaw), over = m.look + m.chest;
  const to = (Math.abs(d) > F.behind && over * d < 0 && Math.abs(over) > 0.3 ? -d : d) * free, fast = Math.max(0, Math.min(1, (Math.hypot(vx, vy) - 3.5) / 3.5));
  const chest = clamp(Math.sign(to) * Math.max(0, Math.abs(to) - F.open), F.chest + (F.chestFast - F.chest) * fast), look = clamp(to - chest, F.neck);
  return { vx, vy, ax: x, ay: y, lean: m.lean + (lean - m.lean) * q, bank: m.bank + (bank - m.bank) * q, look: m.look + (look - m.look) * (1 - Math.exp(-dt * F.lookRate)), chest: m.chest + (chest - m.chest) * (1 - Math.exp(-dt * F.chestRate)), on: true };
}

/** Crossfades (s): into a kick, a header or a tackle at once; off the mark quickly; from one run to the next over a stride. */
export const BLEND = { strike: 0.09, off: 0.13, stop: 0.3, gait: 0.24 };
export function blendFor(from: string, to: string, isLoco: (c: string) => boolean): number {
  if (isLoco(from) && isLoco(to)) return BLEND.gait;
  if (isLoco(to)) return BLEND.off;
  if (isLoco(from)) return BLEND.stop;
  return 0.22;
}

/** A defender's feet as he holds you up: side steps, shuffles, up on his toes. */
export const JOCKEY = new Set(["side_step_l", "side_step_r", "shuffle_l", "shuffle_r", "ready_shuffle"]);

/** How much of each clip there is before the ball is met (s): the step, the lift of the leg, the jump. */
export const WAY_IN: Record<string, number> = {
  pass_inside: 0.44, shot_r: 0.42, pass_lofted: 0.48, header_stand: 0.58, volley: 0.49, chip: 0.68, first_touch: 0.5, poke_tackle: 0.36, sliding_tackle: 0.62,
};
/** The match only says so as it happens: at most this much of the way in, in this many seconds. */
export const RUSH = { most: 0.3, time: 0.08 };
export const leadFor = (clip: string): number => Math.min(RUSH.most, WAY_IN[clip] ?? 0);
/** The ball gets to him in `soon` seconds: how long before it in the clip he starts, and how fast it plays. */
export function wayIn(clip: string, soon: number): { from: number; rate: number } {
  const lead = WAY_IN[clip] ?? 0, t = Math.max(0.02, soon);
  return { from: lead, rate: Math.max(0.8, Math.min(4, lead / t)) };
}

/**
 * The ball is coming to him: seconds until it is within `reach` of him, and how high it is then. Null: it goes by, or not within `ahead` s.
 * `head`: he goes for it if it comes within `reach`, but meets it where it is this near (or at its nearest): a dropping cross is lower there.
 */
export function meets(ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number }, man: { x: number; y: number; vx: number; vy: number }, reach: number, ahead: number, head?: number): { soon: number; z: number } | null {
  const rx = ball.x - man.x, ry = ball.y - man.y, vx = ball.vx - man.vx, vy = ball.vy - man.vy;
  const a = vx * vx + vy * vy, b = rx * vx + ry * vy, c = rx * rx + ry * ry - reach * reach;
  if (a < 4 || b >= 0 || c <= 0) return null;
  const d = b * b - a * c;
  if (d <= 0) return null;
  const n = head === undefined ? d : Math.max(0, b * b - a * (rx * rx + ry * ry - head * head)), t = (-b - Math.sqrt(n)) / a;
  if (t > ahead) return null;
  // (a bounce on the way: near enough the grass)
  return { soon: t, z: Math.max(0, ball.z + ball.vz * t - 4.905 * t * t) };
}

/** A team-mate brings it down and shoots: the touch shows until this long before the shot (s). */
export const TOUCH_THEN = 0.26;
/**
 * UP FOR A HEADER. The capture jumps on the spot, to a ball at his own height; the match's crosses come in up to a metre
 * over his head. `head`: where his head is as the clip meets the ball (m, on a man of size 1). Never higher than a man can leap.
 */
export const LEAP = { head: 1.83, most: 0.45, over: 0.45, near: 0.7, reach: 1.5, top: 2.75, up: 0.34, back: 0.55 };
export interface Leap { h: number; x: number; y: number }
/** To a ball `z` up and x, y away from him (m), for a man of size k. */
export function leapTo(ball: { x: number; y: number; z: number }, k: number): Leap {
  const d = Math.hypot(ball.x, ball.y), g = d > 0.25 ? Math.min(LEAP.over, d - 0.25) / d : 0;
  return { h: Math.max(0, Math.min(LEAP.most, ball.z - LEAP.head * k)), x: ball.x * g, y: ball.y * g };
}
/** `t` seconds from meeting the ball (before it is minus): off the ground and down again; over to it in the air, back under him in his first step. Null when it is done. */
export function leapAt(l: Leap, t: number): { up: number; x: number; y: number } | null {
  if (t > LEAP.up + LEAP.back) return null;
  const s = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
  const e = t < 0 ? s((t + LEAP.up) / LEAP.up) : 1 - s((t - LEAP.up) / LEAP.back);
  return { up: l.h * Math.max(0, 1 - (t / LEAP.up) ** 2), x: l.x * e, y: l.y * e };
}
