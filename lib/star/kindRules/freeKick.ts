/**
 * The free-kick ruleset — see ./index.ts for how rules plug into the match.
 *
 * Harry, 26 Sep 2026, from real Premier League numbers: direct free kicks
 * that go in were 3.9% in 2023/24 (11 of 283), the lowest on record; the best
 * specialists sit at 12-15% (Ward-Prowse 17/137, Mata 9/60); the median shot
 * is taken 27.6 m out. Laws: the wall stands 9.15 m from the ball; a central
 * 20-25 m free kick gets a wall of four to six; the keeper stays on his line.
 *
 * ── What was wrong (measured, tests/star/freeKickRules.mts) ──
 *
 * The keeper stood still for the whole flight, wherever he happened to be
 * standing (a random ±1.25 m, on the wall's side as often as not), so any
 * ball that got past the wall and more than his arm's length from him went in.
 * A sensible taker — one who picks over, round or under the wall and then
 * misses his intended line by a realistic amount — scored about three in four.
 *
 * ── The rules ──
 *
 *  1. Where it is taken: 18-30 m from the goal, within 8 m of the centre
 *     (central to slightly wide; a wider one becoming a cross is LATER).
 *  2. The wall: 9.15 m from the ball, facing it. Its end man lines up just
 *     outside the NEAR post (the post on the ball's side) and the rest build
 *     inward from him. Size by angle: 4-5 men central, 3-4 half-angled,
 *     2-3 at an angle.
 *  3. The keeper: on his line (0.4 m, the engine's goal line), cheated
 *     toward the FAR post — the half of the goal the wall does not cover.
 *  4. At the strike: most walls jump; about one in seven is told to stay
 *     down (which is what makes going under it a gamble, not a free goal).
 *  5. In flight: the keeper cannot see the ball through his wall. Once it has
 *     passed the wall he reacts after a beat and shuffles across on the line
 *     it is travelling — so pace, a late curl and the far corners beat him,
 *     and a ball he has time to read does not.
 *
 * Everything is ADDED: people are moved and the keeper's public fields
 * (x/startX/targetX/adjusting) are set; canvasEngine.ts is not touched.
 */
import type { KindRule, StrikeDecision } from "./index";
import type { Ball, Scenario } from "../canvasEngine";
import { CX, GOAL_W, POST_L, POST_R, ARC_R } from "../pitch";
import { topCornerReach } from "../keeperBrain";
import { startLeaf, stepLeaf, type LeafState } from "../leafFlight";

/** The Leaf's run-up id (runupStyles.ts LEAF_RUNUP), kept here as a plain
 *  string so the rule set does not import the run-up module. */
const LEAF_RUNUP = "fk_leaf";

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** Every dial in one place. */
export const FREE_KICK = {
  /** Rule 1 — metres from the goal centre, and from the centre line. */
  minDist: 18,
  maxDist: 30,
  maxLateral: 8,
  /** Rule 2 — the wall. */
  wallGap: ARC_R,            // 9.15 m, the law
  wallSpacing: 1.0,          // shoulder to shoulder, still reads as separate men
  postManOutside: 0.45,      // the end man stands this far outside the near-post line
  /** Rule 3 — the keeper's cheat toward the far post, metres off centre. */
  keeperCheat: [0.35, 0.95] as [number, number],
  /** …and on his line: the engine's goal-line depth (makeKeeper, penalty.ts). */
  keeperLineY: 0.4,
  /** Rule 4 — chance the whole wall stays down instead of jumping. */
  wallStaysDown: 0.15,
  /** Rule 5 — the keeper's read once he can see it. */
  reactS: [0.14, 0.26] as [number, number],   // seconds from seeing it to moving
  reactPerPoint: 0.0025,                       // quicker per keeper point above 62
  readLagS: 0.08,                              // he reads where it WAS, a beat ago
  sightedPast: 0.4,                            // metres beyond the wall line before he sees it
  dive: true,                                  // across at the engine's dive speed, not a shuffle
  /** Rule 6 — the top-corner reach cut (keeperBrain.ts topCornerReach). Off
   *  for the match's own free kicks: measured, it doubled an ordinary taker's
   *  rate (9 % → 19 %, real PL 3.9 %). On for a drill's own (FREE_KICK_DRILL). */
  topCorner: false,
  /**
   * THE TOP CORNER (Leo, 1 Nov 2026: "a full power top corner free kick
   * should be almost unsaveable … it's currently saved every time"). Measured
   * before: a 99/99 taker's kicks into the very top corner beat a 92-rated
   * keeper 11% of the time (scripts/fk/cornerFk.mts). A ball heading into
   * the very corner of the goal (within cornerEdge of a post, above
   * cornerZ) is the hardest he faces: dipping late over his wall, he falls
   * short of where it is going (cornerShortM) and reaches less of it
   * (cornerCut), in full right in the corner and fading out toward the middle
   * and down the post. Ordinary kicks are untouched.
   */
  corner: true,
  cornerEdge: [0.35, 1.2] as [number, number],   // metres inside the post: full → none
  cornerZ: [1.9, 1.35] as [number, number],      // metres high at the line: full → none
  cornerShortM: 1.0,   // he falls this far short of where it is going (in full right in the corner)
  cornerCut: 0.8,      // …and reaches this much less of it
};

