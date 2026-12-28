import { pickFresh, EXTRA_QUIET_USER, EXTRA_QUIET_OPP, EXTRA_MISS_USER, EXTRA_MISS_OPP } from "./commentaryExtra";
import { book, cardThisMinute, menDown, tenMenLines, BAD_FOUL_CARD, type Booking, type CardEvent, type CardSide } from "./cards";
import { scoreLines, SCORE_LINE_SHARE, SCORE_MISS_LINES } from "./commentaryScore";
import { pickScenarioKindFrom, type ScenarioKind } from "@/lib/star/canvasEngine";
import { getTuning } from "@/lib/star/tuningStore";
import { OFF_PITCH_PEN_CONVERT } from "@/lib/star/penaltyTaking";
import type { Playstyle } from "@/lib/star/types";
import { roleRequest } from "./roleMix";

const HIGH_MODE_CHANCES = getTuning("energy.highModeChances");
const LOW_MODE_CHANCES = getTuning("energy.lowModeChances");
/** On High, the extra chances your own running makes, on top of your side's
 *  normal rate. Only ever yours: taking a bigger share of your side's
 *  chances tops out once nearly every one already comes to you, so without
 *  this High could never reach its intended +35%. */
const HIGH_MODE_EXTRA = getTuning("energy.highModeExtraChances");
/**
 * THE TALISMAN TACTIC — see clubPowers.ts's `setTalisman` for the gate
 * (majority owner of the club you actually play for). Same multiplier slot
 * as HIGH_MODE_CHANCES above, stacked on top of it rather than replacing it
 * — a talisman on Low energy mode is still trading availability for
 * involvement, exactly like everyone else's Low.
 */
const TALISMAN_CHANCES = 2.2;
/** The farewell match: how often a chance your side works comes to you. */
export const FAREWELL_INVOLVEMENT = 0.97;

// ── LATE SUBS (item 24, v0.15) ──────────────────────────────────────────────
//
// Harry: "if you're coming on at any point after 80, you should be guaranteed
// 1 to 2 highlights, 100% ... the later you come on, the chances per minute
// just go up." And, deciding the plan: guaranteed from 70', and a sub's
// chances are squeezed into the minutes he has left, allowing for his
// fitness — on at 80' he still gets about two.
// Measured before any of this (1,000 cameos per minute, 99-rated Chelsea
// striker): on at 80', 0.75 chances and none at all 46% of the time. The
// numbers after are in tests/star/lateSubs.mts. Everything here acts only
// through HiddenMatchInputs.lateSub, which CanvasMatch and the Sim button set
// once the sub is actually on — absent, nothing changes.

/** A substitute who is on: the minute he came on, how many guaranteed
 *  chances he is still owed, and his energy (0-100) when he came on. */
export interface LateSub { enteredAt: number; owed: number; fitness?: number }

/** From this minute on, a sub is guaranteed a chance. */
export const LATE_SUB_GUARANTEE_FROM = 70;
/** Chances a sub is guaranteed: one, if he is on at 70' or later. (Two made
 *  an 80' cameo worth more than a 75' one, which punished climbing the ladder;
 *  the squeeze below gets 80' to about two on average instead.) */
export function lateSubQuota(enteredAt: number): number {
  return enteredAt >= LATE_SUB_GUARANTEE_FROM ? 1 : 0;
}
/** 0 for a sub on at 55' or earlier, rising to 1 for one on at 80' or later. */
function lateness(enteredAt: number): number {
  return Math.max(0, Math.min(1, (enteredAt - 55) / 25));
}
/** Fresh legs squeeze in more: full effect at 100% energy, 60% of it when empty. */
function fitnessScale(sub: LateSub): number {
  const f = Math.max(0, Math.min(100, sub.fitness ?? 100));
  return 0.6 + 0.4 * (f / 100);
}
/** How much likelier the ball is to find him per move: the old flat ×1.5 on
 *  at 55', rising to ×3.1 for a fresh sub on at 80'+. */
export const LATE_SUB_INVOLVEMENT = 1.6;
/** Extra chances his fresh legs make, as a share of his side's own chance
 *  rate while it has the ball in the final third: +250% for a fresh sub on
 *  at 80'+. */
export const LATE_SUB_EXTRA = 2.5;
export function lateSubInvolvement(sub: LateSub): number {
  return 1.5 + LATE_SUB_INVOLVEMENT * lateness(sub.enteredAt) * fitnessScale(sub);
}
export function lateSubExtra(sub: LateSub): number {
  return LATE_SUB_EXTRA * lateness(sub.enteredAt) * fitnessScale(sub);
}
/** A guaranteed chance is made to happen once fewer than this many minutes
 *  are left per chance still owed (owed 1 → in the last two minutes). */
export const LATE_SUB_FORCE_GAP = 2;

/**
 * HIDDEN MATCH SIMULATION
 *
 * The ninety minutes you are not playing.
 *
 * Chances used to arrive on a timer: a countdown to your next scenario, plus a
 * coin flip for opponent goals, with the scenario kind drawn at random. Nothing
 * connected one moment to the next, so a chance never felt earned — it felt
 * dealt.
 *
 * This models the match instead. Possession moves between the teams, play moves
 * up and down the pitch, and momentum builds when a side sustains pressure.
 * Your team creates chances when it works the ball into a dangerous area; you
 * are pulled in only for the ones that actually find you, and the kind of
 * chance you get is decided by where the ball is. A cutback comes from the
 * byline because the move reached the byline.
 *
 * The pitch axis is symmetric — the same rates that produce your chances at
 * their end produce theirs at yours — so neither side is favoured by the shape
 * of the model, only by how good it is.
 *
 * It is deliberately coarse. It is not trying to simulate football; it is
 * trying to make the football you play feel like the consequence of a match
 * happening around you.
 */

export type Side = "user" | "opponent";

/** Where the ball is, named from the user team's point of view. */
export type Zone = "own_box" | "defensive" | "middle" | "attacking" | "box";

/** Up the pitch, from your goal to theirs. */
const ZONE_ORDER: Zone[] = ["own_box", "defensive", "middle", "attacking", "box"];

/** The two areas from which each team's chances come. Mirrored deliberately. */
const USER_DANGER: Zone[] = ["attacking", "box"];
const OPP_DANGER: Zone[] = ["defensive", "own_box"];

export interface HiddenMatchState {
  /** Commentary lines used lately this match, so they don't repeat. */
  usedLines?: string[];
  /** Codes of the lines from your last few matches (commentaryMemory.ts), so
   *  they don't come straight back. Set by the real match; absent anywhere else. */
  earlierLines?: string[];
  /** A tie over two legs: no lines about the score (this match's is only half of it). */
  plainLines?: boolean;
  /** Your chances so far in each half of normal time ([first, second]), for
   *  the one-a-half guarantee (advanceUntilInvolved). */
  halfChances?: [number, number];
  /** The airIntro match: which of the header and the volley you have had. */
  airServed?: { header?: boolean; volley?: boolean };
  minute: number;
  possession: Side;
  zone: Zone;
  /** -1 the opponent is on top, +1 you are. Not the same as possession. */
  momentum: number;
  userScore: number;
  oppScore: number;
  /** Minutes since the player last had a scenario — stops long dead spells. */
  sinceInvolved: number;
  /**
   * Which channel the ball is being worked down — the lateral half of "where
   * is the ball", which this simulation never had. A random walk per tick
   * (stay 0.6, step either way 0.2), reset to the middle when play restarts
   * from the centre. It is why a byline cross stops being a 1% accident: a
   * wide lane in the final third IS that chance, rather than a kind drawn at
   * random from a zone's list. Optional on an old in-flight state; absent
   * reads as "centre".
   */
  lane?: Lane;
  /** Ticks since possession last flipped to you — feeds the transition read. */
  sinceTurnover?: number;
  /** The zone when possession last flipped to you. */
  turnoverZone?: Zone;
  /**
   * How that last regain went: true when the ball was moved on a zone the
   * moment it was won (a clearance or a counter), false when it was won on
   * the spot. Set at the turnover from the roll that already decides it, so
   * no random number is added. Absent on an old in-flight state.
   */
  turnoverMoved?: boolean;
  /** Added time, chasing: the "everyone forward" line has been read out. */
  chargeAnnounced?: boolean;
  /**
   * The last few kinds of chance actually served to you, newest last (v0.26).
   * Filled by `noteServedKind`, which the real match calls once it knows the
   * kind. While it is there, the next request leans away from repeating
   * them — see KIND_REPEAT_WEIGHT. Absent (every caller that never notes a
   * kind): no repeat weighting at all.
   */
  recentKinds?: ScenarioKind[];
  /**
   * THE LIVE RADAR (Leo v0.15). When a map is here, every minute `tick`
   * plays is written into it, keyed by the minute, for the radar above the
   * commentary to draw as the clock reaches it. Read-only for the football:
   * nothing in the match reads it, and it never touches the random stream.
   * A re-run of a stretch writes the same minutes again, so a Map, not a list.
   */
  radarTrace?: Map<number, RadarTick>;
  /**
   * ONE FORMULA, piece 4 (22 Oct 2026): YOUR chance in the final third just
   * ended without a goal (resolveScenario). With Match flow on, the next
   * minute first ends it the way a team-mate's missed chance always ended:
   * maybe turned behind for a corner, maybe the second ball won back
   * (flowCorner + the recycle in flowEndOfMove). Without it your misses never
   * gave a corner or a second ball, and an even match came out 44% / 56% on
   * the ball and 3.9 v 5.4 corners. Read and cleared by the next tick.
   */
  missedMove?: boolean;
  /** Every card so far (cards.ts). Replaced, never changed in place. Match flow only. */
  bookings?: Booking[];
}

/** One minute of the unseen match, as the live radar draws it. */
export interface RadarTick {
  minute: number;
  possession: Side;
  zone: Zone;
  lane: Lane;
  momentum: number;
  /** A shot this minute (a goal counts), and whose. */
  shot?: Side;
  /** A goal this minute, and whose. */
  goal?: Side;
  /** A corner won this minute, and whose. */
  corner?: Side;
  /** The match handed you a chance this minute. */
  yours?: boolean;
}

/** The channel the ball is in. See HiddenMatchState.lane. */
export type Lane = "left" | "centre" | "right";
/** How this chance came about. See buildRequest. */
export type ChancePattern = "settled" | "transition" | "set_piece";

