/**
 * HEADERS AND VOLLEYS: FOUR WAYS TO DECIDE WHEN AND HOW YOU HIT IT
 * (Harry, 28 Nov 2026: "I think in general the headers and volleys system
 * just has never worked with WHEN you hit the ball, I think we need to think
 * of different ideas of how this could work").
 *
 * THE GAME (RUL-3D-041, Harry, 30 Dec 2026: "I dont like the yellow and green circle for the headers and volleys, just
 * let the user shoot"): "eyes" for both. You watch the ball and tap it. No ring, no bar. /star-aerials-dev can play the others.
 *
 * Every idea is played on the ONE engine: the cross comes in on the real
 * pitch, and the idea only decides three things the engine already reads,
 * then hands them to CanvasMatch's own handleContact (launch + applyAirborne
 * + airContactRead), exactly as the ball screen does:
 *   - the AIM (a direction from the ball to a spot on the goal line),
 *   - the POWER (0..1),
 *   - the CONTACT (where on the ball, and for a volley how high in its drop).
 *
 * WHEN is the same clock for all four: the cross arrives at the meeting point
 * at time D. You hit it Δt from D. Inside the sweet window (airSweetS, wider
 * with Aerial) it is clean; early you get under it (a header loops up, a
 * volley balloons), late you catch its edge (a header glances, a volley is
 * scuffed); far off (airWhiffS) you miss the timing and meet it late,
 * the ball screen's own late touch (airLateContact).
 *
 *   ghost   GHOST LANDING  a ring on the pitch closes onto the ball; drag back
 *                          to aim and power, let go as the ring closes.
 *   preaim  PICK THE SPOT  tap where in the goal while the cross is in the
 *                          air; your man meets it himself, timed by Aerial.
 *   swipe   SWIPE THROUGH  one swipe through the ball as it reaches the
 *                          contact ring: direction = aim, speed = power,
 *                          above or through the middle = nod down / drive.
 *   beat    THREE-BEAT     press = take off, hold = wind up, release = hit,
 *                          on a rhythm bar that runs with the cross.
 *
 * Pure: no React, no canvas, no random numbers (the bot thumbs take an rng).
 */
import { CX, GOAL_W } from "./pitch";
import { airCentreR, airLateContact } from "./airborneChance";
import { AIR_TAP_POST_CX, AIR_TAP_POWER, airTapAimX } from "./airTap";

export type AirKind = "header" | "volley";
export type AirControlMode = "screen" | "ghost" | "preaim" | "swipe" | "beat" | "eyes";
export const AIR_CONTROL_MODES: readonly AirControlMode[] = ["eyes", "screen", "ghost", "preaim", "swipe", "beat"];
/** "eyes" is the game: from your own eyes on the 3D pitch (/star-mss-dev?ball=…), the ball where it is drawn on the flat one. */

export const AIR_CONTROL_INFO: Readonly<Record<AirControlMode, { name: string; line: string; how: string }>> = {
  screen: { name: "Old: ball screen", line: "The old way: the cross comes in, then the Head it? / Volley it? screen opens with its ring.", how: "Tap the ball before the ring runs out" },
  ghost: { name: "1 · Landing ring", line: "A ring on the pitch closes onto where you meet the ball. Drag back to aim and power, let go as the ring goes green.", how: "Drag back to aim. Let go as the ring closes." },
  preaim: { name: "2 · Aim first", line: "Tap where in the goal while the cross is in the air. Your man times it himself (his Aerial).", how: "Tap a spot in the goal before it arrives" },
  swipe: { name: "3 · Swipe through", line: "Swipe through the ball as it reaches the ring. Swipe direction aims it, speed is power.", how: "Swipe through the ball at the ring" },
  eyes: { name: "The game: tap the ball", line: "You see it leave him and come to you. Tap the ball as it gets to you; where on the ball you tap aims it. No ring.", how: "Tap the ball to shoot" },
  beat: { name: "4 · Tap, hold, release", line: "Press in the blue UP zone to take off, hold to wind up, let go on the green HIT line. Your thumb's place across the screen aims it.", how: "Hold to jump. Slide to aim. Let go on the green." },
};

