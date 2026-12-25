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
  /** Marv's left: the aim leans to just inside the post, the strike to the sweet spot (0..1: how much of the way). */
  sweet: number;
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

export function footFor(as: Who, side: Side, hard: number): Foot {
  const keeper = Math.round(lerp(40, 70, hard));
  if (as === "marv" && side === "left") return { side, bad: 0, swingDeg: 0, periodS: 1, wobble: 0, under: 0, sweet: 0.7, skills: { power: 98, technique: 98 }, keeper: Math.round(lerp(38, 62, hard * 1.6)) };
  if (as === "ellis") return { side, bad: 0.05, swingDeg: 0.4, periodS: 1.6, wobble: 0.01, under: 0, sweet: 0, skills: { power: 60, technique: 82 }, keeper };
  const own = as === "you" && side === "right";
  const bad = own ? hard * 0.1 : hard;
  return {
    side, bad,
    swingDeg: 16 * Math.pow(bad, 1.3), periodS: lerp(1.45, 1.05, bad), wobble: 0.15 * bad, under: 0.95 * Math.pow(bad, 1.25), sweet: 0,
    skills: own ? { power: 68, technique: 72 } : { power: Math.round(lerp(70, 60, hard)), technique: Math.round(lerp(76, 34, hard)) },
    keeper: own ? keeper : Math.round(lerp(40, 60, hard)),
  };
}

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
  if (f.sweet > 0) { cx = lerp(cx, 0, f.sweet); cy = lerp(cy, -0.28, f.sweet); }
  cy += f.under * (0.8 + 0.4 * r);
  const d = Math.hypot(cx, cy);
  return d > 0.98 ? { cx: (cx / d) * 0.98, cy: (cy / d) * 0.98 } : { cx, cy };
}

/** Marv's left: your aim leans towards the nearest good spot in the goal, just inside a post. Degrees to turn the kick by. */
export function sweetTurn(f: Foot, ball: { x: number; y: number }, dir: { x: number; y: number }, posts: [number, number]): number {
  if (!(f.sweet > 0) || dir.y >= -0.05) return 0;
  const L = Math.hypot(dir.x, dir.y) || 1, at = ball.x + (dir.x / L) * (ball.y / (-dir.y / L));
  const spots = [posts[0] + 0.75, posts[1] - 0.75];
  const want = Math.abs(at - spots[0]) < Math.abs(at - spots[1]) ? spots[0] : spots[1];
  if (Math.abs(at - want) > 5) return 0; // nowhere near the goal: that is where you meant it
  const a0 = Math.atan2(at - ball.x, ball.y), a1 = Math.atan2(want - ball.x, ball.y);
  return ((a1 - a0) * 180) / Math.PI * f.sweet;
}

/** How often this kick should go in, for the test: about nine in ten at nothing, one in five in October. */
export const targetRate = (hard: number): number => 0.92 - 0.92 * hard;
