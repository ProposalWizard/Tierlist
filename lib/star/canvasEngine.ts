// Canvas match engine — pure physics, no React, no rendering.
//
// Coordinate system and every dimension come from ./pitch (real IFAB metres):
//   x: 0 = left touchline, 68 = right touchline. Goal mouth spans 30.34..37.66.
//   y: 0 = the attacking goal line, growing upfield. Negative y is inside the net.
//   z: metres above the turf. Crossbar at 2.44 m.
// Both axes are metric and equally scaled, so distances mean the same thing in
// every direction and the renderer can draw the same geometry the ball is
// tested against — what you see is exactly what resolves.
//
// The flight is a real simulation: the OUTCOME is whatever the physics produces.
// Keeper, defenders, the runner on the end of a pass and rebounds are all driven
// off the same ball state the renderer draws.

import {
  PITCH_W, HALF_LEN, CX, GOAL_H, POST_L, POST_R, NET_DEPTH,
  SIX_DEPTH, BOX_DEPTH, BOX_L, BOX_R, PEN_SPOT_Y, BALL_R,
  insideGoalMouth, hitsPost,
} from "./pitch";
import {
  realBallOn, integrateBallReal, coastBallReal, airDragFactor, rollDrop, bounceReal,
  frameContact, bounceOffFrame, dragCompensate,
} from "./ballPhysics";
// Re-exported so a test that imports the engine flips the SAME switch the
// engine reads (a node test can load this file and ballPhysics.ts twice).
export { setBallPhysics, realBallOn } from "./ballPhysics";
// Wind with a direction, rain skid, a bad dry pitch: /star-weather-dev only.
// Every hook is a no-op when its field is absent (the real game never sets them).
import { applyWind, windAccel, skidKeep, grabDrop, type PitchWeatherExtras } from "./pitchWeather";
import {
  hitboxesOn, hitboxDials, bodyReach, headTop, startJump, stepJump, wantsJump, type JumpState,
} from "./hitbox";
// Same reason as setBallPhysics: a test flips the switch the engine reads.
export { setHitboxes, hitboxesOn, applyHitboxDials, hitboxDials, HITBOX_DEFAULTS, bodyReach, headTop } from "./hitbox";
import { gameplayVersion } from "./gameplayVersion";
import { longShotOf, longShotSpread, longShotHold } from "./longShot";

export interface Vec2 { x: number; y: number; }
export interface Viewport { x1: number; x2: number; y1: number; y2: number; }

/**
 * Which way the frame is turned.
 *
 * "up" is the ordinary view: you at the bottom, the goal at the top, the pitch
 * running away from you. "left" and "right" are the same rectangle rotated a
 * quarter turn, with the goal at that side of the screen — which is the only
 * way to look at a ball wide on the byline. From the ordinary camera a crossing
 * position puts the goal off in the corner and the whole box edge-on; turned,
 * you are looking straight across the six-yard box at everybody in it, which is
 * the decision a cross actually asks you to make.
 *
 * The rotation is a rotation, not a mirror: "right" is the ordinary view turned
 * clockwise, "left" turned anticlockwise, and each is chosen so that you end up
 * near the bottom of the screen the way you always are.
 */
export type Facing = "up" | "left" | "right";

// A moment worth narrating, surfaced from the physics tick to the UI once and consumed.
export type BallEvent = "received" | "receiverShot" | "post" | "relay" | "miscue" | "clearHit";

/**
 * WHO DID WHAT TO THE BALL — for the animations only (Leo, 6 Oct 2026:
 * "i dont wanna see something happen in game thats not how it looks").
 *
 * Every touch the engine already makes (a shot, a pass, a clearance, a block,
 * a team-mate taking it down, a save) is written down here as it happens, with
 * who made it, so the picture can show THAT man doing THAT thing. Nothing in
 * the engine reads it back: it is set beside the physics, never instead of
 * it, and draws no random numbers. Same seeds, same match.
 *
 * `actor` is the same id the match screen draws each man under: "you",
 * "follower" (the man in the box), `run${i}` (the runners, in
 * [runner, ...secondaryRunners] order), `def${i}` (scenario.defenders order)
 * and "keeper".
 */
export type BallActionKind = "shot" | "pass" | "clearance" | "block" | "touch" | "save";
export type BallActionMode = "ground" | "volley" | "header" | "chip" | "curl";
/** What the keeper did with it. "beaten": he went and it was past him. */
export type SaveResult = "catch" | "parry" | "fumble" | "push" | "beaten";
export interface BallAction {
  kind: BallActionKind;
  actor: string;
  mode?: BallActionMode;
  save?: SaveResult;
  /** Where the ball was when it happened (metres; z is height). */
  at?: { x: number; y: number; z: number };
  /** A first-time strike: the touch and the shot are one contact. */
  firstTime?: boolean;
  /** 1, 2, 3… on this ball. */
  seq: number;
  /** Seconds of this ball's flight (Ball.clock) when it happened. */
  t: number;
}
/** How many recent actions a ball keeps. A frame never has more than this. */
export const BALL_ACTION_LOG = 8;

/** Write one action down. Assignments only — no physics, no random numbers. */
export function logBallAction(ball: Ball, a: Omit<BallAction, "seq" | "t">): void {
  const seq = (ball.actionSeq ?? 0) + 1;
  ball.actionSeq = seq;
  const rec: BallAction = { ...a, seq, t: ball.clock ?? 0 };
  ball.lastAction = rec;
  const log = ball.actionLog ?? (ball.actionLog = []);
  log.push(rec);
  if (log.length > BALL_ACTION_LOG) log.shift();
}

/** The screen id of a runner (or the man in the box, who is not on the list). */
function runnerActor(scenario: Scenario, r: Runner | null | undefined): string {
  if (!r) return "follower";
  const list = scenario.runner ? [scenario.runner, ...scenario.secondaryRunners] : scenario.secondaryRunners;
  const i = list.indexOf(r);
  return i >= 0 ? `run${i}` : "follower";
}

/** The defender nearest a point, as a screen id. Reads positions only. */
function nearestDefenderActor(scenario: Scenario, p: Vec2): string | null {
  let best = -1, bd = Infinity;
  scenario.defenders.forEach((d, i) => {
    const dd = Math.hypot(d.x - p.x, d.y - p.y);
    if (dd < bd) { bd = dd; best = i; }
  });
  return best >= 0 ? `def${best}` : null;
}

/** A struck ball's shape, for the swing that goes with it. */
function strikeShape(ball: Ball, header: boolean, volley: boolean, chip: boolean): BallActionMode {
  if (header) return "header";
  if (volley) return "volley";
  if (chip) return "chip";
  return Math.abs(ball.spin) > 0.6 ? "curl" : "ground";
}

export interface Ball {
  pos: Vec2;
  vel: Vec2;   // m/s, horizontal plane
  z: number;   // metres above the turf
  vz: number;  // m/s vertical
  spin: number; // curl coefficient (sign = direction)
  /**
   * Vertical spin: -1 is heavy backspin, +1 heavy topspin. Taken from where on
   * the ball it was struck, and only used at a bounce — topspin flattens and
   * runs on, backspin sits up and checks.
   */
  topspin?: number;
  resting: boolean;
  /** Seconds this ball has been lying still, waiting for somebody to reach it. */
  restT?: number;
  /** Seconds it has been all but stopped on the grass (under THEIRS_CREEP_SPEED). */
  creepT?: number;
  /** How many times it has come back off the frame. Two is pinball; stop at one. */
  postHits?: number;
  /**
   * Where this ball will first touch the grass, worked out once at the moment it
   * was struck. Undefined for a ball that is already down.
   */
  landAt?: Vec2;
  /**
   * The move is over but the ball is still travelling — a save pushed clear.
   * The result phase keeps stepping it so you see where it went instead of
   * finding it already there.
   */
  settling?: boolean;
  /**
   * Shot over the bar. The move is over the instant the outcome is
   * classified, which used to freeze the ball exactly where that
   * classification happened — just above the bar, since that is the
   * definition of "over" — instead of letting it carry on its own
   * trajectory off the top of the frame. Same idea as `settling`: the
   * result phase keeps stepping it a little further so it visibly leaves,
   * rather than the shot appearing to just stop in mid-air.
   */
  overBar?: boolean;
  /**
   * YOU struck this ball at goal.
   *
   * Decided once, at your contact, and never touched again. `shot` cannot answer
   * this question: `launchReceiverShot` sets it too, because a team-mate's shot
   * needs the same protection from your own players stepping in front of it. So
   * the moment a team-mate you found pulled the trigger, `shot` went true and
   * the credit read it as YOURS — you were given the goal, he was given nothing,
   * and the assist you had just played was never recorded. Every symptom of
   * "it counted as a team goal" came from this one line.
   */
  youStruckAtGoal?: boolean;
  /** How much of a long shot your strike is, 0..1 (longShot.ts). Absent: not one. */
  longShot?: number;
  /**
   * REAL GOALS TEST PAGE ONLY (Scenario.realLane). Decided on this ball's first
   * step: true = you struck it along the real goal's line, so the bodies that
   * did not stop the real one do not stop it. Absent everywhere else.
   */
  realLane?: boolean;
  loose: boolean;      // true once the ball has been parried/deflected and is a live rebound
  contactCd: number;   // seconds of immunity from another deflection/save (prevents same-frame re-trigger)
  receiverControlT: number; // seconds a teammate spends controlling a received pass before shooting
  /** Team-mate shots (Oct 13, Settings → Gameplay): seconds he may still run
   *  on with it before the touch and the shot. Absent/0 = he does not carry. */
  carryT?: number;
  event: BallEvent | null;  // one-shot flag for the UI to narrate, cleared once read
  inNet: boolean;      // crossed the line — the UI keeps animating it into the netting
  /**
   * Struck at goal rather than played to a team-mate. Decided once, at the
   * strike, and sticky: a shot that deflects, curls away or is parried is still
   * your shot, so a support player can never wander into it and turn a goal
   * into a completed pass.
   */
  shot?: boolean;
  /**
   * Who the ball belongs to right now. "none" is a genuinely loose ball — the
   * only state in which it can be won by either side, which is what makes a
   * deflection or a parry a 50-50 rather than a lull.
   */
  owner?: "you" | "mate" | "opponent" | "none";
  /**
   * Who touched it last, and whether the move has been through a deflection.
   *
   * Both exist to NAME what happened, and neither changes any physics. A shot
   * the keeper pushed away and a defender then hoofed clear was reported as
   * "DISPOSSESSED"; the same shot rolling out of the frame was "Out of play";
   * one that struck the post and died in the six-yard box was "Scrambled
   * clear". In every case the thing that actually happened — a save, the
   * woodwork — went unmentioned, because the engine only ever described the
   * ball's last few metres.
   *
   * `lastTouch` is the ball's most recent contact and is read the tick AFTER
   * it is set, so a terminal outcome can be attributed to whoever stopped it.
   * `deflected` is sticky for the whole move: it survives a fresh strike,
   * which is what makes a follow-up finish a rebound rather than a plain goal.
   */
  lastTouch?: "attack" | "defence" | "keeper" | "frame";
  deflected?: "keeper" | "frame";
  /**
   * CLEARANCES (Mikey, 7 Oct 2026): a defender has booted it clear. Set by
   * clearBall, cleared again the moment the ball is put back into play
   * (a body hit, a block deflection). CanvasMatch keeps a cleared ball
   * flying after the chance is over, until it is fully off the picture.
   */
  cleared?: boolean;
  /** A clean clearance that will hit this body on its way out (New clearances). */
  clearHitAt?: Vec2;
  /**
   * Curve boots' mid-flight swipe correction (see applyCurveSwipe), tracked
   * separately from the strike's own natural `spin`/`vz` so the cap on how
   * much a swipe can add doesn't depend on how curly the strike already was.
   */
  curveSpinAdj?: number;
  curveVzAdj?: number;
  /** Animation record (see BallAction). Never read by the physics. */
  lastAction?: BallAction;
  actionLog?: BallAction[];
  actionSeq?: number;
  /** Seconds this ball has been stepped. Only stamps BallAction.t. */
  clock?: number;
}

// A goalkeeper that slides + dives along its line and stretches to reach the ball.
/**
 * The keeper is a POSITION, not an opponent.
 *
 * He stands on his line and he stands still. Where he is, is the whole puzzle:
 * you look at him and you put the ball where he is not. He never reads your
 * aim, never tracks the flight, and does not move an inch before the save
 * animation — which is picked after the outcome has already been settled.
 *
 * Two things this replaced, in order. First a keeper that called
 * predictCrossX() the instant you struck it and dived straight to the crossing
 * point, so a save never felt avoidable. Then a keeper who swept his line
 * continuously — which was worse in a quieter way: it turned every shot from a
 * placement decision into a timing one, and on screen he was visibly gliding
 * back and forth across his six-yard box for no reason anyone could see.
 */
export interface Keeper {
  x: number;
  y: number;
  startX: number;
  targetX: number;   // only used when scrambling after a loose ball
  dive: number;      // signed lean/dive extension in metres (for rendering)
  saves: number;     // save attempts already spent on this ball
  done: boolean;     // caught / tipped — keeper is out of the equation
  flash: number;     // seconds of "just made contact" glow (render only)

  // ── Standing there ──
  // Kept for the idle animation's phase, so two keepers do not breathe in step.
  patrolT: number;
  patrolSeed: number;
  /** Chasing a spill rather than patrolling. */
  scrambling: boolean;
  /**
   * Sliding across because the ball has been played to somebody else.
   *
   * The keeper stands still, and that is the whole design — you look at where
   * he is and you put it where he is not, and he never reads your aim. But
   * "never moves" and "never reacts to the ball being somewhere else" are not
   * the same thing, and the engine had only the first.
   *
   * So the far side of the goal was free. He shades a post for a cross from the
   * byline, the ball goes across him to an unmarked man, and the man now has
   * five metres of undefended goal against two and a half metres of reach —
   * measured at 45% conversion on a byline cross, and the keeper standing
   * exactly where he had been when the ball was thirty yards away.
   *
   * He never tracks a SHOT. He tracks the ball being moved, in the beat before
   * it is struck, which is the one thing every real keeper is doing.
   */
  adjusting?: boolean;
  /** 0..1 lunge played AFTER the outcome is decided (render only). */
  saveLunge: number;
  /** Which way that lunge goes. */
  saveDir: number;
  /** Which save animation to play. Set only once the outcome is already decided. */
  saveKind: SaveKind | null;
  /** Seconds of life, for idle breathing and weight shifts (render only). */
  idleT: number;
  /**
   * A catch/smother is decided the instant the shot arrives, same as ever —
   * but `x` no longer jumps straight there. This is set INSTEAD of `done`
   * for exactly that case, so stepKeeper's scrambling branch (below) is
   * still free to carry him toward `targetX` for real over the next few
   * frames; only once he actually arrives does `done` finally get set,
   * freezing him. Never set for a parry/push-away — those were never
   * "done" to begin with, and keep scrambling exactly as before.
   */
  pendingDone: boolean;
  /**
   * ONE DIVE (v0.15 items 3 and 8 — the one shared hook). The side a
   * committed keeper has thrown himself (-1 | 1): set at the strike by a
   * penalty keeper's read (lib/star/penaltyKeeper.ts) and, in open play, by
   * the keeper brain as he leaves his feet (lib/star/keeperBrain.ts). When
   * the ball reaches his line he is NOT re-aimed at it: no second dive back
   * the other way, his lunge is not restarted, and if his dive is finished he
   * stays down. A ball on the side he went is judged as before, from where
   * his dive has taken him; one behind his dive, clear of his body, beats
   * him. Absent (every scenario this file builds) = exactly today's keeper.
   */
  committedDir?: number;
  /**
   * KEEPER PRO: he has come for a ball that is not a shot (a cross, a
   * through ball) and decided, as he went, what he will do when he gets
   * there. Set and moved by the keeper brain; the engine only carries it out
   * when the ball reaches his hands (keeperClaimTouch). Absent = never.
   */
  claim?: KeeperClaim | null;
  /**
   * The real opposing goalkeeper, when there is one to name — see Identity.
   * Purely who to draw and who a face comes from; `keeperStrength` (Scenario)
   * is still the one number that decides how well he actually keeps.
   */
  who?: Identity;
}

/** What a keeper who has come for a cross or a through ball does with it (KEEPER PRO). */
export interface KeeperClaim {
  /** Where he is going to meet it (m). */
  x: number; y: number;
  /** catch = holds it; punch = fists it clear; miss = he gets there and flaps at fresh air. */
  act: "catch" | "punch" | "miss";
  /** A punch's direction across the pitch (-1 left … 1 right) and pace share 0..1 — drawn by the brain. */
  dir: number; pace: number;
  /** How close the ball must come to his hands (m, across the ground) and how high he can take it. */
  reach: number; top: number;
}

// A poacher lurking for the rebound.
/**
 * A real footballer, standing in one of the shirts on the pitch.
 *
 * Every team-mate figure in a situation carries one — see lib/star/lineup.ts.
 * The engine never invents a name and never looks one up: it is handed the
 * squad, it hands identities back out to the men it has already placed, and
 * whatever happens next happens to a person rather than to "the attacking
 * midfielder".
 *
 * Optional throughout, because the engine also runs with no career attached at
 * all (the sandbox, and every test in tests/star). Without one, everything falls
 * back to the role label it always used.
 */
export interface Identity {
  id: string;
  name: string;
  shortName: string;
  position: string;
  /**
   * His real rating, when he has one — a generated squad's invented players
   * do not. Lets a receiver's finishing quality (see launchReceiverShot) be
   * who he actually is rather than a fresh dice roll every time the ball
   * reaches him: your best striker finishing chances better than your
   * reserve centre-back is the whole point of having a squad at all.
   */
  overall?: number;
  /**
   * His real photo, when the database has one — same "absent for a
   * generated squad" caveat as overall. Nothing in the engine reads this for
   * anything except drawing him: see footballer() in CanvasMatch.tsx, which
   * composites it onto the same circle the plain head fill already draws,
   * and falls back to that plain circle whenever this is missing or still
   * loading. A stat is not a face — this carries no gameplay weight at all.
   */
  face?: string;
  /**
   * The real six-stat wheel (0-100), when the database has one — same
   * "absent for a generated squad" caveat as `overall`. Unlike `overall`
   * (a single number every part of the engine has always been able to lean
   * on), these are read only where a SPECIFIC facet of a specific man
   * genuinely matters more than his rating as a whole: `shooting` biases a
   * teammate's finish toward a real curl (launchReceiverShot), `defending`
   * biases a defender's real chance of actually winning the ball (the
   * block/tackle roll below), and so on. Every consumer falls back to
   * `overall` (and, failing that, a flat default) whenever a specific facet
   * is absent, so a generated squad — or a real save from before these
   * existed — plays exactly as it always has.
   */
  pace?: number;
  shooting?: number;
  passing?: number;
  dribbling?: number;
  defending?: number;
  physical?: number;
}

export interface Follower {
  x: number;
  y: number;
  /** Who this is. See Identity. */
  who?: Identity;
  active: boolean;   // currently chasing a loose ball
  shot: boolean;     // already took its follow-up
  /** In an offside position at the last deliberate touch. See offsideSnapshot. */
  offside?: boolean;
  /**
   * THE CAPTAIN'S ORDERS, his own version of Runner.commandedTo — where he
   * has been sent, and nothing else. Same rule as Runner's: only moves him
   * once the ball is live, cleared when he arrives, a stopped ball still
   * outranks it. He was always drawn and named exactly like an orderable
   * team-mate (goalInView gates when — not whether — he looks like one)
   * with no way to actually order him: reported directly as a broken
   * hitbox ("other players work but theirs doesn't") rather than the
   * missing feature it was.
   */
  commandedTo?: Vec2;
  /**
   * The end of a captain's run (Leo, 8 Oct 2026): he arrived and holds this
   * spot, still on orders, instead of drifting back towards the ball. A ball
   * played onto him is still met (runMeetPoint). Cleared when he takes it.
   */
  heldAt?: Vec2;
  /** v0.15 item 17: he is the one team-mate going for a loose ball. */
  chasing?: boolean;
  /** Hitboxes & jumping (New): his jump, feet height and vertical speed. */
  jump?: JumpState;
}

// The team-mate a pass is aimed at. They are a real moving entity: the renderer
// draws them at `pos` and reception is tested against `pos`, so a pass can never
// visually pass through the player without them receiving it — which is what
// happened when the drawn team-mate and the reception zone were separate things.
export interface Runner {
  pos: Vec2;      // live position — drawn here, reception tested here
  to: Vec2;       // where they are running
  speed: number;  // m/s (a sprinting footballer tops out around 8)
  moving: boolean;
  /**
   * target : the man the scenario aimed the pass at. Runs his scripted line.
   * support: making himself available. He stands in the space he found before
   *          the scenario opened, and stretches for a ball played near him.
   */
  role?: "target" | "support";
  /** The byline cross's short option (lib/star/bylineShort.ts): he plays it
   *  himself, never lays it back into your run. Type only; the engine ignores it. */
  shortOption?: boolean;
  /** True while he is reacting to a ball that has come near him. */
  sprint?: boolean;
  /** Who this is. See Identity. */
  who?: Identity;
  /**
   * He was in an offside POSITION at the last deliberate touch by your side.
   * Not an offence on its own — it becomes one the moment he plays the ball.
   */
  offside?: boolean;
  /**
   * THE CAPTAIN'S ORDERS: where he has been sent, and nothing else.
   *
   * Everything else on this pitch obeys the rule at the top of stepReactions —
   * nobody moves until you kick the ball, and then only to a ball that has come
   * near them. This is the one exception in the game, and it is the whole point
   * of the armband: a captain points, and a team-mate goes.
   *
   * Still does not move him during the aim phase. `stepReactions` is only called
   * once the ball is live, so the run begins when you play it and not before —
   * you keep the unlimited time to decide that every other situation gives you.
   * Cleared when he arrives, and he goes back to reacting like everybody else.
   */
  commandedTo?: Vec2;
  /**
   * The end of a captain's run (Leo, 8 Oct 2026): he arrived and holds this
   * spot, still on orders, instead of drifting back towards the ball. A ball
   * played onto him is still met (runMeetPoint). Cleared when he takes it.
   */
  heldAt?: Vec2;
  /** v0.15 item 17: he is the one team-mate going for a loose ball. */
  chasing?: boolean;
  /** Hitboxes & jumping (New): his jump, feet height and vertical speed. */
  jump?: JumpState;
}

// The kind of match situation the player has been put in. Shooting kinds
// (one_on_one..header) resolve at the goal line. Passing kinds
// (cutback..midfield_pass) instead resolve against the runner.
export const SCENARIO_KINDS = [
  "one_on_one", "tight_angle", "long_range", "volley", "header",
  "cutback", "byline_cross", "through_ball", "midfield_pass",
  "penalty", "free_kick", "corner", "buildup",
] as const;
export type ScenarioKind = typeof SCENARIO_KINDS[number];

// The teammate on the end of a cutback/cross/through-ball — their own shot is
// simulated once they receive it, so this is their finishing quality baseline.
export interface Receiver {
  skill: number;     // 0-100 baseline finishing quality, rolled by role
  roleLabel: string; // e.g. "the striker" — used in commentary
  /**
   * Who actually got on the end of it.
   *
   * Set at reception, off the man the ball reached — not at kick-off, because
   * until the ball is played there is no telling which of them it finds. Whoever
   * this is is the man the commentary names and the man the goal goes to.
   */
  who?: Identity;
}

/**
 * A defender.
 *
 * Extends Vec2, so the thirteen scenario builders that create plain {x, y}
 * literals still satisfy it and needed no changes. The AI fields are filled in
 * by initDefenders() when the scenario starts.
 */
export interface Defender extends Vec2 {
  /** Where he started — cover defenders hold a shape relative to this. */
  homeX?: number;
  homeY?: number;
  /**
   * press    : closes the ball carrier down and contains him.
   * cover    : slides onto the passing lane to the most dangerous runner.
   * hold     : a wall or a marker. Drifts only; never charges. Dead balls.
   * intercept: has read the ball's path and is going for it.
   * recover  : has been played past and is sprinting back goal-side.
   *
   * The last two are taken on and given up during play; `baseRole` is what he
   * goes back to.
   */
  role?: "press" | "cover" | "hold" | "intercept" | "recover";
  /** The role the scenario assigned him, restored when the ball is dead. */
  baseRole?: "press" | "cover" | "hold";
  /** Where he is running to while intercepting. */
  interceptTo?: Vec2;
  /** Metres per second. Varied slightly per defender so they don't move as one. */
  speed?: number;
  /** Seconds spent within containment range of the carrier. Drives the tackle. */
  containT?: number;
  /**
   * Height above the turf, metres. Only a free-kick wall ever leaves the ground:
   * they jump as the ball is struck, which is what makes going UNDER a wall a
   * real option and going over it a matter of clearing a moving target rather
   * than a fixed one.
   */
  z?: number;
  /** Vertical speed of that jump. */
  vz?: number;
  /**
   * A training dummy (the kit man's drill, Harry 20 Nov 2026): a body that
   * blocks like any defender but never moves, not even to fetch a dead ball.
   * Only the drill's own picture (lib/star/life/drillScene.ts) sets it; the
   * real match never does, so every man there moves exactly as before.
   */
  fixed?: boolean;
  /**
   * The real man marking you, when there's a real lineup to draw him from —
   * see Identity and castDefence (lib/star/lineup.ts). Nothing in tackle or
   * block resolution reads this yet; a "press" defender and a "cover"
   * defender behave exactly the same whether or not this is set. Purely who
   * to draw a face for, same spirit as Keeper.who.
   */
  who?: Identity;
  /** v0.15 item 17: he is the one defender going for a loose ball. */
  chasing?: boolean;
}

export interface Scenario {
  ball: Vec2;
  player: Vec2;
  defenders: Defender[];
  keeper: Keeper;
  keeperStrength: number;   // 0-100 — better keepers cover more of the goal
  /**
   * How much of his normal reach this keeper gets, as a multiplier. 1 (and
   * `undefined`, which every builder in this file leaves it as) is exactly
   * today's behaviour.
   *
   * ── Why this exists, and why it is not a difficulty dial ──
   *
   * `keeperSaveRadius` is a function of `keeperStrength` alone. That is
   * correct for every scenario this file builds, because they all share one
   * goal — a real 7.32 m one. It stops being correct the moment a caller
   * uses a SMALLER goal, because the keeper's reach and the goal's width are
   * not independent: what the player actually aims at is the net either side
   * of him, and that gap is the difference between the two.
   *
   * Measured on the five-a-side's 5.2 m goal: the save radius at its floor
   * is 2.04 m against a 2.60 m half-goal, leaving 0.56 m of open net either
   * side of a central keeper, where the eleven-a-side game leaves 1.34 m.
   * The result was not "harder" — it was differently shaped and much worse:
   * aiming dead centre converted at 5.4 % against the real game's 50.1 %,
   * so placement mattered about nine times as much as it should and the
   * middle of the goal was effectively dead.
   *
   * A smaller-goal caller scales this down to restore the same proportion of
   * open net, which is the only thing that keeps a shot at the middle worth
   * the same as it is in a real match.
   *
   * ── The rule this bends, and on whose say-so ──
   *
   * This file is not to be modified. That rule exists because everything in
   * here is tuned against measurements that are expensive to re-take, and it
   * has been worth having. This one field was authorised directly after the
   * alternative — a near-post keeper shade, which was built and measured and
   * does help — was shown not to actually fix the shape of the problem.
   *
   * It is additive and optional, so every existing scenario is byte-identical
   * with it absent. Nothing else in the engine reads it. If you are adding a
   * second field here, that is a different decision and needs asking again.
   */
  keeperReach?: number;
  /**
   * KEEPER PRO (Leo v0.15, 11 Oct 2026; Settings → Gameplay → Keeper pro).
   * Set only by the keeper brain (lib/star/keeperBrain.ts brainSetup) when the
   * switch is New. Absent = exactly the keeper from before: every branch it
   * opens in this file is a separate function (resolveKeeperPro,
   * keeperClaimTouch) called only when this is true.
   */
  keeperPro?: boolean;
  /**
   * KEEPER FEEL (Oct 13 gameplay update, Settings → Gameplay → Keeper feel).
   * Set only by the keeper brain, only alongside keeperPro. In
   * resolveKeeperPro it swaps two numbers (KEEPER_FEEL): he holds more of
   * what comes at his body, and fewer parries drop back into danger. Absent:
   * resolveKeeperPro is exactly as before.
   */
  keeperFeel?: boolean;
  /**
   * REAL SHOTS TEST PAGES ONLY (/star-real-shots-dev, lib/star/realMoments).
   * True = the keeper starts where the picture put him (a real, tracked
   * keeper) and does not walk to the brain's set spot while you aim. He still
   * reacts to the shot. Absent everywhere else, so the real game is unchanged.
   */
  keeperHoldsStart?: boolean;
  /**
   * REAL GOALS TEST PAGE ONLY (/star-real-goals-dev, lib/star/realGoals.ts;
   * Leo, 18 Oct 2026: "shots needs to be ALWAYS scoreable as the real goal").
   * Where the real goal crossed the goal line (x across, z height, metres)
   * and how close to it a strike must be heading. A shot of YOURS whose
   * flight (no bodies) would cross within tolX / tolZ of it, inside the
   * posts, is in the real lane: no defender blocks it and the keeper does not
   * save it (in real life none of them did). A shot off the line plays
   * exactly as normal. Absent everywhere else, so the real game is unchanged.
   */
  realLane?: {
    x: number; z: number; tolX: number; tolZ: number;
    /**
     * Leo, 19 Oct 2026: "if the shot is almost exactly like the real shot then
     * it WILL go in no matter what". When set, the lane is a round one: the
     * strike is in it when hypot(dx, dz × hw) <= r — the same distance the
     * page's accuracy % is worked from, so a shot the page calls 70%+ like the
     * real one is always in. Absent: the old box (tolX, tolZ).
     */
    r?: number; hw?: number;
  };
  follower: Follower;
  goal: { x1: number; x2: number };
  crossbar: number;
  kind: ScenarioKind;
  /**
   * Decorative players (crossers, support) — never pass targets, but
   * genuinely somebody: `who` is filled in by castScenario (lineup.ts) the
   * same way a Runner/Defender's is. Used to be limited to `teammates[0]`
   * only (the crosser, for assist credit) — every other body milling
   * around the box on a corner drew with no identity at all, reported
   * directly: "on corners not all players face show." Optional so every
   * existing builder's plain `{x,y}` literal still satisfies the type.
   */
  teammates: (Vec2 & { who?: Identity })[];
  runner: Runner | null;    // the team-mate a pass is aimed at, if any
  passTarget: Vec2 | null;  // where the runner is heading (drawn as the aim marker)
  receiver: Receiver | null;   // set for cutback/byline_cross/through_ball — they shoot on reception
  /** He has the ball AT HIS FEET right now. Cleared the instant he strikes it. */
  receiverDone: boolean;
  /**
   * The ball reached the man you played it to, at any point in this move.
   *
   * `receiverDone` is not that, and reading it as though it were is why the
   * commentary was exactly inverted on every chained chance. It is cleared when
   * he shoots, so by the time the move resolved it was false for every chance
   * where the pass had WORKED — and the line that fires on a failed pass ("Cut
   * out! A defender reads it well") fired on the one where you had picked him
   * out and his shot had been saved. It could not fire on a genuine failure,
   * because a pass that never arrives produces no team-mate shot to test.
   */
  receiverReached?: boolean;
  /** The team-mate has actually struck the resolving shot. Drives the stat credit. */
  receiverShot?: boolean;
  /** How many of them he has had. Two is a scramble; three is a farce. */
  receiverShots?: number;       // true once the ball has reached the runner (guards re-trigger)
  teamRelationship: number;    // 0-100 — how well the team combines, feeds the receiver's shot quality
  viewport: Viewport;
  /** Which way this situation's rectangle is turned. Defaults to "up". */
  facing?: Facing;
  /**
   * A crossing situation is watched from the side while the ball is in the air
   * and then cut to the ordinary view once it reaches the box, which is where
   * the thing you actually care about happens. This is the y it cuts at, and
   * the frame it cuts to.
   */
  crossSwitchY?: number;
  crossSwitchView?: Viewport;
  secondaryRunners: Runner[];  // extra options: support players and build-up outlets
  passDifficulty: number;      // 0-1, set when a pass resolves — harder pass = higher ball-return chance
  /**
   * Was that the ambitious ball, of the balls that were ON?
   *
   * 0-1, set when a pass resolves. Not the same question as `passDifficulty`,
   * which is absolute: a ten-metre ball forward in midfield is not a hard pass
   * by any measure, but if the man you found was the furthest forward option in
   * the picture then it was the ambitious choice, and that is what the player is
   * being asked to judge. Keying the reward off difficulty alone meant the
   * bravest ball available in a midfield situation was treated as a safe one,
   * because the situation is not built to contain a forty-metre pass.
   *
   * A ball that did not go forward at all scores zero, however long it was.
   */
  passAmbition?: number;
  /** The y of the most advanced man on offer when the situation was built. */
  forwardMostY?: number;
  /**
   * The man who put the ball into you, on the situations that have one — the
   * volley and the header arrive from somebody. He is who the assist belongs to
   * when YOU finish, and the reason the game no longer picks a name out of the
   * squad at random and calls it a creator.
   */
  crosser?: Identity;
  /**
   * An offside offence has been committed and the move is dead. Set the instant
   * a flagged attacker plays the ball; read at the top of the next stepBall.
   */
  offsideAgainst?: boolean;
  /** How many passes deep into one move this is. Chained scenarios count up. */
  chainDepth?: number;
  /** Where a completed pass was actually received. The next link starts here. */
  receivedAt?: Vec2;
  /**
   * The surface and the air. Absent means a perfect pitch in still air, which is
   * what every match in the game was until now — so nothing that does not set
   * this changes at all.
   */
  conditions?: { drag: number; friction: number; bounce: number; wind: number } & PitchWeatherExtras;
  /**
   * THE CAPTAIN'S ORDERS: the man you want it laid off to.
   *
   * Without one, a team-mate who receives your pass shoots — which is all he has
   * ever done, and which is right, because nobody told him otherwise. With one,
   * he plays it to this man first and THAT man shoots.
   *
   * Held as the Runner itself rather than an index, because the two lists a
   * runner can live in (`runner` and `secondaryRunners`) are rebuilt whenever a
   * move chains, and an index into them survives nothing.
   */
  relayTo?: Runner | null;
  /** Who actually got on the end of the ball. Set at reception; a man cannot be
   *  told to lay it off to himself. */
  receivedBy?: Runner | null;
  /** The lay-off has been played, so the next man to receive it shoots. */
  relayed?: boolean;
  /**
   * The follower/poacher's own version of `relayTo` — a flag rather than a
   * stored reference, since there is only ever one follower in a scenario
   * and nothing to distinguish one from another the way `relayTo` needs to
   * for a Runner (Follower also has no `.pos`/`.moving`-shaped fields —
   * see Follower's own doc — so folding him into `relayTo` itself isn't a
   * clean fit). See relayFollowerTargetFor/launchReceiverFollowerPass.
   * Mutually exclusive with `relayTo` — setting one clears the other, the
   * same "one lay-off order at a time" rule a real captain's armband means.
   */
  relayToFollower?: boolean;
  /**
   * "After you pass: Joystick" only (lib/star/playOn.ts, Harry 14 Oct 2026:
   * "the play needs to slow down a bit … only shoot first time if it's on").
   * "stick" = the team-mate who takes your pass asks the joystick's reception
   * rule (setMateReceptionRule) whether to hit it first time, how long his
   * touch is, and whether to run on with it. Absent (every other caller,
   * Auto run included) = the engine's own rule, byte-identical to before.
   * Plain data on purpose: scenarios are structuredClone'd for snapshots.
   */
  matePace?: "stick";
  /**
   * Touch Mode's own chase (Boot.extraTouch) — set true the first time the
   * ball gets away from `player` by more than TOUCH_CHASE_START_R, with
   * `player` genuinely frozen (not moved at all) until that happens. Gates
   * BOTH whether he moves at all and whether a close return counts as
   * catching it up: chasing from tick one would let him close the gap at
   * the same rate the ball opens it, so the distance between them could
   * never cross the threshold at all — reported live, "he never left the
   * 1.8m thing coz hes chasing it the whole time." See stepTouchChase.
   */
  touchChaseArmed?: boolean;
  /**
   * How many times THIS move has already continued via Touch Mode's own
   * chain, checked against TOUCH_CHAIN_MAX in CanvasMatch's resolveOutcome —
   * a separate counter from `chainDepth`/CHAIN_MAX, not a second name for
   * the same one. See TOUCH_CHAIN_MAX's own doc for why sharing the
   * ordinary pass-chain budget was the actual bug.
   */
  touchTouches?: number;
  /** Live second balls this chance has had (New clearances; see ClearanceRules.secondBalls). */
  secondBalls?: number;
}

export type Outcome =
  | "goal" | "rebound" | "delivered" | "saved" | "caught"
  /**
   * No longer producible here — a push-away (resolveKeeper's old "tipped"
   * branch) returns null and stays live now, same as a parry. Kept in the
   * union anyway: TrialPenalty.tsx's own (unrelated, simpler) save model
   * still uses it, and the star-match-dev fork's own Outcome type is a
   * separate copy that still produces it too — removing it here rippled
   * into both for no real gain, since neither is what changed.
   */
  | "tipped"
  | "over" | "post" | "wide" | "blocked" | "out" | "short" | "offside"
  /** Dwelt too long and the closing defender took it off you. */
  | "tackled"
  /**
   * Touch Mode (Boot.extraTouch): a settled, still-uncontested touch of
   * YOUR OWN (never `stepBall` producing this on its own — see
   * CanvasMatch.tsx's flight-phase loop, which remaps its own "short" into
   * this the instant it would otherwise end the passage of play, but only
   * while `ball.owner === "you"`). Never credited as a shot or a pass —
   * see creditChance — and chains deterministically (resolveOutcome, no
   * chainReturnChance roll) rather than ending the move, which is the
   * entire point of paying for the boots.
   */
  | "touchOn";

export interface KickSkills {
  power: number;      // 0-100
  technique: number;  // 0-100
}

export interface Contact { cx: number; cy: number; } // -1..1, cx=right, cy=down(bottom)

// --- Tunable constants — all in real units (metres, seconds, m/s) ---
const G = 9.8;                 // gravity, m/s^2
const GROUND_FRICTION = 1.9;   // m/s^2 rolling resistance. Lowered from 2.6 so the
                               // ball settles under friction instead of appearing
                               // to hit an invisible brake.
const AIR_DRAG = 0.12;         // per-second horizontal drag while airborne. Was 0.2,
                               // which bled enough speed that shots stopped
                               // carrying through the air.

// ── Bounce ───────────────────────────────────────────────────────────────────
// Tuned by simulating the loop rather than by how the numbers read. At the old
// 0.55/0.72 a firm shot bounced to [1.91, 0.58, 0.17] and carried 12.7 m after
// the first bounce — the second bounce was under a third of the first and the
// ball died. These give [1.91, 0.93, 0.45, 0.22, 0.11] and 31.2 m of carry:
// high, medium, small, tiny, roll, stop.
const BOUNCE_VZ = 0.70;        // vertical restitution off turf
const BOUNCE_H = 0.88;         // horizontal speed kept on bounce — it skips across
                               // the grass rather than sticking to it
const DEAD_BALL_SETTLED = 1.2; // …or once a team-mate has already had his go
// Seconds a ball may lie untouched before the move is written off. Short,
// because the frame is small and everyone in it can reach anything in it — if
// this is firing at all, something is stuck, and six seconds of watching a
// stationary ball to find that out is five and a half too many.
const DEAD_BALL_TIMEOUT = 3;   // seconds a ball may lie untouched before the move
                               // is written off. Nobody should ever reach it.
const MIN_BOUNCE_VZ = 0.5;     // below this it stops bouncing and rolls. Was 1.2,
                               // which swallowed the last visible bounces.
const BOUNCE_SPIN_KEEP = 0.82; // curl survives a bounce, so a curling ball keeps
                               // bending after it lands
const BOUNCE_TOPSPIN_VZ = 0.18;// topspin flattens the bounce, backspin lifts it
const BOUNCE_TOPSPIN_H = 0.10; // …and topspin runs on while backspin checks up
const BOUNCE_SIDESPIN_TURN = 0.12; // sidespin nudges the bounce off straight
const CURL_K = 0.48;           // Magnus-ish lateral bend, applied perpendicular to
                               // travel so it rotates the flight rather than shoving
                               // it sideways. At 0.16 a maximum-curve strike bent
                               // only ~2-3 m over 25 m, which barely read as curl at
                               // all; this is 3x that, so a hard shot struck on the
                               // outside of the ball bends properly round a keeper.

/**
 * A GOOD FINISHER CAN CHIP AN ADVANCING KEEPER, THE SAME WAY THE PLAYER CAN.
 *
 * Requested directly, alongside the finesse-curl redesign above: "good
 * finishers should also be able to CHIP the goalie like the player can;
 * like if the goalie is far out enough of their goal to be able to be
 * chipped (a low power bottom of the ball very high shot that drops down
 * in the goal and goes over someones head)." The player's own version of
 * this is not a separate mechanic at all — launch()'s own contact model
 * already makes a soft, under-the-ball touch pop up steeply without going
 * far (see VZ_POWER_FLOOR's comment), and a keeper's save is judged at
 * HIS OWN y — wherever he actually is, not the goal line (see "THE
 * KEEPER'S OWN LINE" below) — with genuine height in the reach check
 * (keeperAttempt's `dz`). So a shot that is safely over his head exactly
 * when it passes his position, and has come back down under the bar by
 * the time it reaches the goal line, already beats him through the
 * ordinary physics — nothing about a chip needed inventing there. What a
 * team-mate never had is the JUDGEMENT: knowing when he's far enough out
 * to try it, and the SOFT, LOFTED strike itself, since `Sh`/`vz` below
 * are built for an ordinary driven-or-placed finish, not a delicate lob.
 *
 * `CHIP_KEEPER_Y` reuses the exact boundary buildOneOnOne's own `shade`
 * calculation already treats as "he has really come for it" — not a new
 * number invented for this, the game's own existing line for the same
 * judgement a real striker is making.
 */
const CHIP_KEEPER_Y = 3.5;     // metres off his line before a chip is even considered

/**
 * THE BALL'S OWN ANSWER TO "TOUCH IT DOWN, OR MEET IT RIGHT NOW."
 *
 * Reported directly, of a corner curled perfectly onto a team-mate's head:
 * "watch him take a touch and not only let the goalie have time to react
 * but also SHOOT RIGHT INTO THE GOALIES HANDS." Reception (see
 * stepBallRaw's "swept < PASS_CONTROL_R") has never once looked at
 * HEIGHT — a cross met right on the six-yard line and a five-yard ball
 * rolled into his stride were the exact same event, and both got the exact
 * same fixed 0.45s hold before an ordinary grounded shot
 * (RECEIVER_CONTROL_T, launchReceiverShot's own "ground" path). These
 * three bands are the whole fix: the real height the ball is at when it
 * reaches him — still on ball.z at that instant, before the caller resets
 * it for the hold — decides whether this is a header, a volley, or an
 * ordinary ball at his feet. See strikeModeForHeight/firstTimeChance for
 * the decision this feeds, and launchReceiverShot's own isHeader/isVolley
 * branches for what each one actually does with it.
 *
 * HEADER_MAX_REACH_Z exists because "did the ball geometrically pass near
 * him" has no height gate of its own either — a ball sailing three metres
 * over everyone's head still counts as "reached" the instant it crosses
 * his (x, y). Above this it is honestly too high for anyone to have done
 * anything about just now, so it falls through to the ordinary ground-mode
 * decision instead (see strikeModeForHeight) — which mostly means the
 * existing hold, exactly as it always has, rather than inventing a fourth
 * strike type for a case that is really "he can't reach this yet."
 */
const HEADER_MIN_Z = 1.3;       // metres — a jumping/standing header's real contact height
const HEADER_MAX_REACH_Z = 2.6; // above a real jump-and-head reach — see doc above
const VOLLEY_MIN_Z = 0.35;      // above ankle-height ground control, below a header

/**
 * A REAL FIRST-TIME HEADER AIMS FOR THE FAR TOP CORNER, NOT A CAUTIOUS NOD.
 *
 * Requested directly, in the same shape as the corner it's aimed at: "they
 * head it towards goal (ideally towards top corners, away from goalie,
 * decent power)." Real coaching says head it DOWN — but this is the shape
 * that was actually asked for, so the target band sits high rather than
 * low, and headerTargetZ (see launchReceiverShot) is allowed to push a
 * confident effort past the top of it into a realistic sky — a genuine
 * miss a real header can produce, not one invented for this.
 */
const HEADER_TARGET_Z_MIN = 1.5;
const HEADER_TARGET_Z_MAX = 2.15; // clearly under the 2.44 crossbar on its own; ambition can push past it

/**
 * A VOLLEY CAN BE SMASHED — AND CAN BE SCUFFED.
 *
 * Requested directly, football-literate and explicit about the trade: "a
 * volley implies far more potential for power, as well as far more
 * potential to miss the target (again, the better the finisher the less
 * of an issue this is)." VOLLEY_POWER_MIN/MAX raise the CEILING on Sh (see
 * launchReceiverShot's isVolley branch) rather than just the average — a
 * flat multiplier would only make every volley harder hit, not "more
 * potential." VOLLEY_MISS_PENALTY_DEG is the other half of the same
 * trade: added on top of the ordinary sigmaDeg spread, scaled by
 * (1 - quality) so it is real for an average finisher and close to
 * nothing for an elite one — exactly the parenthetical.
 */
const VOLLEY_POWER_MIN = 1.0;
const VOLLEY_POWER_MAX = 1.55;
const VOLLEY_MISS_PENALTY_DEG = 9;
const CHIP_CLEAR_Z = 3.3;      // target ball height exactly as it passes him. Measured, not
                               // guessed: 2.7 landed keeperAttempt's dist right on top of
                               // reach (2.3-2.5) for most real chip attempts, since dx alone
                               // (the shot rarely lands far from him sideways) wasn't doing
                               // much of the work — a coin flip, not the reliably-beaten
                               // keeper a real exposed-keeper chip should be. 3.3 pushes dz
                               // alone to ~2.7, safely past his reach most of the time.
const CHIP_LAND_Z = 0.5;       // target height at the goal line — low, dropping in, not
                               // still falling from a height that could balloon over the bar
const CHIP_MIN_KEEPER_DIST = 2;// too close to him and there is no room to arc it back down

const SHOT_REF_SPEED = 32;     // m/s — about as hard as a professional strikes it
const KEEPER_LATERAL_MAX = 3.2;// metres along the line a keeper can cover scrambling
const KEEPER_DIVE_SPEED = 5.4; // m/s lateral when chasing a loose ball
// Shuffling across to cover a ball played to somebody else. Deliberately slower
// and shorter than a dive: this is a keeper adjusting his angle in the half
// second before a shot, not a keeper flying at one.
const KEEPER_SHUFFLE_SPEED = 3.4;
const KEEPER_SHUFFLE_MAX = 2.6;
// How far toward the ball's side he shades. A keeper does not stand on the line
// between the ball and the centre of his goal — he covers his near post and
// gives you the far one, which is why the far post is a finish at all.
const KEEPER_SHADE = 0.38;
const KEEPER_VREACH = 2.5;     // metres — fingertips at full stretch
/** Hitboxes (New): a keeper's reach standing, arms up, before he has to jump. */
const KEEPER_STAND_REACH = 2.45;

// ── The two numbers that balance the keeper ──────────────────────────────────
// Everything else about him is presentation. Widen the save radius or speed up
// the patrol to make him harder; nothing else should need touching, and neither
// makes him unfair because both stay visible to the player before they shoot.
const KEEPER_PATROL_AMP = 2.6;     // metres either side of centre he ranges over.
                                   // Tuned so that when he is at one extreme the
                                   // FAR corner is genuinely open — that gap is
                                   // the whole game.
const KEEPER_PATROL_PERIOD = 4.2;  // seconds for one full sweep and back — slow
                                   // enough to watch for a second and commit
// How much of the goal he covers from where he is standing — and therefore how
// far he has to dive to cover it.
//
// This went UP to 2.55–3.35 when the patrol was removed, on the reasoning that a
// stationary keeper needs to cover more or the goal is wide open. The reasoning
// was fine and the number was not: three metres is nearly half the goal, so a
// ball flying into the corner was "saved" by a keeper standing visibly nowhere
// near it. Three separate times it read as a goal that had not been given.
//
// It is back to a distance a dive actually covers, and the dive is now DRAWN
// covering it — see the save branch in resolveKeeper, which puts him at the ball.
const KEEPER_SAVE_R_MIN = 1.95;    // save radius at the goal plane, weakest keeper
const KEEPER_SAVE_R_MAX = 2.65;    // …and the strongest

// ── The dive itself: a real, watched attempt, not a fact he already knew ────
//
// Requested directly, twice: he must throw himself at EVERYTHING, full
// stop, never stand there and let one in — including a shot that was never
// remotely reachable. A first version still let a genuinely hopeless ball
// through with no animation at all (the real-keeper-wouldn't-bother
// reasoning that used to justify that is explicitly overruled: watching him
// try and fail is what makes the shot that beat him read as a real, earned
// goal rather than an empty net nobody defended). So there is no distance
// past which he simply does not bother anymore — every shot that reaches
// his line gets a real dive, capped only at how far he can actually travel
// (see the "beaten, but not stood there watching it happen" branch below).
// Neither of the two numbers below touches how hard he is to beat — see
// keeperAttempt's own doc for why the second is built to be exactly
// neutral — they only decide what gets SHOWN: how much of his reach is
// genuine uncertainty rather than a knife-edge.
//
// The width of the band, as a fraction of his reach, where getting there is
// genuinely in doubt rather than certain — see keeperAttempt.
const KEEPER_QUALITY_BAND = 0.22;
// The ramp is symmetric in isolation (proven directly — see
// tests/star/keeperDive.mts's own controlled check of keeperAttempt), but
// symmetric-in-probability is not automatically neutral-in-aggregate: real,
// on-target shots are not spread evenly across the band, so even a
// perfectly even ramp shifts the overall concede rate a little one way. The
// direction is not the obvious one — a first, contaminated measurement of
// this looked like it was making things noticeably EASIER, until it turned
// out most of that gap was a completely different, pre-existing mechanic
// (a save leading to a live rebound that a follow-up shot then scores —
// resolveKeeper, unrelated to this formula) being miscounted as if it were
// this one's doing. Measured properly — the ORIGINAL shot's own outcome
// only, at a sample size large enough for the noise floor to actually
// settle — the real effect was the other way and small. This is that
// correction, tuned against exactly that comparison.
const KEEPER_QUALITY_BIAS = -0.05;
// A comfortable take is essentially never fumbled; a full-stretch one
// sometimes is. Measured to a small, occasional share of saves overall —
// see tests/star/keeperDive.mts and outcomes.mts's own "stays rare" check.
const KEEPER_MISTAKE_BASE = 0.008;
const KEEPER_MISTAKE_STRETCH_BONUS = 0.032;

/**
 * Difficulty tiers.
 *
 * One number does all the balancing now: how much of the goal he covers from
 * where he stands. Nothing here makes him cleverer or gives him foreknowledge —
 * a better keeper is simply a smaller gap to find.
 *
 * There used to be two more, `amp` and `period`, describing how far and how fast
 * he swept his line. He does not sweep his line.
 */
export type KeeperTier = "easy" | "normal" | "hard" | "expert";
export const KEEPER_TIERS: Record<KeeperTier, { radius: number }> = {
  easy:   { radius: 1.85 },
  normal: { radius: 2.25 },
  hard:   { radius: 2.55 },
  expert: { radius: 2.75 },
};

/** Which tier a keeper of this rating plays at. */
export function keeperTierFor(strength: number): KeeperTier {
  const s = clamp(strength, 0, 100);
  if (s < 45) return "easy";
  if (s < 70) return "normal";
  if (s < 88) return "hard";
  return "expert";
}

/** How a save is played out. Chosen AFTER the outcome, purely for the animation. */
export type SaveKind = "catch" | "central" | "low" | "high" | "fingertip";
// Height costs more than width: a keeper covers his line far more easily than he
// gets up. This is what makes the top corners the safest target without any
// hidden bonus for aiming there — they are simply furthest from him.
const KEEPER_SAVE_Z_SCALE = 1.15;
const KEEPER_BODY_R = 0.75;        // his actual body, for a ball that runs into him
const KEEPER_CENTRE_Z = 0.95;      // metres — roughly his chest, the centre of the
                                   // save volume

const DEF_BLOCK_R = 0.95;      // metres — body + outstretched leg
/**
 * v0.15 item 14 — how far from a defender's middle a SHOT is blocked (a pass
 * is still cut out at DEF_BLOCK_R). Measured with the old 0.95: when a block
 * fired the ball was typically 1.09 m from his middle — visibly past his body
 * — and a gap had to be almost 2 m wide to shoot through. Harry picked 0.7 m
 * (his body and the ball, plus a stretch) over the prototype's 0.5 m, which
 * made long shots too easy (44% → 54% scored). A slow ball gets the same 0.7:
 * the prototype's slow-ball reach, and never smaller than the fast one.
 */
const BODY_BLOCK_R = 0.7;
const BODY_BLOCK_SLOW_R = 0.7;
const DEF_BLOCK_H = 1.9;       // defenders can only block below head height — chip over them
const WALL_TOP = 2.05;         // …but a wall keeps its arms down, so leaping does not raise the
                               // ceiling one-for-one. It lifts their feet instead, which is what
                               // makes a ball rolled UNDER a jumping wall a real free kick too.

/**
 * How much a defender's REAL quality widens or shrinks his own reach in the
 * block/tackle check below ("A defender gets to it") — pure geometry until
 * now, the last piece of this whole session's "players play like
 * themselves" ask, and the one flagged back honestly, two entries ago in
 * CLAUDE.md, as genuinely NOT small: there was no roll and no skill check
 * to extend, only a fixed radius everybody shared.
 *
 * `undefined` (no real identity on this man at all — the overwhelming
 * majority of live saves today, until a squad refresh backfills the new
 * attribute fields) returns exactly 1: zero behaviour change, the same flat
 * DEF_BLOCK_R/CONTROL_R every match has always used. That is what makes
 * this safe to ship without a full Monte-Carlo aggregate check the way the
 * keeper-dive rework needed one — the "no data" case, which is nearly every
 * case right now, is provably identical to today by construction, not by
 * measurement.
 *
 * With a real quality (`defending`, or `overall` when that specific facet
 * isn't known), 50 is the neutral centre — a middling defender reaches
 * exactly as far as ever — and it widens toward a genuinely better
 * interception radius for an elite one, shrinks toward a genuinely worse
 * one for a poor one. Bounded well short of doubling or zeroing the reach:
 * a bad defender should miss more, not stop defending; a great one should
 * intercept more, not become a wall.
 */
export function defenderReachMultiplier(quality: number | undefined): number {
  if (quality === undefined) return 1;
  return clamp(0.82 + clamp(quality, 0, 100) / 100 * 0.36, 0.75, 1.25);
}

/**
 * The wall jumps.
 *
 * It used to be four men rooted to the turf, so a free kick was a question of
 * going round the end of it and nothing else. They now leave the ground as the
 * ball is struck, which makes going UNDER the wall a real option — and makes
 * going over it a matter of clearing something that is on its way up.
 */
const WALL_JUMP_VZ = 3.6;      // m/s off the ground
const WALL_JUMP_DELAY = 0.1;   // seconds of reaction before they move

const RUNNER_SPEED = 7.0;      // m/s — the team-mate making the run

const PASS_CONTROL_R = 2.0;    // metres — how close the ball must get to be controlled
const BODY_R = 0.55;           // …and how close is close enough that it went through him
const SCRAMBLE_MAX = 4;        // runaway guard only — the keeper smothers it long before this

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function normalize(v: Vec2): Vec2 {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
}

function rotateDeg(v: Vec2, deg: number): Vec2 {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r), s = Math.sin(r);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

// Approx-normal noise in [-~2, ~2]
function gaussian(rng: () => number): number {
  return (rng() + rng() + rng() + rng() - 2) / 1;
}

// --- Shared scenario scaffolding ---
const GOAL = { x1: POST_L, x2: POST_R };
const CROSSBAR = GOAL_H;

// Keepers stand on their line. `y` is how far off it they are — a set-piece keeper
// is a metre out, a keeper rushing a one-on-one might be eight, and nothing puts
// him outside his own penalty area.
/**
 * How far off his line he may stand.
 *
 * USUALLY on it — that is what makes his position readable, and a keeper who
 * wanders looks like a bug. But not always: about one chance in five he has
 * come to the edge of his six-yard box, and that is a different question you are
 * being asked. It gives the ball somewhere to go that it would not otherwise
 * have, which is the whole reason the reference does it.
 *
 * Both numbers mean exactly what they say now that the sprite stands on its own
 * feet. When it hung off its own middle, a keeper "1.4 m off his line" had his
 * head on the line and his boots two metres in front of it, so this was pinned
 * at 0.55 to stop him looking like he had charged out.
 */
const KEEPER_LINE_MAX = 0.55;
const KEEPER_OFF_LINE_MAX = 5.5;   // …to the front edge of his six-yard box
const KEEPER_OFF_LINE_ODDS = 0.2;

/**
 * `allowAdvance` exists for the two dead balls where a keeper coming off his
 * line before the ball is even struck is not a "sometimes" — it is a law of
 * the game for a penalty, and just wrong-looking for a free kick, but every
 * caller here passes `rng` (for the idle/patrol timing draw below), so both
 * builders were rolling the same 1-in-5 "advanced" chance every open-play
 * shot uses. Reported directly about free kicks: "the goalkeeper should
 * always be basically on his goal line... not starting outside of that."
 */
function makeKeeper(x: number, y = 0.8, rng?: () => number, allowAdvance = true): Keeper {
  const kx = clamp(x, POST_L - 2.5, POST_R + 2.5);
  const r = rng ? rng() : 0.5;
  const advanced = allowAdvance && rng ? rng() < KEEPER_OFF_LINE_ODDS : false;
  const ky = advanced
    ? 1.6 + (rng ? rng() : 0.5) * (KEEPER_OFF_LINE_MAX - 1.6)
    : clamp(y, 0.3, KEEPER_LINE_MAX);
  return {
    x: kx, y: ky, startX: kx, targetX: kx,
    dive: 0, saves: 0, done: false, flash: 0,
    patrolT: r * 4,                 // start somewhere along the sweep, not always centre
    patrolSeed: r * Math.PI * 2,
    scrambling: false,
    adjusting: false,
    saveLunge: 0,
    saveDir: 0,
    saveKind: null,
    idleT: r * 3,
    pendingDone: false,
  };
}

function makeRunner(to: Vec2, from: Vec2, speed = RUNNER_SPEED, role: "target" | "support" = "target"): Runner {
  return { pos: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, speed, moving: false, role, sprint: false };
}

// A poacher lurking around the penalty spot for a spill.
function makeFollower(rng: () => number, by: number): Follower {
  return {
    x: clamp(CX + (rng() < 0.5 ? -1 : 1) * (2 + rng() * 5), POST_L - 3, POST_R + 3),
    y: clamp(by * 0.5, SIX_DEPTH, PEN_SPOT_Y + 3),
    active: false, shot: false,
  };
}

/**
 * ══ REVERTED 21 Sep 2026. BOTH DIALS ARE BACK AT THE OLD BEHAVIOUR. ══
 *
 * The tightening camera shipped and was reverted the same day, on the owner's
 * instruction, after he played it: "goal not on screen for many highlights, the
 * camera fix is definitely bad, we need to rethink it."
 *
 * He was right, and the measurement I had used to sign it off was measuring the
 * wrong thing. I checked whether the goal was on screen for a scenario as the
 * ENGINE builds it and got 100%. The real match does not show you that — it
 * shows you what `applyChancePlan` produces, with the chance formula's own
 * camera on top. Measured on THAT path:
 *
 *                      old camera      mine
 *   goal fully in shot    83.4%        63.9%
 *   tight_angle           57.0%         0.0%
 *   cutback               64.3%        25.8%
 *   through_ball          64.0%        65.5%
 *   one_on_one           100.0%        86.3%
 *
 * So the change made it twenty points worse, and the thing he screenshotted is
 * exactly the thing I had told him was fine.
 *
 * WORTH KEEPING IN MIND FOR WHOEVER RETHINKS THIS: the old camera is not good
 * either. 83.4% means roughly one chance in six does not show you the whole
 * goal, and a tight angle only manages 57%. That problem predates this change;
 * it was made worse, not created.
 *
 * ══ THE TWO DIALS ══
 *
 * Both changes below were made on Harry's explicit instruction. If Leo or
 * Mikey wants the old behaviour back, it is these two lines and nothing else —
 * no other file, no test change, no git archaeology.
 *
 *   CAMERA_MOVES_PLAYERS = true   → defenders are dragged into the frame again
 *   VIEW_MIN_H           = 42     → one fixed zoom for every chance again
 *
 * Set both and the engine is byte-identical to how it behaved before. The test
 * suite passes either way: the assertions were widened to the new rule, and the
 * old behaviour still sits inside the new bounds.
 *
 * ── What CAMERA_MOVES_PLAYERS does, and why it is now false ──
 *
 * `fitToView` clamps bodies into the viewport. While the frame was always 42 m
 * that was nearly a no-op, but it means the CAMERA MOVES THE FOOTBALL — and
 * the moment the camera is allowed to tighten, it compresses the defence and
 * changes the game. Measured with it true and the zoom tightened: a pass found
 * a man 97 times in 220 (squeezed defenders intercept more), and the defender
 * `finishing.mts` plants in a shooting path was being moved by the camera
 * rather than by the test.
 *
 * With it false, the ball, you, the keeper and every runner are still held in
 * frame — measured at 100% — and only defenders may stand off the edge, a mean
 * of 1.44 per scenario. A wide delivery (corner, byline cross) is exempt and
 * still holds everyone, because you are crossing INTO that box and a defender
 * you cannot see is one you are delivering onto blind.
 *
 * IF SOMETHING IS WRONG THAT THIS COULD EXPLAIN — a pass behaving oddly, a
 * defender appearing from nowhere, difficulty feeling off — flip it to true
 * first and see if the symptom goes. That is what it is here for.
 */
const CAMERA_MOVES_PLAYERS = true;

// The camera. Canvas is a 3:4 portrait, so the viewport must be too, and it must
// use the SAME metres-per-pixel on both axes or every distance on screen lies.
// Framing is clamped to a sane zoom band so the pitch never appears wildly zoomed
// in on one chance and wildly zoomed out on the next.
// The canvas is a tall slice, not a box — see the aspect on the pitch container.
// A shooting situation needs the goal and a player thirty metres off it in the
// same frame, and a tall frame buys that depth without having to zoom out to
// find it.
export const VIEW_ASPECT = 5 / 8;      // width / height
/**
 * How much the zoom may vary between one situation and the next: it does not.
 *
 * A tactics board does not zoom. Every situation is framed at the same height,
 * so a player is the same size and a metre is the same distance in every chance
 * you ever get — which is the whole point of an overhead camera, and is worth
 * more than fitting each situation snugly. Anything the frame cannot hold gets
 * pulled inside it by fitToView rather than the rectangle growing.
 *
 * It was a band (34-46, then 38-44) and even the narrow one was visible chance
 * to chance, reading as the camera being inconsistent rather than as the
 * situation being tighter.
 */
const VIEW_H = 42;
/**
 * THE FRAME TIGHTENS TO THE SITUATION. IT NEVER ZOOMS OUT PAST 42.
 *
 * Changed 21 Sep 2026 on Harry's explicit instruction, after looking at five
 * framing options rendered side by side at phone size. His words on the fixed
 * frame: "if it's a one on one the goal should be way MORE zoomed in than a
 * long shot, but it feels weird when it jitters and the camera moves so much
 * every highlight."
 *
 * `autoViewport` below has ALWAYS computed the height the situation actually
 * needs; the old clamp of [42, 42] simply threw that away. Opening the floor to
 * 28 is the whole change. The ceiling stays exactly 42, so the camera can only
 * ever tighten — it can never go looking for pitch, which is the failure the
 * note above this one describes and which a long shot at 54 m measured as
 * making WORSE (75.0% of the frame empty grass against 42 m's 60.9%).
 *
 * Measured across 200 seeds per kind, fixed 42 -> fit-to-28:
 *   frame that is empty grass   one-on-one 73.6% -> 49.0%, header 71.2% ->
 *                               53.2%, volley 69.0% -> 48.3%, long range
 *                               60.9% -> 45.9%
 *   goal on screen              109 px flat -> 109-163 px (never SMALLER than
 *                               today; 1.5x on a close chance)
 *   ball and keeper both in
 *   frame, every kind           100% -> 100%
 *
 * THE REAL COST, and the number to watch: today's 42 m frame holds 100% of a
 * scene's participants, this holds 87.8%. Worst on the two box scenes — volley
 * 28.3% and header 27.1% of bodies fall outside. They do not vanish; fitToView
 * pulls them in, so the symptom is a penalty area squeezed into a narrower
 * rectangle, which is exactly the "piled them onto the taker" failure
 * buildScenario's own corner comment warns about. If that reads badly on a real
 * screen, RAISE THIS ONE NUMBER — it is the only dial. Measured sweep:
 *   28 -> 87.8% of participants on screen, 58.0% empty grass
 *   32 -> 88.8%, 60.4%     36 -> 91.0%, 62.8%     42 -> 100%, 68.4%
 *
 * 28 is what was rendered and approved. Nothing here has been seen in a live
 * match — the options were drawn through the gallery's renderer, where figures
 * are sized by metres rather than the match's deliberately larger-than-life
 * ones, so the squeezing may read differently in play.
 *
 * Two framings deliberately do NOT move: WIDE_DELIVERY_VIEW and crossViewport
 * are their own fixed rectangles built from VIEW_H, so every corner and every
 * whipped cross still looks identical to the last one.
 */
const VIEW_MIN_H = 42;          // metres of pitch visible vertically, tightest
/**
 * Where the goal line sits down the screen, as a fraction of the frame height.
 *
 * Measured off today's fixed 42 m framing (goal line 74 px down an 844 px
 * canvas = 0.0877), so at 42 m the picture is byte-identical to before this
 * change. At any tighter height the goal stays in exactly the same place on
 * screen instead of sliding with the content.
 */
const GOAL_SCREEN_DROP = 74 / 844;
// Furthest zoom. Held down hard, because the frame is the situation rather than
// a window onto a pitch — anything the framing cannot hold gets pulled inside it
// by fitToView instead of the rectangle growing to go and find it. At 62 a
// long-range chance showed the halfway line and everything in it was tiny.
const VIEW_MAX_H = VIEW_H;

/**
 * The rectangle a corner or a whipped cross happens in.
 *
 * Goal across the top, the D along the bottom, and just enough either side of
 * the six-yard box to swing a ball in from. Fixed, so every wide delivery looks
 * the same and you learn one picture instead of a new one each time.
 */
const WIDE_DELIVERY_VIEW: Viewport = (() => {
  const h = VIEW_H;
  const w = h * VIEW_ASPECT;
  return { x1: CX - w / 2, x2: CX + w / 2, y1: -4.5, y2: -4.5 + h };
})();
/** Where the ball is delivered from — just inside the near edge of that frame. */
const WIDE_DELIVERY_X = (side: number) => CX + side * (WIDE_DELIVERY_VIEW.x2 - CX - 3.4);

/**
 * The rectangle a cross is aimed from, turned a quarter turn.
 *
 * Across the screen: the goal and everybody in front of it. Down the screen:
 * the width of the pitch from the touchline you are on to beyond the far post.
 * Because it is rotated, the viewport's Y span is what fills the screen's WIDTH,
 * so it is the Y span that has to hold the canvas aspect.
 */
const CROSS_VIEW_X = VIEW_H;  // metres across the pitch, filling the screen's height
const CROSS_SWITCH_Y = 15; // …and where the ball has got close enough to cut

/**
 * A corner's side-on frame: pulled back so the REAL corner flag fits in it.
 *
 * Corners used to be taken 6-7.5 m in from the flag, because the fixed 42 m
 * crossing frame could not hold the flag, room below it to pull back for
 * power, and the far post all at once. Mikey (25 Sep 2026): "I want it to be
 * taken from the corner areas" — and, choosing between a moving camera and a
 * wider one, the wider one. Same far edge as the cross view (so the far post
 * sits exactly where it always did); the near edge moved out to leave the
 * flag the same share of the screen to pull back into as the old spot had at
 * its worst (9 m of 42 = 21%): (77.3 - 67) / 48.3 = 21%. Every figure on a
 * corner is drawn about 13% smaller as a result — the cost, taken knowingly.
 */
const CORNER_VIEW_X = 48.3;

function crossViewport(side: number, across = CROSS_VIEW_X): Viewport {
  // The far edge is held where the ordinary cross view puts it, so only the
  // near (touchline) edge moves when the frame is widened for a corner.
  const far = side > 0 ? PITCH_W + 3 - CROSS_VIEW_X : -3 + CROSS_VIEW_X;
  const h = across;
  const w = h * VIEW_ASPECT;          // metres up the pitch, filling the width
  const x1 = side > 0 ? far : far - h;
  return { x1, x2: x1 + h, y1: -4.5, y2: -4.5 + w };
}

/**
 * v0.15 item 19 — a byline cross is filmed like a corner: anchored on the BALL, not on the far touchline.
 *
 * Harry: "I'm at the top of the screen dragging down. It should be like
 * corners: me at the bottom, dragging up." The side view used to be hung from
 * the far touchline, and the builder puts the ball 9.7 m off centre, so you
 * always stood 35% of the way down the screen. A corner's ball sits at 79-81%
 * (the flag, with CORNER_VIEW_X's room below it to pull back); this puts a
 * byline cross's ball at the same 80%, with the far post kept in view.
 *
 * Same rectangle size as today's cross view (42 m across the pitch), same
 * depth band, same turn — only where it is hung from changes.
 */
export const BYLINE_BALL_DOWN = 0.8;
export function crossViewportOnBall(ball: Vec2, side: number, across = CROSS_VIEW_X): Viewport {
  const h = across;
  const w = h * VIEW_ASPECT;
  // Facing "right" (side > 0) puts pitch x down the screen; facing "left"
  // runs it the other way. Either way the ball lands BYLINE_BALL_DOWN down.
  let x1 = side > 0 ? ball.x - BYLINE_BALL_DOWN * h : ball.x - (1 - BYLINE_BALL_DOWN) * h;
  // The far post stays on the screen, a metre and a half in.
  if (side > 0) x1 = Math.min(x1, POST_L - 1.5);
  else x1 = Math.max(x1, POST_R + 1.5 - h);
  return { x1, x2: x1 + h, y1: -4.5, y2: -4.5 + w };
}

function autoViewport(points: Vec2[], includeGoal: boolean, pad = 4): Viewport {
  const all = [...points];
  if (includeGoal) {
    all.push({ x: POST_L, y: 0 }, { x: POST_R, y: 0 }, { x: CX, y: -NET_DEPTH });
  }
  let x1 = Math.min(...all.map(p => p.x));
  let x2 = Math.max(...all.map(p => p.x));
  let y1 = Math.min(...all.map(p => p.y));
  let y2 = Math.max(...all.map(p => p.y));

  // Breathing room so nothing sits on the frame edge.
  x1 -= pad; x2 += pad; y1 -= pad * 0.875; y2 += pad * 0.875;

  // Grow to whichever the content demands, then hold the canvas aspect exactly.
  let h = Math.max(y2 - y1, (x2 - x1) / VIEW_ASPECT);
  // THE GOAL IS NEVER TIGHTENED OUT OF SHOT. When it is part of the picture it
  // is part of the bounding box, so the frame can only ever be small enough to
  // lose it if the situation itself is deeper than the ceiling — and then the
  // ceiling is what gives, not the goal. Measured without this: 8 frames in
  // 19,500 came back with no goal in them, all of them a ball far enough out
  // that a tightened frame could not reach back to the line.
  if (includeGoal) h = Math.max(h, Math.min(VIEW_MAX_H, y2 - Math.min(y1, -NET_DEPTH)));
  h = clamp(h, VIEW_MIN_H, VIEW_MAX_H);
  const w = h * VIEW_ASPECT;

  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  let vx1 = cx - w / 2, vx2 = cx + w / 2;
  let vy1 = cy - h / 2, vy2 = cy + h / 2;

  // THE GOAL DOES NOT MOVE ON SCREEN.
  //
  // Once the height is allowed to vary, centring on the content slides the goal
  // up and down the picture — measured at 74 to 112 px between two one-on-ones,
  // which is precisely the "it feels weird when it jitters and the camera moves
  // so much every highlight" this whole change exists to answer. Tightening was
  // wanted; the goal wandering was not.
  //
  // So whenever the goal is in shot, the frame is hung from it at a FIXED
  // fraction of its own height. The camera still slides freely left and right
  // and still tightens; the goal line simply always lands in the same place.
  //
  // ONLY WHEN IT STILL HOLDS THE SITUATION. Hanging the frame from the goal
  // unconditionally fights the ball: a through ball 29 m out in a 28 m frame
  // hung at the goal line falls off the bottom, the ball-holding slide below
  // then shoves the frame forward, and the GOAL goes instead. Measured that
  // way: 331 of 19,500 pictures lost the goal entirely. So the pin is applied
  // only if the pinned frame still contains everything the frame is obliged to
  // hold; otherwise the content wins and the goal sits where it lands.
  if (includeGoal) {
    const pin1 = -GOAL_SCREEN_DROP * h, pin2 = pin1 + h;
    if (y1 >= pin1 - 0.01 && y2 <= pin2 + 0.01) { vy1 = pin1; vy2 = pin2; }
  }

  // Keep the frame over the pitch: slide (never squash) it back into bounds.
  const padX = 5, backPad = NET_DEPTH + 2.5, fwdPad = 6;
  if (vx1 < -padX) { const s = -padX - vx1; vx1 += s; vx2 += s; }
  if (vx2 > PITCH_W + padX) { const s = vx2 - (PITCH_W + padX); vx1 -= s; vx2 -= s; }
  if (vy1 < -backPad) { const s = -backPad - vy1; vy1 += s; vy2 += s; }
  if (vy2 > HALF_LEN + fwdPad) { const s = vy2 - (HALF_LEN + fwdPad); vy1 -= s; vy2 -= s; }

  // LAST WORD: a situation with a goal in it always shows the goal.
  //
  // The slides above run after the height and the pin are settled, and a frame
  // pushed back inside the pitch bounds can carry the goal line off the top.
  // Measured: 8 frames in 19,500. It is a small number and it is also the one
  // thing a shooting picture cannot be missing, so it is guaranteed here rather
  // than left to the earlier steps agreeing with each other.
  if (includeGoal) {
    if (vy1 > -NET_DEPTH) { const s = vy1 + NET_DEPTH; vy1 -= s; vy2 -= s; }
    // Sideways too: the posts are in the bounding box, but the slides above can
    // still carry one off the edge when the camera has moved out to hold a wide
    // ball. A tight frame is 17.5 m across and the goal is 7.3 m, so there is
    // always room — it just has to be asked for.
    if (vx1 > POST_L) { const s = vx1 - POST_L; vx1 -= s; vx2 -= s; }
    if (vx2 < POST_R) { const s = POST_R - vx2; vx1 += s; vx2 += s; }
  }

  return { x1: vx1, x2: vx2, y1: vy1, y2: vy2 };
}

/**
 * OFFSIDE
 *
 * The law, mapped onto what this game actually has, and nothing invented to
 * make it fit. There are no body parts here, no referee and no indirect free
 * kick — every entity is a single point, so a point is what gets compared.
 *
 * The two halves of the law are kept separate, because conflating them is what
 * makes offside systems wrong:
 *
 *   POSITION is a state, judged once, at the instant a team-mate deliberately
 *   plays the ball. Everyone's position is frozen for that judgement and
 *   nothing that happens afterwards changes it.
 *
 *   OFFENCE is an act. It happens only if a man who was in an offside position
 *   then plays the ball. Standing in an offside position is legal, and a man
 *   flagged at the snapshot who never touches the ball is never penalised.
 *
 * What creates a snapshot here — the deliberate touches your side has:
 *   · you strike the ball (launch)
 *   · the team-mate you found strikes it (launchReceiverShot)
 *   · the man in the box pokes in a rebound (stepReactions)
 * Each one takes a fresh snapshot against the positions at that moment, which
 * is OFF-006: every deliberate attacking touch is a new snapshot.
 *
 * What does NOT clear a flag: a save, a parry, the post, the crossbar, a
 * deflection off a defender. That is the "gains an advantage" clause, and it
 * falls out for free — the flag simply survives, so a flagged man who buries
 * the rebound is offside. What DOES clear it is a deliberate play by a
 * defender: winning a header, or clearing it, both of which reset everyone.
 *
 * A corner cannot produce offside directly, so it never takes a snapshot.
 *
 * Not modelled, and honestly so: "interferes with an opponent" — blocking a
 * keeper's line of sight, screening a defender. There is no line of sight in
 * this engine to block.
 */
const OFFSIDE_EPS = 0.05;   // level is onside, and the benefit goes to the attacker

/**
 * The opponents' positions up the pitch, nearest their own goal line first.
 *
 * The keeper is not special — the law says opponents, not goalkeepers — but he
 * only counts when he is part of the situation at all. A midfield rectangle has
 * no goal in it and therefore no keeper in it, and inventing one off-screen to
 * complete the line would be exactly the sort of fiction that made the last
 * attempt at this flag men who were plainly onside.
 */
function opponentLine(sc: Scenario): number[] {
  const ys = sc.defenders.map(d => d.y);
  if (goalInView(sc.kind)) ys.push(sc.keeper.y);
  return ys.sort((a, b) => a - b);
}

/** Every attacker whose position the law cares about. You are never one of them. */
function attackers(sc: Scenario): { pos: Vec2; flag: (v: boolean) => void }[] {
  const out: { pos: Vec2; flag: (v: boolean) => void }[] = [];
  for (const r of [...(sc.runner ? [sc.runner] : []), ...sc.secondaryRunners]) {
    out.push({ pos: r.pos, flag: (v) => { r.offside = v; } });
  }
  out.push({ pos: { x: sc.follower.x, y: sc.follower.y }, flag: (v) => { sc.follower.offside = v; } });
  return out;
}

/**
 * Whether the law applies at all this match — Phase 6 of
 * STAR_POWER_POLITICS.md, rule §4.4 #1 ("abolish offside entirely, for
 * whichever competition(s) the acting body controls"). A module-level
 * setting rather than a parameter threaded through every scenario-building
 * function between here and CanvasMatch.tsx (there are several layers, and
 * this is one flag for the one match currently being played, not per-call
 * data) — set once, at the start of a match, by CanvasMatch.tsx reading
 * `career.ruleBook`'s FA entry. Defaults true so every existing call site,
 * and every test that never touches this, sees exactly the law it always
 * has.
 */
let offsideRuleEnabled = true;

export function setOffsideRuleEnabled(enabled: boolean): void {
  offsideRuleEnabled = enabled;
}

/**
 * Freeze the pitch and judge every attacker's POSITION. Called at the instant a
 * team-mate deliberately plays the ball, and at no other time.
 */
export function offsideSnapshot(sc: Scenario, ballAt: Vec2) {
  // The law itself has been abolished this match — nobody is ever offside.
  if (!offsideRuleEnabled) { clearOffside(sc); return; }
  // A corner cannot produce offside directly.
  if (sc.kind === "corner") { clearOffside(sc); return; }
  // ── Nor can a situation with no goal in it ──
  //
  // Same argument as the one below, taken one step further. A build-up or a
  // midfield ball is framed on a piece of midfield: the goal is thirty metres
  // outside the picture and so is the defensive line that would be playing
  // anybody on. Its one or two opponents are midfielders. Judging the law
  // against them is judging it against fiction — and it would be an unwatchable
  // decision besides, because there is no goal on the screen for the flag to
  // mean anything against.
  if (!goalInView(sc.kind)) { clearOffside(sc); return; }

  const line = opponentLine(sc);
  // Without a second-last opponent there is no line to be beyond, and the
  // benefit of the doubt belongs to the attacker.
  if (line.length < 2) { clearOffside(sc); return; }
  const secondLast = line[1];

  for (const a of attackers(sc)) {
    const inTheirHalf = a.pos.y < HALF_LEN - OFFSIDE_EPS;
    const aheadOfBall = a.pos.y < ballAt.y - OFFSIDE_EPS;
    const aheadOfLine = a.pos.y < secondLast - OFFSIDE_EPS;
    a.flag(inTheirHalf && aheadOfBall && aheadOfLine);
  }
}

/** Is this man's touch an offence? Position plus involvement, and only then. */
function offsideOffence(sc: Scenario, flagged: boolean | undefined): boolean {
  if (!flagged) return false;
  sc.offsideAgainst = true;
  return true;
}

/** A deliberate play by a defender puts everybody onside again. */
export function clearOffside(sc: Scenario) {
  for (const a of attackers(sc)) a.flag(false);
}

/**
 * Start every attacker onside.
 *
 * Without this the flag goes up on nearly everything, and the reason is worth
 * writing down because it is the trap this rule sets for a game like ours.
 *
 * A real penalty area has a back four in it. Ours has one or two defenders, and
 * in a one-on-one the only one is BEHIND you, recovering — so the second-last
 * opponent sits twenty metres from goal, and every attacker in the box is
 * beyond him. Measured: 400 out of 400 one-on-ones flagged somebody, and 391 of
 * them ended in an offside. The law was being applied correctly to positions
 * that were fiction.
 *
 * The honest fix is not to weaken the rule but to place people legally, which
 * is what footballers do: a striker following a shot in does not stand
 * permanently beyond the last man, he times his run. So anybody built beyond
 * the second-last opponent is dropped back level with him — and he still gets
 * on the end of rebounds, because he reacts to the ball once it is struck.
 *
 * The one exception is the through-ball's target man. That situation is built
 * around the offside line on purpose: sometimes he has gone a yard early, and
 * playing him in then is an offence you can SEE, because he is drawn in front
 * of the last defender on a flat camera with nothing moving.
 *
 * ── And the second exception, which was doing real damage ──
 *
 * A situation with no goal in the rectangle has no offside line in it either.
 * `opponentLine` for a build-up or a midfield ball is one or two men standing
 * in FRONT of you in midfield — the goal is thirty metres outside the frame and
 * so is the defence that would be playing anybody on. Treating the nearest
 * midfielder as the second-last opponent dragged your most advanced team-mate
 * back level with him, every single time.
 *
 * That is why the ambitious ball never went anywhere. Build-up places its target
 * man at y 18-34 — the edge of the final third — and he was arriving at a
 * measured median of y 37, behind a covering midfielder. `chainKindFor` reads
 * the situation you are left in off where the ball ARRIVED, and its "you are in
 * the final third now" test is y < 32, which almost never fired. So the furthest
 * forward pass in the game returned another midfield pass: 4.9% of completed
 * build-up passes produced a chance, and five ambitious passes in a row produced
 * nothing at all 67% of the time. Reported as exactly that — seventy-five
 * minutes without a sight of goal.
 */
function settleOnside(sc: Scenario, rng: () => number) {
  const judged = goalInView(sc.kind);
  const line = opponentLine(sc);
  const secondLast = judged && line.length >= 2 ? line[1] : null;
  const vp = sc.viewport;
  const floor = vp ? vp.y2 - 1.4 : HALF_LEN;

  // Dropping back can land a man on the ball or on your shoulder, so he steps
  // aside as he does it. Nobody starts on top of anybody, offside or not.
  const settle = (p: Vec2) => {
    if (secondLast === null || p.y >= secondLast) return;
    p.y = Math.min(secondLast + 0.3 + rng() * 1.4, floor);
    for (let i = 0; i < 12; i++) {
      const near = Math.hypot(p.x - sc.player.x, p.y - sc.player.y) < 5
                || Math.hypot(p.x - sc.ball.x, p.y - sc.ball.y) < 5;
      if (!near) break;
      const away = p.x >= sc.ball.x ? 1 : -1;
      p.x = clamp(p.x + away * 1.6, vp ? vp.x1 + 1.4 : 2, vp ? vp.x2 - 1.4 : PITCH_W - 2);
      p.y = Math.min(p.y + 0.6, floor);
    }
  };

  // Support players are already placed onside — see addSupport, which searches
  // for space inside the legal area rather than being corrected out of it.
  for (const r of sc.secondaryRunners) { settle(r.pos); r.to = { ...r.pos }; }
  if (sc.runner && sc.kind !== "through_ball") { settle(sc.runner.pos); sc.runner.to = { ...sc.runner.pos }; }
  const f = { x: sc.follower.x, y: sc.follower.y };
  settle(f);
  sc.follower.x = f.x; sc.follower.y = f.y;

  // ── Last of all: nobody is standing on you ──
  //
  // This has to run here, because where YOU stand is not settled until standOff
  // has put you beside the ball — which happens after everybody else has been
  // placed. A team-mate positioned in perfectly good space can find you have
  // since been stood on his toes.
  const lox = vp ? vp.x1 + 1.4 : 2, hix = vp ? vp.x2 - 1.4 : PITCH_W - 2;
  // Stepping clear of you must not step him offside — and where there is no
  // line to be offside from, the top of the frame is the only limit.
  const loy = secondLast !== null ? secondLast + 0.3 : (vp ? Math.max(vp.y1 + 1.4, 0.3) : 1);
  const CLEAR = 4.5;
  for (const r of [...(sc.runner ? [sc.runner] : []), ...sc.secondaryRunners]) {
    if (Math.hypot(r.pos.x - sc.player.x, r.pos.y - sc.player.y) >= CLEAR) { r.to = { ...r.pos }; continue; }
    // Walk a ring outward from you and take the first point that is far enough,
    // inside the frame and onside. Nudging him along one axis and hoping was not
    // enough: the cases that survived were the ones where YOU are in the corner
    // of a tight rectangle, and every push either hit the wall or came back.
    let best: Vec2 | null = null;
    outer:
    for (let ring = CLEAR; ring <= CLEAR + 7 && !best; ring += 1.2) {
      for (let k = 0; k < 16; k++) {
        const a2 = (k / 16) * Math.PI * 2;
        const p = { x: sc.player.x + Math.cos(a2) * ring, y: sc.player.y + Math.sin(a2) * ring };
        if (p.x < lox || p.x > hix || p.y < loy || p.y > floor) continue;
        best = p;
        break outer;
      }
    }
    if (best) r.pos = best;
    r.to = { ...r.pos };
  }
}

/**
 * Nothing exists outside the rectangle.
 *
 * The frame is the situation, so a man standing beyond its edge is not "off
 * camera" — he is not in the game, and since the camera never pans he will
 * never be seen. Anybody the builder placed outside is pulled to just inside.
 *
 * It matters most for the fixed frames: a whipped cross is delivered inside a
 * rectangle drawn on the goal, and its runners were still being scattered
 * across a penalty area wider than that rectangle, so most of the time the man
 * you were crossing to was somewhere off the side of the screen.
 */
function fitToView(sc: Scenario) {
  const vp = sc.viewport;
  const inset = 1.4;
  // You aim by dragging BACK from the ball, so a chance at the very bottom of
  // the frame is one you cannot pull the arrow far enough for — the drag ran
  // off the bottom of the canvas and the shot stuck. The ball is kept up out of
  // the bottom fifth, which is the room that gesture needs.
  // The bottom of the SCREEN, which in a turned frame is not the bottom of the
  // viewport. In a crossing view the screen's vertical axis is pitch x, and the
  // room the drag needs is along that.
  const turned = sc.facing === "left" || sc.facing === "right";
  const wideDelivery = sc.kind === "corner" || sc.kind === "byline_cross";
  const floor = turned ? vp.y2 - 1.4 : vp.y2 - (vp.y2 - vp.y1) * 0.2;
  const fx = (x: number) => clamp(x, vp.x1 + inset, vp.x2 - inset);
  const fy = (y: number) => clamp(y, Math.max(vp.y1 + inset, 0.3), vp.y2 - inset);
  if (CAMERA_MOVES_PLAYERS || wideDelivery) for (const d of sc.defenders) { d.x = fx(d.x); d.y = fy(d.y); }
  // DEFENDERS ARE NOT DRAGGED INTO SHOT. The camera frames the football; it
  // does not rearrange it.
  //
  // They used to be clamped like everyone else, and while the frame was always
  // 42 m that was nearly a no-op. The moment the camera is allowed to tighten
  // it stops being one: a tighter frame physically COMPRESSED the defence,
  // which is a difficulty change made by a camera. Measured, tightening the
  // three close-range shooting kinds with this line still in: `captain.mts`
  // fell to 97/220 on "the pass finds a man" because squeezed defenders
  // intercepted more, and `finishing.mts`'s elite-finisher margin moved because
  // the defender a test plants in the shooting path was being moved by the
  // frame rather than by the test.
  //
  // Stated directly by the owner, and it is the right rule: "people should be
  // able to be off of screen or half of the screen. It should just be a zoom
  // function." A defender outside the frame simply is not drawn — nothing is
  // aimed at him and nothing is credited to him, so there is nothing to fix.
  //
  // ONE EXCEPTION, and it is a real one: a wide delivery. A corner or a byline
  // cross is aimed INTO the box, the frame cuts to that box as the ball
  // arrives, and a defender you cannot see is one you are crossing onto
  // blind. There the box genuinely is the picture, so everyone stays in it.
  //
  // The ball and YOU are still clamped, for the reason the note above gives:
  // you aim by dragging back from the ball, and a ball against the bottom edge
  // is a shot you cannot pull the arrow for. Runners stay clamped too, because
  // a pass IS aimed at them and a run finishing off the edge of the picture
  // reads as a man leaving the pitch.
  for (const r of [...(sc.runner ? [sc.runner] : []), ...sc.secondaryRunners]) {
    r.pos.x = fx(r.pos.x); r.pos.y = fy(r.pos.y);
    r.to.x = fx(r.to.x);   r.to.y = fy(r.to.y);
    // A man cannot be sent somewhere the camera does not go — the run would
    // finish off the edge of the picture and read as him leaving the pitch.
    if (r.commandedTo) {
      r.commandedTo.x = fx(r.commandedTo.x);
      r.commandedTo.y = fy(r.commandedTo.y);
    }
  }
  if (goalInView(sc.kind)) { sc.follower.x = fx(sc.follower.x); sc.follower.y = fy(sc.follower.y); }
  sc.ball = { x: fx(sc.ball.x), y: Math.min(fy(sc.ball.y), floor) };
  // You go last, and through standOff, so the ball is never squeezed onto your
  // feet by the clamp — a delivery from the very edge of the frame still leaves
  // room for you to be standing beside it.
  standOff(sc, vp.x1 + inset, vp.x2 - inset);
  sc.player = { x: sc.player.x, y: fy(sc.player.y) };
  syncPassTarget(sc, fx, fy);
  clearOfTheBall(sc);
}

/**
 * There is always a ball ON.
 *
 * The companion to the rule below, and it exists for exactly the same reason: a
 * situation you cannot play is not a situation. A build-up or a midfield ball is
 * a scenario whose entire content is one pass — there is no goal in the frame to
 * shoot at — so a defender standing in the only lane there is makes it a chance
 * that was over before you touched the ball.
 *
 * It went unnoticed for as long as it did because `settleOnside` was hiding it.
 * It dropped the target man back level with the deepest defender, so the line to
 * him never had to pass anybody: measured, the nearest defender to the passing
 * lane sat a median 3.6 m off it. Stop dragging him back — which is the fix for
 * the ambitious pass leading nowhere — and the same measurement reads 1.2 m,
 * with a man inside 1.5 m of the lane in 62% of build-ups. Half of every
 * ambitious ball was cut out by somebody the builder had put there.
 *
 * So the men in the lane step off it. Not out of the situation — a metre and a
 * half either way, which is the difference between a pass that has to be
 * threaded and a pass that cannot be played. What is left of the risk lives in
 * the weight of the ball, which is yours: struck firmly it finds him 95% of the
 * time, under-hit it is read 67% of the time.
 */
const LANE_CLEAR = 1.7;

function clearThePassingLane(sc: Scenario) {
  // Only where the pass IS the situation. Bodies in front of goal are the point
  // of every other kind, and this must not tidy them out of the way.
  if (goalInView(sc.kind)) return;
  const t = sc.runner ? sc.runner.pos : sc.passTarget;
  if (!t) return;
  const vp = sc.viewport;
  const inset = 1.4;
  const lox = vp ? vp.x1 + inset : 2, hix = vp ? vp.x2 - inset : PITCH_W - 2;

  const vx = t.x - sc.ball.x, vy = t.y - sc.ball.y;
  const len = Math.hypot(vx, vy);
  if (len < 1) return;
  const ux = vx / len, uy = vy / len;

  for (const d of sc.defenders) {
    const px = d.x - sc.ball.x, py = d.y - sc.ball.y;
    const along = px * ux + py * uy;
    // Only the men actually between the two of you. Somebody behind the ball or
    // beyond the receiver is not in the lane whatever his sideways offset.
    if (along < 0.5 || along > len - 0.5) continue;
    const off = px * -uy + py * ux;
    if (Math.abs(off) >= LANE_CLEAR) continue;
    // Out the way he was already leaning, and back the other way if the frame
    // will not take him.
    const side = off >= 0 ? 1 : -1;
    const place = (s: number) => ({
      x: sc.ball.x + ux * along + -uy * s * LANE_CLEAR,
      y: sc.ball.y + uy * along + ux * s * LANE_CLEAR,
    });
    let to = place(side);
    if (to.x < lox || to.x > hix) to = place(-side);
    d.x = clamp(to.x, lox, hix);
    d.y = to.y;
  }
}

/**
 * Nobody is standing ON the ball when the whistle goes.
 *
 * The clamps above squeeze everybody toward the middle, and at the edges of the
 * frame they squeeze two people onto the same square metre. Measured: a defender
 * inside 1.2 m of the ball in 5.4% of tight angles, the keeper inside 1.5 m in
 * 2.3% of headers. A defender within DEF_BLOCK_R takes it on the first frame,
 * so the chance was over before the strike had left the boot — and nothing you
 * could have done would have changed it, which is the one thing a situation must
 * never be.
 *
 * He is pushed straight off the ball, and back the other way if that would put
 * him through the side of the rectangle.
 */
const CLEAR_OF_BALL = 1.8;

function clearOfTheBall(sc: Scenario) {
  const vp = sc.viewport;
  const inset = 1.4;
  const fx = (x: number) => (vp ? clamp(x, vp.x1 + inset, vp.x2 - inset) : x);
  const fy = (y: number) => (vp ? clamp(y, Math.max(vp.y1 + inset, 0.3), vp.y2 - inset) : Math.max(y, 0.3));
  const push = (p: { x: number; y: number }, want: number) => {
    const dx = p.x - sc.ball.x, dy = p.y - sc.ball.y;
    const d = Math.hypot(dx, dy);
    if (d >= want) return;
    // Straight out from the ball, or straight up the pitch if he is on top of it.
    const ux = d > 0.01 ? dx / d : 0, uy = d > 0.01 ? dy / d : 1;
    const to = { x: fx(sc.ball.x + ux * want), y: fy(sc.ball.y + uy * want) };
    // Clamped back onto the ball by the frame? Go the other way instead.
    if (Math.hypot(to.x - sc.ball.x, to.y - sc.ball.y) < want - 0.05) {
      to.x = fx(sc.ball.x - ux * want);
      to.y = fy(sc.ball.y - uy * want);
    }
    p.x = to.x; p.y = to.y;
  };
  for (const d of sc.defenders) push(d, CLEAR_OF_BALL);

  // ── And the keeper, who retreats rather than being shoved ──
  //
  // He is off his line one time in five, and a header is met three to seven
  // metres out — so a keeper five and a half metres off his line was standing on
  // the ball. Measured at its worst: 32 centimetres. He smothers anything inside
  // KEEPER_BODY_R on the first frame, so that header was over before it was
  // struck.
  //
  // He is not pushed away like a defender: a goalkeeper who needs room always
  // has the same room available to him, which is his own goal. He drops back
  // toward the line first, and only steps across if being ON the line still
  // leaves him underneath it.
  const k = sc.keeper;
  const want = KEEPER_BODY_R + 1.6;
  const off = () => Math.hypot(k.x - sc.ball.x, k.y - sc.ball.y);
  if (off() < want) {
    k.y = clamp(Math.min(k.y, sc.ball.y - want), 0.35, k.y);
    if (off() < want) {
      const dy = Math.abs(k.y - sc.ball.y);
      const need = Math.sqrt(Math.max(0, want * want - dy * dy)) + 0.05;
      const side = Math.sign(k.x - sc.ball.x) || 1;
      const across = (s: number) => fx(clamp(sc.ball.x + s * need, POST_L - 2.5, POST_R + 2.5));
      k.x = across(side);
      if (off() < want) k.x = across(-side);
    }
    k.startX = k.x;
  }
}

/**
 * The marker you aim at is where the man is actually going.
 *
 * `passTarget` is documented as "where the runner is heading" and is drawn as
 * the aim marker — but the builders hand it a DIFFERENT object from the one they
 * hand the runner, so every clamp that pulled the runner inside the rectangle
 * left the marker behind. Measured: the target was off the frame in 7.3% of
 * build-ups and 4.3% of byline crosses. You were being asked to pick out a man
 * on a part of the pitch the camera will never show you, which is the exact
 * thing the fixed frame exists to make impossible.
 */
function syncPassTarget(sc: Scenario, fx: (x: number) => number, fy: (y: number) => number) {
  if (!sc.passTarget) return;
  const to = sc.runner ? sc.runner.to : sc.passTarget;
  sc.passTarget = { x: fx(to.x), y: fy(to.y) };
}

/**
 * Everybody except the crosser lives inside the frame it CUTS to.
 *
 * A crossing situation has two rectangles: the wide one you aim from and the
 * ordinary one it cuts to when the ball arrives. Anybody who matters after the
 * cut has to be inside the second as well as the first, or half the box would
 * be off-screen the moment the picture changed — and worse, the engine treats
 * outside-the-frame as not-in-the-game, so they would stop going for the ball.
 *
 * You are the exception, and rightly: you are out on the touchline, and once
 * the ball has gone you are not part of what happens next.
 */
function keepInsideTheCut(sc: Scenario) {
  const cut = sc.crossSwitchView;
  if (!cut) return;
  const inset = 1.4;
  const fx = (x: number) => clamp(x, cut.x1 + inset, cut.x2 - inset);
  const fy = (y: number) => clamp(y, Math.max(cut.y1 + inset, 0.3), cut.y2 - inset);
  for (const d of sc.defenders) { d.x = fx(d.x); d.y = fy(d.y); }
  for (const r of [...(sc.runner ? [sc.runner] : []), ...sc.secondaryRunners]) {
    r.pos.x = fx(r.pos.x); r.pos.y = fy(r.pos.y);
    r.to = { ...r.pos };
  }
  sc.follower.x = fx(sc.follower.x);
  sc.follower.y = fy(sc.follower.y);
  sc.keeper.x = fx(sc.keeper.x);

  // Squeezing the box into a second, narrower rectangle can put a man back on
  // the crosser's shoulder — so the same ring search that keeps everybody clear
  // of you elsewhere runs once more, against this frame.
  for (const r of [...(sc.runner ? [sc.runner] : []), ...sc.secondaryRunners]) {
    if (Math.hypot(r.pos.x - sc.player.x, r.pos.y - sc.player.y) >= 4.5) continue;
    for (let ring = 4.5; ring <= 11; ring += 1.2) {
      let placed = false;
      for (let k = 0; k < 16 && !placed; k++) {
        const a = (k / 16) * Math.PI * 2;
        const p = { x: sc.player.x + Math.cos(a) * ring, y: sc.player.y + Math.sin(a) * ring };
        if (p.x < cut.x1 + inset || p.x > cut.x2 - inset) continue;
        if (p.y < Math.max(cut.y1 + inset, 0.3) || p.y > cut.y2 - inset) continue;
        r.pos = p; r.to = { ...p }; placed = true;
      }
      if (placed) break;
    }
  }
  syncPassTarget(sc, fx, fy);
}

/**
 * Where you stand relative to the ball.
 *
 * BESIDE it, and this is the whole trick. The camera looks down the pitch, so
 * "in front of you" is "up the screen" — and a figure is also drawn up the
 * screen from the point it stands on. Any ball placed in front of you therefore
 * climbs toward your head, and past about a metre it is level with it: at a
 * standoff of 1.2 it read as a ball resting on your head, and at 2.6 it read as
 * a ball floating above it. There is no distance directly in front that looks
 * like a ball at your feet, because the two directions are the same direction.
 *
 * Sideways is a different axis. A ball a stride off your standing foot, barely
 * ahead of you, reads exactly as what it is.
 */
const STANDOFF_SIDE = 1.3;     // metres across — the one that does the work
const STANDOFF_BACK = 0.15;    // …and level with your boots, not ahead of them

/**
 * Stand beside the ball, on a side that is actually in the frame.
 *
 * Keeping whichever side the builder chose was not enough on its own: with the
 * ball near the edge of a tight rectangle, the far side put you outside it, the
 * clamp pulled you straight back — and where it pulled you back TO was the ball.
 * You ended up standing on it, which on screen is the ball on your chest.
 *
 * Exported (11 Oct 2026) so a chance the camera turns side-on after it was
 * built (matchView.ts turnWideChance, Wide chances: New) re-stands you beside
 * the ball on the turned screen. Nothing else changes.
 */
export function standOff(sc: Scenario, lo?: number, hi?: number) {
  // ── Beside him ON SCREEN ──
  //
  // "Beside" is a fact about the picture, not about the pitch: it is the axis
  // that runs ACROSS the screen, because the figure is drawn up the screen from
  // its boots and anything on that axis climbs into it. In the ordinary view
  // that axis is pitch x. In a crossing view the frame is turned a quarter
  // turn, so it is pitch y — and placing him along x there would have put the
  // ball back on his chest, in the one situation built to show it off.
  if (sc.facing === "left" || sc.facing === "right") {
    const prefer = sc.player.y >= sc.ball.y ? 1 : -1;
    sc.player = {
      x: clamp(sc.ball.x + STANDOFF_BACK * (sc.ball.x > CX ? 1 : -1), 1, PITCH_W - 1),
      y: clamp(sc.ball.y + prefer * STANDOFF_SIDE, 0.5, HALF_LEN + 6),
    };
    return;
  }
  const minX = lo ?? 1, maxX = hi ?? PITCH_W - 1;
  const prefer = sc.player.x >= sc.ball.x ? 1 : -1;
  // The preferred side unless it does not fit, and then the other one.
  const fits = (side: number) => {
    const x = sc.ball.x + side * STANDOFF_SIDE;
    return x >= minX && x <= maxX;
  };
  const side = fits(prefer) ? prefer : fits(-prefer) ? -prefer : prefer;
  sc.player = {
    x: clamp(sc.ball.x + side * STANDOFF_SIDE, minX, maxX),
    y: clamp(sc.ball.y + STANDOFF_BACK, 0.5, HALF_LEN + 6),
  };
}

/**
 * Is the goal on screen in this situation?
 *
 * One question, one answer, used by both the camera and the finisher — they
 * must never disagree. If you can see the goal, a team-mate you find will shoot
 * at it; if you cannot, the ball is a pass and nothing more.
 */
export function goalInView(kind: ScenarioKind): boolean {
  return kind !== "buildup" && kind !== "midfield_pass";
}

function scenarioViewport(sc: {
  ball: Vec2; player: Vec2; defenders: Vec2[]; teammates: Vec2[];
  keeper: { x: number; y: number }; runner: Runner | null; secondaryRunners?: Runner[]; kind: ScenarioKind;
}): Viewport {
  // WHAT THE FRAME IS OBLIGED TO HOLD — and what it is not.
  //
  // The ball, you, the keeper, the goal and the man a pass is aimed at. Those
  // five are the chance; if one of them is off screen the picture is broken.
  //
  // DEFENDERS WERE TAKEN OUT OF THIS LIST AND PUT BACK, 21 Sep 2026. They
  // be, and because `autoViewport` grows to hold the WIDEST thing — a 26 m
  // spread of defenders needs 42 m of height at this 5:8 aspect — they pinned
  // almost every chance to the maximum height on their own. Measured with them
  // in: mean frame 41-42 m on seven of eight kinds, and opening the zoom floor
  // to 28 m changed the empty-grass figure by under a point. The dial did
  // nothing because the defenders were holding it open.
  //
  // THE COST, and it is real: they do not vanish, `fitToView` pulls anyone
  // outside back inside the frame, so a wide defence gets compressed laterally
  // rather than cropped. Measured 12.2% of participants land outside and get
  // pulled in, worst on the box scenes (volley 28.3%, header 27.1%). That is
  // the same mechanism `buildScenario`'s corner comment warns about — "squeeze
  // them into a frame two thirds as wide — piled them onto the taker". If it
  // reads badly on a real screen the fix is one number, VIEW_MIN_H, not this
  // list: raising it to 32 or 36 buys the squeezing back a point at a time.
  const pts: Vec2[] = [sc.ball, sc.player];
  const showGoal = goalInView(sc.kind);
  if (showGoal) pts.push({ x: sc.keeper.x, y: sc.keeper.y });
  // Defenders are framed for every kind EXCEPT the close-range shooting ones.
  //
  // `autoViewport` grows to hold the widest thing in its list, and at a 5:8
  // aspect a 26 m spread of defenders needs 42 m of height all on its own — so
  // with them in the list every chance pinned to the maximum zoom and the new
  // floor did nothing at all (measured: mean frame 41-42 m on seven of eight
  // kinds, empty grass moved under a point).
  //
  // Taking them out for EVERY kind was tried and reverted the same day: it
  // measurably changed gameplay, which is the one thing the engine's rules
  // forbid. Defenders squeezed inward by `fitToView` intercepted more passes —
  // `captain.mts` fell to 97/220 on "the pass finds a man", and `defending.mts`
  // lost the goal from 331 of 19,500 frames.
  //
  // These three are where the whole visual win was anyway, and none of them is
  // resolved by a pass: you shoot. Measured empty grass, 42 m fixed -> this:
  // one-on-one 74.6% -> 59.2%, header 72.9% -> 55.9%, volley 69.1% -> 53.9%.
  const SHOT_FRAMED_TIGHT = sc.kind === "one_on_one" || sc.kind === "header" || sc.kind === "volley";
  if (!SHOT_FRAMED_TIGHT) for (const d of sc.defenders) pts.push(d);
  // Decorative team-mates (the crosser a volley or header came from) are
  // deliberately NOT framed. They stand out by the touchline, and letting them
  // drag the bounding box shoved the actual action — and the goal — into the
  // corner of the screen, which is what made the camera look so erratic.
  if (sc.runner) { pts.push(sc.runner.pos); pts.push(sc.runner.to); }
  for (const r of sc.secondaryRunners ?? []) { pts.push(r.pos); pts.push(r.to); }

  // ── A wide delivery is a fixed rectangle ──
  //
  // The frame comes first and the situation is built to fit inside it, which is
  // the opposite of how this worked. It used to frame everybody on the field —
  // and a corner taken from the flag is thirty-four metres off centre, so the
  // frame had to be wide enough to hold the flag AND the far post. At a 3:4
  // portrait canvas that width buys fifty-odd metres of depth: you could see the
  // halfway line, and the goal was the size of a stamp. Widening how far behind
  // the goal the camera could sit only moved the waste from one end to the
  // other.
  //
  // There is no pitch outside the rectangle to be faithful to. So the rectangle
  // is the goal, the six-yard box, the penalty spot and the D — and the ball is
  // delivered from the corner of THAT, not from a flag forty metres away.
  if (sc.kind === "corner" || sc.kind === "byline_cross") return WIDE_DELIVERY_VIEW;

  return autoViewport(pts, showGoal);
}

/**
 * Who is on the end of the ball, and how well he finishes.
 *
 * The rule, and it is absolute: **if the goal is on screen, whoever you find
 * shoots.** There is no such thing as passing to a man in an attacking position
 * and having the move simply stop. You laid it off inside the box and the
 * highlight ended with a shrug — that is not football, and it made finding a
 * team-mate feel like throwing the chance away.
 *
 * Only the two situations built without a goal in sight — the midfield pass and
 * the build-up ball — resolve as a plain delivery, because there is nothing for
 * anyone to shoot at.
 */
const RECEIVER_ROLES: Partial<Record<ScenarioKind, { label: string; skillMin: number; skillMax: number }[]>> = {
  cutback: [
    { label: "the striker", skillMin: 62, skillMax: 90 },
    { label: "the attacking midfielder", skillMin: 55, skillMax: 82 },
  ],
  byline_cross: [
    { label: "the striker", skillMin: 55, skillMax: 85 },
    { label: "the center-back", skillMin: 40, skillMax: 68 },
  ],
  through_ball: [
    { label: "the striker", skillMin: 58, skillMax: 88 },
    { label: "the winger", skillMin: 52, skillMax: 80 },
  ],
  corner: [
    { label: "the center-back", skillMin: 45, skillMax: 72 },
    { label: "the striker", skillMin: 55, skillMax: 82 },
  ],
  one_on_one: [
    { label: "the striker", skillMin: 58, skillMax: 88 },
    { label: "the attacking midfielder", skillMin: 52, skillMax: 82 },
  ],
  tight_angle: [
    { label: "the striker", skillMin: 58, skillMax: 88 },
    { label: "the far-post runner", skillMin: 50, skillMax: 80 },
  ],
  long_range: [
    { label: "the attacking midfielder", skillMin: 55, skillMax: 85 },
    { label: "the striker", skillMin: 58, skillMax: 88 },
  ],
  volley: [
    { label: "the striker", skillMin: 55, skillMax: 85 },
    { label: "the midfielder arriving", skillMin: 48, skillMax: 78 },
  ],
  header: [
    { label: "the striker", skillMin: 55, skillMax: 85 },
    { label: "the center-back", skillMin: 42, skillMax: 70 },
  ],
  free_kick: [
    { label: "the striker", skillMin: 52, skillMax: 84 },
    { label: "the center-back", skillMin: 42, skillMax: 70 },
  ],
  penalty: [
    { label: "the striker", skillMin: 58, skillMax: 88 },
  ],
};

/**
 * How cleanly a receiver can strike what you have played him, by situation.
 *
 * Not a difficulty dial bolted on to tune conversion — it is the one fact about
 * these chances the engine had no representation of at all. Every receiver
 * finished every chance with the same technique, so a centre-back heading a
 * corner in a crowd was as composed as a striker with the ball rolled across
 * the six-yard box, and the only thing separating them was a skill number.
 *
 * Scales what he AIMS for and divides into the error he makes, so a hard
 * chance is both less ambitious and less accurate — which is what makes a
 * cutback the best ball in football and a corner mostly a way of losing
 * possession.
 */
const RECEIVER_CONTROL: Partial<Record<ScenarioKind, number>> = {
  cutback: 1.0,        // on the floor, into his stride, facing goal
  one_on_one: 0.95,
  through_ball: 0.8,   // running onto it with a keeper coming
  tight_angle: 0.7,
  byline_cross: 0.5,   // meeting it first time, in the air
  volley: 0.5,
  header: 0.45,
  corner: 0.3,         // a header in traffic — nobody picks the top corner
};

function rollReceiver(kind: ScenarioKind, rng: () => number): Receiver | null {
  const options = RECEIVER_ROLES[kind];
  if (!options) return null;
  const pick = options[Math.min(options.length - 1, Math.floor(rng() * options.length))];
  return { skill: pick.skillMin + rng() * (pick.skillMax - pick.skillMin), roleLabel: pick.label };
}

// A clean run in behind. The keeper narrows the angle by shading across toward
// the shooting line, not by charging out to meet you — he is on his line here
// like he is everywhere else, and how far across he has shaded is what you read.
/**
 * FIVE WAYS TO BE THROUGH ON GOAL.
 *
 * This built one picture: you somewhere near the middle, one man recovering
 * behind you, the keeper on his line shading your side. Small jitter on all
 * three, and it is the commonest chance in the game — a fifth of everything the
 * match hands you. Played twice it reads as variety; played fifty times it
 * reads as the same chance over and over, which is exactly what was reported.
 *
 * These are five genuinely different problems that are all honestly a
 * one-on-one. What separates them is not where the ball is by a metre or two,
 * it is what the keeper has decided to do and who else is in the picture — the
 * two things you actually look at before you decide how to finish.
 */
function buildOneOnOne(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const shape = rng();
  const side = rng() < 0.5 ? -1 : 1;

  // ── Where you are coming from ──
  let bx: number, by: number;
  if (shape < 0.22) {
    // Straight down the middle, and deep — the long run at goal.
    bx = CX + (rng() - 0.5) * 5;
    by = 17 + rng() * 6;
  } else if (shape < 0.44) {
    // In off the angle, still a shooting chance but the goal is turned away.
    bx = CX + side * (7 + rng() * 6);
    by = 11 + rng() * 6;
  } else if (shape < 0.62) {
    // Right on top of him. Almost no time, almost no thought.
    bx = CX + (rng() - 0.5) * 8;
    by = 7 + rng() * 4;
  } else {
    // The ordinary one, and still the commonest.
    bx = CX + (rng() - 0.5) * 12;
    by = 13 + rng() * 7;
  }

  // ── What the goalkeeper has decided ──
  //
  // The one decision that changes the finish completely, and it used to be the
  // same decision every time: stay, and shade. A keeper who comes has given you
  // the chip and taken away the placed side-foot; a keeper who stays has done
  // the opposite. That is the whole chance.
  const rush = rng();
  const keeperY = rush < 0.24
    ? 4.0 + rng() * 3.2          // off his line and closing
    : rush < 0.40
      ? 2.0 + rng() * 1.6        // a couple of steps out, committed to neither
      : 0.5 + rng() * 0.9;       // set on his line
  // How much he has read your angle. A keeper hurtling out has less time to get
  // across than one who has stayed, which is why coming out is a gamble.
  const shade = keeperY > 3.5 ? 0.28 : 0.45 + rng() * 0.2;
  const keeperX = clamp(CX + (bx - CX) * shade, POST_L - 1, POST_R + 1);

  // ── Who else is in it ──
  //
  // A recovering man behind you most of the time, nobody at all sometimes —
  // and occasionally somebody running SHOULDER TO SHOULDER with you, which is a
  // different chance again: he cannot tackle from there but he can put you off
  // and he can block the near side.
  const company = rng();
  const defenders: { x: number; y: number }[] = [];
  if (company < 0.18) {
    // Nobody. Genuinely clean through — the chance the kind is named after and
    // the one it almost never actually produced.
  } else if (company < 0.42) {
    // Alongside you, goal-side shoulder.
    defenders.push({
      x: clamp(bx + side * (1.4 + rng() * 1.4), 6, PITCH_W - 6),
      y: clamp(by - 0.6 + rng() * 2.2, 3.5, by + 2),
    });
  } else {
    // Chasing back, the way it always was.
    defenders.push({
      x: clamp(bx + (rng() - 0.5) * 6, 8, PITCH_W - 8),
      y: by + 2.5 + rng() * 4.5,
    });
  }

  return {
    ball: { x: bx, y: by },
    player: { x: bx, y: by + 1.2 },
    defenders,
    keeper: makeKeeper(keeperX, keeperY, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "one_on_one" as const, teammates: [], runner: null, passTarget: null,
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Wide and close to the byline — an acute angle, keeper shading his near post.
/**
 * FOUR WAYS TO HAVE NO ANGLE.
 *
 * Same problem as the one-on-one and the same fix. This built one picture: wide
 * on one side, one man inside you, keeper flat on his near post. What varies
 * here is how much of the goal there actually is to aim at, and whether the
 * thing in your way is the goalkeeper or a body on the line.
 */
function buildTightAngle(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const side = rng() < 0.5 ? -1 : 1;
  const shape = rng();

  let bx: number, by: number, keeperX: number, keeperY: number;
  const defenders: { x: number; y: number }[] = [];

  if (shape < 0.26) {
    // ── Almost on the byline ──
    // Barely any goal at all. The near post is the only thing on, and it is on
    // because the keeper cannot cover a ball struck from beside him.
    bx = CX + side * (13 + rng() * 4);
    by = 1.2 + rng() * 2.4;
    keeperX = clamp(CX + side * 3.4, POST_L + 0.3, POST_R - 0.3);
    keeperY = 0.5 + rng() * 0.6;
    defenders.push({ x: clamp(bx - side * (1.6 + rng() * 1.4), 6, PITCH_W - 6), y: clamp(by + 1.0, 1.5, 8) });
  } else if (shape < 0.50) {
    // ── A man on the post ──
    // The keeper has come to meet it and left somebody guarding the far post
    // behind him, which is the opening the ordinary version hands you.
    bx = CX + side * (10 + rng() * 5);
    by = 4 + rng() * 4;
    keeperX = clamp(CX + side * 3.0, POST_L + 0.4, POST_R - 0.4);
    keeperY = 1.8 + rng() * 1.6;
    defenders.push({ x: clamp(CX - side * 3.0, POST_L, POST_R), y: 0.9 + rng() * 0.8 });
    defenders.push({ x: clamp(bx - side * 2.6, 6, PITCH_W - 6), y: clamp(by + 1.4, 2, 10) });
  } else if (shape < 0.72) {
    // ── Pulled back off the line ──
    // Wide, but far enough out that the far corner is a real target rather than
    // a hopeful one. The most forgiving of the four.
    bx = CX + side * (9 + rng() * 5);
    by = 8 + rng() * 5;
    keeperX = clamp(CX + side * 2.0, POST_L + 0.4, POST_R - 0.4);
    keeperY = 0.8 + rng() * 1.2;
    defenders.push({ x: clamp(bx - side * (2.0 + rng() * 2), 6, PITCH_W - 6), y: clamp(by - 1 + rng() * 3, 2, 12) });
  } else {
    // ── The ordinary one ──
    bx = CX + side * (11 + rng() * 6);
    by = 3 + rng() * 6;
    keeperX = clamp(CX + side * 2.6, POST_L + 0.4, POST_R - 0.4);
    keeperY = 0.9 + rng() * 0.8;
    defenders.push({ x: clamp(bx - side * 2.5, 6, PITCH_W - 6), y: clamp(by + 1.5, 2, 10) });
  }

  return {
    ball: { x: bx, y: by },
    player: { x: bx + side * 0.9, y: by + 0.9 },
    defenders,
    keeper: makeKeeper(keeperX, keeperY, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "tight_angle" as const, teammates: [], runner: null, passTarget: null,
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Well outside the box — needs pace, and a screen to bend or lift the ball over.
/**
 * FIVE WAYS TO BE A LONG WAY OUT.
 *
 * Reported after playing it: "this long range shooting attacking scenario is
 * very common, it's basically this exact scenario every time." It was. Unlike
 * the one-on-one and the tight angle — which each pick one of several
 * pictures — this builder had a single layout: you dead central twenty-five
 * metres out, two defenders on a line in front of you, an empty penalty area
 * behind them, and `teammates: []` / `runner: null` / `receiver: null`, so
 * there was never anybody to play it to. Shoot or nothing, every time.
 *
 * The `addCover`/`addSupport` passes that run afterwards vary the NUMBER of
 * bodies, and that was doing real work — but the shape underneath never
 * changed, and shape is what you actually read when you look at a chance.
 *
 * The five below are different questions rather than the same question with
 * the furniture nudged: how much of the goal can I see, is the lane open, is
 * somebody about to close me down, and — the one that was missing entirely —
 * is there a better ball than the shot. `passTarget`/`runner` are set on the
 * shapes that have a man worth finding, so laying it off is a real option and
 * not a thing the situation refuses to model. The player's own bar for this:
 * "as long as you can score or you can pass, then that's good."
 *
 * The back line is still laid out relative to the GOAL, never relative to you
 * — see the note the original carried, which is preserved in every branch.
 */
function buildLongRange(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const shape = rng();
  const side = rng() < 0.5 ? -1 : 1;

  // ── The ordinary one: central, a screen of two, and a sight of goal ──
  if (shape < 0.34) {
    // Production's exact spread — this branch IS the old scenario, kept as
    // the most common one so the chance you get most often is the chance you
    // always got.
    const bx = CX + (rng() - 0.5) * 20;
    const by = 24 + rng() * 10;
    const line = clamp(by * 0.42, 8, 17);
    return {
      ball: { x: bx, y: by },
      player: { x: bx, y: by + 1.3 },
      defenders: [
        { x: clamp(CX - 3.5 - rng() * 7, 9, PITCH_W - 9), y: line + rng() * 1.8 },
        { x: clamp(CX + 3.5 + rng() * 7, 9, PITCH_W - 9), y: line + 1.2 + rng() * 2.4 },
      ],
      keeper: makeKeeper(CX + (rng() - 0.5) * 2, 1.6 + rng() * 1.4, rng),
      keeperStrength, follower: makeFollower(rng, by),
      goal: GOAL, crossbar: CROSSBAR,
      kind: "long_range" as const, teammates: [], runner: null, passTarget: null,
      receiver: null, receiverDone: false, teamRelationship,
    } as unknown as Scenario;
  }

  // ── A crowded box, and a man in it ──
  //
  // The one the report asked for by name: "it's this situation again, but also
  // in and around the box, there are defenders and also some of my teammates."
  // Bodies scattered through the penalty area rather than lined up in front of
  // you, and a team-mate among them who is genuinely findable. The shot is
  // still on — through traffic, which is what makes it a decision.
  if (shape < 0.56) {
    const bx = CX + (rng() - 0.5) * 16;
    const by = 23 + rng() * 7;
    const mate = { x: CX + side * (3 + rng() * 6), y: 7 + rng() * 6 };
    return {
      ball: { x: bx, y: by },
      player: { x: bx, y: by + 1.3 },
      // Three, not four. `addCover` puts another two to four on top of
      // whatever a builder places, and the first version of this shape carried
      // four of its own — which took the average long-range chance from 8.3%
      // to 5.7% converted over 1,500 measured shots. That is a difficulty
      // change wearing a variety change's clothes, which is exactly what
      // COVER_RANGE's own note warns about. The picture is still a crowded
      // one; there is just no longer a whole extra defender in it.
      defenders: [
        { x: clamp(CX - side * (4 + rng() * 5), 9, PITCH_W - 9), y: 14 + rng() * 3 },
        // Marking your man, loosely — goal-side and a stride off, not on him.
        { x: clamp(mate.x - side * (2.4 + rng() * 1.6), 8, PITCH_W - 8), y: clamp(mate.y + 1.2, 4, 12) },
        { x: clamp(CX + (rng() - 0.5) * 9, 8, PITCH_W - 8), y: 6 + rng() * 4 },
      ],
      keeper: makeKeeper(CX + (rng() - 0.5) * 2.5, 1.2 + rng() * 1.2, rng),
      keeperStrength, follower: makeFollower(rng, by),
      goal: GOAL, crossbar: CROSSBAR,
      kind: "long_range" as const, teammates: [],
      runner: makeRunner(mate, { x: mate.x + side * 1.5, y: mate.y + 2.5 }),
      passTarget: mate,
      receiver: null, receiverDone: false, teamRelationship,
    } as unknown as Scenario;
  }

  // ── Wide and deep: the angle is the problem, not the distance ──
  if (shape < 0.74) {
    const bx = CX + side * (10 + rng() * 6);
    const by = 21 + rng() * 8;
    const line = clamp(by * 0.44, 9, 17);
    return {
      ball: { x: bx, y: by },
      player: { x: bx - side * 0.8, y: by + 1.2 },
      defenders: [
        // One shows you inside, one holds the middle.
        { x: clamp(bx - side * (3 + rng() * 2.5), 8, PITCH_W - 8), y: clamp(by - 3 - rng() * 3, 6, 24) },
        { x: clamp(CX + (rng() - 0.5) * 6, 9, PITCH_W - 9), y: line + rng() * 2 },
      ],
      // He shades toward the near post from a ball this wide.
      keeper: makeKeeper(CX + side * (1.5 + rng() * 1.6), 1.4 + rng() * 1.2, rng),
      keeperStrength, follower: makeFollower(rng, by),
      goal: GOAL, crossbar: CROSSBAR,
      kind: "long_range" as const, teammates: [], runner: null, passTarget: null,
      receiver: null, receiverDone: false, teamRelationship,
    } as unknown as Scenario;
  }

  // ── Closing you down: hit it now or lose the chance ──
  //
  // Nobody is attached to you — the nearest man is three or four metres off
  // and arriving, which is a clock rather than a cage. "As long as someone is
  // not basically attached to your hip, then it's all fun."
  if (shape < 0.88) {
    const bx = CX + (rng() - 0.5) * 18;
    const by = 25 + rng() * 8;
    return {
      ball: { x: bx, y: by },
      player: { x: bx, y: by + 1.3 },
      defenders: [
        // Coming at you from an angle, not standing in the shooting lane. The
        // first version put him within a metre and a half of dead in front,
        // which measured 2.8% converted — that is not "hit it early", that is
        // a blocked shot with extra steps.
        { x: clamp(bx + side * (2.2 + rng() * 2.4), 8, PITCH_W - 8), y: by - 4.2 - rng() * 1.6 },
        { x: clamp(CX - 5 - rng() * 5, 9, PITCH_W - 9), y: 13 + rng() * 3 },
        { x: clamp(CX + 5 + rng() * 5, 9, PITCH_W - 9), y: 13 + rng() * 3 },
      ],
      keeper: makeKeeper(CX + (rng() - 0.5) * 2, 1.5 + rng() * 1.3, rng),
      keeperStrength, follower: makeFollower(rng, by),
      goal: GOAL, crossbar: CROSSBAR,
      kind: "long_range" as const, teammates: [], runner: null, passTarget: null,
      receiver: null, receiverDone: false, teamRelationship,
    } as unknown as Scenario;
  }

  // ── Miles out, and the lane is open ──
  //
  // The one worth taking on: thirty-plus metres, nobody within a few strides,
  // a deep line that has dropped off. Rare, and it should be.
  const bx = CX + (rng() - 0.5) * 12;
  const by = 30 + rng() * 5;
  return {
    ball: { x: bx, y: by },
    player: { x: bx, y: by + 1.3 },
    defenders: [
      { x: clamp(CX - 6 - rng() * 6, 9, PITCH_W - 9), y: 10 + rng() * 3 },
      { x: clamp(CX + 6 + rng() * 6, 9, PITCH_W - 9), y: 10 + rng() * 3 },
    ],
    keeper: makeKeeper(CX + (rng() - 0.5) * 2, 2.2 + rng() * 1.8, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "long_range" as const, teammates: [], runner: null, passTarget: null,
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Edge of the box, ball dropping from a cross — meet it first time.
function buildVolley(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const bx = CX + (rng() - 0.5) * 13;
  const by = 11 + rng() * 6;
  const side = rng() < 0.5 ? -1 : 1;
  const crosser = { x: side < 0 ? 4 + rng() * 5 : PITCH_W - 9 + rng() * 5, y: 5 + rng() * 5 };
  // ── The men in the box belong to the box ──
  //
  // These two were placed off YOU — one a metre and a half to your left, one
  // three to your right, both a stride in front — so a volley was struck into a
  // pair of shins from two metres, and 47.5% of them were blocked. That is not a
  // defence; it is two men standing on the ball. It is the same mistake
  // buildLongRange documents and addCover avoids, left in the one situation
  // where being crowded hurts most: a volley is a chance BECAUSE nobody is
  // close enough to stop you hitting it.
  //
  // They cover the goal instead, spread across the mouth and dropping with the
  // ball the way the back line does. You still have to beat them — there is now
  // room to try.
  // One of them, not two. Two spread across a seven-metre mouth is a screen, and
  // between them they covered the goal: the block rate barely moved when they
  // were pushed back, because it was never about the distance — it was about
  // there being no lane left. One man shades one side and leaves the other open,
  // which is a question you can answer.
  const line = clamp(by * 0.45, 5.5, 9.5);
  const shade = rng() < 0.5 ? -1 : 1;
  return {
    ball: { x: bx, y: by },
    player: { x: bx, y: by + 1.0 },
    defenders: [
      { x: clamp(CX + shade * (2 + rng() * 3.5), 10, PITCH_W - 10), y: line + rng() * 1.8 },
    ],
    keeper: makeKeeper(CX + (rng() - 0.5) * 2, 1.4 + rng() * 1.2, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "volley" as const, teammates: [crosser], runner: null, passTarget: null,
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Inside the six-yard box, meeting a cross with your head — tight marking.
function buildHeader(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const bx = CX + (rng() - 0.5) * 9;
  const by = 3.5 + rng() * 3.5;
  const side = rng() < 0.5 ? -1 : 1;
  const crosser = { x: side < 0 ? 3 + rng() * 4 : PITCH_W - 7 + rng() * 4, y: 4 + rng() * 4 };
  return {
    ball: { x: bx, y: by },
    player: { x: bx, y: by + 1.0 },
    defenders: [
      // Marking you goal-side, close but not standing inside you.
      { x: clamp(bx - side * (1.5 + rng() * 1.1), 8, PITCH_W - 8), y: clamp(by - 0.8, 1.5, 8) },
    ],
    keeper: makeKeeper(CX + (rng() - 0.5) * 2.5, 0.7 + rng() * 0.8, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "header" as const, teammates: [crosser], runner: null, passTarget: null,
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Byline, squaring it back for a team-mate arriving at the spot. The ball is level
// with the goal line, so nobody in the middle can be offside — which is exactly
// why this is the safest ball in football.
function buildCutback(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const side = rng() < 0.5 ? -1 : 1;
  const bx = CX + side * (9 + rng() * 5);
  const by = 1 + rng() * 3;
  const to = { x: CX + (rng() - 0.5) * 7, y: PEN_SPOT_Y - 1 + rng() * 3 };
  const from = { x: to.x + (rng() - 0.5) * 3, y: to.y + 2.5 + rng() * 1.5 };
  return {
    ball: { x: bx, y: by },
    player: { x: bx + side * 0.8, y: by + 0.9 },
    defenders: [
      { x: clamp(to.x - side * 3.5, 8, PITCH_W - 8), y: clamp(to.y - 1.5, 4, 12) },
    ],
    keeper: makeKeeper(CX + side * 1.5, 0.7 + rng() * 0.7, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "cutback" as const, teammates: [],
    runner: makeRunner(to, from), passTarget: to,
    receiver: rollReceiver("cutback", rng), receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// From the byline near the corner, whipped in for a run at the near/far post.
function buildBylineCross(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const side = rng() < 0.5 ? -1 : 1;
  const bx = WIDE_DELIVERY_X(side);
  const by = 1 + rng() * 3.5;
  const to = { x: CX + (rng() - 0.5) * 11, y: 4.5 + rng() * 5 };
  const from = { x: to.x - side * 2.5, y: to.y + 2.5 + rng() * 1.5 };
  return {
    ball: { x: bx, y: by },
    player: { x: bx + side * 0.8, y: by + 0.9 },
    defenders: [
      { x: clamp(to.x - side * 2.2, 8, PITCH_W - 8), y: clamp(to.y - 0.8, 3, 11) },
      { x: clamp(CX + side * 3, 8, PITCH_W - 8), y: clamp(to.y + 2.5, 5, 13) },
    ],
    keeper: makeKeeper(CX - side * 1.2, 1 + rng() * 0.9, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "byline_cross" as const, teammates: [],
    runner: makeRunner(to, from), passTarget: to,
    receiver: rollReceiver("byline_cross", rng), receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Splitting the defence for a team-mate on the shoulder of the last man. He is
// level with or behind the second-to-last defender — onside, as the laws
// require, judged at the moment the ball is played. (Spawning him already past
// the defence is what made every through-ball look like a blatant offside.)
//
// He does not set off and run onto it: nothing moves until you kick the ball.
// The space you are being asked to find is the yard or two in front of him, and
// he stretches into it — so the target sits just ahead of his feet rather than
// ten metres beyond the line where nobody will ever be.
function buildThroughBall(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const bx = CX + (rng() - 0.5) * 16;
  const by = 28 + rng() * 10;
  const lineY = clamp(by - 9 - rng() * 4, 15, 24);
  const defenders: Vec2[] = [
    { x: clamp(CX - 5 - rng() * 4, 10, PITCH_W - 10), y: lineY },
    { x: clamp(CX + 5 + rng() * 4, 10, PITCH_W - 10), y: lineY + 0.6 + rng() * 1.2 },
  ];
  // ── The one situation built around the offside line ──
  //
  // The second-last opponent here is the deeper of these two defenders — the
  // keeper is behind both — so that is the line the runner is measured against.
  // Usually he is onside, level with it or a stride behind. Sometimes he has
  // gone a yard early, and then playing him in is offside and you can SEE that
  // it is: he is drawn in front of the last man, on a flat camera, with nothing
  // moving. Nowhere else in the game is a man built beyond the line.
  const line = [...defenders.map(d => d.y), 2].sort((a, b) => a - b)[1];
  const early = rng() < 0.18;
  const startY = early ? line - (0.4 + rng() * 1.6) : line + 0.15 + rng() * 2.2;
  const from = { x: clamp(CX + (rng() - 0.5) * 14, 12, PITCH_W - 12), y: startY };
  // The yard in front of him, between him and the goal.
  const to = { x: clamp(from.x + (rng() - 0.5) * 4, 12, PITCH_W - 12), y: clamp(from.y - 2 - rng() * 2, 6, HALF_LEN) };
  return {
    ball: { x: bx, y: by },
    player: { x: bx, y: by + 1.3 },
    defenders,
    keeper: makeKeeper(CX + (rng() - 0.5) * 2, 2 + rng() * 2, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "through_ball" as const, teammates: [],
    runner: makeRunner(to, from), passTarget: to,
    receiver: rollReceiver("through_ball", rng), receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Deep and safe — simple recycling pass. No receiver, so it resolves as a plain
// completed/failed delivery rather than chaining a shot.
function buildMidfieldPass(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const bx = 14 + rng() * (PITCH_W - 28);
  const by = 34 + rng() * 12;
  const to = { x: clamp(bx + (rng() - 0.5) * 20, 8, PITCH_W - 8), y: clamp(by - 6 - rng() * 7, 24, 44) };
  const from = { x: to.x + (rng() - 0.5) * 3, y: to.y + 2 + rng() * 2 };
  return {
    ball: { x: bx, y: by },
    player: { x: bx, y: by + 1.3 },
    defenders: [
      { x: clamp((bx + to.x) / 2 + (rng() - 0.5) * 7, 8, PITCH_W - 8), y: clamp((by + to.y) / 2, 28, 44) },
    ],
    keeper: makeKeeper(CX, 1.5, rng),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "midfield_pass" as const, teammates: [],
    runner: makeRunner(to, from, RUNNER_SPEED * 0.55), passTarget: to,
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Penalty — the spot is 11 m out, the keeper must stay on his line.
//
// Nobody stands behind the kicker. Reported directly, and rightly: "there's
// a teammate of mine standing just behind me... I have no clue why that's
// happening." That was `follower` — the one rebound-chaser slot every
// scenario has — hardcoded a couple of metres back from the spot instead of
// off to a side, which put a body right where the run-up happens.
//
// The four men actually in a real penalty picture stand outside the box, one
// team-mate and one defender on each side of the D, ready for a save or a
// post that comes back out — never for a shot that goes straight in, and
// never for you: this engine has exactly one interactive rebound-chaser
// (`follower`), which is one of the two team-mates here, never the kicker.
// The other three — the far team-mate and both defenders — are drawn but
// cannot poach; a chase-the-spill mechanic with four independent candidates
// is a bigger change than a positioning fix earns.
function buildPenalty(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const followerSide = rng() < 0.5 ? -1 : 1;
  // Real IFAB geometry: the D's arc is 9.15 m from the spot and meets the
  // box's own edge (16.5 m from goal) about 7.3 m either side of it.
  const dx = 7.2 + rng() * 1.3;
  const rowY = BOX_DEPTH + 0.7 + rng() * 1.1;
  const mateY = rowY + 1.5 + rng() * 1.1;
  const leftDefender = { x: CX - dx, y: rowY };
  const rightDefender = { x: CX + dx, y: rowY };
  const leftMate = { x: CX - dx - 0.9, y: mateY };
  const rightMate = { x: CX + dx + 0.9, y: mateY };
  const follower = followerSide > 0 ? rightMate : leftMate;
  const otherMate = followerSide > 0 ? leftMate : rightMate;
  return {
    ball: { x: CX, y: PEN_SPOT_Y },
    player: { x: CX, y: PEN_SPOT_Y + 1.6 },
    defenders: [leftDefender, rightDefender],
    // A penalty keeper never advances before the kick — see makeKeeper's
    // allowAdvance.
    keeper: makeKeeper(CX + (rng() - 0.5) * 1.2, 0.4, rng, false),
    keeperStrength,
    follower: { x: follower.x, y: follower.y, active: false, shot: false } as Follower,
    goal: GOAL, crossbar: CROSSBAR,
    kind: "penalty" as const, teammates: [otherMate], runner: null, passTarget: null,
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Free kick — the wall stands the regulation 9.15 m from the ball, on the line
// between the ball and the goal. Bend it round or lift it over.
function buildFreeKick(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const bx = CX + (rng() - 0.5) * 16;
  const by = 18 + rng() * 8;
  const toGoal = normalize({ x: CX - bx, y: -by });
  const wallCx = bx + toGoal.x * 9.15;
  const wallCy = by + toGoal.y * 9.15;
  const wallSize = 3 + (rng() < 0.4 ? 1 : 0);
  const defenders: Vec2[] = [];
  // Shoulder to shoulder across the shot line, spaced so they read as a wall of
  // individual players rather than one solid blob.
  const across = { x: -toGoal.y, y: toGoal.x };
  for (let i = 0; i < wallSize; i++) {
    const off = (i - (wallSize - 1) / 2) * 1.15;
    defenders.push({
      x: clamp(wallCx + across.x * off, 4, PITCH_W - 4),
      y: clamp(wallCy + across.y * off, 2, HALF_LEN),
    });
  }
  return {
    ball: { x: bx, y: by },
    player: { x: bx, y: by + 2 },
    defenders,
    // On his line — see makeKeeper's allowAdvance. Reported directly: he was
    // coming out to the edge of his six-yard box before the kick was even
    // taken, which a real keeper never does at a direct free kick.
    keeper: makeKeeper(CX + (rng() - 0.5) * 2.5, 1 + rng() * 0.8, rng, false),
    keeperStrength, follower: makeFollower(rng, by),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "free_kick" as const, teammates: [], runner: null, passTarget: null,
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Corner — taken from the corner arc, delivered into the box for a header.
//
// Two bugs reported together, off one screenshot. First: the ball started
// from basically the six-yard box. It did — `WIDE_DELIVERY_X` is sized for
// the CLOSE-UP frame this situation cuts TO once the ball arrives, not the
// wide establishing shot (`crossViewport`, set on every corner in
// buildScenario) actually on screen at the moment of the kick, and that wide
// shot is already sized to hold a position genuinely near the touchline —
// so this now uses one, rather than the CLOSE-UP frame's own coordinates.
//
// Not the literal corner arc, though — every scenario is held to one fixed
// zoom (tests/star/support.mts: "a tactics board does not zoom"), and within
// that fixed frame the true arc leaves under 10% of the screen for the
// power-drag gesture to pull back into, against the ~18% the weakest pull
// needs (tests/star/aiming.mts). 6 m in from the touchline is the closest
// this frame can actually hold while leaving that gesture room — still
// outside the box by some margin, and a world away from where it was.
//
// Second: "there should be at most one more defender than teammates... you
// could have four teammates and four defenders... five teammates and six
// defenders" — several examples, always at most one apart. It was one
// team-mate (the header target) against two-to-six defenders, because the
// generic addCover/addSupport pass (see COVER_RANGE/SUPPORT_RANGE, both
// zeroed for "corner" below) draws each side's count independently with no
// relationship to the other. A real ratio needs to be built by hand.
function buildCorner(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const side = rng() < 0.5 ? -1 : 1;
  // In the corner arc itself (1 m radius) — see CORNER_VIEW_X for the frame
  // that makes room for it. Same two rng() draws as the old 6-7.5 m spot, so
  // nothing else about a seeded corner moves.
  const bx = side > 0 ? PITCH_W - (0.45 + rng() * 0.3) : 0.45 + rng() * 0.3;
  const by = 0.45 + rng() * 0.3;
  const to = { x: CX + (rng() - 0.5) * 10, y: 4 + rng() * 5 };
  const from = { x: to.x - side * 2.2, y: to.y + 2.5 + rng() * 1.5 };

  const teamCount = 3 + Math.floor(rng() * 4);         // 3–6, the target runner included
  const defCount = teamCount + (rng() < 0.5 ? 0 : 1);  // equal, or one spare — never more

  // Near post, central (roughly where `to` is), far post, and the edge of
  // the box for a man arriving late.
  const ZONES = [
    { x: CX - side * 9, y: 4.5 },
    { x: CX,            y: 6.5 },
    { x: CX + side * 9, y: 5 },
    { x: CX + side * 3, y: 12 },
  ];
  const teammates: { x: number; y: number }[] = [];
  for (let i = 1; i < teamCount; i++) {                 // i=0 is the runner itself
    const z = ZONES[i % ZONES.length];
    teammates.push({
      x: clamp(z.x + (rng() - 0.5) * 3.5, 9, PITCH_W - 9),
      y: clamp(z.y + (rng() - 0.5) * 2.5, 2, 15),
    });
  }
  // The first defender marks the actual header target tightly — a header
  // in a crowd is supposed to be a harder strike than a cutback, and that
  // difference lives in how close his marker is standing, not in a fixed
  // number alone. The rest mark whichever team-mate is theirs, goal-side.
  const defenders: { x: number; y: number }[] = [
    { x: clamp(to.x + (rng() - 0.5) * 4, 8, PITCH_W - 8), y: clamp(to.y + 0.8, 3, 11) },
  ];
  for (let i = 1; i < defCount; i++) {
    const mark = teammates[(i - 1) % Math.max(1, teammates.length)] ?? to;
    defenders.push({
      x: clamp(mark.x + (rng() - 0.5) * 2, 8, PITCH_W - 8),
      y: clamp(mark.y - 1.2 - rng() * 1.5, 2, 15),
    });
  }

  return {
    ball: { x: bx, y: by },
    player: { x: bx + side * 1.2, y: by + 1.2 },
    defenders,
    keeper: makeKeeper(CX + side * 1.5, 1.2 + rng() * 1, rng),
    keeperStrength, follower: makeFollower(rng, 9),
    goal: GOAL, crossbar: CROSSBAR,
    kind: "corner" as const, teammates,
    runner: makeRunner(to, from), passTarget: to,
    receiver: rollReceiver("corner", rng), receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Build-up play — deep in your own half, two options: a safe ball and a harder
// forward one. The harder one is likelier to win the ball straight back.
function buildBuildup(rng: () => number, keeperStrength: number, teamRelationship: number) {
  const bx = 14 + rng() * (PITCH_W - 28);
  const by = 40 + rng() * 11;
  const easyTo = { x: clamp(bx + (rng() - 0.5) * 15, 6, PITCH_W - 6), y: clamp(by + 2 + rng() * 5, 34, HALF_LEN + 4) };
  const hardTo = { x: clamp(CX + (rng() - 0.5) * 22, 10, PITCH_W - 10), y: clamp(by - 14 - rng() * 6, 18, 34) };
  const defenders: Vec2[] = [
    { x: clamp((bx + hardTo.x) / 2 + (rng() - 0.5) * 7, 8, PITCH_W - 8), y: clamp((by + hardTo.y) / 2, 24, 44) },
  ];
  // ── The second man marks him, GOAL-side ──
  //
  // He used to stand 2.5 m in front of the target on the ball side, which is
  // not where a marker stands — it is where a man cutting the pass out stands,
  // and having him there by construction took the decision out of the
  // situation. It did not show while the target man was being dropped back
  // behind him by settleOnside; the moment the target was allowed to stay
  // forward he was sitting in the lane.
  if (rng() < 0.55) {
    defenders.push({ x: clamp(hardTo.x + (rng() - 0.5) * 9, 8, PITCH_W - 8), y: clamp(hardTo.y - 2.5, 12, 40) });
  }
  const hardRunner = makeRunner(hardTo, { x: hardTo.x + (rng() - 0.5) * 3, y: hardTo.y + 3 }, RUNNER_SPEED * 0.8);
  const easyRunner = makeRunner(easyTo, { x: easyTo.x, y: easyTo.y + 1.5 }, RUNNER_SPEED * 0.5);
  return {
    ball: { x: bx, y: by },
    player: { x: bx, y: by + 1.3 },
    defenders,
    keeper: makeKeeper(CX, 1.5, rng),
    keeperStrength, follower: { x: CX, y: 40, active: false, shot: false } as Follower,
    goal: GOAL, crossbar: CROSSBAR,
    kind: "buildup" as const,
    teammates: [],
    runner: hardRunner,
    passTarget: hardTo,
    secondaryRunners: [easyRunner],
    receiver: null, receiverDone: false, teamRelationship,
  } as unknown as Scenario;
}

// Build one scenario of a given kind, applying default viewport + new fields.
export function buildScenario(kind: ScenarioKind, rng: () => number, keeperStrength = 62, teamRelationship = 60, vision = 55): Scenario {
  const ks = clamp(keeperStrength, 0, 100);
  const tr = clamp(teamRelationship, 0, 100);
  let sc: Scenario;
  switch (kind) {
    case "one_on_one": sc = buildOneOnOne(rng, ks, tr) as Scenario; break;
    case "tight_angle": sc = buildTightAngle(rng, ks, tr) as Scenario; break;
    case "long_range": sc = buildLongRange(rng, ks, tr) as Scenario; break;
    case "volley": sc = buildVolley(rng, ks, tr) as Scenario; break;
    case "header": sc = buildHeader(rng, ks, tr) as Scenario; break;
    case "cutback": sc = buildCutback(rng, ks, tr) as Scenario; break;
    case "byline_cross": sc = buildBylineCross(rng, ks, tr) as Scenario; break;
    case "through_ball": sc = buildThroughBall(rng, ks, tr) as Scenario; break;
    case "midfield_pass": sc = buildMidfieldPass(rng, ks, tr) as Scenario; break;
    case "penalty": sc = buildPenalty(rng, ks, tr) as Scenario; break;
    case "free_kick": sc = buildFreeKick(rng, ks, tr) as Scenario; break;
    case "corner": sc = buildCorner(rng, ks, tr) as Scenario; break;
    case "buildup": sc = buildBuildup(rng, ks, tr) as Scenario; break;
  }
  if (!sc.secondaryRunners) sc.secondaryRunners = [];
  addCover(sc, rng);
  standOff(sc);
  // If the goal is on screen, whoever you find shoots. Set here rather than in
  // thirteen builders so it cannot be forgotten in one of them — which is
  // exactly how laying it off inside the box used to end the highlight with
  // nobody having done anything.
  if (!sc.receiver && goalInView(kind)) sc.receiver = rollReceiver(kind, rng);
  // A fixed-frame situation knows its rectangle before anybody is placed in it,
  // and everything placed afterwards is placed INSIDE that rectangle. Doing it
  // the other way round — scatter people across a penalty area, then squeeze
  // them into a frame two thirds as wide — piled them onto the taker in the
  // corner.
  if (kind === "corner" || kind === "byline_cross") {
    // Watched from the side, then cut to the ordinary view when it arrives.
    const side = sc.ball.x >= CX ? 1 : -1;
    sc.facing = side > 0 ? "right" : "left";
    sc.viewport = kind === "byline_cross"
      ? crossViewportOnBall(sc.ball, side)
      : crossViewport(side, kind === "corner" ? CORNER_VIEW_X : CROSS_VIEW_X);
    sc.crossSwitchY = CROSS_SWITCH_Y;
    sc.crossSwitchView = WIDE_DELIVERY_VIEW;
  }
  if (sc.passDifficulty === undefined) sc.passDifficulty = 0;
  if (sc.chainDepth === undefined) sc.chainDepth = 0;
  addSupport(sc, rng, vision);
  if (!sc.viewport) sc.viewport = scenarioViewport(sc);
  fitToView(sc);
  settleOnside(sc, rng);
  // ── The guide points at the man, not at where he used to be ──
  //
  // `fitToView` syncs the pass target to the runner, and then `settleOnside`
  // MOVES the runner — dropping him back onside, or stepping him clear of you.
  // Nothing re-synced afterwards, so the target sat wherever he had been: in a
  // build-up, measured eight metres in front of him. You aimed where the game
  // told you to and the ball went over his head.
  if (sc.viewport) {
    const vp = sc.viewport, inset = 1.4;
    syncPassTarget(
      sc,
      (x) => clamp(x, vp.x1 + inset, vp.x2 - inset),
      (y) => clamp(y, Math.max(vp.y1 + inset, 0.3), vp.y2 - inset),
    );
  }
  keepInsideTheCut(sc);
  clearThePassingLane(sc);
  // Who was the ambitious ball, now that everybody has stopped being moved
  // around. Read once here rather than at reception, because by reception the
  // runners have run and "the furthest forward option" would mean the furthest
  // forward option NOW, which is not the choice you were offered.
  {
    const opts = [...(sc.runner ? [sc.runner] : []), ...sc.secondaryRunners];
    sc.forwardMostY = opts.length ? Math.min(...opts.map(r => r.pos.y)) : undefined;
  }
  return sc;
}

// How many team-mates come and make themselves available, by situation. Dead
// balls get none — a wall and a set piece are a still frame by design — and
// build-up already ships with two outlets of its own.
/**
 * How many team-mates come and make themselves available — before vision.
 *
 * Fewer than there were, and deliberately. Counting the players in the game this
 * is modelled on: four to seven opponents in a chance, and ONE team-mate beside
 * you, sometimes two. Ours had it exactly the wrong way round — two or three
 * team-mates and one or two defenders — which is why the pitch looked empty at
 * the goal end and crowded around the ball, and why the offside line was a
 * fiction.
 */
/**
 * HOW MANY OF YOURS COME — also a range, and for the same reason.
 *
 * This was flat zero for every shooting chance: you, and nobody else. The
 * reference has two blue shirts on the screen and that is where the number came
 * from, but a fixed zero means a one-on-one NEVER has an option in it, which is
 * both repetitive and one of the two reasons the pitch felt empty.
 *
 * A shooting chance can now come with somebody alongside — not usually, but
 * often enough that looking up is worth doing. `addSupport` still adds whatever
 * your vision earns you ON TOP of this, so the good passer still sees more than
 * the number here, and a support player is still only ever placed in space he
 * could actually receive in (bestSupportPoint).
 */
const SUPPORT_RANGE: Record<ScenarioKind, [number, number]> = {
  one_on_one: [0, 1], tight_angle: [0, 1], volley: [0, 1], header: [0, 1],
  long_range: [0, 2],
  // A ball that has to be played to somebody already HAS somebody to play it to
  // — the target runner is not counted here — so these add little of their own.
  cutback: [0, 1], byline_cross: [0, 1], through_ball: [0, 1],
  // A corner builds its whole crowd by hand now — see buildCorner — so it
  // can hold to a defender/team-mate ratio; supportSeen(vision) still adds
  // on top for a sharp-eyed player, which only ever helps the team-mate side
  // of that ratio, never hurts it.
  corner: [0, 0],
  midfield_pass: [1, 2], buildup: [0, 2],
  // Nobody makes a run while the referee is waiting for you to place the ball.
  penalty: [0, 0], free_kick: [0, 0],
};

/**
 * …and how many of them you can actually SEE.
 *
 * §13.1 again — vision is meant to widen your vocabulary rather than raise a
 * hidden percentage, and the player's own words for it were "vision gives you
 * more players to pass to in scenarios". So it does, literally: at 30 you have
 * the obvious man, at 90 you have three. It used to draw rings over people
 * instead, which is a HUD feature wearing an attribute's clothes.
 */
export function supportSeen(vision: number, roll = 0.5): number {
  const v = clamp(vision, 0, 100);
  if (v < 40) return 0;
  // A smooth curve rather than two big steps (Mikey, 25 Sep 2026: "the more
  // vision you have, the more options you have"). 40 — where a career starts —
  // is exactly the one man it always was; every 10 points after that is a
  // quarter of a man on average, so 80 is one extra and 100 is one and a
  // half. It used to jump to two at 70 and then do nothing up to 100, so
  // training vision past 70 bought nothing. `roll` (0-1) decides whether a
  // fraction rounds up.
  const expected = 1 + (v - 40) / 40;
  const whole = Math.floor(expected);
  return whole + (roll < expected - whole ? 1 : 0);
}

/**
 * Give the DEFENCE some numbers.
 *
 * Counting the players in the game this is modelled on: four to seven opponents
 * in a chance, and one team-mate beside you. Ours had one or two defenders, and
 * the consequences ran a long way — the goal end of the pitch was empty, the
 * offside line was drawn round the nearest recovering full-back, and shooting
 * from anywhere was a question of beating the keeper and nobody else.
 *
 * These are the men between the ball and the goal that the builders do not
 * place: a covering pair in front of the keeper, and a body or two further out.
 * They are laid out relative to the GOAL, never relative to you, for the same
 * reason the back line is — a defence that arranges itself around wherever the
 * ball happens to be is not a defence.
 */
/**
 * HOW MANY THEY GET BACK — a range, not a number.
 *
 * This was one fixed count per kind, and it is the single biggest reason the
 * game was reported as having "only four or five situations, identical every
 * time". Every one-on-one had exactly three opponents in it. Every cutback had
 * four. The builders jitter positions by a metre or two, but the PICTURE — how
 * many bodies, how much of the goal you can see — was the same on every chance
 * of that kind you were ever given.
 *
 * A range instead, rolled per chance. The placement underneath is untouched:
 * they still come back goal-side, still spread across the width of the box,
 * still never in their own six-yard box and never in front of the offside line
 * on a through-ball. What changes is how many of them there are, which is the
 * thing you actually read when you look at a chance and decide what it is.
 *
 * The low end of each range is a real chance and the high end is a bad one, so
 * the same kind now spans "he is clean through" to "there is no way through
 * here" — and both are one-on-ones.
 */
const COVER_RANGE: Record<ScenarioKind, [number, number]> = {
  //
  // Every range is centred on the count this kind used to have, so the AVERAGE
  // chance is exactly as hard as it was and only the spread is new. That is
  // deliberate and it was learned the hard way: widening these upward on the
  // first attempt moved four of the measured distributions in tests/star out of
  // their tuned bounds at once — blocks up to 34%, cutbacks converting at 48%.
  // Variety is worth a lot and it is not worth silently re-balancing the game.
  one_on_one: [1, 3],
  tight_angle: [2, 4],
  volley: [1, 3],
  header: [2, 4],
  long_range: [2, 4],
  cutback: [2, 4],
  byline_cross: [2, 4],
  through_ball: [1, 3],
  midfield_pass: [0, 2],
  buildup: [0, 2],
  // A free kick already has a wall of three or four in front of it, and they
  // ARE the cover. Adding more put bodies across the flight of a ball lifted
  // over the wall, so the one free kick that is supposed to work could not.
  // Corner also builds its own defenders now, in the same ratio as its
  // team-mates — see buildCorner.
  penalty: [0, 0], free_kick: [0, 0], corner: [0, 0],
};

/**
 * A count in [lo, hi], but USUALLY the middle of it.
 *
 * Two rolls averaged rather than one, which is a triangular distribution: the
 * extremes still happen and the centre happens most. A flat roll over the same
 * range looked right and was not, because how hard a chance is does not scale
 * linearly with how many bodies are in it — the jump from three defenders to
 * four costs you far more than the jump from two to three gains you. Measured
 * over 500 volleys a flat roll pushed the blocked rate from 24% to 34% without
 * changing the average defender count at all.
 *
 * So: the ordinary chance stays the ordinary chance, and the wide-open one and
 * the hopeless one are things that happen sometimes.
 */
function bodyCount(lo: number, hi: number, rng: () => number): number {
  if (hi <= lo) return lo;
  return lo + Math.round(((rng() + rng()) / 2) * (hi - lo));
}

function addCover(sc: Scenario, rng: () => number) {
  const [lo, hi] = COVER_RANGE[sc.kind] ?? [0, 0];
  const want = bodyCount(lo, hi, rng);
  // ── The one situation whose line is already drawn ──
  //
  // A through-ball is built around its offside line: the runner is placed
  // against the deeper of two defenders on purpose, sometimes a yard the wrong
  // side of it. Dropping a covering man in FRONT of that line makes him the
  // second-last opponent, moves the line to him, and puts the runner comfortably
  // onside every time — which is how a fifth of through-balls went from being
  // offside to none of them being.
  //
  // So here he covers from behind, as a midfielder tracking back would.
  const behind = sc.kind === "through_ball";
  const existing = sc.defenders.map(d => d.y).sort((a, b) => a - b);
  for (let i = 0; i < want; i++) {
    // Otherwise a cover defender lives between the goal and the ball, spread
    // across the width of the box, deeper than the men already placed.
    const deepest = Math.min(...sc.defenders.map(d => d.y), sc.ball.y);
    const band = behind
      ? (existing[existing.length - 1] ?? sc.ball.y * 0.6) + 1.5 + rng() * 4
      : goalInView(sc.kind)
        ? clamp(deepest * (0.35 + 0.3 * (i / Math.max(1, want))), 3.5, 15)
        // No goal in the rectangle means no goal to defend: a midfield man
        // covers the space just ahead of the ball. Sending him back to guard a
        // penalty area thirty metres outside the frame dragged the frame down
        // there with him, and a ball driven up the pitch reached that goal
        // instead of leaving the situation.
        : clamp(sc.ball.y - 6 - rng() * 8, 6, Math.max(7, sc.ball.y - 3));

    // ── Across the width, and never behind the keeper ──
    //
    // They used to alternate left, right, left off a random spread, so three of
    // them put two on the same side a stride apart, marking nobody. And the
    // depth was free to land in front of the keeper — defenders standing
    // between him and his own goal line, which is not a thing that happens.
    const lane = want <= 1 ? 0 : (i / (want - 1)) - 0.5;   // -0.5 … +0.5
    const floorY = behind ? 2.5 : Math.max(3.5, sc.keeper.y + 2);
    const at = {
      x: clamp(CX + lane * 26 + (rng() - 0.5) * 5, 8, PITCH_W - 8),
      y: clamp(band + (rng() - 0.5) * 2.5, floorY, Math.max(floorY, sc.ball.y - 1)),
    };
    // Not on top of the keeper, not on top of each other, and not on top of you.
    if (Math.hypot(at.x - sc.keeper.x, at.y - sc.keeper.y) < 2.5) at.y += 2.5;
    for (let k = 0; k < 8; k++) {
      const clash = sc.defenders.some(d => Math.hypot(d.x - at.x, d.y - at.y) < 3)
        || Math.hypot(at.x - sc.player.x, at.y - sc.player.y) < 4.5
        || Math.hypot(at.x - sc.ball.x, at.y - sc.ball.y) < 4;
      if (!clash) break;
      at.x = clamp(at.x + (lane >= 0 ? 2.6 : -2.6), 8, PITCH_W - 8);
      at.y = clamp(at.y + 1.1, floorY, HALF_LEN);
    }
    sc.defenders.push(at);
  }
}

/**
 * Give the attack some life.
 *
 * Team-mates were a decorative `Vec2[]`, so in a shooting scenario you had
 * exactly one option — hit it — while the defence closed you down. These are
 * real runners: they start somewhere plausible, immediately find the best space
 * available to them, and keep looking for a better spot while you hold the ball.
 */
function addSupport(sc: Scenario, rng: () => number, vision = 55) {
  const [slo, shi] = SUPPORT_RANGE[sc.kind] ?? [0, 0];
  const base = bodyCount(slo, shi, rng);
  // Dead balls are a still frame by design and gain nobody from vision.
  const dead = sc.kind === "penalty" || sc.kind === "free_kick";
  // The round-up roll for supportSeen comes from where the ball is, not from
  // `rng`: drawing from `rng` here would shift every later placement in every
  // seeded chance, and a starting player's vision (40) never needs it.
  const visionRoll = Math.abs(Math.sin(sc.ball.x * 12.9898 + sc.ball.y * 78.233) * 43758.5453) % 1;
  const want = dead ? base : base + supportSeen(vision, visionRoll);
  // Where a man may stand: the rectangle if this situation already has one, the
  // pitch otherwise.
  const vp = sc.viewport;
  // …and no nearer the goal than the offside line, so the space he is offered in
  // is space he is allowed to be standing in. Correcting him afterwards was
  // worse: it dropped him onto a spot chosen for legality rather than for space,
  // and a support player offered in no space at all is not an option.
  const line = opponentLine(sc);
  const onsideY = line.length >= 2 ? line[1] + 0.3 : 0;
  const lo = {
    x: vp ? vp.x1 + 2.5 : 5,
    y: Math.max(onsideY, vp ? Math.max(vp.y1 + 2.5, 2.5) : 2.5),
  };
  const hi = { x: vp ? vp.x2 - 2.5 : PITCH_W - 5, y: vp ? vp.y2 - 2.5 : HALF_LEN + 4 };
  if (hi.y < lo.y) lo.y = hi.y;

  for (let i = 0; i < want; i++) {
    // A plausible starting point — level with or just behind the ball, off to
    // one side — which the space evaluation then improves on immediately.
    const side = i === 0 ? (rng() < 0.5 ? -1 : 1) : (rng() < 0.5 ? -1 : 1);
    // ── Where a forward stands ──
    //
    // On the shoulder of the last man when the defence is set in front of you,
    // not loitering beside you. Starting the space search from your own position
    // meant that with a block eighteen metres ahead, the best spot it could find
    // was six metres from your feet — so nobody was ever ahead of the ball and
    // there was nothing to aim at but the keeper.
    const onShoulder = onsideY > 0 && sc.player.y - onsideY > 6;
    const start = {
      x: clamp(sc.player.x + side * (7 + rng() * 7), lo.x, hi.x),
      y: onShoulder
        ? clamp(onsideY + 0.5 + rng() * 4.5, lo.y, hi.y)
        : clamp(sc.player.y + (rng() - 0.35) * 10, lo.y, hi.y),
    };
    // Wide situations put the carrier at the edge of the frame, where the clamp
    // above would fold the start position back on top of him. Try the other
    // side, then the middle, then give up and go and stand in front of goal —
    // which on a cross is where he was always going to end up anyway.
    if (Math.hypot(start.x - sc.player.x, start.y - sc.player.y) < 5) {
      start.x = clamp(sc.player.x - side * (8 + rng() * 6), lo.x, hi.x);
      if (Math.hypot(start.x - sc.player.x, start.y - sc.player.y) < 5) {
        start.x = clamp(CX + (CX - sc.player.x) * 0.5, lo.x, hi.x);
        start.y = clamp(sc.player.y + 7 + rng() * 5, lo.y, hi.y);
      }
      if (Math.hypot(start.x - sc.player.x, start.y - sc.player.y) < 5) {
        start.x = clamp(CX + (rng() - 0.5) * 9, lo.x, hi.x);
        start.y = clamp(SIX_DEPTH + rng() * 5, lo.y, hi.y);
      }
    }
    // Nobody moves until you kick it, so a support player has to be standing
    // somewhere worth finding from the moment the scenario opens. He is placed
    // at the best point near where he broke from rather than setting off for it.
    //
    // The space search knows about the pitch, not about the rectangle — so on a
    // tight frame it would happily send him just outside it, and the clamp that
    // pulled him back in landed him on the taker's shoulder. Kept inside, and if
    // the best available spot is still on top of you, he goes and stands in the
    // middle of the goal instead, which on a cross is a better idea anyway.
    const spot = bestSupportPoint(sc, sc.ball, start);
    spot.x = clamp(spot.x, lo.x, hi.x);
    spot.y = clamp(spot.y, lo.y, hi.y);
    // The space search will happily walk him back down the pitch to find a
    // cleaner lane, which is good reasoning and the wrong shape: a forward
    // holds the line and moves ACROSS to find the angle. Kept within a few
    // metres of the shoulder; the search still picks which side of it.
    if (onShoulder) spot.y = Math.min(spot.y, lo.y + 5);
    // Nobody starts on top of you. The fallback spot is in front of goal, which
    // on a cross is where he was going anyway — but in a situation whose offside
    // line is a long way out, in front of goal is not somewhere he may stand, so
    // it walks back down the pitch until it is both clear of you and legal.
    for (let tries = 0; tries < 14; tries++) {
      if (Math.hypot(spot.x - sc.player.x, spot.y - sc.player.y) >= 5) break;
      spot.x = clamp(CX + (rng() - 0.5) * 11, lo.x, hi.x);
      spot.y = clamp(Math.max(SIX_DEPTH + 1, lo.y) + rng() * 6 + tries * 1.6, lo.y, hi.y);
    }
    const r = makeRunner(spot, spot, RUNNER_SPEED * 0.95, "support");
    r.moving = false;
    r.sprint = false;
    sc.secondaryRunners.push(r);
  }
}

// How often each scenario kind shows up, by the player's position. Attackers see
// mostly finishing chances; wide players get more crosses/cutbacks; central and
// deep players get more through-balls and safe build-up passes.
const DEFAULT_WEIGHTS: Record<ScenarioKind, number> = {
  one_on_one: 9, tight_angle: 9, long_range: 9, volley: 9, header: 9,
  cutback: 9, byline_cross: 9, through_ball: 9, midfield_pass: 7,
  penalty: 3, free_kick: 5, corner: 6, buildup: 7,
};

const POSITION_WEIGHTS: Record<string, Record<ScenarioKind, number>> = {
  ST:  { one_on_one: 20, tight_angle: 14, long_range: 3,  volley: 14, header: 16, cutback: 5,  byline_cross: 2,  through_ball: 6,  midfield_pass: 2,  penalty: 5, free_kick: 3, corner: 2, buildup: 5 },
  CAM: { one_on_one: 14, tight_angle: 10, long_range: 12, volley: 10, header: 8,  cutback: 6,  byline_cross: 3,  through_ball: 14, midfield_pass: 5,  penalty: 3, free_kick: 5, corner: 2, buildup: 8 },
  LW:  { one_on_one: 12, tight_angle: 14, long_range: 6,  volley: 8,  header: 5,  cutback: 10, byline_cross: 16, through_ball: 6,  midfield_pass: 5,  penalty: 2, free_kick: 3, corner: 6, buildup: 7 },
  RW:  { one_on_one: 12, tight_angle: 14, long_range: 6,  volley: 8,  header: 5,  cutback: 10, byline_cross: 16, through_ball: 6,  midfield_pass: 5,  penalty: 2, free_kick: 3, corner: 6, buildup: 7 },
  CM:  { one_on_one: 5,  tight_angle: 3,  long_range: 12, volley: 5,  header: 3,  cutback: 6,  byline_cross: 4,  through_ball: 16, midfield_pass: 10, penalty: 2, free_kick: 6, corner: 4, buildup: 24 },
  LM:  { one_on_one: 7,  tight_angle: 8,  long_range: 6,  volley: 5,  header: 3,  cutback: 10, byline_cross: 16, through_ball: 10, midfield_pass: 8,  penalty: 2, free_kick: 4, corner: 6, buildup: 15 },
  RM:  { one_on_one: 7,  tight_angle: 8,  long_range: 6,  volley: 5,  header: 3,  cutback: 10, byline_cross: 16, through_ball: 10, midfield_pass: 8,  penalty: 2, free_kick: 4, corner: 6, buildup: 15 },
  CDM: { one_on_one: 2,  tight_angle: 2,  long_range: 12, volley: 2,  header: 3,  cutback: 3,  byline_cross: 3,  through_ball: 12, midfield_pass: 12, penalty: 2, free_kick: 6, corner: 3, buildup: 38 },
  CB:  { one_on_one: 1,  tight_angle: 1,  long_range: 4,  volley: 1,  header: 8,  cutback: 1,  byline_cross: 1,  through_ball: 5,  midfield_pass: 10, penalty: 1, free_kick: 3, corner: 8, buildup: 56 },
  LB:  { one_on_one: 2,  tight_angle: 2,  long_range: 3,  volley: 1,  header: 3,  cutback: 6,  byline_cross: 18, through_ball: 8,  midfield_pass: 10, penalty: 1, free_kick: 3, corner: 8, buildup: 35 },
  RB:  { one_on_one: 2,  tight_angle: 2,  long_range: 3,  volley: 1,  header: 3,  cutback: 6,  byline_cross: 18, through_ball: 8,  midfield_pass: 10, penalty: 1, free_kick: 3, corner: 8, buildup: 35 },
  GK:  { one_on_one: 0,  tight_angle: 0,  long_range: 1,  volley: 0,  header: 0,  cutback: 0,  byline_cross: 0,  through_ball: 5,  midfield_pass: 20, penalty: 0, free_kick: 0, corner: 1, buildup: 73 },
};

export function pickScenarioKind(position: string, rng: () => number): ScenarioKind {
  const weights = POSITION_WEIGHTS[position] ?? DEFAULT_WEIGHTS;
  const total = SCENARIO_KINDS.reduce((sum, k) => sum + weights[k], 0);
  let roll = rng() * total;
  for (const k of SCENARIO_KINDS) {
    roll -= weights[k];
    if (roll <= 0) return k;
  }
  return SCENARIO_KINDS[SCENARIO_KINDS.length - 1];
}

/**
 * Pick a kind from a restricted set, still honouring the position weights.
 *
 * The hidden match decides which chances make football sense from where the
 * ball actually is; this decides which of THOSE a player in this position is
 * likeliest to be the one taking. A centre-back in the box gets the header far
 * more often than the one-on-one, without the box ever offering him a buildup.
 */
export function pickScenarioKindFrom(position: string, rng: () => number, allowed: ScenarioKind[]): ScenarioKind {
  if (allowed.length === 0) return pickScenarioKind(position, rng);
  const weights = POSITION_WEIGHTS[position] ?? DEFAULT_WEIGHTS;
  // A floor of 1: a position weighted to zero for this kind must still be able
  // to take it if the match hands him nothing else, rather than falling through.
  const total = allowed.reduce((sum, k) => sum + Math.max(1, weights[k]), 0);
  let roll = rng() * total;
  for (const k of allowed) {
    roll -= Math.max(1, weights[k]);
    if (roll <= 0) return k;
  }
  return allowed[allowed.length - 1];
}

// Pick a scenario kind weighted by position, then build it — the single entry
// point the UI needs for spawning the next situation.
export function buildWeightedScenario(rng: () => number, position: string, keeperStrength = 62, teamRelationship = 60, vision = 55): Scenario {
  const kind = pickScenarioKind(position, rng);
  return buildScenario(kind, rng, keeperStrength, teamRelationship, vision);
}

// After a successful build-up pass, the ball returns in an attacking situation.
const ATTACKING_KINDS: ScenarioKind[] = [
  "one_on_one", "tight_angle", "long_range", "volley", "header",
  "cutback", "byline_cross", "through_ball",
];
export function buildAttackingScenario(rng: () => number, keeperStrength = 62, teamRelationship = 60, vision = 55): Scenario {
  const kind = ATTACKING_KINDS[Math.floor(rng() * ATTACKING_KINDS.length)];
  return buildScenario(kind, rng, keeperStrength, teamRelationship);
}

// ── CHAINING ────────────────────────────────────────────────────────────────
//
// A completed pass used to END the move: outcome "delivered", credit a pass,
// next chance please. Only build-up had a follow-up, and even that jumped to a
// random attacking situation with no relationship to the pass you had just
// played. So passing was never a way of BUILDING anything — the only way to
// progress a move was to shoot.
//
// Now a pass that finds its man can hand the ball back to you further up, and
// the situation you get is read off where the ball actually arrived: play it
// into the corner and you get a cutback to deal with, find someone in the middle
// and you are shooting.

/** How many passes one move can be strung together from. */
export const CHAIN_MAX = 2;

/**
 * Touch Mode's own chain budget (Boot.extraTouch) — deliberately NOT
 * CHAIN_MAX, and not sharing its counter either. Reported live: "he IS
 * catching it... instead of the game pausing and giving me a new kick like
 * the chance just started, the chance just ends." Root cause — the first
 * version of stepTouchChase's chain genuinely worked, but it spent the SAME
 * `chainDepth` budget an ordinary pass chain uses (CHAIN_MAX=2, "how many
 * passes one move can be strung together from"), which a real passage of
 * play has usually already partly spent.
 *
 * First shipped generous (8), on the reasoning that the real limiting
 * factor on chaining touches should be risk and elapsed time, not an
 * arbitrary counter. Corrected the same day, told directly: "also obvs only
 * 1 extra touch allowed not unlimited lol." The mechanic is one second
 * touch from wherever the first one settles — not a repeatable
 * dribble-forever exploit. See resetForTouchOn's own doc for the other,
 * larger half of that same round's fix: the continuation itself was
 * rebuilding into an unrelated new scenario, a different bug from this
 * budget.
 */
export const TOUCH_CHAIN_MAX = 1;

/**
 * Touch Mode's continuation is not a new scenario.
 *
 * CanvasMatch.tsx's loadScenario used to treat every chain identically —
 * chainKindFor to pick a kind, then buildScenario to construct one from
 * scratch. Right for an ordinary completed pass: the ball has genuinely
 * moved to a new part of the pitch, so a fresh kind and that kind's own
 * canonical position for it is the correct read of what just happened.
 * Wrong for a touch-mode re-touch, where the ball never left your own feet
 * at all — buildScenario has no way to anchor its output at a real prior
 * position (every builder rolls its own), so this was landing the "second
 * touch" in an unrelated kind, position and defensive picture every time.
 * Reported live, in full: "IT ACTUALLY LITERALLY GIVES ME A NEW CHANCE!
 * LIKE IN A DIFFERENT SITUATION AND POSITION AND EVERYTHING! ITS ONE MOVE!
 * U TAKE A TOUCH AND IF U GET TO IT FIRST U GET TO KICK IT AGAIN! 'AS IF'
 * ITS THE START OF A CHANCE!"
 *
 * This repositions the SAME Scenario object at the real catch spot instead
 * of building a new one — kind, viewport, defenders, keeper, follower,
 * runner/secondaryRunners and every real identity already cast onto them
 * all stay exactly who and where they already were. loadScenario's own
 * initDefenders call right after this only refreshes press/cover roles off
 * whatever positions are already live — see its own doc: nothing there
 * moves anybody's x/y. Only the fields that describe a kick already having
 * been resolved reset, so the next aim genuinely is fresh — "AS IF it's the
 * start of a chance" — without the underlying picture changing under you.
 * `touchChaseArmed` resets too: left true, the next kick's chase would
 * treat itself as already armed and start moving immediately, which is the
 * exact self-defeating bug an earlier round of this same feature fixed.
 */
export function resetForTouchOn(scenario: Scenario, at: Vec2): void {
  scenario.ball = { x: at.x, y: at.y };
  scenario.player = { x: at.x, y: at.y };
  scenario.touchChaseArmed = false;
  scenario.receiverDone = false;
  scenario.receiverReached = false;
  scenario.receiverShot = false;
  scenario.receiverShots = undefined;
  scenario.receivedAt = undefined;
  scenario.receivedBy = null;
  scenario.relayTo = null;
  scenario.relayToFollower = false;
  scenario.relayed = false;
  scenario.offsideAgainst = false;
}

/**
 * The situation a completed pass has left you in.
 *
 * Two things decide it, and it used to be only the first: WHERE the ball ended
 * up, and WHAT you played to get it there. Position alone was a hard line at
 * y = 32 — one metre the wrong side of it and the ambitious ball that had just
 * broken the opposition midfield returned you another build-up.
 *
 * Now the line is a ramp, and the pass gets a vote. A ball into the final third
 * is an attack whatever it was; a ball that found the furthest forward man is an
 * attack because of what it was.
 */
export function chainKindFor(at: Vec2, rng: () => number, ambition = 0): ScenarioKind {
  const wide = Math.abs(at.x - CX) > 13;
  if (at.y < BOX_DEPTH + 2) {
    if (wide) return rng() < 0.55 ? "cutback" : "tight_angle";
    return rng() < 0.45 ? "one_on_one" : rng() < 0.6 ? "volley" : "tight_angle";
  }
  // y 44 is your own half and none of it; y 33 is the edge of the final third
  // and all of it.
  const byPosition = clamp((44 - at.y) / 11, 0, 1);
  if (rng() < Math.max(byPosition, ambition * 0.95)) {
    if (wide) return rng() < 0.6 ? "byline_cross" : "cutback";
    return rng() < 0.5 ? "through_ball" : "long_range";
  }
  return rng() < 0.55 ? "midfield_pass" : "buildup";
}

/**
 * How likely the ball comes back to you.
 *
 * The rule this has to satisfy, in the words it was reported in: play the right
 * ball and you should always have a chance of the move coming to something;
 * play the ambitious one and you should be as good as guaranteed it. It did not
 * come close — a completed build-up pass came back 52% of the time, and 5% of
 * them produced a chance.
 *
 * So it is keyed off the braver of the two readings of the ball you played: how
 * hard it was in absolute terms, and whether it was the furthest forward man on
 * offer. The second matters because a midfield situation is not built to contain
 * a difficult pass, and the player who picks the bravest ball in it deserves the
 * same answer as the player who picks the bravest ball in a build-up.
 */
export function chainReturnChance(sc: Scenario): number {
  const ambition = Math.max(sc.passDifficulty, sc.passAmbition ?? 0);
  return clamp(0.30 + ambition * 0.72 + (sc.teamRelationship - 50) / 260, 0.2, 1);
}

// Where a ball on this heading will cross the goal line — what the keeper commits to.

const RECEIVER_CONTROL_T = 0.45; // seconds the teammate takes to control the ball before shooting

// ── THE CAPTAIN'S LAY-OFF ────────────────────────────────────────────────────

/**
 * Shortest and longest ball a man will look up and play on your say-so.
 *
 * `RELAY_MIN` was 3m — measured from wherever the ball is actually
 * RECEIVED, not from the man's position at the moment the order was given.
 * Both men keep moving right up to that reception (the receiving runner
 * chases the pass; a nearby support man drifts toward the same passage of
 * play), so a captain's order given at a perfectly sensible 4-5m gap
 * routinely arrived to find the live gap already inside 3m — and a real,
 * deliberate order was silently REFUSED by `relayTargetFor`, sending the
 * ball back through the ordinary "he shoots" path instead. From the
 * outside that reads identically to the passer stealing his own pass back
 * — reported directly. Lowered enough that natural closing-down movement
 * during a real pass's flight time can't accidentally veto a short,
 * legitimate lay-off (a one-two, a backheel), while a literal
 * already-standing-together non-order stays excluded.
 */
const RELAY_MIN = 1.2;
const RELAY_MAX = 40;

/**
 * The man you want it laid off to — or null, and he shoots as he always has.
 *
 * Refuses three things, all of which would read as the armband making a fool of
 * you rather than as a captain organising a move: laying it off to himself, a
 * ball that is not a pass by any measure, and a second lay-off in one move
 * (which is a game of keep-ball in the six-yard box, not a chance).
 */
function relayTargetFor(scenario: Scenario): Runner | null {
  const target = scenario.relayTo;
  if (!target || scenario.relayed) return null;
  const from = scenario.receivedBy;
  if (from && from === target) return null;
  const at = scenario.receivedAt;
  if (!at) return null;
  const d = Math.hypot(target.pos.x - at.x, target.pos.y - at.y);
  if (d < RELAY_MIN || d > RELAY_MAX) return null;
  return target;
}

/**
 * A CLEVER PASSER (Leo, 8 Oct 2026): "the better players and passers should
 * obviously be able to do passes better. not only accuracy but timing and
 * intelligence … get the ball to the other player without doing an offside
 * pass, without having the pass blocked … they should know the run of the
 * player they've been told to pass to".
 *
 * How good the man on the ball is at passing, 0..1: his real passing stat
 * (else his overall, else the receiver's roll) and how well the side knows
 * each other. Above SMART_PASS_Q he reads a run (runIntercept) and plays it
 * before the man goes offside (relayControlT, relayShouldGoNow); above
 * LOFT_PASS_Q he lifts a ball over a defender in the lane (passLoft).
 */
const SMART_PASS_Q = 0.62;
const LOFT_PASS_Q = 0.6;
function passerQuality(scenario: Scenario): number {
  const who = scenario.receivedBy?.who ?? scenario.receiver?.who;
  const raw = who?.passing ?? who?.overall ?? scenario.receiver?.skill ?? 62;
  const team = clamp(scenario.teamRelationship / 100, 0, 1);
  return clamp(clamp(raw, 0, 100) / 100 * 0.62 + team * 0.38, 0, 1);
}

/** The touch before a lay-off: a good passer gets it off quicker. */
function relayControlT(q: number): number {
  return RECEIVER_CONTROL_T * clamp(1.3 - q, 0.3, 1);
}

/**
 * Should he play it NOW rather than finish his touch? A good passer who
 * knows the run sees the man about to cross the offside line and releases
 * the ball before he does. Only for a man still running his orders.
 */
function relayShouldGoNow(scenario: Scenario, target: Runner, ballAt: Vec2, q: number): boolean {
  if (q < SMART_PASS_Q || !target.commandedTo || !target.moving) return false;
  if (!offsideRuleEnabled || !goalInView(scenario.kind) || scenario.kind === "corner") return false;
  const line = opponentLine(scenario);
  if (line.length < 2) return false;
  const secondLast = line[1];
  const dx = target.commandedTo.x - target.pos.x, dy = target.commandedTo.y - target.pos.y;
  const d = Math.hypot(dx, dy) || 1;
  const vy = (dy / d) * target.speed;            // towards goal is negative y
  const lookT = 0.08 + 0.22 * q;                 // how far ahead he reads it
  const yAhead = target.pos.y + vy * lookT;
  return yAhead < secondLast + 0.3 && target.pos.y >= secondLast - OFFSIDE_EPS && yAhead < ballAt.y;
}

/**
 * TEAM-MATE SHOTS (Oct 13 gameplay update; Settings → Gameplay → Team-mate
 * shots). Measured before (scratch harness, 400 passes a kind): a team-mate
 * put through on goal struck it where he received it — through balls from a
 * median 25 m, 87% of them from 22 m+, with nobody near him. A man in space
 * runs on with it: toward goal at a run, until he is MATE_CARRY.until out, a
 * defender is on him, the keeper comes, or MATE_CARRY.maxT runs out. Then
 * his usual touch (shortened) and shot. Old: never set, never runs.
 */
export const MATE_CARRY = {
  /** Only a man who receives it further out than this (m from the goal centre). */
  from: 18,
  /** He shoots once he is this close (m). */
  until: 13.5,
  /** Running with the ball (m/s). */
  speed: 6.2,
  /** At most this long on the ball (s). */
  maxT: 1.8,
  /** A defender this close and not behind him stops the run (m). */
  threatR: 2.6,
  /** The keeper this close stops it (m). */
  keeperR: 5,
  /** The touch left before the shot once he stops (s). */
  touchT: 0.15,
};

function stepMateCarry(ball: Ball, scenario: Scenario, dt: number): boolean {
  const stop = () => { ball.carryT = 0; ball.receiverControlT = Math.min(ball.receiverControlT, MATE_CARRY.touchT); return false; };
  const C = MATE_CARRY;
  const at = ball.pos;
  if (Math.hypot(at.x - CX, at.y) <= C.until || relayTargetFor(scenario) || relayFollowerTargetFor(scenario)) return stop();
  // Toward goal, drifting in toward the middle.
  const dir = normalize({ x: (CX - at.x) * 0.65, y: -at.y });
  for (const d of scenario.defenders) {
    const fx = d.x - at.x, fy = d.y - at.y;
    if (fx * dir.x + fy * dir.y > -0.5 && Math.hypot(fx, fy) < C.threatR) return stop();
  }
  const k = scenario.keeper;
  if (Math.hypot(k.x - at.x, k.y - at.y) < C.keeperR) return stop();
  const step = C.speed * dt;
  ball.pos = { x: at.x + dir.x * step, y: at.y + dir.y * step };
  ball.z = 0.11;
  const r = scenario.receivedBy;
  if (r) r.pos = { x: r.pos.x + dir.x * step, y: r.pos.y + dir.y * step };
  scenario.receivedAt = { x: ball.pos.x, y: ball.pos.y };
  ball.carryT = Math.max(0, (ball.carryT ?? 0) - dt);
  if (ball.carryT <= 0) return stop();
  return true;
}

/** Is the man he was told to find offside right now? (The same test as offsideSnapshot.) */
function wouldBeOffside(scenario: Scenario, p: Vec2, ballAt: Vec2): boolean {
  if (!offsideRuleEnabled || !goalInView(scenario.kind) || scenario.kind === "corner") return false;
  const line = opponentLine(scenario);
  if (line.length < 2) return false;
  return p.y < HALF_LEN - OFFSIDE_EPS && p.y < ballAt.y - OFFSIDE_EPS && p.y < line[1] - OFFSIDE_EPS;
}

/**
 * Read-only, for the after-pass joystick (lib/star/playOn.ts, 14 Oct 2026):
 * would a ball played from `ballAt` to `p` be to a man in an offside
 * position (the same test as offsideSnapshot), and how good a passer the man
 * on the ball is (the same number his relay passes use). Nothing here moves
 * or changes anything.
 */
export function offsideAt(scenario: Scenario, p: Vec2, ballAt: Vec2): boolean {
  return wouldBeOffside(scenario, p, ballAt);
}
export function passQuality(scenario: Scenario): number {
  return passerQuality(scenario);
}

/**
 * Play the ordered lay-off — unless he is a good passer and the man is
 * already offside: then he does not play the offside ball, he shoots.
 */
function playRelay(ball: Ball, scenario: Scenario, relay: Runner | null, followerRelay: boolean, rng: () => number, composed = true): boolean {
  const q = passerQuality(scenario);
  const at = { x: ball.pos.x, y: ball.pos.y };
  const to = relay ? relay.pos : followerRelay ? { x: scenario.follower.x, y: scenario.follower.y } : null;
  if (!to) return false;
  if (q >= SMART_PASS_Q && wouldBeOffside(scenario, to, at)) {
    launchReceiverShot(ball, scenario, rng, composed);
    return true;
  }
  if (relay) launchReceiverPass(ball, scenario, relay, rng);
  else launchReceiverFollowerPass(ball, scenario, rng);
  return true;
}

/** Where the ball and his run meet: the point on the run he reaches when the ball does. */
function runIntercept(from: Vec2, r: Runner): Vec2 {
  let best = { x: r.pos.x, y: r.pos.y };
  for (let t = 0.1; t <= 2.4; t += 0.05) {
    const p = aheadOf(r, t);
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    const sp = clamp(11 + d * 0.42, 11, 24);
    // Rolling friction slows it a little on the way: ~5% over a pass.
    const ballT = (d / sp) * 1.05;
    best = p;
    if (ballT <= t) break;
  }
  return best;
}

/**
 * A ball lifted over a defender in the lane, landing low enough to take at
 * his feet. Null when the lane is clear (it stays on the ground) or no lift
 * can clear him. Plain projectile maths — air drag only shortens it a touch.
 */
function passLoft(scenario: Scenario, from: Vec2, to: Vec2): { speed: number; vz: number } | null {
  const dx = to.x - from.x, dy = to.y - from.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) return null;
  let blockAt = -1;
  for (const def of scenario.defenders) {
    const u = ((def.x - from.x) * dx + (def.y - from.y) * dy) / (d * d);
    if (u < 0.08 || u > 0.9) continue;
    const px = from.x + dx * u, py = from.y + dy * u;
    if (Math.hypot(def.x - px, def.y - py) > DEF_BLOCK_R + 0.6) continue;
    blockAt = Math.max(blockAt, u * d);
  }
  if (blockAt < 0) return null;
  const clearZ = (DEF_BLOCK_H + 0.35);
  const arriveZ = 0.5;
  for (let sp = clamp(9 + d * 0.32, 10, 20); sp >= 8; sp *= 0.92) {
    const T = d / sp, tb = blockAt / sp;
    const vz = (arriveZ - 0.08 + 0.5 * G * T * T) / T;
    const zb = 0.08 + vz * tb - 0.5 * G * tb * tb;
    if (zb >= clearZ) {
      // New ball: the same landing through real air (ballPhysics.dragCompensate).
      const c = dragCompensate(sp, vz, d);
      return { speed: c.sh, vz: c.vz };
    }
  }
  return null;
}

/**
 * He looks up, and plays it where he was told.
 *
 * Deliberately NOT a guaranteed ball. The armband buys you the DECISION — that
 * the move goes through the man in space rather than into the first shot that
 * presents itself — and it does not buy you his execution. A tired side that
 * does not know each other sprays it; a good one finds him. That is the same
 * trade every other pass in this engine makes, and making this one automatic
 * would turn the ability into a cheat code rather than a captain's ball.
 */
function launchReceiverPass(ball: Ball, scenario: Scenario, target: Runner, rng: () => number) {
  const from = { x: ball.pos.x, y: ball.pos.y };
  // His passing, and how well the two of them play together (passerQuality).
  const quality = passerQuality(scenario);
  // Where he will be, not where he is — a man running onto it is played in
  // front of. A good passer reads the run properly (runIntercept: where the
  // ball and the run meet); a poor one guesses half the flight, as before.
  let dist = Math.hypot(target.pos.x - from.x, target.pos.y - from.y);
  let speed = clamp(11 + dist * 0.42, 11, 24);
  let aim: Vec2 = { x: target.pos.x, y: target.pos.y };
  if (target.commandedTo && target.moving) {
    aim = quality >= SMART_PASS_Q
      ? runIntercept(from, target)
      : aheadOf(target, Math.min(dist / speed, 0.9));
    dist = Math.hypot(aim.x - from.x, aim.y - from.y);
    speed = clamp(11 + dist * 0.42, 11, 24);
  }

  // Over twenty metres a degree is about 35 cm, and PASS_CONTROL_R is 2 m — so
  // this is the number that decides whether the ball actually reaches him.
  const sigmaDeg = (1 - quality * 0.8) * 6.5;
  // A defender in the lane: a good passer lifts it over him (passLoft) to
  // arrive at the man's feet, rather than playing it into the block.
  const loft = quality >= LOFT_PASS_Q ? passLoft(scenario, from, aim) : null;
  if (loft) speed = loft.speed;
  const dir = rotateDeg(normalize({ x: aim.x - from.x, y: aim.y - from.y }), gaussian(rng) * sigmaDeg);

  ball.vel = { x: dir.x * speed, y: dir.y * speed };
  ball.vz = loft ? loft.vz : 0;
  ball.z = 0.08;
  ball.spin = (rng() - 0.5) * 0.35;
  ball.loose = false;
  // ── Long enough that the ball actually clears the man who just played it ──
  //
  // A flat 0.15s (the value every OTHER launch in this file uses, all of
  // them shots at 16-32 m/s) was reused here without checking it against
  // this call's own numbers. At a relay's minimum speed (11 m/s, above)
  // and the shortest order a captain can give (RELAY_MIN=3m, so the man
  // being played to is close), 0.15s only carries the ball 1.65m — short
  // of PASS_CONTROL_R (2.0m, the radius reception is tested against) — so
  // immunity expired with the ball still inside the PASSER's own control
  // radius. He was still standing exactly where he played it from
  // (`r.moving = false` on reception, never reset), first in the
  // reception loop's own candidate list, and so reclaimed his own pass and
  // shot it himself on the very next eligible tick — reported directly:
  // "they try to pass to the player I selected then they INSTANTLY take
  // the ball back and shoot." Sized here, per relay, so the ball is always
  // a genuine PASS_CONTROL_R clear of him (plus a real margin) by the time
  // anyone — including him — is allowed to touch it again.
  ball.contactCd = clamp((PASS_CONTROL_R + 0.6) / speed, 0.15, 0.4);
  ball.lastTouch = "attack";
  ball.event = "relay";
  logBallAction(ball, { kind: "pass", actor: runnerActor(scenario, scenario.receivedBy), mode: loft ? "chip" : "ground", at: { x: from.x, y: from.y, z: ball.z } });
  // It is a PASS. Setting `shot` here would make every other team-mate step out
  // of its way — including the man it is being played to.
  ball.shot = false;
  markLanding(ball, scenario);

  scenario.relayed = true;
  scenario.receiverDone = false;
  // His touch is a new deliberate play by your side, so the offside line is
  // redrawn against where everybody is now. Same rule as his shot.
  offsideSnapshot(scenario, from);
}

/**
 * The follower/poacher's own version of relayTargetFor — true when he's the
 * man it gets laid off to, and the order is still live and still real.
 *
 * No "can't lay it off to himself" check the way relayTargetFor has —
 * `scenario.receivedBy` is typed `Runner | null` and the follower can never
 * be assigned to it (see Follower's own doc for why he isn't a Runner), so
 * he structurally can never be the man who just received it in the first
 * place. Otherwise the same two refusals: an order still pending from a
 * PREVIOUS lay-off this move (`relayed`), and a ball that was never a real
 * pass by any measure (`RELAY_MIN`/`RELAY_MAX`, same bounds as a Runner's).
 */
function relayFollowerTargetFor(scenario: Scenario): boolean {
  if (!scenario.relayToFollower || scenario.relayed) return false;
  const at = scenario.receivedAt;
  if (!at) return false;
  const d = Math.hypot(scenario.follower.x - at.x, scenario.follower.y - at.y);
  return d >= RELAY_MIN && d <= RELAY_MAX;
}

/**
 * launchReceiverPass's follower counterpart — deliberately its own,
 * self-contained function rather than a shared refactor of that one, so an
 * already-tuned, already-live formula can't pick up a silent behaviour
 * change on the way to supporting a second kind of target.
 *
 * No lead calculation the way launchReceiverPass has for a Runner running
 * onto it (aheadOf, gated on `moving`) — an honest, small simplification:
 * the follower's own commanded run is new this same round and doesn't yet
 * carry a comparable "is this actually a run in progress right now" signal
 * worth leading against, so this aims flat at his current position instead.
 */
function launchReceiverFollowerPass(ball: Ball, scenario: Scenario, rng: () => number) {
  const from = { x: ball.pos.x, y: ball.pos.y };
  const f = scenario.follower;
  const dist = Math.hypot(f.x - from.x, f.y - from.y);
  let speed = clamp(11 + dist * 0.42, 11, 24);
  const quality = passerQuality(scenario);
  const sigmaDeg = (1 - quality * 0.8) * 6.5;
  const loft = quality >= LOFT_PASS_Q ? passLoft(scenario, from, { x: f.x, y: f.y }) : null;
  if (loft) speed = loft.speed;
  const dir = rotateDeg(normalize({ x: f.x - from.x, y: f.y - from.y }), gaussian(rng) * sigmaDeg);

  ball.vel = { x: dir.x * speed, y: dir.y * speed };
  ball.vz = loft ? loft.vz : 0;
  ball.z = 0.08;
  ball.spin = (rng() - 0.5) * 0.35;
  ball.loose = false;
  ball.contactCd = clamp((PASS_CONTROL_R + 0.6) / speed, 0.15, 0.4);
  ball.lastTouch = "attack";
  ball.event = "relay";
  logBallAction(ball, { kind: "pass", actor: runnerActor(scenario, scenario.receivedBy), mode: "ground", at: { x: from.x, y: from.y, z: ball.z } });
  ball.shot = false;
  markLanding(ball, scenario);

  scenario.relayed = true;
  scenario.receiverDone = false;
  offsideSnapshot(scenario, from);
}

/** Where a man running to orders will be in `t` seconds. */
function aheadOf(r: Runner, t: number): Vec2 {
  const to = r.commandedTo;
  if (!to) return { x: r.pos.x, y: r.pos.y };
  const dx = to.x - r.pos.x, dy = to.y - r.pos.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.01) return { x: r.pos.x, y: r.pos.y };
  const step = Math.min(d, r.speed * t);
  return { x: r.pos.x + (dx / d) * step, y: r.pos.y + (dy / d) * step };
}

/**
 * His striking quality — his own and the understanding between you, and
 * deliberately NOT where he is standing. Extracted so the reception-time
 * decision (does he meet this first time — see firstTimeChance) and the
 * shot itself (launchReceiverShot) read the exact same number, rather than
 * two formulas that could quietly drift apart.
 */
function receiverQuality(receiver: Receiver, teamRelationship: number): number {
  const teamQuality = clamp(teamRelationship / 100, 0, 1);
  return clamp(clamp(receiver.skill, 0, 100) / 100 * 0.72 + teamQuality * 0.28, 0, 1);
}

export type ReceiverStrikeMode = "ground" | "volley" | "header";

/**
 * Which kind of first-time strike the ball's real arrival height calls
 * for — see HEADER_MIN_Z/VOLLEY_MIN_Z/HEADER_MAX_REACH_Z's own doc.
 *
 * Also gated on the delivery actually being a cross — measured directly,
 * not assumed: reception has never once checked height (swept <
 * PASS_CONTROL_R is pure XY), so height ALONE turns out to be a much
 * noisier signal than it looks. A "cutback" — RECEIVER_CONTROL's own words,
 * "on the floor, into his stride" — still hasn't finished descending by
 * the time it geometrically reaches the runner a real 70% of the time in a
 * 500-trial measurement, same order of magnitude as through_ball. Height
 * alone would have read most of those as a header or a volley, which is
 * exactly what "again; only when 'crossed' to" was warning against.
 * CROSS_DELIVERY_KINDS (corner, byline_cross) is the one signal this
 * engine already has for "this delivery is genuinely a cross" — the same
 * one CROSS_VZ_CAP already keys off — so it's reused here rather than
 * invented fresh. A lofted header onto a teammate's head from open play
 * (a through-ball or a midfield pass, deliberately chipped rather than
 * driven) is a real, reasonable future extension this does NOT cover yet —
 * height alone can't honestly tell "deliberately lofted" apart from "just
 * hasn't landed yet" for a kind that was never built as a cross, and
 * getting that wrong is worse than not having it.
 */
/**
 * The joystick's reception rule (Scenario.matePace "stick"). Registered by
 * lib/star/playOn.ts so this file never imports it. firstTime: hit it now;
 * else holdT seconds on it (his touch and his look up) and, when carryT > 0,
 * run on with it toward goal first (MATE_CARRY) for up to carryT seconds.
 */
export interface MateReception { firstTime: boolean; holdT: number; carryT: number }
export type MateReceptionRule = (scenario: Scenario, at: Vec2, mode: ReceiverStrikeMode, scrambled: boolean) => MateReception;
// On globalThis, not a module variable: the test runner can load this file
// twice (once per module system), and the rule must reach both copies.
const MATE_RULE_KEY = "__starMateReceptionRule";
const mateRule = (): MateReceptionRule | null => ((globalThis as Record<string, unknown>)[MATE_RULE_KEY] as MateReceptionRule | undefined) ?? null;
export function setMateReceptionRule(rule: MateReceptionRule | null) { (globalThis as Record<string, unknown>)[MATE_RULE_KEY] = rule; }

export function strikeModeForHeight(kind: ScenarioKind, z: number): ReceiverStrikeMode {
  if (!CROSS_DELIVERY_KINDS.includes(kind)) return "ground";
  // Checked first and unconditionally: a ball above HEADER_MAX_REACH_Z is
  // too high for anyone to do anything about — the ORIGINAL version of
  // this only excluded it from the header band, leaving it to fall
  // straight into "z >= VOLLEY_MIN_Z" below and read as a volley instead,
  // which is exactly backwards (an unreachably high ball is the ONE case
  // this ceiling exists to rule out of a first-time strike altogether).
  // Hitboxes (New): the ceiling is the top of his jump plus the header bonus.
  if (z > (hitboxesOn() ? headTop(hitboxDials().jumpHeight) + hitboxDials().headerBonus : HEADER_MAX_REACH_Z)) return "ground";
  if (z >= HEADER_MIN_Z) return "header";
  if (z >= VOLLEY_MIN_Z) return "volley";
  return "ground";
}

/**
 * DOES HE MEET IT RIGHT NOW, OR TAKE A TOUCH FIRST?
 *
 * The AI-teammate counterpart to CHIP_KEEPER_Y's own quality-gated
 * decision — requested directly to work the same way: "levels of decision
 * making affected by the player's attacking ability and quality, similar
 * to how the teammates chipping the goalie works now... just adding
 * another decision they can make when passed to." Not a guarantee on any
 * of the three: even a maxed-out finisher sometimes still takes the touch,
 * same spirit as chipChance never reaching 1.
 *
 * The three floors are deliberately not equal. A ball arriving at head
 * height was never really a "control it first" situation for a real
 * footballer — chesting a cross down instead of meeting it is the unusual,
 * cautious choice, not the default — so header's floor sits high and only
 * climbs a little further with quality. A dropping ball met on the volley
 * is a genuinely harder technical call, so its floor sits lower. An
 * ordinary ball along the ground has always been a take-a-touch situation
 * for anyone but a genuinely sharp finisher — "first time finishes of
 * normal shots should also be possible and likelier as the finisher gets
 * better" — so ground's floor is zero and only a good finisher ever takes
 * it in his stride at all.
 */
export function firstTimeChance(mode: ReceiverStrikeMode, quality: number): number {
  const q = clamp(quality, 0, 1);
  if (mode === "header") return clamp(0.55 + q * 0.35, 0.5, 0.92);
  if (mode === "volley") return clamp(0.40 + q * 0.38, 0.35, 0.85);
  return clamp((q - 0.35) * 0.85, 0, 0.55);
}

// A teammate who's just received a cutback/cross/through-ball takes their own shot.
// Quality is a real simulation input (accuracy spread, power, curl), not a probability
// roll — same physics as the player's own strike, driven by their role and how well
// the team combines (relationships.team).
function launchReceiverShot(ball: Ball, scenario: Scenario, rng: () => number, composed = true, rushed = false) {
  const receiver = scenario.receiver;
  if (!receiver) return;

  // The real height this ball is arriving at — see HEADER_MIN_Z's own doc.
  // Read before anything below touches ball.z: the ordinary grounded path
  // still wants its own fixed near-the-feet start (see the final
  // assignment below, unchanged), and only a header/volley strike keeps
  // this one. The caller (stepBallRaw) only ever leaves a real height on
  // here for a genuine first-time strike — the control-hold and scrambled
  // paths both reset it to the ground first, so they always read "ground".
  const arrivalZ = ball.z;
  const strikeMode = strikeModeForHeight(scenario.kind, arrivalZ);
  const isHeader = strikeMode === "header";
  const isVolley = strikeMode === "volley";

  const dist = Math.hypot(ball.pos.x - CX, ball.pos.y);
  const posQuality = clamp(1 - dist / 26, 0, 1);                    // closer to goal = better chance
  const teamQuality = clamp(scenario.teamRelationship / 100, 0, 1); // how well you two combine
  const composite = clamp(receiver.skill * 0.5 + posQuality * 50 + teamQuality * 25, 10, 96);

  /**
   * How much the situation lets him DO with it.
   *
   * The first attempt at fixing the aim used `composite` for placement, and
   * composite folds in how close to goal he is — so being six yards out made
   * him both more ambitious and more accurate while the keeper got no better,
   * and a corner converted at 55%. Distance is not the difficulty here. What
   * the ball is doing when it reaches him is.
   *
   * A cutback arrives on the floor, into his stride, facing goal: he can pick
   * his spot. A cross has to be met first time. A corner is a header in
   * traffic, and nobody heads a ball into the top corner on purpose. So
   * `control` scales what he aims for AND divides into the error he makes —
   * a hard chance is both less ambitious and more sprayed.
   */
  const control = RECEIVER_CONTROL[scenario.kind] ?? 0.85;
  // His striking quality, which is his own and the understanding between you —
  // and deliberately NOT where he is standing.
  const quality = receiverQuality(receiver, scenario.teamRelationship);
  /**
   * A REAL elite finisher aims closer to the frame than the base formula
   * alone lets him — reported directly, after real live play: "my
   * teammates... just shoot straight into the goalies hands or into a
   * defender like theyre blind... i wanna see them play like a real world
   * class attacker... shooting in corners far from goalie." `quality`'s
   * own skill→placement scaling is real but deliberately gentle (measured:
   * a 35→92 skill gap only reliably widens placement a modest amount,
   * tests/star/finishing.mts's own `good > poor + 0.25` is a real but
   * conservative bound) — right for a generic roll, where `receiver.skill`
   * is still mostly noise even at the top end, but not enough to make a
   * NAMED, KNOWN-ELITE finisher visibly play like one.
   *
   * Strictly gated on `receiver.who?.shooting` — real data only, absent
   * for a generated squad or a save with no six-stat wheel synced yet —
   * so every chance finishing.mts already measures and calibrates against
   * (none of which carry a real Identity) gets the EXACT formula that
   * already existed, unchanged. This is additive on top of quality, not a
   * replacement for it: `quality` (and so `sigmaDeg`'s own execution
   * tightening) already responds to the real shooting stat via
   * `receiver.skill` — this is the extra, deliberate "genuinely elite"
   * edge on where he's TRYING to put it, layered on top.
   */
  // Falls back to `overall` — a real shooting stat needs a squad refresh to
  // reach an EXISTING save (see CLAUDE.md), and this boost was gated on
  // `shooting` alone, no fallback, so it stayed a silent no-op for every
  // save that hasn't refreshed yet even though `overall` has been on every
  // real Identity for weeks. Matches curlTech's own fallback below — the
  // same real data should unlock the same real improvement everywhere.
  const realShooting = receiver.who?.shooting ?? receiver.who?.overall;
  const eliteBoost = realShooting !== undefined ? 1 + clamp(realShooting - 55, 0, 40) / 100 : 1;

  // ── HE AIMS AT THE GOAL, NOT AT THE GOALKEEPER ──
  //
  // This used to scatter him around the CENTRE of the mouth, in a window that
  // narrowed as he got better:
  //
  //     spread = 7 - composite * 0.05        aimX = centre ± spread/2
  //
  // At composite 96 that is ±1.10 m — and the keeper reaches about 2.4 m either
  // side of where he is standing. So the better the finisher, the more certainly
  // he shot straight at him. Measured over 1,500 chances per situation: mean aim
  // 0.9-1.05 m from the centre spot, and 97.6% of cutbacks, 98.9% of corners and
  // 99.8% of crosses crossing the line within 2.4 m of the middle. On target
  // 100% of the time and saved almost all of it.
  //
  // The only situation that converted respectably was the through-ball, and for
  // an accidental reason: it is struck from further out, so the ANGULAR error had
  // more distance to work over and sprayed him off the keeper. Being worse at it
  // was the only thing that made it work.
  //
  // A finisher looks at the goalkeeper and puts it where he is not. So: pick a
  // side — usually the one the keeper is not shading — and place it toward the
  // frame, with how near the frame he dares aim RISING with quality and the
  // execution error still falling with it. Reading the keeper's position is not
  // the engine cheating on his behalf; it is the same thing the player does by
  // looking at the screen before he drags.
  const goalCx = (scenario.goal.x1 + scenario.goal.x2) / 2;
  const halfMouth = (POST_R - POST_L) / 2;
  const keeperSide = Math.sign(scenario.keeper.x - goalCx) || (rng() < 0.5 ? -1 : 1);
  // Mostly away from him — but only as reliably as the contact allows. A
  // striker with the ball rolled across him looks up and picks the other side;
  // a defender heading a corner is aiming at the goal and hoping. Letting the
  // header read the keeper as well as the cutback did was worth twenty-eight
  // points of conversion on its own.
  //
  // At control 1.0 this used to peak at 86% — reported from actually playing
  // it: 6 goals from 8 passes in one match, "if there aren't any defenders in
  // the way, it just goes in." A maxed-out cutback's placement (below) clears
  // even the best keeper's reach once the side is read correctly, and the
  // keeper only ever shades toward the receiver's own position (KEEPER_SHADE,
  // a partial commitment) rather than diving to cover the actual shooting
  // line — so "read the keeper" was close to "score," full stop, at high
  // skill. Bringing the peak down to 72% doesn't touch placement or the
  // hard-chance floor tests/star/finishing.mts already validates; it just
  // means even a maxed-out finisher misreads the keeper for real, often
  // enough that the chance still has to be taken rather than assumed.
  const readsKeeper = 0.5 + control * 0.22;
  const side = rng() < readsKeeper ? -keeperSide : keeperSide;
  // Where he is trying to put it, as a fraction of the half-mouth: barely off
  // centre for a defender heading a corner, close to the frame for a striker
  // with a cutback laid into his stride.
  //
  // Multiplying the whole range by `control` alone used to mean the ceiling,
  // not just the average, scaled down with it — at quality 1.0 a corner
  // (control 0.3) could place at most 0.92 m off centre, a header (0.45) at
  // most 1.38 m, a volley/cross (0.5) at most 1.54 m. The keeper's save radius
  // is 1.95-2.65 m. So on the header's absolute BEST possible contact, the aim
  // point was still comfortably inside a stationary keeper's reach — every one
  // of those shots was save-or-off-target by construction, never a placed
  // goal, no matter how good the finisher or the delivery. That is why they
  // read as "always straight at the keeper": they mathematically were. The
  // floor below raises that ceiling for the hard chances — tests/star/finishing.mts
  // measures the result directly (mean aim off centre, on-target%, conversion
  // rate per situation) rather than trusting the ceiling arithmetic alone,
  // since the noise term below also shapes where a shot actually crosses.
  //
  // This magnitude is left alone on purpose — see readsKeeper above for the
  // fix to the over-correction this produced at high skill. Scaling THIS down
  // instead was tried first and rejected: it moves corner/header (already
  // near the floor the comment above exists to guarantee) and cutback/
  // through-ball (still near the ceiling) by different effective amounts,
  // because a shot's actual miss distance is dominated by the noise term
  // below once the target itself is small — at one tested scale it inverted
  // the ordering entirely, a corner landing further from centre on average
  // than a cutback. readsKeeper doesn't touch this number at all, only which
  // side it is measured from, so it does not carry that risk.
  // …and even then, he does not always go for it. Everything above is what he
  // is TRYING to do; sigmaDeg below is how well his execution matches that
  // intent. Neither one is "sometimes the intent itself is more or less
  // ambitious than usual" — a real player some days goes straight for the
  // far top corner and some days is just glad to hit the target clean, on an
  // identical chance, because he is a man with a mind and not a formula
  // executing the same optimum on repeat. Centred on 1 so the conversion
  // rates tests/star/finishing.mts already validates do not move on average —
  // this widens the spread of what gets tried, not the average of it.
  const ambition = clamp(1 + gaussian(rng) * 0.22, 0.5, 1.3);
  const placement = ambition * (0.22 + quality * 0.62) * (0.2 + control * 0.8) * eliteBoost;
  const aimX = clamp(
    goalCx + side * placement * (halfMouth - BALL_R * 2),
    POST_L + BALL_R * 2, POST_R - BALL_R * 2,
  );
  const baseDir = normalize({ x: aimX - ball.pos.x, y: -Math.max(ball.pos.y, 0.5) });
  // …and how far off it he ends up. Quality tightens it; a difficult contact
  // widens it. Over ten metres a degree is about 17 centimetres, so this is the
  // number that decides whether aiming at the corner finds it or misses the
  // target altogether — which is exactly the trade a finisher is making.
  // A volley carries real extra miss risk on top of the ordinary spread —
  // see VOLLEY_MISS_PENALTY_DEG's own doc — tapering to nothing as quality
  // climbs to 1, exactly the "less of an issue" half of the trade.
  const sigmaDeg = (1 - quality * 0.82) * 7.5 / Math.max(0.45, control)
    + (isVolley ? (1 - quality) * VOLLEY_MISS_PENALTY_DEG : 0);
  // Drawn here, not where it's used below, so every OTHER rng() draw in this
  // function (loft, the fallback spin wobble) keeps consuming the RNG
  // stream in exactly the sequence it always has — moving this call is what
  // actually changes a seeded trial's outcome, not the arithmetic that uses
  // it, and finishing.mts's own calibrated numbers (and any other seeded
  // replay) depend on that sequence staying put.
  const noiseDeg = gaussian(rng) * sigmaDeg;

  // …and he is allowed to lift it. Loft used to be SUBTRACTED for quality, so
  // every good finish was along the floor: measured mean height at the line was
  // 7 to 13 centimetres. The keeper's save volume is flattened, so height is
  // only a modest help — but a game where no team-mate ever scores above knee
  // height reads as broken long before anybody works out why.
  const loft = clamp(0.10 + rng() * 0.26 + (composite / 100) * 0.14, 0.03, 0.62);
  let Sh = (16 + composite * 0.16) * (1 - loft * 0.25);
  let vz = loft * (7 + composite * 0.04);
  // A real volley can be smashed — see VOLLEY_POWER_MIN/MAX's own doc.
  if (isVolley) Sh *= VOLLEY_POWER_MIN + rng() * (VOLLEY_POWER_MAX - VOLLEY_POWER_MIN);
  /**
   * A HEADER IS ITS OWN STRIKE, NOT A FOOT-STRIKE THAT HAPPENS TO START
   * HIGH UP.
   *
   * Real heading power comes off the neck and the jump, not the boot —
   * genuinely slower than Sh's own foot-strike formula, with a real
   * physical (falling back to overall, same convention as eliteBoost)
   * lean on top since a stronger jumper heads it harder. Height is solved
   * directly for a real target Z at the goal line (HEADER_TARGET_Z_MIN/MAX),
   * widened by the exact same placement roll that already decided how
   * close to the frame he's aiming in X, so a confident, ambitious header
   * is high AND wide together rather than two independent dice that could
   * disagree. A short closed-form solve, not a guess: given horizontal
   * speed Sh and flight time t = dist/Sh, z(t) = arrivalZ + vz·t − ½gt²
   * rearranges directly for the vz that lands it at headerTargetZ.
   */
  if (isHeader) {
    const headerPhys = receiver.who?.physical ?? receiver.who?.overall;
    const headerPowerBoost = headerPhys !== undefined ? 1 + clamp(headerPhys - 50, -20, 40) / 130 : 1;
    Sh = (10 + composite * 0.11) * headerPowerBoost;
    const t = Math.max(dist, 2) / Sh;
    const headerTargetZ = HEADER_TARGET_Z_MIN + clamp(placement, 0, 1.6) * (HEADER_TARGET_Z_MAX - HEADER_TARGET_Z_MIN);
    vz = clamp((headerTargetZ - arrivalZ + 0.5 * G * t * t) / t, 0.3, 9);
    // New ball: the same header through real air (no-op when Old).
    if (realBallOn()) { const hc = dragCompensate(Sh, vz, Math.max(dist, 2), arrivalZ); Sh = hc.sh; vz = clamp(hc.vz, 0.3, 9); }
  }
  // A flat, skill-independent wobble used to be the whole of it. A real
  // finisher can bend a shot around a defender or the keeper ON PURPOSE —
  // his technique (shooting, when we know it; overall otherwise) raises how
  // much curl he can generate AND points it the same way he's already
  // placing the shot (`side`, above), so it works FOR him — bending further
  // into the same corner he's aiming at — rather than adding pure noise.
  // Reuses curlRange(), the exact same technique-to-curl-range mapping the
  // player's own struck shots already use (see launch()'s own `spin`)
  // rather than a second formula. Absent real data (a generated squad, or a
  // save from before these existed) collapses back to the old flat random
  // wobble — unchanged difficulty for every chance that isn't off a real
  // player.
  // Requested directly, in capitals: "curving shots (SIGNIFICANTLY AND
  // NOTICEABLY) around defenders." 1.9 is deliberately close to the
  // player's OWN peak curl coefficient (launch()'s `1.85`, at full power)
  // — a real elite AI finisher should bend it about as hard as the player
  // himself can at his very best, not some fraction of it.
  //
  // Measured, then corrected: a flat 1.9 sent through_ball's on-target
  // rate from 82% to 19% — not a skill effect (poor(40) regressed almost
  // as badly as elite(92), and cutback/byline_cross were unaffected) but a
  // DISTANCE one. CURL_K bends the ball continuously over its whole
  // flight, and a through_ball is struck from much further out than a
  // cutback — "it is struck from further out" is this file's own existing
  // note on why that situation behaves differently. The same spin held for
  // twice the flight time bends the ball twice as far off its intended
  // line, easily clearing the frame it was aimed at. `dist` (already
  // computed above, ball-to-goal) tapers the coefficient back down for a
  // longer strike, so a close-range curl stays dramatic while a long-range
  // one doesn't swerve itself clean off target.
  const curlDistScale = clamp(1 - (dist - 10) / 30, 0.35, 1);
  // A header (corner/byline_cross/header, all low `control`) is not a
  // deliberately side-footed curl the way a cutback finish is — the same
  // dampening `placement`'s own `(0.2 + control*0.8)` term already applies
  // to ambition applies here too, so a genuinely hard, uncontrolled chance
  // doesn't get an unrealistically dramatic swerve just because a good
  // striker happened to get on the end of it.
  const curlControlScale = 0.4 + control * 0.6;
  /**
   * A real defender in the straight-line path gets bent AROUND, not just
   * "the keeper is over there so curl this way" — the specific, literal
   * ask, twice over: "curving shots... to get their shot on target in
   * hard positions and angles blocked by defenders." Everything above this
   * point curls purely off where the KEEPER is standing, completely blind
   * to a body actually standing in the shot's direct line — a real gap,
   * not just a magnitude problem, and the most likely reason it never read
   * as "round the defender" even once curl itself was genuinely active.
   *
   * Projects each real Defender onto the straight ball→aimX line (the shot
   * BEFORE any curl bends it) and checks how close he sits to it, between
   * the two ends — a man near the start or end of that line isn't actually
   * screening the shot. When one is close enough to matter, the curl
   * DIRECTION is set to bend away from HIS side of that line — overriding
   * the keeper-based `side` when the two disagree, because getting the
   * ball round a body actually in the way takes priority over which
   * corner is nominally more ambitious — with real EXTRA magnitude on top:
   * this is the one moment the whole mechanic exists for, not an ordinary
   * placement curl that happens not to hit anyone.
   */
  // Measured, then corrected: with no gate at all, this dragged corner's
  // on-target rate down further (63.9%, below finishing.mts's own 70%
  // floor) — a header in a crowded box realistically can't finesse it
  // round a marker the way a composed side-footed finish can, and corners
  // specifically have more defenders nearby for this to even find. Gated
  // to genuinely controlled situations (control >= 0.5 — cutback/
  // one_on_one/through_ball/tight_angle; excludes byline_cross/volley/
  // header/corner) rather than tuning the magnitude down further, since
  // the real issue is which situations this mechanic even makes sense for,
  // not how strong it is within them.
  let blockerSide: -1 | 0 | 1 = 0;
  // v0.15 item 15: who it was, and where the line was at his depth.
  let blocker: Defender | null = null;
  let blockerProjX = 0;
  if (control >= 0.5) {
    const laneDX = aimX - ball.pos.x, laneDY = -ball.pos.y; // aimX crosses at y = 0
    const laneLen2 = laneDX * laneDX + laneDY * laneDY;
    if (laneLen2 > 1) {
      for (const d of scenario.defenders) {
        const tRaw = ((d.x - ball.pos.x) * laneDX + (d.y - ball.pos.y) * laneDY) / laneLen2;
        const t = clamp(tRaw, 0, 1);
        // The first 12% of the lane used to be ignored — the man RIGHT in
        // front of him, the one most likely to block it (measured: team-mates'
        // cutback finishes blocked 25%, usually within 0.2 s of the strike).
        // v0.15 item 15 counts him: anybody genuinely in front of the ball.
        if (tRaw <= 0.02 || t > 0.92) continue;
        const projX = ball.pos.x + laneDX * t, projY = ball.pos.y + laneDY * t;
        if (Math.hypot(d.x - projX, d.y - projY) < 1.4) {
          blocker = d;
          blockerProjX = projX;
          // Positive spin curves the ball toward SMALLER x (see
          // stepBallRaw's own "positive spin curves LEFT of travel"
          // comment, and CURVE_SPIN_STEP's note on getting this exact
          // sign backwards once already) — so a defender sitting at
          // LOWER x needs NEGATIVE spin to bend the ball away from him,
          // toward larger x, not positive.
          blockerSide = d.x < projX ? -1 : 1;
          break;
        }
      }
    }
  }
  const curlSide = blockerSide !== 0 ? blockerSide : side;
  const blockerBoost = blockerSide !== 0 ? 1.15 : 1;
  const curlTech = receiver.who?.shooting ?? receiver.who?.overall;
  // A header doesn't curl the way a struck ball does — no side-of-the-foot
  // contact to put swerve on it — so it gets a small flat wobble instead of
  // the real curl model below, the same honest "no real data" fallback
  // shape a foot-strike with no known finisher already gets.
  const spin = isHeader
    ? (rng() - 0.5) * 0.12
    : curlTech !== undefined
      ? curlSide * curlRange(curlTech) * 1.9 * curlDistScale * curlControlScale * blockerBoost
      : (rng() - 0.5) * 0.9;

  // A defender can sit close enough to the launch point to be a real
  // obstacle for the first few metres of ANY shot, whichever corner it is
  // ultimately aimed at, without ever registering on the chord-to-aimX
  // check below — that check rules him out once aimX pulls the chord far
  // enough to one side that its straight line no longer passes near him,
  // even though a real shot from right next to him still starts out close
  // by regardless of where it's eventually headed. Computed here, ahead of
  // both places that read it, since the chip below needs it as much as the
  // wide-aim placement correction does — measured directly: a defender
  // planted right in front of the receiver blocked a CHIP far more often
  // than an ordinary shot (73.5% of chip attempts, vs 4.5% for the same
  // elite finisher's non-chip shots in the same test) — a slow ball spends
  // real extra time near its own launch point still low enough to be in
  // range, and this engine's own defender-reach check (stepBallRaw, "A
  // defender gets to it") widens to CONTROL_R instead of DEF_BLOCK_R the
  // moment forward speed drops under 12 m/s, which a chip's whole point is
  // to do. A real player would not even attempt the delicate touch a chip
  // needs with a body breathing on him — this is that same judgement, not
  // a separate rule invented for the chip specifically.
  let nearThreat = false;
  for (const d of scenario.defenders) {
    const fy = d.y - ball.pos.y;
    if (fy < 0 && fy > -7 && Math.abs(d.x - ball.pos.x) < 2.5) { nearThreat = true; break; }
  }

  /**
   * THE CHIP — a soft, lofted strike that drops in over an advancing
   * keeper, the AI-teammate counterpart to what the player's own contact
   * model already lets a human do (see CHIP_KEEPER_Y's own comment).
   *
   * Solves for the Sh/vz pair whose parabola passes through two real
   * points: height CHIP_CLEAR_Z exactly at `distToKeeper` (safely over his
   * head right where the save is actually judged — see "THE KEEPER'S OWN
   * LINE" below), and CHIP_LAND_Z at `distToGoal` (dropped back down by
   * the time it would reach the frame). Given the ratio r = distToGoal /
   * distToKeeper and z(t) = vz·t − ½gt² at both points, eliminating vz
   * between the two equations gives t1 (time to reach the keeper)
   * directly, and vz follows from either one. A closed-form solve rather
   * than a guessed constant because the right touch is wildly different
   * up close than from distance — a fixed vz that clears a keeper 7 m out
   * either overcooks a chip from 4 m or undercooks one from 12, and this
   * is exactly the shape of mistake CROSS_VZ_CAP's own history warns
   * about (a height picked without checking it against the actual
   * distance it has to travel).
   *
   * Gated on curlTech !== undefined (a real finisher, same as everything
   * else in this function) and a genuinely good one — `quality` already
   * folds in real skill and team relationship, so this isn't a second,
   * separate rating check. Not a guaranteed goal: `keeperAttempt` still
   * rolls it for real, the same as any other shot, off the real dx/dz at
   * the exact moment he'd be passed — this only gives a good finisher a
   * genuinely well-executed ATTEMPT when the situation calls for one,
   * same spirit as everything above it.
   *
   * Also gated on `composed` — false only for the scrambled/loose-ball
   * call site (stepBallRaw's own "hit first time... standing over it for
   * half a second while they get there is not a decision anybody would
   * take"). That comment is exactly why a chip is wrong there too: the
   * delicate touch this solves for takes composure a stumbled-onto loose
   * ball doesn't get, and measured directly, letting it fire there anyway
   * made the elite finisher's own block-rate-past-a-defender floor two
   * sections down noticeably harder to clear at all sample sizes tried —
   * a real, if occasional, second shot within the same move that this
   * mechanic had no business volunteering for.
   *
   * And on `!rushed` — true specifically for a ground-mode first-time
   * strike (see the reception site in stepBallRaw). A delicate, considered
   * lob and a first-time "hit it now" banger are two different decisions
   * a real player doesn't make at once, and measured directly: without
   * this, some of the elite finisher's first-time shots caught the keeper
   * still mid-advance (scenario.keeper.y not yet settled back down the
   * way it is by the time the ordinary 0.45s hold would have elapsed),
   * which made CHIP_KEEPER_Y fire more often specifically for a first-time
   * shot than for a held one — and a chip blocks far more easily than an
   * ordinary strike (see the comment two paragraphs up), which was
   * reversing the SAME wall-defender floor from the other direction: an
   * elite finisher blocked MORE often than no-identity, purely from
   * catching more chip attempts, not from anything about the shot he
   * actually meant to hit.
   */
  let isChip = false;
  let chipSh = Sh, chipVz = vz;
  if (composed && !isHeader && !rushed && curlTech !== undefined && !nearThreat && quality > 0.55 && scenario.keeper.y > CHIP_KEEPER_Y) {
    const distToKeeper = ball.pos.y - scenario.keeper.y;
    const distToGoal = ball.pos.y;
    if (distToKeeper > CHIP_MIN_KEEPER_DIST && distToGoal > distToKeeper) {
      // A better finisher spots it more often — 40% at the quality floor
      // that gates this at all, up to 80% for a maxed-out one.
      const chipChance = 0.4 + clamp((quality - 0.55) / 0.45, 0, 1) * 0.4;
      if (rng() < chipChance) {
        const r = distToGoal / distToKeeper;
        const t1sq = (CHIP_CLEAR_Z * r - CHIP_LAND_Z) / (0.5 * G * r * (r - 1));
        if (t1sq > 0.01) {
          const t1 = Math.sqrt(t1sq);
          isChip = true;
          // `distToKeeper`/`distToGoal` are along the pitch's own y-axis, but
          // `chipSh` ends up multiplied by `dir.y` (below) to actually move
          // the ball — a unit-vector COMPONENT, not the full speed, since
          // `dir` also carries an x-component whenever aimX isn't dead
          // ahead. Dividing straight distance by raw chipSh (as a first cut
          // of this did) understates the real time-to-arrive by however much
          // dir.y falls short of 1 — measured directly: the ball was
          // consistently arriving at the keeper's line lower than intended,
          // sometimes well under a metre, because it had already travelled
          // further into its descent than this solve accounted for. Folding
          // |baseDir.y| in here (dir's own noise rotation is small enough
          // not to matter for this) recovers the intended y-speed instead.
          const yFrac = Math.max(0.2, Math.abs(baseDir.y));
          const vy = distToKeeper / t1;
          chipSh = vy / yFrac;
          chipVz = CHIP_CLEAR_Z / t1 + 0.5 * G * t1;
          // New ball: the same chip through real air (no-op when Old).
          const cc = dragCompensate(chipSh, chipVz, distToGoal / yFrac, ball.z);
          chipSh = cc.sh; chipVz = cc.vz;
        }
      }
    }
  }

  /**
   * A REAL finesse shot does not aim at the target and let curl carry it
   * further past — it aims WIDE of the target and curls BACK onto it.
   * Reported directly, with the exact shape spelled out: "curved shots
   * should mostly be a shot going wider than the goal in order to get
   * around a defender or be further from a goalkeeper... curving towards
   * the goal... a player on the left wing... the perfect shot... aimed
   * more right than the right corner of the goal, curving towards the
   * goal (so the ball curves left) so it just about gets to the right
   * hand corner (rather than always going towards the goal... and then
   * curving wide towards the corner, [which] would be more likely to be
   * blocked or saved)." That second, rejected shape — aim at goal, curl
   * carries it wide — is exactly what this function did before: `dir`
   * pointed straight at `aimX` and curl was then added on top with
   * nothing correcting for it, so every curled shot actually landed PAST
   * its own intended target, in the curl's direction, by however much the
   * curl bent it — an accuracy cost that's the real reason the corner
   * on-target floor above needed the control >= 0.5 gate to begin with.
   *
   * `ball.spin` (see stepBallRaw's own "positive spin curves LEFT of
   * travel" comment, matching the ax/ay formula there exactly) rotates
   * the ball's velocity direction at a CONSTANT ANGULAR RATE — it doesn't
   * add sideways drift, it turns the heading, tracing a circular arc.
   * For a chord from launch point to a target on that arc, the standard
   * tangent-chord relationship says the initial heading differs from the
   * straight chord-to-target line by exactly HALF the arc's total turning
   * angle — so aiming the LAUNCH `preAngleDeg` degrees wide of `aimX`,
   * where `preAngleDeg` is half of however much this exact spin will turn
   * the ball over its own flight time, makes the curl land it ON `aimX`
   * rather than past it. `flightT` (chord distance over launch speed) is
   * an approximation — AIR_DRAG means true forward speed decays a little
   * over the flight — corrected by measurement, not just derivation, in
   * tests/star/finishing.mts: the sign was verified against the engine's
   * own measured on-target rate before shipping, not trusted from the
   * geometry alone, since this file has gotten a curl sign backwards
   * before (see CURVE_SPIN_STEP's own note).
   *
   * Strictly gated on curlTech !== undefined — the exact same real-data
   * gate `spin` itself already uses — so every generic, no-identity
   * chance finishing.mts calibrates against keeps the old direct-at-aimX
   * launch, byte for byte.
   *
   * Also gated OFF when blockerSide is set — measured, not assumed: a
   * symmetric arc that departs and arrives on the chord (this) bulges
   * to ONE side for its entire middle stretch, the SAME side the whole
   * way, never crossing back until it closes in on the target. For the
   * general placement case that side doesn't matter, only the accuracy
   * does. But a real defender standing close to the launch point (this
   * mechanism's own wall test plants one 4 m out) is exactly where that
   * bulge is still small and hasn't swung clear yet — measured directly:
   * with this compensation applied unconditionally, the elite finisher's
   * own block-rate-past-a-planted-defender test (below) got WORSE, not
   * better (36.1% vs 33.2% no-identity — regressed past the very floor
   * Round D shipped). A REAL curl around a near wall bulges away from it
   * from the first instant, which is exactly what the OLD direct-at-aimX
   * launch already does the moment curl starts acting on it — so when a
   * blocker is the reason for this curl, that older shape is kept
   * exactly as Round D proved it, and this wide-launch correction is for
   * the OTHER case: placement accuracy with nothing standing in the way.
   */
  let launchDir = baseDir;
  if (!isHeader && curlTech !== undefined && !isChip && blockerSide === 0 && !nearThreat && Math.abs(spin) > 0.0001) {
    const chordDist = Math.max(1, Math.hypot(aimX - ball.pos.x, ball.pos.y));
    const flightT = chordDist / Sh;
    // The clean circular-arc derivation above (`preAngleDeg` = half the
    // total curl rotation) assumes constant forward speed; AIR_DRAG means
    // that is only ever approximate, and the error compounds over a longer
    // flight — the exact same "it's struck from much further out" fragility
    // curlDistScale exists to correct for `spin` itself. Measured directly:
    // through_ball's on-target rate collapsed to 44-55% (below the 70%
    // floor above) with the raw half-angle formula applied uncut. Reusing
    // curlDistScale here — rather than a second, separately-tuned constant
    // — keeps the same taper that's already calibrated for "this gets
    // riskier the further out it's struck," re-measured below to confirm
    // it actually restores the floor rather than just plausibly should.
    const preAngleDeg = clamp(spin * CURL_K * flightT * (90 / Math.PI) * curlDistScale, -40, 40);
    launchDir = rotateDeg(baseDir, preAngleDeg);
  }
  // ── v0.15 item 15: round the man in front, not into him ──
  //
  // A finisher with a body in front of him does two things: he picks the side
  // of the goal away from that body, and if the straight line still goes
  // through him he sets it off past him and bends it back in. So: aim for the
  // far side from him; if the ball would still pass within ROUND_CLEAR of his
  // middle, launch it just clear of him and put exactly the curl on it that
  // brings it back to that spot (a circular arc turns through twice the angle
  // it set off at), capped at what his technique can put on a ball.
  // No new random draws — every draw above is where it always was. A real
  // player only (curlTech — every man cast from a squad has one): a nameless
  // receiver keeps today's shot, the same rule as every other skill here.
  let roundSpin: number | null = null;
  if (blocker && curlTech !== undefined && !isHeader && !isChip) {
    // How close to his middle the ball may pass: the block reach in force,
    // plus a margin for the noise his execution adds.
    const blockR = BODY_BLOCK_R;
    const ROUND_CLEAR = blockR + 0.3;
    const MIN_CLEAR = blockR + 0.12;
    const away = blocker.x < blockerProjX ? 1 : -1;
    // …a little less fine than usual: going round a man and into the inside
    // of the post at once is two risks, and nobody takes both. Capped, not
    // just scaled: an elite finisher's placement runs past 1 (right on the
    // post), and a bent ball aimed there went wide — measured, elite 88.6% on
    // target against a poor finisher's 97.0% on cutbacks (finishing.mts).
    const aim2 = clamp(goalCx + away * Math.min(placement * 0.85, 0.7) * (halfMouth - BALL_R * 2), POST_L + BALL_R * 2, POST_R - BALL_R * 2);
    const chord = normalize({ x: aim2 - ball.pos.x, y: -Math.max(ball.pos.y, 0.5) });
    const rx = blocker.x - ball.pos.x, ry = blocker.y - ball.pos.y;
    const rho = Math.hypot(rx, ry);
    const along = rx * chord.x + ry * chord.y;
    const cross = chord.x * ry - chord.y * rx;
    // The far side from him is usually enough on its own: struck clean at it,
    // with only a touch of swerve.
    let dirR = chord;
    let spinR = spin * 0.15;
    if (along > 0 && rho > MIN_CLEAR + 0.1) {
      const phi = Math.atan2(cross, along);                     // his bearing off that line
      const psi = Math.asin(Math.min(1, ROUND_CLEAR / rho));    // the bearing that clears him
      if (Math.abs(phi) < psi) {
        // Flight time: the ball slows in the air, so it averages a little
        // under its launch pace (and turns for longer than a straight sum).
        const T = Math.hypot(aim2 - ball.pos.x, ball.pos.y) / Math.max(Sh * 0.88, 1);
        const spinMax = curlRange(curlTech) * 1.9;
        // Set off past him (delta), then bend back (a circular arc turns
        // through twice the angle it set off at). If his technique cannot
        // bend it that much, set off only as wide as he CAN bring back — so
        // long as that still clears the man. Otherwise he just hits it.
        let delta = phi - Math.sign(phi || 1) * psi;
        const deltaMax = (spinMax * CURL_K * T) / 2;
        if (Math.abs(delta) > deltaMax) delta = Math.sign(delta) * deltaMax;
        const clearance = rho * Math.abs(Math.sin(phi - delta));
        if (clearance >= MIN_CLEAR) {
          dirR = rotateDeg(chord, (delta * 180) / Math.PI);
          spinR = clamp((2 * delta) / (CURL_K * T), -spinMax, spinMax);
        }
      }
    }
    launchDir = dirR;
    roundSpin = spinR;
  }
  const dir = rotateDeg(launchDir, noiseDeg);

  ball.vel = { x: dir.x * chipSh, y: dir.y * chipSh };
  ball.vz = chipVz;
  // A chip is a straight, deliberately soft lofted touch, not a side-footed
  // finesse strike — the whole shape it needs comes from height and pace
  // alone, and a real sideways bend on top would fight the two real points
  // (over his head, under the bar) this was just solved to hit exactly. A
  // small residual carries over anyway, the same honest "some spin on
  // everything" a real strike has, rather than a hard, suspiciously exact
  // zero.
  ball.spin = isChip ? spin * 0.15 : roundSpin ?? spin;
  // A header/volley is struck from wherever it actually reached him, not
  // swept down to his feet first — that real height is the entire point,
  // see HEADER_MIN_Z's own doc. Everything else (the ordinary grounded
  // shot, and the chip, which scoops the ball up from around his feet)
  // still starts at the original near-the-ground height.
  ball.z = (isHeader || isVolley) ? arrivalZ : 0.1;
  ball.loose = false;
  ball.contactCd = 0.15;
  ball.lastTouch = "attack";
  markLanding(ball, scenario);
  ball.event = "receiverShot";
  logBallAction(ball, {
    kind: "shot", actor: runnerActor(scenario, scenario.receivedBy),
    mode: strikeShape(ball, isHeader, isVolley, isChip),
    at: { x: ball.pos.x, y: ball.pos.y, z: ball.z }, firstTime: rushed || !composed || isHeader || isVolley || undefined,
  });
  scenario.keeper.adjusting = false;
  // It is a shot at goal, so it gets the same protection yours does: a support
  // player steps out of the way of it rather than controlling it. Without this,
  // now that a ball can be collected again after a team-mate has struck it, his
  // shot was being intercepted by another of your own players on the way in.
  ball.shot = true;
  scenario.receiverShot = true;
  scenario.receiverShots = (scenario.receiverShots ?? 0) + 1;
  // ── The ball is live again ──
  //
  // He has struck it; he no longer has it. Leaving receiverDone set meant that
  // once ANY team-mate had touched the ball, nobody could ever collect it again
  // — so a shot the keeper parried away rolled to a stop with your players
  // walking toward it and the move was cut off before the nearest of them got
  // there. It read, correctly, as your side declining to chase a loose ball.
  scenario.receiverDone = false;
  // His touch is a new deliberate play, so it is a new snapshot — judged
  // against where everybody is NOW, which is not where they were when you
  // played it. This is where offside actually arises in a game whose pitch is
  // frozen until somebody kicks the ball.
  offsideSnapshot(scenario, { x: ball.pos.x, y: ball.pos.y });
  // Deliberately does NOT tell the keeper where this is going. He keeps
  // patrolling; whether he is in the way is settled when the ball arrives.
}

// ── AERIAL DUEL ─────────────────────────────────────────────────────────────
// A header scenario has always placed a marker goal-side of you, and he did
// nothing: you struck the ball as though you were alone. He now challenges. He
// cannot be aimed away from — the ball is in the air and you are both jumping —
// so this is the one situation the player does not control, which is exactly
// what a header is.
const AERIAL_R = 2.8;          // metres — inside this he is up with you. Covers the
                               // whole range the marker is actually placed at; at
                               // 2.2 most headers were not contested at all.
const AERIAL_WIN_BASE = 0.3;   // his chance of winning it cleanly, at parity

/**
 * A defender winning the header is a deliberate play, not a deflection, so it
 * puts every attacker onside again. A save, a parry, the post and an accidental
 * ricochet deliberately do NOT — that is the "gains an advantage" clause, and it
 * works by the flags simply surviving.
 */
function applyAerialContest(ball: Ball, scenario: Scenario, skills: KickSkills, rng: () => number) {
  if (scenario.kind !== "header") return;
  let nearest = Infinity;
  for (const d of scenario.defenders) {
    nearest = Math.min(nearest, Math.hypot(d.x - scenario.ball.x, d.y - scenario.ball.y));
  }
  if (nearest > AERIAL_R) return;

  const pressure = clamp(1 - nearest / AERIAL_R, 0, 1);
  const strength = clamp(skills.power / 100, 0, 1);
  const winProb = clamp(AERIAL_WIN_BASE + pressure * 0.42 - strength * 0.24, 0.05, 0.75);

  if (rng() < winProb) {
    // He gets there first and heads it clear — away from goal, up in the air,
    // and loose, so whoever reacts to the second ball has it.
    const away = normalize({ x: scenario.ball.x - CX, y: Math.max(scenario.ball.y, 1) });
    const sp = 9 + rng() * 7;
    ball.vel = { x: away.x * sp + (rng() - 0.5) * 4, y: away.y * sp };
    ball.vz = 3 + rng() * 2.5;
    ball.spin = 0;
    ball.loose = true;
    ball.owner = "none";
    ball.lastTouch = "defence";
    clearOffside(scenario);
    return;
  }

  // You win it, but not cleanly: he is all over you.
  const off = rotateDeg({ x: ball.vel.x, y: ball.vel.y }, gaussian(rng) * pressure * 7);
  const damp = 1 - pressure * 0.22;
  ball.vel = { x: off.x * damp, y: off.y * damp };
  ball.vz *= damp;
}

// ── INFORMATION ECONOMY ─────────────────────────────────────────────────────
//
// Vision changes what you can SEE, not how accurately you strike the ball.
//
// The pitch is drawn in full either way — hiding players would read as a bug
// and would be unfair besides. What a low-vision player lacks is the KNOWLEDGE:
// he cannot pick out who is free, so the ball goes to whoever is obvious. A
// high-vision player has the same picture and reads three options off it,
// including the one on the far side he had to look up to find.

/** How many options a player of this vision can pick out at once. */
export function optionsSeen(vision: number): number {
  const v = clamp(vision, 0, 100);
  return v < 35 ? 1 : v < 65 ? 2 : 3;
}

/** How far up the pitch he is scanning, in metres. */
export function scanRange(vision: number): number {
  return 11 + clamp(vision, 0, 100) / 100 * 21;
}

/**
 * The options this player is actually aware of, best first.
 *
 * Everything outside his range, and everything past the number he can hold in
 * his head, is simply not surfaced — he can still hit it, he just is not being
 * told it is on.
 */
// ── WHAT THE ARMBAND CAN ORDER ───────────────────────────────────────────────

/**
 * Every team-mate on the pitch a captain can point at.
 *
 * The two lists a runner can live in, flattened — the same set the pass
 * reception loop tests against, so anything the captain can select is something
 * the ball can actually reach.
 */
export function orderableRunners(sc: Scenario): Runner[] {
  return [...(sc.runner ? [sc.runner] : []), ...sc.secondaryRunners];
}

/**
 * Can the captain organise this situation at all?
 *
 * A dead ball is not a move to orchestrate — it is one strike with everybody
 * standing still and waiting for it, which is why the wall jumps and nobody
 * runs. Pointing a team-mate somewhere before a penalty is not football.
 */
export function acceptsCaptainOrders(kind: ScenarioKind): boolean {
  return kind !== "penalty" && kind !== "free_kick" && kind !== "corner";
}

export function visibleOptions(scenario: Scenario, carrier: Vec2, vision: number): { runner: Runner; score: number }[] {
  const range = scanRange(vision);
  return [...(scenario.runner ? [scenario.runner] : []), ...scenario.secondaryRunners]
    .filter(r => Math.hypot(r.pos.x - carrier.x, r.pos.y - carrier.y) <= range)
    .map(r => ({ runner: r, score: spaceScore(r.pos, scenario, carrier) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, optionsSeen(vision));
}

/**
 * The touch you take when the ball comes back to you.
 *
 * Only ever applied to a chained scenario, because that is the only time you
 * are receiving rather than already in possession.
 *
 * It used to work by advancing the defence for however long your touch cost
 * them — which is meaningless now that nobody moves until you kick it. A heavy
 * touch instead pushes the BALL away from where you wanted it, so you strike
 * from a worse angle and a longer way out. The cost is in the position, which
 * is a thing you can see, rather than in a clock you cannot.
 *
 * Returns the metres it got away from you.
 */
export function applyFirstTouch(scenario: Scenario, technique: number, rng: () => number): number {
  // How far the ball got away from you. A good first touch kills it dead; a
  // poor one bobbles a yard or two and you strike it from somewhere worse.
  const heavy = clamp(1 - clamp(technique, 0, 100) / 100, 0, 1);
  const away = heavy * (0.6 + rng() * 2.4);
  const ang = rng() * Math.PI * 2;
  const vp = scenario.viewport;
  const inset = 1.4;
  scenario.ball = {
    x: clamp(scenario.ball.x + Math.cos(ang) * away, vp ? vp.x1 + inset : 2, vp ? vp.x2 - inset : PITCH_W - 2),
    y: clamp(scenario.ball.y + Math.sin(ang) * away, 1, vp ? vp.y2 - inset : HALF_LEN),
  };
  // Beside it, the same as everywhere else. This used to plant you 1.2 m
  // straight BEHIND the ball — the old model, left behind here when the rest of
  // the game moved to standing alongside — so every chance that came out of a
  // completed pass, which is most of the good ones, put the ball on your chest.
  standOff(scenario, vp ? vp.x1 + inset : undefined, vp ? vp.x2 - inset : undefined);
  // A heavy touch moves the ball up to three metres, and it can move it onto
  // somebody. Everywhere else the whistle goes with nobody standing on it; a
  // bad first touch was the one way back into a chance that could not be played.
  clearOfTheBall(scenario);
  return away;
}


/**
 * ATTRIBUTES AS EXPANDERS
 *
 * Specification §13.1: "Attributes should increase the player's football
 * vocabulary, not simply increase their success rate… If upgrading an attribute
 * only increases hidden percentages without changing player behaviour, the
 * system has failed its design goal."
 *
 * And §13.7 on Technique specifically: "Rather than increasing generic accuracy,
 * Technique expands the player's available shot and pass types — curled
 * finishes, chipped passes, lofted balls, dipping strikes."
 *
 * Ours did precisely the named failure case: technique's main job was shrinking
 * the launch-angle error. It now decides how much of the ball you can actually
 * USE. Strike the extreme edge with poor technique and you get a fraction of the
 * bend a better player gets from the identical contact — the shot you are trying
 * to play simply is not in your range yet. A little accuracy coupling remains,
 * because a beginner does miskick, but it is no longer the point of the stat.
 */
export function curlRange(technique: number): number {
  return 0.42 + clamp(technique, 0, 100) / 100 * 0.58;
}

/** The same, for how much lift and dip you can put on it. */
export function loftRange(technique: number): number {
  return 0.55 + clamp(technique, 0, 100) / 100 * 0.45;
}

/**
 * Curve boots: "sometimes you kick the ball and realise it's going too high
 * or too left or right... the player should be able to swipe the screen to
 * curve the ball towards that direction... with each additional swipe
 * stacking the curve." Requested as a boot-gated ability, not a universal
 * mechanic — see Boot.curve.
 *
 * `spin` is a live, continuously-re-read field (the Magnus term in
 * stepBallRaw reads it every substep), so bending a shot already in flight
 * needs no new physics — nudging it here takes effect on the very next
 * substep. `vz` only ever mattered at launch and at bounce, so an up/down
 * swipe is a one-time vertical impulse rather than a continuous force.
 *
 * A full strike's own launch spin already reaches roughly ±1.85 (see
 * `launch`'s `spin = contact.cx * curlRange(tech) * 1.85 * power`), so
 * CURVE_SPIN_STEP is pitched as a genuinely noticeable correction — not a
 * fraction that gets lost against the strike's own curl — while
 * CURVE_SPIN_MAX/CURVE_VZ_MAX cap the swipes' OWN contribution (tracked in
 * curveSpinAdj/curveVzAdj, separately from however curly or high the strike
 * already was) so a flurry of swipes corrects a mistake without letting the
 * ball be bent at an absurd, physics-breaking angle.
 */
export const CURVE_SPIN_STEP = 0.45;
export const CURVE_SPIN_MAX = 2.2;
export const CURVE_VZ_STEP = 1.4;
export const CURVE_VZ_MAX = 4.5;

export type CurveDir = "left" | "right" | "up" | "down";

/** Classifies a screen swipe by its dominant axis — left/right/up/down only,
 *  never a diagonal blend, matching how the feature was asked for. */
export function curveDirFromSwipe(dx: number, dy: number): CurveDir | null {
  if (dx === 0 && dy === 0) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}

/**
 * Applies one stacked swipe correction to a ball already in flight. Returns
 * false (and changes nothing) once that axis's cap is reached, so mashing
 * the same direction can't be used to detect "maxed out" by its silence —
 * callers that care can check the return value.
 */
export function applyCurveSwipe(ball: Ball, dir: CurveDir): boolean {
  if (dir === "left" || dir === "right") {
    const cur = ball.curveSpinAdj ?? 0;
    if (Math.abs(cur) >= CURVE_SPIN_MAX) return false;
    // Reported directly: swiping right curved the ball LEFT. `stepBallRaw`'s
    // own curl term (see its "positive spin curves LEFT of travel" comment)
    // is the authority here — for a shot travelling toward the goal
    // (vel.y < 0), positive spin pushes vel.x DOWN, bending the ball toward
    // smaller pitch x, i.e. left. So a swipe toward pitch-RIGHT (increasing
    // x) has to apply NEGATIVE spin, not positive — this was backwards.
    const next = clamp(cur + (dir === "right" ? -CURVE_SPIN_STEP : CURVE_SPIN_STEP), -CURVE_SPIN_MAX, CURVE_SPIN_MAX);
    ball.spin += next - cur;
    ball.curveSpinAdj = next;
    return true;
  }
  const cur = ball.curveVzAdj ?? 0;
  if (Math.abs(cur) >= CURVE_VZ_MAX) return false;
  const next = clamp(cur + (dir === "up" ? CURVE_VZ_STEP : -CURVE_VZ_STEP), -CURVE_VZ_MAX, CURVE_VZ_MAX);
  ball.vz += next - cur;
  ball.curveVzAdj = next;
  return true;
}

/**
 * How long a drag buys full power, as a fraction of the screen.
 *
 * Power's job used to be entirely inside the launch speed. It now also makes the
 * arrow more generous: a stronger player reaches everything he has with a
 * shorter pull, so the same flick of the thumb is worth more of a shot. This is
 * the player's own description of what the attribute should feel like, and it is
 * an expander rather than a multiplier — a weak player can still hit it as hard
 * as he is able, he just has to ask for it.
 *
 * ── Why it is 0.18 and not 0.42 ──
 *
 * Because 0.42 could not be reached with a thumb. `fitToView` keeps the ball out
 * of the bottom fifth of the frame, so the room below it — which is all the room
 * a straight pull has — is at worst exactly 20% of the screen. Asking for 34% of
 * the screen (0.42 at a typical power) meant the gesture had to leave the canvas
 * entirely and finish somewhere down the page, and on a phone that is the edge of
 * the device, the navigation bar, or the back-swipe gutter.
 *
 * Measured across all thirteen situations: 24% of chances could not be pulled to
 * full power without leaving the canvas, and for the three framed hardest against
 * the floor — a shot from distance, a through-ball, a build-up — it was none of
 * them. Reported as "it's hard to actually pull the power arrow back to anywhere
 * near 100% on mobile".
 *
 * 0.18 fits inside that worst-case 20% — but only just. Two percentage points of
 * cushion between "guaranteed available" and "required" is the gap between a
 * gesture that is mathematically reachable and one that FEELS reachable: real
 * canvas chrome (rounding, a device's own edge gestures eating the last few
 * pixels, a thumb that pulls a hair short of its own intent) can burn through
 * two points without the drag itself doing anything wrong. Reported again,
 * after the first fix: "if the ball is close to the edge of the screen it's
 * quite difficult to actually pull back the arrow and do it right" — the
 * reference given for the feel this should have (New Star Soccer) frames every
 * situation with the ball sitting well clear of the edge, not just clear of it.
 *
 * Widening the ball's own guaranteed clearance (`fitToView`'s 20%) was tried
 * first and reverted: for the situations already framed tightest against it —
 * a shot from distance, a through-ball, a corner, all of them already sitting
 * exactly on that 20% floor — asking for MORE clearance does not create room
 * that was not there, it pulls the ball artificially closer to goal on a frame
 * whose height never changes (see VIEW_H), measurably shortening exactly those
 * shots and breaking two independently-tuned physics tests that were
 * measuring something real. There was no slack to give.
 *
 * The room this DOES have slack in is the gap on the other side of the same
 * inequality — how much of that 20% a drag is actually asked to use. 0.14
 * (down from 0.18) still respects tests/star/aiming.mts's own floor
 * (dragForFullPower must stay >= 0.11, a deliberate line past which the arrow
 * would be too twitchy to aim with), and it triples the cushion against the
 * worst-case 20% from two points to six — without moving a single defender,
 * keeper or ball position, so it costs nothing in the two tests above. The
 * accepted cost, same shape as before: the same range of power lives in a bit
 * less travel, a slightly finer movement than 0.18 asked for.
 */
/** v0.15 item 21: the full-power drag is 25% shorter than it was (Harry's
 *  pick (b), measured from where the thumb lands — CanvasMatch). */
export const DRAG_LENGTH_SCALE = 0.75;
export function dragForFullPower(power: number): number {
  // v0.15 item 21: "Yep, drag is too long. Definitely just needs to be a
  // shorter drag." One multiplier on the whole curve (DRAG_LENGTH_SCALE), so
  // a stronger player still reaches full power with less.
  return (0.14 - clamp(power, 0, 100) / 100 * 0.025) * DRAG_LENGTH_SCALE;
}

/**
 * HOW MUCH A HARDER STRIKE ADDS TO HEIGHT.
 *
 * Reported: "the power is good, but only when you have full power — you
 * should be able to do 20% power and kick the ball high up, and it will
 * still go very high, because that's where you kicked the ball... but it
 * doesn't seem to do that." Real: `vz` used to be `loft * power * ...` —
 * height scaled linearly with how hard you pulled back, same as forward
 * pace, so a ball struck dead at the bottom with a soft touch barely rose
 * at all. Real football doesn't work that way: where you strike the ball
 * sets its trajectory shape close to independent of how hard you hit it —
 * a gentle scoop under the ball still pops it up steeply, it just doesn't
 * travel far; a firm strike under the ball goes up AND forward, ending up
 * only a little higher for a lot more pace. `VZ_POWER_FLOOR` is how much
 * of full height a feather-light touch still gets; `VZ_POWER_WEIGHT` is
 * how much more full power can add on top of that. Forward pace (`Sh`,
 * below) is untouched — that part was already reported as correct.
 */
const VZ_POWER_FLOOR = 0.88;
const VZ_POWER_WEIGHT = 0.12;

/**
 * A CORNER OR CROSS HIT AT MAX POWER AND MAX LIFT USED TO BE UNPLAYABLE, ALWAYS.
 *
 * Reported: "I put as much power as I can... and also the most amount of
 * lift... and almost every single time, I never even see the ball" once the
 * camera cut to the main angle. Traced with a full physics replay
 * (stepDefenders/stepKeeper/stepReactions/stepBall, the same loop
 * CanvasMatch.tsx actually runs): a max-power, max-lift corner reaches a
 * ~6.2 m apex — the ball is still above 4 m when it passes directly over
 * the runner it was aimed at (0.95 m away in the flat plane, well inside
 * PASS_CONTROL_R). Reception (stepBallRaw, "Pass reception") is gated at
 * `ball.z < 2.6` — nobody, attacker or defender, can control a ball that far
 * over their head — and by the time it finally descends below that, it has
 * already drifted past the edge of the framed delivery area. Every one of 15
 * seeds tested, with or without curl, resolved "out" or "wide" — never
 * delivered, never a shot, never a save. This is not a hard shot to pull
 * off; it was a shot with no possible outcome except a wasted chance.
 *
 * A driven corner/cross is untouched — this only clips the TOP of the lift
 * range, the ball ballooned in high enough that nobody in the box could
 * realistically get to it. Capped so the apex stays under ~3.5 m even at
 * full lift and full power: high enough to still be a real floated ball
 * over a near-post defender, low enough that a jumping teammate can
 * actually attack it before it drifts out of frame.
 */
const CROSS_DELIVERY_KINDS: ScenarioKind[] = ["corner", "byline_cross"];
const CROSS_VZ_CAP = 8.3;

// Launch the ball from a slingshot aim + a contact point.
export function launch(
  scenario: Scenario,
  dir: Vec2,
  power: number,
  contact: Contact,
  skills: KickSkills,
  rng: () => number,
): Ball {
  const tech = skills.technique;
  // How much of the ball this player can actually use. Struck at the very
  // bottom, a technique-20 player gets a little over half the lift a
  // technique-100 player gets from the same contact.
  const usableCy = contact.cy * loftRange(tech);
  const loft = clamp((usableCy + 1) / 2, 0, 1); // 0 = struck top (driven), 1 = struck bottom (lofted)

  /**
   * HOW HIGH IT GOES, AS A LINEAR FUNCTION OF WHERE YOU HIT IT.
   *
   * Reported: the lift is right at the very bottom of the ball, but a contact
   * only slightly above that loses a lot of height — "there seems to be a huge
   * jump from the absolute lowest point and then still a very low point", and
   * "the top of the ball means zero height and the bottom means a hundred",
   * which is the model it should follow.
   *
   * The suspicion was right and the cause is one step further back than it
   * looks. `loft` above IS already linear in where you hit — it is the
   * VELOCITY that is linear. Height is not velocity: a projectile's apex is
   * vz²/2g, so it goes as the SQUARE of it, and squaring a linear ramp is what
   * produces the cliff. Measured on the old curve, as a share of the maximum
   * height available:
   *
   *     very bottom  100%      dead centre   31%
   *     near bottom   83%      very top       1%
   *
   * Dead centre returning 31% is the giveaway — on the stated model it should
   * be half. So: take the square root, which cancels the squaring exactly and
   * makes the APEX linear in the contact point rather than the launch speed.
   * Multiplying by `tMax` inside the root normalises it, so the very bottom of
   * the ball produces precisely the height it does today — the part that was
   * reported as already good — and everything above it is lifted onto the
   * straight line up to it:
   *
   *     very bottom  100%      dead centre   56%
   *     near bottom   91%      very top      11%
   *
   * The top is 11% rather than a true zero because `loftRange` deliberately
   * shrinks how much of the ball a low-technique player can use, in both
   * directions — see loftRange. A driven ball still leaving the ground a
   * little is also what a driven ball does.
   *
   * Only vz reads this. `loft` still drives the horizontal-pace trade below,
   * so how far the ball travels forward is untouched.
   */
  const tMax = clamp((loftRange(tech) + 1) / 2, 0, 1);
  const lift = Math.sqrt(loft * tMax);

  // Accuracy: a little, so a beginner does miskick — but technique is no longer
  // primarily an accuracy stat. See curlRange/loftRange above and §13.7.
  // A shot from far out goes wider, most for a weak shooter (longShot.ts, card M17).
  const far = longShotOf(scenario.kind, scenario.ball, dir);
  const sigmaDeg = ((1 - tech / 100) * 2.2 + power * (1 - tech / 100) * 1.6)
    * longShotSpread(far, tech);
  const noise = gaussian(rng) * sigmaDeg;
  const d = rotateDeg(normalize(dir), noise);

  // Horizontal launch speed, in m/s. A full-power strike from a 55-power player
  // leaves the boot around 28 m/s; a 100-power player nudges 36. Lofting bleeds
  // a little ground speed into the air.
  const Sh = power * (18 + skills.power * 0.18) * (1 - loft * 0.25);
  // Vertical launch speed from how low on the ball it was struck. Deliberately
  // NOT `loft * power * ...` — see VZ_POWER_FLOOR/VZ_POWER_WEIGHT above. How
  // hard you struck it only nudges the height; where you struck it decides it.
  const vzRaw = lift * (7.5 + skills.power * 0.035) * (VZ_POWER_FLOOR + power * VZ_POWER_WEIGHT);
  const vz = CROSS_DELIVERY_KINDS.includes(scenario.kind) ? Math.min(vzRaw, CROSS_VZ_CAP) : vzRaw;
  // Curl from striking the side of the ball. Technique decides how much of that
  // side is available to you at all, which is what makes a curled finish
  // something you unlock rather than something you are simply better at.
  const spin = contact.cx * curlRange(tech) * 1.85 * power;
  // Struck above the middle drives it on with topspin; struck underneath puts
  // backspin on it. Same contact point the loft already reads, used for how it
  // behaves off the turf.
  const topspin = clamp(-usableCy, -1, 1) * (0.5 + tech / 200);

  // Keeper commits to the predicted crossing point.
  // No prediction here either — see stepKeeper. The keeper never learns the
  // aim, which is what lets curl and placement genuinely beat him.

  const ball: Ball = {
    pos: { x: scenario.ball.x, y: scenario.ball.y },
    vel: { x: d.x * Sh, y: d.y * Sh },
    z: 0.08,
    vz,
    spin,
    topspin,
    resting: false,
    loose: false,
    contactCd: 0,
    lastTouch: "attack",
    receiverControlT: 0,
    event: null,
    inNet: false,
  };
  // Your touch, judged first: the pitch is frozen and every attacker's position
  // is taken down. Then the marker gets his say — and if he wins the header,
  // that is a deliberate play by a defender and it wipes the snapshot again.
  offsideSnapshot(scenario, { x: scenario.ball.x, y: scenario.ball.y });
  applyAerialContest(ball, scenario, skills, rng);
  // Decided here, once, from what you actually did with it — see isDriveAtGoal.
  ball.shot = isDriveAtGoal(ball, scenario);
  // …and remembered separately, because `shot` does not stay yours. See
  // Ball.youStruckAtGoal.
  ball.youStruckAtGoal = ball.shot;
  if (far > 0) ball.longShot = far;
  ball.owner = ball.loose ? "none" : "you";
  markLanding(ball, scenario);
  // Animation record only (see BallAction).
  const at = { x: scenario.ball.x, y: scenario.ball.y, z: 0.08 };
  logBallAction(ball, {
    kind: ball.youStruckAtGoal ? "shot" : "pass", actor: "you", at,
    mode: scenario.kind === "header" ? "header" : scenario.kind === "volley" ? "volley" : Math.abs(spin) > 0.6 ? "curl" : "ground",
  });
  if (ball.lastTouch === "defence") {
    const by = nearestDefenderActor(scenario, scenario.ball);
    if (by) logBallAction(ball, { kind: "clearance", actor: by, mode: "header", at });
  }
  return ball;
}

/**
 * Advance the keeper.
 *
 * He does not advance. He breathes — see the Keeper doc above.
 *
 * The one exception is a ball he has already spilled, where he scrambles after
 * it, and that is the point: everything he does is a consequence of something
 * that has already happened, never an anticipation of something that has not.
 */
export function stepKeeper(scenario: Scenario, dt: number) {
  const k = scenario.keeper;
  if (k.flash > 0) k.flash = Math.max(0, k.flash - dt);
  // The lunge is pure animation, played out after an outcome is already decided.
  if (k.saveLunge > 0 && k.saveLunge < 1) k.saveLunge = Math.min(1, k.saveLunge + dt * 6);
  // Keeps ticking even once he is done, so a keeper who has just caught it is
  // still breathing rather than frozen mid-frame.
  k.idleT += k.done ? dt : 0;
  if (k.done) return;

  // ── Covering the angle to where the ball actually is ──
  if (k.adjusting && !k.scrambling) {
    const target = clamp(k.targetX, k.startX - KEEPER_SHUFFLE_MAX, k.startX + KEEPER_SHUFFLE_MAX);
    const dx = target - k.x;
    k.x += Math.sign(dx) * Math.min(Math.abs(dx), KEEPER_SHUFFLE_SPEED * dt);
    k.idleT += dt;
    k.patrolT += dt;
    k.dive += (0 - k.dive) * Math.min(1, dt * 8);
    return;
  }

  if (k.scrambling) {
    const target = clamp(k.targetX, k.startX - KEEPER_LATERAL_MAX, k.startX + KEEPER_LATERAL_MAX);
    const dx = target - k.x;
    const speed = KEEPER_DIVE_SPEED * (k.saves > 0 ? 0.78 : 1);
    k.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
    const wanted = clamp(k.x - k.startX, -KEEPER_LATERAL_MAX, KEEPER_LATERAL_MAX);
    k.dive += (wanted - k.dive) * Math.min(1, dt * 12);
    // A catch/smother is decided the instant it happens (see resolveKeeper) —
    // but he is only DRAWN as finished once this real travel has actually
    // carried him to where it happened. `pendingDone` is never set for a
    // parry/push-away, so a keeper chasing a genuine loose ball keeps
    // scrambling exactly as before; this only ever fires for the two
    // outcomes that were already terminal.
    if (k.pendingDone && Math.abs(target - k.x) < 0.05) {
      k.done = true;
      k.pendingDone = false;
    }
    return;
  }

  // ── He stands still ──
  // Not a figure of speech: nothing here moves him. The idle clock keeps him
  // breathing and shifting his weight so he reads as alive rather than as a
  // cardboard cutout, and any lean left over from a scramble settles back to
  // upright. That is the whole function.
  k.idleT += dt;
  k.patrolT += dt;
  k.dive += (0 - k.dive) * Math.min(1, dt * 8);
}

/**
 * THE PRESSURE CURVE
 *
 * Defenders used to be static dots, and the world was frozen while you aimed —
 * so a scenario had no time pressure at all and you could deliberate forever.
 * That is the single largest difference from the game this is modelled on,
 * where every moment on the ball is a shrinking window.
 *
 * Pressure now emerges from geometry alone. There is no clock and nothing on
 * screen counting down: the nearest defender closes you down, others slide onto
 * your passing lanes, and the longer you hold the ball the worse every option
 * becomes. Urgency without an artificial timer.
 *
 * Tackling is the CULMINATION of that, not a dice roll. A defender only takes
 * the ball after he has contained you and you have still not acted.
 */
const DEF_PRESS_SPEED = 4.3;   // m/s closing down. A jog into position, not a sprint.
const DEF_CONTAIN_R = 1.75;    // metres he stands off at. Patience — he contains
                               // rather than lunging, which is what makes the
                               // pressure feel like football instead of tag.
const DEF_TACKLE_S = 1.15;     // seconds contained before he commits to the tackle
const DEF_COVER_SPEED = 3.4;   // m/s sliding across to block a passing lane
const LOOSE_CONTEST_SPEED = 7;  // m/s — below this a loose ball can be won by hand
const LOOSE_WIN_R = 1.1;        // metres — how close is close enough to take it
const DEF_INTERCEPT_SPEED = 6.4;// m/s going for a ball he has read. Faster than a
                               // press (that is a jog into position) but short of
                               // a forward's sprint — he is reacting, not running
                               // a planned line.
const DEF_RECOVER_SPEED = 6.2; // m/s sprinting back after being played past
const DEF_RECOVER_GAP = 5;     // metres goal-side of the ball he tries to get to
const DEF_SUPPORT_BIAS = 0.85; // …and how far along it he sits when the man he is
                               // covering is a support player who can move. Close
                               // enough to him that outrunning the marker is
                               // possible, which at 0.62 it provably was not.
const DEF_LANE_BIAS = 0.62;    // how far along the lane a cover defender sits,
                               // 0 = beside you, 1 = on top of the receiver

/** Assign roles once, when a scenario starts. */
export function initDefenders(scenario: Scenario, rng: () => number) {
  const deadBall = scenario.kind === "penalty"
    || scenario.kind === "free_kick"
    || scenario.kind === "corner";

  // Nearest to the ball presses; the rest cover. On a dead ball nobody moves —
  // a wall that charged you before the whistle would be nonsense.
  const order = scenario.defenders
    .map((d, i) => ({ i, dist: Math.hypot(d.x - scenario.player.x, d.y - scenario.player.y) }))
    .sort((a, b) => a.dist - b.dist);

  scenario.defenders.forEach((d, i) => {
    d.homeX = d.x;
    d.homeY = d.y;
    d.containT = 0;
    // Small per-defender variation so a back four does not move as one object.
    d.speed = 1 + (rng() - 0.5) * 0.18;
    d.role = deadBall ? "hold" : (order[0]?.i === i ? "press" : "cover");
    d.baseRole = d.role;
    d.interceptTo = undefined;
  });
}

/**
 * Advance the defence. Runs during AIMING as well as flight — that is the
 * whole point, and the reason a decision window exists at all.
 *
 * Returns "tackled" when a contained carrier has dwelt too long.
 */
/**
 * The defence, which now does exactly one thing: a free-kick wall jumps.
 *
 * This used to press the carrier, slide onto passing lanes, commit to
 * interceptions and make recovery runs — a whole Pressure Curve that ran WHILE
 * you were still aiming. Nobody moves until you kick the ball; what happens
 * after that is stepReactions.
 */
export function stepDefenders(
  scenario: Scenario,
  dt: number,
  _carrier: Vec2,
  _carrierHasBall: boolean,
  ball: Ball | null = null,
): Outcome | null {
  if (scenario.kind !== "free_kick") return null;
  for (const d of scenario.defenders) {
    if (d.baseRole !== "hold") continue;
    if (d.z === undefined) { d.z = 0; d.vz = 0; }
    // The jump only STARTS while the ball is live, but gravity runs regardless
    // or the wall hangs in the air over the freeze frame.
    if (ball && d.z === 0 && (d.vz ?? 0) === 0 && (d.containT ?? 0) >= WALL_JUMP_DELAY) {
      d.vz = WALL_JUMP_VZ;
    }
    if (ball) d.containT = (d.containT ?? 0) + dt;
    if ((d.z ?? 0) > 0 || (d.vz ?? 0) > 0) {
      d.vz = (d.vz ?? 0) - 9.8 * dt;
      d.z = Math.max(0, (d.z ?? 0) + (d.vz ?? 0) * dt);
      if (d.z === 0) d.vz = 0;
    }
  }
  return null;
}

// ── SPACE, SUPPORT AND PURSUIT ───────────────────────────────────────────────
//
// Everything below exists because the attack used to be furniture. Team-mates
// were a `Vec2[]` the renderer drew and nothing read; the one runner a pass was
// aimed at ran a scripted line to a fixed point and ignored the ball unless it
// arrived on top of him. So while the defence closed you down, your options
// only ever got worse — there was no release valve, and a pass that was not
// struck perfectly was simply wasted, because nobody would come and get it.
//
// Now: support players read where the space is and move into it while you hold
// the ball, and everybody chases a ball that was not played straight to them.

/** Perpendicular distance from a point to the segment a→b. */
function distToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const sx = b.x - a.x, sy = b.y - a.y;
  const len2 = sx * sx + sy * sy;
  if (len2 < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = clamp(((p.x - a.x) * sx + (p.y - a.y) * sy) / len2, 0, 1);
  return Math.hypot(p.x - (a.x + sx * t), p.y - (a.y + sy * t));
}

/**
 * How open the ball's path from a to b is, in metres of clearance.
 *
 * A defender only blocks a lane he is actually IN. The man closing YOU down
 * stands within a couple of metres of the start of every lane at once, so
 * measuring raw distance-to-segment made him block every option equally — the
 * best available pass then fell by the same amount wherever a support player
 * ran, and moving was mathematically pointless. He is skipped here, which is
 * also just true: a defender at your feet is not between you and anybody.
 */
function laneClearance(a: Vec2, b: Vec2, defenders: Vec2[]): number {
  const sx = b.x - a.x, sy = b.y - a.y;
  const len2 = sx * sx + sy * sy;
  if (len2 < 1e-6) return 99;
  let worst = 99;
  for (const d of defenders) {
    const t = ((d.x - a.x) * sx + (d.y - a.y) * sy) / len2;
    if (t < 0.2 || t > 1.05) continue;              // not in this lane
    const cl = clamp(t, 0, 1);
    worst = Math.min(worst, Math.hypot(d.x - (a.x + sx * cl), d.y - (a.y + sy * cl)));
  }
  return worst;
}

const SUPPORT_MIN_PASS = 6;    // metres — closer than this and you may as well carry it
const SUPPORT_MAX_PASS = 26;   // …and beyond this it stops being a support option
const PREDICT_STEP = 0.08;     // seconds per step when projecting where a ball will be

/**
 * How good a position is to receive a pass, 0..1.
 *
 * The five things a player actually weighs up, in the order they matter:
 * can the ball reach me (is the lane open), am I marked, is it worth playing
 * (am I further forward), am I in a sensible range, and am I standing in the
 * way of my own team-mate's shot. That last one is why a support player drifts
 * off the shooting line rather than blocking it — a real footballing concern
 * that also stops him eating shots you meant for the goal.
 */
export function spaceScore(p: Vec2, scenario: Scenario, carrier: Vec2): number {
  // Off the pitch is not space.
  if (p.x < 3 || p.x > PITCH_W - 3 || p.y < 1.5 || p.y > HALF_LEN + 6) return 0;

  const passLen = Math.hypot(p.x - carrier.x, p.y - carrier.y);
  if (passLen < SUPPORT_MIN_PASS * 0.5) return 0;

  let nearestDef = 99;
  for (const d of scenario.defenders) {
    nearestDef = Math.min(nearestDef, Math.hypot(d.x - p.x, d.y - p.y));
  }
  const lane = laneClearance(carrier, p, scenario.defenders);

  const laneOpen = clamp(lane / 3.5, 0, 1);
  const unmarked = clamp(nearestDef / 7, 0, 1);
  // Forward of the ball is worth more, but dropping in is still an option.
  const advance = clamp((carrier.y - p.y) / 18, -0.4, 1) * 0.5 + 0.5;
  // A bell over the sensible passing range.
  const range = passLen < SUPPORT_MIN_PASS
    ? passLen / SUPPORT_MIN_PASS
    : clamp(1 - (passLen - SUPPORT_MIN_PASS) / (SUPPORT_MAX_PASS - SUPPORT_MIN_PASS), 0, 1);

  const goalC = { x: (scenario.goal.x1 + scenario.goal.x2) / 2, y: 0 };
  const blocksShot = distToSegment(p, carrier, goalC) < 2.6 && p.y < carrier.y ? 1 : 0;

  return clamp(
    laneOpen * 0.34 + unmarked * 0.26 + advance * 0.2 + range * 0.2 - blocksShot * 0.3,
    0, 1,
  );
}

/**
 * Where a support player should go from where he is.
 *
 * Sampled rather than solved: three rings of candidate positions around him,
 * scored, best one wins. He only moves if the new spot is meaningfully better,
 * so he settles instead of drifting forever, and never more than one stride's
 * worth of decision per replan.
 */
export function bestSupportPoint(scenario: Scenario, carrier: Vec2, from: Vec2): Vec2 {
  let best = { x: from.x, y: from.y };
  let bestScore = spaceScore(from, scenario, carrier) + 0.04; // incumbency bonus
  for (const radius of [3.5, 7, 11]) {
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      const p = { x: from.x + Math.cos(ang) * radius, y: from.y + Math.sin(ang) * radius };
      const s = spaceScore(p, scenario, carrier);
      if (s > bestScore) { bestScore = s; best = p; }
    }
  }
  return best;
}

/**
 * Where a moving ball will be in `t` seconds.
 *
 * The same integrator the real step uses, minus curl and collisions — close
 * enough to run onto, and deliberately not perfect: a player reading a curling
 * ball should be slightly wrong about it.
 */
function predictBall(ball: Ball, t: number): { pos: Vec2; z: number } {
  let x = ball.pos.x, y = ball.pos.y, z = ball.z;
  let vx = ball.vel.x, vy = ball.vel.y, vz = ball.vz;
  const dt = PREDICT_STEP;
  const real = realBallOn();
  for (let s = 0; s < t - 1e-6; s += dt) {
    if (z > 0.02) {
      // New ball: real air drag (ballPhysics.ts); Old exactly as before.
      const k = real ? airDragFactor(vx, vy, vz, 1, dt) : Math.max(0, 1 - AIR_DRAG * dt);
      vx *= k; vy *= k; if (real) vz *= k;
    }
    vz -= G * dt;
    z += vz * dt;
    x += vx * dt;
    y += vy * dt;
    if (z <= 0) {
      z = 0;
      if (vz < -MIN_BOUNCE_VZ) {
        if (real) { const b = bounceReal(vz, Math.hypot(vx, vy), 0, 1); vz = b.vz; vx *= b.keep; vy *= b.keep; }
        else { vz = -vz * BOUNCE_VZ; vx *= BOUNCE_H; vy *= BOUNCE_H; }
      }
      else {
        vz = 0;
        const sp = Math.hypot(vx, vy), drop = real ? rollDrop(sp, 1, 1, dt) : GROUND_FRICTION * dt;
        if (sp <= drop) { vx = 0; vy = 0; }
        else { const f = (sp - drop) / sp; vx *= f; vy *= f; }
      }
    }
  }
  return { pos: { x, y }, z };
}

/**
 * A MAN ON A RUN MEETS THE BALL WHERE IT IS GOING (Leo, 8 Oct 2026).
 *
 * "throughballs arent really a thing because players just run towards the
 * ball … I do want to be able to set a player on a run past the defenders and
 * play a throughball through the defenders that gets to him … maybe just when
 * the ball is very close have them go for it while still tryna do their run."
 *
 * A man on the captain's orders ignores the ball, except this: a ball near
 * him (RUN_MEET_R) that is coming his way. Then he goes to the earliest point
 * on its path he can reach in time — in front of him, on the run, not back to
 * where it is now. Null when there is nothing to meet: he keeps running.
 * Same integrator as predictBall, walked once.
 */
const RUN_MEET_R = 7;        // metres — a ball this close, coming his way, is his
const RUN_MEET_CLOSE = 2.6;  // metres — this close, he goes for it whichever way it is going
const RUN_MEET_T = 1.4;      // seconds of its path he reads
function runMeetPoint(p: Vec2, speed: number, ball: Ball): Vec2 | null {
  const vs = Math.hypot(ball.vel.x, ball.vel.y);
  if (vs < DEAD_BALL_SPEED) return null;
  const dx = p.x - ball.pos.x, dy = p.y - ball.pos.y;
  const d = Math.hypot(dx, dy);
  if (d > RUN_MEET_R) return null;
  if (d > RUN_MEET_CLOSE && (ball.vel.x * dx + ball.vel.y * dy) / (vs * d) < 0.25) return null;
  let x = ball.pos.x, y = ball.pos.y, z = ball.z;
  let vx = ball.vel.x, vy = ball.vel.y, vz = ball.vz;
  const dt = PREDICT_STEP;
  const real = realBallOn();
  for (let s = dt; s <= RUN_MEET_T + 1e-6; s += dt) {
    if (z > 0.02) { const k = real ? airDragFactor(vx, vy, vz, 1, dt) : Math.max(0, 1 - AIR_DRAG * dt); vx *= k; vy *= k; if (real) vz *= k; }
    vz -= G * dt; z += vz * dt; x += vx * dt; y += vy * dt;
    if (z <= 0) {
      z = 0;
      if (vz < -MIN_BOUNCE_VZ) {
        if (real) { const b = bounceReal(vz, Math.hypot(vx, vy), 0, 1); vz = b.vz; vx *= b.keep; vy *= b.keep; }
        else { vz = -vz * BOUNCE_VZ; vx *= BOUNCE_H; vy *= BOUNCE_H; }
      }
      else {
        vz = 0;
        const sp = Math.hypot(vx, vy), drop = real ? rollDrop(sp, 1, 1, dt) : GROUND_FRICTION * dt;
        if (sp <= drop) { vx = 0; vy = 0; } else { const f = (sp - drop) / sp; vx *= f; vy *= f; }
      }
    }
    if (Math.hypot(x - p.x, y - p.y) <= speed * s + PASS_CONTROL_R * 0.5) return { x, y };
  }
  return d <= RUN_MEET_CLOSE ? { x: ball.pos.x, y: ball.pos.y } : null;
}

/** One step of a captain's run: meet a ball coming onto it, else run the line, else hold. */
function stepOrderedRun(
  p: Vec2, o: { commandedTo?: Vec2; heldAt?: Vec2 }, speed: number, ball: Ball, dt: number,
): boolean {
  const meet = runMeetPoint(p, speed, ball);
  const to = meet ?? o.commandedTo ?? null;
  if (!to) return false;                 // run done: he holds his spot
  const dx = to.x - p.x, dy = to.y - p.y, togo = Math.hypot(dx, dy);
  if (!meet && togo < 0.6) {             // arrived: hold there, still on orders
    o.heldAt = { x: to.x, y: to.y };
    o.commandedTo = undefined;
    return false;
  }
  const step = Math.min(togo, speed * dt);
  if (togo > 1e-6) { p.x += (dx / togo) * step; p.y += (dy / togo) * step; }
  return true;
}

/**
 * Is this ball your strike at goal rather than a ball for a team-mate?
 *
 * Judged on where it was struck and how hard, not on where it will end up: a
 * shot that curls, clips a defender or is parried is still your shot, and a
 * support player who wandered into it and "controlled" it would turn a goal
 * into a completed pass — much the worst thing this system could produce.
 *
 * A lay-off is slow, or played at a real angle away from goal. Anything driven
 * within a narrow cone of the goal belongs to you.
 */
const LAYOFF_MAX_SPEED = 10;        // m/s — below this it is a pass however it is aimed
const SHOT_MOUTH_PAD = 3;           // metres either side of the posts still counted as
                                    // a shot, so a mishit is still your mishit

/**
 * Where a ball in the air will first touch the grass.
 *
 * Runs the SAME flight the ball is about to fly — curl, drag and the wind
 * included — so the answer is where it lands rather than an estimate of where
 * it lands. That matters because of how the mark is used: it is worked out once,
 * at the kick, and pinned there.
 *
 * Recomputing it every frame from the ball's current state was the obvious
 * thing and it was wrong. A curling ball's straight-line projection sweeps round
 * as the curl bites, so the mark crawled across the grass and chased the ball
 * in. You are told where it is going to land, once, and then it lands there.
 *
 * The first bounce and no further: after that it is a rolling ball and you can
 * see perfectly well where that is going.
 *
 * …or the goal line, whichever comes first. This never used to matter — a
 * shot at goal used to run out of height and touch down well short of the
 * line under the OLD, power-linear vz, so a pure-gravity extrapolation and
 * "where the shot actually resolves" were close enough not to notice. The
 * height fix above (see VZ_POWER_FLOOR/VZ_POWER_WEIGHT) makes a firm,
 * well-struck shot fly further while still airborne, on purpose — which
 * means it can now cross the goal line while this loop is still happily
 * extrapolating pure ballistic flight, with no idea a net is there to stop
 * it: measured directly, a mark landing 13 metres BEHIND the goal line for
 * a shot that was always going in or hitting the net. The mark is only ever
 * shown while the ball is still in flight and not yet in the net (see
 * CanvasMatch.tsx), so a crossing here is the last useful thing to report —
 * nobody needs to know where a ball would have landed if the goal were not
 * there.
 */
export function firstBounceAt(
  ball: Ball,
  conditions?: Scenario["conditions"],
  horizon = 5,
  /** The goal this projection is aimed at. Optional, defaulting to a real
   *  eleven-a-side goal, so every existing caller is unchanged — see
   *  `insideGoalMouth` (pitch.ts) for why small-sided football needs it. */
  goal?: { x1: number; x2: number },
  crossbar: number = GOAL_H,
): Vec2 | null {
  if (ball.z <= 0.25 && ball.vz <= 0) return null;
  let x = ball.pos.x, y = ball.pos.y, z = ball.z;
  let vx = ball.vel.x, vy = ball.vel.y, vz = ball.vz;
  // The SAME step the match loop integrates at. At the coarse step used for
  // reading passing lanes this came out a metre and a bit long, every time —
  // a systematic offset rather than noise, because a bigger step under gravity
  // consistently overshoots. It runs once per kick, so it can afford the steps.
  const dt = 1 / 180;
  const real = realBallOn();
  let spin = ball.spin;
  for (let t = 0; t < horizon; t += dt) {
    const sp = Math.hypot(vx, vy);
    if (sp > 0.01 && Math.abs(spin) > 0.0001) {
      const ax = spin * CURL_K * vy;
      const ay = spin * CURL_K * -vx;
      vx += ax * dt; vy += ay * dt;
    }
    if (real) spin *= Math.exp(-dt / 10);   // ballPhysics SPIN_TAU_AIR
    if (z > 0.02) {
      const k = real
        ? airDragFactor(vx, vy, vz, conditions?.drag ?? 1, dt)
        : Math.max(0, 1 - AIR_DRAG * (conditions?.drag ?? 1) * dt);
      vx *= k; vy *= k; if (real) vz *= k;
      if (conditions?.wind) vx += conditions.wind * dt;
      if (conditions?.windV) { const a = windAccel(vx, vy, vz, z, conditions.windV, real); vx += a.ax * dt; vy += a.ay * dt; vz += a.az * dt; }
    }
    vz -= G * dt;
    const nz = z + vz * dt;
    const py = y;
    x += vx * dt; y += vy * dt;
    if (nz <= 0) {
      // Land it on the exact crossing rather than a step past it.
      const f = z / (z - nz || 1);
      return { x: x - vx * dt * (1 - f), y: y - vy * dt * (1 - f) };
    }
    // The goal line — but only really "the end" when the ball is actually
    // low enough and central enough to be caught by the net there. A shot
    // that clears the bar, or misses the frame either side, crosses y = 0
    // and just keeps flying, the same way stepBall lets it: no net there to
    // stop it, so this loop should not invent one either.
    if (py > 0 && y <= 0) {
      const f = py / (py - y || 1);
      const crossX = x - vx * dt * (1 - f);
      const crossZ = z + (nz - z) * f;
      // The goal this projection is aimed at, not necessarily the league's.
      // Identical for every ordinary caller (both defaults are the real goal)
      // and genuinely smaller for small-sided football.
      if (insideGoalMouth(crossX, goal?.x1, goal?.x2) && crossZ <= crossbar) {
        return { x: crossX, y: 0 };
      }
    }
    z = nz;
  }
  return null;
}

/** Work out where this ball will land and pin it. Called whenever one is struck. */
export function markLanding(ball: Ball, scenario: Scenario) {
  ball.landAt = firstBounceAt(ball, scenario.conditions) ?? undefined;
}

// ── v0.15 — WHAT HAPPENS AROUND A SHOT (plan items 13, 14, 15, 17) ──
// Approved for this file by Mikey (items 13, 14, 15, 17) and decided by
// Harry: 13 as built (a team-mate right on your shot's line still takes it),
// 14 a 0.7 m body, 15 as built, 17 as built.

/** 13: how near a team-mate must be to the line of a ball heading inside the
 *  posts for it to be a ball TO him — about the width of his body plus the
 *  ball. Any further off and he was not the target, the goal was. */
export const ON_LINE_R = 0.6;
/** 13: the posts, plus a little for the curl a straight projection ignores. */
const ON_TARGET_PAD = 0.25;

/** 13: would this ball, left alone, cross the line inside the posts and under
 *  the bar? The same projection isDriveAtGoal already makes. */
export function headingInsidePosts(ball: Ball, scenario: Scenario): boolean {
  if (ball.vel.y >= -1) return false;
  const t = ball.pos.y / -ball.vel.y;
  const b = predictBall(ball, Math.min(t, 3));
  return b.pos.x > scenario.goal.x1 - ON_TARGET_PAD
    && b.pos.x < scenario.goal.x2 + ON_TARGET_PAD
    && b.z < scenario.crossbar + 0.3;
}

export function isDriveAtGoal(ball: Ball, scenario: Scenario): boolean {
  // A rebound belongs to the poacher, never to a support player.
  if (ball.loose) return true;
  const speed = Math.hypot(ball.vel.x, ball.vel.y);
  if (speed < LAYOFF_MAX_SPEED) return false;
  if (ball.vel.y >= -1) return false;                 // not going that way at all
  // v0.15 item 13 — a ball heading INSIDE THE POSTS is a shot unless a man is
  // standing right on its line. Off target, today's rule is untouched.
  const onTarget = headingInsidePosts(ball, scenario);

  // ── A man standing on the line is a man you were passing to ──
  //
  // Without this, hitting a team-mate firmly — which is what you do when he is
  // ten metres away and there are defenders about — got the ball flagged as
  // your shot, and a support player steps out of the way of your shot. So the
  // pass went cleanly THROUGH the man you aimed at, every time, and then rolled
  // away with nobody allowed to touch it. It was the most-reported bug in the
  // game and it was this line missing.
  // What separates a shot from a pass is not how far away he is, it is whether
  // you aimed AT him. He has to be on the line of the ball, and reached before
  // the goal is — a forward on the shoulder of the last man is eighteen metres
  // away and finding him is still a pass.
  //
  // This was bounded to fourteen metres for a while, which was the wrong lever:
  // it fixed a team-mate loitering in front of goal absorbing long shots, and it
  // did it by making a long ball to a forward unplayable. The tolerance below is
  // the real one — aim at the corner and the ball's line passes clear of him.
  const toGoal = ball.pos.y / -ball.vel.y * speed;
  const mates: Vec2[] = [
    ...(scenario.runner ? [scenario.runner.pos] : []),
    ...scenario.secondaryRunners.map(r => r.pos),
  ];
  if (!scenario.follower.shot) mates.push({ x: scenario.follower.x, y: scenario.follower.y });
  for (const pos of mates) {
    const dx = pos.x - ball.pos.x, dy = pos.y - ball.pos.y;
    const t = (dx * ball.vel.x + dy * ball.vel.y) / (speed * speed);
    if (t <= 0 || t * speed > toGoal) continue;   // behind you, or past the goal
    // Hitboxes (New): a ball going over his head at goal is a shot over him,
    // not a ball to him (Leo: "shoot … over a teammate's head").
    // Over his head means struck at shot pace and still rising past him, or out of reach
    // even jumping; a ball dropping onto him is a header played to him
    // (support.mts: a ball struck at a team-mate is his).
    if (hitboxesOn()) {
      const zAt = ball.z + ball.vz * t - 0.5 * G * t * t;
      const hb = hitboxDials();
      if (zAt > headTop(0) && ((speed > SHOT_OVER_SPEED && ball.vz - G * t > 0) || zAt > headTop(hb.jumpHeight) + hb.headerBonus)) continue;
    }
    const offX = dx - ball.vel.x * t, offY = dy - ball.vel.y * t;
    // ── How near his line a man has to be for it to be a ball TO him ──
    //
    // A flat 2.4 m regardless of pace, and the poacher is placed at half the
    // distance to the goal in the same width band your shot travels through —
    // so in a one-on-one your own striker was standing in your shooting line and
    // the engine read 43% of your clean-through chances as passes to him. He
    // then took the shot, and scored more of them than you did.
    //
    // A rolled ball near a man is a pass. A ball struck at twenty-five metres a
    // second is a shot he would have to step INTO, and it is not his.
    const lane = onTarget ? ON_LINE_R : PASS_CONTROL_R * 1.2 * clamp(1.35 - speed / 34, 0.35, 1.2);
    if (Math.hypot(offX, offY) < lane) return false;
  }

  // Where it would cross the line if nothing touched it. A cone around the goal
  // was the obvious test and it was wrong: from the byline EVERY forward pass
  // sits inside the cone, so a cutback to a team-mate was unplayable.
  const t = ball.pos.y / -ball.vel.y;
  const b = predictBall(ball, Math.min(t, 3));
  return b.pos.x > scenario.goal.x1 - SHOT_MOUTH_PAD
    && b.pos.x < scenario.goal.x2 + SHOT_MOUTH_PAD
    && b.z < scenario.crossbar + 3;
}

/**
 * REACTIONS
 *
 * Nobody moves until you kick the ball — not the defence, not your team-mates,
 * not by an inch. You have unlimited time to decide, and the only action you
 * take in a scenario is the strike itself.
 *
 * Once it is struck, a player reacts ONLY when the ball comes inside his radius,
 * and then he moves slowly. It is a stretch and a step, not a sprint: if the
 * pass is close enough that a yard would reach it he gets there, and if it is
 * not, he does not. Both sides move at the same pace, so who wins a loose ball
 * is a question of where it went rather than of who is quicker.
 *
 * A ball that has stopped is the exception — the nearest man of either side
 * walks to it however far away he is, because otherwise it sits on the grass
 * and the move never ends.
 */
const REACT_R = 9;         // metres — he notices the ball inside this
const REACT_SPEED = 2.6;   // m/s — a stretch and a step, not a chase
const WALK_SPEED = 4.6;    // …and the jog he breaks into for one that has stopped
const FETCH_SPEED = 7;     // …which becomes a run once it is a long way off
const FETCH_FAR = 12;      // metres — beyond this, fetching it is worth running for
const DEAD_BALL_SPEED = 4; // m/s — below this the ball is going nowhere
// A ball that has died where only a defender can have it (see stepBallRaw):
const THEIRS_CREEP_SPEED = 1.0; // m/s on the grass — all but stopped
const THEIRS_AFTER = 0.3;       // seconds it sits like that before it is called
const THEIRS_MARGIN = 1.0;      // metres a defender must be nearer than any of ours
const CONTROL_R = 1.15;    // metres — close enough to take it

// ── v0.15 item 13: stepping out of a real shot ──
//
// Everyone in your shirt used to walk AT any ball that came within nine metres
// of him, a shot included, so a man a metre off its line walked into it and
// "had" it. A real team-mate does the opposite: he gets out of the way.
const SIDESTEP_CLEAR = 1.4;   // metres off the line he wants to be
const SIDESTEP_SPEED = 3.4;   // m/s — a quick step, not a sprint

/**
 * A team-mate while your shot (or his mate's) is on its way in. Returns false
 * once the ball has gone past him, and he reacts as normal again (following
 * in for a rebound). Until then he steps off its line, or stands still.
 */
function sidestepShot(p: { x: number; y: number }, ball: Ball, dt: number): boolean {
  const sp = Math.hypot(ball.vel.x, ball.vel.y) || 1;
  const ux = ball.vel.x / sp, uy = ball.vel.y / sp;
  const rx = p.x - ball.pos.x, ry = p.y - ball.pos.y;
  const along = rx * ux + ry * uy;
  if (along <= 0) return false;              // it has gone past him
  let px = rx - along * ux, py = ry - along * uy;
  const off = Math.hypot(px, py);
  if (off >= SIDESTEP_CLEAR) return true;    // clear of it: he stays put
  // Dead on the line: step away from the middle of the goal, which is as
  // good a choice as any and never across the keeper's view.
  if (off < 0.05) { px = -uy; py = ux; if (px * (p.x - CX) < 0) { px = -px; py = -py; } }
  const n = Math.hypot(px, py) || 1;
  const step = Math.min(SIDESTEP_CLEAR - off, SIDESTEP_SPEED * dt);
  p.x += (px / n) * step;
  p.y += (py / n) * step;
  return true;
}

// ── v0.15 item 17: the shape round a loose ball ──
//
// Harry, 27 Sep 2026: "maybe only one of their defenders would go directly for
// the ball, but … his other centre back is not going to just leave the other
// centre back … they kind of stay in line, but they don't run to the ball …
// Your team would maybe move up with wherever you're pressing the ball, but they
// don't all chase the ball … all anchored on the ball position, but only the
// closest teammate and defender actually go towards the ball."
//
// So, while the ball is loose or has stopped:
//   · the nearest team-mate and the nearest defender go for it (one each);
//   · the rest of their defence moves as ONE line — the same step for every
//     man, so the gaps between them never change — across toward the ball's
//     side and back to stay goal-side of it;
//   · your other attackers push up with it, again as one group, and stop short
//     of it; anybody well behind the ball (a midfielder) holds;
//   · nobody else goes near it.
// Everybody at today's reaction pace (REACT_SPEED): this changes WHO moves, not
// how fast anybody gets there. Measured with the two chasers at a 4.6 m/s run
// instead: your side won 40.5% of loose balls (29.0% today) and a saved or
// missed penalty was turned in 6.6% of the time (1.3% today) — the sprinting
// poacher this file deliberately slowed down. That is a choice for Harry.
const SHAPE_CHASE_SPEED = REACT_SPEED; // m/s — both chasers, the same pace
const SHAPE_LINE_SPEED = REACT_SPEED;  // m/s — the back line sliding and dropping
const SHAPE_PUSH_SPEED = REACT_SPEED;  // m/s — your attackers moving up with it
const SHAPE_LINE_GOALSIDE = 1.5;  // metres the line stays goal-side of the ball
const SHAPE_LINE_SHIFT = 0.5;     // share of the ball's lateral move the line follows
const SHAPE_PUSH_SHARE = 0.5;     // …and your attackers
const SHAPE_PUSH_STOP = 3;        // metres short of the ball an attacker stops
const SHAPE_MIDFIELD_BEHIND = 8;  // metres behind the ball = a midfielder: he holds
const SHAPE_SWITCH_BY = 1.2;      // a new man takes over the chase only if this much nearer
const SHAPE_READ_AHEAD = 0.35;    // seconds — chasers go where the ball is going

type ShapeMate = Runner | "follower";
interface ShapeState {
  mate: ShapeMate | null;
  def: Defender | null;
  start: Map<object, Vec2>;
  /** Where the ball was when it came loose — your attackers move with it from there. */
  ball0: Vec2;
}
const SHAPE_STATE = new WeakMap<Scenario, ShapeState>();

function shapeMatePos(sc: Scenario, m: ShapeMate): { x: number; y: number } {
  return m === "follower" ? sc.follower : m.pos;
}

/**
 * One of the men in a free kick's wall: holding, and stood within 12.5 m of
 * where the kick was taken (the same test kindRules/freeKick.ts uses to pick
 * its wall). A marker on the edge of the box also "holds" at a dead ball, so
 * the distance is what tells them apart.
 */
const FREE_KICK_WALL_R = 12.5;
function inFreeKickWall(sc: Scenario, d: Defender): boolean {
  return sc.kind === "free_kick" && d.baseRole === "hold"
    && Math.hypot(d.x - sc.ball.x, d.y - sc.ball.y) < FREE_KICK_WALL_R;
}

function stepShape(sc: Scenario, ball: Ball, dt: number, dead: boolean, fetch: (d: number) => number) {
  const speed = Math.hypot(ball.vel.x, ball.vel.y);
  const anchor = dead || speed < 0.5 ? { x: ball.pos.x, y: ball.pos.y } : predictBall(ball, SHAPE_READ_AHEAD).pos;
  const runners = [...(sc.runner ? [sc.runner] : []), ...sc.secondaryRunners];
  const mates: ShapeMate[] = runners.filter(r => !(r.commandedTo && !dead));
  if (!sc.follower.shot || dead) mates.push("follower");
  const defs = sc.defenders.filter(d => !d.fixed && !(d.baseRole === "hold" && !dead));

  let st = SHAPE_STATE.get(sc);
  if (!st) {
    st = { mate: null, def: null, start: new Map(), ball0: { x: ball.pos.x, y: ball.pos.y } };
    SHAPE_STATE.set(sc, st);
  }
  // Where everybody was when the ball came loose — the shape the line and the
  // attackers keep. Taken once per loose ball.
  if (st.start.size === 0) {
    st.ball0 = { x: ball.pos.x, y: ball.pos.y };
    for (const r of runners) st.start.set(r, { x: r.pos.x, y: r.pos.y });
    st.start.set(sc.follower, { x: sc.follower.x, y: sc.follower.y });
    for (const d of sc.defenders) st.start.set(d, { x: d.x, y: d.y });
  }

  // ── One of each goes for it ──
  // Sticky: a new man only takes over once he is clearly nearer, so two men
  // the same distance away do not take it in turns.
  function nearest<T>(xs: T[], pos: (t: T) => { x: number; y: number }, cur: T | null): T | null {
    let best: T | null = null, bd = Infinity;
    for (const t of xs) { const p = pos(t); const d = Math.hypot(p.x - anchor.x, p.y - anchor.y); if (d < bd) { bd = d; best = t; } }
    if (cur !== null && xs.includes(cur) && best !== cur) {
      const p = pos(cur);
      if (Math.hypot(p.x - anchor.x, p.y - anchor.y) - bd < SHAPE_SWITCH_BY) return cur;
    }
    return best;
  }
  st.mate = nearest(mates, (m) => shapeMatePos(sc, m), st.mate);
  st.def = nearest(defs, (d) => d, st.def);
  const chaserDef = st.def, chaserMate = st.mate;

  const go = (p: { x: number; y: number }, to: { x: number; y: number }, pace: number) => {
    const dx = to.x - p.x, dy = to.y - p.y, d = Math.hypot(dx, dy);
    if (d < 0.01) return 0;
    const step = Math.min(d, pace * dt);
    p.x += (dx / d) * step; p.y += (dy / d) * step;
    return step;
  };
  const chasePace = (p: { x: number; y: number }) => dead
    ? fetch(Math.hypot(ball.pos.x - p.x, ball.pos.y - p.y))
    : SHAPE_CHASE_SPEED;

  // ── Their line: one shift for all of them, so the gaps stay the gaps ──
  // Every man's spot is where he stood when the ball came loose, moved by the
  // SAME amount: across toward the ball's side, and back to stay goal-side of
  // it. A man who stops chasing goes back to his spot in that line.
  // A free-kick wall does not slide across after a deflection as one block.
  // Its men keep their spots; at most the one nearest a stopped ball goes for
  // it (he is the chaser above). Moving the whole wall with the ball is what
  // read as "the wall chases the loose ball" (v0.27 known issue).
  const line = defs.filter(d => d !== chaserDef && !inFreeKickWall(sc, d));
  for (const d of sc.defenders) d.chasing = d === chaserDef;
  if (line.length) {
    let sx = 0, sy = 0;
    for (const d of line) { const s0 = st.start.get(d) ?? d; sx += s0.x; sy += s0.y; }
    sx /= line.length; sy /= line.length;
    const shiftX = clamp((anchor.x - sx) * SHAPE_LINE_SHIFT, -5, 5);
    const shiftY = Math.max(1.5, Math.min(sy, anchor.y - SHAPE_LINE_GOALSIDE)) - sy;
    for (const d of line) {
      const s0 = st.start.get(d) ?? { x: d.x, y: d.y };
      go(d, { x: s0.x + shiftX, y: s0.y + shiftY }, SHAPE_LINE_SPEED);
    }
  }
  if (chaserDef) go(chaserDef, anchor, chasePace(chaserDef));

  // ── Your side: attackers move up with it, midfielders hold ──
  const attackers: ShapeMate[] = [];
  for (const m of [...runners, "follower" as const]) {
    if (m === chaserMate) continue;
    if (m !== "follower" && m.commandedTo && !dead) continue;  // still running the captain's orders
    const p = shapeMatePos(sc, m);
    if (p.y > anchor.y + SHAPE_MIDFIELD_BEHIND) continue;       // a midfielder: he holds
    attackers.push(m);
  }
  for (const r of runners) r.chasing = r === chaserMate;
  sc.follower.chasing = chaserMate === "follower";
  if (attackers.length) {
    // They move WITH the ball — a share of however far it has gone since it
    // came loose — rather than towards it, so they keep their shape round it.
    const shift = {
      x: clamp((anchor.x - st.ball0.x) * SHAPE_PUSH_SHARE, -6, 6),
      y: clamp((anchor.y - st.ball0.y) * SHAPE_PUSH_SHARE, -6, 6),
    };
    for (const m of attackers) {
      const key: object = m === "follower" ? sc.follower : m;
      const s0 = st.start.get(key) ?? shapeMatePos(sc, m);
      const p = shapeMatePos(sc, m);
      const to = { x: s0.x + shift.x, y: s0.y + shift.y };
      // …but never into the ball: that is the chaser's job.
      const toBall = Math.hypot(to.x - anchor.x, to.y - anchor.y);
      if (toBall < SHAPE_PUSH_STOP) {
        const k2 = SHAPE_PUSH_STOP / Math.max(toBall, 0.01);
        to.x = anchor.x + (to.x - anchor.x) * k2; to.y = anchor.y + (to.y - anchor.y) * k2;
      }
      const moved = go(p, to, SHAPE_PUSH_SPEED);
      if (m === "follower") sc.follower.active = sc.follower.active || moved > 0;
      else { m.moving = moved > 0; m.sprint = false; }
    }
  }
  if (chaserMate) {
    const p = shapeMatePos(sc, chaserMate);
    go(p, anchor, chasePace(p));
    if (chaserMate === "follower") sc.follower.active = true;
    else { chaserMate.moving = true; chaserMate.sprint = !dead; }
  }
}

/** Forget the shape once the ball is not loose any more (a fresh strike). */
function endShape(sc: Scenario) {
  const st = SHAPE_STATE.get(sc);
  if (st && st.start.size) { st.start.clear(); st.mate = null; st.def = null; }
  if (sc.runner) sc.runner.chasing = false;
  for (const r of sc.secondaryRunners) r.chasing = false;
  sc.follower.chasing = false;
  for (const d of sc.defenders) d.chasing = false;
}

export function stepReactions(scenario: Scenario, ball: Ball, dt: number, rng: () => number = Math.random) {
  const speed = Math.hypot(ball.vel.x, ball.vel.y);
  const dead = ball.resting || (speed < DEAD_BALL_SPEED && ball.z < 0.4);

  // Nobody walks off the edge of the situation after it. If it has left the
  // frame it is gone; stepBall ends the move on the same tick, and until it
  // does, everyone stays where they are.
  //
  // The margin has to be the SAME one stepBall calls "out" on. It was a metre
  // tighter, which left a one-metre band around the frame where the ball was
  // still in play but everybody had stopped going for it: a ball that stopped
  // in that band sat there until the dead-ball timer wrote it off, with the
  // nearest man standing five metres away doing nothing.
  const vp = scenario.viewport;
  if (vp && (ball.pos.x < vp.x1 - 1 || ball.pos.x > vp.x2 + 1
             || ball.pos.y < vp.y1 - 1 || ball.pos.y > vp.y2 + 1)) return;

  const move = (p: { x: number; y: number }, pace: number) => {
    const dx = ball.pos.x - p.x, dy = ball.pos.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    const step = Math.min(dist, pace * dt);
    p.x += (dx / dist) * step;
    p.y += (dy / dist) * step;
  };

  // Fetching a ball that has stopped is a jog, or a run if it is a long way off.
  // Not because anybody is racing — because nobody wants to watch a man walk
  // thirty metres before the move can end.
  const fetch = (dist: number) => (dist > FETCH_FAR ? FETCH_SPEED : WALK_SPEED);

  // v0.15 item 17 — a loose or stopped ball: one man each goes for it and the
  // rest keep their shape (stepShape). Then the poacher's poke-in, below, as
  // before. Otherwise everything here is exactly as it was.
  const shape = ball.loose || dead;
  if (shape) stepShape(scenario, ball, dt, dead, fetch);
  else endShape(scenario);
  // v0.15 item 13 — your (or his) shot on its way in: step out of it.
  const shotLive = ball.shot === true && !ball.loose && !dead && speed >= DEAD_BALL_SPEED;

  for (const r of shape ? [] : [...(scenario.runner ? [scenario.runner] : []), ...scenario.secondaryRunners]) {
    const dist = Math.hypot(ball.pos.x - r.pos.x, ball.pos.y - r.pos.y);

    // ── A man running to the captain's orders ──
    //
    // The one exception to the rule at the top of this function. He goes where
    // he was pointed, at a run, and he keeps going until he gets there — a run
    // that stopped the moment the ball came near would not be a run, it would
    // be the ordinary reaction with an arrow drawn over it.
    //
    // A ball that has stopped still outranks it: a side that jogs past a loose
    // ball to complete a run is a side that has lost it, and no captain wants
    // that. Everything else waits until he arrives.
    // At the end of the run he holds his spot (heldAt) instead of drifting
    // back towards the ball, and either way a ball played onto his run is
    // met where it is going (runMeetPoint). Leo, 8 Oct 2026.
    if ((r.commandedTo || r.heldAt) && !dead) {
      r.moving = stepOrderedRun(r.pos, r, r.speed, ball, dt);
      r.sprint = r.moving;
      continue;
    }

    if (dead) { move(r.pos, fetch(dist)); r.moving = true; continue; }
    if (shotLive && sidestepShot(r.pos, ball, dt)) { r.moving = true; r.sprint = false; continue; }
    if (dist > REACT_R) { r.moving = false; continue; }
    move(r.pos, REACT_SPEED);
    r.moving = true;
    r.sprint = false;
  }

  // The poacher is another team-mate now rather than sprinting onto every
  // rebound at seven metres a second. He reaches a rebound in the box the same
  // way anybody reaches anything — by being near it — and if he gets there he
  // does what a striker does with a loose ball six yards out.
  {
    const f = scenario.follower;
    // A man running to the captain's orders — his own version of the Runner
    // block above, same rule: a ball that has stopped still outranks it, so
    // he does not jog past a loose ball to finish a commanded run either.
    if (shape) {
      // moved by stepShape (v0.15 item 17); only the poke-in below applies
    } else if (shotLive && !f.commandedTo && sidestepShot(f, ball, dt)) {
      // v0.15 item 13: out of the way until it has gone past him
    } else if ((f.commandedTo || (f.heldAt && !f.shot)) && !dead) {
      f.active = stepOrderedRun(f, f, RUNNER_SPEED, ball, dt);
    } else {
      const dist = Math.hypot(ball.pos.x - f.x, ball.pos.y - f.y);
      // He walks to a stopped ball whether or not he has already had a go at it.
      // Skipping him once he had shot meant a ball could come to rest five metres
      // from the only man near it and simply be given up on.
      if (dead) { move(f, fetch(dist)); f.active = true; }
      else if (!f.shot && dist <= REACT_R) { move(f, REACT_SPEED); f.active = true; }
    }

    // Raised from 1.6 — a keeper's parry launches a loose ball from dive/reach
    // height (roughly 1.8-2.2m) with real upward pace, so it was spending
    // most of its bounce above this gate: legally uncontestable, nobody
    // running for it, the chance just fizzling to commentary. A striker
    // meets a bouncing rebound at chest or head height in real football;
    // this now covers that.
    if (!f.shot && f.active && ball.loose && !ball.inNet && ball.z < 2.3
        && ball.pos.y < BOX_DEPTH && ball.contactCd <= 0
        && Math.hypot(ball.pos.x - f.x, ball.pos.y - f.y) < CONTROL_R
        // Flagged at the last touch and now playing the ball: position plus
        // involvement, which is the offence. A save does not wipe the flag, so
        // this is also the "gains an advantage" clause doing its job.
        && !offsideOffence(scenario, f.offside)) {
      const tx = POST_L + rng() * (POST_R - POST_L);
      const dir = normalize({ x: tx - ball.pos.x, y: -Math.max(ball.pos.y, 0.5) });
      const sp = 17 + rng() * 8;
      ball.vel = { x: dir.x * sp, y: dir.y * sp };
      ball.vz = 0.3 + rng() * 0.7;
      ball.spin *= 0.3;
      ball.loose = false;      // a fresh strike — it still counts as a rebound if it goes in
      ball.contactCd = 0.18;
      ball.lastTouch = "attack";
      markLanding(ball, scenario);
      f.shot = true;
      // Reported directly, a real bug: a shot saved into a loose rebound,
      // then turned in by this team-mate, was still being scored as YOUR
      // goal — `ball.youStruckAtGoal` is set once, at your own original
      // strike, and nothing ever cleared it once somebody else took over
      // the ball. It is genuinely no longer your shot the moment he strikes
      // it, so the flag is cleared here, and `scenario.receiverShot` is set
      // the same way it already is for an ordinary pass-and-shoot — reusing
      // creditChance's existing "you found a man and he had the shot"
      // credit path, which is exactly right for this: an assist for you if
      // it goes in, not a goal.
      ball.youStruckAtGoal = false;
      scenario.receiverShot = true;
      scenario.receiverShots = (scenario.receiverShots ?? 0) + 1;
      // Deliberately does NOT tell the keeper where this is going. He keeps
      // patrolling; whether he is in the way is settled when the ball arrives.
    }
  }

  for (const d of shape ? [] : scenario.defenders) {
    // A wall stays a wall while the free kick is live. Once the ball has stopped
    // there is no wall any more, only somebody who ought to go and get it.
    if (d.fixed) continue; // a training dummy (drill only): never moves
    if (d.baseRole === "hold" && !dead) continue;
    const dist = Math.hypot(ball.pos.x - d.x, ball.pos.y - d.y);
    if (dead) { move(d, fetch(dist)); continue; }
    if (dist > REACT_R) continue;
    move(d, REACT_SPEED);
  }
}

const TOUCH_CHASE_SPEED = 7.6; // m/s — his own dead sprint after a deliberate
                                // touch, a shade quicker than RUNNER_SPEED's
                                // team-mate run
const TOUCH_CHASE_START_R = 1.3; // metres the ball must first get away from
                                  // him, completely unchased, before he sets
                                  // off after it at all — small on purpose,
                                  // "a little bit to the right" is all it
                                  // should take
const TOUCH_CHASE_CATCH_R = CONTROL_R; // the same "close enough to take it"
                                        // radius the follower/poacher's own
                                        // fetch already uses

/**
 * Boot.extraTouch's real chase — reported back live after the first version
 * shipped without it: "my player just doesnt chase the touch at all... he
 * never moves at all. I need him to like run to it as soon as he kicks it."
 *
 * That first version never moved anything: it waited on stepBall's own
 * invisible dead-ball timeout and remapped whatever it returned. This
 * function is the real thing — it moves `scenario.player` itself, in place,
 * toward the ball, which is the exact field footballer() already reads live
 * for his on-screen figure and poseFor/runPhase already animate as a run the
 * moment it moves. Nothing downstream needed touching for the chase to be
 * SEEN; it only needed to actually happen.
 *
 * A second live report caught a real flaw in the FIRST version of this
 * function itself, not just the remap it replaced: chasing from the very
 * first tick meant he was always closing the gap at the same rate the ball
 * was opening it, so the two of them could travel half the pitch together
 * and the DISTANCE BETWEEN THEM — the only thing either the old arm check or
 * this one actually measures — never once crossed the threshold. "he wont
 * take his second touch... coz he never left the 1.8m thing coz hes chasing
 * it the whole time," diagnosed correctly, live. The fix is to not chase at
 * all yet: he stands dead still — `touchChaseArmed` stays false and nothing
 * moves — until the ball has first gained TOUCH_CHASE_START_R on him with
 * NOTHING fighting that gap from his side. Only once that is true, purely
 * the ball's own doing, does he set off — and because the gap he then has to
 * close is small by design, he covers it in well under a second at
 * TOUCH_CHASE_SPEED, arriving for a genuine "half a second or a second"
 * second touch rather than the old multi-second dead-ball wait.
 *
 * Deliberately does not itself check ball.owner, acceptsCaptainOrders, or
 * the toggle — CanvasMatch's call site already gates every one of those
 * exactly as the original remap did, and re-checking them here would just
 * be a second copy of the same condition to keep in sync.
 */
/**
 * How fast you chase your own touch, from your pace (Mikey, 25 Sep 2026: pace
 * should matter when "you kick the ball and then you chase it"). 6.8 m/s at 40,
 * where a career starts, up to 8.4 m/s at 100. Without a pace the chase keeps
 * its old flat TOUCH_CHASE_SPEED.
 */
export function touchChaseSpeed(pace: number): number {
  return clamp(6.8 + (clamp(pace, 0, 100) - 40) / 60 * 1.6, 6.0, 8.4);
}

export function stepTouchChase(scenario: Scenario, ball: Ball, dt: number, speed = TOUCH_CHASE_SPEED): boolean {
  const p = scenario.player;
  const dist = Math.hypot(p.x - ball.pos.x, p.y - ball.pos.y);
  if (!scenario.touchChaseArmed) {
    if (dist > TOUCH_CHASE_START_R) scenario.touchChaseArmed = true;
    else return false; // frozen — let the ball do the separating, unchased
  }
  if (dist > 0.02) {
    const step = Math.min(dist, speed * dt);
    p.x += ((ball.pos.x - p.x) / dist) * step;
    p.y += ((ball.pos.y - p.y) / dist) * step;
  }
  const after = Math.hypot(p.x - ball.pos.x, p.y - ball.pos.y);
  return after <= TOUCH_CHASE_CATCH_R;
}

/**
 * CLEARANCES (Mikey, 7 Oct 2026): "show the boot", "not every clearance is
 * clean", "anyone can win the second ball".
 *
 * A module-level setting, like the offside switch above: one set of rules for
 * the match being played, set by CanvasMatch at every chance from the tuning
 * dials and Settings → Look → Gameplay → Clearances. The defaults are the
 * harder, wider boot with NO miscues, so every test and every caller that
 * never sets this sees the old outcomes exactly (the boot only changes the
 * picture: the chance is already over when it happens).
 *
 * Before: 18-26 m/s, about ±22°, always clean, nobody ever saw it.
 */
export interface ClearanceRules {
  /** Clean boot speed range, m/s. */
  speedMin: number;
  speedMax: number;
  /** Widest angle either side of straight away from his goal, degrees. */
  maxAngleDeg: number;
  /** New clearances: miscues, body hits and the live second ball. */
  miscues: boolean;
  /** Miscue chance for a defender rated 50 or below / 90 or above (0-1). */
  miscueWeak: number;
  miscueStrong: number;
  /** A body this close to the first `bodyLen` metres of a clean boot gets hit. */
  bodyLen: number;
  bodyWidth: number;
  /** Live second balls per chance. After that every clearance is clean. */
  secondBalls: number;
}

export const CLEARANCE_DEFAULTS: ClearanceRules = {
  speedMin: 24, speedMax: 34, maxAngleDeg: 60,
  miscues: false, miscueWeak: 0.30, miscueStrong: 0.10,
  bodyLen: 6, bodyWidth: 0.5, secondBalls: 1,
};

let clearanceRules: ClearanceRules = CLEARANCE_DEFAULTS;

export function setClearanceRules(r?: Partial<ClearanceRules>): void {
  clearanceRules = { ...CLEARANCE_DEFAULTS, ...(r ?? {}) };
}
export function getClearanceRules(): ClearanceRules { return clearanceRules; }

/** Miscue chance for a defender of this quality: a straight line from 50 to 90. */
export function miscueChance(quality: number | undefined, r: ClearanceRules = clearanceRules): number {
  const q = quality ?? 70;
  const t = clamp((q - 50) / 40, 0, 1);
  return r.miscueWeak + (r.miscueStrong - r.miscueWeak) * t;
}

/**
 * A defender has it. He does not knock it back into play for you to have
 * another go at — he puts it as far from his own goal as he can.
 *
 * Three random numbers, as it always drew, so the rest of the match's stream
 * is what it was. Only the size of the boot changed (see ClearanceRules).
 */
export function clearBall(ball: Ball, rng: () => number, scenario?: Scenario,
  /** Animation record only (see BallAction): who cleared it, and how. */
  act?: { kind: "clearance" | "block"; actor: string; mode?: BallActionMode },
) {
  const at = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
  // A deliberate clearance is a deliberate play, and it puts every attacker
  // onside again. It also ends the move, so this matters only for tidiness —
  // but the law is the law.
  if (scenario) clearOffside(scenario);
  const R = clearanceRules;
  // +y is away from his goal (down your screen); never back toward it.
  const ang = (rng() * 2 - 1) * Math.min(R.maxAngleDeg, 85) * Math.PI / 180;
  const sp = R.speedMin + rng() * Math.max(0, R.speedMax - R.speedMin);
  ball.vel = { x: Math.sin(ang) * sp, y: Math.cos(ang) * sp };
  ball.vz = 4 + rng() * 3;
  ball.spin = 0;
  ball.topspin = 0;
  ball.resting = false;
  ball.settling = false;
  ball.loose = false;
  ball.owner = "opponent";
  ball.lastTouch = "defence";
  ball.cleared = true;
  ball.clearHitAt = undefined;
  if (scenario) scenario.keeper.adjusting = false;
  if (act) logBallAction(ball, { ...act, at });
}

/**
 * A MISCUE: he gets it wrong. Short, skied or sliced off sideways — never at
 * his own goal — and it stays in play, loose, belonging to nobody.
 */
function miscueBall(ball: Ball, rng: () => number, scenario: Scenario,
  act: { kind: "clearance" | "block"; actor: string; mode?: BallActionMode },
) {
  const at = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
  clearOffside(scenario);
  const DEG = Math.PI / 180;
  const u = rng();
  const side = rng() < 0.5 ? -1 : 1;
  let a: number, s: number, vz: number;
  if (u < 0.4) {            // short: rolls 5-12 m
    a = side * rng() * 60 * DEG; s = 4.5 + rng() * 2.3; vz = rng() * 1.5;
  } else if (u < 0.7) {     // skied: straight up, lands a few metres away
    a = side * rng() * 45 * DEG; s = 2 + rng() * 3; vz = 10 + rng() * 4;
  } else {                  // sliced: off the side of his boot
    a = side * (60 + rng() * 30) * DEG; s = 9 + rng() * 6; vz = 1 + rng() * 3;
  }
  ball.vel = { x: Math.sin(a) * s, y: Math.cos(a) * s };
  ball.vz = vz;
  ball.spin = (rng() - 0.5) * 0.4;
  ball.topspin = 0;
  ball.resting = false;
  ball.settling = false;
  ball.loose = true;
  ball.shot = false;
  ball.owner = "none";
  ball.lastTouch = "defence";
  ball.cleared = false;
  ball.event = "miscue";
  scenario.keeper.adjusting = false;
  logBallAction(ball, { ...act, at });
  markLanding(ball, scenario);
}

/**
 * The first body in the way of a clean boot, if any: anybody but the man who
 * kicked it and the keeper, within `bodyWidth` of its first `bodyLen` metres.
 * Pure geometry at the moment of the kick; draws no random numbers.
 */
function clearanceBodyHit(ball: Ball, scenario: Scenario, kicker: Defender): Vec2 | null {
  const R = clearanceRules;
  const sp = Math.hypot(ball.vel.x, ball.vel.y);
  if (sp < 0.01) return null;
  const ux = ball.vel.x / sp, uy = ball.vel.y / sp;
  const bodies: Vec2[] = [];
  for (const d of scenario.defenders) if (d !== kicker) bodies.push({ x: d.x, y: d.y });
  bodies.push({ x: scenario.player.x, y: scenario.player.y });
  if (scenario.follower.active) bodies.push({ x: scenario.follower.x, y: scenario.follower.y });
  if (scenario.runner) bodies.push(scenario.runner.pos);
  for (const r of scenario.secondaryRunners) bodies.push(r.pos);
  let best: Vec2 | null = null, bestAlong = Infinity;
  for (const b of bodies) {
    const dx = b.x - ball.pos.x, dy = b.y - ball.pos.y;
    const along = dx * ux + dy * uy;
    if (along < 0.8 || along > R.bodyLen) continue;   // not his own feet, not past the check
    const off = Math.abs(dx * uy - dy * ux);
    if (off <= R.bodyWidth && along < bestAlong) { best = { x: b.x, y: b.y }; bestAlong = along; }
  }
  return best;
}

/** The boot reaches the body in its way and comes off it, loose. */
function deflectClearance(ball: Ball, rng: () => number, scenario: Scenario) {
  const DEG = Math.PI / 180;
  const s0 = Math.hypot(ball.vel.x, ball.vel.y);
  const a0 = Math.atan2(ball.vel.y, ball.vel.x);
  const side = rng() < 0.5 ? -1 : 1;
  const a = a0 + Math.PI + side * rng() * 75 * DEG;
  const s = s0 * (0.2 + rng() * 0.2);
  ball.vel = { x: Math.cos(a) * s, y: Math.sin(a) * s };
  // Never back at his own goal.
  if (ball.vel.y < 0) ball.vel.y = -ball.vel.y;
  ball.vz = rng() * 2.4;
  ball.z = Math.min(ball.z, 1.2);
  ball.spin = 0;
  ball.loose = true;
  ball.shot = false;
  ball.owner = "none";
  ball.lastTouch = "defence";
  ball.cleared = false;
  ball.clearHitAt = undefined;
  ball.event = "clearHit";
  ball.contactCd = 0.22;
  markLanding(ball, scenario);
}

/**
 * Is this ball, right now, on its way into the goal?
 *
 * Not "did somebody shoot" — the flight itself, extrapolated to the line. It is
 * what separates a defender BLOCKING something from a defender cutting a pass
 * out, and it holds however the ball came to be travelling: your strike, a
 * team-mate's, or a poacher's stab at a rebound.
 *
 * Deliberately generous at the edges. A defender who gets a foot to a ball that
 * would have shaved the post has blocked a shot, and being a metre out on the
 * counterfactual is not worth calling it something else.
 */
function headedForGoal(ball: Ball, scenario: Scenario): boolean {
  // In midfield the goal is forty metres off the top of the frame. A forward
  // pass extrapolated that far will sometimes land between the posts, and a
  // defender cutting it out is not blocking a shot — nobody was shooting.
  if (!goalInView(scenario.kind)) return false;
  if (ball.vel.y >= -1) return false;                       // not going that way
  if (Math.hypot(ball.vel.x, ball.vel.y) < 8) return false; // not going anywhere
  const t = ball.pos.y / -ball.vel.y;
  const xAt = ball.pos.x + ball.vel.x * t;
  const zAt = ball.z + ball.vz * t - 0.5 * G * t * t;
  return xAt > POST_L - 1.2 && xAt < POST_R + 1.2 && zAt < scenario.crossbar + 1.0;
}

/**
 * How far from the keeper a shot can cross the line and still be saved.
 *
 * Deliberately depends on the KEEPER and nothing else — not on the shot's pace,
 * not on which corner it is heading for, not on its height. Those all used to
 * carry their own penalty multipliers, which is a hidden hand on the scales.
 * They now matter for the honest reason instead:
 *
 *   · a fast shot gives him less time to patrol into the way;
 *   · a corner is simply further from wherever he is;
 *   · a high shot is further once height is scaled;
 *   · curl bends the ball away from the point he was heading for.
 *
 * Each prior save on the same ball leaves him grounded, which is the one
 * concession to a scramble rather than a first shot.
 */
export function keeperSaveRadius(scenario: Scenario): number {
  // Blend of the smooth rating curve and the tier's headline number, so a
  // keeper still improves gradually within a tier rather than stepping.
  const smooth = KEEPER_SAVE_R_MIN
    + (clamp(scenario.keeperStrength, 0, 100) / 100) * (KEEPER_SAVE_R_MAX - KEEPER_SAVE_R_MIN);
  const tier = KEEPER_TIERS[keeperTierFor(scenario.keeperStrength)].radius;
  const base = smooth * 0.5 + tier * 0.5;
  const wear = Math.max(0.45, 1 - 0.35 * scenario.keeper.saves);
  // Absent on every scenario this file builds, so this multiplies by exactly
  // 1 for all of them. See `Scenario.keeperReach`.
  const r = scenario.keeperReach;
  const scale = typeof r === "number" && Number.isFinite(r) && r > 0 ? r : 1;
  return base * wear * scale;
}

/**
 * Which save animation best fits a save that has ALREADY been decided.
 *
 * This is the spec's rule made literal: gameplay determines the animation, and
 * the animation never determines gameplay. By the time this is called the shot
 * is saved — all that is left is to pick the version of it that matches where
 * the ball actually was, so the keeper looks like he did the thing that just
 * happened.
 */
function classifySave(
  xCross: number, zCross: number, keeperX: number, margin: number, outcome: Outcome | null,
): SaveKind {
  const dx = Math.abs(xCross - keeperX);
  const dz = zCross - KEEPER_CENTRE_Z;

  // Right on the edge of his reach — fingertips. `outcome === "tipped"`
  // used to catch some of these too, back when a push-away was its own
  // distinct terminal outcome; it is not anymore (resolveKeeper's push-away
  // branch returns null, same as a parry — see there), so the margin
  // itself is widened to 0.24, matching that branch's own threshold, to
  // keep the animation reading as a stretch rather than falling through to
  // the plainer dive heuristics below for a genuine full-stretch save.
  if (margin < 0.24) {
    return zCross > 1.6 ? "high" : "fingertip";
  }
  // Gathered cleanly and close to the body — a catch.
  if (outcome === "caught" && dx < 1.0 && Math.abs(dz) < 0.8) return "catch";
  // Straight at him: blocked with the body rather than dived at.
  if (dx < 0.7) return Math.abs(dz) < 0.7 ? "central" : (dz > 0 ? "high" : "low");
  // Otherwise it is a dive, and only the height decides which kind.
  if (zCross > 1.55) return "high";
  if (zCross < 0.6) return "low";
  return margin < 0.4 ? "fingertip" : "low";
}

/** What a shot crossing the plane at (x, z) asks of the keeper. */
export interface KeeperAttempt {
  /** Whether the dive actually gets there. A roll, not a fact read off a
   *  chart — see the doc below. Always a real, watched attempt regardless —
   *  see the note above KEEPER_QUALITY_BAND for why there is no longer a
   *  distance past which he simply does not bother. */
  reaches: boolean;
  /** 1 = straight at him, 0 = the outer edge of a save he can still make.
   *  Unchanged meaning from before — still what resolveKeeper and
   *  classifySave key their own (untouched) numbers off. */
  margin: number;
  dist: number;
  reach: number;
}

/**
 * Does the keeper get there, and is it even worth trying?
 *
 * Height is scaled, so his reach is a flattened ellipse — wide across the
 * line and shallow upward. That is what makes the top corners the hardest
 * shot to keep out without giving them any explicit bonus: they are simply
 * furthest from him.
 *
 * The old version of this asked one question — `d < r`? — and the answer
 * decided everything: certain save on one side of the line, certain goal a
 * centimetre past it, and an animation stitched on afterward to match
 * whichever it was. Requested directly: he should not know the answer
 * before he dives, and it should not read as a hard radius either. So the
 * same distance-vs-reach comparison now only decides the CERTAIN cases —
 * well inside his reach is still an automatic take, well outside it still
 * always beats him, nothing about the difficulty curve moves for either of
 * those — and only the band actually worth calling a "stretch" (the last
 * KEEPER_QUALITY_BAND of his reach, split evenly either side of the old
 * cutoff) becomes a real roll. Centring it exactly on the old cutoff is
 * what keeps the AGGREGATE save rate where it always was — see
 * tests/star/keeperDive.mts for the measured comparison against the old
 * formula — while turning the single knife-edge into the thing a stretch
 * save actually is: sometimes he gets there, sometimes the ball he was
 * closer to than the one before it still beats him.
 */
export function keeperAttempt(scenario: Scenario, xCross: number, zCross: number, rng: () => number): KeeperAttempt {
  const k = scenario.keeper;
  const reach = keeperSaveRadius(scenario);
  const dx = xCross - k.x;
  let dz = (zCross - KEEPER_CENTRE_Z) * KEEPER_SAVE_Z_SCALE;
  // Hitboxes (New): above his standing reach (arms up, KEEPER_STAND_REACH) he
  // has to jump, so height costs him far more there. Under the bar nothing
  // changes; a chip over a keeper off his line has a real chance.
  if (hitboxesOn() && zCross > KEEPER_STAND_REACH) dz += (zCross - KEEPER_STAND_REACH) * KEEPER_SAVE_Z_SCALE * hitboxDials().keeperJump;
  const dist = Math.hypot(dx, dz);
  const margin = clamp((reach - dist) / reach, 0, 1);
  const band = reach * KEEPER_QUALITY_BAND;
  const p = band > 0 ? clamp(0.5 + KEEPER_QUALITY_BIAS + (reach - dist) / band, 0, 1) : (dist < reach ? 1 : 0);
  const reaches = rng() < p;
  return { reaches, margin, dist, reach };
}

// Resolve a keeper contact into catch / parry / tip. Returns a terminal
// Outcome only for a genuine catch (or the third-save smother) — a parry
// and a tip both stay live and return null; see each branch below.
function resolveKeeper(ball: Ball, scenario: Scenario, dist: number, reach: number, speed: number, rng: () => number): Outcome | null {
  if (scenario.keeperPro) return resolveKeeperPro(ball, scenario, dist, reach, speed, rng);
  const k = scenario.keeper;
  k.saves += 1;
  k.flash = 0.35;
  // Animation record only (see BallAction): what he did with it.
  const at = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
  const logSave = (save: SaveResult) => logBallAction(ball, { kind: "save", actor: "keeper", save, at });
  // Whatever he does with it from here, he got to it — so if the move dies
  // afterwards it died because of the save, and says so.
  ball.lastTouch = "keeper";
  ball.deflected = "keeper";
  const marginNorm = clamp((reach - dist) / reach, 0, 1); // 1 = right at the body, 0 = full stretch

  // ── A genuine goalkeeping error ──
  //
  // New, and deliberately rare — requested directly as "a nice update", not
  // a gimmick: even a keeper who gets there can lose his grip or misjudge
  // the take and let a ball he reached squirm over the line anyway. Checked
  // FIRST and returns straight away, before any of the calibrated numbers
  // below it — carved out of the whole reached-it population rather than
  // reweighting any of them. Scaled by how much of a stretch it was: a
  // routine gather is almost never fumbled, a fingertip job for the top
  // corner sometimes is. The ball's own flight is left completely alone —
  // same trick a normal miss already uses (see the goal-line crossing
  // block) — so it carries on and is credited exactly like any other goal,
  // just with `lastTouch`/`deflected` already honestly set to "keeper" for
  // the commentary to read off.
  const mistakeChance = KEEPER_MISTAKE_BASE + (1 - marginNorm) * KEEPER_MISTAKE_STRETCH_BONUS;
  if (rng() < mistakeChance) { logSave("fumble"); return null; }

  // Your own long shot: he has had time to get behind it, so he holds it or turns
  // it behind far more often than he spills it (longShot.ts, card M17). Drawn
  // only for one, so every other save plays out on the same numbers as before.
  const hold = longShotHold(ball, speed);
  if (hold > 0 && rng() < hold) {
    k.pendingDone = true;
    if (marginNorm > 0.3 && ball.z < 1.6) {
      ball.pos = { x: k.x, y: Math.max(k.y, 0.4) };
      ball.z = 0.55;
      ball.vel = { x: 0, y: 0 }; ball.vz = 0; ball.resting = true;
      logSave("catch");
      return "caught";
    }
    logSave("push");
    return "saved";
  }

  // ── What a keeper can hold ──
  //
  // This was `speed < 17 && z < 1.2`, and the median shot he gets a hand to
  // travels at 21.2 m/s — so the gate sat down at the tenth percentile and he
  // caught 7 balls in 2,484. Everything else was tipped or spilled. A keeper who
  // never holds one is not a hard keeper, he is a broken one: it made every save
  // a rebound or a corner, and it left the catch animation and two lines of
  // commentary written for something that could not happen.
  //
  // Chest-high or below, hit at a pace a man can absorb, and inside his reach
  // rather than at full stretch — that is a ball you catch.
  const lowAndSlow = speed < 23 && ball.z < 1.5;

  // ── Where a saved ball ENDS UP ──
  //
  // Both of these used to freeze the ball exactly where it was when the save
  // was decided — and the shot-stopping test decides at the goal plane, having
  // just moved the ball to (crossing point, y = 0.02). So a save left the ball
  // sitting in the middle of the goal mouth, on the line, motionless. It looked
  // for all the world like a goal that had not been given, and was reported as
  // one. Gameplay was right and the picture was a lie, which is the worst way
  // round to have it.

  // Comfortable, gathered save — it ends up in his gloves.
  // …and how near "at him" has to be. This was 0.5, which sounds like half his
  // reach and is not: height is scaled into the same distance, so a shot along
  // the ground already spends 1.09 m of a 2.4 m budget before it has moved
  // sideways at all. Half a metre either side of his boots was the entire catch
  // window. At 0.35 it is a metre or so — a ball at the body — and he holds one
  // in ten, palms two thirds clear and spills the rest back into play.
  if (marginNorm > 0.35 && lowAndSlow && rng() < 0.72) {
    ball.pos = { x: k.x, y: Math.max(k.y, 0.4) };
    ball.z = 0.55;
    ball.vel = { x: 0, y: 0 }; ball.vz = 0; ball.resting = true;
    k.pendingDone = true;
    logSave("catch");
    return "caught";
  }

  // ── He smothers it ──
  //
  // A keeper who has already been beaten twice in one move does not palm it
  // back out a third time; he falls on it. Without this the goalmouth scramble
  // was a perpetual motion machine, and the mechanism was neat: he scrambles
  // ACROSS to the ball he has spilled, your team-mate collects it at that same
  // spot, and so shoots from directly on top of him — which he saves, and
  // spills, and so on. Measured, it never once broke out: a move either had no
  // team-mate shot at all or ran to the cap, 306 times in 1200, and never one,
  // two or three.
  //
  // Checked BEFORE the fierce/full-stretch branch below, not after it — it
  // used to sit below that branch's own `return null`, which meant it could
  // only ever fire for a save that happened to land in the ordinary "parry"
  // bucket. A fierce or high shot (fast, lifted, or at full stretch) ALWAYS
  // took the branch above and returned null before this was ever reached —
  // so a scramble made entirely of hard/high efforts had no cap at all.
  // Reported directly: "if they're in rebound mode, they rebound every
  // single shot... about ten rebounds in a row" — exactly what a missing
  // cap on that one branch produces, since a fierce shot is the likeliest
  // kind a real scramble is full of.
  if (k.saves >= 3) {
    ball.pos = { x: k.x, y: Math.max(k.y, 0.4) };
    ball.z = 0.55;
    ball.vel = { x: 0, y: 0 }; ball.vz = 0; ball.resting = true;
    k.pendingDone = true;
    logSave("catch");
    return "caught";
  }

  // Full-stretch, high or fierce → pushed away, not held — and, same as a
  // parry, still very much in play.
  //
  // This used to be terminal: the ball got a push clear and the whole
  // passage of play ended right there, on the theory that a fingertip save
  // sends it to "safety". Measured directly, across 2,400 shots on target,
  // this branch is not the exception a scrambled corner would be — it is
  // 59% of EVERY save the keeper makes, so treating it as a dead ball meant
  // the majority of saves in this game could never produce a rebound,
  // however good the poacher standing right there was. Reported directly:
  // a save cannoning off the keeper, still clearly in the frame, rolling on
  // with nobody — not a poacher, not a defender — reacting to it at all,
  // because nothing was left running once the outcome resolved.
  //
  // So it is wired exactly like a parry now: he hits it away, hard, and it
  // USUALLY stays loose — your poacher can chase it in, a defender who gets
  // there first clears it, and only THAT settles the passage of play. The
  // push itself is unchanged (still 9-16 m/s, still dies inside the
  // rectangle rather than needing the touchline) — only whether anyone can
  // react to it changed.
  //
  // "Usually", not "always": requested directly, on top of the ordering fix
  // above — even before the smother cap forces it, a keeper who gets his
  // whole body behind a fierce ball sometimes just turns it behind for a
  // corner instead of leaving it dangerously live. Returns `"saved"`
  // directly (the same terminal outcome `stepBall` relabels an "out"/"wide"
  // into when the keeper caused it) rather than returning "out" itself and
  // relying on that relabeling — `stepBall` reads `lastTouch` from BEFORE
  // this tick runs (see its own header on why), so a same-tick keeper touch
  // that immediately ends the move would not yet read back as "keeper" and
  // would surface as a plain, uncredited "out".
  if (marginNorm < 0.24 || ball.z > 1.85 || speed > 26) {
    if (rng() < 0.22) {
      k.pendingDone = true;
      logSave("push");
      return "saved";
    }
    const side = ball.pos.x < CX ? -1 : 1;
    const away = normalize({ x: side * (0.7 + rng() * 0.5), y: 1 });
    const sp = 6 + rng() * 6;
    ball.vel = { x: away.x * sp, y: away.y * sp };
    ball.vz = 1.4 + rng() * 2.2;
    ball.spin *= 0.2;
    ball.resting = false;
    markLanding(ball, scenario);
    ball.loose = true;
    // Same reasoning as the parry below: a ball the keeper has just put
    // out of his own hands is not still "your shot" — leaving that flag on
    // meant a team-mate stepped aside from exactly this kind of rebound.
    ball.shot = false;
    ball.contactCd = 0.28;
    k.targetX = ball.pos.x;
    k.scrambling = true;
    logSave("push");
    return null;
  }

  // Otherwise: a parry that stays in play — most of the time. Same reasoning
  // as the branch above: a genuine chance he just holds this one too, not
  // only once the smother cap forces it.
  if (rng() < 0.18) {
    ball.pos = { x: k.x, y: Math.max(k.y, 0.4) };
    ball.z = 0.55;
    ball.vel = { x: 0, y: 0 }; ball.vz = 0; ball.resting = true;
    k.pendingDone = true;
    logSave("catch");
    return "caught";
  }
  const away = normalize({ x: ball.pos.x - k.x, y: ball.pos.y - k.y });
  const dangerous = rng() < 0.34; // sometimes spilled straight back into the danger zone
  // Safe parries go wide + downfield; dangerous ones drop short and central.
  const fwd: Vec2 = dangerous ? { x: 0, y: 0.5 } : { x: 0, y: 1 };
  const lat = (rng() - 0.5) * (dangerous ? 0.6 : 1.4);
  let dir = normalize({ x: away.x * 0.6 + fwd.x + lat, y: away.y * 0.6 + fwd.y });
  // Keep the parry in front of goal — a keeper rarely paws it back over his own line.
  const minY = dangerous ? 0.05 : 0.25;
  if (dir.y < minY) dir = normalize({ x: dir.x, y: minY });
  const newSpeed = speed * (dangerous ? 0.22 + rng() * 0.12 : 0.4 + rng() * 0.2);
  ball.vel = { x: dir.x * newSpeed, y: dir.y * newSpeed };
  ball.vz = 0.6 + rng() * 1.6; // the ball pops up off the parry
  markLanding(ball, scenario);
  ball.spin *= 0.4;
  ball.loose = true;
  // ── It stopped being your shot the moment he touched it ──
  //
  // `shot` is sticky so a team-mate cannot wander into a ball that is going in
  // and turn your goal into a completed pass. That is right while it is still
  // your shot — and a ball the keeper has just pushed away is not. Leaving the
  // flag on meant every one of your players stepped aside from the rebound: it
  // rolled visibly THROUGH them, 862 times in 1047 parries, until somebody the
  // rule did not cover finally picked it up.
  ball.shot = false;
  ball.contactCd = 0.28;
  // Keeper scrambles back toward where the ball spills — a visible chase, and
  // the only time he stops patrolling.
  k.targetX = ball.pos.x;
  k.scrambling = true;
  logSave("parry");
  return null;
}

// ─────────────────────────────────────────────────────────────────────────
//  KEEPER PRO (Leo v0.15, 11 Oct 2026) — what he does with a ball he reaches
// ─────────────────────────────────────────────────────────────────────────
//
// Only ever called when Scenario.keeperPro is set (Settings → Gameplay →
// Keeper pro: New); the function above is the keeper from before, untouched.
// Numbers and sources: docs/gameplay15/keeper.md. Measured in
// tests/star/keeperPro.mts.
export const KEEPER_PRO = {
  /** Held: the pace a keeper can always absorb, and the pace he almost never holds (m/s, across the ground). */
  holdPace: [20, 33] as [number, number],
  /** …a fierce one is still held this often (a ball hit straight into his chest). */
  holdPaceFloor: 0.15,
  /** Held: chest-height band he gathers best (m), and the share he keeps of it on the grass / overhead. */
  holdBand: [0.25, 1.6] as [number, number],
  holdGround: 0.75, holdHigh: 0.45, holdOverhead: 0.2,
  /** Held: how far across from his body it is (m): at his body he gathers it, beyond this it is a stretch he can only palm. */
  holdBody: [0.5, 1.5] as [number, number],
  /** Held: a 40-rated keeper keeps this share of the above, a 95 this. */
  holdRating: [0.72, 1.12] as [number, number],
  holdMax: 0.95,
  /** Not held → turned behind (corner / over the bar). Base, plus high, plus full stretch. */
  outBase: 0.15, outHigh: 0.25, outStretch: 0.2, outMax: 0.7,
  /** A live parry that drops back in front of goal: 40-rated → 95-rated. */
  danger: [0.7, 0.45] as [number, number],
  /** A goalkeeping error (the ball squirms in): base + stretch, × (1.6 − rating share). */
  errBase: 0.002, errStretch: 0.01,
  /** Nutmeg / under the body: a low ball at a keeper whose legs are open in a dive. 40 → 95. */
  nutmegZ: 0.3, nutmegR: 0.4, nutmeg: [0.16, 0.05] as [number, number],
};

/**
 * KEEPER FEEL (Oct 13): the two KEEPER_PRO numbers Scenario.keeperFeel swaps.
 * Measured with Keeper pro alone: a soft shot (< 18 m/s) at a 40's body was
 * held in only 41% of its saves, and 70% of a 40's parries fell back into the
 * six-yard area. Numbers and before/after: tests/star/gameplay13.mts.
 */
export const KEEPER_FEEL = {
  /** Held: a 40-rated keeper keeps this share of KEEPER_PRO's hold chance, a 95 this. */
  holdRating: [0.78, 1.0] as [number, number],
  /** A live parry that drops back in front of goal: 40-rated → 95-rated. */
  danger: [0.5, 0.3] as [number, number],
};

/** How far his body may finish from where he saved it (m): an arm and a shoulder at full stretch. */
export const KEEPER_PRO_HAND = 1.0;

/** KEEPER PRO: where his body ends up after a save at `xAt` — within an arm's length of it. */
export function proSaveBodyX(kx: number, targetX: number, xAt: number, hand = KEEPER_PRO_HAND): number {
  if (Math.abs(targetX - xAt) <= hand) return targetX;
  const side = Math.sign(xAt - kx) || Math.sign(xAt - targetX) || 1;
  return xAt - side * Math.min(hand, Math.abs(xAt - kx));
}
/** A ball he holds: in his arms, this close to his body (m). */
export const KEEPER_PRO_HOLD = 0.45;

/** A keeper rating as a 0..1 share (40 → 0, 95 → 1). */
function proShare(ks: number): number { return clamp(((Number.isFinite(ks) ? ks : 62) - 40) / 55, 0, 1); }

/**
 * KEEPER PRO's version of resolveKeeper: same contract (a terminal Outcome for
 * a ball he holds or turns behind, null for a ball still live), but whether he
 * holds it depends on how hard, how high and how far from his body it is, a
 * ball he can't hold goes somewhere a real save sends it, and errors are as
 * rare as the real thing.
 */
function resolveKeeperPro(ball: Ball, scenario: Scenario, dist: number, reach: number, speed: number, rng: () => number): Outcome | null {
  const P = KEEPER_PRO;
  const k = scenario.keeper;
  const g = proShare(scenario.keeperStrength);
  const marginNorm = clamp((reach - dist) / reach, 0, 1);
  const at = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
  // ── Through the legs ── a low ball at a keeper who is mid-dive: his body
  // is going sideways and there is a gap under it. Checked before he counts
  // as having touched it — it was never in his hands.
  if (ball.z < P.nutmegZ && Math.abs(ball.pos.x - k.x) < P.nutmegR && Math.abs(k.dive) > 0.5 && k.saves === 0
      && rng() < P.nutmeg[0] + (P.nutmeg[1] - P.nutmeg[0]) * g) {
    logBallAction(ball, { kind: "save", actor: "keeper", save: "beaten", at });
    return null;
  }
  k.saves += 1;
  k.flash = 0.35;
  const logSave = (save: SaveResult) => logBallAction(ball, { kind: "save", actor: "keeper", save, at });
  ball.lastTouch = "keeper";
  ball.deflected = "keeper";
  const hold = (): Outcome => {
    ball.pos = { x: k.x, y: Math.max(k.y, 0.4) };
    ball.z = 0.55;
    ball.vel = { x: 0, y: 0 }; ball.vz = 0; ball.resting = true;
    k.pendingDone = true;
    logSave("catch");
    return "caught";
  };

  // ── An error ── rare: about one save in a hundred, more at full stretch
  // and for a poorer keeper. The ball carries on, as before.
  if (rng() < (P.errBase + (1 - marginNorm) * P.errStretch) * (1.6 - g)) { logSave("fumble"); return null; }
  if (k.saves >= 3) return hold();

  // ── Does he hold it? ──
  const z = ball.z;
  const pace = clamp((P.holdPace[1] - speed) / (P.holdPace[1] - P.holdPace[0]), P.holdPaceFloor, 1);
  const height = z < P.holdBand[0] ? P.holdGround
    : z <= P.holdBand[1] ? 1
    : z <= 2.0 ? P.holdHigh : P.holdOverhead;
  const body = clamp((P.holdBody[1] - Math.abs(ball.pos.x - k.x)) / (P.holdBody[1] - P.holdBody[0]), 0, 1);
  const hr = scenario.keeperFeel ? KEEPER_FEEL.holdRating : P.holdRating;
  const rate = hr[0] + (hr[1] - hr[0]) * g;
  const pHold = Math.min(P.holdMax, pace * height * (0.1 + 0.9 * body) * rate);
  if (rng() < pHold) return hold();

  // ── Turned behind: over the bar or round the post ──
  const pOut = Math.min(P.outMax, P.outBase + (z > 1.6 ? P.outHigh : 0) + (marginNorm < 0.25 ? P.outStretch : 0));
  if (rng() < pOut) {
    k.pendingDone = true;
    logSave("push");
    return "saved";
  }

  // ── Parried, still live ── most go wide, away from goal, the way the ball
  // was travelling; a share drop short in front of him (the rebound a
  // striker follows in for).
  const dg = scenario.keeperFeel ? KEEPER_FEEL.danger : P.danger;
  const dangerous = rng() < dg[0] + (dg[1] - dg[0]) * g;
  const side = Math.sign(ball.vel.x) || Math.sign(ball.pos.x - k.x) || (rng() < 0.5 ? -1 : 1);
  let dir: Vec2, sp: number;
  if (dangerous) {
    dir = normalize({ x: (rng() - 0.5) * 0.7, y: 1 });
    sp = speed * (0.14 + rng() * 0.14);
  } else {
    dir = normalize({ x: side * (1.0 + rng() * 0.8), y: 0.3 + rng() * 0.5 });
    sp = speed * (0.35 + rng() * 0.25);
  }
  ball.vel = { x: dir.x * sp, y: dir.y * sp };
  ball.vz = 0.6 + rng() * 1.6;
  markLanding(ball, scenario);
  ball.spin *= 0.3;
  ball.resting = false;
  ball.loose = true;
  ball.shot = false;
  ball.contactCd = 0.28;
  k.targetX = ball.pos.x;
  k.scrambling = true;
  logSave("parry");
  return null;
}

/**
 * KEEPER PRO: the keeper has come for a ball that is not a shot (a cross, a
 * through ball — Keeper.claim, set by the keeper brain) and it has reached
 * his hands. Returns an Outcome, null (live: a punch), or undefined (not yet,
 * or not his).
 */
function keeperClaimTouch(ball: Ball, scenario: Scenario): Outcome | null | undefined {
  const k = scenario.keeper;
  const c = k.claim;
  if (!c || k.done || ball.shot || ball.contactCd > 0) return undefined;
  if (ball.lastTouch !== "attack" && ball.lastTouch !== undefined) return undefined;
  if (ball.z > c.top) return undefined;
  if (Math.hypot(ball.pos.x - k.x, ball.pos.y - k.y) > c.reach) return undefined;
  const at = { x: ball.pos.x, y: ball.pos.y, z: ball.z };
  if (c.act === "miss") {
    // He got there and flapped: the ball goes on, he is out of his goal.
    k.claim = null;
    logBallAction(ball, { kind: "save", actor: "keeper", save: "beaten", at });
    return undefined;
  }
  k.claim = null;
  k.saves += 1;
  k.flash = 0.35;
  ball.lastTouch = "keeper";
  ball.deflected = "keeper";
  if (c.act === "catch") {
    ball.pos = { x: k.x, y: Math.max(k.y, 0.4) };
    ball.z = 1.2;
    ball.vel = { x: 0, y: 0 }; ball.vz = 0; ball.resting = true;
    k.done = true;
    k.saveKind = "catch";
    logBallAction(ball, { kind: "save", actor: "keeper", save: "catch", at });
    return "caught";
  }
  // A punch: fisted clear, up and away from goal.
  const dir = normalize({ x: c.dir, y: 1 });
  const sp = 12 + 6 * c.pace;
  ball.vel = { x: dir.x * sp, y: dir.y * sp };
  ball.vz = 3.5 + 2.5 * c.pace;
  ball.spin = 0;
  ball.resting = false;
  ball.loose = true;
  ball.owner = "none";
  ball.contactCd = 0.3;
  markLanding(ball, scenario);
  k.saveKind = "high";
  logBallAction(ball, { kind: "save", actor: "keeper", save: "push", at });
  return null;
}


/**
 * The ball comes back off the frame.
 *
 * Woodwork used to end the highlight, which is not what hitting the post looks
 * like — it cannons back out with most of the pace still on it and the nearest
 * man has a decision to make. It is loose from that moment: your poacher can
 * follow it in, and a defender who gets there first hoofs it away like any
 * other loose ball.
 *
 * Returns false the second time, because a ball ricocheting between the uprights
 * is pinball rather than football.
 */
const POST_KEEP = 0.78;        // how much of the pace survives the impact

function reboundOffFrame(ball: Ball, xCross: number, rng: () => number, scenario?: Scenario): boolean {
  if ((ball.postHits ?? 0) >= 1) return false;
  ball.postHits = (ball.postHits ?? 0) + 1;

  // Which upright, and therefore which way it spits out. A ball striking the
  // inside of the post comes back across goal; the outside of it goes wide.
  const post = Math.abs(xCross - POST_L) < Math.abs(xCross - POST_R) ? POST_L : POST_R;
  const side = Math.sign(xCross - post) || (rng() < 0.5 ? -1 : 1);

  ball.pos.y = 0.35;
  ball.pos.x = post + side * 0.35;
  ball.vel.y = Math.abs(ball.vel.y) * POST_KEEP;                 // straight back out
  ball.vel.x = ball.vel.x * POST_KEEP + side * (1.5 + rng() * 3.5);
  ball.vz = Math.max(ball.vz * 0.4, 0.4);
  ball.spin *= 0.25;
  ball.loose = true;
  ball.owner = "none";
  // Off the woodwork it is a loose ball, not your shot — see the parry.
  ball.shot = false;
  ball.contactCd = 0.25;
  ball.lastTouch = "frame";
  ball.deflected = "frame";
  ball.event = "post";
  if (scenario) markLanding(ball, scenario);
  return true;
}

/**
 * Roll on after the whistle.
 *
 * No collisions, no outcomes, no keeper — just gravity, a bounce and friction,
 * so a ball the keeper has pushed clear is SEEN going clear. Anything that
 * could change the result has already happened.
 */
export function settleBall(ball: Ball, dt: number, scenario?: Scenario) {
  if (!ball.settling || ball.resting) return;
  const cond = scenario?.conditions;
  if (realBallOn()) {
    // New ball: the real ball, in fixed small steps whatever the frame rate.
    const n = Math.max(1, Math.ceil(dt * 180 - 1e-9));
    for (let i = 0; i < n && !ball.resting; i++) coastBallReal(ball, cond, dt / n);
  } else {
  ball.vz -= G * dt;
  ball.z += ball.vz * dt;
  ball.pos.x += ball.vel.x * dt;
  ball.pos.y += ball.vel.y * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    // The surface is the surface after the whistle too. This used to use the
    // bare constants, so a ball pushed clear on a bog skipped away exactly as it
    // would in August.
    if (ball.vz < -MIN_BOUNCE_VZ) {
      ball.vz = -ball.vz * BOUNCE_VZ * (cond?.bounce ?? 1);
      const keep = cond?.skid ? skidKeep(BOUNCE_H, cond) : BOUNCE_H;
      ball.vel.x *= keep; ball.vel.y *= keep;
    } else ball.vz = 0;
  }
  if (ball.z <= 0.03 && ball.vz <= 0.01) {
    const s = Math.hypot(ball.vel.x, ball.vel.y);
    let drop = GROUND_FRICTION * (cond?.friction ?? 1) * dt;
    if (cond?.deadBelow) drop = grabDrop(drop, s, cond, dt);
    if (s <= drop) { ball.vel.x = 0; ball.vel.y = 0; ball.resting = true; }
    else { const f = (s - drop) / s; ball.vel.x *= f; ball.vel.y *= f; }
  }
  }

  // ── It stops at the edge of the situation ──
  //
  // A keeper's tip leaves at 9-16 m/s and rolling resistance is 1.9 m/s², so it
  // runs for the better part of forty metres. Measured: 74% of settling balls
  // were off the visible frame within two and a half seconds, some of them
  // seventeen metres past it, still rolling. The point of settling the ball was
  // that you SEE where it went — instead you watched it leave and then watched
  // an empty rectangle.
  //
  // There is no pitch outside the frame. stepBall already says so, and calls a
  // ball that leaves it "out"; the whistle has already gone here, so it simply
  // pulls up on the touchline and stays where you can see it.
  const vp = scenario?.viewport;
  if (vp) {
    const m = 0.6;   // the ball's own width in from the edge
    if (ball.pos.x < vp.x1 + m) { ball.pos.x = vp.x1 + m; ball.vel.x = 0; ball.vel.y *= 0.4; }
    else if (ball.pos.x > vp.x2 - m) { ball.pos.x = vp.x2 - m; ball.vel.x = 0; ball.vel.y *= 0.4; }
    if (ball.pos.y > vp.y2 - m) { ball.pos.y = vp.y2 - m; ball.vel.y = 0; ball.vel.x *= 0.4; }
    else if (ball.pos.y < vp.y1 + m) { ball.pos.y = vp.y1 + m; ball.vel.y = 0; ball.vel.x *= 0.4; }
  }
}

/**
 * Advance the ball one tick and return an Outcome if the play has resolved.
 *
 * The physics live in `stepBallRaw`, which reports where the ball ended up. This
 * reports what HAPPENED, which is not always the same sentence — a shot the
 * keeper turned onto the post and a defender then belted into row Z ends up
 * "out of play", and calling it that is technically true and completely useless.
 *
 * Four outcomes the engine declares were unreachable before this: `saved`,
 * `blocked`, `rebound` and `post`. All four had commentary written for them, and
 * three of them had sound and screen-shake wired up to fire and never fired
 * once in 11,700 simulated chances. The keeper made saves and they were reported
 * as the ball running out of play; the woodwork was hit and the highlight said
 * the move had been scrambled clear; every rebound finish was filed as an
 * ordinary goal.
 */
export function stepBall(ball: Ball, scenario: Scenario, rng: () => number, dt: number): Outcome | null {
  // Read BEFORE the tick: the touch that ends a move happens on an earlier tick
  // than the outcome it causes, and the tick that reports "out" may itself have
  // set lastTouch to the defender who put it there.
  const touchedLast = ball.lastTouch;
  const res = stepBallRaw(ball, scenario, rng, dt);
  if (res === null) return null;

  // A finish from a second phase is a rebound, whoever struck it. `deflected`
  // is sticky precisely so that a fresh strike does not erase where the chance
  // came from — the old test read `ball.loose`, which every re-strike clears
  // before the ball reaches the line, so it could never be true here.
  if (res === "goal" && ball.deflected) return "rebound";

  // The move died after a save or off the woodwork, and nobody in your shirt
  // touched it in between. Name it for the thing that stopped it.
  if (res === "short" || res === "out" || res === "tackled" || res === "wide") {
    if (touchedLast === "keeper") return "saved";
    if (touchedLast === "frame") return "post";
  }
  return res;
}

/**
 * One step of the Old ball (before 11 Oct 2026), moved here unchanged from
 * stepBallRaw so the Old and New balls can be measured side by side
 * (tests/star/ballPhysics.mts). The New ball is integrateBallReal (ballPhysics.ts).
 */
export function integrateBallOld(ball: Ball, cond: Scenario["conditions"], dt: number): boolean {
  // --- Curl (lateral bend perpendicular to travel) ---
  const speed0 = Math.hypot(ball.vel.x, ball.vel.y);
  if (speed0 > 0.01 && Math.abs(ball.spin) > 0.0001) {
    // positive spin curves LEFT of travel (struck right side of ball)
    const ax = ball.spin * CURL_K * ball.vel.y;
    const ay = ball.spin * CURL_K * -ball.vel.x;
    ball.vel.x += ax * dt;
    ball.vel.y += ay * dt;
  }

  // --- Air drag while airborne, and the wind ---
  if (ball.z > 0.02) {
    const k = Math.max(0, 1 - AIR_DRAG * (cond?.drag ?? 1) * dt);
    ball.vel.x *= k;
    ball.vel.y *= k;
    // Wind only touches a ball that is off the ground, which is why a driven
    // shot is unaffected and a chip is at its mercy.
    if (cond?.wind) ball.vel.x += cond.wind * dt;
    if (cond?.windV) applyWind(ball, cond, dt, false);
  }

  // --- Gravity / height ---
  ball.vz -= G * dt;
  ball.z += ball.vz * dt;

  // --- Move on the plane ---
  ball.pos.x += ball.vel.x * dt;
  ball.pos.y += ball.vel.y * dt;

  // --- Bounce / roll ---
  let bouncedThisStep = false;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -MIN_BOUNCE_VZ) {
      const top = clamp(ball.topspin ?? 0, -1, 1);
      // Topspin flattens the bounce and runs on; backspin sits up and checks.
      // A wet pitch skids and a heavy one deadens, both through this one number.
      ball.vz = -ball.vz * BOUNCE_VZ * (cond?.bounce ?? 1) * (1 - top * BOUNCE_TOPSPIN_VZ);
      let keep = BOUNCE_H * (1 + top * BOUNCE_TOPSPIN_H);
      if (cond?.skid) keep = skidKeep(keep, cond);
      ball.vel.x *= keep;
      ball.vel.y *= keep;

      // Sidespin bites on the turf and turns the ball a little off straight —
      // small enough to stay readable, big enough that a curler visibly keeps
      // working after it lands.
      if (Math.abs(ball.spin) > 0.0001) {
        const sp = Math.hypot(ball.vel.x, ball.vel.y);
        if (sp > 0.01) {
          const a = ball.spin * BOUNCE_SIDESPIN_TURN;
          const cos = Math.cos(a), sin = Math.sin(a);
          const vx = ball.vel.x, vy = ball.vel.y;
          ball.vel.x = vx * cos - vy * sin;
          ball.vel.y = vx * sin + vy * cos;
        }
      }
      // Curl survives the bounce rather than being wiped by it.
      ball.spin *= BOUNCE_SPIN_KEEP;
      bouncedThisStep = true;
    } else {
      ball.vz = 0;
    }
  }
  // Rolling resistance, and ONLY while genuinely rolling. Applying it on the
  // same step as a bounce charged a skipping ball twice and was part of why it
  // pulled up so sharply.
  if (ball.z <= 0.03 && !bouncedThisStep && ball.vz <= 0.01) {
    const s = Math.hypot(ball.vel.x, ball.vel.y);
    let drop = GROUND_FRICTION * (cond?.friction ?? 1) * dt;
    if (cond?.deadBelow) drop = grabDrop(drop, s, cond, dt);
    if (s <= drop) {
      ball.vel.x = 0;
      ball.vel.y = 0;
      ball.resting = true;
    } else {
      const f = (s - drop) / s;
      ball.vel.x *= f;
      ball.vel.y *= f;
    }
  }
  return bouncedThisStep;
}

/**
 * Hitboxes (New): how much of the header bonus a DEFENDER gets when he goes up
 * for a cross. The bonus is for your men attacking a ball played to them;
 * measured with the full bonus for defenders too, they cut out 20.2% of
 * byline crosses (15.1% before) — crosses got worse, which Leo ruled out.
 */
const DEF_HEADER_SHARE = 0;

/** Hitboxes (New): a ball this slow (m/s) he steps to and meets at full reach… */
const SLOW_BALL_FULL = 10;
/** Hitboxes (New): a ball rising over a team-mate's head this fast (m/s) is a shot over him;
 *  slower, it is a lofted ball to him (a 0.55-power pass reaches him at 2.1 m, 14.7 m/s). */
const SHOT_OVER_SPEED = 18;
/** …and one this quick goes past his shape (narrow at the head). */
const SLOW_BALL_SHAPED = 16;

/** Hitboxes (New): no team-mate can take a ball above this, however he jumps. */
const HITBOX_MAX_Z = 3.4;

/**
 * Hitboxes (New): is this ball in the air meant for another team-mate? It is
 * when it drops to head height (on its way down, worked out from where it is
 * now) clearly nearer one of the others — a chip over a man's head to the
 * runner behind him is not his to take. Only for a ball above his chest: a
 * low ball running through to him is his, as ever.
 *
 * The first bounce (ball.landAt) was tried first and was wrong for crosses:
 * a cross carries on past the man it is for, so it "belonged" to whoever
 * stood further on — byline crosses reached their man 81.6% (84.9% before).
 */
function meantForOtherMate(ball: Ball, p: Vec2, mates: { pos: Vec2 }[]): boolean {
  if (ball.z < MEANT_MIN_Z) return false;
  const drop = dropPoint(ball);
  if (!drop) return false;
  const mine = Math.hypot(p.x - drop.x, p.y - drop.y);
  return mates.some((m) => m.pos !== p && Math.hypot(m.pos.x - drop.x, m.pos.y - drop.y) + 1.5 < mine);
}
const MEANT_MIN_Z = 1.2;
const DROP_Z = 2.0;

/** Where an airborne ball comes down through head height (no drag, no curl). */
function dropPoint(ball: Ball): Vec2 | null {
  // z(t) = z + vz t − ½ g t² = DROP_Z, the later root (on the way down).
  const a = 0.5 * G, b = -ball.vz, c = DROP_Z - ball.z;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;   // never gets that low (it is never above it) — n/a
  const t = Math.max(0, (-b + Math.sqrt(disc)) / (2 * a));
  return { x: ball.pos.x + ball.vel.x * t, y: ball.pos.y + ball.vel.y * t };
}

/**
 * Hitboxes (New): every body's jump for this tick. A defender goes up for a
 * dropping ball in the air that he could only reach by jumping (never for a
 * shot — he blocks those standing); a team-mate goes up for a ball played to
 * him. The free-kick wall keeps its own jump (stepDefenders). The jump is
 * physical: the feet height here is the height the contact tests read, and
 * CanvasMatch draws each man at it.
 */
function stepHitboxJumps(scenario: Scenario, ball: Ball, dt: number, bodyOnly: boolean): void {
  const hb = hitboxDials();
  const live = !ball.resting && !ball.inNet && ball.z > 0.5;
  for (const d of scenario.defenders) {
    if (d.baseRole === "hold" && scenario.kind === "free_kick") continue;
    stepJump(d, dt);
    if (!live || bodyOnly || (d.z ?? 0) > 0 || (d.vz ?? 0) > 0) continue;
    const lowR = DEF_BLOCK_R * defenderReachMultiplier(d.who?.defending ?? d.who?.overall);
    // A slow ball he can step under: his full reach (as in the contact test below).
    const quick = clamp((Math.hypot(ball.vel.x, ball.vel.y) - SLOW_BALL_FULL) / (SLOW_BALL_SHAPED - SLOW_BALL_FULL), 0, 1);
    const reach = lowR * hb.reachLow * (1 - quick) + bodyReach(lowR, hb.standHeight, 0) * quick + hb.headerBonus * DEF_HEADER_SHARE;
    // He reads a ball that will be coming DOWN on him; one still rising as it
    // passes (a chip from close range) goes over before he can time a jump.
    const t = Math.max(0, (Math.hypot(d.x - ball.pos.x, d.y - ball.pos.y)) / Math.max(1, Math.hypot(ball.vel.x, ball.vel.y)));
    if (ball.vz - G * t >= 0) continue;
    if (wantsJump(ball, d, reach, hb.headerBonus * DEF_HEADER_SHARE)) startJump(d);
  }
  const mates: { pos: Vec2; j: JumpState }[] = [];
  for (const r of [...(scenario.runner ? [scenario.runner] : []), ...scenario.secondaryRunners]) {
    r.jump ??= {};
    mates.push({ pos: r.pos, j: r.jump });
  }
  if (goalInView(scenario.kind) && !scenario.follower.shot) {
    scenario.follower.jump ??= {};
    mates.push({ pos: { x: scenario.follower.x, y: scenario.follower.y }, j: scenario.follower.jump });
  }
  for (const m of mates) {
    stepJump(m.j, dt);
    if (!live || bodyOnly || scenario.receiverDone || (m.j.z ?? 0) > 0 || (m.j.vz ?? 0) > 0) continue;
    if (meantForOtherMate(ball, m.pos, mates)) continue;
    if (wantsJump(ball, m.pos, PASS_CONTROL_R, hb.headerBonus)) startJump(m.j);
  }
}

/** One body's hitbox, for the test screens' "Show hitboxes" drawing. */
export interface HitboxShape {
  x: number; y: number;
  side: "def" | "mate" | "keeper";
  /** Feet height (m) — above 0 while he is in the air. */
  foot: number;
  /** His outline: reach (m, along the ground) at each height (m), bottom to top. */
  rings: { z: number; r: number }[];
  /** A team-mate's reach for a ball played TO him, and how high that goes. */
  control?: { r: number; top: number };
}

/**
 * Every body's hitbox as the engine tests it right now (New or Old, whichever
 * is on): defenders for a pass (the wider of the two reaches), team-mates for
 * a shot going over them, plus the reach for a ball played to them.
 */
export function hitboxShapes(scenario: Scenario): HitboxShape[] {
  const out: HitboxShape[] = [];
  const on = hitboxesOn();
  const hb = hitboxDials();
  const prof = (lowR: number, foot: number) => {
    const zs = [0, 0.5, 0.9, 1.3, 1.6, hb.standHeight, hb.standHeight + BALL_R - 0.005];
    return zs.map((z) => ({ z: foot + z, r: bodyReach(lowR, foot + z, foot) }));
  };
  for (const d of scenario.defenders) {
    const foot = d.z ?? 0;
    const lowR = DEF_BLOCK_R * defenderReachMultiplier(d.who?.defending ?? d.who?.overall);
    const wall = d.baseRole === "hold" && scenario.kind === "free_kick";
    const top = wall ? Math.min(foot + DEF_BLOCK_H, WALL_TOP) : foot + DEF_BLOCK_H;
    out.push({
      x: d.x, y: d.y, side: "def", foot,
      rings: on && !wall ? prof(lowR, foot) : [{ z: foot, r: lowR }, { z: top, r: lowR }],
    });
  }
  const mates: { x: number; y: number; foot: number }[] = [
    ...(scenario.runner ? [scenario.runner] : []), ...scenario.secondaryRunners,
  ].map((r) => ({ x: r.pos.x, y: r.pos.y, foot: r.jump?.z ?? 0 }));
  if (goalInView(scenario.kind) && !scenario.follower.shot) mates.push({ x: scenario.follower.x, y: scenario.follower.y, foot: scenario.follower.jump?.z ?? 0 });
  for (const m of mates) {
    out.push({
      x: m.x, y: m.y, side: "mate", foot: m.foot,
      rings: on ? prof(BODY_R, m.foot) : [{ z: 0, r: BODY_R }, { z: 2.6, r: BODY_R }],
      control: { r: PASS_CONTROL_R, top: on ? headTop(m.foot) + hb.headerBonus : 2.6 },
    });
  }
  const k = scenario.keeper;
  if (goalInView(scenario.kind)) {
    out.push({ x: k.x, y: k.y, side: "keeper", foot: 0, rings: [{ z: 0, r: KEEPER_BODY_R }, { z: KEEPER_VREACH, r: KEEPER_BODY_R }] });
  }
  return out;
}

/**
 * Hitboxes (New): a jump still in the air after the move is over lands (the
 * result screen keeps calling this, as it does stepKeeper). Starts none.
 */
export function settleJumps(scenario: Scenario, dt: number): void {
  for (const d of scenario.defenders) if (!(d.baseRole === "hold" && scenario.kind === "free_kick")) stepJump(d, dt);
  for (const r of [...(scenario.runner ? [scenario.runner] : []), ...scenario.secondaryRunners]) if (r.jump) stepJump(r.jump, dt);
  if (scenario.follower.jump) stepJump(scenario.follower.jump, dt);
}

/**
 * REAL GOALS (test page only): where this ball would cross the goal line if
 * nobody touched it — the same integrator the step uses, on a copy. Null: it
 * never gets there (stops, or flies back). Pure on the real ball.
 */
export function realLaneCross(ball: Ball, scenario: Scenario): { x: number; z: number } | null {
  const b: Ball = { ...ball, pos: { ...ball.pos }, vel: { ...ball.vel } };
  const real = realBallOn();
  const h = 1 / 180;
  for (let i = 0; i < 180 * 5; i++) {
    const px = b.pos.x, py = b.pos.y, pz = b.z;
    if (real) integrateBallReal(b, scenario.conditions, h); else integrateBallOld(b, scenario.conditions, h);
    if (py > 0 && b.pos.y <= 0) {
      const f = py / (py - b.pos.y || 1);
      return { x: px + (b.pos.x - px) * f, z: pz + (b.z - pz) * f };
    }
    if (b.resting || b.vel.y > 0.5) return null;
  }
  return null;
}

/** Is this strike in the real goal's lane (Scenario.realLane)? Inside the posts and under the bar with room for the ball. */
export function inRealLane(ball: Ball, scenario: Scenario): boolean {
  const lane = scenario.realLane;
  // Your own clean strike (a ball you aimed through a team-mate's feet still counts: on the real line it is a shot).
  if (!lane || ball.lastTouch !== "attack" || ball.loose || ball.receiverControlT > 0) return false;
  const c = realLaneCross(ball, scenario);
  if (!c) return false;
  const room = BALL_R + 0.06;
  if (c.x < scenario.goal.x1 + room || c.x > scenario.goal.x2 - room || c.z > scenario.crossbar - room) return false;
  if (lane.r !== undefined) return Math.hypot(c.x - lane.x, (c.z - lane.z) * (lane.hw ?? 1)) <= lane.r;
  return Math.abs(c.x - lane.x) <= lane.tolX && Math.abs(c.z - lane.z) <= lane.tolZ;
}

/** The lane is open while the ball is still your clean strike (nobody, not even the frame, has touched it). */
const laneOpen = (ball: Ball) => ball.realLane === true && ball.lastTouch === "attack" && !ball.loose;

function stepBallRaw(ball: Ball, scenario: Scenario, rng: () => number, dt: number): Outcome | null {
  // Animation clock only (BallAction.t). Read by nothing else.
  ball.clock = (ball.clock ?? 0) + dt;
  // Real Goals test page only: decided once, on the strike's first step.
  if (scenario.realLane && ball.realLane === undefined) {
    ball.realLane = inRealLane(ball, scenario);
    // On the real line it is a shot at goal, whoever it passes.
    if (ball.realLane) { ball.shot = true; ball.youStruckAtGoal = true; }
  }
  // An offside offence was committed on a previous tick (the poacher playing a
  // ball he was flagged for). The move is dead.
  if (scenario.offsideAgainst) return "offside";

  // A teammate is controlling a pass they've just received — hold the ball, then
  // strike it. Unless he was told to do something else with it: see relayTargetFor.
  if (ball.receiverControlT > 0) {
    // Team-mate shots (Oct 13): a man in space carries it on toward goal first.
    if (ball.carryT && stepMateCarry(ball, scenario, dt)) return null;
    ball.receiverControlT = Math.max(0, ball.receiverControlT - dt);
    if (ball.receiverControlT <= 0) {
      const relay = relayTargetFor(scenario);
      if (!playRelay(ball, scenario, relay, !relay && relayFollowerTargetFor(scenario), rng)) launchReceiverShot(ball, scenario, rng);
    } else {
      // A good passer plays it before the man he was told to find runs offside.
      const relay = relayTargetFor(scenario);
      if (relay && relayShouldGoNow(scenario, relay, ball.pos, passerQuality(scenario))) {
        ball.receiverControlT = 0;
        playRelay(ball, scenario, relay, false, rng);
      }
    }
    return null;
  }

  // A ball that has stopped does NOT end the move. It sits on the grass and
  // everybody walks to it (see stepReactions); whoever gets there settles it —
  // a team-mate collects, a defender clears. The timer below is only a backstop
  // for a ball that has somehow ended up somewhere nobody can reach.
  if (ball.resting) ball.restT = (ball.restT ?? 0) + dt;

  const prevY = ball.pos.y;
  const prevX = ball.pos.x;
  const prevZ = ball.z;
  if (ball.contactCd > 0) ball.contactCd = Math.max(0, ball.contactCd - dt);

  // Ball physics New | Old (lib/star/ballPhysics.ts, Settings → Gameplay).
  // Old is the block below, byte for byte as it was.
  const bouncedThisStep = realBallOn()
    ? integrateBallReal(ball, scenario.conditions, dt)
    : integrateBallOld(ball, scenario.conditions, dt);

  const speed = Math.hypot(ball.vel.x, ball.vel.y);

  // --- A clean boot reaches the body that was in its way (New clearances) ---
  if (ball.clearHitAt) {
    const h = ball.clearHitAt;
    const dx = h.x - ball.pos.x, dy = h.y - ball.pos.y;
    // Reached it, or gone past it this tick.
    if (Math.hypot(dx, dy) < 0.6 || dx * ball.vel.x + dy * ball.vel.y <= 0) {
      ball.pos = { x: h.x, y: h.y };
      deflectClearance(ball, rng, scenario);
    }
    return null;
  }

  // Hitboxes (New): bodies jump for a ball in the air — a real jump, the
  // height the contact tests below read and the picture draws.
  if (hitboxesOn()) stepHitboxJumps(scenario, ball, dt, ball.shot === true || headedForGoal(ball, scenario));

  // --- A defender gets to it ---
  //
  // Blocking a shot, cutting out a pass, or simply arriving at a loose ball
  // first: possession is gone either way, and he boots it clear. He reaches from
  // his feet to head height, raised by however far off the ground he is — only a
  // free-kick wall ever leaves the turf.
  //
  // This replaced a damped deflection that left the ball live, which turned
  // every block into a scramble the attack usually still won.
  // (Real Goals test page: nobody blocks a strike on the real goal's line.)
  if (ball.contactCd <= 0 && !laneOpen(ball)) {
    // v0.15 item 14: a SHOT is blocked by his body, not a metre round it (see
    // BODY_BLOCK_R). A pass is still cut out exactly as today — measured: with
    // the body reach on passes too, an under-hit pass got through 99% of the
    // time (tests/star/support.mts wants under 70%).
    const bodyOnly = ball.shot === true || headedForGoal(ball, scenario);
    const shaped = hitboxesOn();
    for (const d of scenario.defenders) {
      const foot = d.z ?? 0;
      let reach: number;
      if (shaped && !(d.baseRole === "hold" && scenario.kind === "free_kick")) {
        // Hitboxes (New): the shape of a man, not a cylinder — see
        // lib/star/hitbox.ts. A shot: his body plus a stretch (block bonus).
        // A pass or cross in the air: he goes up for it (header bonus).
        const hb = hitboxDials();
        const lowR = (bodyOnly
          ? (speed > 12 ? BODY_BLOCK_R : BODY_BLOCK_SLOW_R)
          : (speed > 12 ? DEF_BLOCK_R : CONTROL_R)) * defenderReachMultiplier(d.who?.defending ?? d.who?.overall);
        // …a ball coming down on him (a cross, a long ball). One still rising
        // past him (a chip from close in) he can only meet standing.
        const aerial = !bodyOnly && ball.z > hb.standHeight * 0.7 && ball.vz < 0;
        const extraUp = aerial ? hb.headerBonus * DEF_HEADER_SHARE : 0;
        if (ball.z < foot - BALL_R || ball.z > headTop(foot) + extraUp) continue;
        // A slow ball he can step under and meet with whatever he likes, so
        // it keeps his full reach up to his head; the shape (narrow at the
        // head) is for a ball going past him quicker than he can move. Without
        // this an under-hit pass sailed past at chest height 87% of the time
        // (tests/star/support.mts wants under 70%).
        const shapedR = bodyReach(lowR, Math.min(ball.z, headTop(foot) - 0.01), foot);
        const quick = clamp((speed - SLOW_BALL_FULL) / (SLOW_BALL_SHAPED - SLOW_BALL_FULL), 0, 1);
        reach = (bodyOnly ? shapedR : lowR * hb.reachLow * (1 - quick) + shapedR * quick)
          // The block bonus is a leg or body thrown at it: full up to his chest, gone by his head.
          + (bodyOnly ? hb.blockBonus * clamp((hb.standHeight - (ball.z - foot)) / (hb.standHeight * 0.3), 0, 1) : extraUp);
      } else {
        const top = d.baseRole === "hold"
          ? Math.min(foot + DEF_BLOCK_H, WALL_TOP)
          : foot + DEF_BLOCK_H;
        if (ball.z < foot || ball.z > top) continue;
        // Right on top of a ball travelling at pace; merely near a slow one.
        reach = (bodyOnly
          ? (speed > 12 ? BODY_BLOCK_R : BODY_BLOCK_SLOW_R)
          : (speed > 12 ? DEF_BLOCK_R : CONTROL_R)) * defenderReachMultiplier(d.who?.defending ?? d.who?.overall);
      }
      if (Math.hypot(d.x - ball.pos.x, d.y - ball.pos.y) < reach) {
        // A defender in the way of a ball going in has BLOCKED it; a defender
        // in the way of anything else has cut it out. Both cost you the ball and
        // always did — but the game reported them identically, so a shot charged
        // down on the line and a pass read and intercepted in midfield produced
        // the same three words. It is the same distinction the commentary has
        // always drawn and never been given the outcome to draw it with.
        const wasGoingIn = headedForGoal(ball, scenario);
        const act = {
          kind: (wasGoingIn ? "block" : "clearance") as "block" | "clearance",
          actor: `def${scenario.defenders.indexOf(d)}`,
          mode: (ball.z > 1.4 ? "header" : "ground") as BallActionMode,
        };
        // New clearances: not every one is clean. A miscue or a boot off a
        // body leaves the ball live and loose — the chance goes on — but only
        // once a chance (ClearanceRules.secondBalls); after that he gets it
        // away cleanly. Off (Old, every test): exactly as before.
        const R = clearanceRules;
        const live = R.miscues && (scenario.secondBalls ?? 0) < R.secondBalls;
        if (live && rng() < miscueChance(d.who?.defending ?? d.who?.overall)) {
          miscueBall(ball, rng, scenario, act);
          scenario.secondBalls = (scenario.secondBalls ?? 0) + 1;
          ball.contactCd = 0.35;
          return null;
        }
        clearBall(ball, rng, scenario, act);
        ball.contactCd = 0.4;
        if (live) {
          const hit = clearanceBodyHit(ball, scenario, d);
          if (hit) {
            ball.clearHitAt = hit;
            scenario.secondBalls = (scenario.secondBalls ?? 0) + 1;
            return null;
          }
        }
        return wasGoingIn ? "blocked" : "tackled";
      }
    }
  }

  // --- The 50-50 on a loose ball ---
  //
  // A deflection, a parry or a header lost in the air used to just roll until it
  // stopped and the chance fizzled out as "scrambled clear". A loose ball
  // belongs to nobody, so it is now genuinely contested: whoever is closest when
  // it slows down has it. Your poacher already races for these in the box; this
  // is the other half of that race, and it is why leaving a rebound rolling in
  // front of a defender costs you the ball.
  // Same reasoning as the poacher's own gate above (1.6 → raised here too,
  // 1.4 → 2.3): a parry can keep a loose ball above head height through
  // most of its bounce, which used to make it uncontestable by either side
  // for that whole time.
  if (ball.loose && !ball.inNet && ball.contactCd <= 0 && ball.z < 2.3 && speed < LOOSE_CONTEST_SPEED && ball.pos.y > 0.2) {
    let dDef = Infinity;
    for (const d of scenario.defenders) {
      dDef = Math.min(dDef, Math.hypot(d.x - ball.pos.x, d.y - ball.pos.y));
    }
    if (dDef < LOOSE_WIN_R) {
      let dAtk = Math.hypot(scenario.player.x - ball.pos.x, scenario.player.y - ball.pos.y);
      if (scenario.follower.active && !scenario.follower.shot) {
        dAtk = Math.min(dAtk, Math.hypot(scenario.follower.x - ball.pos.x, scenario.follower.y - ball.pos.y));
      }
      for (const r of [...(scenario.runner ? [scenario.runner] : []), ...scenario.secondaryRunners]) {
        dAtk = Math.min(dAtk, Math.hypot(r.pos.x - ball.pos.x, r.pos.y - ball.pos.y));
      }
      if (dDef < dAtk) {
        ball.owner = "opponent";
        ball.lastTouch = "defence";
        const by = nearestDefenderActor(scenario, ball.pos);
        // New clearances: he wins the second ball and gets rid of it — a clean
        // boot, flown off the picture like any other (no random numbers drawn
        // beyond clearBall's own, and only in New).
        if (clearanceRules.miscues) {
          clearBall(ball, rng, scenario, by ? { kind: "clearance", actor: by, mode: ball.z > 1.4 ? "header" : "ground" } : undefined);
          ball.contactCd = 0.4;
          return "short";
        }
        if (by) logBallAction(ball, { kind: "clearance", actor: by, mode: ball.z > 1.4 ? "header" : "ground", at: { x: ball.pos.x, y: ball.pos.y, z: ball.z } });
        ball.settling = true;   // let the last metre of it be seen
        // Losing a 50-50 on a ball that is already loose is not a tackle and
        // never was one — nobody took anything off you. It is the scramble
        // going the other way, and the outcome that reads "Scrambled clear" is
        // the one that describes it. Calling it DISPOSSESSED put the blame for
        // a keeper's parry on your last touch.
        return "short";
      }
    }
  }

  // --- Keeper body contact (a ball that physically runs into him) ---
  // NOT the shot-stopping test. That happens at the goal plane below, where the
  // ball's crossing point is compared against where he actually is. This is only
  // for a ball rolling or dribbled into the keeper himself — a smother — so it
  // uses his real body width and nothing else.
  const k = scenario.keeper;
  if (!k.done && ball.contactCd <= 0 && ball.z < KEEPER_VREACH && ball.pos.y > 0.1 && !laneOpen(ball)) {
    const dist = Math.hypot(k.x - ball.pos.x, k.y - ball.pos.y);
    if (dist < KEEPER_BODY_R) {
      // One dive (v0.15 item 3) — see THE KEEPER'S OWN LINE below: a keeper
      // committed to a side is not sent back after the ball he has blocked.
      const oneDive = !!k.committedDir;
      const diveTo = k.targetX;
      const res = resolveKeeper(ball, scenario, dist, KEEPER_BODY_R, speed, rng);
      if (oneDive) k.targetX = res === "caught" ? k.x : diveTo;
      // A ball he holds stays in his hands: he does not then slide off
      // toward wherever he had been scrambling (see the note below).
      else if (res === "caught") k.targetX = k.x;
      if (res) return res; // a genuine catch — a push-away, tipped or parried, returns null and stays live
      // parried — ball is loose, keep simulating this tick
    }
  }

  // --- KEEPER PRO: he has come for it (a cross, a through ball) ---
  if (scenario.keeperPro && k.claim && !laneOpen(ball)) {
    const c = keeperClaimTouch(ball, scenario);
    if (c !== undefined) return c;
  }

  // --- Pass reception, tested against the RUNNER's live position ---
  // Swept along the ball's path so a fast pass can't tunnel past the player it
  // was aimed at. This is what stops a pass visually going straight through a
  // team-mate: the man and the reception test are now the same object.
  // ── …and not on the same tick somebody struck it ──
  //
  // Every other contact test in this function respects contactCd; reception did
  // not, and it is the one place it mattered most. A team-mate who shoots is
  // standing ON the ball he has just hit, so on the very next frame he was
  // inside his own two-metre control radius and collected it again — then
  // shot, then collected, then shot. A move either had no team-mate shot at all
  // or ran to the cap: 306 of 1200, and never one, two or three of them.
  if (!scenario.receiverDone && ball.z < (hitboxesOn() ? HITBOX_MAX_Z : 2.6) && ball.contactCd <= 0 && !laneOpen(ball)) {
    // Was this played TO him, or has he run it down? It changes what he does
    // with it when he gets there.
    const scrambled = ball.loose || ball.resting || speed < DEAD_BALL_SPEED;
    // ── Everybody in a blue shirt, including the man in the box ──
    //
    // He was drawn like a team-mate, stood where a team-mate stands and was the
    // obvious ball in half the chances in the game — and he was not on this
    // list, so a pass hit straight at his feet went through him and rolled away.
    // "I passed it into his feet and he let it run by": he was not allowed to
    // want it. His only job used to be poking in a loose ball in the six-yard
    // box, which is a poacher's job, not a whole player's.
    const poacher: Runner = {
      pos: { x: scenario.follower.x, y: scenario.follower.y },
      to: { x: scenario.follower.x, y: scenario.follower.y },
      // "support", so he steps out of the way of a ball that is going in — the
      // same protection every other team-mate gets. He is on the line-of-the-
      // ball check in isDriveAtGoal too, so a ball aimed AT him is still read as
      // a pass and he takes it.
      speed: RUNNER_SPEED, moving: false, role: "support",
      offside: scenario.follower.offside,
      // He is somebody too. A tap-in off a parry is still a goal for the man
      // who put it away.
      who: scenario.follower.who,
      // His jump (Hitboxes New) — read only.
      jump: scenario.follower.jump,
    };
    const candidates: Runner[] = scenario.runner
      ? [scenario.runner, ...scenario.secondaryRunners]
      : [...scenario.secondaryRunners];
    if (goalInView(scenario.kind) && !scenario.follower.shot) candidates.push(poacher);
    // A support player will not put his foot on a ball that is going in. He
    // steps out of the way of it, which is the only reason it is safe to have
    // team-mates standing in front of goal at all.
    // …but only while it is still going somewhere. Once a shot has died on the
    // grass there is nothing left to steal, and somebody has to be able to pick
    // it up or the move never ends.
    const ballIsDead = ball.resting || (speed < DEAD_BALL_SPEED && ball.z < 0.4);
    // ── A shot that has died is not a shot anybody steps out of the way of ──
    //
    // The rule below lets a support player ignore a ball that is going in, so
    // your own man cannot intercept your own shot. It used to hold for as long
    // as the ball was off the ground AT ALL, so a shot that had looped up and
    // slowed to walking pace was still "going in" — and a team-mate standing
    // over it would let it roll past him. Reported by the loose-ball check in
    // tests/star/support once shooting chances started having team-mates in
    // them at all: one ball in 1,200 abandoned with a man six metres away.
    //
    // Height is not what makes it a shot; pace is.
    const shotAtGoal = ball.shot === true && !ball.resting && speed >= DEAD_BALL_SPEED;
    for (const r of candidates) {
      // ── He already had his touch, and gave it away ──
      //
      // A distance/timing margin alone cannot protect a relay: the man who
      // just played it is not standing still waiting to be outrun by the
      // ball — the same generic support-positioning that puts him
      // somewhere useful in the first place keeps drawing him back TOWARD
      // the ball as it moves, which can close the gap faster than any sane
      // immunity window survives. Reported directly: "they try to pass to
      // the player I selected then they INSTANTLY take the ball back and
      // shoot" — confirmed by measurement, not just distance: the passer's
      // own position was found tracking the ball's almost exactly, frame
      // for frame, after a relay. `scenario.receivedBy` still holds him at
      // this point in the loop (only reassigned below, on an ACTUAL new
      // match) — the one clean, movement-proof way to know who he is.
      if (scenario.relayed && r === scenario.receivedBy) continue;
      const tgt = r.pos;
      let swept = Math.hypot(tgt.x - ball.pos.x, tgt.y - ball.pos.y);
      const segX = ball.pos.x - prevX, segY = ball.pos.y - prevY;
      const segLen2 = segX * segX + segY * segY;
      if (segLen2 > 0.01) {
        const t = clamp(((tgt.x - prevX) * segX + (tgt.y - prevY) * segY) / segLen2, 0, 1);
        const closestX = prevX + segX * t, closestY = prevY + segY * t;
        swept = Math.min(swept, Math.hypot(tgt.x - closestX, tgt.y - closestY));
      }
      // A support player steps out of the way of a ball that is going in — but
      // only out of the way. He does not become intangible: a ball that would
      // pass through his body is a ball he has, whatever it was aimed at. "If
      // the ball goes anywhere within my player, he should have the ball."
      // v0.15 item 13: the man a chance was built around steps out of a real
      // shot too — it was not played to him, or it would not be a shot.
      if (hitboxesOn()) {
        // Hitboxes (New), lib/star/hitbox.ts. A shot over him, or a ball in
        // the air played to somebody else, only touches him if it hits his
        // body (shaped like a man: nothing above his head unless he jumped).
        // A ball played to HIM he goes for: same 2 m as ever, up to the top
        // of his jump plus the header bonus.
        const foot = r.jump?.z ?? 0;
        if (shotAtGoal || (meantForOtherMate(ball, r.pos, candidates))) {
          if (swept > bodyReach(BODY_R, ball.z, foot)) continue;
        } else if (ball.z > headTop(foot) + hitboxDials().headerBonus) continue;
      } else if (shotAtGoal && swept > BODY_R) continue;

      if (swept < PASS_CONTROL_R) {
        // Position plus involvement. He was beyond the second-last opponent
        // when the ball was played and he has now played it.
        if (offsideOffence(scenario, r.offside)) return "offside";
        scenario.receiverDone = true;
        scenario.receiverReached = true;
        // Whoever it reached is who is about to shoot. Rolled at kick-off it
        // could only ever be a role, because until the ball is played there is
        // no telling which of the men in front of you it finds.
        if (scenario.receiver && r.who) {
          scenario.receiver.who = r.who;
          // …and now that it is a real man rather than a role, his finishing
          // is who he is, not the fresh dice roll rollReceiver() gave him at
          // kick-off — reported as "how are you calculating a player's
          // finishing?" and the honest answer was: not off the player at
          // all, off a role-shaped random number. His real `shooting` is
          // now the first choice — a genuine finishing stat, not a proxy
          // for it — falling back to `overall` for a man the database has
          // no six-stat wheel for yet. Still noisy — the same real player
          // has good days and bad ones — but centred on who he actually is.
          const finishing = r.who.shooting ?? r.who.overall;
          if (finishing !== undefined) {
            scenario.receiver.skill = clamp(finishing + gaussian(rng) * 6, 0, 100);
          }
        }
        scenario.receivedAt = { x: tgt.x, y: tgt.y };
        // Which of them it actually reached — a man cannot be told to lay it
        // off to himself, and this is the only way to know that.
        scenario.receivedBy = r;
        // Animation record only (see BallAction): he takes it.
        logBallAction(ball, {
          kind: "touch", actor: runnerActor(scenario, r),
          mode: ball.z > 1.3 ? "header" : ball.z > 0.4 ? "volley" : "ground",
          at: { x: tgt.x, y: tgt.y, z: ball.z },
        });
        // He has the ball; he is no longer running to orders.
        r.commandedTo = undefined;
        r.heldAt = undefined;
        // The ball is somewhere else now, and the keeper has the beat before it
        // is struck to do something about it. See Keeper.adjusting.
        if (goalInView(scenario.kind) && !scenario.keeper.done) {
          const gcx = (scenario.goal.x1 + scenario.goal.x2) / 2;
          scenario.keeper.targetX = clamp(gcx + (tgt.x - gcx) * KEEPER_SHADE, POST_L - 0.6, POST_R + 0.6);
          scenario.keeper.adjusting = true;
        }
        r.moving = false;
        ball.lastTouch = "attack";
        // How difficult was that ball? Forward + long = harder, and a harder ball
        // won back is likelier to come straight back to you.
        const passLen = Math.hypot(tgt.x - scenario.ball.x, tgt.y - scenario.ball.y);
        const forward = scenario.ball.y - tgt.y;
        scenario.passDifficulty = clamp(forward / 25 + passLen / 45, 0, 1);
        // …and whether it was the brave one. Full marks for the furthest forward
        // man in the picture, nothing for a ball that went sideways or back —
        // and nothing at all if he was eight metres short of the man who was on.
        scenario.passAmbition = forward > 2 && scenario.forwardMostY !== undefined
          ? clamp(1 - (tgt.y - scenario.forwardMostY) / 8, 0, 1)
          : 0;

        // ── No offside ──
        //
        // It is switched off, deliberately and completely. A scenario carries
        // one or two defenders rather than a back four, so there is no real
        // offside line to judge anything against — the flag went up on men who
        // were plainly onside and stayed down on men who were plainly not, and
        // a rule that fires at random is worse than no rule. `offsideRisk` is
        // computed and ignored; when there is a defensive line worth the name,
        // this is where it goes back in.

        // ── If he has it and there is a goal, he shoots — unless he was told
        // to lay it off instead, which always wins ──
        //
        // The cap is a runaway guard and nothing more. It used to be two, which
        // is not a runaway — it is a normal goalmouth scramble, and it bit
        // often: your shot, parried, collected, shot, parried, collected, shot,
        // parried, collected, and then a team-mate stood on the ball six yards
        // out and the highlight ended saying PASS. It says four now, which no
        // real scramble reaches.
        //
        // `relay` is checked here, not just at the control-window's own
        // expiry below, for two reasons. First, `buildup`/`midfield_pass`
        // scenarios have no `scenario.receiver` at all (no goal in view —
        // see `goalInView`) — reported directly, a captain's order was
        // accepted for these kinds (`acceptsCaptainOrders` allows them) and
        // silently did nothing, because the code below only ever entered
        // this whole branch `if (scenario.receiver ...)`, so it fell straight
        // to "delivered" with the relay never even looked at. Second, a
        // SCRAMBLED reception (a loose ball chased down) used to shoot on
        // sight unconditionally, ignoring a pending order entirely — the
        // armband has to outrank instinct even then, not just on a clean
        // pass into his stride.
        const relay = relayTargetFor(scenario);
        const followerRelay = !relay && relayFollowerTargetFor(scenario);
        if ((scenario.receiver || relay || followerRelay) && (scenario.receiverShots ?? 0) < SCRAMBLE_MAX) {
          // The real height this ball is at right now — before anything
          // below touches ball.z — is the one signal that decides whether
          // this can even be a header/volley at all. See HEADER_MIN_Z's
          // own doc: a ball that hasn't dropped yet was never "hit it
          // first time or don't" before now, it was always just "don't."
          const arrivalZ = ball.z;
          ball.pos = { x: tgt.x, y: tgt.y };
          ball.vel = { x: 0, y: 0 }; ball.spin = 0;
          // ── A ball you chase down is hit first time ──
          //
          // The touch to control it belongs to a pass played INTO him, in
          // stride, and it is worth the beat. A ball that has come loose and
          // been run down is not that: he arrives at it with defenders closing,
          // and standing over it for half a second while they get there is not a
          // decision anybody would take. It looked like a bug, because it was
          // one — the pause was written for the other case and applied to both.
          // "After you pass: Joystick": the joystick's rule decides (see
          // MateReception). Only with no lay-off ordered; absent = as before.
          const rule = scenario.matePace === "stick" ? mateRule() : null;
          const paced = rule && scenario.receiver && !relay && !followerRelay
            ? rule(scenario, { x: tgt.x, y: tgt.y }, strikeModeForHeight(scenario.kind, arrivalZ), scrambled)
            : null;
          if (paced) {
            if (paced.firstTime) {
              if (scrambled) { ball.vz = 0; ball.z = 0.08; } else { ball.z = arrivalZ; ball.vz = 0; }
              launchReceiverShot(ball, scenario, rng, !scrambled, strikeModeForHeight(scenario.kind, arrivalZ) === "ground");
            } else {
              ball.vz = 0; ball.z = 0.08;
              ball.receiverControlT = paced.holdT;
              ball.event = "received";
              ball.carryT = paced.carryT;
            }
          } else if (scrambled) {
            ball.vz = 0; ball.z = 0.08;
            if (!playRelay(ball, scenario, relay, !!followerRelay, rng, false)) launchReceiverShot(ball, scenario, rng, false);
          } else {
            // ── OR HIT FIRST TIME BECAUSE IT NEVER TOUCHED THE GROUND ──
            //
            // Reported directly, of a corner curled perfectly onto a
            // team-mate's head: "watch him take a touch and not only let
            // the goalie have time to react but also SHOOT RIGHT INTO THE
            // GOALIES HANDS." Only rolled when there's nobody to lay it
            // off to — a pending order still outranks instinct here
            // exactly as it does everywhere else in this file, so a relay
            // pending right now skips straight to the ordinary hold below
            // and is re-checked at its expiry exactly as before. The
            // decision itself is firstTimeChance's, keyed off the real
            // arrival height via strikeModeForHeight.
            let firstTime = false;
            const mode = strikeModeForHeight(scenario.kind, arrivalZ);
            const rcv = scenario.receiver;
            if (rcv && !relay && !followerRelay) {
              // Header/volley are about WHAT the ball is doing, not who he
              // is — anyone can meet a cross on the head. Ground-mode
              // first-time is the other ask, and it's explicitly about a
              // NAMED finisher ("Haaland... much more... than the average
              // player") — gated on real identity, same as eliteBoost/
              // curlTech below, so every generic, no-identity chance
              // finishing.mts already calibrates keeps its exact old
              // behaviour: always the hold, never a surprise early shot.
              const hasIdentity = rcv.who?.shooting !== undefined || rcv.who?.overall !== undefined;
              // A first-time grounded "banger" only makes sense in real
              // space — the exact same goal-side catchment nearThreat
              // itself checks inside launchReceiverShot (there, for
              // whether a delicate chip is composed enough to try; here,
              // for whether rushing a shot is even the right idea at all).
              // Measured directly, without this: a real defender who is
              // still mid-recovery right at the instant of reception, and
              // would have run on past/away during the ordinary 0.45s
              // hold, was instead caught still dangerous by a shot that
              // skipped that hold — reversing a real wall-defender floor
              // on one_on_one (elite blocked MORE often than no-identity).
              // A rushed effort should be for when the space is genuinely
              // there, not for denying a recovering man the time he'd
              // otherwise have had to get out of the shot's way.
              const threatened = scenario.defenders.some(d => {
                const fy = d.y - tgt.y;
                return fy < 0 && fy > -7 && Math.abs(d.x - tgt.x) < 2.5;
              });
              if (mode !== "ground" || (hasIdentity && !threatened)) {
                const q = receiverQuality(rcv, scenario.teamRelationship);
                firstTime = rng() < firstTimeChance(mode, q);
              }
            }
            if (firstTime) {
              // rushed: true for the ground case specifically — see
              // launchReceiverShot's own `!rushed` note on the chip gate
              // for exactly why a first-time grounded strike shouldn't
              // also be eligible to chip.
              ball.z = arrivalZ; ball.vz = 0;
              launchReceiverShot(ball, scenario, rng, true, mode === "ground");
            } else {
              // Re-checked at expiry (below) rather than decided here, so a
              // relay pending right now and a relay still pending a beat
              // later are never out of step with each other.
              ball.vz = 0; ball.z = 0.08;
              // A lay-off on your orders: a good passer takes a quicker touch.
              ball.receiverControlT = (relay || followerRelay) ? relayControlT(passerQuality(scenario)) : RECEIVER_CONTROL_T;
              ball.event = "received";
              // Team-mate shots (Oct 13; Old: never). Read once, here.
              ball.carryT = !relay && !followerRelay && scenario.receiver && goalInView(scenario.kind)
                && Math.hypot(tgt.x - CX, tgt.y) > MATE_CARRY.from && gameplayVersion("mateShots") === "new"
                ? MATE_CARRY.maxT : 0;
            }
          }
          return null;
        }
        // Nobody left to shoot: the move has petered out in the six-yard box,
        // and that is a scramble ending, not a pass you completed. Saying
        // "delivered" credited you with a pass you never played and put PASS on
        // the screen at the end of a shot.
        if (scenario.receiver) return "short";
        return "delivered";
      }
    }
  }

  // ── THE KEEPER'S OWN LINE ──
  //
  // A save is judged where the KEEPER is, not at the goal line. He is usually on
  // it, so most of the time these are the same test — but about one chance in
  // five he has come out, and then they are not remotely the same. Judging at
  // the goal line meant a keeper standing five metres off it could save a ball
  // that had sailed past him three metres wide: it flew visibly beyond him, and
  // was then compared against his x once it reached a line he was nowhere near.
  //
  // He is a man standing somewhere with arms of a certain length. The ball
  // either comes within reach of him as it passes him, or it does not, and if it
  // does not he has been beaten and nothing later can change that.
  if (!k.done && prevY > k.y && ball.pos.y <= k.y && ball.pos.y > -0.6) {
    const f = (prevY - k.y) / (prevY - ball.pos.y || 1);
    const xAt = prevX + (ball.pos.x - prevX) * f;
    const zAt = prevZ + (ball.z - prevZ) * f;
    const attempt = keeperAttempt(scenario, xAt, zAt, rng);
    // Real Goals test page: the real keeper did not save it, so on the real
    // line ours does not either (he still dives — the "beaten" branch below).
    if (laneOpen(ball)) attempt.reaches = false;
    // ── He throws himself at it — for real, every time ──
    //
    // No distance gate here anymore — see the note above KEEPER_QUALITY_BAND
    // for why a shot with no real chance of being reached still gets a full,
    // genuine dive rather than nothing. `scrambling` below is the SAME
    // lateral travel-at-a-capped-speed machinery a keeper already uses to
    // chase a spilled rebound, reused rather than duplicated: "cover real
    // ground toward an x over the next few frames" is the same problem
    // either way. `x` is deliberately left untouched here — it used to jump
    // straight to the save point in the same tick the outcome was decided,
    // which is the "teleport" this whole rework exists to remove. He starts
    // from wherever he actually is and travels; see stepKeeper.
    // ── One dive (v0.15 item 3) ──
    //
    // Harry: "In the trial the keeper dives, then turns and goes back once
    // the ball crosses the line. He only needs one dive; if there's time left
    // he just stays where he is." A keeper who has already committed to a
    // side (`committedDir` — a penalty keeper's read, or the keeper brain's
    // one dive) is NOT re-aimed at the ball: his dive direction, his lunge
    // and where he is travelling to all stay his own. Measured before this: the real match's keeper turned round on 190
    // of 200 kicks down the middle (tests/star/keeperOneDive.mts).
    const oneDive = !!k.committedDir;
    // ...and once he has gone, a ball that passes BEHIND his dive — the side
    // he threw himself away from, clear of his body — is beyond him. The save
    // test is the same all the way round wherever the dive has carried him,
    // so without this he still "saved" balls up to 1.9 m back the other way,
    // and with no second dive to fetch them the ball stopped in mid-air
    // beside a keeper lying on the far side of the goal (filmed: trial,
    // middle kick, v0.15). A ball that runs into him is still stopped by the
    // body check above; a ball on the side he went is judged as before.
    const behindHim = oneDive && (xAt - k.x) * k.committedDir! < -KEEPER_BODY_R;
    if (!oneDive) {
      k.saveDir = Math.sign(xAt - k.x) || 0;
      k.saveLunge = 0.001;
    }
    k.scrambling = true;
    if (attempt.reaches && !behindHim) {
      const diveTo = k.targetX;
      if (!oneDive) k.targetX = xAt;
      ball.pos.x = xAt;
      ball.pos.y = Math.max(k.y, 0.02);
      ball.z = Math.max(0, zAt);
      const outcome = resolveKeeper(ball, scenario, attempt.dist, attempt.reach, speed, rng);
      k.saveKind = classifySave(xAt, zAt, k.x, attempt.margin, outcome);
      // One dive, after a save too: resolveKeeper sends a keeper who has
      // parried it back after the spill — a second movement, back the way he
      // came. Committed, he finishes the dive he chose instead; and a ball he
      // holds, he lands with where he caught it.
      if (oneDive) k.targetX = outcome === "caught" ? k.x : diveTo;
      // ── The ball goes where he catches it (Leo, 6 Oct 2026) ──
      //
      // resolveKeeper puts a held ball at his CURRENT x, but he has just been
      // sent to xAt and travels there after the whistle — measured, over 234
      // catches the ball ended up a median 0.87 m from the man holding it
      // (168 of them more than half a metre). The catch is decided; only
      // where the ball lies changes, so it lies where he is going. Outcome-
      // terminal, so nothing downstream of the save can read it.
      else if (outcome === "caught") ball.pos.x = k.targetX;
      // KEEPER PRO: his hands meet the ball. A committed dive that would
      // land him further than an arm's length from where the ball was
      // stopped carries him on to it (the side he went — never a second
      // dive back), so the save is never made by a glove that isn't there.
      if (scenario.keeperPro) {
        // …and a ball he holds stays where he took it: he lands with it in
        // his arms there, rather than it jumping across to where he stood.
        if (outcome === "caught") { k.targetX = proSaveBodyX(k.x, k.x, xAt, KEEPER_PRO_HOLD); ball.pos.x = k.targetX; }
        else k.targetX = proSaveBodyX(k.x, k.targetX, xAt);
      }
      if (outcome) return outcome;
    } else if (oneDive) {
      // Beaten while committed: nothing changes. He finishes the dive he
      // chose, or, if it is already finished, stays down.
      logBallAction(ball, { kind: "save", actor: "keeper", save: "beaten", at: { x: xAt, y: k.y, z: Math.max(0, zAt) } });
    } else {
      // ── Beaten, but not stood there watching it happen ──
      //
      // He genuinely goes for it — travelling up to as far as his real
      // reach covers, toward the ball, and no further, so a shot that only
      // just beat him reads as a stretch that fell agonisingly short, and a
      // shot that was never reachable at all reads as a full, real dive
      // that plainly wasn't going to get anywhere near it — never a keeper
      // who simply never moved. The ball itself is left completely alone:
      // no position, velocity or outcome is touched here, so it carries on
      // exactly as an ordinary miss always has, and the goal-line crossing
      // block below still decides it — this is purely the picture of him
      // failing, never a second place gameplay gets decided.
      const dir = Math.sign(xAt - k.x) || 1;
      k.targetX = k.x + dir * Math.min(Math.abs(xAt - k.x), attempt.reach);
      k.saveKind = classifySave(xAt, zAt, k.x, attempt.margin, null);
      logBallAction(ball, { kind: "save", actor: "keeper", save: "beaten", at: { x: xAt, y: k.y, z: Math.max(0, zAt) } });
    }
  }

  // --- The woodwork, New ball: a real round post and bar (ballPhysics.ts) ---
  // Checked along the whole step before the line is: a ball that clips the
  // post meets it before it gets to the line. In off the inside of the post
  // stays your shot and goes on to cross the line as a goal; anything that
  // comes back out is loose, exactly as the Old rebound. Three touches of the
  // frame in one move is pinball: the move ends there, "post".
  if (realBallOn()) {
    const hit = frameContact(prevX, prevY, prevZ, ball.pos.x, ball.pos.y, ball.z, scenario.goal, scenario.crossbar);
    if (hit) {
      ball.postHits = (ball.postHits ?? 0) + 1;
      if (ball.postHits > 2) return "post";
      const goingIn = bounceOffFrame(ball, prevX, prevY, prevZ, hit, scenario.goal);
      ball.event = "post";
      if (!goingIn) {
        ball.loose = true;
        ball.owner = "none";
        ball.shot = false;
        ball.contactCd = 0.25;
        ball.lastTouch = "frame";
        ball.deflected = "frame";
      }
      markLanding(ball, scenario);
      return null;
    }
  }

  // --- Goal line crossing (interpolate the exact x and z at y=0) ---
  if (prevY > 0 && ball.pos.y <= 0) {
    const frac = prevY / (prevY - ball.pos.y);
    const xCross = prevX + (ball.pos.x - prevX) * frac;
    const zCross = prevZ + (ball.z - prevZ) * frac;
    const crossbar = scenario.crossbar;
    // The scenario's own goal. See the note in headedForGoal.
    if (insideGoalMouth(xCross, scenario.goal.x1, scenario.goal.x2)) {
      if (zCross > crossbar + BALL_R) { ball.overBar = true; return "over"; }
      // New ball: the bar was met above (frameContact); a crossing this high
      // that missed it went over the top of it.
      if (realBallOn() && zCross > crossbar) { ball.overBar = true; return "over"; }
      if (!realBallOn() && zCross > crossbar - BALL_R) {
        // Off the underside of the bar. It comes back down and stays live.
        const again = reboundOffFrame(ball, xCross, rng, scenario);
        if (again) { ball.z = Math.max(0.2, crossbar - 0.35); ball.vz = -Math.abs(ball.vz) * 0.5 - 1.5; return null; }
        return "post";
      }

      // The keeper has already had his say — at his own line, not this one.
      // See "THE KEEPER'S OWN LINE" above. If the ball is still going when it
      // gets here, he has been beaten.

      // Beat the keeper and crossed the line. Let it carry on into the netting so
      // the goal is SEEN rather than announced — the UI keeps stepping it while
      // the net slows it down.
      ball.inNet = true;
      // New ball: the net itself slows it (netStepReal), not a sudden chop.
      if (!realBallOn()) { ball.vel.x *= 0.55; ball.vel.y *= 0.55; ball.vz = Math.min(ball.vz, 0); }
      return ball.loose ? "rebound" : "goal";
    }
    if (!realBallOn() && hitsPost(xCross, scenario.goal.x1, scenario.goal.x2)) {
      const again = reboundOffFrame(ball, xCross, rng, scenario);
      if (again) return null;
      return "post";
    }
    return "wide";
  }

  // ── Out ──
  //
  // Out of the FRAME, not out of the pitch. There is no pitch outside the frame
  // — nothing out there is drawn, nothing out there can be reached, and the
  // camera will never go and look. A ball that leaves is gone, and the move is
  // over the moment it does. It used to keep rolling around out of sight with
  // every player on the field jogging off the screen after it.
  const vp = scenario.viewport;
  if (vp && (ball.pos.x < vp.x1 - 1 || ball.pos.x > vp.x2 + 1
             || ball.pos.y > vp.y2 + 1 || ball.pos.y < vp.y1 - 1)) return "out";
  if (ball.pos.x < -2 || ball.pos.x > PITCH_W + 2 || ball.pos.y > HALF_LEN + 8) return "out";

  // ── A ball that has died where only they can have it ──
  //
  // v0.27 known issue: a soft ball along the byline stopped short, none of ours
  // was near it, and the nearest defender jogged ten-plus metres to it before
  // it was called INTERCEPTED — the ball sat for up to 1.9 s with nothing
  // happening. When the ball has all but stopped on the grass, none of ours can
  // reach it, and a defender is clearly nearer than any of ours, the result is
  // already settled: call it after a short beat ("short": under-hit, it never
  // reached anyone) instead of waiting for him to walk over.
  const creeping = !ball.inNet && ball.z < 0.05 && Math.hypot(ball.vel.x, ball.vel.y) < THEIRS_CREEP_SPEED;
  ball.creepT = creeping ? (ball.creepT ?? 0) + dt : 0;
  if ((ball.creepT ?? 0) > THEIRS_AFTER) {
    let dDef = Infinity;
    for (const d of scenario.defenders) dDef = Math.min(dDef, Math.hypot(d.x - ball.pos.x, d.y - ball.pos.y));
    let dOurs = Math.hypot(scenario.player.x - ball.pos.x, scenario.player.y - ball.pos.y);
    for (const r of orderableRunners(scenario)) dOurs = Math.min(dOurs, Math.hypot(r.pos.x - ball.pos.x, r.pos.y - ball.pos.y));
    if (!scenario.follower.shot) dOurs = Math.min(dOurs, Math.hypot(scenario.follower.x - ball.pos.x, scenario.follower.y - ball.pos.y));
    if (dOurs >= PASS_CONTROL_R && dDef + THEIRS_MARGIN < dOurs) {
      if (ball.lastTouch === "keeper") return "saved";
      // Nobody has touched it yet, so it is not an interception ("tackled"
      // means a defender played it, and the action record says so) and no
      // clearance is logged (that would play a kick for a man still metres
      // away). It is the under-hit ball that never reached anyone: "short".
      ball.owner = "opponent";
      return "short";
    }
  }

  // Once there is genuinely nobody left whose turn it is, the move is over and
  // sitting on the ball is dead air. While somebody can still collect it, the
  // ordinary timeout stands as a backstop for a ball nobody can reach.
  if (ball.resting) {
    // ── …but a man standing over it IS somebody whose turn it is ──
    //
    // "Two shots have happened" was being read as "nobody is left", and those
    // are not the same statement. A scramble that had produced two efforts got
    // the short 1.2 s fuse, so a ball rolling to a stop with one of your own
    // players two feet away was written off as scrambled clear while he was in
    // the act of reaching it. Caught by the loose-ball check in
    // tests/star/support the moment shooting chances began carrying team-mates:
    // our nearest man 0.39 m away, the nearest defender 2.24 m, the ball ours,
    // and the move declared over.
    //
    // So the short fuse now needs the ball to be genuinely unreachable as well.
    // The ordinary timeout still backstops it, and the scramble cap still ends
    // a goalmouth pinball for good — this only stops the move being cut off
    // while somebody can plainly still play it.
    const capped = (scenario.receiverShots ?? 0) >= SCRAMBLE_MAX;
    let nearestOurs = Math.hypot(scenario.player.x - ball.pos.x, scenario.player.y - ball.pos.y);
    for (const r of orderableRunners(scenario)) {
      nearestOurs = Math.min(nearestOurs, Math.hypot(r.pos.x - ball.pos.x, r.pos.y - ball.pos.y));
    }
    if (goalInView(scenario.kind) && !scenario.follower.shot) {
      nearestOurs = Math.min(nearestOurs,
        Math.hypot(scenario.follower.x - ball.pos.x, scenario.follower.y - ball.pos.y));
    }
    const reachable = !capped && nearestOurs < PASS_CONTROL_R;
    // Reported directly, from a training free-kick drill: the keeper saved
    // and pushed the ball wide, and it took 5-10 seconds before anything
    // happened. Root cause — `settled` only ever went true once a real
    // receiver had genuinely finished being involved (`receiverDone`/
    // `receiverShots`), but a direct free kick (real match OR this drill)
    // has `runner: null` and no `secondaryRunners` — there was never anyone
    // else who COULD have received it. With nobody else on the pitch able
    // to contest a loose ball, waiting out the full "somebody might still
    // pounce on this" timeout made no sense; it's genuinely settled the
    // instant it's unreachable, same as if a receiver had already had their
    // go, so it now gets the same short fuse.
    const settled = !reachable && (scenario.receiverDone || (scenario.receiverShots ?? 0) >= 2 || orderableRunners(scenario).length === 0);
    const limit = settled ? DEAD_BALL_SETTLED : DEAD_BALL_TIMEOUT;
    if ((ball.restT ?? 0) > limit) {
      // A rebound the keeper put down that nobody else ever touched again is
      // still, narratively, HIS save — not a generic "scrambled clear". This
      // was unreachable before a tip could stay live (resolveKeeper used to
      // end the move outright the instant he touched it), so nothing here
      // ever had to ask whose touch this dead ball actually was.
      return ball.lastTouch === "keeper" ? "saved" : "short";
    }
  }
  return null;
}

// Keep a scored ball moving into the netting after the outcome has resolved.
// Purely cosmetic — no collisions, no outcome, just the ball settling in the goal.
export function stepBallInNet(ball: Ball, dt: number) {
  if (!ball.inNet) return;
  if (realBallOn()) {
    const n = Math.max(1, Math.ceil(dt * 180 - 1e-9));
    for (let i = 0; i < n; i++) netStepReal(ball, dt / n);
    return;
  }
  ball.pos.x += ball.vel.x * dt;
  ball.pos.y += ball.vel.y * dt;
  ball.vz -= G * dt;
  ball.z = Math.max(0, ball.z + ball.vz * dt);
  // The net catches it.
  const drag = Math.max(0, 1 - 5.5 * dt);
  ball.vel.x *= drag;
  ball.vel.y *= drag;
  // Back netting.
  if (ball.pos.y < -NET_DEPTH + 0.35) {
    ball.pos.y = -NET_DEPTH + 0.35;
    ball.vel.x *= 0.4; ball.vel.y = 0;
  }
  // Side netting — a ball that crossed the line inside the posts stays inside
  // them. Without this its residual sideways pace carried it out through the
  // side of the goal, so a legitimate goal could finish drawn outside the net.
  //
  // Clamped a real half-metre clear of the post now, not just the ball's own
  // radius — reported directly, with a screenshot: a ball that settled right
  // on the clamp line read as sitting ON the post, half swallowed by the
  // frame graphic, when a real shot that beats a keeper into the top corner
  // is cushioned by the net well short of the upright, not stopped dead
  // against it. Purely how it settles for the eye — see stepBall for what
  // actually decided the goal, untouched here.
  const SIDE_NET_CLEARANCE = 0.5;
  const inL = POST_L + BALL_R + SIDE_NET_CLEARANCE, inR = POST_R - BALL_R - SIDE_NET_CLEARANCE;
  if (ball.pos.x < inL) { ball.pos.x = inL; ball.vel.x = Math.abs(ball.vel.x) * 0.25; }
  else if (ball.pos.x > inR) { ball.pos.x = inR; ball.vel.x = -Math.abs(ball.vel.x) * 0.25; }
}

/**
 * New ball: the net CATCHES it. Inside the goal the ball flies on with gravity
 * and air drag until it meets the netting; the back and side netting give like
 * a damped spring (it bulges about 15–25 cm, then lets go), the mesh rubs the
 * speed off along it, and the ball drops to the grass and settles. No velocity
 * chop at the line, nothing stops dead in the air.
 */
const NET_K = 420;     // spring, /s² — a 25 m/s ball sinks ~20 cm into it
const NET_C = 38;      // damping, /s — it does not fling the ball back out
const NET_RUB = 4;     // /s — speed along the mesh rubbed off while touching it
function netStepReal(ball: Ball, dt: number) {
  const back = -NET_DEPTH + 0.35;
  const inL = POST_L + BALL_R + 0.5, inR = POST_R - BALL_R - 0.5;
  let touching = false;
  let ax = 0, ay = 0;
  if (ball.pos.y < back) { ay += -NET_K * (ball.pos.y - back) - NET_C * ball.vel.y; touching = true; }
  if (ball.pos.x < inL) { ax += -NET_K * (ball.pos.x - inL) - NET_C * ball.vel.x; touching = true; }
  else if (ball.pos.x > inR) { ax += -NET_K * (ball.pos.x - inR) - NET_C * ball.vel.x; touching = true; }
  ball.vel.x += ax * dt; ball.vel.y += ay * dt;
  if (ball.pos.y > back) {
    // Not yet at the back: still in flight.
    const k = airDragFactor(ball.vel.x, ball.vel.y, ball.vz, 1, dt);
    ball.vel.x *= k; ball.vel.y *= k; ball.vz *= k;
  }
  if (touching) {
    const r = Math.max(0, 1 - NET_RUB * dt);
    ball.vz *= r;
    if (ball.pos.y < back) ball.vel.x *= r; else ball.vel.y *= r;
  }
  ball.vz -= G * dt;
  ball.pos.x += ball.vel.x * dt;
  ball.pos.y += ball.vel.y * dt;
  ball.z += ball.vz * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -0.8) {
      const b = bounceReal(ball.vz, Math.hypot(ball.vel.x, ball.vel.y), 0, 1);
      ball.vz = b.vz * 0.6;   // the net hangs over it, so it barely bounces
      ball.vel.x *= b.keep; ball.vel.y *= b.keep;
    } else {
      ball.vz = 0;
      const s = Math.hypot(ball.vel.x, ball.vel.y);
      const drop = rollDrop(s, 1, 1, dt) + 2 * dt;   // the bottom of the net drags
      if (s <= drop) { ball.vel.x = 0; ball.vel.y = 0; }
      else { const f = (s - drop) / s; ball.vel.x *= f; ball.vel.y *= f; }
    }
  }
  // Hard limits: it can bulge the net, never pass through it.
  ball.pos.y = Math.max(ball.pos.y, -NET_DEPTH + 0.05);
  ball.pos.x = clamp(ball.pos.x, POST_L + BALL_R, POST_R - BALL_R);
  ball.z = Math.min(ball.z, GOAL_H - BALL_R);
  if (ball.z >= GOAL_H - BALL_R && ball.vz > 0) ball.vz = 0;   // the roof of the net
}

// Keep a ball shot over the bar carrying on its own way after the outcome
// has resolved — purely cosmetic, same idea as stepBallInNet, so it visibly
// leaves the frame instead of appearing to stop dead in mid-air exactly
// where "over" was decided. Simple ballistic continuation, no bounce or
// drag: it only has to clear the visible pitch, not land anywhere real.
export function stepBallPastBar(ball: Ball, dt: number) {
  if (!ball.overBar) return;
  if (realBallOn()) {
    // New ball: same flight, real drag, and it comes down and bounces behind
    // the goal rather than sailing on for ever.
    const n = Math.max(1, Math.ceil(dt * 180 - 1e-9));
    for (let i = 0; i < n; i++) coastBallReal(ball, undefined, dt / n);
    return;
  }
  ball.pos.x += ball.vel.x * dt;
  ball.pos.y += ball.vel.y * dt;
  ball.vz -= G * dt;
  ball.z += ball.vz * dt;
}

/**
 * SHOW THE BOOT (Mikey, 7 Oct 2026: "I never saw this happen"). A ball a
 * defender has cleared keeps flying after the chance is over — air drag,
 * bounces and roll, no contacts and no outcome — until CanvasMatch sees it is
 * fully off the picture. Before this the cleared ball froze where he kicked it.
 * Purely cosmetic, like stepBallInNet and stepBallPastBar.
 */
export function stepBallCleared(ball: Ball, dt: number, scenario?: Scenario) {
  if (!ball.cleared || ball.resting) return;
  const cond = scenario?.conditions;
  if (realBallOn()) {
    const n = Math.max(1, Math.ceil(dt * 180 - 1e-9));
    for (let i = 0; i < n && !ball.resting; i++) coastBallReal(ball, cond, dt / n);
    return;
  }
  if (ball.z > 0.02) {
    const k = Math.max(0, 1 - AIR_DRAG * (cond?.drag ?? 1) * dt);
    ball.vel.x *= k; ball.vel.y *= k;
  }
  ball.vz -= G * dt;
  ball.z += ball.vz * dt;
  ball.pos.x += ball.vel.x * dt;
  ball.pos.y += ball.vel.y * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -MIN_BOUNCE_VZ) {
      ball.vz = -ball.vz * BOUNCE_VZ * (cond?.bounce ?? 1);
      ball.vel.x *= BOUNCE_H; ball.vel.y *= BOUNCE_H;
    } else ball.vz = 0;
  }
  if (ball.z <= 0.03 && ball.vz <= 0.01) {
    const s = Math.hypot(ball.vel.x, ball.vel.y);
    const drop = GROUND_FRICTION * (cond?.friction ?? 1) * dt;
    if (s <= drop) { ball.vel.x = 0; ball.vel.y = 0; ball.resting = true; }
    else { const f = (s - drop) / s; ball.vel.x *= f; ball.vel.y *= f; }
  }
}

export const OUTCOME_TEXT: Record<Outcome, { text: string; kind: "goal" | "pass" | "miss" | "neutral" }> = {
  goal: { text: "GOAL!", kind: "goal" },
  rebound: { text: "GOAL — rebound!", kind: "goal" },
  delivered: { text: "Picked out the run!", kind: "pass" },
  saved: { text: "Saved by the keeper!", kind: "miss" },
  caught: { text: "Caught by the keeper!", kind: "miss" },
  tipped: { text: "Tipped to safety!", kind: "miss" },
  over: { text: "Over the bar!", kind: "miss" },
  post: { text: "Off the woodwork!", kind: "miss" },
  wide: { text: "Wide of the mark!", kind: "miss" },
  blocked: { text: "Blocked!", kind: "miss" },
  out: { text: "Out of play.", kind: "neutral" },
  short: { text: "Scrambled clear.", kind: "neutral" },
  offside: { text: "OFFSIDE!", kind: "neutral" },
  // A defender reading a ball you played to somebody. Distinct from `blocked`,
  // which is a defender in the way of one you played at the goal.
  tackled: { text: "Intercepted!", kind: "miss" },
  // Neutral, same as `short`/`out` — never a shot or a pass, see creditChance.
  touchOn: { text: "Touch on!", kind: "neutral" },
};

/**
 * HOW FAR A KICK CARRIES IN THE AIR (Mikey, 20 Oct 2026, for the corner rule
 * in cornerReach.ts). Kicks `sc`'s ball along `dir` with the real `launch`
 * and flies it with the real `stepBall` until it first comes down, returning
 * the distance along `dir`. Read-only measurement: it lives here so no other
 * file runs its own copy of the flight (scripts/one-engine-guard.mjs).
 */
export function airCarry(sc: Scenario, dir: Vec2, power: number, cy: number, skills: KickSkills): number {
  const from = { ...sc.ball };
  // A random draw that makes the miskick noise zero: aim exactly.
  const still = () => 0.9999999;
  const ball = launch(sc, dir, power, { cx: 0, cy }, skills, still);
  let airborne = false;
  let best = 0;
  for (let t = 0; t < 6; t += 1 / 120) {
    stepBall(ball, sc, still, 1 / 120);
    const along = (ball.pos.x - from.x) * dir.x + (ball.pos.y - from.y) * dir.y;
    if (ball.z > 0.3) airborne = true;
    if (airborne && ball.z <= 0.15) return along; // first landing
    best = Math.max(best, along);
  }
  return airborne ? best : 0;
}
