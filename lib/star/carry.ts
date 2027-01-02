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
import { forHim, readDrawing, type Read } from "./skillInputs";
import { newBrain, stepKeeperRun, stepMates, stepMen, type CarryBrain } from "./carryBrain";

export interface CarryTest { technique: number; pace: number; opp: number }
let test: CarryTest | null = null, match: CarryTest | null = null;
/** The test page (/star-dribble-dev): every chance it opens is a run with the ball, with these numbers. */
export const setCarryTest = (o: CarryTest | null) => { test = o; };
/** The match: THIS chance is a run with the ball (Harry, 2 Jan 2027: "Put it in matches"; RUL-3D-053), with your own numbers. Null from the next chance on. */
export const setMatchRun = (o: CarryTest | null) => { match = o; };
/** Who runs with the ball in the chance on screen now. Null: an ordinary chance. */
export const carryTest = () => test ?? match;
/** The touchlines (m): wider on the big pitch (dribblePitch.ts). */
const SIDES = { x0: 0, x1: 68 };
export const setCarrySides = (x0: number, x1: number) => { SIDES.x0 = x0; SIDES.x1 = x1; };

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
  /** NO DEAD SWIPES: the next move cuts in on the one he is in from here (s), on a turn from there. A ball ahead of him: he steps to it, and it waits till he has it. */
  cutIn: 0.17, cutTurn: 0.1,
  /** A move he cannot do yet never lapses inside this long (s); one that turns out to be a bigger one can still become it up to here (s). */
  waits: 2.5, same: 0.22, branch: 0.55,
  /** THE RAINBOW FLICK: thrown up from his heel at this share of the move, up and on at this pace (m/s); no body reaches it over this height (m), no leg over that one. */
  rainbowAt: 0.97, rainbow: [6.3, 5.3] as const, heel: 0.66, tall: 1.9, shin: 0.75,
  /** After a move he bends back to the stick, he does not turn on his heel (the other thumb may have sent him sideways), for this long (s). */
  settle: 0.7,
  /** No thumb on the glass: he eases down to this share of his run, the ball close. */
  coast: 0.55,
  burstS: 0.95, burstCost: 0.12, refill: 0.06,
  /** In a move he slows to this first (m/s): slow into him, away fast. */
  into: 4.4, again: 0.3,
  /** A trick, not a plain turn: he slows into it, goes out of it faster by this (m/s), and it takes this much longer than its clip does in a drill, so it is seen. */
  trick: 3.2, away: 2.6, long: [1.5, 1.25] as const,
  /** While you aim the clock runs at this. */
  aimRate: 0.3,
  /** The ball runs this far to one side of him (m), the side away from the goal's middle, so he never hides it. */
  side: 0.44,
  /** THE BALL ROLLS. A boot meets it every `step` s at a walk and at full pace, if it is within `reach` (m); it is pushed this far ahead of where he will be then (m, at a walk; more for each m/s, at technique 0 and 100), and grass slows it (m/s each second). */
  step: [0.34, 0.25] as const, reach: 1.4, ahead: 0.42, perV: [0.085, 0.03] as const, grass: 6.5,
  /** How far wrong a touch can be (m), at technique 0 and 100, for each radian he is turning and a little always: a heavy one runs away from him. */
  heavy: [0.62, 0.09] as const, always: 0.22,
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
  /** Nobody takes it off a player who has not touched the screen yet, for this long (s); how far off they stay till then (m), and how long after it before one can go in (s). */
  patience: 1.2, offM: 4.2, thenS: 0.3,
  /** After your kick: their pace is held to this (m/s) and dies away at this rate (1/s). */
  outTop: 1.8, outRate: 2.2,
  /** The first moments: he turns onto it and is away (m/s each second, s). */
  offAcc: 34, offS: 0.4,
  /** It is taken off him: how fast he pulls up, how long before he turns after the man, how fast he goes after him. */
  pullUp: 4.5, turnS: 0.3, after: 4.2,
} as const;