export interface HiddenMatchInputs {
  /** 0-100. Your team versus theirs decides who tends to control play. */
  teamStrength: number;
  oppStrength: number;
  /** 0-100 average of the player's own skills. Better players see more ball. */
  playerSkill: number;
  /** 0-100. A quicker player is handed the ball to run at them more often. */
  pace?: number;
  /** Your free-kick rating (0-100). A better dead-ball striker is handed more
   *  free kicks and corners — see takesIt in buildRequest. */
  freeKick?: number;
  /** False when your best corner cannot reach the middle of the box in the air
   *  (cornerReach.ts): a team-mate takes every corner. Absent = no limit. */
  canTakeCorners?: boolean;
  /**
   * The position you are playing, e.g. "ST"/"CM" — the same string
   * `pickScenarioKindFrom` weights by. Used ONLY to stop set pieces
   * bypassing position weighting (see buildRequest's dead-ball block).
   * Optional: absent, every set-piece rate is exactly what it always was.
   */
  position?: string;
  /**
   * 0-100, the live in-match energy value. No longer read by the chance
   * formula (22 Sep 2026) — the energy MODE is, see `energyMode`. Kept so
   * existing callers still type-check.
   */
  energy?: number;
  /**
   * True for the whole time you are on the pitch having come on as a
   * substitute this match — not just the moment of the substitution. See
   * the `involvement` calc below. Optional; a caller that omits it (the
   * star-match-dev fork, older tests, and every minute before you're
   * actually subbed on) behaves exactly as it always has.
   */
  impactSub?: boolean;
  /**
   * The energy mode you are playing on (energy.ts). High gets the ball to you
   * more often, Low less often; Medium, or absent, is exactly the old game.
   * Owners, 22 Sep 2026: this — not how tired you are — is what changes how
   * many chances come to you.
   */
  energyMode?: "low" | "medium" | "high";
  /**
   * Mode switches made part-way through a stretch that has already been
   * simulated ahead. Each one takes over from its own minute onwards, so the
   * same stretch can be re-run with minutes before the switch identical and
   * everything after it at the new mode — which is what makes switching
   * instant rather than waiting for your next chance. Absent: `energyMode`
   * for the whole run, exactly as before.
   */
  energyModeChanges?: { minute: number; mode: "low" | "medium" | "high" }[];
  /**
   * Majority owner of the club you actually play for, tactic switched on —
   * see clubPowers.ts's `setTalisman`. Stacks with `energyMode` rather than
   * replacing it. Optional; absent (every existing save, every save that
   * doesn't own its own club) is exactly today's game.
   */
  talisman?: boolean;
  /**
   * Kane-style involvement (Settings → Match → Chance mix: New; default Old while it is tested). You also
   * drop off and get on the ball in midfield and the final third, the way a
   * real striker does, so a match has about 9 highlights instead of 6. See
   * DEEP_TOUCH. Absent: exactly as before, roll for roll.
   */
  deepTouches?: boolean;
  /**
   * THE FAREWELL MATCH (Leo, 6 Oct 2026: "every chance is yours"). Nearly
   * every chance your side works comes to you — FAREWELL_INVOLVEMENT, not
   * every one, so a team-mate still scores now and then and it reads as a
   * match. Every set piece is yours, and your side makes High mode's extra
   * chances (all yours). Only the farewell match passes it; absent is exactly
   * today's game.
   */
  farewell?: boolean;
  /**
   * A new career's match moves (lib/star/mechanics.ts, Mikey 25 Oct 2026).
   * air false: no header or volley chances yet. airIntro: this match brings
   * one header and one volley. dribble false: no runs with the ball yet.
   * Absent: everything, as before.
   */
  mechanics?: { air: boolean; airIntro?: boolean; dribble: boolean };
  /**
   * PENALTIES WON IN ANY MOVE (v0.15 plan, item 6).
   *
   * Harry: "A top team should get one every 6–7 games", won "whether or not
   * you're in the move". Today a penalty only exists inside a move that has
   * already come to you (buildRequest's 8.5 %), and for a striker 1 in 3 of
   * those quietly turn into an ordinary team-mate chance. With this on, every
   * chance your side works in the box has its own `PENALTY_WON_IN_BOX` roll,
   * BEFORE anyone asks whether it is yours, and the request carries
   * `penaltyWon` — CanvasMatch decides who takes it (you, if you are on the
   * pitch and on penalties; otherwise the team's taker, live). The real
   * match (CanvasMatch) always sets it. Absent — the unit tests and the
   * gallery's simulations — every roll is exactly as before.
   */
  livePenalties?: boolean;
  /**
   * Item 24 (v0.15, Harry): a substitute who has come on. The later he came
   * on, the more often the ball finds him per minute (lateSubInvolvement /
   * lateSubExtra, scaled by his fitness), and from 70' he is owed a chance:
   * `owed` is how many guaranteed chances (lateSubQuota) he has not had yet —
   * advanceUntilInvolved makes sure they arrive before the whistle. Absent:
   * exactly the old game.
   */
  lateSub?: LateSub;
  /**
   * MATCH CONTEXT (specification §2.9).
   *
   * "The Hidden Match Simulation must also understand the broader match
   * situation: current score, remaining time, competition type, knockout or
   * league fixture, home or away. These variables influence football behaviour
   * without directly controlling gameplay. For example, a team trailing late in
   * a match may naturally generate more attacking pressure."
   *
   * The score and the clock were already here and read by nothing: a cup final
   * away from home, 1-0 down with fifteen minutes left, played exactly like a
   * goalless friendly.
   */
  home?: boolean;
  /**
   * ADDED TIME (v0.15 plan item 30). Minutes after `from` up to and including
   * `to` are the added time the fourth official's board showed (see
   * addedTime.ts). Your side throws men forward in them when it is chasing —
   * "Fergie time", see the FERGIE_* constants below. Absent: no added time,
   * and the match is exactly what it always was.
   */
  fergie?: { from: number; to: number };
  /**
   * WHO YOU ARE AND HOW YOU ARE PLAYING (v0.26, Harry: "scenarios and
   * gameplay needs to take into account" your team-mates, the fans, the gap
   * to the opposition, your stats, and a playstyle toggle). See MatchContext.
   * Absent — every test screen, the /star-match-dev fork, the unit tests —
   * the match is exactly what it was.
   */
  context?: MatchContext;
  /**
   * MATCH FLOW (Leo v0.15, the match radar job; Settings → Look → Gameplay →
   * "Match flow": New | Old). A truer unseen match: about 25 shots and 10
   * corners a game, the ball usually worked through midfield, possession
   * lopsided against a much better side, score effects all match and more
   * late chances. See the MATCH FLOW constants below. Absent or false:
   * exactly the old match, roll for roll.
   */
  matchFlow?: boolean;
}

/**
 * MATCH CONTEXT (v0.26).
 *
 * Passing a context at all (even `{}`) switches on what needs only the
 * strengths already in the inputs: the gap to the opposition decides how
 * often your side wins the ball back (GAP_REGAIN) and leans the kind of
 * chance (gapKindWeight). Each field below adds its own effect when present.
 */
export interface MatchContext {
  /** Drop deep / balanced / stay up top. Absent or "balanced": no effect. */
  playstyle?: Playstyle;
  /** Switches made part-way through a stretch already simulated ahead —
   *  the same idea as `energyModeChanges`. */
  playstyleChanges?: { minute: number; playstyle: Playstyle }[];
  /** 0-100, how your team-mates rate you. 60 (a new career) is neutral. */
  teamRelationship?: number;
  /** 0-100, how the fans rate you. 50 is neutral. A small effect. */
  fanRelationship?: number;
  /** Your own stats, 0-100. Each leans the kind of chance gently. */
  skills?: { pace?: number; power?: number; technique?: number; vision?: number };
}

/** The playstyle in force at this minute (the latest switch at or before it). */
export function playstyleAt(ctx: MatchContext | undefined, minute: number): Playstyle {
  let ps: Playstyle = ctx?.playstyle ?? "balanced";
  let at = -Infinity;
  for (const c of ctx?.playstyleChanges ?? []) {
    if (c.minute <= minute && c.minute >= at) { ps = c.playstyle; at = c.minute; }
  }
  return ps;
}

// ── Context constants (v0.26). Set by measuring whole matches —
// tests/star/matchContext.mts holds the before/after bounds. ──

/** How much harder the ball is to win BACK per unit of strength gap
 *  (quality, -1..1). On top of TURNOVER_EDGE, which already tilts it. */
export const GAP_REGAIN = getTuning("context.gapRegain");
/** The same, for keeping it once you have it — smaller on purpose. */
const GAP_KEEP = 0.04;
/** Team-mates: share of the ball per relationship point away from 60. */
export const TEAM_REL_INVOLVE = getTuning("context.teamRelInvolve");
/** Fans: the most a full (or empty) fan relationship moves involvement,
 *  at home. Away it is a third of this. */
export const FAN_INVOLVE = 0.06;
/** Fans at home: the most they move winning the ball back. */
const FAN_REGAIN = 0.02;
/** Playstyle: the team concedes a little less / more. Scales the
 *  opponent's chance rate. */
export const PLAYSTYLE_CONCEDE: Record<Playstyle, number> = {
  defensive: getTuning("context.defensiveConcede"),
  balanced: 1,
  attacking: getTuning("context.attackingConcede"),
};
/**
 * Playstyle: how much of your SIDE's own attacking goes in (card M64, Dec 2026:
 * about double the old gap between the styles, and no style best every time).
 * Fewer men forward on Defensive, more on Attacking. Your own chances are not
 * touched: those are decided by which ones you get. Every match
 * (scripts/playstyle-measure.mts) is written up there.
 */
export const PLAYSTYLE_FORWARD: Record<Playstyle, number> = {
  defensive: getTuning("context.defensiveForward"),
  balanced: 1,
  attacking: getTuning("context.attackingForward"),
};
/** Playstyle: dropping deep helps win the ball back; staying up doesn't. */
const PLAYSTYLE_REGAIN: Record<Playstyle, number> = { defensive: 0.02, balanced: 0, attacking: -0.02 };
/**
 * Playstyle: how likely a move in each area finds YOU. Defensive's deep
 * numbers also grow with how much stronger the opposition is (the reason
 * to pick it): × (1 + DEF_UNDERDOG × how far below them you are).
 */
const PLAYSTYLE_PULL: Record<Playstyle, Record<Zone, number>> = {
  defensive: { own_box: 1.3, defensive: 1.3, middle: 1.3, attacking: 0.95, box: 0.72 },
  balanced: { own_box: 1, defensive: 1, middle: 1, attacking: 1, box: 1 },
  attacking: { own_box: 0.5, defensive: 0.5, middle: 0.7, attacking: 1.08, box: 1.3 },
};
const DEF_UNDERDOG = 0.8;
/**
 * Defensive: per minute your side has the ball in midfield or its own half,
 * the chance you drop in and are the one on it. This is where Defensive's
 * build-up chances come from — the match otherwise only makes chances in the
 * final third.
 */
export const DEF_DROP_RATE = getTuning("context.defensiveDropRate");
/** Attacking: how much less often you come short for the ball when starved. */
const ATT_STARVE = 0.6;

/** Playstyle: the kind mix. 1 for anything unlisted. */
export const PLAYSTYLE_KIND: Record<Playstyle, Partial<Record<ScenarioKind, number>>> = {
  defensive: {
    buildup: 1.6, midfield_pass: 1.8, through_ball: 1.5, long_range: 1.5,
    one_on_one: 0.6, tight_angle: 0.55, cutback: 0.8, byline_cross: 1.6,
  },
  balanced: {},
  attacking: {
    one_on_one: 1.7, cutback: 0.8, byline_cross: 0.3, tight_angle: 1.1,
    buildup: 0.45, midfield_pass: 0.45, long_range: 0.7, through_ball: 0.75,
  },
};

/** Kinds that are the ball being played INTO you to finish (a team-mate
 *  finding you). A good relationship leans toward them. In this game a
 *  through ball, a cutback and a cross are passes YOU play. */
const RECEIVED_KINDS: ScenarioKind[] = ["one_on_one", "tight_angle"];

/** The served-kind memory: how many to remember, and how much less likely
 *  each is to come straight back (newest first). */
export const RECENT_KINDS = 2;
export const KIND_REPEAT_WEIGHT = [0.3, 0.7];
/** Weights are turned into whole copies of each kind, this many per 1.0. */
const KIND_RES = 8;

const clampN = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
/** -1..1 around 50, for a 0-100 stat. */
const lean = (v: number | undefined) => (v === undefined ? 0 : clampN((v - 50) / 50, -1, 1));

/** Remember a kind the match actually served you (see recentKinds). */
export function noteServedKind(state: HiddenMatchState, kind: ScenarioKind): void {
  state.recentKinds = [...(state.recentKinds ?? []), kind].slice(-RECENT_KINDS);
}

/** Team-mates and fans: how much more (or less) the ball finds you. */
export function relationshipInvolvement(ctx: MatchContext | undefined, home?: boolean): number {
  if (!ctx) return 1;
  let m = 1;
  if (ctx.teamRelationship !== undefined) m *= clampN(1 + (ctx.teamRelationship - 60) * TEAM_REL_INVOLVE, 0.6, 1.3);
  if (ctx.fanRelationship !== undefined) {
    m *= 1 + lean(ctx.fanRelationship) * (home === true ? FAN_INVOLVE : home === false ? FAN_INVOLVE / 3 : FAN_INVOLVE / 2);
  }
  return m;
}

/** Playstyle: how likely a move in this area finds you. */
export function playstylePull(ps: Playstyle, zone: Zone, quality: number): number {
  const base = PLAYSTYLE_PULL[ps][zone];
  if (ps === "defensive" && (zone === "own_box" || zone === "defensive" || zone === "middle")) {
    return base * (1 + DEF_UNDERDOG * Math.max(0, -quality));
  }
  return base;
}

/** The gap leans the kind: against a much better side you get it on the
 *  break (balls in behind, long shots); against a much worse one they sit
 *  deep and you work it wide (cutbacks, crosses, long shots). */
export function gapKindWeight(kind: ScenarioKind, quality: number): number {
  const u = Math.max(0, -quality), f = Math.max(0, quality);
  switch (kind) {
    case "one_on_one": return (1 + 0.5 * u) * (1 - 0.3 * f);
    case "through_ball": return (1 + 0.4 * u) * (1 - 0.3 * f);
    case "long_range": return (1 + 0.3 * u) * (1 + 0.15 * f);
    case "cutback": return (1 - 0.3 * u) * (1 + 0.4 * f);
    case "byline_cross": return (1 - 0.3 * u) * (1 + 0.4 * f);
    case "tight_angle": return 1 - 0.2 * u;
    default: return 1;
  }
}

/** Your stats lean the kind — gently, at most about ±45% on one kind. */
export function skillKindWeight(kind: ScenarioKind, sk: MatchContext["skills"]): number {
  if (!sk) return 1;
  const shooting = sk.power === undefined && sk.technique === undefined
    ? undefined : ((sk.power ?? 50) + (sk.technique ?? 50)) / 2;
  switch (kind) {
    case "one_on_one": return 1 + 0.45 * lean(sk.pace);            // quick: in behind
    case "long_range": return 1 + 0.45 * lean(shooting);           // strikes it: from range
    case "tight_angle": return 1 + 0.12 * lean(sk.technique);
    case "through_ball": return 1 + 0.4 * lean(sk.vision);         // sees it: the pass
    case "midfield_pass": return 1 + 0.25 * lean(sk.vision);
    case "cutback": return 1 + 0.2 * lean(sk.vision);
    case "byline_cross": return 1 + 0.15 * lean(sk.vision);
    default: return 1;
  }
}