/**
 * A FREE KICK THE MATCH'S RULES DID NOT SET UP — the trial's and training's
 * own free-kick pictures (TrialFreeKicks.tsx builds its own wall and keeper,
 * and never goes through setupFreeKick). Leo, 5 Oct 2026: in the trial the
 * "goalies [are] far too good in free kicks". The match's own free kicks
 * are pinned to real Premier League numbers (tests/star/freeKickRules.mts)
 * and stay exactly as they are; a drill's keeper, rated up to 95+ by the
 * trial's ladder, reacted in 0.08 s once he saw it and read it near perfectly.
 * Here he is a beat slower to see it, to move and to read it, his rating buys
 * less of that, and the top corner is beyond him (Rule 6).
 * Measured in tests/star/keeperHuman.mts.
 */
export const FREE_KICK_DRILL = {
  reactS: [0.26, 0.40] as [number, number],
  reactPerPoint: 0.0012,
  readLagS: 0.15,
  sightedPast: 1.5,
  /**
   * HOW FAR ACROSS HE GETS, in metres, at a rating of 62 and of 96 (25 Dec 2026). He leaves as late as that takes,
   * counted back from when the ball arrives. Before this he left a beat after he saw it, whatever the ball was doing:
   * when Power 40 became a slower kick (26 Oct 2026, strikePower.ts) he had time to reach every corner, and training's
   * levels 2 to 30 could not be passed at all (0 of about 230 kicks on target went in, at every one). Now the level
   * decides how much of the goal is open, never the speed of your kick.
   */
  across: [0.4, 0.7] as [number, number],
  /** ...and how much of his full stretch he uses, by the same rating. */
  reach: [0.72, 0.86] as [number, number],
  acrossRating: [62, 96] as [number, number],
  /** The engine's own dive speed (canvasEngine.ts KEEPER_DIVE_SPEED). */
  diveMs: 5.4,
  topCorner: true,
  corner: false,
  cornerEdge: [0.25, 1.0] as [number, number],
  cornerZ: [1.95, 1.45] as [number, number],
  cornerShortM: 0,
  cornerCut: 0,
};

/**
 * How "top corner" a ball is, 0..1, from where it will cross the goal line
 * (a straight-line read of its path now, gravity in): 1 right in the corner,
 * 0 in the middle, low, or outside the posts.
 */
export function cornerness(ball: Ball, P: { cornerEdge: [number, number]; cornerZ: [number, number] } = FREE_KICK): number {
  if (!(ball.vel.y < -0.5) || ball.pos.y <= 0) return 0;
  const t = ball.pos.y / -ball.vel.y;
  const x = ball.pos.x + ball.vel.x * t;
  const z = ball.z + ball.vz * t - 4.9 * t * t;
  if (x <= POST_L || x >= POST_R || z >= 2.44 || z <= 0) return 0;
  const edge = Math.min(x - POST_L, POST_R - x);
  const e = clamp((P.cornerEdge[1] - edge) / (P.cornerEdge[1] - P.cornerEdge[0]), 0, 1);
  const h = clamp((z - P.cornerZ[1]) / (P.cornerZ[0] - P.cornerZ[1]), 0, 1);
  return e * h;
}

