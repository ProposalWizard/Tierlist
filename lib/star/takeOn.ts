/**
 * TAKE HIM ON: one man, one dribble (RUL-3D-033, Harry, 28 Dec 2026: "we can completely overhaul dribbling highlights and
 * dribbling training").
 *
 * On /star-dribble-dev only until he has played it. It is not a new match: it is a run of the match's own
 * (firstPersonDribble.ts FpRunState, stepped and drawn by CanvasMatch), with these rules in place of the waves'.
 *
 * You run at him with the thumb. He stands off, between you and where you want to go, and every so often his body tells
 * you something:
 *   leans    his weight goes to one side            flick to the OTHER side: past him
 *   dives    he steps in for the ball                flick BACK: it is gone, and so is he
 *   sits     back on his heels, flat-footed          flick FORWARD: knock it past him and run
 * The right one while it shows: past him. The right one just after: he gets a touch, and you fight for it. The wrong one:
 * he has it. No flick at all is safe for a lean or a sit (he gets his balance back); a dive has to be answered or walked
 * away from. Push hard one way and he leans that way more often: that is how you set him up.
 * Hold still with him close: you put your body in the way. He can't reach it, he gets tight, and then he has to lean.
 *
 * Your dribbling makes what he shows last longer and wins you the fights; your pace gets you to a ball knocked past him.
 * Nothing else is rolled: right and in time always beats him.
 *
 * Pure. Test: tests/star/takeOn.mts. How often each kind of player gets past: scripts/take-on-measure.mts.
 */
import { CX } from "./pitch";
import { newRun, type FpDefender, type FpIdentity, type FpRunState, type RunPhase } from "./firstPersonDribble";
import type { ScenarioKind } from "./canvasEngine";
import type { SoldId } from "./skillMoves";

export type TellKind = "lean" | "dive" | "sit";
/** Where the flick went on the screen: up the pitch, down it, or to a side. */
export type TakeOnFlick = { kind: "side"; dir: 1 | -1 } | { kind: "back" } | { kind: "on" };
export type TakeOnReason = "box" | "byline" | "press";

export const TAKE_ON = {
  /** What he shows lasts this long (s), against the weakest and the best defender; and this much longer for a weak and the best dribbler. */
  tell: [0.56, 0.235] as const, tellK: [0.76, 1.55] as const,
  /** The right flick is still a touch-and-fight for this long after (s). */
  late: 0.2,
  /**
   * He stands this far off you (m) and this far across, on the goal side: he shows you the outside, as defenders do, and from
   * behind you your own body does not hide him. No nearer than `tight`; he starts to show you things inside `range`.
   */
  off: 3.0, side: 1.15, tight: 1.0, range: 5.2,
  /** Between one thing and the next (s). */
  wait: [0.8, 1.5] as const,
  /** Backing off, and across (m/s), against the weakest and the best: the feet alone never get you round him. */
  back: [4.4, 5.4] as const, across: [3.3, 4.6] as const,
  /** Walk into him this near (m) and he takes it. */
  walkInto: 1.1,
  /** A dive: how fast he comes (m/s), and how near he has to get to win it (m). */
  diveV: 7.4, diveWins: 1.3,
  /** How long a move takes (s), how far it goes across (m), and your pace out of it (a share of your run). */
  // (`side` and `back` go at the pace of the skill clips' own feet, skills.glb, so the man you see is where the run has you)
  move: { side: { s: 0.46, x: 2.5, y: [2.3, 3.6] as const }, back: { s: 0.52, x: 3.3 }, on: { s: 0.55, x: 1.0, k: 1.35 } },
  /** Knocked past him: the ball is this far on (m) at most, and you are on it again after this long (s). */
  knock: 1.9, knockS: 1.5,
  /** The fight: how long (s), and the chance you come out with it, even against an even man. */
  fight: 0.4, fightEven: 0.5,
  /** He brings you down in a fight this often; diving in and missing, this often. */
  foulFight: 0.18, foulDive: 0.1,
  /** Your body in the way: no longer than this (s) before he pokes it away. */
  shield: [1.4, 2.4] as const,
  /** Knocked past him, slower than this share of his pace, he gets back at it. */
  race: 0.94,
  /** You have this long (s) before help arrives. */
  time: 9.5,
} as const;

