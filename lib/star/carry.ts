/**
 * RUNNING WITH THE BALL, IN THE CHANCE ITSELF (30 Dec 2026; Harry on the take-on before it: "too slow, too predictable, the
 * rest of the team disappears, you don't instantly transition into shooting, same skill move over and over").
 *
 * No scene of its own: the build-up ends, the ball is at your feet and you are already running. The chance's own men are all
 * there: this moves you, the ball, their defence and your team-mates about its pitch, and nothing else. A pull on the ball is
 * the match's ordinary aim and kick, at any moment, through the real strike (CanvasMatch). Nobody rolls a die on whether you get past: a man
 * has a pace, a weight and eyes a little behind you, and either he gets to the ball or he does not.
 *
 * Only the test page turns it on (setCarryTest, /star-dribble-dev). Pure. Test: tests/star/carry.mts.
 */
import type { Scenario, Vec2 } from "./canvasEngine";
import { skillMove } from "./skillMoves";

export interface CarryTest { technique: number; pace: number; opp: number }
let test: CarryTest | null = null;
export const setCarryTest = (o: CarryTest | null) => { test = o; };
export const carryTest = () => test;

const CX = 34;
export const CARRY = {
  /** With the ball, and just after a touch past a man (m/s), at pace 0 and 100. The run after a pass has its own (legs.ts). */
  run: [5.8, 7.6] as const, burst: [7.2, 8.8] as const,
  /** How hard he picks up pace (at pace 0 and 100), and in a burst; how hard he brakes (m/s each second). */
  acc: [7.5, 11.5] as const, burstAcc: [14, 20] as const, brake: 17,
  /** His weight. How hard his boots can push him round (m/s each second, at technique 0 and 100): the quicker he runs the wider he goes; never quicker round than `spin` (rad/s). */
  grip: [12, 23] as const, spin: 9,
  /** A bend bigger than `soft` (rad) costs him pace, all but `slow` of it by the time it is right round: he sits down on the outside foot and pushes off. */
  soft: 0.45, slow: 0.26,
  /** A TURN ON A PLANTED FOOT: his way asked this far round (degrees; the second: right round) at more than this pace (m/s), held this long (s). The outside boot goes down, the ball is cut, he pushes off. Not again for `turnAgain` s. */
  turnAt: [66, 122] as const, turnV: 3.4, turnHeld: 0.05, turnAgain: 0.5,
  /** A flick he cannot do yet waits this long (s). Open grass: nobody this near (m). */
  waits: 0.95, open: 8, same: 0.22,
  /** After a move he bends back to the stick, he does not turn on his heel (the other thumb may have sent him sideways), for this long (s). */
  settle: 0.7,
  /** No thumb on the glass: he eases down to this share of his run, the ball close. */
  coast: 0.55,
  burstS: 0.95, burstCost: 0.12, refill: 0.06,
  /** In a move he slows to this first (m/s): slow into him, away fast. */
  into: 4.4, again: 0.3,
  /** A trick, not a plain turn: he slows into it, goes out of it faster by this (m/s), and it takes this much longer than its clip does in a drill, so it is seen. */
  trick: 3.2, away: 2.6, long: 1.5,
  /** While you aim the clock runs at this. */
  aimRate: 0.3,
  /** The ball runs this far to one side of him (m), the side away from the goal's middle, so he never hides it. */
  side: 0.44,
  /** THE BALL ROLLS. A boot meets it every `step` s at a walk and at full pace, if it is within `reach` (m); it is pushed this far ahead of where he will be then (m, at a walk; more for each m/s, at technique 0 and 100), and grass slows it (m/s each second). */
  step: [0.34, 0.25] as const, reach: 1.4, ahead: 0.42, perV: [0.085, 0.03] as const, grass: 6.5,
  /** How far wrong a touch can be (m), at technique 0 and 100, for each radian he is turning and a little always: a heavy one runs away from him. */
  heavy: [0.62, 0.09] as const, always: 0.22,
  /** A knock past a man goes this much further (m), at technique 0 and 100. */
  knockOn: [2.7, 1.9] as const,
  /** A man near enough, and in front enough (degrees), for a move and not only a touch. */
  near: 4.6, front: 80,
  /** The ball is his from this near (m), at technique 0 and 100: the better you are the closer you keep it; a man who only stands there needs it there this long (s). */
  wins: [1.35, 0.6] as const, winsOpp: [-0.6, 1.05] as const, stands: 0.5, standsS: 0.14,
  /** Going in, he plants and drops first (s, weak and top men): you can see it coming, and he goes for where the ball was going then. */
  windS: [0.32, 0.16] as const,
  lungeS: 0.34, lungeV: 7.6, downS: 0.95,
  body: 1.05,
  /** The same straight run for this long (s) and they know where the ball will be. */
  readS: 1.6,
  /** How much of where you are going he sees as he goes in, and how quick he is going back on his heels against his run (weak and top men). */
  reads: [0.45, 1] as const, heels: [0.5, 1] as const,
  /** One man at a time: the next one waits this far off you (m) till the first is beaten; a beaten man comes after you for this long (s), then goes back to his shape. */
  coverM: 9, room: 6.5, chaseS: 1.6,
  /** Nobody takes it off a player who has not touched the screen yet, for this long (s); how far off they stay till then (m), and how long after it before one can go in (s). */
  patience: 1.2, offM: 4.2, thenS: 0.3,
  /** On his spot a man shuffles this far either side of it (m), this quickly (rad/s). */
  /** After your kick: their pace is held to this (m/s) and dies away at this rate (1/s). */
  outTop: 1.8, outRate: 2.2,
  sway: 0.75, shuffle: 3.1,
  /** A quick man is past a weak defender before he has gone in: how late that defender is (s) for each m/s over 7. */
  quick: 1.0,
  /** The first moments: he turns onto it and is away (m/s each second, s). */
  offAcc: 34, offS: 0.4,
  /** It is taken off him: how fast he pulls up, how long before he turns after the man, how fast he goes after him. */
  pullUp: 4.5, turnS: 0.3, after: 4.2,
} as const;