/**
 * The kinds a request offers, re-weighted for the context and for what you
 * have just been served. Turned into whole copies (pickScenarioKindFrom and
 * the chance maker both count copies), so the list stays plain kinds.
 * Unchanged — the very same array — when there is nothing to weigh, and a
 * single-kind list (a set piece) is never touched.
 */
export function weightKinds(kinds: ScenarioKind[], state: HiddenMatchState, inputs: HiddenMatchInputs): ScenarioKind[] {
  const ctx = inputs.context;
  const recent = state.recentKinds;
  if (!ctx && !(recent && recent.length)) return kinds;
  const counts = new Map<ScenarioKind, number>();
  for (const k of kinds) counts.set(k, (counts.get(k) ?? 0) + 1);
  if (counts.size <= 1) return kinds;
  const quality = clamp1((inputs.teamStrength - inputs.oppStrength) / 40);
  const ps = playstyleAt(ctx, state.minute);
  const rel = ctx?.teamRelationship;
  const out: ScenarioKind[] = [];
  counts.forEach((c, k) => {
    let w = 1;
    if (ctx) {
      w *= PLAYSTYLE_KIND[ps][k] ?? 1;
      w *= gapKindWeight(k, quality);
      w *= skillKindWeight(k, ctx.skills);
      if (rel !== undefined && RECEIVED_KINDS.includes(k)) w *= clampN(1 + (rel - 60) * 0.008, 0.7, 1.32);
    }
    if (recent) {
      for (let i = 0; i < recent.length && i < KIND_REPEAT_WEIGHT.length; i++) {
        if (recent[recent.length - 1 - i] === k) { w *= KIND_REPEAT_WEIGHT[i]; break; }
      }
    }
    const n = Math.max(1, Math.round(c * w * KIND_RES));
    for (let i = 0; i < n; i++) out.push(k);
  });
  return out;
}

export interface HiddenMatchEvent {
  minute: number;
  text: string;
  isGoal?: boolean;
  /** Set when a squad member, rather than the player, scored it. */
  teammateGoal?: boolean;
  /**
   * Whose chance this line is reporting on, when the text is specifically
   * about one side's play — a near-miss, a blocked shot. Absent for text with
   * no team of its own (a quiet spell). Read by the commentary screen to tint
   * a line by that team's kit colour instead of leaving every line the same
   * shade regardless of who it is actually about.
   */
  isOpponent?: boolean;
  /** Match flow only: this line is a shot (on, off or blocked). */
  shot?: boolean;
  /** Match flow only: this line is a corner being won. */
  corner?: boolean;
  /** Match flow only: this line is a yellow or a red card. */
  card?: CardEvent;
}

export interface ScenarioRequest {
  zone: Zone;
  /** Which scenarios make football sense from here. */
  kinds: ScenarioKind[];
  /** Shown to the player so a chance never appears from nowhere. */
  reason: string;
  /**
   * Carry it yourself instead. A run at the defence rather than a ball to
   * strike — see lib/star/dribble.ts. Kept off ScenarioKind deliberately: none
   * of the thirteen scenario builders can produce one, and putting it in that
   * union would mean every one of them had to pretend it could.
   */
  dribble?: boolean;
  /** What the even deck may deal (lib/star/kindMix.ts DealRules): your play
   *  style, and kinds not open yet. Absent: the deck as it always was. */
  deal?: import("./kindMix").DealRules;
  /** Which channel the ball was worked down. Absent reads as "centre". */
  lane?: Lane;
  /** How the chance came about. Absent reads as "settled". */
  pattern?: ChancePattern;
  /**
   * A penalty your SIDE has won — not necessarily in a move that involved you
   * (see HiddenMatchInputs.livePenalties). Who takes it is the match's call.
   */
  penaltyWon?: boolean;
  /** Added time, you're behind, everyone's forward — see FERGIE_*. */
  lateCharge?: boolean;
  /**
   * How your side last won the ball, as the match had it when this chance
   * came: the zone it was won in, how many minutes ago (0 = this minute),
   * and whether it was moved on a zone the moment it was won (a clearance or
   * a counter) or won on the spot. Read only by what shows the move before
   * the chance (so a build-up shows the regain this match really had, and
   * never one it did not). Nothing in the match reads it back.
   */
  regain?: { zone: Zone; ago: number; moved: boolean };
}

/**
 * How often a chance your side works in the penalty area is a penalty, when
 * penalties are won in any move (`livePenalties`). Set so a top side (85
 * against a league spread) wins one about every 6–7 games — measured with the
 * unseen match itself, `teamStrength` = the club's league strength
 * (tests/star/penaltyTaking.mts).
 */
export const PENALTY_WON_IN_BOX = 0.029;

/**
 * What the player did with the chance, fed back so the match reacts to it.
 *
 * "delivered" is a pass that found its man — the only outcome that keeps the
 * ball, which is why a build-up pass can start a spell of pressure instead of
 * ending the move like a shot does.
 */
export type ScenarioResult = "goal" | "saved" | "delivered" | "lost";

// ── Tuned constants ─────────────────────────────────────────────────────────
// Every one of these was set by running whole seasons of matches and reading
// the distributions out, not by eye. tests/star/hiddenMatch.mts holds the
// bounds they were tuned to.

/**
 * Playing at home.
 *
 * Every other fixture in the division has had a home advantage since the league
 * was written — `simulateOtherFixtures` gives the home side +3, and so does a
 * match you are dropped for. The one match you actually PLAY was the only one
 * in the game where it did not exist.
 */
const HOME_EDGE = 0.16;

/**
 * Chasing the game, and seeing it out.
 *
 * The specification's worked example for match context. A side behind late
 * throws bodies forward — more of the ball, further up, more chances, and more
 * of them falling to you. A side in front does the opposite. Both are capped
 * well short of deciding anything.
 */
const LATE_FROM = 62;
const CHASE_EDGE = 0.3;

/**
 * FERGIE TIME (v0.15 plan item 30).
 *
 * Harry: "crazy late moments: more attacking highlights" — and, this review,
 * "if for Fergie time, you're also probably more vulnerable in those
 * moments." In added time, your side commits men forward when it is chasing:
 * one or two goals down, or level at home when you are the bigger side
 * (Harry's call: a big side at home goes for the win).
 *
 *   FERGIE_EDGE      more of the ball;
 *   FERGIE_PUSH      and with it, the whole side pushes up — forward faster,
 *                    hardly ever back;
 *   FERGIE_CHANCES   more of your side's moves become chances;
 *   FERGIE_BOX       and more of those are balls into the box rather than a
 *                    pass from midfield (the chance you get is a box chance);
 *   FERGIE_COUNTER   but lose it and they break into the space you left —
 *                    the ball goes two zones towards your goal, not one;
 *   FERGIE_EXPOSED   and a break against a stretched side is likelier to
 *                    end in a chance for them.
 *
 * Only in the added minutes, only when chasing (three down is over), and
 * only through rolls that never happen outside those minutes — so every
 * minute up to 90' plays exactly as it did before.
 */
const FERGIE_EDGE = 0.25;
const FERGIE_PUSH = 1.6;
const FERGIE_CHANCES = 1.7;
const FERGIE_BOX = 0.6;
const FERGIE_COUNTER = 0.6;
const FERGIE_EXPOSED = 1.8;

/** Commentary when a late charge is caught out. */
const COUNTER_OPP = [
  "They've broken! There's nobody back. Nobody!",
  "Three on two, this. It's three on two...",
  "Everybody's up the other end. Oh no. Oh no.",
];

/** Chance per minute that the ball changes hands. */
const TURNOVER = 0.55;
/** How much team quality tilts who wins it. This is what buys possession. */
const TURNOVER_EDGE = 0.3;
/** Base chance the team in possession moves a zone up the pitch. */
const DRIVE = 0.46;
/** ...and the chance they are pushed a zone back instead. */
const RETREAT = 0.28;
/**
 * How much harder each zone is to get into. Without this the pitch behaved like
 * an unweighted random walk and play spent as long in the six-yard box as in
 * midfield; football is mostly played in the middle and the last twenty yards
 * are the hardest to reach.
 */
const ENTRY: Record<Zone, number> = {
  own_box: 0.35, defensive: 0.75, middle: 1, attacking: 0.75, box: 0.35,
};
/** Per-minute chance the team in possession works a real chance, by area. */
/** A man sent off (card M10): what the extra man is worth on the ball, and how
 *  much more often a side with him turns the final third into a chance. */
export const TEN_MEN_EDGE = 0.2;
export const TEN_MEN_AGAINST = 1.2;
const CHANCE_DEEP = 0.26;   // in the final third
const CHANCE_BOX = 0.55;    // in the penalty area
/** Minutes ignored by the match before you go looking for the ball yourself. */
const STARVED_MIN = 20;
/**
 * DEEP TOUCHES (Mikey, 9 Oct 2026). A real central forward is on the ball 52
 * times per 90, 30 of them 35 m+ from goal (Wyscout public dataset, CC BY 4.0,
 * every central forward of 1,941 matches by its PlayeRank roles;
 * data/opendata/wyscout_shot_outcomes.json, re-sourced 21 Oct 2026); the game
 * gave a striker 6.1 highlights, nearly all of them chances. DEEP_TOUCH is a
 * game dial set for "about 9 highlights a match" (tests/star/kindMix.mts), not
 * a copied number, so the re-source leaves it at 0.24. With `deepTouches`, a
 * minute your side has the ball in midfield or the final third can find you
 * there too, at most one every DEEP_TOUCH_GAP minutes. The even mix (or the
 * real mix) still decides the kind; this only decides how often.
 */
export const DEEP_TOUCH = 0.24;
const DEEP_TOUCH_GAP = 3;
/** How often each position drops off for it. A ten lives there. */
const DEEP_TOUCH_PULL: Record<string, number> = { ST: 1, CAM: 1.2, LW: 1.05, RW: 1.05 };
/** How often a chance in open play is a run rather than a ball to strike. */
const DRIBBLE_CHANCE = 0.26;

/* ── WHERE EACH POSITION IS USED ──────────────────────────────────────────
 *
 * Until this, `position` only decided who took a free kick. Everything else —
 * which part of the pitch a chance found you in, which lane it came down —
 * was identical whether you were a striker or a number ten. Measured over 500
 * matches that put a STRIKER's third most common highlight at build-up play
 * (10.6%), with build-up + a midfield pass + a long shot together making up a
 * quarter of everything he did.
 *
 * So each position now has its own profile:
 *
 *   PULL   how likely a move in that area of the pitch finds YOU. A striker
 *          in the box, almost always; a striker in his own half, rarely.
 *   LANE   how likely you are in the middle rather than out wide. A winger
 *          lives on his touchline; a striker does not.
 *
 * These are MULTIPLIERS on the existing rolls, not replacements, so the
 * momentum, energy, skill and impact-sub terms all still apply on top. A
 * caller with no position (the star-match-dev fork, older tests) gets 1
 * everywhere and is byte-identical to before.
 */
export const POSITION_PULL: Record<string, Partial<Record<Zone, number>>> = {
  // A striker is a penalty-box player. He is in the game less often overall,
  // and far more of what he does is in the last twenty yards.
  ST:  { own_box: 0.15, defensive: 0.25, middle: 0.45, attacking: 1.05, box: 1.35 },
  // A ten links it. Involved almost everywhere from the middle forward.
  CAM: { own_box: 0.35, defensive: 0.6,  middle: 1.0,  attacking: 1.15, box: 1.0 },
  // A winger gets it early and runs. Strong in the final third, real presence
  // in midfield, and he tracks back more than a striker does.
  LW:  { own_box: 0.3,  defensive: 0.55, middle: 0.85, attacking: 1.2,  box: 1.0 },
  RW:  { own_box: 0.3,  defensive: 0.55, middle: 0.85, attacking: 1.2,  box: 1.0 },
};

/**
 * How likely a move down a given lane finds you.
 *
 * Also the only thing that has ever told LW and RW apart. Measured before
 * this, the two positions produced byte-identical spreads — a left winger and
 * a right winger got the same chances in the same proportions, because
 * nothing anywhere read which side of the pitch they play on.
 */
export const POSITION_LANE: Record<string, Record<Lane, number>> = {
  ST:  { left: 0.7,  centre: 1.5, right: 0.7 },
  CAM: { left: 0.8,  centre: 1.4, right: 0.8 },
  LW:  { left: 1.65, centre: 0.8, right: 0.35 },
  RW:  { left: 0.35, centre: 0.8, right: 1.65 },
};

/** The pull for a position in a zone; 1 for anything unlisted. */
export function positionPull(position: string | undefined, zone: Zone): number {
  if (!position) return 1;
  return POSITION_PULL[position]?.[zone] ?? 1;
}