/** Every free kick setupFreeKick has set up (the match's own). */
const ruled = new WeakSet<Scenario>();
/** Was this free kick set up by the match's own rules? */
export function isMatchFreeKick(sc: Scenario): boolean { return ruled.has(sc); }
/**
 * THE TRIAL'S AND TRAINING'S FREE KICKS, MARKED (Leo, 1 Nov 2026: test pages
 * must play like the real game; the trial and training keep their easier
 * keeper on purpose). Only a picture marked here gets FREE_KICK_DRILL; every
 * other free kick, a test page's own picture included, gets the match's
 * keeper and rules. (Before: anything not set up by the match was a drill,
 * so Real shots, Real goals/moments, sim90, goal clips and the gallery's
 * base cells played the easier keeper without the 1 Nov top-corner rule.)
 */
const drills = new WeakSet<Scenario>();
export function markDrillFreeKick(sc: Scenario): Scenario { drills.add(sc); return sc; }
export function isDrillFreeKick(sc: Scenario): boolean { return drills.has(sc) && !ruled.has(sc); }

/** Wall size for how far off centre the kick is (degrees off the goal's axis). */
export function wallSizeFor(angleDeg: number, draw: number): number {
  if (angleDeg < 10) return draw < 0.55 ? 5 : 4;
  if (angleDeg < 18) return draw < 0.5 ? 4 : 3;
  return draw < 0.5 ? 3 : 2;
}

export interface FreeKickSetup { side: number; wall: number; moved: boolean }

/**
 * Rules 1-3. `appliedAuthored`: a hand-drawn free kick keeps the drawn ball
 * spot (only pulled into the legal range); a procedural one gets its distance
 * redrawn across the full real range.
 */
export function setupFreeKick(sc: Scenario, rng: () => number, appliedAuthored = false): FreeKickSetup {
  const F = FREE_KICK;
  // The wall is whoever the builder or drawing stood near the ball; a marker
  // drawn elsewhere (a man on the edge of the box) is left where he is.
  // Read before the ball moves.
  const holders = sc.defenders.filter((d) => Math.hypot(d.x - sc.ball.x, d.y - sc.ball.y) < 12.5);
  // ── Rule 1: where ──
  let moved = false;
  {
    const b = sc.ball;
    let lat = clamp(b.x - CX, -F.maxLateral, F.maxLateral);
    let dist = Math.hypot(lat, b.y);
    if (!appliedAuthored) {
      // Real distances run 18-30 m with the middle of them around 24-28 m:
      // the mean of two draws leans toward the middle without a hard peak.
      dist = F.minDist + ((rng() + rng()) / 2) * (F.maxDist - F.minDist);
    }
    dist = clamp(dist, F.minDist, F.maxDist);
    lat = clamp(lat, -Math.min(F.maxLateral, dist - 1), Math.min(F.maxLateral, dist - 1));
    const depth = Math.sqrt(Math.max(1, dist * dist - lat * lat));
    // Keep it inside the frame the scenario was built with.
    const vp = sc.viewport;
    const yMax = vp ? vp.y2 - 3.5 : depth;
    const ny = Math.min(depth, yMax);
    const nx = CX + lat;
    if (Math.abs(nx - b.x) > 1e-6 || Math.abs(ny - b.y) > 1e-6) {
      const dx = nx - b.x, dy = ny - b.y;
      sc.player = { x: sc.player.x + dx, y: sc.player.y + dy };
      sc.ball = { x: nx, y: ny };
      moved = true;
    }
  }
  const b = sc.ball;

  // ── Rule 2: the wall ──
  const lat = b.x - CX;
  const side = Math.abs(lat) < 1 ? (rng() < 0.5 ? -1 : 1) : Math.sign(lat);
  const angle = (Math.atan2(Math.abs(lat), b.y) * 180) / Math.PI;
  const n = wallSizeFor(angle, rng());
  const nearPost = { x: CX + side * (GOAL_W / 2), y: 0 };
  const u = norm({ x: nearPost.x - b.x, y: nearPost.y - b.y });
  // Across the kick, pointing from the near post toward the goal's middle.
  let across = { x: -u.y, y: u.x };
  if (across.x * -side < 0) across = { x: -across.x, y: -across.y };
  const anchor = {
    x: b.x + u.x * F.wallGap - across.x * F.postManOutside,
    y: b.y + u.y * F.wallGap - across.y * F.postManOutside,
  };
  const wall: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    let p = { x: anchor.x + across.x * F.wallSpacing * i, y: anchor.y + across.y * F.wallSpacing * i };
    // Never closer than the law allows.
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < F.wallGap) p = { x: b.x + ((p.x - b.x) / d) * F.wallGap, y: b.y + ((p.y - b.y) / d) * F.wallGap };
    wall.push(p);
  }
  // Re-use the builder's men first (they carry any real faces), then add or
  // drop to the size the angle asks for. Anyone else stays exactly where he is.
  const others = sc.defenders.filter((d) => !holders.includes(d));
  const men = holders.slice(0, n);
  while (men.length < n) men.push({ x: 0, y: 0 });
  men.forEach((m, i) => { m.x = wall[i].x; m.y = wall[i].y; m.z = 0; m.vz = 0; });
  sc.defenders = [...men, ...others];

  // (There used to be a sixth rule here, moving your team-mate to stand over
  // the ball 3.7 m behind it — median 14.1 m from where he was drawn. It was
  // not one of Harry's five points, and it is gone: he stays where drawn.)

  // ── Rule 3: the keeper ──
  const k = sc.keeper;
  const cheat = F.keeperCheat[0] + rng() * (F.keeperCheat[1] - F.keeperCheat[0]);
  k.x = clamp(CX - side * cheat, POST_L + 0.6, POST_R - 0.6);
  // …and ON his line (Harry's rule 3). This used to be left to a separate
  // floor that pushed every served keeper 1.6 m out (rules audit R1, deleted
  // v0.15) — with it gone, a drawn keeper a metre off his line would stay
  // there, so the rule now says where "on his line" is itself: the engine's
  // own goal-line depth, the same as a penalty keeper's.
  k.y = FREE_KICK.keeperLineY;
  k.startX = k.x;
  k.targetX = k.x;
  k.adjusting = false;
  k.scrambling = false;
  ruled.add(sc);

  return { side, wall: n, moved };
}