/** How far each move turns him (degrees off straight on) and how long before he is out of it (s): off the clips themselves. */
const TURNS: Record<string, readonly [number, number]> = {
  roulette: [0, 0.64], croqueta: [20, 0.48], ballroll: [24, 0.49], stepburst: [32, 0.48], stepover: [34, 0.46], bodyfeint: [40, 0.43], fakeflick: [44, 0.42],
  stopgo: [0, 0.56], rainbow: [0, 0.5], elastico: [48, 0.48], fakeshot: [60, 0.46], chop: [80, 0.33], dragback: [88, 0.51], heelchop: [98, 0.41], cruyff: [148, 0.4],
};
/** The ones that show him one way first: he goes with it. */
const SELLS = new Set(["bodyfeint", "stepover", "stepburst", "elastico", "fakeshot", "fakeflick", "cruyff"]);

export interface CarryMan {
  o: Vec2; home: Vec2; v: Vec2;
  /** What sort he is: from how far he comes, his pace, how far off he stands, how far behind you his eyes are (s), from how near he goes in, how long he waits to. */
  close: number; pace: number; gap: number; react: number; reach: number; wait: number;
  eyes: Vec2; sees: Vec2; phase: "shape" | "holds" | "wind" | "lunge" | "down" | "chase"; t: number; to: Vec2; at: number; near: boolean; past: boolean; touch: number;
}
export interface CarryMove { id: string; dir: 1 | -1; n: number; /** A plain turn, not a trick. */ turn?: boolean; /** How much slower than its clip; and it carries on from the move before it. */ slow?: number; join?: boolean }
export interface Carry {
  p: Vec2; v: Vec2; ball: Vec2; head: Vec2; stick: Vec2 | null; bar: number;
  run: number; burst: number; tech: number; pace: number; opp: number; foot: number;
  /** The ball's own roll (m/s), how long since a boot met it (s), how many times one has, and how hard he is turning now (rad/s, + to his right). */
  roll: Vec2; since: number; touches: number; turning: number;
  /** Where he is asked to go against where he is going (rad): what his feet have to do. */
  ask: number; askT: number;
  /** After a turn on a planted foot: how long till the next (s), and how much of a turn the next touch comes out of. */
  turnT: number; out: number;
  /** A move waiting for his feet, and what was drawn for the one he is in. The ball in the air: how high (m) and how fast it climbs. */
  drawn: Read | null; air: { z: number; v: number } | null;
  next: { r: Read; t: number } | null; /** How long since the last move ended (s). */ sinceMove: number;
  /** Which way he was going over the last fifth of a second, oldest first. */
  was: { h: Vec2; t: number }[];
  men: CarryMan[]; mates: { o: Vec2; v: Vec2; lane: number; pace: number; ahead: number }[]; keeper: Vec2;
  move: { id: string; t: number; len: number; from: Vec2; to: Vec2; turn?: boolean } | null; burstT: number; coolT: number;
  /** The last move drawn, and all of them. */
  shown: CarryMove | null; did: string[];
  aiming: boolean; rate: number; t: number; pastT: number | null; beaten: number;
  end: { by: number } | null; lostT: number;
  /** Where you last got anywhere from, and how long ago (s): going nowhere, a man comes and takes it. */
  stuck: { x: number; y: number; t: number };
  /** How plain he has been: 0 just changed way, pace or did something, 1 the same straight run for a while. A plain run is read. */
  plain: number; way: Vec2;
  /** The player has done something: until then (or `patience` s) they hold off and nobody goes in. */
  live: boolean;
  /** What everybody else is thinking (carryBrain.ts). */
  brain: CarryBrain;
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
    move: null, burstT: 0, coolT: 0, drawn: null, air: null, shown: null, did: [], aiming: false, rate: 1, t: 0, pastT: null, beaten: 0, end: null, lostT: 0, stuck: { x: o.you.x, y: o.you.y, t: 0 }, plain: 0.4, way: { x: 0, y: -1 }, live: false, rng,
    brain: newBrain({ men: o.men.map((m) => ({ o: m })), mates: o.mates.map((m) => ({ o: m })), keeper: o.keeper, p: o.you }),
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

/** How much slower than its clip a move goes in a match, so it is seen: a poor player takes longer over it than a good one. */
const longOf = (c: Pick<Carry, "tech">, id = "") => mix(CARRY.long, c.tech / 100) * (id === "rainbow" ? 0.85 : 1); // (the flick up is one quick movement, or he never gets it off)
/** These begin with the same foot on the ball, or the same foot round it: one can turn into the other without starting again (the clip's own second they are alike up to). */
const ALIKE: readonly (readonly [readonly string[], number])[] = [[["stopgo", "dragback", "rainbow", "roulette"], 0.15], [["stepover", "stepburst"], 0.2]];

/** A stroke in pitch directions (the left thumb's snap, a swipe that began on the ball): the easy move of that way. */
export function flickCarry(c: Carry, d: Vec2): boolean {
  if (len(d) < 0.01) return false;
  const r = readDrawing([{ x: 0, y: 0 }, d], true);
  return !!r && skillCarry(c, r);
}

/**
 * A skill he is asked for (skillInputs.ts). True: he does it, now or as soon as his feet are free. `more`: the drawing that
 * began the move he is in turned out to be a bigger one, so it turns into that.
 */
export function skillCarry(c: Carry, read: Read, more = false): boolean {
  if (c.end || c.aiming) return false;
  const r = forHim(read, c.tech), M = c.move;
  if (c.air) { c.next = { r, t: CARRY.waits + 1.4 }; return true; } // (as soon as it is down and he has it)
  if (more && c.next) { c.next.r = r; return true; }
  if (more && M && !M.turn && c.drawn) {
    if (M.id === r.input.id && c.drawn.side === r.side) return true;
    if (M.t < CARRY.branch) {
      const kin = ALIKE.find(([ids]) => ids.includes(M.id) && ids.includes(r.input.id)), at = kin ? Math.min(M.t, (kin[1] * longOf(c, r.input.id)) / skillMove(M.id)!.rate) : 0;
      c.did.pop(); c.move = null; c.brain.bite = null; c.brain.seen = Math.min(c.brain.seen, c.did.length);
      startMove(c, r, M.from, at, true); return true;
    }
  }
  // the stroke itself had begun to turn him (a sharp steer): the same wish, so the move takes its place
  if (M?.turn && M.t < CARRY.same) { c.did.pop(); c.head = { ...M.from }; c.move = null; startMove(c, r, M.from); return true; }
  if (c.move || c.coolT > 0 || !c.touches || Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y) > CARRY.reach) { c.next = { r, t: CARRY.waits }; return true; }
  startMove(c, r, c.was[0].h); return true;
}
/** Up is up the screen (RUL-3D-052), so a drawing to the left leaves to the picture's left: of his two sides, the one that takes him nearest to where it would have if he ran straight up. `side`: as drawn. 1: clockwise of his run. */
export function sideFor(from: Vec2, side: 1 | -1, exit: number): 1 | -1 {
  const b = Math.atan2(from.x, -from.y), e = (exit * Math.PI) / 180, near = (s: number) => Math.cos(b + s * e - side * e) + 0.3 * Math.cos(b + s * e); // (as near either way, straight across: up the pitch)
  return near(side) >= near(-side) - 1e-9 ? side : (-side as 1 | -1);
}
/** `h`: the way he was running as the thumb set off (a sideways stick has begun to steer him by now). `at`: this far into it already (s). */
function startMove(c: Carry, r: Read, h: Vec2, at = 0, more = false): void {
  const id = r.input.id, from = unit(h), man = manAhead(c), off = man ? angle(from, { x: man.o.x - c.p.x, y: man.o.y - c.p.y }) : 0;
  // straight on: past him on the side he is not (nobody there: to the middle of the pitch); over him is over him
  const side = (r.side && sideFor(from, r.side, r.input.exit)) || (man ? (off >= 0 ? -1 : 1) : (c.p.x > CX ? -1 : 1) * (from.y < 0 ? 1 : -1)), to = unit(turned(from, (side * r.input.exit * Math.PI) / 180));
  c.next = null; c.did.push(id); c.drawn = r;
  c.move = { id, t: at, len: TURNS[id][1] * longOf(c, id), from, to };
  c.shown = { id, dir: side as 1 | -1, n: (c.shown?.n ?? 0) + 1, slow: longOf(c, id), join: at > 0 };
  if (more) return;
  // the better you are the further they go with it, and a move that shows him nothing still leaves him a step late
  const k = (SELLS.has(id) ? 0.2 : 0) + (SELLS.has(id) ? 2.6 : 1.7) * (c.tech / 100) ** 1.5;
  for (const m of c.men) if (Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) < 5) { m.eyes.x -= to.x * k; m.eyes.y -= to.y * k * 0.3; m.wait = Math.max(m.wait, 0.35 * (c.tech / 100)); }
  c.bar = Math.max(0, c.bar - CARRY.burstCost);
}