// ── Which control ── (the test page's switch, as setTestAerialMove)
let testMode: AirControlMode | null = null;
/** Set by /star-aerials-dev while it is open; cleared when it closes. */
export function setTestAirControl(m: AirControlMode | null): void { testMode = m; }
/** THE GAME'S CONTROL for each kind. "screen" = the old "Head it?" / "Volley it?" ball screen. */
export const GAME_AIR_CONTROL: Readonly<Record<AirKind, AirControlMode>> = { header: "eyes", volley: "eyes" };
/** How the match plays a header or volley: the test page's pick while it is open, else the game's. Any other kind: "screen". */
export function airControlMode(kind: string): AirControlMode {
  if (kind !== "header" && kind !== "volley") return "screen";
  return testMode ?? GAME_AIR_CONTROL[kind];
}
/**
 * A tap on the ball, with no ring to time it by: how wide the window is, a share of the others', for a tap before the ball
 * is there and one after. People time a ball by eye worse than a closing ring, so it is wider by as much
 * (scripts/aerial/balls-measure.mts --types: 0.13 s of thumb error here against 0.085 s with the ring): you score as often.
 */
export interface EyesWindow { early: number; late: number }
export const EYES_WINDOW: Readonly<Record<AirKind, EyesWindow>> = { header: { early: 1.7, late: 1.4 }, volley: { early: 1.7, late: 1.4 } };
/** A tap is never dead: however early, it is kept, and he meets the ball as early as this (share of the miss window). */
const EYES_EARLIEST = 0.97;
/** No tap this long after the ball got to you: it has gone by. */
export const EYES_LATE_S = 0.35;
/**
 * TIME SLOWS AS IT REACHES YOU (Harry, 31 Dec 2026: "kind of impossible to hit ... tweak until you can actually perfectly
 * hit the ball"). The clean part of a volley was 0.14 s before and 0.12 s after, with nothing to tell you when. From `from`
 * s before it is there the clock runs down to `rate` (at Aerial 0 and 100: the better you are in the air the longer you
 * have), all the way by `full` s before; it goes back to normal the moment you hit it.
 */
export const EYES_SLOW = { from: 0.46, full: 0.2, rate: [0.4, 0.26] as const } as const;
export function eyesRate(t: number, D: number, aerial = 60): number {
  const u = Math.max(0, Math.min(1, (t - (D - EYES_SLOW.from)) / (EYES_SLOW.from - EYES_SLOW.full))), k = u * u * (3 - 2 * u);
  const low = EYES_SLOW.rate[0] + (EYES_SLOW.rate[1] - EYES_SLOW.rate[0]) * Math.max(0, Math.min(1, aerial / 100));
  return 1 - (1 - low) * k;
}
/** Tapped further ahead of the ball than this (s): kept, but a second tap takes its place. */
export const EYES_AGAIN_S = 0.6;
/** Let go this long before the ball arrives (s past the miss window) and it does not count: he is not up yet, press again. */
export const TOO_SOON_S = 0.1;
export const tooSoon = (dt: number, aerial?: number, kind?: AirKind, k = 1): boolean => dt < -(airWhiffS(aerial, kind, k) + TOO_SOON_S);

// ── The clock ──

/**
 * Seconds either side of the arrival that are clean: a header 0.10 s at
 * Aerial 30, 0.13 at 60, 0.16 at 90. A volley's window is VOLLEY_SWEET_K of
 * that: a dropping ball met with the foot is the harder thing to time, and
 * real volleys go in far less often than headers from the same chance.
 */
export const VOLLEY_SWEET_K = 0.65;
/**
 * A volley is wilder than a header (M26, 25 Dec 2026: goals per 100 at Aerial
 * 60 down from 35 to about 20; scripts/aerial/control-measure.mts).
 * Struck early you are under it: the harder it is hit, the higher it flies
 * (VOLLEY_RISE_K). Struck late it comes off the side (VOLLEY_PULL_K). Both are
 * nothing on the exact moment and grow with how far off it you are.
 */
export const VOLLEY_RISE_K = 2.75;
export const VOLLEY_PULL_K = 0.45;
export function airSweetS(aerial = 60, kind: AirKind = "header", k = 1): number {
  return (0.07 + 0.001 * Math.max(0, Math.min(100, aerial))) * (kind === "volley" ? VOLLEY_SWEET_K : 1) * k;
}
/** Further off than this you have missed the timing altogether. */
export function airWhiffS(aerial = 60, kind: AirKind = "header", k = 1): number { return 3 * airSweetS(aerial, kind, k); }

/** How far off the timing is: 0 clean, -1 badly early, +1 badly late (past ±1 is a miss). */
export function timingE(dt: number, aerial = 60, kind: AirKind = "header", k = 1): number { return dt / (2.5 * airSweetS(aerial, kind, k)); }