function norm(v: { x: number; y: number }) {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
}

// ── Rules 4-5: at the strike, and in flight ─────────────────────────────────

interface FlightState {
  t: number;
  seenAt: number | null;
  trail: { t: number; x: number; y: number; vx: number; vy: number }[];
  wallDist: number;
  /** His reach before this kick (Scenario.keeperReach), handed back after it. */
  baseReach: number | undefined;
  /** Where he stood when it was struck. */
  fromX: number;
}
const flights = new WeakMap<Ball, FlightState>();
/** The Leaf's flight, per ball struck with it (leafFlight.ts). */
const leafs = new WeakMap<Ball, LeafState>();

/** How far across the goal a drill's keeper gets to a free kick, in metres, by his rating. */
export function drillAcross(keeperStrength: number): number { return byDrillRating(FREE_KICK_DRILL.across, keeperStrength); }
function byDrillRating(pair: readonly [number, number], keeperStrength: number): number {
  const [lo, hi] = FREE_KICK_DRILL.acrossRating;
  return pair[0] + (pair[1] - pair[0]) * clamp((keeperStrength - lo) / (hi - lo), 0, 1);
}

/** Seconds from seeing it to moving, from a uniform draw and his rating. */
export function freeKickReaction(draw: number, keeperStrength: number, drill = false): number {
  const F = drill ? FREE_KICK_DRILL : FREE_KICK;
  const base = F.reactS[0] + draw * (F.reactS[1] - F.reactS[0]);
  return clamp(base - (keeperStrength - 62) * F.reactPerPoint, 0.08, 0.4);
}