/**
 * How much this position runs at people. A winger takes a man on; a striker
 * mostly does not. This was flat for every position before — measured, all
 * four dribbled within half a percent of each other.
 */
export const POSITION_DRIBBLE: Record<string, number> = {
  ST: 0.6, CAM: 0.95, LW: 1.5, RW: 1.5,
};

/** The pull for a position down a lane; 1 for anything unlisted. */
export function lanePull(position: string | undefined, lane: Lane): number {
  if (!position) return 1;
  return POSITION_LANE[position]?.[lane] ?? 1;
}
/** How often a chance ends in the net when the player is not the one taking it. */
const CONVERT_DEEP = 0.09;
const CONVERT_BOX = 0.16;
/**
 * A flat conversion rate meant nobody but you ever had a moment of real
 * quality: every teammate-fallback goal and every opponent goal landed at the
 * same routine rate forever, match after match, however good the side taking
 * it was. Reported directly — a match felt safe to control after one or two
 * of your own goals, because nothing on the other flat-rate paths could ever
 * punish you the way your own skill-driven finishing already can. This gives
 * both of those paths an occasional clinical finish instead — the same shape
 * of upside your own play already gets through the aim/contact minigame when
 * you are the one on the end of the chance.
 */
const QUALITY_CHANCE = 0.16;
const QUALITY_CONVERT = 0.36;
const convertRate = (base: number, rng: () => number) => (rng() < QUALITY_CHANCE ? QUALITY_CONVERT : base);

// A quiet minute used to read as pure narration — nobody's, about nothing —
// which was reported directly as "we don't want any text here that's
// general, all of it should be about one team or the other." Two banks, kept
// in the same order so each line has a real opposite number, chosen by who
// actually has the ball rather than left unattributed.
const QUIET_USER = [
  "{club} go across the back. And back again.",
  "It's all {club} at the moment.",
  "{club} go out to the far side. Nothing there either.",
  "It's gone a bit flat, this. {club} have got it.",
  "Big ball forward from {club}. Headed away.",
  "{club} on top here. You can feel it.",
  "That was nearly something from {club}. Nearly.",
  "{club} fans have started a song. It's not catching on.",
];
const QUIET_OPP = [
  "They go across the back. And back again.",
  "It's all them at the moment.",
  "They go out to the far side. Nothing there either.",
  "It's gone a bit flat, this. They've got it.",
  "Big ball forward from them. Headed away.",
  "They're on top here. You can feel it.",
  "That was nearly something from them. Nearly.",
  "Their fans have got a song going. It's not a good one.",
];

// A chance that fell to a team-mate and did not go in — two lines each was
// thin enough to repeat inside a single match. Same pairing as the QUIET
// banks above: kept in the same order so each line has a real opposite
// number, one bank per side rather than one shared neutral set.
const MISS_USER = [
  "Far post, {club}... over! He's headed that over!",
  "{club} from the edge of the box... blocked.",
  "Saved! {club} thought that was in.",
  "{club}, right across goal... wide. Nobody gambled.",
  "OFF THE BAR! {club} have hit the bar!",
  "Off the line! {club} had that in!",
  "{club} head it... no. Wide.",
  "Down goes the keeper. {club} had a sniff there.",
];
const MISS_OPP = [
  "They've got a chance here... the keeper's got it.",
  "They shoot from miles out... wide. Well wide.",
  "Saved! They thought that was in.",
  "They shoot from the edge... just wide.",
  "OFF THE BAR! They've hit the bar!",
  "Off the line! They had that in!",
  "They head it... no. Wide.",
  "Down goes the keeper. They had a sniff there.",
];

// Lines added 27 Sep 2026 and picked without repeats — see commentaryExtra.ts.
const QUIET_USER_ALL = [...QUIET_USER, ...EXTRA_QUIET_USER];
const MISS_USER_ALL = [...MISS_USER, ...EXTRA_MISS_USER];
/** "They ..." half the time and the other club by name the other half (card
 *  M14): the {club} lines read just as well about them, and the {club} in a
 *  line is always the side it is about. */
const QUIET_OPP_ALL = [...QUIET_OPP, ...EXTRA_QUIET_OPP, ...QUIET_USER_ALL];
const MISS_OPP_ALL = [...MISS_OPP, ...EXTRA_MISS_OPP, ...MISS_USER_ALL];
/** The same line in its two forms ("They go across the back" / "{club} go
 *  across the back"): hearing one counts as hearing both. */
const TWIN = new Map<string, string>();
const twins = (a: string[], b: string[]) => a.forEach((l, i) => { if (b[i] && b[i] !== l) { TWIN.set(l, b[i]); TWIN.set(b[i], l); } });
twins(QUIET_USER, QUIET_OPP); twins(EXTRA_QUIET_USER, EXTRA_QUIET_OPP);
twins(EXTRA_MISS_USER, EXTRA_MISS_OPP);
[2, 4, 5, 6, 7].forEach((i) => twins([MISS_USER[i]], [MISS_OPP[i]]));
/** A line from a bank that this match hasn't used lately. One random draw,
 *  the same as before, so a seeded match plays out identically otherwise.
 *  `about`: the side it is about, for the lines that know the score. */
function freshLine(state: HiddenMatchState, bank: string[], rng: () => number, about?: { side: Side; what: "quiet" | "miss" }): string {
  // A copy, never in place: a re-run of a stretch starts from a snapshot of
  // this state and must read out the same lines again.
  const read = state.usedLines ?? [];
  const used = read.flatMap((l) => { const t = TWIN.get(l); return t ? [t, l] : [l]; });
  let u = rng(), pool = bank;
  const down = menDown(state.bookings);
  if (about && (!state.plainLines || down.user !== down.opponent)) {
    const mine = about.side === "user";
    const known = state.plainLines ? [] : scoreLines(about.what, mine ? state.userScore : state.oppScore, mine ? state.oppScore : state.userScore, state.minute);
    if (about.what === "quiet") known.push(...tenMenLines(down[about.side], down[mine ? "opponent" : "user"]));
    const fresh = known.filter((l) => !used.includes(l));
    if (u < SCORE_LINE_SHARE) { u /= SCORE_LINE_SHARE; if (fresh.length) pool = fresh; }
    else u = (u - SCORE_LINE_SHARE) / (1 - SCORE_LINE_SHARE);
  }
  const line = pickFresh(pool, () => u, used, 200, state.earlierLines);
  state.usedLines = [...read, line].slice(-90);
  return line;
}
/** A line for a stretch in which nothing at all happened (CanvasMatch). */
export function quietLine(state: HiddenMatchState, rng: () => number): string {
  const side = state.possession;
  return freshLine(state, side === "user" ? QUIET_USER_ALL : QUIET_OPP_ALL, rng, { side, what: "quiet" });
}
/**
 * Read-only views for the Match Radar (/star-radar-dev), which draws this
 * simulation minute by minute. Additive: nothing in the match reads these.
 *
 * CHANCE_LINES tells a near-miss line from a quiet-minute line in `tick`'s
 * events (both carry `isOpponent`). `benchConversion` is the rate `advanceTo`
 * uses for a chance that came to you while you weren't on the pitch.
 */
export const CHANCE_LINES: ReadonlySet<string> = new Set([...MISS_USER_ALL, ...MISS_OPP_ALL, ...SCORE_MISS_LINES]);
export function benchConversion(zone: Zone): number {
  return zone === "box" ? CONVERT_BOX : CONVERT_DEEP;
}

// ── MATCH FLOW (Leo v0.15, the match radar job) ──────────────────────────────
//
// Measured over 2,000 matches per matchup (docs/gameplay15/radar.md), the old
// unseen match had 12.9 shots a game against the Premier League's ~25, no
// corners at all except the few you take yourself (real: ~10.5), a shot
// converting 19% of the time (real: ~11%), only a third of chances coming
// from a move that had passed through midfield, possession of 44% for a side
// far weaker than its opponent (real: 30-35%), and chances spread flat across
// the ninety minutes (real: goals rise towards the end). Every constant below
// is set against those numbers, and every one is read only with
// `inputs.matchFlow`, so the old match is untouched roll for roll.

/** Who wins a loose ball, tilted by quality (old: TURNOVER_EDGE 0.3). */
export const FLOW_TURNOVER_EDGE = 0.3;
/**
 * A MUCH STRONGER SIDE DOESN'T KEEP THE BALL FOR EVER (card M4, Harry, Dec 2026).
 * Up to FLOW_BALL_KNEE the gap counts in full; past it only FLOW_BALL_OVER of
 * it does. Measured (2,000 matches, 88 v 62 at home): 72.3% of the ball before
 * this, about 66% with it, as the old match had (real top v bottom: 62%).
 */
export const FLOW_BALL_KNEE = 0.4;
export const FLOW_BALL_OVER = 0.45;
export const flowBallEdge = (e: number) => {
  const a = Math.abs(e);
  return a <= FLOW_BALL_KNEE ? e : Math.sign(e) * (FLOW_BALL_KNEE + (a - FLOW_BALL_KNEE) * FLOW_BALL_OVER);
};
/** ...and does more with it instead: the better side turns more of its attacks
 *  into chances (old: 0.1), so it still wins as often and you see as many. */
export const FLOW_CHANCE_EDGE = 0.35;
/** Score effects from kick-off: the share of the late chase in force at 0'. */
export const FLOW_EARLY_CHASE = 0.4;
/** More happens late: chance rates × (FLOW_LATE_FROM + FLOW_LATE_SPAN × minute/90). */
export const FLOW_LATE_FROM = 0.7;
export const FLOW_LATE_SPAN = 0.6;
export const flowLate = (minute: number) => FLOW_LATE_FROM + FLOW_LATE_SPAN * Math.min(1, minute / 90);
/** Per minute in the final third / box with no chance worked: a speculative
 *  shot (a long effort, a snatched shot, one charged down). */
export const FLOW_SPEC_DEEP = 0.4;
export const FLOW_SPEC_BOX = 0.55;
/** ...and how often one goes in. Long efforts rarely do. */
export const FLOW_SPEC_CONVERT_DEEP = 0.03;
export const FLOW_SPEC_CONVERT_BOX = 0.07;
/** A shot that doesn't go in is turned behind for a corner this often. */
export const FLOW_CORNER_FROM_SHOT = 0.45;
/** A corner leads to a shot this often (Opta: about one in three)... */
export const FLOW_CORNER_SHOT = 0.3;
/** ...and that header goes in this often. */
export const FLOW_CORNER_CONVERT = 0.09;
/** A charged-down speculative shot that the attackers win back. */
export const FLOW_SPEC_KEEP = 0.6;
/** A move that ends in a missed shot: the attackers win the second ball
 *  back this often (more for the better side), and go again from outside
 *  the box. Without it every shot handed the ball over for a whole minute,
 *  so a side being battered still "had" 45% of the ball. */
export const FLOW_RECYCLE = 0.3;
export const FLOW_RECYCLE_EDGE = 0.3;
/** Per minute in the final third / box with no shot: a cross or a run turned
 *  behind for a corner. */
export const FLOW_CORNER_OPEN = 0.16;
/** A chance worked by a side that isn't you goes in this often under the
 *  match flow (old: 9% deep, 16% in the box, plus the moments of quality). */
export const FLOW_CONVERT_SCALE = 0.92;