/** How far each move turns him (degrees off straight on) and how long before he is out of it (s): off the clips themselves. */
const TURNS: Record<string, readonly [number, number]> = {
  roulette: [0, 0.64], croqueta: [20, 0.48], ballroll: [24, 0.49], stepburst: [32, 0.48], stepover: [34, 0.46], bodyfeint: [40, 0.43], fakeflick: [44, 0.42],
  elastico: [48, 0.48], fakeshot: [60, 0.46], chop: [80, 0.33], dragback: [88, 0.51], heelchop: [98, 0.41], cruyff: [148, 0.4],
};
/** The ones that show him one way first: he goes with it. */
const SELLS = new Set(["bodyfeint", "stepover", "stepburst", "elastico", "fakeshot", "fakeflick", "cruyff"]);

export interface CarryMan {
  o: Vec2; home: Vec2; v: Vec2;
  /** What sort he is: from how far he comes, his pace, how far off he stands, how far behind you his eyes are (s), from how near he goes in, how long he waits to. */
  close: number; pace: number; gap: number; react: number; reach: number; wait: number;
  eyes: Vec2; sees: Vec2; phase: "shape" | "holds" | "wind" | "lunge" | "down" | "chase"; t: number; to: Vec2; at: number; near: boolean; past: boolean; touch: number;
}
export interface CarryMove { id: string; dir: 1 | -1; n: number; /** A plain turn, not a trick. */ turn?: boolean }
export interface Carry {
  p: Vec2; v: Vec2; ball: Vec2; head: Vec2; stick: Vec2 | null; bar: number;
  run: number; burst: number; tech: number; pace: number; opp: number; foot: number;
  /** The ball's own roll (m/s), how long since a boot met it (s), how many times one has, and how hard he is turning now (rad/s, + to his right). */
  roll: Vec2; since: number; touches: number; turning: number;
  /** Where he is asked to go against where he is going (rad): what his feet have to do. */
  ask: number; askT: number;
  /** After a turn on a planted foot: how long till the next (s), and how much of a turn the next touch comes out of. */
  turnT: number; out: number;
  /** A flick waiting for his feet; and how long since the last move ended (s). */
  next: { d: Vec2; t: number; turn: number } | null; sinceMove: number;
  /** Which way he was going over the last fifth of a second, oldest first. */
  was: { h: Vec2; t: number }[];
  men: CarryMan[]; mates: { o: Vec2; v: Vec2; lane: number; pace: number; ahead: number }[]; keeper: Vec2;
  move: { id: string; t: number; len: number; from: Vec2; to: Vec2; turn?: boolean } | null; burstT: number; coolT: number; knock: number;
  /** The last move drawn, and all of them ("knock": a touch and pace, no trick). */
  shown: CarryMove | null; did: string[];
  aiming: boolean; rate: number; t: number; pastT: number | null; beaten: number;
  end: { by: number } | null; lostT: number;
  /** How plain he has been: 0 just changed way, pace or did something, 1 the same straight run for a while. A plain run is read. */
  plain: number; way: Vec2;
  /** The player has done something: until then (or `patience` s) they hold off and nobody goes in. */
  live: boolean;
  rng: () => number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const len = (v: Vec2) => Math.hypot(v.x, v.y);
const unit = (v: Vec2): Vec2 => { const l = len(v); return l > 1e-6 ? { x: v.x / l, y: v.y / l } : { x: 0, y: -1 }; };
const toward = (v: Vec2, want: Vec2, a: number) => { const x = want.x - v.x, y = want.y - v.y, l = Math.hypot(x, y), k = l > a ? a / l : 1; v.x += x * k; v.y += y * k; };
const angle = (a: Vec2, b: Vec2) => (Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y) * 180) / Math.PI;

export function newCarry(o: { you: Vec2; ball: Vec2; v?: Vec2; men: Vec2[]; mates: Vec2[]; keeper: Vec2; test: CarryTest; rng: () => number }): Carry {
  const { rng, test: T } = o, p = clamp(T.pace, 0, 100) / 100, q = clamp(T.opp, 0, 100) / 100;
  // (stepping back from the ball as it comes is not a run: he sets off up the pitch)
  const v = o.v && len(o.v) > 1 && o.v.y < 1 ? { ...o.v } : { x: o.v ? clamp(o.v.x, -3, 3) : 0, y: -3.5 };
  return {
    p: o.you, v, ball: o.ball, head: unit({ x: v.x * 0.5, y: Math.min(v.y, -2) }), stick: null, bar: 1,
    run: CARRY.run[0] + (CARRY.run[1] - CARRY.run[0]) * p, burst: CARRY.burst[0] + (CARRY.burst[1] - CARRY.burst[0]) * p, tech: clamp(T.technique, 0, 100), pace: p, opp: q, roll: { ...v }, since: 9, touches: 0, turning: 0, ask: 0, askT: 0, turnT: 0, out: 0, next: null, sinceMove: 9, was: [{ h: unit({ x: v.x * 0.5, y: Math.min(v.y, -2) }), t: 0 }], foot: o.you.x < CX - 3 ? -1 : 1,
    men: o.men.map((m) => {
      const bold = rng();                                       // 0 holds you up .. 1 dives in
      return {
        o: m, home: { ...m }, v: { x: 0, y: 0 }, close: 7 + rng() * 9, pace: 4.7 + q * 3.7 + (rng() - 0.5) * 0.6, gap: 2.9 - bold * 1.4, react: 0.36 - 0.17 * q + (rng() - 0.5) * 0.08,
        reach: 1.5 + bold * 1.3, wait: (1 - bold) * (0.5 + rng() * 0.6) * (1.3 - q), eyes: { ...o.you }, sees: { ...v }, phase: "shape" as const, t: 0, to: { ...m }, at: -9, near: false, past: false, touch: 0,
      };
    }),
    mates: o.mates.map((m) => ({ o: m, v: { x: 0, y: -2 }, lane: clamp(m.x + (rng() - 0.5) * 8, 5, 63), pace: 5.4 + rng() * 1.7, ahead: 3 + rng() * 9 })), keeper: o.keeper,
    move: null, burstT: 0, coolT: 0, knock: 0, shown: null, did: [], aiming: false, rate: 1, t: 0, pastT: null, beaten: 0, end: null, lostT: 0, plain: 0.4, way: { x: 0, y: -1 }, live: false, rng,
  };
}

