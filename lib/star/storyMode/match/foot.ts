/**
 * THE FEEL OF EACH FOOT. There is no weak foot in the match engine, and this does not put one there. The match reads
 * your thumb; between your thumb and the match is the foot you have been given:
 *
 *   JAMIE'S RIGHT   the foot he owns. Your thumb goes straight through.
 *   JAMIE'S LEFT    in October it swings about while you aim, the power will not sit still, and the boot gets under
 *                   the ball, so it goes over the fence. By May it is a foot. (`hard` in the script, 0.8 → 0.3.)
 *   MARV'S LEFT     the best kick in the game. The aim holds, the strike finds the middle of the ball, and it flies.
 *   MARV'S RIGHT    honest. A bit scruffy. October's left foot, on somebody who laughs about it.
 *   ELLIS           tidy.
 *
 * What you see is what you get: the arrow on the pitch and the power by it really swing (the match draws them from
 * the same thumb), and the spark on the ball shows where the boot really met it. Learn to let go as it comes past,
 * and to hit the top half of the ball. Pure: the test shoots a few hundred of each through the match engine.
 */
import type { StoryMoment } from "../types";

export type Side = "left" | "right";
export type Who = "you" | "marv" | "ellis";

/** The book writes who you are as plain words. */
export const whoIs = (as: string): Who => (as === "marv" || as === "ellis" ? as : "you");

export interface Foot {
  side: Side;
  /** 0 the best kick in the game .. 1 October. */
  bad: number;
  /** The aim swings this far either side of your thumb, degrees. */
  swingDeg: number;
  /** One swing, there and back, s. */
  periodS: number;
  /** The power comes and goes by this share. */
  wobble: number;
  /** How far under the ball the boot gets, in ball radii. */
  under: number;
  /** A good foot does what you meant: the aim settles on the good spot nearest your arrow, the boot finds the sweet spot (0..1: how much of the way). */
  help: number;
  /** A run: the ball is knocked on into the space behind him, not struck. */
  knock: boolean;
  /** Marv's left: the slow beat, the thump. */
  best: boolean;
  /** Where on the ball the sweet spot is for this kick (ball radii, - is over the middle: low). */
  cy: number;
  skills: { power: number; technique: number };
  /** How good the keeper is on the day, 0..100. */
  keeper: number;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));

/** Which foot a moment is on. `either`: your left until you switch. */
export function sideOf(m: Pick<StoryMoment, "kind" | "as" | "id">, picked?: Side): Side {
  if (m.kind === "left" || m.kind === "right") return m.kind;
  if (m.kind === "either") return picked ?? "right";
  if (m.kind === "penalty") return m.as === "marv" ? "left" : "right";
  return m.as === "marv" ? "left" : "right";
}

/** The foot for one kick of the table: its difficulty, its picture's nudge, and where on the ball it wants to be hit. */
export function footOf(m: { as: string; kind: string; hard: number }, side: Side, plan: { ease?: number; number?: number; cy?: number }): Foot {
  const f = footFor(whoIs(m.as), side, m.hard, plan.ease);
  // a run: your thumb goes straight through, only softer. Getting past him is the hard part.
  if (m.kind === "dribble") return { ...f, swingDeg: 0, wobble: 0, under: 0, help: 0, best: false, knock: true };
  return { ...f, cy: plan.cy ?? (plan.number ? (plan.number <= 4 ? -0.1 : -0.8) : f.cy) };
}
/** `ease`: a nudge for one kick whose picture is harder or kinder than most (+ kinder), in the same units as `hard`. */
export function footFor(as: Who, side: Side, hard: number, ease = 0): Foot {
  const h = Math.max(0, Math.min(1, hard - ease));
  if (as === "marv" && side === "left") return { side, bad: 0, swingDeg: 0, periodS: 1, wobble: 0, under: 0, help: h <= 0 ? 1 : lerp(0.97, 0.6, h * 2), knock: false, best: true, cy: LOW, skills: { power: 98, technique: 99 }, keeper: Math.round(lerp(0, 60, h * 1.6)) };
  const wild = as !== "ellis" && !(as === "you" && side === "right"); // the foot that has to be learned
  const keeper = Math.round(lerp(25, 65, h));
  if (!wild) return { side, bad: h * 0.1, swingDeg: as === "ellis" ? 0 : h, periodS: 1.5, wobble: 0.02 * h, under: 0, help: HELP(h), knock: false, best: false, cy: LOW, skills: as === "ellis" ? { power: 62, technique: 84 } : { power: 70, technique: 78 }, keeper };
  // from about 0.45 up the foot is against you; below that it has started to help
  const b = Math.max(0, (h - 0.37) / 0.48);
  return {
    side, bad: h, swingDeg: 15 * Math.pow(b, 1.2), periodS: lerp(1.5, 1.05, h), wobble: 0.14 * h, under: 1.05 * Math.pow(b, 1.1),
    help: HELP(h), knock: false, best: false, cy: LOW, skills: { power: Math.round(lerp(72, 74, h)), technique: Math.round(lerp(80, 60, h)) }, keeper,
  };
}
/** A little over the middle of the ball: hard and low. */
const LOW = -0.4;
/** How much a foot helps at this difficulty: nearly all the way when it is easy, nothing in October. */
const HELP = (h: number): number => Math.max(0, lerp(0.95, 0, h / 0.65));