const SPEC_USER = [
  "{club} from 25 yards... over. Well over.",
  "{club} hit it low... blocked.",
  "{club} from distance... straight at the keeper.",
  "{club} snatch at one. Wide.",
  "{club} get one away... charged down.",
  "{club} try to bend one... past the post.",
  "{club} have a go from there. No. Miles over.",
  "Oh, he's hit that early. {club}... wide.",
  "{club} shoot. It's hit a defender in the back.",
  "{club} from thirty yards. Why not? That's why not.",
  "Shot, {club}. Straight down the keeper's throat.",
  "{club} take one on the turn... dragged wide.",
  "Low and hard from {club}. Low, hard and wide.",
  "{club} half hit it. The keeper could catch that in his cap.",
  "{club} swing at it. It's gone out for a throw.",
  "There goes a shot from {club}. There goes a ball boy after it.",
  "{club} try one from the corner of the box. Blocked.",
  "He's shot! {club}... no. That's halfway up the stand.",
];
const SPEC_OPP = [
  "They go from 25 yards... over. Well over.",
  "They hit it low... blocked.",
  "They go from distance... straight at the keeper.",
  "They snatch at one. Wide.",
  "They get one away... charged down.",
  "They try to bend one... past the post.",
  "They have a go from there. No. Miles over.",
  "He's hit that early. Wide. They're cross with him.",
  "They shoot. It's hit a defender in the back.",
  "From thirty yards. Why not? That's why not.",
  "They hit one straight down the keeper's throat.",
  "They take one on the turn... dragged wide.",
];
/** A corner off a shot that didn't go in, and one won from a cross or a run. */
const CORNER_OFF_SHOT_USER = [
  "Took a nick. Corner, {club}.",
  "Got a touch on the way. {club} corner.",
  "He's given the corner. {club} will take it.",
  "Off somebody's shin, that. {club} corner.",
  "Corner, {club}. Nobody's owning up to the touch.",
  "And it's a corner. {club} jog over to take it.",
  "Corner, says the ref. {club} weren't going to argue.",
  "Deflected. Corner to {club}.",
  "Corner, though. {club} will have that.",
  "{club} get the corner. Fair play to the linesman.",
  "It's come off somebody. {club} corner.",
  "Corner to {club}. Goal kick, says the keeper. No, mate.",
  "{club} have got a corner out of it, at least.",
  "Ref's pointing at the flag. {club} corner.",
  "Bit lucky, but it's a corner. {club} take it.",
  "Off a heel. {club} corner.",
  "Defender's holding his hands up. Corner, {club}.",
  "Corner. {club} send the big ones forward.",
];
const CORNER_OFF_SHOT_OPP = [
  "Took a nick. Corner to them.",
  "Got a touch on the way. Their corner.",
  "He's given them the corner.",
  "Off somebody's shin, that. Their corner.",
  "Deflected. Corner. Everybody back.",
  "Corner to them, though.",
  "They get the corner. The bench aren't having it.",
  "It's come off somebody. Corner to them.",
  "Corner. They're all jogging up for it.",
];
const CORNER_WON_USER = [
  "Behind it goes. {club} corner.",
  "{club} have got a corner.",
  "{club} cross... blocked. Corner.",
  "Whipped in by {club}, headed behind. Corner.",
  "{club} down the side. Off a shin. Corner.",
  "Put behind, nice and safe. {club} corner.",
  "{club} win a corner. The centre-halves are jogging up.",
  "Corner, {club}. Here come the big lads.",
  "{club} keep it in... just... corner.",
];
const CORNER_WON_OPP = [
  "Behind it goes. Their corner.",
  "They've got a corner.",
  "They cross... blocked. Corner.",
  "Headed behind. Corner to them.",
  "They win a corner. Everybody pick somebody up.",
];
const CORNER_SHOT_USER = [
  "{club} corner... he's up... over the bar.",
  "Flicked on from {club}'s corner... wide.",
  "{club} get a head on the corner. The keeper's got it.",
  "In it comes... free header for {club}... oh, he's put it wide.",
  "It's dropped in the box... {club}... cleared off the line!",
  "Punched away... back in from {club}... over.",
  "{club}'s big man gets up. Wide. Big man's not happy.",
  "Near post... {club} get a toe on it. Side netting.",
];
const CORNER_SHOT_OPP = [
  "Their corner... he's up... over the bar.",
  "Flicked on from their corner... wide.",
  "They get a head on the corner. The keeper's got it.",
  "In it comes... he's on his own... headed wide. Phew.",
  "It's dropped in the box... cleared off the line!",
];
/** The other side: half their lines "they", half by name (as above). */
const named = (they: string[], club: string[]) => [...they, ...club];
const SPEC_OPP_ALL = named(SPEC_OPP, SPEC_USER);
const CORNER_OFF_SHOT_OPP_ALL = named(CORNER_OFF_SHOT_OPP, CORNER_OFF_SHOT_USER);
const CORNER_WON_OPP_ALL = named(CORNER_WON_OPP, CORNER_WON_USER);
const CORNER_SHOT_OPP_ALL = named(CORNER_SHOT_OPP, CORNER_SHOT_USER);
twins(SPEC_USER, SPEC_OPP); twins(CORNER_SHOT_USER, CORNER_SHOT_OPP); twins(CORNER_OFF_SHOT_USER, CORNER_OFF_SHOT_OPP.slice(0, 4)); // "They" lines past these have no twin
twins(CORNER_WON_USER.slice(0, 3), CORNER_WON_OPP.slice(0, 3));

/**
 * Match flow: a shot that didn't go in may be turned behind for a corner,
 * and a corner may bring a header. Pushes the lines and moves the score. The
 * move ends either way — the defending side clears or the keeper restarts.
 * Returns true if the corner's header went in.
 */
function flowCorner(state: HiddenMatchState, attacker: Side, rng: () => number, events: HiddenMatchEvent[], won = false): boolean {
  if (!won && rng() >= FLOW_CORNER_FROM_SHOT) return false;
  const opp = attacker === "opponent";
  events.push({ minute: state.minute, text: freshLine(state, won ? (opp ? CORNER_WON_OPP_ALL : CORNER_WON_USER) : (opp ? CORNER_OFF_SHOT_OPP_ALL : CORNER_OFF_SHOT_USER), rng), isOpponent: opp, corner: true });
  if (rng() >= FLOW_CORNER_SHOT) return false;
  if (rng() < FLOW_CORNER_CONVERT) {
    if (opp) { state.oppScore += 1; state.momentum = clamp1(state.momentum - 0.3); events.push({ minute: state.minute, text: "⚽ They score!", isGoal: true, shot: true }); }
    else { state.userScore += 1; state.momentum = clamp1(state.momentum + 0.3); events.push({ minute: state.minute, text: "⚽ Your side score!", isGoal: true, teammateGoal: true, shot: true }); }
    return true;
  }
  events.push({ minute: state.minute, text: freshLine(state, opp ? CORNER_SHOT_OPP_ALL : CORNER_SHOT_USER, rng), isOpponent: opp, shot: true });
  return false;
}

/** Match flow: a move is over. A missed one may be recycled — the attackers
 *  win the second ball and go again from a zone further out. */
function flowEndOfMove(state: HiddenMatchState, scored: boolean, attacker: Side, edge: number, rng: () => number) {
  const own = flowBallEdge(attacker === "user" ? edge : -edge);
  if (!scored && rng() < Math.max(0.05, Math.min(0.6, FLOW_RECYCLE + FLOW_RECYCLE_EDGE * own))) {
    state.possession = attacker;
    state.zone = shift(state.zone, attacker === "user" ? -1 : 1);
    return;
  }
  endOfMove(state, scored, attacker);
}

export function newMatch(rng: () => number = Math.random): HiddenMatchState {
  return {
    minute: 0,
    possession: rng() < 0.5 ? "user" : "opponent",
    zone: "middle",
    momentum: 0,
    userScore: 0,
    oppScore: 0,
    // Kick-off is treated as though you had already been waiting a while, so the
    // first thing you do in a match happens in the opening minutes. Starting at
    // zero meant the starve bonus only began at minute ten, and matches were
    // routinely twenty minutes old — and sometimes two goals down — before you
    // had touched the ball once.
    sinceInvolved: 14,
    lane: "centre",
    sinceTurnover: 99,
    turnoverZone: "middle",
  };
}

/** The lane's random walk: mostly holds, sometimes shifts a channel. */
export function stepLane(lane: Lane, rng: () => number): Lane {
  const r = rng();
  if (r < 0.6) return lane;
  const order: Lane[] = ["left", "centre", "right"];
  const i = order.indexOf(lane);
  const to = r < 0.8 ? i - 1 : i + 1;
  return order[Math.max(0, Math.min(2, to))];
}

/**
 * Which chances make sense from a given area of the pitch.
 *
 * This is the join between simulation and gameplay. A one-on-one cannot happen
 * from your own half, and a midfield pass in the six-yard box would be absurd —
 * so the zone the move reached decides what you are asked to solve.
 */
export function kindsForZone(zone: Zone, lane: Lane = "centre"): ScenarioKind[] {
  const wide = lane !== "centre";
  switch (zone) {
    case "box":
      // A wide lane in the box is a byline, a cutback and a tight angle; the
      // middle of it is a one-on-one and a finish. Splitting these was the
      // fix for byline_cross being a 1% accident despite being one of the
      // most common real chances a wide player gets.
      return wide
        ? ["cutback", "byline_cross", "tight_angle", "header", "volley"]
        : ["one_on_one", "volley", "header", "tight_angle"];
    case "attacking":
      return wide
        ? ["byline_cross", "cutback", "through_ball", "long_range"]
        : ["through_ball", "long_range", "one_on_one", "cutback"];
    case "middle":
      return ["through_ball", "midfield_pass", "buildup", "long_range"];
    case "defensive":
      return ["midfield_pass", "buildup"];
    case "own_box":
      return ["buildup"];
  }
}

const shift = (zone: Zone, by: number): Zone => {
  const i = ZONE_ORDER.indexOf(zone);
  return ZONE_ORDER[Math.max(0, Math.min(ZONE_ORDER.length - 1, i + by))];
};

const clamp1 = (n: number) => Math.max(-1, Math.min(1, n));

/**
 * Advance one minute.
 *
 * Returns the events that minute produced and, when the football justifies it,
 * a request for the player to take over.
 */
/** The energy mode in force at this minute — the latest switch at or before
 *  it, otherwise the mode the run started on. */
export function modeAt(inputs: HiddenMatchInputs, minute: number): "low" | "medium" | "high" | undefined {
  let mode = inputs.energyMode;
  let at = -Infinity;
  for (const c of inputs.energyModeChanges ?? []) {
    if (c.minute <= minute && c.minute >= at) { mode = c.mode; at = c.minute; }
  }
  return mode;
}

export function tick(
  state: HiddenMatchState,
  inputs: HiddenMatchInputs,
  rng: () => number,
): { events: HiddenMatchEvent[]; request: ScenarioRequest | null } {
  const u0 = state.userScore, o0 = state.oppScore;
  const out = tickMinute(state, inputs, rng);
  if (inputs.matchFlow && !inputs.farewell) {
    // Cards (cards.ts). A foul that gives you a penalty or a free kick at goal
    // is often one; the rest come from the ordinary run of play.
    const bad = !!out.request && out.request.pattern === "set_piece" && (out.request.kinds[0] === "penalty" || out.request.kinds[0] === "free_kick");
    const side = bad ? (rng() < BAD_FOUL_CARD ? "opponent" : null)
      : cardThisMinute(state.minute, state.possession, clamp1((inputs.teamStrength - inputs.oppStrength) / 40), rng);
    const e = side && showCard(state, side, rng);
    if (e) out.events.push(e);
  }
  if (state.radarTrace) state.radarTrace.set(state.minute, radarTickOf(state, out.events, !!out.request, u0, o0));
  return out;
}

/** A card for this side now: kept in the match, and its line. Also called by
 *  the match screen when a man brings YOU down. Null: nothing came of it. */
export function showCard(state: HiddenMatchState, side: CardSide, rng: () => number): HiddenMatchEvent | null {
  const b = book(state.bookings, side, state.minute, rng);
  if (!b) return null;
  state.bookings = b.bookings;
  return { minute: state.minute, text: b.text, isOpponent: side === "opponent", card: b.card };
}

/** What the radar needs from a minute. Reads the events; draws no random number. */
function radarTickOf(state: HiddenMatchState, events: HiddenMatchEvent[], yours: boolean, u0: number, o0: number): RadarTick {
  const t: RadarTick = {
    minute: state.minute, possession: state.possession, zone: state.zone, lane: state.lane ?? "centre", momentum: state.momentum,
  };
  if (state.userScore > u0) t.goal = "user";
  else if (state.oppScore > o0) t.goal = "opponent";
  for (const e of events) {
    const side: Side = e.isGoal ? (e.teammateGoal ? "user" : "opponent") : e.isOpponent ? "opponent" : "user";
    if (e.corner) t.corner = side;
    if (e.isGoal || e.shot || CHANCE_LINES.has(e.text)) t.shot = side;
  }
  if (t.goal) t.shot = t.goal;
  if (yours) t.yours = true;
  return t;
}