export const freeKickRules: KindRule = {
  setup(sc, rng, ctx) {
    if (sc.kind !== "free_kick") return;
    setupFreeKick(sc, rng, ctx.appliedAuthored);
  },
  draws: 2,
  decide(sc, ball, draws, ctx): StrikeDecision | null {
    if (sc.kind !== "free_kick") return null;
    // Decided here and saved with the decision, so a replay (which plays a
    // copy of the picture) keeps the same keeper.
    const drill = isDrillFreeKick(sc);
    return {
      kind: "free_kick",
      data: {
        jump: draws[0] >= FREE_KICK.wallStaysDown,
        react: freeKickReaction(draws[1], ctx.keeperStrength, drill),
        drill,
        // The Leaf (Star Pass, piece 4): only written when it is the run-up,
        // so every other free kick's decision is exactly what it was.
        ...(ctx.runup === LEAF_RUNUP ? { leaf: true } : {}),
      },
    };
  },
  apply(sc, ball, d) {
    // The Leaf's flight (leafFlight.ts), from the strike. In the decision, so
    // a replay flies the same way.
    if (d.data.leaf === true) leafs.set(ball, startLeaf(ball));
    // Fresh per strike, so a replay starts from nothing exactly as the live
    // strike did; nothing is written back into the saved decision.
    const wall = sc.defenders.filter((d) => d.baseRole === "hold");
    const wallDist = wall.length
      ? Math.min(...wall.map((d) => Math.hypot(d.x - ball.pos.x, d.y - ball.pos.y)))
      : 0;
    flights.set(ball, { t: 0, seenAt: null, trail: [], wallDist, baseReach: sc.keeperReach, fromX: sc.keeper.x });
  },
  step(sc, ball, dt, d) {
    // The Leaf: its extra bend and drop for this substep, before the engine
    // moves the ball. Its own state, apart from the keeper's below.
    if (d.data.leaf === true) {
      const lf = leafs.get(ball);
      if (lf) stepLeaf(lf, ball, dt);
    }
    const st = flights.get(ball);
    if (!st) return;
    st.t += dt;
    // Rule 4: a wall told to stay down never leaves the turf. The engine starts
    // the jump once a man has been "ready" for a tenth of a second; holding
    // that clock at zero keeps him grounded.
    if (d.data.jump === false) {
      for (const m of sc.defenders) if (m.baseRole === "hold") m.containT = 0;
    }
    const k = sc.keeper;
    // Only the shot you struck, only while it is still coming at him.
    // Once the engine has had its say (a save, a spill) he is its business again.
    if (k.done || k.saves > 0 || ball.lastTouch !== "attack" || ball.loose || ball.pos.y <= k.y) {
      if (k.adjusting && !k.scrambling) k.adjusting = false;
      // The engine has judged it (or it is gone): his reach is his own again.
      sc.keeperReach = st.baseReach;
      flights.delete(ball);
      return;
    }
    // Rule 6 (Leo, 5 Oct 2026, "more emphasis on top corner shots going in
    // that goalies cant reach"): the keeper brain's top-corner reach
    // (keeperBrain.ts, KEEPER_HUMAN) — a ball bent over or round the wall into
    // the top corner is the shortest stretch a keeper has. Every substep,
    // from his own reach, so it never compounds.
    const drill = d.data.drill === true;
    const P = drill ? FREE_KICK_DRILL : FREE_KICK;
    {
      const f0 = P.topCorner ? topCornerReach(sc, ball, st.fromX) : 1;
      // The top corner (P.corner): less of it within his reach, read off its path now.
      const f = (P.corner ? f0 * (1 - P.cornerCut * cornerness(ball, P)) : f0) * (drill ? byDrillRating(FREE_KICK_DRILL.reach, sc.keeperStrength) : 1);
      sc.keeperReach = f < 1 ? (st.baseReach ?? 1) * f : st.baseReach;
    }
    st.trail.push({ t: st.t, x: ball.pos.x, y: ball.pos.y, vx: ball.vel.x, vy: ball.vel.y });
    // Rule 5: unsighted until it is past his wall.
    if (st.seenAt === null) {
      const from = sc.ball;
      if (Math.hypot(ball.pos.x - from.x, ball.pos.y - from.y) < st.wallDist + P.sightedPast) return;
      st.seenAt = st.t;
    }
    const react = Number(d.data.react ?? 0.2);
    if (st.t < st.seenAt + react) return;
    // A drill's keeper goes when there is just time for his rating's metres (FREE_KICK_DRILL.across), never sooner.
    if (drill && !k.scrambling && ball.vel.y < -0.5
      && (ball.pos.y - k.y) / -ball.vel.y > drillAcross(sc.keeperStrength) / FREE_KICK_DRILL.diveMs) return;
    const seen = st.t - P.readLagS;
    let s = st.trail[0];
    for (const p of st.trail) { if (p.t <= seen) s = p; else break; }
    while (st.trail.length > 2 && st.trail[1].t <= seen) st.trail.shift();
    if (s.vy >= -0.5) return;
    const xAt = s.x + s.vx * ((s.y - k.y) / -s.vy);
    // Into the top corner he falls short of it (P.cornerShortM, by how "corner" it is now).
    const short = P.corner ? P.cornerShortM * cornerness(ball, P) : 0;
    const aimX = xAt - Math.sign(xAt - k.x) * Math.min(short, Math.abs(xAt - k.x));
    k.targetX = clamp(aimX, POST_L - 0.8, POST_R + 0.8);
    // A set keeper goes across the way he does for anything he has seen: the
    // engine's own scramble (dive speed, lean and all) when FREE_KICK.dive,
    // else the slower shuffle.
    if (FREE_KICK.dive) k.scrambling = true;
    else k.adjusting = true;
  },
};