export type TimingWord = "PERFECT" | "EARLY" | "LATE" | "MISSED IT";
export function timingWord(dt: number, aerial = 60, kind: AirKind = "header", k = 1): TimingWord {
  const W = airSweetS(aerial, kind, k);
  if (Math.abs(dt) <= W) return "PERFECT";
  if (Math.abs(dt) > airWhiffS(aerial, kind, k)) return "MISSED IT";
  return dt < 0 ? "EARLY" : "LATE";
}

export interface AirStrikeIn {
  kind: AirKind;
  /** The ball's spot when you meet it (pitch m). */
  ball: { x: number; y: number };
  /** Where on the goal line you aim (pitch x). */
  aimX: number;
  /** 0..1 */
  power: number;
  /** Seconds from the arrival you hit it (negative = early). */
  dt: number;
  /** For a header: -1 top of the ball … 1 underneath (what you chose). Default: just over the middle. */
  meantCy?: number;
  aerial?: number;
  /** The window's width, a share of the usual one. */
  windowK?: number;
}

export interface AirStrikeOut {
  contact: { cx: number; cy: number; lift: number; late?: boolean };
  aim: { dir: { x: number; y: number }; power: number };
  /** Where on the goal line it is aimed (pitch x). */
  aimX: number;
  word: TimingWord;
  /** You never went for it: no touch at all, the cross runs on past you and the chance is gone. */
  untouched?: true;
}

/** The hardest a volley is struck (the old ball screen struck it at 0.92). */
export const VOLLEY_POWER_CAP = 0.92;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** The aim, the power and the contact the engine reads, for a hit Δt from the arrival. */
export function airStrike(i: AirStrikeIn): AirStrikeOut {
  const aerial = i.aerial ?? 60;
  const word = timingWord(i.dt, aerial, i.kind, i.windowK);
  const aimX = clamp(i.aimX, CX - GOAL_W / 2 - 1.5, CX + GOAL_W / 2 + 1.5);
  const dx = aimX - i.ball.x, dy = -i.ball.y, L = Math.hypot(dx, dy) || 1;
  // Which side of the ball a late touch clips: the side away from the aim.
  const side = aimX >= i.ball.x ? -1 : 1;
  if (word === "MISSED IT") {
    // The ball screen's own late touch, struck at the middle of the goal.
    const mx = CX - i.ball.x, my = -i.ball.y, ml = Math.hypot(mx, my) || 1;
    return { contact: { ...airLateContact(i.kind, i.kind === "header" ? 0.9 : 0.1, side), late: true }, aim: { dir: { x: mx / ml, y: my / ml }, power: 0.7 }, aimX: CX, word };
  }
  const e = clamp(timingE(i.dt, aerial, i.kind, i.windowK), -1.2, 1.2);
  const R0 = airCentreR(aerial);
  let cx = 0, cy: number, lift: number;
  if (i.kind === "header") {
    cy = (i.meantCy ?? -0.3) + 1.1 * Math.max(0, -e);           // early: under it, it loops up
    cx = side * (e > 0 ? R0 + (1 - R0) * Math.min(1, e) : 0);    // late: off the side, it glances
    lift = 0.92;
  } else {
    const hard = clamp((i.power - 0.45) / (VOLLEY_POWER_CAP - 0.45), 0, 1);
    cy = (i.meantCy ?? -0.1) + (0.35 + VOLLEY_RISE_K * hard) * Math.max(0, -e);
    cx = side * (e > 0 ? VOLLEY_PULL_K * (R0 + e) + (e > 0.4 ? R0 + (1 - R0) * (e - 0.4) : 0) : 0);
    lift = clamp(0.575 - 0.6 * e, 0, 1);                          // early: top of its drop; late: nearly on the grass
  }
  return { contact: { cx: clamp(cx, -1, 1), cy: clamp(cy, -1, 1), lift }, aim: { dir: { x: dx / L, y: dy / L }, power: clamp(i.power, 0.3, i.kind === "volley" ? VOLLEY_POWER_CAP : 1) }, aimX, word };
}

// ── Each idea's input → the strike ──

/** A: GHOST LANDING. A drag back (screen px; +y down the screen) sets aim and power; let go = the hit. */
export function ghostStrike(kind: AirKind, ball: { x: number; y: number }, drag: { dx: number; dy: number }, dt: number, aerial?: number): AirStrikeOut {
  const back = Math.max(0, drag.dy);
  const power = clamp(0.45 + back / 160, 0.45, 1);
  // Dragging back and to the LEFT aims right (as the ground shot's arrow does).
  const across = clamp(-drag.dx / Math.max(40, back * 0.9), -1, 1);
  const aimX = CX + across * (GOAL_W / 2 - 0.3);
  return airStrike({ kind, ball, aimX, power, dt, aerial });
}