const mix = (r: readonly [number, number], u: number) => r[0] + (r[1] - r[0]) * u;
const turned = (v: Vec2, a: number): Vec2 => { const k = Math.cos(a), q = Math.sin(a); return { x: v.x * k - v.y * q, y: v.x * q + v.y * k }; };

/** You and the ball: he has a weight, and the ball is only yours when a boot is on it. */
function stepYou(c: Carry, dt: number): void {
  const C = CARRY, tech = c.tech / 100, M = c.move, speed = len(c.v);
  if (M) {
    // in a trick his feet do what the trick does
    M.t += dt;
    const u = clamp(M.t / M.len, 0, 1), k = M.turn ? clamp(u / 0.75, 0, 1) : clamp((u - 0.3) / 0.45, 0, 1), s = k * k * (3 - 2 * k);
    c.head = unit({ x: M.from.x + (M.to.x - M.from.x) * s, y: M.from.y + (M.to.y - M.from.y) * s + 1e-4 });
    const w = c.head, sp = (M.turn ? Math.min(speed, C.into * (1 - 0.45 * clamp(1 - (M.from.x * M.to.x + M.from.y * M.to.y), 0, 2) * 0.5)) + (u > 0.6 ? 0.8 + tech : 0) : M.id === "stopgo" ? (u < 0.55 ? Math.max(0.5, speed - 40 * dt) : C.trick + C.away * u) : Math.min(speed, C.trick) + (u > 0.6 ? C.away : 0));
    toward(c.v, { x: w.x * sp, y: w.y * sp }, (M.turn ? 16 + 18 * tech : 26) * dt); // (the better he is the sooner his weight is over the boot)
    c.turning = 0; c.ask = 0;
    // a turn goes where the thumb has got to by the time the boot is down
    if (M.turn && u < 0.45 && c.stick && len(c.stick) > 0.15) M.to = unit(c.stick);
    if (u >= 1 && (M.id !== "rainbow" || c.air)) { c.move = null; if (M.turn) { c.turnT = C.turnAgain; c.out = Math.abs(angle(M.from, M.to)) / 90; } else { c.burstT = C.burstS; c.out = 0.6 * (1 - tech); } c.coolT = 0; c.sinceMove = 0; c.head = { ...M.to }; c.since = 9; }
  } else {
    c.burstT = Math.max(0, c.burstT - dt);
    const st = c.stick && len(c.stick) > 0.15 ? c.stick : null, off = c.t < C.offS;
    let want = st ? unit(st) : c.head;
    // the ball has got away from him: he has to go and get it before he goes anywhere else
    const far = Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y), soon = clamp(far / 9, 0.05, 0.3), bx = c.ball.x + c.roll.x * soon - c.p.x, by = c.ball.y + c.roll.y * soon - c.p.y;
    if (c.air) {
      // it is in the air: round the man in front, to where it comes down
      const T = (c.air.v + Math.sqrt(c.air.v ** 2 + 19.6 * c.air.z)) / 9.81, l = { x: c.ball.x + c.roll.x * T - c.p.x, y: c.ball.y + c.roll.y * T - c.p.y }, d = len(l) || 1, w = unit(l);
      let a = 0; for (const m of c.men) { const x = m.o.x - c.p.x, y = m.o.y - c.p.y, on = x * w.x + y * w.y, side = w.x * y - w.y * x; if (on > 0 && on < 3.4 && Math.abs(side) < 1.5) a = (side >= 0 ? -1 : 1) * Math.min(0.9, Math.atan2(1.7 - Math.abs(side), on)); }
      const go = turned(w, a), sp = Math.min(c.burst, d / (T + 0.22) + 0.3); toward(c.v, { x: go.x * sp, y: go.y * sp }, 26 * dt); c.head = unit(turned(c.head, ((angle(c.head, go) * Math.PI) / 180) * (1 - Math.exp(-dt * 12))));
      c.ask = c.turning = c.askT = 0; c.p.x = clamp(c.p.x + c.v.x * dt, 1, 67); c.p.y = clamp(c.p.y + c.v.y * dt, 1.6, 100); stepBall(c, dt); return;
    }
    // not his yet, too far ahead, or left behind him: he goes to it, slowing as he gets there, before he goes anywhere else
    const behind = (bx * c.v.x + by * c.v.y) / (speed || 1) < -0.1, get = !c.aiming && far > 0.55 && (!c.touches || far > C.reach + 0.05 || (behind && c.since > 0.15));
    if (get) {
      const l = Math.hypot(bx, by) || 1, near = Math.min(0.5, l * 0.5), k = 5, top = c.burstT > 0 ? c.burst : c.run, w = { x: c.roll.x + ((bx * (l - near)) / l) * k + want.x * 0.8, y: c.roll.y + ((by * (l - near)) / l) * k + want.y * 0.8 }, sp = len(w), m = Math.min(1, top / (sp || 1));
      toward(c.v, { x: w.x * m, y: w.y * m }, mix([20, 28], tech) * dt);
      const h = unit({ x: bx / l + want.x * 0.4, y: by / l + want.y * 0.4 + 1e-4 }); c.head = unit(turned(c.head, ((angle(c.head, h) * Math.PI) / 180) * (1 - Math.exp(-dt * 12)))); c.ask = 0; c.turning = 0; c.askT = 0; want = h;
      c.p.x += c.v.x * dt; c.p.y += c.v.y * dt; c.p.x = clamp(c.p.x, SIDES.x0 + 1, SIDES.x1 - 1); c.p.y = clamp(c.p.y, 1.6, 100);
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
  c.p.x = clamp(c.p.x, SIDES.x0 + 1, SIDES.x1 - 1); c.p.y = clamp(c.p.y, 1.6, 100);

  stepBall(c, dt);
}

function stepBall(c: Carry, dt: number): void {
  const C = CARRY, tech = c.tech / 100, M = c.move;
  const foot = c.p.x < CX - 4 ? -1 : c.p.x > CX + 4 ? 1 : Math.sign(c.foot) || 1;
  c.foot += (foot - c.foot) * (1 - Math.exp(-dt / 0.2)); c.since += dt;
  const b0 = { x: c.ball.x, y: c.ball.y };
  if (c.air) {
    // over his head: it comes down where it comes down
    const a = c.air; a.v -= 9.81 * dt; a.z += a.v * dt; c.ball.x += c.roll.x * dt; c.ball.y += c.roll.y * dt;
    if (a.z <= 0) { c.air = null; c.roll.x *= 0.75; c.roll.y *= 0.75; c.since = 9; }
  } else if (M || c.aiming) {
    if (M?.id === "rainbow" && M.t >= M.len * C.rainbowAt) {
      const e = (c.rng() - 0.5) * 0.35 * (1.25 - tech), d = turned(M.to, e), v = C.rainbow[1] * (0.95 + c.rng() * 0.15);
      c.air = { z: C.heel, v: C.rainbow[0] }; c.roll = { x: d.x * v, y: d.y * v }; return;
    }
    // in a trick, or with his leg going back for a kick, it stays by the boot that has it
    const back = M?.id === "rainbow" ? clamp((M.t / M.len - 0.2) / 0.5, 0, 1) : 0, lead = 0.62 + 0.03 * len(c.v) - back * 0.75, wide = 0.45 * c.foot, f = 1 - Math.exp(-dt / (M ? 0.06 : 0.12));
    c.ball.x += c.v.x * dt * (1 - f) + (c.p.x + c.head.x * lead - c.head.y * wide - c.ball.x) * f; c.ball.y += c.v.y * dt * (1 - f) + (c.p.y + c.head.y * lead + c.head.x * wide - c.ball.y) * f;
    if (dt > 0) { c.roll.x = (c.ball.x - b0.x) / dt; c.roll.y = (c.ball.y - b0.y) / dt; }
  } else {
    const sp = len(c.v), u = clamp(sp / 7.5, 0, 1), every = mix(C.step, u), dx = c.ball.x - c.p.x, dy = c.ball.y - c.p.y, d = Math.hypot(dx, dy);
    // a boot reaches it: in his stride, or sooner when he wants to be somewhere else
    const left = Math.max(0, every - c.since), gone = Math.hypot(dx + (c.roll.x - c.v.x) * left, dy + (c.roll.y - c.v.y) * left) > 1.15, sooner = Math.abs(c.ask) > 0.35 || gone ? 0.1 : every;
    if (d < C.reach && c.since >= sooner) {
      const T = every, w = clamp(c.turning, -C.spin, C.spin), most = Math.min(Math.abs(c.ask), (mix(C.grip, tech) / Math.max(sp, 1.6)) * T), th = Math.sign(c.ask) * Math.min(1.4, most), mid = turned(c.v, th * 0.5), end = turned(sp > 0.6 ? unit(c.v) : c.head, th);
      const miss = mix(C.heavy, tech) * (C.always + Math.min(2, Math.abs(c.ask) + Math.abs(w) * 0.12 + c.out)) * (sp / 6), e = c.rng(), s = c.rng() - 0.5;
      const lead = C.ahead + mix(C.perV, tech) * sp + e * e * miss * 2, wide = C.side * c.foot + s * miss;
      const to = { x: c.p.x + mid.x * T + end.x * lead - end.y * wide, y: c.p.y + mid.y * T + end.y * lead + end.x * wide }, gx = to.x - c.ball.x, gy = to.y - c.ball.y, g = Math.hypot(gx, gy) || 1e-6, v = Math.min(g / T + 0.5 * C.grass * T, Math.max(sp + 3, Math.abs(c.ask) > 0.35 ? 9 : 0));
      c.roll = { x: (gx / g) * v, y: (gy / g) * v }; c.since = 0; c.touches++; c.out = 0;
    }
    const v = len(c.roll), k = v > 1e-6 ? Math.max(0, v - C.grass * dt) / v : 0;
    c.roll.x *= k; c.roll.y *= k; c.ball.x += c.roll.x * dt; c.ball.y += c.roll.y * dt;
    // never through his legs: it runs off them
    const nx = c.ball.x - c.p.x, ny = c.ball.y - c.p.y, n = Math.hypot(nx, ny) || 1e-6; if (n < 0.34) { c.ball.x = c.p.x + (nx / n) * 0.34; c.ball.y = c.p.y + (ny / n) * 0.34; }
  }
  if (c.ball.x < SIDES.x0 + 0.4 || c.ball.x > SIDES.x1 - 0.4) { c.ball.x = clamp(c.ball.x, SIDES.x0 + 0.4, SIDES.x1 - 0.4); c.roll.x *= -0.2; }
  if (c.ball.y < 0.5) { c.ball.y = 0.5; c.roll.y = 0; }
}

/** No run lasts for ever (the 2 Jan playtest stood on the touchline for 40 s and nobody came): this long within this far of one spot (s, m), or this long in all (s). */
export const NOWHERE = { s: 3.5, m: 3, all: 20, pace: 6.5, take: 1.25 } as const;
function closeIn(c: Carry, from: Vec2[], dt: number): void {
  const k = c.stuck;
  if (c.aiming || c.air || Math.hypot(c.p.x - k.x, c.p.y - k.y) > NOWHERE.m) { k.x = c.p.x; k.y = c.p.y; k.t = 0; } else k.t += dt;
  if (c.aiming || c.air || (k.t < NOWHERE.s && c.t < NOWHERE.all)) return;
  let by = -1, near = Infinity;
  c.men.forEach((m, i) => { const d = Math.hypot(m.o.x - c.ball.x, m.o.y - c.ball.y); if (m.phase !== "down" && d < near) { near = d; by = i; } });
  if (by < 0) return;
  const m = c.men[by], to = unit({ x: c.ball.x - from[by].x, y: c.ball.y - from[by].y });
  toward(m.v, { x: to.x * NOWHERE.pace, y: to.y * NOWHERE.pace }, 20 * dt);
  m.o.x = from[by].x + m.v.x * dt; m.o.y = from[by].y + m.v.y * dt;
  if (Math.hypot(m.o.x - c.ball.x, m.o.y - c.ball.y) < NOWHERE.take) c.end = { by };
}

export function stepCarry(c: Carry, real: number): void {
  if (c.end) return;
  const C = CARRY;
  c.rate += ((c.aiming ? C.aimRate : 1) - c.rate) * Math.min(1, real / 0.05);
  const dt = real * c.rate;
  c.t += dt; c.coolT = Math.max(0, c.coolT - dt); c.bar = Math.min(1, c.bar + C.refill * dt);

  if (!c.live && (c.stick || c.aiming || c.did.length || c.t > C.patience)) { c.live = true; for (const m of c.men) m.wait = Math.max(m.wait, C.thenS); }

  // ── you ──
  c.sinceMove += dt;
  if (c.next) {
    const M = c.move; c.next.t -= dt;
    if (M && (M.id !== "rainbow" || M.t < M.len * 0.5) && M.t > (M.turn ? C.cutTurn : C.cutIn)) { c.move = null; c.since = 9; c.coolT = 0; }
    if (c.next.t <= 0 || c.aiming) c.next = null; else if (!c.move && c.coolT <= 0 && c.touches && !c.air && Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y) < C.reach) startMove(c, c.next.r, c.was[0].h);
  }
  c.was.push({ h: { ...c.head }, t: c.t }); while (c.was.length > 1 && c.t - c.was[0].t > 0.2) c.was.shift();
  stepYou(c, dt);

  // ── them ──
  if (c.move || c.burstT > C.burstS - 0.3 || Math.abs(angle(c.way, c.head)) > 28) { c.plain = 0; c.way = { ...c.head }; } else c.plain = Math.min(1, c.plain + dt / C.readS);
  const from = c.men.map((m) => ({ ...m.o }));
  stepMen(c, dt); if (c.end) return;
  closeIn(c, from, dt); if (c.end) return;
  stepKeeperRun(c, dt);
  if (!c.end && Math.hypot(c.keeper.x - c.ball.x, c.keeper.y - c.ball.y) < 0.95) c.end = { by: -1 };

  // ── your team-mates ──
  stepMates(c, dt);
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
  w.o.x = clamp(w.o.x + w.v.x * dt, SIDES.x0 + 1, SIDES.x1 - 1); w.o.y += w.v.y * dt;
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