const TAU = Math.PI * 2;
/** The swing `t` seconds after your thumb went down: degrees off your thumb (+ clockwise on the screen), and the share of the power. It starts at nothing, so the first pull is never a jump. */
export function swingAt(f: Foot, t: number, phase = 0): { deg: number; pow: number } {
  if (!(f.swingDeg > 0)) return { deg: 0, pow: 1 };
  const in_ = Math.min(1, t / 0.35), w = (TAU * t) / f.periodS + phase;
  return {
    deg: in_ * f.swingDeg * (0.8 * Math.sin(w) + 0.2 * Math.sin(w * 2.37 + 1.1)),
    pow: 1 + in_ * f.wobble * (0.75 * Math.sin(w * 0.73 + 2) + 0.25 * Math.sin(w * 1.9)),
  };
}

/** Where the boot really meets the ball, from where you tapped (ball radii, + right and + under). `r`: 0..1. */
export function meetAt(f: Foot, tap: { cx: number; cy: number }, r: number): { cx: number; cy: number } {
  let { cx, cy } = tap;
  if (f.help > 0) { cx = lerp(cx, 0, f.help); cy = lerp(cy, f.cy, f.help); }
  cy += f.under * (0.8 + 0.4 * r);
  const d = Math.hypot(cx, cy);
  return d > 0.98 ? { cx: (cx / d) * 0.98, cy: (cy / d) * 0.98 } : { cx, cy };
}
/** Where a good foot sends it (pitch metres along the goal line), from where you pointed. Straight back is straight at what the picture shows: an aim already inside the goal and clear of the keeper is left alone, and one that is not moves only as far as it must. */
export type Spots = (at: number) => number;
/** How far from the keeper is clear of him, metres: his dive is about this. The kick that cannot miss only has to go past a man who stands still. */
const CLEAR = 3.4, STILL = 1.4;
export function goodSpots(posts: [number, number], o: { number?: number; away?: number; sure?: boolean; still?: boolean } = {}): Spots {
  const far = o.still ? STILL : o.sure ? 4.4 : CLEAR, room = 1.6;
  if (o.number) { const x = numberAt(o.number, posts).x; return () => x; }
  const lo = posts[0] + 0.7, hi = posts[1] - 0.7;
  return (at) => {
    const x = Math.max(lo, Math.min(hi, at));
    if (o.away === undefined || Math.abs(x - o.away) >= far) return x;
    const l = Math.max(lo, o.away - far), r = Math.min(hi, o.away + far);
    // a side with no room beside him is no side at all
    const okL = o.away - l >= room, okR = r - o.away >= room;
    if (okL !== okR) return okL ? l : r;
    return Math.abs(x - l) < Math.abs(x - r) ? l : r;
  };
}
/** The painted numbers: 1 2 3 4 along the top, 5 6 7 8 along the bottom. The middle of one, and half its size. */
export function numberAt(n: number, posts: [number, number], high = 2.44): { x: number; z: number; hw: number; hh: number } {
  const w = (posts[1] - posts[0]) / 4;
  return { x: posts[0] + w * (((n - 1) % 4) + 0.5), z: n <= 4 ? high * 0.75 : high * 0.25, hw: w / 2, hh: high / 4 };
}

/**
 * How far to turn the kick, degrees, from where YOUR arrow points (before any help) to where a good foot puts it. A
 * wild aim is nowhere near a good spot and is left alone: that is where you meant it. `best` reaches from anywhere.
 */
export function helpTurn(f: Foot, ball: { x: number; y: number }, dir: { x: number; y: number }, spots: Spots): number {
  if (!(f.help > 0) || dir.y >= -0.05) return 0;
  const at = ball.x + dir.x * (ball.y / -dir.y);
  const want = spots(at);
  if (Math.abs(at - want) > (f.help >= 1 ? 40 : 5)) return 0;
  const a0 = Math.atan2(at - ball.x, ball.y), a1 = Math.atan2(want - ball.x, ball.y);
  return (((a1 - a0) * 180) / Math.PI) * f.help;
}
/**
 * The power the match gets for your pull (0..1). The kick that cannot miss is struck however softly you pull; a knock
 * past a man always lands in the space behind him (soft: near him; hard: further on), never at the keeper.
 */
export const powerFor = (f: Foot, pull: number): number => (f.knock ? 0.27 + 0.1 * pull : f.help >= 1 ? Math.max(0.85, pull) : pull);

/** How often this kick should go in, for the test: about nine in ten at nothing, one in five in October. */
export const targetRate = (hard: number): number => 0.92 - 0.92 * hard;