/**
 * YOUR OWN EYES (RUL-3D-027). A tap on the ball as it gets to you: `cx`, `cy` where on it (-1 … 1), dt when. The side of
 * the ball aims it (its left side sends it right, airTap.ts), its top or bottom keeps it down or lifts it a little. The
 * timing is read as the landing ring's was, in a wider window; every tap is a strike, the worst of them a poor one.
 */
export function eyesStrike(kind: AirKind, ball: { x: number; y: number }, cx: number, cy: number, dt: number, aerial?: number, K: EyesWindow = EYES_WINDOW[kind]): AirStrikeOut {
  const windowK = dt < 0 ? K.early : K.late, most = airWhiffS(aerial, kind, windowK) * EYES_EARLIEST;
  dt = clamp(dt, -most, most);
  return airStrike({ kind, ball, aimX: airTapAimX(cx), power: AIR_TAP_POWER[kind], dt, meantCy: (kind === "header" ? -0.3 : -0.1) + 0.45 * clamp(cy, -1, 1), aerial, windowK });
}

/** B: PICK THE SPOT. `u` -1 left post … 1 right post, `v` 0 on the grass … 1 under the bar. The man's own timing error is `dt`. */
export function preaimStrike(kind: AirKind, ball: { x: number; y: number }, u: number, v: number, dt: number, aerial?: number): AirStrikeOut {
  const aimX = CX + clamp(u, -1.1, 1.1) * (GOAL_W / 2 - 0.3);
  // A header aimed low is nodded down; aimed high, met through the middle.
  const meantCy = kind === "header" ? -0.45 + 0.4 * clamp(v, 0, 1) : -0.15 + 0.2 * clamp(v, 0, 1);
  return airStrike({ kind, ball, aimX, power: kind === "header" ? 0.85 : 0.92, dt, meantCy, aerial });
}
/** B: how far off the man's own timing is, from his Aerial: an sd of 0.17 s at 30, 0.12 s at 60, 0.08 s at 90. */
export function preaimTimingSd(aerial = 60): number { return clamp(0.215 - 0.0015 * aerial, 0.05, 0.22); }

/**
 * C: SWIPE THROUGH. `ang` the swipe's direction off straight up the screen
 * (radians, + = to the right), `speed` px/s, `offset` how far the swipe
 * passed from the middle of the ball (-1 its left edge … 1 its right edge, in
 * contact-ring radii: off the middle it is met on its side and glances),
 * dt when it passed.
 */
export function swipeStrike(kind: AirKind, ball: { x: number; y: number }, ang: number, speed: number, offset: number, dt: number, aerial?: number): AirStrikeOut {
  // The swipe's direction aims it: straight up = the middle, 18° off = the post.
  const across = clamp(ang / (18 * Math.PI / 180), -1.15, 1.15);
  const aimX = CX + across * (GOAL_W / 2 - 0.3);
  const power = clamp(0.35 + speed / 2200, 0.35, 1);
  const out = airStrike({ kind, ball, aimX, power, dt, meantCy: kind === "header" ? -0.35 : -0.1, aerial });
  if (out.word !== "MISSED IT") out.contact.cx = clamp(out.contact.cx + clamp(offset, -1.3, 1.3) * 0.75, -1, 1);
  return out;
}

/**
 * D: THREE-BEAT. `pressDt` when you took off (from the arrival; you must be
 * up by BEAT_TAKEOFF_S before it), `holdS` how long you held (power),
 * `u` where your thumb was across the screen at the release (-1 … 1), dt the release.
 */
export const BEAT_TAKEOFF_S = 0.25;
export function beatStrike(kind: AirKind, ball: { x: number; y: number }, pressDt: number, holdS: number, u: number, dt: number, aerial?: number): AirStrikeOut {
  const aimX = CX + clamp(u, -1.1, 1.1) * (GOAL_W / 2 - 0.3);
  const power = clamp(0.5 + holdS * 0.9, 0.5, 1);
  // Took off too late: not up in time, met lower (a header off the top of the head, a volley on the half-volley).
  const lateUp = Math.max(0, pressDt + BEAT_TAKEOFF_S);
  const out = airStrike({ kind, ball, aimX, power, dt: dt + lateUp * 0.6, aerial });
  return out;
}