function tickMinute(
  state: HiddenMatchState,
  inputs: HiddenMatchInputs,
  rng: () => number,
): { events: HiddenMatchEvent[]; request: ScenarioRequest | null } {
  const events: HiddenMatchEvent[] = [];
  state.minute += 1;
  state.sinceInvolved += 1;
  // Your missed chance ends like a team-mate's (see HiddenMatchState.missedMove).
  if (state.missedMove) {
    state.missedMove = false;
    if (inputs.matchFlow) {
      const q = clamp1((inputs.teamStrength - inputs.oppStrength) / 40);
      const h = inputs.home === false ? -HOME_EDGE : inputs.home === true ? HOME_EDGE : 0;
      const cornerGoal = flowCorner(state, "user", rng, events);
      // endOfMove already gave them the ball; the recycle can win it back.
      state.possession = "user";
      flowEndOfMove(state, cornerGoal, "user", clamp1(q + h), rng);
      // A second ball won after YOUR miss is won on the edge of their box, not
      // back in midfield (22 Oct 2026, Harry: "barely any highlights"). Sent back
      // to midfield, piece 4 cost you 3-4% of your chances (1,500 matches a
      // side, Match flow New: even 6.47 -> 6.29, stronger 7.92 -> 7.61); won on
      // the edge they are back (6.46, 7.84). scripts/star-sandbox/highlights-measure.mts.
      if (state.possession === "user") state.zone = "attacking";
    }
  }
  // The lane walks every tick; the transition read needs to know how long ago
  // the ball changed hands and how far it has travelled since.
  state.lane = stepLane(state.lane ?? "centre", rng);
  state.sinceTurnover = (state.sinceTurnover ?? 99) + 1;

  // Relative quality, -1..1. Drives who tends to hold the ball and move it
  // forward WITHOUT deciding anything outright — upsets stay possible.
  const quality = clamp1((inputs.teamStrength - inputs.oppStrength) / 40);
  const home = inputs.home === false ? -HOME_EDGE : inputs.home === true ? HOME_EDGE : 0;

  // Who needs a goal. Ramps in over the closing half hour rather than switching
  // on, so the match tilts gradually the way a real one does.
  const urgency = state.minute < LATE_FROM
    ? 0
    : Math.min(1, (state.minute - LATE_FROM) / (90 - LATE_FROM));
  const behindBy = state.oppScore - state.userScore;
  const flow = !!inputs.matchFlow;
  // Match flow: score effects from kick-off (a side behind pushes, a side in
  // front sits deeper), growing to the full late chase.
  const chase = (flow ? FLOW_EARLY_CHASE + (1 - FLOW_EARLY_CHASE) * urgency : urgency) * clamp1(behindBy / 2) * CHASE_EDGE;
  // Added time and chasing: everyone forward. See FERGIE_*.
  const lateCharge = !!inputs.fergie && state.minute > inputs.fergie.from && state.minute <= inputs.fergie.to
    && ((behindBy >= 1 && behindBy <= 2)
      || (behindBy === 0 && !!inputs.home && inputs.teamStrength > inputs.oppStrength));

  // Ten men (cards.ts): less of the ball, fewer chances, more given away.
  const down = menDown(state.bookings);
  const extraMen = down.opponent - down.user;

  const edge = clamp1(quality + home + chase + (lateCharge ? FERGIE_EDGE : 0) + extraMen * TEN_MEN_EDGE);
  // Match flow: how far that tilts who has the ball (M4: a big gap counts less).
  const ballEdge = flow ? flowBallEdge(edge) : edge;
  if (lateCharge && !state.chargeAnnounced) {
    state.chargeAnnounced = true;
    events.push({ minute: state.minute, text: "{club} have sent everybody up. Even the keeper's asking.", isOpponent: false });
  }

  // ── Possession ──
  if (rng() < TURNOVER) {
    const userWins = rng() < 0.5 + ballEdge * (flow ? FLOW_TURNOVER_EDGE : TURNOVER_EDGE) + state.momentum * 0.1 + contextRegain(state, inputs, flow ? flowBallEdge(quality) : quality);
    const next: Side = userWins ? "user" : "opponent";
    if (next !== state.possession) {
      state.possession = next;
      if (next === "user") { state.sinceTurnover = 0; state.turnoverZone = state.zone; state.turnoverMoved = false; }
      if (lateCharge && next === "opponent" && rng() < FERGIE_COUNTER) {
        // Caught with men forward: they break into the space you left.
        state.zone = shift(state.zone, -2);
        if (rng() < 0.5) events.push({ minute: state.minute, text: COUNTER_OPP[Math.floor(rng() * COUNTER_OPP.length)], isOpponent: true });
      } else if (rng() < 0.5) {
        // Half of turnovers are a clearance or a counter, which moves the ball;
        // the rest are won on the spot and leave it where it was.
        state.zone = shift(state.zone, next === "user" ? 1 : -1);
        if (next === "user") state.turnoverMoved = true;
      }
    }
  }

  // ── Territory ──
  // The side in possession tries to advance. Progress is likelier for the
  // better team and for whoever has momentum.
  const userHasIt = state.possession === "user";
  const dir = userHasIt ? 1 : -1;
  const drive = (DRIVE + (userHasIt ? edge : -edge) * 0.03
    + (userHasIt ? state.momentum : -state.momentum) * 0.06) * ENTRY[shift(state.zone, dir)];

  const pushing = lateCharge && userHasIt;
  if (rng() < drive * (pushing ? FERGIE_PUSH : 1)) state.zone = shift(state.zone, dir);
  else if (rng() < RETREAT * (pushing ? 0.35 : 1)) state.zone = shift(state.zone, -dir);

  // ── Momentum ──
  // Builds for whoever is camped in a dangerous area, and always decays toward
  // level, so no side stays on top forever without earning it.
  const attackerDanger = userHasIt ? USER_DANGER : OPP_DANGER;
  if (attackerDanger.includes(state.zone)) {
    state.momentum += (state.zone === "box" || state.zone === "own_box" ? 0.08 : 0.05) * dir;
  }
  state.momentum = clamp1(state.momentum * 0.94);

  // ── Does this minute produce a chance? ──
  const inBox = state.zone === "box" || state.zone === "own_box";
  const danger = attackerDanger.includes(state.zone);
  if (danger) {
    const tenMen = Math.pow(TEN_MEN_AGAINST, userHasIt ? extraMen : -extraMen);
    const rate = (inBox ? CHANCE_BOX : CHANCE_DEEP)
      * (1 + (userHasIt ? edge : -edge) * (flow ? FLOW_CHANCE_EDGE : 0.1))
      * (1 + Math.max(0, userHasIt ? state.momentum : -state.momentum) * 0.2)
      * (lateCharge ? (userHasIt ? FERGIE_CHANCES : FERGIE_EXPOSED) : 1)
      // Playstyle: dropping deep, your side concedes a little less; staying
      // up, a little more (v0.26). Balanced or no context: × 1.
      * (!userHasIt && inputs.context ? PLAYSTYLE_CONCEDE[playstyleAt(inputs.context, state.minute)] : 1)
      // Match flow: more happens late, as legs go.
      * (flow ? flowLate(state.minute) : 1)
      * tenMen;

    // One roll decides both, so Medium and Low use the random stream exactly
    // as before; only High has the extra slice above the normal rate.
    const chanceRoll = rng();
    // The farewell match makes High's extra chances too: it is your day, and
    // the side plays for you (Leo, 6 Oct 2026; a playtest saw 2 or 3 chances
    // by 85' without them).
    const highExtra = userHasIt && (modeAt(inputs, state.minute) === "high" || inputs.farewell)
      ? rate * (HIGH_MODE_EXTRA - 1) : 0;
    // A late sub's fresh legs make extra chances of their own (item 24).
    const subExtra = userHasIt && inputs.lateSub ? rate * lateSubExtra(inputs.lateSub) : 0;
    if (chanceRoll >= rate && chanceRoll < rate + highExtra + subExtra) {
      const req = buildRequest(state, rng, inputs, lateCharge);
      if (req) {
        state.sinceInvolved = 0;
        return { events, request: req };
      }
    }
    if (chanceRoll < rate) {
      // ── A penalty, won in the move itself (v0.15 item 6) ──
      // Before anyone asks whether the chance is yours: a foul in the box is a
      // foul in the box, whoever was on the ball. Only with `livePenalties`,
      // so the roll — and every roll after it — is exactly as before without.
      if (userHasIt && inputs.livePenalties && state.zone === "box" && rng() < PENALTY_WON_IN_BOX) {
        return {
          events,
          request: {
            zone: "box", kinds: ["penalty"], lane: "centre", pattern: "set_piece",
            reason: "He's down in the box! Penalty!", penaltyWon: true,
          },
        };
      }
      if (userHasIt) {
        // Your team has worked one. Are you the one on the end of it?
        // Skill raises how often the move finds you.
        // Energy no longer changes this (22 Sep 2026: "it should not affect
        // the chances coming to you"). The +0.08 is the fixed amount a fresh
        // player always had, so Medium plays exactly as before; the energy
        // MODE scales the whole thing below.
        const mode = modeAt(inputs, state.minute);
        const modeScale = (mode === "high" ? HIGH_MODE_CHANCES
          : mode === "low" ? LOW_MODE_CHANCES : 1)
          * (inputs.talisman ? TALISMAN_CHANCES : 1);
        const baseInvolvement = (0.36
          + (inputs.playerSkill / 100) * 0.26
          + 0.08
          // A long spell without the ball nudges it up, so you are never
          // stranded watching for a quarter of an hour.
          + Math.min(0.3, Math.max(0, state.sinceInvolved - 10) * 0.025)) * modeScale;
        // Coming off the bench: fresh legs against tired opponents, and a
        // real impact sub gets on the ball MORE than his share in the time
        // he's got, not less. Reported directly — one chance in nineteen
        // minutes on as a substitute read as nothing to show for coming on
        // at all. Capped so it stays a real edge and not a guarantee.
        // Two separate multipliers on top of the existing roll: where on the
        // pitch this position is used, and which lane it lives in.
        const pulled = baseInvolvement
          * positionPull(inputs.position, state.zone)
          * lanePull(inputs.position, state.lane)
          // v0.26: team-mates, fans and playstyle (1 with no context).
          * (inputs.context
            ? relationshipInvolvement(inputs.context, inputs.home)
              * playstylePull(playstyleAt(inputs.context, state.minute), state.zone, quality)
            : 1);
        // Item 24: once a sub is actually on, the later he came on, the likelier
        // the ball finds him (his chances squeezed into the minutes left).
        const involvement = inputs.farewell ? FAREWELL_INVOLVEMENT
          : inputs.lateSub ? Math.min(0.95, pulled * lateSubInvolvement(inputs.lateSub))
          : inputs.impactSub ? Math.min(0.92, pulled * 1.5) : Math.min(0.95, pulled);

        if (rng() < involvement) {
          const req = buildRequest(state, rng, inputs, lateCharge);
          if (req) {
            state.sinceInvolved = 0;
            return { events, request: req };
          }
          // A set piece you don't take. buildRequest returned nothing, so it
          // falls to a team-mate exactly like any other chance that isn't
          // yours — see the participation gate. Deliberately NOT re-rolled
          // into a different kind of chance for you: a corner is a corner
          // whether or not you're the one on it.
        }

        // It fell to someone else. Reported either way, so the match reads as a
        // match rather than as a highlight reel of your own touches.
        const scored = rng() < convertRate(inBox ? CONVERT_BOX : CONVERT_DEEP, rng) * (flow ? FLOW_CONVERT_SCALE : 1)
          * (inputs.context ? PLAYSTYLE_FORWARD[playstyleAt(inputs.context, state.minute)] : 1);
        if (scored) {
          state.userScore += 1;
          state.momentum = clamp1(state.momentum + 0.3);
          events.push({ minute: state.minute, text: "⚽ Your side score!", isGoal: true, teammateGoal: true, ...(flow ? { shot: true } : {}) });
        } else {
          events.push({ minute: state.minute, text: freshLine(state, MISS_USER_ALL, rng, { side: "user", what: "miss" }), isOpponent: false, ...(flow ? { shot: true } : {}) });
        }
        const cornerGoal = !scored && flow && flowCorner(state, "user", rng, events);
        if (flow) flowEndOfMove(state, scored || cornerGoal, "user", edge, rng);
        else endOfMove(state, scored, "user");
      } else {
        const scored = rng() < convertRate(inBox ? CONVERT_BOX : CONVERT_DEEP, rng) * (flow ? FLOW_CONVERT_SCALE : 1);
        if (scored) {
          state.oppScore += 1;
          state.momentum = clamp1(state.momentum - 0.3);
          events.push({ minute: state.minute, text: "⚽ They score!", isGoal: true, ...(flow ? { shot: true } : {}) });
        } else {
          events.push({ minute: state.minute, text: freshLine(state, MISS_OPP_ALL, rng, { side: "opponent", what: "miss" }), isOpponent: true, ...(flow ? { shot: true } : {}) });
        }
        const cornerGoal = !scored && flow && flowCorner(state, "opponent", rng, events);
        if (flow) flowEndOfMove(state, scored || cornerGoal, "opponent", edge, rng);
        else endOfMove(state, scored, "opponent");
      }
      return { events, request: null };
    }
    // ── Match flow: a speculative shot ──
    // No chance worked this minute, but a side camped in the final third gets
    // shots away anyway: from range, snatched, charged down. Low quality, so
    // they add shots and corners far more than goals. Only with matchFlow.
    if (flow && rng() < (inBox ? FLOW_SPEC_BOX : FLOW_SPEC_DEEP) * flowLate(state.minute) * tenMen) {
      const attacker: Side = userHasIt ? "user" : "opponent";
      const opp = !userHasIt;
      // Playstyle (M64): men forward or men back shows in these too, both ways.
      const ps = inputs.context ? playstyleAt(inputs.context, state.minute) : "balanced";
      if (rng() < (inBox ? FLOW_SPEC_CONVERT_BOX : FLOW_SPEC_CONVERT_DEEP) * (opp ? PLAYSTYLE_CONCEDE[ps] : PLAYSTYLE_FORWARD[ps])) {
        if (opp) { state.oppScore += 1; state.momentum = clamp1(state.momentum - 0.3); events.push({ minute: state.minute, text: "⚽ They score!", isGoal: true, shot: true }); }
        else { state.userScore += 1; state.momentum = clamp1(state.momentum + 0.3); events.push({ minute: state.minute, text: "⚽ Your side score!", isGoal: true, teammateGoal: true, shot: true }); }
        endOfMove(state, true, attacker);
        return { events, request: null };
      }
      events.push({ minute: state.minute, text: freshLine(state, opp ? SPEC_OPP_ALL : SPEC_USER, rng), isOpponent: opp, shot: true });
      const cornerGoal = flowCorner(state, attacker, rng, events);
      // Charged down and won back now and then; otherwise the move is over.
      if (cornerGoal || rng() >= FLOW_SPEC_KEEP) flowEndOfMove(state, cornerGoal, attacker, edge, rng);
      return { events, request: null };
    }
    // ── Match flow: a cross or a run turned behind ──
    if (flow && rng() < FLOW_CORNER_OPEN) {
      const attacker: Side = userHasIt ? "user" : "opponent";
      const cornerGoal = flowCorner(state, attacker, rng, events, true);
      flowEndOfMove(state, cornerGoal, attacker, edge, rng);
      return { events, request: null };
    }
  }

  // ── Dropping off for it (Kane-style; only with `deepTouches`) ──
  if (inputs.deepTouches && userHasIt && (state.zone === "middle" || state.zone === "attacking")
      && state.sinceInvolved >= DEEP_TOUCH_GAP
      && rng() < DEEP_TOUCH * (DEEP_TOUCH_PULL[inputs.position ?? ""] ?? 1)) {
    state.sinceInvolved = 0;
    const lane = state.lane ?? "centre";
    return {
      events,
      request: {
        zone: state.zone,
        kinds: weightKinds(kindsForZone(state.zone, lane), state, inputs),
        lane,
        pattern: "settled",
        reason: state.zone === "middle" ? "You drop off for it, and here it is" : "You've found a bit of room, and here's the ball",
      },
    };
  }

  // ── Coming to get it ──
  // If the match has ignored you for a long time, you go and find the ball
  // yourself rather than waiting for a chance that may never arrive. What you
  // get is whatever the zone justifies, so from your own half this is a
  // build-up pass, not a one-on-one — which is also how a defender or a holding
  // midfielder gets a game at all.
  // Gated by the same position pull as everything else. Without it, making a
  // striker less involved in midfield made things WORSE, not better: he
  // starved more often, and every starved minute came back as a build-up pass
  // from his own half. Measured, that pushed a striker's build-up share UP
  // from 10.6% to 11.0% while the change was supposed to cut it. A striker
  // drops in to get the ball in the final third, not on his own 18-yard line.
  // Playstyle Defensive (v0.26): you drop into midfield and are on the ball
  // in the build-up — more often the stronger they are. Only rolled on
  // Defensive, so every other game uses the random stream exactly as before.
  const style = inputs.context ? playstyleAt(inputs.context, state.minute) : "balanced";
  if (style === "defensive" && userHasIt && (state.zone === "middle" || state.zone === "defensive")
      && rng() < DEF_DROP_RATE * (1 + DEF_UNDERDOG * Math.max(0, -quality))
        * relationshipInvolvement(inputs.context, inputs.home)) {
    state.sinceInvolved = 0;
    const lane = state.lane ?? "centre";
    return {
      events,
      request: {
        zone: state.zone,
        kinds: weightKinds(kindsForZone(state.zone, lane), state, inputs),
        lane,
        pattern: "settled",
        reason: "You go deep and fetch it yourself",
      },
    };
  }
  if (userHasIt && state.sinceInvolved >= STARVED_MIN && state.zone !== "own_box"
      && rng() < 0.45 * positionPull(inputs.position, state.zone) * (style === "attacking" ? ATT_STARVE : 1)) {
    state.sinceInvolved = 0;
    return {
      events,
      request: {
        zone: state.zone,
        kinds: weightKinds(kindsForZone(state.zone), state, inputs),
        reason: "You've not had a kick for ages. You go and get it",
      },
    };
  }

  // Quiet minute. Reported sparingly — a line every minute would be noise.
  // Attributed to whoever actually has the ball right now, not to nobody.
  if (rng() < 0.22) {
    events.push({ minute: state.minute, text: quietLine(state, rng), isOpponent: !userHasIt });
  }

  return { events, request: null };
}