/** Grass to run into: far enough out, nobody on top of you, and no crowd just ahead. */
export function roomToRun(sc: Pick<Scenario, "ball" | "defenders">): boolean {
  const ahead = sc.defenders.map((d) => ({ y: d.y - sc.ball.y, l: Math.hypot(d.x - sc.ball.x, d.y - sc.ball.y) }));
  return sc.ball.y >= 32 && sc.ball.y <= 46 && sc.ball.x > 12 && sc.ball.x < 56 && ahead.every((d) => d.l > 6.5) && ahead.filter((d) => d.y < 0 && d.l < 14).length <= 3 && ahead.some((d) => d.y < 0 && d.l < 20);
}

/** Everybody on your side in this chance but you. */
export function carryMates(sc: Pick<Scenario, "teammates" | "runner" | "secondaryRunners" | "follower">): Vec2[] {
  const on = (p: Vec2) => p.x > -1 && p.x < 69 && p.y > -1 && p.y < 100;
  return [...sc.teammates, ...(sc.runner ? [sc.runner.pos] : []), ...sc.secondaryRunners.map((r) => r.pos), sc.follower].filter(on);
}

/** The man you are about to take on: the nearest in front of you. */
export function manAhead(c: Carry): CarryMan | null {
  let best: CarryMan | null = null, d = CARRY.near as number;
  for (const m of c.men) {
    const r = { x: m.o.x - c.p.x, y: m.o.y - c.p.y }, l = len(r);
    if (l < d && m.phase !== "down" && Math.abs(angle(c.head, r)) < CARRY.front) { d = l; best = m; }
  }
  return best;
}

/** WHICH WAY THE FLICK WENT, against the way he is running, and what that way has: each way looks its own way, and what is in it takes turns. The easy ones first. */
export type FlickWay = "on" | "across" | "side" | "back";
export const MOVES: Record<FlickWay, readonly string[]> = {
  on: ["ballroll", "croqueta", "stepburst", "roulette"], across: ["bodyfeint", "stepover", "elastico"], // (the fake-shot flick is not here: from behind it looks like any other touch)
 
  side: ["chop", "fakeshot", "heelchop"], back: ["dragback", "cruyff", "heelchop"],
};
export const flickWay = (turn: number): FlickWay => (turn < 20 ? "on" : turn < 64 ? "across" : turn < 122 ? "side" : "back");
/** Two of these after each other look like one done twice. */
const ALIKE = [["stepover", "stepburst"], ["ballroll", "croqueta"], ["chop", "heelchop"]];

/** The move for this flick: the one of that way he has gone longest without, never the last one (or its twin). A weak player has the three easiest of each way, a good one has them all. */
export function pickMove(c: Pick<Carry, "did" | "tech" | "rng">, turn: number): string {
  const all = MOVES[flickWay(turn)], can = all.filter((id, i) => i < 3 || c.tech >= skillMove(id)!.technique), last = c.did[c.did.length - 1];
  const twin = (id: string) => ALIKE.some((p) => p.includes(id) && p.includes(last)), fresh = can.filter((id) => id !== last && !twin(id)), from = fresh.length ? fresh : can.filter((id) => id !== last);
  const ago = (id: string) => c.did.lastIndexOf(id) + c.rng() * 0.9;
  return from.map((id) => ({ id, a: ago(id) })).sort((p, q) => p.a - q.a)[0].id;
}

/** A flick, in pitch directions. True: he does it, now or as soon as his feet are free (a second one in the middle of a move follows on from it). */
export function flickCarry(c: Carry, d: Vec2): boolean {
  if (c.end || c.aiming || len(d) < 0.01) return false;
  // the swipe itself had begun to turn him (a sharp steer): the same wish, so the move takes its place
  if (c.move?.turn && c.move.t < CARRY.same && Math.abs(angle(c.move.to, d)) < 60) { const h = c.move.from; c.did.pop(); c.move = null; c.head = { ...h }; startMove(c, d, Math.abs(angle(h, d))); return true; }
  if (c.move || c.coolT > 0 || !c.touches || Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y) > CARRY.reach) { c.next = { d: unit(d), t: CARRY.waits, turn: Math.abs(angle(c.was[0].h, d)) }; return true; }
  startMove(c, d, Math.abs(angle(c.was[0].h, d))); return true;
}
/** `turn`: which way the thumb went against the way he was running as it set off (the swipe itself has begun to steer him by now). */
function startMove(c: Carry, d: Vec2, turn: number): void {
  const to = unit(d), man = manAhead(c), r = man && { x: man.o.x - c.p.x, y: man.o.y - c.p.y };
  // flat out with open grass in front, straight on: he just knocks it and goes, but not twice running
  const open = !c.men.some((m) => Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) < (m.o.y < c.p.y + 1 ? CARRY.open : 4)), chained = c.sinceMove < 0.12;
  const id = flickWay(turn) === "on" && open && !chained && len(c.v) > c.run * 0.95 && !c.did.slice(-2).includes("knock") && c.did.length ? "knock" : pickMove(c, turn);
  c.next = null; c.did.push(id);
  // straight on: past him on the side he is not
  if (r && turn < 25) { const off = angle(c.head, r), s = (off >= 0 ? -1 : 1) * 0.42, x = to.x * Math.cos(s) - to.y * Math.sin(s), y = to.x * Math.sin(s) + to.y * Math.cos(s); to.x = x; to.y = y; }
  if (id === "knock") { c.burstT = CARRY.burstS; c.knock = 1; c.head = to; c.coolT = CARRY.again; }
  else {
    const dir = (angle(c.head, to) >= 0 ? 1 : -1) as 1 | -1;
    c.move = { id, t: 0, len: TURNS[id][1] * CARRY.long, from: { ...c.head }, to };
    c.shown = { id, dir, n: (c.shown?.n ?? 0) + 1 };
    // the better you are the further they go with it, and a move that shows him nothing still leaves him a step late
    const k = (SELLS.has(id) ? 0.2 : 0) + (SELLS.has(id) ? 2.6 : 1.7) * (c.tech / 100) ** 1.5;
    for (const m of c.men) if (Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) < 5) { m.eyes.x -= to.x * k; m.eyes.y -= to.y * k * 0.3; m.wait = Math.max(m.wait, 0.35 * (c.tech / 100)); }
  }
  c.bar = Math.max(0, c.bar - CARRY.burstCost);
}