// ── The bot thumbs (assumed, not measured on people; see docs/plans/AERIALS_OPTIONS_2026-11-28.md) ──

function gauss(r: () => number) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/** An average thumb's errors per idea: timing sd (s), aim sd (share of half the goal), power sd. */
export const AVERAGE_THUMB: Readonly<Record<Exclude<AirControlMode, "screen">, { timeSd: number; aimSd: number; powSd: number }>> = {
  // Letting go as a ring closes onto a moving ball: a coincidence-timing task (people: ~60-100 ms sd).
  ghost: { timeSd: 0.09, aimSd: 0.3, powSd: 0.1 },
  // No timing for the thumb (Aerial times it); a tap on a goal ~120 px wide.
  preaim: { timeSd: 0, aimSd: 0.22, powSd: 0 },
  // A swipe is harder to time than a release and its direction wanders more.
  swipe: { timeSd: 0.12, aimSd: 0.38, powSd: 0.15 },
  // Rhythm with a bar to read: anticipation, the steadiest timing of the four.
  beat: { timeSd: 0.08, aimSd: 0.3, powSd: 0.1 },
  // A tap on a ball that grows onto you, by eye, nothing to time it by (assumed: half as wild again as with a ring).
  eyes: { timeSd: 0.13, aimSd: 0.3, powSd: 0 },
};

/**
 * What scripts/aerial/control-measure.mts printed on 28 Nov 2026 (volleys: 25 Dec 2026; 400
 * chances a cell, the bot thumbs above): goals per 100 at Aerial 30 / 60 / 90
 * and clean hits at Aerial 60, for the test page to show. Re-run the script
 * after changing anything above and copy its numbers here.
 */
export const AIR_CONTROL_NUMBERS: Readonly<Record<AirControlMode, { header: [number, number, number]; volley: [number, number, number]; cleanH?: number; cleanV?: number; note?: string }>> = {
  screen: { header: [13, 22, 28], volley: [15, 23, 26], note: "the ring ran out 10 (header) / 17 (volley) in 100 at Aerial 60" },
  ghost: { header: [13, 18, 27], volley: [15, 21, 26], cleanH: 83, cleanV: 67 },
  preaim: { header: [9, 15, 23], volley: [10, 12, 26], cleanH: 70, cleanV: 49 },
  swipe: { header: [8, 14, 16], volley: [10, 12, 16], cleanH: 72, cleanV: 50 },
  eyes: { header: [9, 17, 31], volley: [11, 18, 19], note: "no ring, an assumed 0.13 s of timing error (balls-measure.mts)" },
  beat: { header: [10, 15, 22], volley: [14, 22, 24], cleanH: 88, cleanV: 71 },
};
/** The game's ground shots, the same bot (scripts/b10/measure.mts others): goals per 100. */
export const GROUND_NUMBERS = { oneOnOne: 45, tightAngle: 23, longRange: 23.5 };

/** One bot hit for an idea: the strike it makes on a ball at `ball`, aiming at goal-line x `targetX`. */
export function botStrike(mode: Exclude<AirControlMode, "screen">, kind: AirKind, ball: { x: number; y: number }, targetX: number, aerial: number, r: () => number, t = AVERAGE_THUMB[mode], windowK?: EyesWindow): AirStrikeOut {
  const u0 = (targetX - CX) / (GOAL_W / 2 - 0.3);
  const u = u0 + gauss(r) * t.aimSd;
  const dt = mode === "preaim" ? gauss(r) * preaimTimingSd(aerial) : gauss(r) * t.timeSd;
  if (mode === "ghost") {
    const back = clamp(110 + gauss(r) * 160 * t.powSd, 20, 200);
    return ghostStrike(kind, ball, { dx: -u * Math.max(40, back * 0.9), dy: back }, dt, aerial);
  }
  if (mode === "eyes") return eyesStrike(kind, ball, -u * AIR_TAP_POST_CX, gauss(r) * 0.3, dt, aerial, windowK);
  if (mode === "preaim") return preaimStrike(kind, ball, u, kind === "header" ? 0.2 : 0.4, dt, aerial);
  if (mode === "swipe") {
    const off = gauss(r) * 0.35;
    return swipeStrike(kind, ball, u * 18 * Math.PI / 180, clamp(1300 + gauss(r) * 2200 * t.powSd, 200, 2600), off, dt, aerial);
  }
  const press = -0.45 + gauss(r) * 0.12;
  return beatStrike(kind, ball, press, clamp(0.4 + gauss(r) * t.powSd, 0, 0.6), u, dt, aerial);
}