/**
 * v0.26: the extra tilt on who wins a turnover. The gap counts most when the
 * opponent has the ball — the bigger it is against you, the less often you
 * get it back. Plus the playstyle and, at home, the crowd. 0 with no context.
 */
function contextRegain(state: HiddenMatchState, inputs: HiddenMatchInputs, quality: number): number {
  const ctx = inputs.context;
  if (!ctx) return 0;
  const regaining = state.possession === "opponent";
  let t = quality * (regaining ? GAP_REGAIN : GAP_KEEP);
  if (regaining) {
    t += PLAYSTYLE_REGAIN[playstyleAt(ctx, state.minute)];
    if (inputs.home === true && ctx.fanRelationship !== undefined) t += lean(ctx.fanRelationship) * FAN_REGAIN;
  }
  return t;
}

/**
 * A move has finished. A goal restarts from the centre circle; anything else
 * leaves the defending side to build from their own goal, which is why the
 * ball changes hands but stays where it was.
 */
function endOfMove(state: HiddenMatchState, scored: boolean, attacker: Side) {
  state.possession = attacker === "user" ? "opponent" : "user";
  if (scored) state.zone = "middle";
}

/**
 * What chance the match is handing you — or null when the moment happened but
 * it wasn't yours (a corner you don't take; see the participation gate). The
 * caller resolves a null through the ordinary team-mate path.
 */
function buildRequest(state: HiddenMatchState, rng: () => number, inputs: HiddenMatchInputs, lateCharge = false): ScenarioRequest | null {
  // Sometimes the ball simply arrives at your feet with grass in front of you.
  // Only from the middle and the final third, because a run at goal has to have
  // somewhere to run TO, and likelier for a quick player — the space is the
  // reason the chance exists.
  if (state.zone === "middle" || state.zone === "attacking") {
    const quick = Math.max(0, Math.min(1, (inputs.pace ?? 50) / 100));
    const dribbleBias = inputs.position ? (POSITION_DRIBBLE[inputs.position] ?? 1) : 1;
    if (rng() < DRIBBLE_CHANCE * (0.7 + quick * 0.6) * dribbleBias) {
      return {
        zone: state.zone,
        kinds: ["one_on_one"],
        dribble: true,
        reason: "You've got it, and there's grass in front of you",
      };
    }
  }

  // ── Dead balls ──
  //
  // They used to be a weight in a table, so a corner could arrive out of open
  // play with nothing behind it; the move has to reach a dangerous area first
  // and then break down. That part was right and is kept.
  //
  // What was wrong was how rarely it happened, and it took measuring to see.
  // Over three hundred simulated matches the old numbers produced 0.14 penalties
  // and 0.15 free kicks PER MATCH — one of each every seven games — and on top
  // of that a player without the duty has his handed to somebody else, so a
  // career could genuinely run for a season without the player ever taking one.
  // Reported as exactly that: "penalties don't really seem to exist".
  //
  // Three independent rolls now rather than one shared one. The single `dead`
  // roll meant the three were competing for the same slice of probability — a
  // penalty could only ever come out of the bottom 5% that a corner was also
  // trying to claim, so raising one silently lowered another.
  //
  // Corners are also no longer allowed to arrive from your own defensive third,
  // which the old unzoned `dead < 0.18` permitted: the ball was in your own box
  // and the game gave you a corner to attack.
  //
  // ── …and why the three of them used to swamp the highlight mix ──
  //
  // Each branch returned a SINGLE-kind request, which `pickScenarioKindFrom`
  // can only ever resolve one way — so a set piece was the one chance in the
  // game that bypassed position weighting entirely. Measured over 400
  // simulated matches for a striker, corners were 15.2% of every highlight he
  // saw: the single most common thing in the game, for a man whose own corner
  // weight is 2 against a box's 69.
  //
  // THE PARTICIPATION GATE (spec §4.1). Winning a corner is not the same
  // question as being the one who takes it. The rate at which a dead ball is
  // WON drops only slightly (corner 0.24 → 0.16); on top of it, whether it
  // becomes YOUR chance is a separate roll against the position's own duty
  // share. A failed gate does NOT fall through to a different kind of chance:
  // the corner still happens, it is just taken by somebody else, and resolves
  // through tick()'s ordinary team-mate path.
  //
  // SET_PIECE_DUTY mirrors POSITION_WEIGHTS' penalty/free_kick/corner columns
  // (canvasEngine.ts). It is duplicated rather than imported because that
  // table is not exported and canvasEngine.ts is not to be modified; if one
  // ever changes, change both.
  const SET_PIECE_DUTY: Record<string, { penalty: number; free_kick: number; corner: number }> = {
    ST: { penalty: 5, free_kick: 3, corner: 2 }, CAM: { penalty: 3, free_kick: 5, corner: 2 },
    LW: { penalty: 2, free_kick: 3, corner: 6 }, RW: { penalty: 2, free_kick: 3, corner: 6 },
    CM: { penalty: 2, free_kick: 6, corner: 4 }, LM: { penalty: 2, free_kick: 4, corner: 6 },
    RM: { penalty: 2, free_kick: 4, corner: 6 }, CDM: { penalty: 2, free_kick: 6, corner: 3 },
    CB: { penalty: 1, free_kick: 3, corner: 8 }, LB: { penalty: 1, free_kick: 3, corner: 8 },
    RB: { penalty: 1, free_kick: 3, corner: 8 }, GK: { penalty: 0, free_kick: 0, corner: 1 },
  };
  const DEFAULT_DUTY = { penalty: 3, free_kick: 5, corner: 6 };
  const takesIt = (kind: "penalty" | "free_kick" | "corner"): boolean => {
    // Mikey, 20 Oct 2026: a corner is yours only if your strongest delivery
    // reaches the middle of the box (lib/star/cornerReach.ts). Checked first,
    // so even the farewell match hands a short-kicking taker's corners on.
    if (kind === "corner" && inputs.canTakeCorners === false) return false;
    if (!inputs.position) return true;   // an old caller is byte-identical
    // The farewell match: every set piece is yours (farewellDuties). Without
    // this a striker took 3 free kicks in 8 and 1 corner in 4.
    if (inputs.farewell) return true;
    const w = (SET_PIECE_DUTY[inputs.position] ?? DEFAULT_DUTY)[kind];
    // The better your free-kick rating, the more often the free kicks and
    // corners are yours (Mikey, 25 Sep 2026). 40, where a career starts, is
    // exactly the old share; 100 is half as many again; below 40 a little
    // less. Penalties keep their own duty rule (setPieces.ts).
    const fk = inputs.freeKick;
    const taker = kind === "penalty" || fk === undefined
      ? 1
      : Math.max(0.7, 1 + (Math.min(100, Math.max(0, fk)) - 40) / 60 * 0.5);
    return rng() < Math.max(0.15, Math.min(0.9, (w / 8) * taker));
  };
  const lane = state.lane ?? "centre";
  // A penalty keeps its own rate and its own gate (the duty is the taker's).
  // With `livePenalties` they are won in tick() instead, in any move, and
  // this roll is not made at all (so they are never counted twice).
  if (!inputs.livePenalties && state.zone === "box" && rng() < 0.085) {
    return takesIt("penalty")
      ? { zone: state.zone, kinds: ["penalty"], lane: "centre", pattern: "set_piece", reason: "You're down in the box. Penalty!" }
      : null;
  }
  if (state.zone === "attacking" && rng() < 0.215) {
    return takesIt("free_kick")
      ? { zone: state.zone, kinds: ["free_kick"], lane, pattern: "set_piece", reason: "Fouled, right on the edge of the box" }
      : null;
  }
  if ((state.zone === "attacking" || state.zone === "box") && rng() < 0.16) {
    return takesIt("corner")
      ? { zone: state.zone, kinds: ["corner"], lane, pattern: "set_piece", reason: "Cross... turned behind. Corner" }
      : null;
  }

  // ── Settled, or a break? ──
  //
  // A transition is the ball having just changed hands and the move having
  // genuinely travelled since — never a roll inside the formula (spec H11).
  // Capped so it stays the ~10% of shots Opta measures rather than becoming
  // the default state of the match.
  const advanced = ZONE_ORDER.indexOf(state.zone) - ZONE_ORDER.indexOf(state.turnoverZone ?? state.zone);
  const pattern: ChancePattern =
    (state.sinceTurnover ?? 99) <= 2 && advanced >= 1 && rng() < 0.55 ? "transition" : "settled";

  // ── More long shots when the game asks for them (Harry's long-range
  // rules, 26 Sep 2026) ── chasing the game, or a side far better than the
  // one parked in front of it, shoots from range more. Measured on the
  // instrumented match: game state had no effect at all, and a much stronger
  // side got FEWER long shots (ST 4.7% at 85 v 60 against 7.1% at 60 v 85),
  // backwards from real football. Doubling its weight where the zone already
  // offers it takes a CAM chasing from 60' from 11.9% to 18.0% of his
  // chances, and adds only 0.5-1 point overall.
  // Added time and chasing: more often than not it's launched into the box —
  // the chance is the one a zone further up would give. See FERGIE_BOX.
  const launched = lateCharge && state.zone !== "box" && rng() < FERGIE_BOX;
  const kinds = kindsForZone(launched ? shift(state.zone, 1) : state.zone, lane);
  const chasing = state.minute >= 60 && state.userScore < state.oppScore;
  const lowBlock = inputs.teamStrength - inputs.oppStrength >= 15;
  if ((chasing || lowBlock) && kinds.includes("long_range")) kinds.push("long_range");

  return {
    zone: state.zone,
    // v0.26: leaned by playstyle, the gap, your stats, team-mates, and away
    // from what you were just served. The same list with no context.
    kinds: weightKinds(kinds, state, inputs),
    lane,
    pattern,
    regain: { zone: state.turnoverZone ?? state.zone, ago: state.sinceTurnover ?? 99, moved: !!state.turnoverMoved },
    ...(lateCharge ? { lateCharge: true } : {}),
    reason: lateCharge
      ? "Everybody's up. It's just been launched in there"
      : pattern === "transition"
      ? "They've given it away! You're off"
      : state.momentum > 0.35
      ? "They can't get out. And you've got a yard"
      : state.zone === "box"
        ? "It's broken to you in the box!"
        : "And here it comes to you",
  };
}