const mix = (r: readonly [number, number], u: number) => r[0] + (r[1] - r[0]) * u;
const turned = (v: Vec2, a: number): Vec2 => { const k = Math.cos(a), q = Math.sin(a); return { x: v.x * k - v.y * q, y: v.x * q + v.y * k }; };

/** Where he thinks the ball will be when he gets there: your way as he sees it, and more of it the better he is and the plainer you run. */
function guess(c: Carry, m: CarryMan, wind: number, db: number): Vec2 {
  const C = CARRY, on = (wind + clamp((db - 0.6) / C.lungeV + 0.08, 0.05, C.lungeS)) * mix(C.reads, clamp(c.opp * 0.7 + c.plain * 0.3, 0, 1));
  return { x: c.p.x + c.head.x * 0.8 + m.sees.x * on, y: c.p.y + c.head.y * 0.8 + m.sees.y * on };
}

/** You and the ball: he has a weight, and the ball is only yours when a boot is on it. */
function stepYou(c: Carry, dt: number): void {
  const C = CARRY, tech = c.tech / 100, M = c.move, speed = len(c.v);
  if (M) {
    // in a trick his feet do what the trick does
    M.t += dt;
    const u = clamp(M.t / M.len, 0, 1), k = M.turn ? clamp(u / 0.75, 0, 1) : clamp((u - 0.3) / 0.45, 0, 1), s = k * k * (3 - 2 * k);
    c.head = unit({ x: M.from.x + (M.to.x - M.from.x) * s, y: M.from.y + (M.to.y - M.from.y) * s + 1e-4 });
    const w = c.head, sp = (M.turn ? Math.min(speed, C.into * (1 - 0.45 * clamp(1 - (M.from.x * M.to.x + M.from.y * M.to.y), 0, 2) * 0.5)) + (u > 0.6 ? 0.8 + tech : 0) : Math.min(speed, C.trick) + (u > 0.6 ? C.away : 0));
    toward(c.v, { x: w.x * sp, y: w.y * sp }, (M.turn ? 16 + 18 * tech : 26) * dt); // (the better he is the sooner his weight is over the boot)
    c.turning = 0; c.ask = 0;
    // a turn goes where the thumb has got to by the time the boot is down
    if (M.turn && u < 0.45 && c.stick && len(c.stick) > 0.15) M.to = unit(c.stick);
    if (u >= 1) { c.move = null; if (M.turn) { c.turnT = C.turnAgain; c.out = Math.abs(angle(M.from, M.to)) / 90; } else c.burstT = C.burstS; c.coolT = 0; c.sinceMove = 0; c.head = { ...M.to }; c.since = 9; }
  } else {
    c.burstT = Math.max(0, c.burstT - dt);
    const st = c.stick && len(c.stick) > 0.15 ? c.stick : null, off = c.t < C.offS;
    let want = st ? unit(st) : c.head;
    // the ball has got away from him: he has to go and get it before he goes anywhere else
    const far = Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y), soon = clamp(far / 9, 0.05, 0.3), bx = c.ball.x + c.roll.x * soon - c.p.x, by = c.ball.y + c.roll.y * soon - c.p.y;
    // not his yet, too far ahead, or left behind him: he goes to it, slowing as he gets there, before he goes anywhere else
    const behind = (bx * c.v.x + by * c.v.y) / (speed || 1) < -0.1, get = !c.aiming && far > 0.55 && (!c.touches || far > C.reach + 0.05 || (behind && c.since > 0.15));
    if (get) {
      const l = Math.hypot(bx, by) || 1, near = Math.min(0.5, l * 0.5), k = 5, top = c.burstT > 0 ? c.burst : c.run, w = { x: c.roll.x + ((bx * (l - near)) / l) * k + want.x * 0.8, y: c.roll.y + ((by * (l - near)) / l) * k + want.y * 0.8 }, sp = len(w), m = Math.min(1, top / (sp || 1));
      toward(c.v, { x: w.x * m, y: w.y * m }, mix([20, 28], tech) * dt);
      const h = unit({ x: bx / l + want.x * 0.4, y: by / l + want.y * 0.4 + 1e-4 }); c.head = unit(turned(c.head, ((angle(c.head, h) * Math.PI) / 180) * (1 - Math.exp(-dt * 12)))); c.ask = 0; c.turning = 0; c.askT = 0; want = h;
      c.p.x += c.v.x * dt; c.p.y += c.v.y * dt; c.p.x = clamp(c.p.x, 1, 67); c.p.y = clamp(c.p.y, 1.6, 100);
      stepBall(c, dt); return;
    }
    const go = speed > 0.6 ? { x: c.v.x / speed, y: c.v.y / speed } : want, a = (angle(go, want) * Math.PI) / 180, bend = Math.abs(a);
    c.ask = a; c.turnT = Math.max(0, c.turnT - dt);
    c.askT = st && !c.aiming && c.sinceMove > C.settle && speed > C.turnV && far < C.reach && bend * 57.3 > C.turnAt[0] ? c.askT + dt : 0;
    if (c.askT > C.turnHeld && c.turnT <= 0) {
      const deg = bend * 57.3, id = deg > C.turnAt[1] ? (c.did[c.did.length - 1] === "cruyff" ? "dragback" : "cruyff") : c.did[c.did.length - 1] === "chop" ? "heelchop" : "chop";
      c.move = { id, t: 0, len: TURNS[id][1] * (1.25 - 0.3 * tech) * (deg > C.turnAt[1] ? 1.2 : 1), from: { ...go }, to: want, turn: true }; c.did.push(id); c.burstT = 0; c.askT = 0;
      c.shown = { id, dir: a > 0 ? 1 : -1, n: (c.shown?.n ?? 0) + 1, turn: true };
      return stepYou(c, dt);
    }
    const push = st ? 0.3 + 0.7 * clamp((len(st) - 0.15) / 0.75, 0, 1) ** 1.4 : c.live && !c.aiming ? C.coast : 1;
    const top = (c.burstT > 0 && c.bar > 0.02 ? c.burst : c.run * push) * (1 - (1 - C.slow) * clamp((bend - C.soft) / 1.7, 0, 1));
    // round: what his boots can push, at this pace; then up or down to the pace this bend allows
    const rate = Math.min(C.spin, (mix(C.grip, tech) * (off ? 2 : 1)) / Math.max(speed, 1.2)), by1 = clamp(a, -rate * dt, rate * dt), dir = turned(go, by1);
    c.turning += ((dt > 0 ? by1 / dt : 0) - c.turning) * (1 - Math.exp(-dt / 0.05));
    const acc = off ? C.offAcc : c.burstT > 0 ? mix(C.burstAcc, c.pace) : mix(C.acc, c.pace), sp = speed < top ? Math.min(top, speed + acc * dt) : Math.max(top, speed - (st || bend > 0.5 ? C.brake : 3.5) * dt);
    c.v.x = dir.x * sp; c.v.y = dir.y * sp;
    // his shoulders are round before his feet are: seen at once
    const h = unit({ x: dir.x * 0.5 + want.x * 0.5, y: dir.y * 0.5 + want.y * 0.5 + 1e-4 }), k = 1 - Math.exp(-dt * 14), ha = (angle(c.head, h) * Math.PI) / 180;
    c.head = unit(turned(c.head, ha * k));
  }
  c.p.x += c.v.x * dt; c.p.y += c.v.y * dt;
  c.p.x = clamp(c.p.x, 1, 67); c.p.y = clamp(c.p.y, 1.6, 100);

  stepBall(c, dt);
}