interface Reason { id: TakeOnReason; line: string; /** Where you pick it up, where he waits, the line past him, and how much room across (m either side). */ you: [number, number]; him: [number, number]; to: number; room: number; ends: ScenarioKind[] }
/** Why you take him on, and what you get for it. Mirrored to the other side half the time. */
export const REASONS: Record<TakeOnReason, Reason> = {
  box: { id: "box", line: "Get into the box", you: [CX - 7, 35], him: [CX - 5.5, 25], to: 14.5, room: 7, ends: ["one_on_one", "tight_angle"] },
  byline: { id: "byline", line: "Get to the byline", you: [CX + 22, 29.5], him: [CX + 21, 19.5], to: 8.5, room: 6, ends: ["cutback", "byline_cross"] },
  press: { id: "press", line: "Get away from him", you: [CX + 4, 51], him: [CX + 3, 41], to: 30.5, room: 8, ends: ["through_ball", "long_range"] },
};

export interface TakeOnState {
  reason: Reason;
  step: (s: FpRunState, dt: number) => RunPhase;
  flick: (s: FpRunState, f: TakeOnFlick) => boolean;
  /** Your body between him and the ball (true while you hold). */
  hold: boolean; holdT: number;
  vx: number; vy: number;
  tell: { kind: TellKind; dir: 1 | -1; t: number; len: number } | null;
  wait: number;
  /** Your move, being played. `won` false: he has read it. */
  move: { f: TakeOnFlick; dir: 1 | -1; t: number; x0: number; y0: number; how: "past" | "fight" | "read" } | null;
  fightT: number | null;
  /** How he was beaten, for the picture. */
  sold: { id: SoldId; dir: 1 | -1 } | null;
  /** Every flick, and what it was. */
  tries: { f: TakeOnFlick["kind"]; tell: TellKind | null; how: "past" | "late" | "wrong" | "safe" }[];
  shown: number;
  /** The side of you he stands on (+1 to a higher x): between you and the goal. */
  stands: 1 | -1;
  /** Seconds since he was beaten (null: not yet). */
  past: number | null;
  /** He is going in for the ball (his tackle is on). */
  tackles: boolean;
  /** Seconds since you knocked it past him (null: you have not). */
  knocked: number | null;
  /** Lost: seconds since, the way he goes with it, and the ball at his feet. */
  gone: { t: number; dir: 1 | -1; ball: { x: number; y: number }; from: { x: number; y: number } } | null;
  tech: number; pace: number; q: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (r: readonly [number, number], t: number) => r[0] + (r[1] - r[0]) * clamp(t, 0, 1);
const smooth = (t: number) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

/** How long he shows it (s): a better man less (the best ones much less), a better dribbler longer. */
export const tellLen = (tech: number, q: number) => mix(TAKE_ON.tell, Math.pow(q, 2.2)) * mix(TAKE_ON.tellK, Math.pow(tech / 100, 1.7));
/** The chance you come out of a fight with the ball. */
export const fightChance = (tech: number, q: number) => clamp(TAKE_ON.fightEven + (tech / 100 - q) * 0.6, 0.12, 0.88);

/** The flick that beats what he shows. */
export function answerTo(t: { kind: TellKind; dir: 1 | -1 }): TakeOnFlick {
  return t.kind === "lean" ? { kind: "side", dir: -t.dir as 1 | -1 } : t.kind === "dive" ? { kind: "back" } : { kind: "on" };
}
const same = (a: TakeOnFlick, b: TakeOnFlick) => a.kind === b.kind && (a.kind !== "side" || a.dir === (b as { dir: number }).dir);

const say = (s: FpRunState, text: string, tone: "good" | "bad" | "info") => { (s.events ??= []).push({ t: s.elapsed, text, tone }); };

export function newTakeOn(o: { technique: number; pace: number; opp: number; reason?: TakeOnReason; roster?: FpIdentity[]; rng: () => number }): FpRunState {
  const { rng } = o, ids = Object.keys(REASONS) as TakeOnReason[];
  const reason = REASONS[o.reason ?? ids[Math.floor(rng() * ids.length)]], flip = rng() < 0.5 ? -1 : 1;
  const s = newRun({ pace: o.pace, oppStrength: o.opp, waveSizes: [1], roster: o.roster, rng });
  const at = ([x, y]: [number, number]) => ({ x: CX + (x - CX) * flip, y });
  const you = at(reason.you), him = at(reason.him), d = s.defenders[0];
  Object.assign(s, { x: you.x, y: you.y, laneTarget: you.x, startY: you.y, clearY: reason.to, minX: Math.max(1.5, you.x - reason.room), maxX: Math.min(66.5, you.x + reason.room) });
  Object.assign(d, { x: him.x, y: him.y, read: him.x });
  s.stick = { x: 0, y: 0 }; s.fwd = 0; s.events = [];
  s.takeOn = {
    reason, step, flick, hold: false, holdT: 0, vx: 0, vy: 0, tell: null, wait: 1.8 + rng() * 1.5, move: null, fightT: null, sold: null, tries: [], shown: 0, past: null, tackles: false, knocked: null, gone: null, stands: you.x > CX ? -1 : 1,
    tech: clamp(o.technique, 0, 100), pace: clamp(o.pace, 0, 100), q: clamp((d.who?.defending ?? o.opp) / 100, 0, 1),
  };
  return s;
}

function flick(s: FpRunState, f: TakeOnFlick): boolean {
  const k = s.takeOn!, d = s.defenders[0];
  if (s.phase !== "running" || k.move || k.fightT !== null || d.phase === "beaten") return false;
  const gap = Math.hypot(s.x - d.x, s.y - d.y), T = k.tell;
  if (gap > TAKE_ON.range + 0.6) return false; // nobody to beat yet: nothing spent
  const dir: 1 | -1 = f.kind === "side" ? f.dir : T?.kind === "lean" ? (-T.dir as 1 | -1) : s.x >= d.x ? 1 : -1;
  const right = !!T && same(f, answerTo(T));
  let how: "past" | "fight" | "read";
  if (right) how = T!.t <= T!.len ? "past" : "fight";
  // the ball pulled back from a man who is not diving in gives nothing away: you have made yourself a yard
  else how = "read";
  k.tries.push({ f: f.kind, tell: T?.kind ?? null, how: how === "past" ? "past" : how === "fight" ? "late" : f.kind === "back" ? "safe" : "wrong" });
  k.move = { f, dir, t: 0, x0: s.x, y0: s.y, how };
  if (f.kind === "on" && how !== "read") k.knocked = 0;
  k.hold = false; k.holdT = 0;
  if (how === "past") {
    k.sold = { id: T!.kind === "dive" ? "slides" : T!.kind === "lean" ? "buys" : "reaches", dir: T!.kind === "lean" ? T!.dir : -dir as 1 | -1 };
    say(s, f.kind === "back" ? "He dives in, and it's gone" : f.kind === "on" ? "Knocks it past him" : "Sends him the wrong way", "good");
  } else if (how === "fight") say(s, "Late: he gets a touch", "info");
  else if (f.kind === "back") say(s, "Pulls it back", "info");
  else say(s, T ? "Wrong way" : "Too early: he's set", "bad");
  return true;
}

const lose = (s: FpRunState, text: string) => { s.defenders[0].phase = "won"; s.phase = "lost"; s.lostTo = 0; say(s, text, "bad"); return s.phase; };
const brought = (s: FpRunState) => { const d = s.defenders[0]; d.phase = "beaten"; d.fouled = true; s.phase = "fouled"; s.fouledBy = 0; say(s, "Brought down: free kick", "good"); return s.phase; };
const beat = (s: FpRunState) => { const d = s.defenders[0]; d.phase = "beaten"; s.takeOn!.tackles = false; s.takeOn!.past = 0; s.takeOn!.tell = null; };

/** What he shows next. Running hard one way drags him that way; tight to you he can only lean. */
function nextTell(s: FpRunState): NonNullable<TakeOnState["tell"]> {
  const k = s.takeOn!, r = s.rng(), side = s.rng(), push = clamp(k.vx / 3, -1, 1);
  const dir: 1 | -1 = side < 0.5 + 0.35 * push ? 1 : -1;
  const kind: TellKind = k.hold ? "lean" : r < 0.5 + 0.15 * Math.abs(push) ? "lean" : r < 0.8 ? "dive" : "sit";
  return { kind, dir, t: 0, len: tellLen(k.tech, k.q) * (k.hold ? 0.85 : 1) };
}

function step(s: FpRunState, dt: number): RunPhase {
  if (s.phase !== "running") return s.phase;
  const k = s.takeOn!, d = s.defenders[0], P = TAKE_ON, st = s.stick!, run = s.speed;
  s.elapsed += dt;
  const live = d.phase !== "beaten", gx = s.x - d.x, gy = s.y - d.y, gap = Math.hypot(gx, gy);
  s.activeRound = live ? 0 : -1;

  // ── you ──
  const mag = Math.min(1, Math.hypot(st.x, st.y)), M = k.move, was = { x: s.x, y: s.y };
  k.holdT = k.hold && live && gap < P.range ? k.holdT + dt : 0;
  if (M) {
    M.t += dt;
    const spec = P.move[M.f.kind], u = clamp(M.t / spec.s, 0, 1);
    if (M.f.kind === "back") {
      // the sole on it, back, and out the other side of him (or, if he never came, only back)
      const past = M.how !== "read";
      k.vx = past ? M.dir * P.move.back.x * smooth((u - 0.4) / 0.5) : 0; k.vy = past ? 0.9 * (1 - smooth(u / 0.5)) - 0.6 * smooth((u - 0.6) / 0.4) : 2.2 * smooth(u / 0.3);
    } else if (M.f.kind === "side") {
      const w = M.how === "read" ? 0.7 : 1; // straight into him: he checks
      k.vx = M.dir * P.move.side.x * smooth(u / 0.7) * w; k.vy = -mix(P.move.side.y, u) * w;
    } else {
      const w = M.how === "read" ? 0.7 : 1;
      k.vx = M.dir * P.move.on.x * w * (6 * u * (1 - u)) / spec.s; k.vy = -run * P.move.on.k * w;
    }
    if (u >= 1) {
      k.move = null;
      if (M.how === "past") {
        beat(s);
        if (M.f.kind === "on" && run * (0.9 + 0.2 * k.pace / 100) < 6.9 * (0.9 + 0.2 * k.q) * P.race) { d.phase = "closing"; k.past = null; k.fightT = 0; say(s, "He gets back at you", "info"); }
        else if (M.f.kind === "back" && s.rng() < P.foulDive) return brought(s);
      } else if (M.how === "fight") k.fightT = 0;
      else if (M.f.kind !== "back") return lose(s, "He has it");
    }
  } else if (k.fightT !== null) {
    k.fightT += dt; k.vx *= Math.exp(-6 * dt); k.vy = -1.4;
    if (k.fightT >= P.fight) {
      k.fightT = null;
      const r = s.rng();
      if (r < P.foulFight) return brought(s);
      if (s.rng() >= fightChance(k.tech, k.q)) return lose(s, "He comes away with it");
      k.sold = { id: "reaches", dir: gx >= 0 ? -1 : 1 }; beat(s); say(s, "You come out with it", "good");
    }
  } else {
    // past him it runs on by itself: help is coming
    const want = k.past !== null ? { x: st.x * run * 0.55, y: -run * Math.max(0.94, 0.94 + 0.1 * -Math.min(0, -mag)) }
      : k.holdT > 0 ? { x: 0, y: 0 } : { x: st.x * run * 0.8, y: -st.y * run * (st.y < 0 ? 0.5 : 0.86) };
    const a = (k.past !== null ? 9 : 13) * dt, ax = want.x - k.vx, ay = want.y - k.vy, l = Math.hypot(ax, ay), c = l > a ? a / l : 1;
    k.vx += ax * c; k.vy += ay * c;
  }
  s.x = clamp(s.x + k.vx * dt, s.minX, s.maxX); s.y = Math.min(s.startY + 2, s.y + k.vy * dt);
  s.fwd = -k.vy; s.laneTarget = s.x;
  if (k.knocked !== null && (k.knocked += dt) > P.knockS) k.knocked = null;
  s.stride += Math.hypot(s.x - was.x, s.y - was.y);

  // ── him ──
  if (live && k.past === null && !(M && M.how === "past")) {
    const T = k.tell, tight = k.holdT > 0;
    if (!T && !M && k.fightT === null && gap < P.range) {
      k.wait -= dt * (tight ? 2.5 : 1); // up against your back he can't wait for long
      if (k.wait <= 0) { k.tell = nextTell(s); k.shown++; }
    }
    if (T) {
      T.t += dt;
      if (T.t > T.len + P.late) { k.tell = null; k.wait = mix(P.wait, s.rng()); }
    }
    const going = T?.kind === "dive" && T.t > T.len * 0.75;
    const reads = !!M && M.how === "read" && M.f.kind !== "back"; // he has seen it coming: across, and in
    k.tackles = k.tackles || (reads && M!.t > P.move[M!.f.kind].s - 0.3) || k.fightT !== null || (going && gap < 1.9);
    let vx = 0, vy = 0;
    if (going && !M) {
      // straight at the ball; step away from him and he is left short of it
      const L = Math.max(0.01, gap); vx = gx / L * P.diveV; vy = gy / L * P.diveV;
      if (gap < P.diveWins) return lose(s, "He nicks it off you");
    } else {
      const off = tight ? P.tight : P.off, wantX = s.x + k.stands * (tight ? 0.35 : P.side);
      const shift = T?.kind === "lean" ? 0.25 : T?.kind === "sit" ? 0.3 : 1; // caught on the wrong foot he can't get across
      const ac = mix(P.across, k.q) * shift, bk = mix(P.back, k.q) * (T?.kind === "sit" ? 0.5 : 1);
      vx = clamp((wantX - d.x) * 6, -ac, ac);
      if (T?.kind === "lean") vx += T.dir * 0.7;
      const err = s.y - off - d.y; // he stands goal side of you
      vy = clamp(err * 5, -bk, gap < P.range + 1 ? 3 : 4.5);
    }
    if (reads) { const left = Math.max(0.06, P.move[M!.f.kind].s - M!.t), L = Math.max(1, Math.hypot(s.x + k.stands * 0.65 - d.x, s.y - 1.3 - d.y) / left / 7.5); vx = (s.x + k.stands * 0.65 - d.x) / left / L; vy = (s.y - 1.3 - d.y) / left / L; }
    if (k.fightT !== null) { vx = (gx + k.stands * 0.6) * 4; vy = (s.y - 1.3 - d.y) * 6; }
    d.x += vx * dt; d.y = Math.max(1, d.y + vy * dt);
    d.phase = T ? "telegraph" : gap < P.range + 1 ? "jockey" : "closing";
    if (!M && k.fightT === null && Math.hypot(s.x - d.x, s.y - d.y) < P.walkInto && !tight) return lose(s, "You run it into him");
    if (k.holdT > mix(P.shield, k.tech / 100)) return lose(s, "He pokes it away");
  }
  if (k.past !== null) k.past += dt;

  if (k.past !== null && s.y <= s.clearY) { s.phase = "clear"; return s.phase; }
  if (s.elapsed > P.time) { s.phase = "lost"; s.lostTo = null; say(s, "Too slow: help has arrived", "bad"); return s.phase; }
  return "running";
}

/**
 * The beat after it (the match has made up its mind; this is only where everybody goes while it plays): he comes away with the
 * ball, or you run on with it. `ball` is where it was drawn as it was lost.
 */
/** The ball he has just won off you: how long ago, which way he takes it, where it is and where it was. */
export type Taken = { t: number; dir: 1 | -1; ball: { x: number; y: number }; from: { x: number; y: number } };
export const taken = (you: { x: number; y: number }, d: { x: number; y: number }, ball: { x: number; y: number }, stands: 1 | -1 = 1): Taken =>
  ({ t: 0, dir: Math.abs(d.x - you.x) > 0.15 ? (d.x > you.x ? 1 : -1) : stands, ball: { ...ball }, from: { ...ball } });
/** He has won it: a step on to it, then round you and away with it. Picture only: the run is over and counted. */
export function carriesOff(g: Taken, d: { x: number; y: number }, dt: number) {
  g.t += dt;
  const v = 4.6 * smooth((g.t - 0.2) / 0.5), a = smooth((g.t - 0.25) / 0.6) * 1.2, ux = g.dir * Math.cos(a), uy = Math.sin(a);
  d.x += ux * v * dt; d.y += uy * v * dt;
  const e = smooth(g.t / 0.24), at = { x: d.x + ux * 0.62, y: d.y + (v > 0.3 ? uy * 0.62 : 0.3) };
  g.ball = { x: g.from.x + (at.x - g.from.x) * e, y: g.from.y + (at.y - g.from.y) * e };
}
export function takeOnAfter(s: FpRunState, dt: number, ball: { x: number; y: number }) {
  const k = s.takeOn!, d = s.defenders[0];
  if (s.phase === "lost" && s.lostTo !== null) {
    carriesOff((k.gone ??= taken(s, d, ball, k.stands)), d, dt);
  } else if (s.phase === "clear") {
    k.vx *= Math.exp(-2 * dt); k.vy *= Math.exp(-0.7 * dt);
    s.x += k.vx * dt; s.y = Math.max(2, s.y + k.vy * dt); s.fwd = -k.vy; s.stride += Math.hypot(k.vx, k.vy) * dt;
    if (k.knocked !== null) k.knocked += dt;
  }
}
/**
 * The match's own run, won: he runs on with it, easing off, while the match says so (picture only: the run is over and counted).
 * `v` is his pace as it ended (m/s), slowed here. Until 30 Dec 2026 he stopped dead on the line.
 */
export function runsOn(s: FpRunState, v: { x: number; y: number }, dt: number) {
  const k = Math.exp(-2.6 * dt);
  v.x *= k; v.y *= k;
  const y = Math.max(Math.min(5.5, s.y), s.y + v.y * dt);
  s.stride += Math.abs(y - s.y);
  s.x += v.x * dt; s.y = y;
}
/** How much further on the ball is than at your feet (m): knocked past him, and run on to. */
export const knockedOn = (s: FpRunState): number => { const t = s.takeOn?.knocked; if (t == null || t >= TAKE_ON.knockS) return 0; const u = t / TAKE_ON.knockS; return TAKE_ON.knock * 4 * u * (1 - u); };
/** Your body in the way: side on to him, facing out, the ball at your far foot. `face`: a point you turn to. */
export function shielding(s: FpRunState): { face: { x: number; y: number }; ball: { x: number; y: number }; k: number } | null {
  const k = s.takeOn!, d = s.defenders[0];
  if (k.holdT <= 0) return null;
  const L = Math.max(0.01, Math.hypot(s.x - d.x, s.y - d.y)), ax = (s.x - d.x) / L, ay = (s.y - d.y) / L; // away from him
  const o = -k.stands, fx = o * ay * 0.94 + ax * 0.34, fy = -o * ax * 0.94 + ay * 0.34; // side on, a little further round than square
  return { face: { x: s.x + fx * 5, y: s.y + fy * 5 }, ball: { x: s.x + ax * 0.36 + fx * 0.4, y: s.y + ay * 0.36 + fy * 0.4 }, k: smooth(k.holdT / 0.25) };
}

/** What the run earned: the chance you play next, from where you got to. */
export function takeOnChance(s: FpRunState): { kind: ScenarioKind; pos: { x: number; y: number }; ambition: number } {
  const e = s.takeOn!.reason.ends;
  return { kind: e[Math.floor(s.rng() * e.length)], pos: { x: s.x, y: s.y }, ambition: 1 };
}

/** How the 3D match shows him: what his body is telling you, how you sold him, or his tackle. `at` in seconds. */
export function takeOnMan(s: FpRunState, i: number, d: FpDefender, at: number): object | null {
  const k = s.takeOn!;
  if (k.sold && (d.phase === "beaten" || k.move?.how === "past")) return { skill: { id: k.sold.id, dir: k.sold.dir, n: 1 + i, free: d.phase === "beaten", chase: 2.2 } };
  if (d.phase === "won" || k.tackles) return { act: { kind: "block" as const, start: at } };
  // (square to you until he shows you something: side on, you cannot tell which way he is leaning)
  if (!k.tell && d.phase === "jockey") return { tell: { kind: "sit" as const, dir: 1 as const, k: 0 } };
  return k.tell && !k.move ? { tell: { kind: k.tell.kind, dir: k.tell.dir, k: smooth(k.tell.t / Math.min(0.22, k.tell.len * 0.5)) } } : null;
}