/**
 * Hand the outcome of your chance back to the match.
 *
 * Without this the simulation would carry on as though your moment never
 * happened — you would score and the ball would still be in their box. It is
 * also what keeps the two teams symmetric: your move ends exactly the way one
 * of theirs does.
 */
export function resolveScenario(state: HiddenMatchState, result: ScenarioResult) {
  if (result === "goal") {
    state.userScore += 1;
    state.momentum = clamp1(state.momentum + 0.3);
    endOfMove(state, true, "user");
  } else if (result === "delivered") {
    // You kept the move alive and moved it forward. The ball stays yours.
    state.momentum = clamp1(state.momentum + 0.08);
    state.zone = shift(state.zone, 1);
  } else {
    state.momentum = clamp1(state.momentum - (result === "lost" ? 0.1 : 0.05));
    endOfMove(state, false, "user");
    // A chance in the final third: the next minute may turn it into a corner or
    // a second ball, exactly as a team-mate's miss (Match flow only; tick reads it).
    if (USER_DANGER.includes(state.zone)) state.missedMove = true;
  }
  // The live radar's minute shows how your chance ended, as the match radar
  // (matchRadar.ts resolveHighlight) always did: the goal or the shot, and the
  // ball where it is now. Read-only for the football (sim rebuild piece 4).
  const t = state.radarTrace?.get(state.minute);
  if (t) {
    t.possession = state.possession; t.zone = state.zone; t.momentum = state.momentum;
    if (result === "goal") { t.goal = "user"; t.shot = "user"; }
    else if (result === "saved" && !t.shot) t.shot = "user";
  }
}

/**
 * Run the match forward to a given minute with the player NOT on the pitch.
 *
 * Chances that would have come to you fall to whoever is playing instead, so the
 * first hour of a match you came on in the sixtieth minute of actually happened
 * — the score you inherit is a score your team-mates earned or conceded.
 */
export function advanceTo(
  state: HiddenMatchState,
  inputs: HiddenMatchInputs,
  rng: () => number,
  minute: number,
): HiddenMatchEvent[] {
  const events: HiddenMatchEvent[] = [];
  while (state.minute < minute) {
    const step = tick(state, inputs, rng);
    events.push(...step.events);
    if (step.request) {
      // A penalty won while you are off the pitch (v0.15 item 6): taken
      // by the team's taker, at the rate his live kick converts at.
      if (step.request.penaltyWon) {
        const scored = rng() < OFF_PITCH_PEN_CONVERT;
        events.push(scored
          ? { minute: state.minute, text: "⚽ Your side score the penalty!", isGoal: true, teammateGoal: true }
          : { minute: state.minute, text: "Your side's penalty... saved!", isOpponent: false });
        resolveScenario(state, scored ? "goal" : "saved");
        continue;
      }
      // It went to somebody else. Resolved at the rate a team-mate converts,
      // and reported, so watching from the bench is still watching a match.
      const inBox = step.request.zone === "box";
      const scored = rng() < (inBox ? CONVERT_BOX : CONVERT_DEEP);
      if (scored) {
        // resolveScenario (below) is the one place that increments the
        // score for a "goal" result — this used to also do it here, so a
        // handed-over chance counted twice on the board but only ever
        // pushed the one event, leaving the scoreline a goal ahead of the
        // commentary and the results page for good.
        events.push({ minute: state.minute, text: "⚽ Your side score!", isGoal: true, teammateGoal: true });
      }
      resolveScenario(state, scored ? "goal" : "saved");
    }
  }
  return events;
}

/**
 * Run the match forward until the player is needed or the whistle goes.
 *
 * Time compression: uneventful football costs nothing, and only the minutes
 * that produced something are reported.
 */
const AIR_KINDS: ScenarioKind[] = ["header", "volley"];
const SET_PIECES: ScenarioKind[] = ["penalty", "free_kick", "corner"];
/** The airIntro match brings its header and volley by these minutes at the latest. */
const AIR_INTRO_BY = [60, 80];

/**
 * A new career's moves (inputs.mechanics). Before headers and volleys open,
 * an air chance becomes another chance from the same list (or a one-on-one).
 * In the match they open (game 4) the next open-play chance near goal is a
 * header, then a volley; from 60' and 80' the next one of any kind is. Before
 * moving with the ball opens, a run with it is an ordinary chance.
 */
function gateMechanics(state: HiddenMatchState, inputs: HiddenMatchInputs, req: ScenarioRequest): ScenarioRequest {
  const m = inputs.mechanics;
  // The even deck follows your play style, and leaves out what is not open yet.
  const style = inputs.context ? playstyleAt(inputs.context, state.minute) : undefined;
  if (style || (m && !m.air)) req = { ...req, deal: { style, exclude: m && !m.air ? AIR_KINDS : undefined } };
  // Which kind it is follows real football for your position (roleMix.ts, card M5).
  const mixed = roleRequest(state, inputs, req, style);
  if (mixed) {
    req = mixed;
    // The live radar shows the ball where you get it. How far the move had got
    // stays as it was (state.zone), so corners and second balls keep their rate.
    const t = state.radarTrace?.get(state.minute);
    if (req.lane) state.lane = req.lane;
    if (t) { t.zone = req.zone; t.lane = state.lane ?? t.lane; }
  }
  if (!m) return req;
  let out = req;
  if (!m.dribble && out.dribble) out = { ...out, dribble: false };
  const setPiece = out.kinds.length > 0 && out.kinds.every((k) => SET_PIECES.includes(k));
  if (!m.air) {
    if (out.kinds.some((k) => AIR_KINDS.includes(k))) {
      const rest = out.kinds.filter((k) => !AIR_KINDS.includes(k));
      out = { ...out, kinds: rest.length ? rest : ["one_on_one"] };
    }
    return out;
  }
  if (m.airIntro && !setPiece) {
    const served = state.airServed ?? {};
    const next: ScenarioKind | null = !served.header ? "header" : !served.volley ? "volley" : null;
    const nearGoal = out.zone === "box" || out.zone === "attacking";
    const late = next === "header" ? state.minute >= AIR_INTRO_BY[0] : state.minute >= AIR_INTRO_BY[1];
    if (next && (nearGoal || late)) {
      state.airServed = { ...served, [next]: true };
      out = { ...out, zone: "box", kinds: [next], dribble: false };
    }
  }
  return out;
}

export function advanceUntilInvolved(
  state: HiddenMatchState,
  inputs: HiddenMatchInputs,
  rng: () => number,
  fullTime: number,
): { events: HiddenMatchEvent[]; request: ScenarioRequest | null; fullTime: boolean } {
  const events: HiddenMatchEvent[] = [];
  while (state.minute < fullTime) {
    const step = stepInvolved(state, inputs, rng, fullTime);
    events.push(...step.events);
    if (step.request) return { events, request: step.request, fullTime: false };
  }
  return { events, request: null, fullTime: true };
}

/**
 * One minute of a match you are playing in: the minute itself (`tick`), then
 * any chance you are owed. The real match's loop (advanceUntilInvolved) and the
 * radar (matchRadar.ts stepRadar, and so sim90) both step with this, so a
 * preview plays the same match the real one does (tests/star/oneFormula.mts).
 */
export function stepInvolved(
  state: HiddenMatchState,
  inputs: HiddenMatchInputs,
  rng: () => number,
  fullTime: number,
): { events: HiddenMatchEvent[]; request: ScenarioRequest | null } {
  /** A chance is yours: count it towards this half's guarantee. */
  const counted = (request: ScenarioRequest) => {
    const h = halfOf(state.minute);
    if (h !== null) { const hc = state.halfChances ?? [0, 0]; hc[h] += 1; state.halfChances = hc; }
    return gateMechanics(state, inputs, request);
  };
  const owedChance = (request: ScenarioRequest) => {
    const t = state.radarTrace?.get(state.minute);
    if (t) Object.assign(t, { yours: true, possession: state.possession, zone: state.zone });
    return counted(request);
  };
  const step = tick(state, inputs, rng);
  const events = step.events;
  if (step.request) return { events, request: counted(step.request) };
  // At least one chance in each half of normal time on Medium or High
  // energy (Mikey, 25 Oct 2026: "you should be guaranteed minimum one
  // chance per half … that doesn't count for extra time"). The last minute
  // of a half with none yet: the ball comes to you. Never on Low, never in
  // extra time, and not in the farewell match (every chance is yours there).
  const h = halfOf(state.minute);
  const mode = modeAt(inputs, state.minute) ?? "medium";
  if (h !== null && mode !== "low" && !inputs.farewell
    && (state.halfChances ?? [0, 0])[h] === 0 && state.minute >= HALF_GUARANTEE_AT[h] && fullTime > state.minute) {
    return { events, request: owedChance(halfGuaranteeChance(state, rng)) };
  }
  // Game 4 of a new career: its header and volley come for certain, by
  // 60' and 80' (lib/star/mechanics.ts). Normal time only.
  if (inputs.mechanics?.air && inputs.mechanics.airIntro && h !== null) {
    const served = state.airServed ?? {};
    const due = !served.header ? AIR_INTRO_BY[0] : !served.volley ? AIR_INTRO_BY[1] : Infinity;
    if (state.minute >= due && fullTime > state.minute) return { events, request: owedChance(halfGuaranteeChance(state, rng)) };
  }
  // Item 24: a late sub's guaranteed chances arrive before the whistle.
  const owed = inputs.lateSub?.owed ?? 0;
  if (owed > 0 && fullTime - state.minute < owed * LATE_SUB_FORCE_GAP) {
    return { events, request: owedChance(lateSubChance(state, rng)) };
  }
  return { events, request: null };
}

/** Which half of normal time a minute is in (0 or 1), or null for extra time. */
function halfOf(minute: number): 0 | 1 | null {
  return minute < 45 ? 0 : minute < 90 ? 1 : null;
}
/** The minute each half's guaranteed chance comes, if none has yet. */
const HALF_GUARANTEE_AT: [number, number] = [43, 88];

/** The guaranteed chance: open play in the final third, yours, like a late sub's. */
function halfGuaranteeChance(state: HiddenMatchState, rng: () => number): ScenarioRequest {
  state.possession = "user";
  const zone: Zone = rng() < 0.5 ? "box" : "attacking";
  state.zone = zone;
  state.sinceInvolved = 0;
  const lane = state.lane ?? "centre";
  return {
    zone, kinds: kindsForZone(zone, lane), lane, pattern: "transition",
    reason: "At last. It's broken your way",
  };
}

/**
 * Item 24: the chance a late sub is owed. Always open play in the final third
 * (never a set piece somebody else might take, so it can't fall through), and
 * the ball genuinely is yours — the match carries on from it like any other.
 */
function lateSubChance(state: HiddenMatchState, rng: () => number): ScenarioRequest {
  state.possession = "user";
  const zone: Zone = rng() < 0.6 ? "box" : "attacking";
  state.zone = zone;
  state.sinceInvolved = 0;
  const lane = state.lane ?? "centre";
  return {
    zone, kinds: kindsForZone(zone, lane), lane, pattern: "transition",
    reason: "Everybody's blowing except the sub",
  };
}