function stepBall(c: Carry, dt: number): void {
  const C = CARRY, tech = c.tech / 100, M = c.move;
  const foot = c.p.x < CX - 4 ? -1 : c.p.x > CX + 4 ? 1 : Math.sign(c.foot) || 1;
  c.foot += (foot - c.foot) * (1 - Math.exp(-dt / 0.2)); c.since += dt;
  const b0 = { x: c.ball.x, y: c.ball.y };
  if (M || c.aiming) {
    // in a trick, or with his leg going back for a kick, it stays by the boot that has it
    const lead = 0.62 + 0.03 * len(c.v), wide = 0.45 * c.foot, f = 1 - Math.exp(-dt / (M ? 0.06 : 0.12));
    c.ball.x += c.v.x * dt * (1 - f) + (c.p.x + c.head.x * lead - c.head.y * wide - c.ball.x) * f; c.ball.y += c.v.y * dt * (1 - f) + (c.p.y + c.head.y * lead + c.head.x * wide - c.ball.y) * f;
    if (dt > 0) { c.roll.x = (c.ball.x - b0.x) / dt; c.roll.y = (c.ball.y - b0.y) / dt; }
  } else {
    const sp = len(c.v), u = clamp(sp / 7.5, 0, 1), every = mix(C.step, u), dx = c.ball.x - c.p.x, dy = c.ball.y - c.p.y, d = Math.hypot(dx, dy);
    // a boot reaches it: in his stride, or sooner when he wants to be somewhere else
    const left = Math.max(0, every - c.since), gone = Math.hypot(dx + (c.roll.x - c.v.x) * left, dy + (c.roll.y - c.v.y) * left) > 1.15, sooner = Math.abs(c.ask) > 0.35 || gone ? 0.1 : every, first = c.knock === 1;
    if (d < C.reach && (first || c.since >= sooner)) {
      const T = every * (first ? 2 : 1), w = clamp(c.turning, -C.spin, C.spin), most = Math.min(Math.abs(c.ask), (mix(C.grip, tech) / Math.max(sp, 1.6)) * T), th = Math.sign(c.ask) * Math.min(1.4, most), mid = turned(c.v, th * 0.5), end = turned(sp > 0.6 ? unit(c.v) : c.head, th);
      const miss = mix(C.heavy, tech) * (C.always + Math.min(2, Math.abs(c.ask) + Math.abs(w) * 0.12 + c.out)) * (sp / 6), e = c.rng(), s = c.rng() - 0.5;
      const lead = C.ahead + mix(C.perV, tech) * sp + e * e * miss * 2 + (first ? mix(C.knockOn, tech) : 0), wide = C.side * c.foot + s * miss;
      const to = { x: c.p.x + mid.x * T + end.x * lead - end.y * wide, y: c.p.y + mid.y * T + end.y * lead + end.x * wide }, gx = to.x - c.ball.x, gy = to.y - c.ball.y, g = Math.hypot(gx, gy) || 1e-6, v = Math.min(g / T + 0.5 * C.grass * T, Math.max(sp + (first ? 5 : 3), Math.abs(c.ask) > 0.35 ? 9 : 0));
      c.roll = { x: (gx / g) * v, y: (gy / g) * v }; c.since = 0; c.touches++; c.out = 0;
      if (first) c.knock = 0.999;
    }
    const v = len(c.roll), k = v > 1e-6 ? Math.max(0, v - C.grass * dt) / v : 0;
    c.roll.x *= k; c.roll.y *= k; c.ball.x += c.roll.x * dt; c.ball.y += c.roll.y * dt;
    // never through his legs: it runs off them
    const nx = c.ball.x - c.p.x, ny = c.ball.y - c.p.y, n = Math.hypot(nx, ny) || 1e-6; if (n < 0.34) { c.ball.x = c.p.x + (nx / n) * 0.34; c.ball.y = c.p.y + (ny / n) * 0.34; }
  }
  if (c.ball.x < 0.4 || c.ball.x > 67.6) { c.ball.x = clamp(c.ball.x, 0.4, 67.6); c.roll.x *= -0.2; }
  if (c.ball.y < 0.5) { c.ball.y = 0.5; c.roll.y = 0; }
}

export function stepCarry(c: Carry, real: number): void {
  if (c.end) return;
  const C = CARRY;
  c.rate += ((c.aiming ? C.aimRate : 1) - c.rate) * Math.min(1, real / 0.05);
  const dt = real * c.rate;
  c.t += dt; c.coolT = Math.max(0, c.coolT - dt); c.knock = Math.max(0, c.knock - dt / 0.8); c.bar = Math.min(1, c.bar + C.refill * dt);

  if (!c.live && (c.stick || c.aiming || c.did.length || c.t > C.patience)) { c.live = true; for (const m of c.men) m.wait = Math.max(m.wait, C.thenS); }

  // ── you ──
  c.sinceMove += dt;
  if (c.next) { c.next.t -= dt; if (c.next.t <= 0 || c.aiming) c.next = null; else if (!c.move && c.coolT <= 0 && c.touches && Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y) < C.reach) startMove(c, c.next.d, c.next.turn); }
  c.was.push({ h: { ...c.head }, t: c.t }); while (c.was.length > 1 && c.t - c.was[0].t > 0.2) c.was.shift();
  stepYou(c, dt);

  // ── them ──
  if (c.move || c.burstT > C.burstS - 0.3 || Math.abs(angle(c.way, c.head)) > 28) { c.plain = 0; c.way = { ...c.head }; } else c.plain = Math.min(1, c.plain + dt / C.readS);
  const won = C.wins[0] + (C.wins[1] - C.wins[0]) * (c.tech / 100) + mix(C.winsOpp, c.opp), wins = clamp(won, 0.35, 1.45), beaten = c.men.some((m) => m.near && !m.past && m.o.y < c.p.y + 0.6 && m.phase !== "chase" && Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) < 7);
  const goal = unit({ x: CX - c.p.x, y: -c.p.y - 0.5 });
  const line = c.men.map((m, i) => ({ i, d: Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) + (m.o.y > c.p.y + 0.5 ? 5 : 0) })).filter((m) => c.men[m.i].phase !== "down").sort((a, b) => a.d - b.d);
  const first = line[0]?.i, second = line[1]?.i;
  c.men.forEach((m, i) => {
    m.t += dt;
    const e = 1 - Math.exp(-dt / m.react);
    m.sees.x += (c.v.x - m.sees.x) * e; m.sees.y += (c.v.y - m.sees.y) * e;
    m.eyes.x += (c.p.x + c.v.x * 0.12 - m.eyes.x) * e; m.eyes.y += (c.p.y + c.v.y * 0.12 - m.eyes.y) * e;
    const r = { x: m.o.x - c.p.x, y: m.o.y - c.p.y }, d = len(r), db = Math.hypot(m.o.x - c.ball.x, m.o.y - c.ball.y), front = m.o.y < c.p.y - 0.3;
    if (front && d < (c.live ? 4.5 : 6)) m.near = true;
    if (m.near && !m.past && m.o.y > c.p.y + 0.6) { m.past = true; c.beaten++; c.pastT ??= c.t; }
    if (!c.live && m.near && front) {
      // he backs off in front of you at your own pace, and waits
      const w = unit(r), sp = Math.max(0, c.v.x * w.x + c.v.y * w.y) + (C.offM - d) * 3;
      m.phase = "holds"; toward(m.v, { x: w.x * sp, y: w.y * sp }, 30 * dt);
    } else if (m.phase === "wind") {
      // he plants, and drops: he has made up his mind where it will be
      toward(m.v, { x: 0, y: 0 }, 16 * dt);
      const w = mix(C.windS, c.opp), g = guess(c, m, Math.max(0, w - m.t), db), k = clamp(c.opp * 1.6 - 0.5, 0, 1); // a good one is still reading you; a poor one is not
      m.to.x += (g.x - m.to.x) * k; m.to.y += (g.y - m.to.y) * k;
      if (m.t > w) { m.phase = "lunge"; m.t = 0; }
    } else if (m.phase === "lunge") {
      toward(m.v, (() => { const u = unit({ x: m.to.x - m.o.x, y: m.to.y - m.o.y }); return { x: u.x * C.lungeV, y: u.y * C.lungeV }; })(), 40 * dt);
      if (db < wins) { c.end = { by: i }; return; }
      if (m.t > C.lungeS) { m.phase = "down"; m.t = 0; }
    } else if (m.phase === "down") {
      toward(m.v, { x: 0, y: 0 }, 14 * dt);
      if (m.t > C.downS) { m.phase = "chase"; m.t = 0; m.wait = 0.4; }
    } else {
      let to: Vec2, sp = m.pace;
      if (!front) {
        // beaten: after you for a moment, then back to his shape. A man who was never near you gets goalside of the play, not at you
        if (m.phase !== "chase") { m.phase = "chase"; m.t = 0; }
        const after = m.near && m.t < C.chaseS;
        to = after ? { x: c.p.x + goal.x * 1.2 + (i % 2 ? 2.2 : -2.2), y: c.p.y + 1.6 } : { x: m.home.x + (CX - m.home.x) * 0.3, y: Math.max(4, c.p.y - 4) }; sp *= after ? 0.98 : 0.78;
      }
      else if (i === first && d < m.close) {
        m.phase = "holds";
        const off = d > m.gap + 2.6 ? Math.min(d * 0.45, 4.5) : m.gap;
        to = { x: m.eyes.x + goal.x * off, y: m.eyes.y + goal.y * off };
        if (d < m.gap + 1.5) sp *= mix(C.heels, c.opp);                                          // going back on his heels, he is slower than you
      } else if (i === second && d < 16) { m.phase = "holds"; const off = beaten ? C.coverM : 5; to = { x: m.eyes.x + goal.x * off, y: m.eyes.y + goal.y * off }; }                                 // the cover
      else { m.phase = "shape"; to = { x: m.home.x + (c.p.x - m.home.x) * 0.22, y: Math.max(3, Math.min(m.home.y, c.p.y - 5)) }; sp *= 0.8; }
      // one at a time: while the first has you, anybody else near drops off and leaves you the room beside him
      if (front && i !== first && d < C.room) { const w = unit(r), k = C.room - d; to = { x: m.o.x + w.x * k, y: m.o.y + Math.min(w.y, -0.3) * k }; sp = m.pace; }
      // nobody stands still: on his spot he shuffles from side to side of it, squared up to the ball
      if (m.phase !== "chase") { const w = unit({ x: c.ball.x - m.o.x, y: c.ball.y - m.o.y }), s = Math.sin(c.t * C.shuffle + i * 1.9) * C.sway * (i === first ? 0.25 : 1); to = { x: to.x - w.y * s, y: to.y + w.x * s }; }
      const g = { x: to.x - m.o.x, y: to.y - m.o.y }, l = len(g), k = Math.min(sp, l * 4) / Math.max(l, 1e-6);
      toward(m.v, { x: g.x * k, y: g.y * k }, 9.5 * dt);
      m.wait -= db < m.reach + 1.2 ? dt : 0;
      if (c.live && i === first && db < m.reach && m.wait <= 0 && !c.men.some((q) => q !== m && (q.phase === "wind" || q.phase === "lunge"))) { m.phase = "wind"; m.t = 0; m.at = c.t; m.to = guess(c, m, mix(C.windS, c.opp), db); m.wait = 0.8; }
      m.touch = c.live && db < C.stands ? m.touch + dt : 0;
      if (m.touch > C.standsS) { c.end = { by: i }; return; }                     // run into him
    }
    m.o.x += m.v.x * dt; m.o.y = Math.max(0.6, m.o.y + m.v.y * dt);
    const x = m.o.x - c.p.x, y = m.o.y - c.p.y, n = Math.hypot(x, y) || 1e-3;
    if (n < C.body) { m.o.x = c.p.x + (x / n) * C.body; m.o.y = c.p.y + (y / n) * C.body; const into = (c.v.x * x + c.v.y * y) / n; if (into > 0) { c.v.x -= (x / n) * into * 0.5; c.v.y -= (y / n) * into * 0.5; } }
  });
  if (!c.end && Math.hypot(c.keeper.x - c.ball.x, c.keeper.y - c.ball.y) < 0.95) c.end = { by: -1 };

  // ── your team-mates: up with you, each in his lane, never offside ──
  const ys = c.men.map((m) => m.o.y).concat(c.keeper.y).sort((a, b) => a - b), on = Math.min(ys[1] ?? 0, c.ball.y) + 0.5;
  // the two nearest offer themselves either side of you, close enough to be seen and found
  const near = c.mates.map((m) => m).sort((a, b) => Math.hypot(a.o.x - c.p.x, a.o.y - c.p.y) - Math.hypot(b.o.x - c.p.x, b.o.y - c.p.y)).slice(0, 2).sort((a, b) => a.o.x - b.o.x);
  for (const m of c.mates) {
    const o = near.indexOf(m), y = Math.max(on, c.p.y - (o < 0 ? m.ahead : 8.5 + o)), g = { x: (o < 0 ? m.lane : clamp(c.p.x + (o ? 4 : -4), 3, 65)) + Math.sin(c.t * 0.9 + m.ahead) * (o < 0 ? 2 : 0.6) - m.o.x, y: y - m.o.y }, l = len(g), k = Math.min(m.pace, l * 1.6) / Math.max(l, 1e-6);
    toward(m.v, { x: g.x * k, y: g.y * k }, 7 * dt);
    m.o.x += m.v.x * dt; m.o.y += m.v.y * dt;
  }
  // nobody inside anybody
  const all = [...c.men, ...c.mates];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const x = all[j].o.x - all[i].o.x, y = all[j].o.y - all[i].o.y, n = Math.hypot(x, y) || 1e-3;
    if (n < C.body) { const k = (C.body - n) / 2 / n; all[i].o.x -= x * k; all[i].o.y -= y * k; all[j].o.x += x * k; all[j].o.y += y * k; }
  }
  // and nobody pushed into you by it
  for (const m of all) { const x = m.o.x - c.p.x, y = m.o.y - c.p.y, n = Math.hypot(x, y) || 1e-3; if (n < C.body) { m.o.x = c.p.x + (x / n) * C.body; m.o.y = c.p.y + (y / n) * C.body; } }
}

/** It was taken off you: he goes away with it, up his own way and to the open side; you pull up and turn after him. */
export function stepLost(c: Carry, dt: number): void {
  const w = c.end && c.men[c.end.by], stop = Math.exp(-dt * 3.2), C = CARRY;
  c.lostT += dt;
  // you: pull up, then after him
  const run = w && c.lostT > C.turnS ? unit({ x: w.o.x - c.p.x, y: w.o.y - c.p.y }) : { x: 0, y: 0 }, far = w ? Math.hypot(w.o.x - c.p.x, w.o.y - c.p.y) : 0, sp = far > 1.8 ? C.after : 0;
  if (c.lostT > C.turnS) toward(c.v, { x: run.x * sp, y: run.y * sp }, 11 * dt);
  else { const k = Math.exp(-dt * C.pullUp); c.v.x *= k; c.v.y *= k; }
  c.p.x += c.v.x * dt; c.p.y += c.v.y * dt;
  for (const m of c.men) if (m !== w) { m.v.x *= stop; m.v.y *= stop; m.o.x += m.v.x * dt; m.o.y += m.v.y * dt; }
  for (const m of c.mates) { m.v.x *= stop; m.v.y *= stop; m.o.x += m.v.x * dt; m.o.y += m.v.y * dt; }
  if (!w) return;
  const side = w.o.x >= c.p.x ? 1 : -1, near = Math.hypot(w.o.x - c.p.x, w.o.y - c.p.y) < 1.6;
  const to = unit({ x: side * (near ? 1.4 : 0.5), y: 1 });
  toward(w.v, { x: to.x * 5.6, y: to.y * 5.6 }, 13 * dt);
  w.o.x = clamp(w.o.x + w.v.x * dt, 1, 67); w.o.y += w.v.y * dt;
  const x = w.o.x - c.p.x, y = w.o.y - c.p.y, n = Math.hypot(x, y) || 1e-3;
  if (n < CARRY.body) { w.o.x = c.p.x + (x / n) * CARRY.body; w.o.y = c.p.y + (y / n) * CARRY.body; }
  const f = 1 - Math.exp(-dt / 0.09), h = unit(w.v);
  c.ball.x += w.v.x * dt * (1 - f) + (w.o.x + h.x * 0.8 - c.ball.x) * f; c.ball.y += w.v.y * dt * (1 - f) + (w.o.y + h.y * 0.8 - c.ball.y) * f;
}

/** You have struck it: everybody runs out of the pace he had, a step or two, no further. Moves the match's own men. */
export function runOut(men: { o: Vec2; v: Vec2 }[], shot: { from: Vec2; dir: Vec2 }, dt: number): void {
  const k = Math.exp(-dt * CARRY.outRate), d = unit(shot.dir);
  for (const m of men) {
    const l = len(m.v); if (l > CARRY.outTop) { m.v.x *= CARRY.outTop / l; m.v.y *= CARRY.outTop / l; }
    // never into the way of the shot by it: the match's own rules decide who blocks
    const side = d.x * (m.o.y - shot.from.y) - d.y * (m.o.x - shot.from.x), into = d.x * m.v.y - d.y * m.v.x;
    if (side * into < 0 && Math.abs(side) < 1.8) { m.v.x += d.y * into; m.v.y -= d.x * into; }
    m.o.x += m.v.x * dt; m.o.y = Math.max(0.6, m.o.y + m.v.y * dt); m.v.x *= k; m.v.y *= k;
  }
}

/** A bend in your pull is a bend in the kick: how far it bowed (px), against how long it was. -1 .. 1, + to the right of the glass. */
export function bowOf(path: readonly Vec2[]): number {
  if (path.length < 4) return 0;
  const a = path[0], b = path[path.length - 1], l = Math.hypot(b.x - a.x, b.y - a.y);
  if (l < 30) return 0;
  let far = 0;
  for (const p of path) { const d = ((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / l; if (Math.abs(d) > Math.abs(far)) far = d; }
  const k = far / l;
  return Math.abs(k) < 0.07 ? 0 : clamp((k - Math.sign(k) * 0.07) * 4, -1, 1);
}

/**
 * A chance is drawn with the few men it is about; a run needs everybody. The rest of both sides (ten and ten, you among
 * yours) stand where their job is, off the ball, never on top of anybody. Added to the picture before its build-up, so nobody appears.
 * Returns how many the chance had of its own.
 */
export function fillTeams(sc: Pick<Scenario, "ball" | "player" | "defenders" | "teammates" | "runner" | "secondaryRunners" | "follower">, rng: () => number): { defenders: number; mates: number } {
  const mates = carryMates(sc), had = { defenders: sc.defenders.length, mates: sc.secondaryRunners.length }, all: Vec2[] = [sc.player, sc.ball, ...sc.defenders, ...mates];
  const put = (add: (at: Vec2) => void, n: number, y0: number, y1: number, x0: number) => {
    for (let i = 0; i < n; i++) {
      let best: Vec2 = { x: x0, y: y1 }, far = -1;
      for (let k = 0; k < 14; k++) {
        const q = { x: 5 + rng() * 58, y: Math.max(5, y0 + rng() * (y1 - y0)) }, d = Math.min(...all.map((p) => Math.hypot(p.x - q.x, p.y - q.y))) - Math.abs(q.x - CX) * 0.12;
        if (d > far) { far = d; best = q; }
      }
      add(best); all.push(best);
    }
  };
  const back = Math.min(...sc.defenders.map((d) => d.y), sc.ball.y - 6);
  put((p) => sc.defenders.push({ ...p, homeX: p.x, homeY: p.y, containT: 0, speed: 1, role: "cover", baseRole: "cover" }), 10 - had.defenders, Math.max(6, back), sc.ball.y + 10, CX);
  // (as men who can be passed to: the chance's own support is made of these)
  put((p) => sc.secondaryRunners.push({ pos: { ...p }, to: { ...p }, speed: 6, moving: false, role: "support" }), 9 - mates.length, Math.max(8, back + 1), sc.ball.y + 16, CX);
  return had;
}
