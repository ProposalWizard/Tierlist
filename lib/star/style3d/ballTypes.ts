/**
 * THE BALLS THAT CAN COME TO YOU (Harry, 28 Dec 2026: "different kick screens … bouncing ball, high, low, if it's a cross
 * tracking the ball until you have to hit it"). One screen (eyeView.ts) plays them all; a type is only these numbers.
 * Test page only for now (/star-mss-dev?ball=<id>): the match serves what it always has until Harry has seen them.
 * Pure data and one path.
 */
import type { CrossPath } from "../headerBeat";
import type { AirKind } from "../airControl";

export interface BallType {
  id: string; name: string;
  /** What you do with it, as the match knows it. */
  kind: AirKind;
  /** Where it comes from, from where you hit it (m): to the side it comes from, and towards the goal line. `flag`: the corner flag. */
  side: number; fwd: number; flag?: boolean;
  /** m/s along the ground: with the distance, how long you have. */
  pace: number;
  /** Its height as it leaves him (m), then each stretch of its flight: until this share of the way, to this height, going this much over the straight line between. A stretch that ends at 0 is a bounce. */
  z0: number; arc: { to: number; z: number; over: number }[];
}
export const BALL_TYPES: readonly BallType[] = [
  { id: "cross", name: "High cross", kind: "volley", side: 25, fwd: 4, pace: 17, z0: 0.3, arc: [{ to: 1, z: 0.75, over: 1.9 }] },
  { id: "driven", name: "Low driven cross", kind: "volley", side: 23, fwd: 4, pace: 16.5, z0: 0.15, arc: [{ to: 1, z: 0.55, over: 0.7 }] },
  { id: "bouncing", name: "Bouncing ball", kind: "volley", side: 12, fwd: 5, pace: 9.5, z0: 0.2, arc: [{ to: 0.38, z: 0, over: 1.4 }, { to: 0.74, z: 0, over: 1.15 }, { to: 1, z: 0.6, over: 0.35 }] },
  { id: "dropping", name: "Dropping from high", kind: "volley", side: 5, fwd: 9, pace: 6.5, z0: 0.3, arc: [{ to: 1, z: 0.8, over: 3.2 }] },
  { id: "rolling", name: "Rolling to you", kind: "volley", side: 9, fwd: 6, pace: 7.5, z0: 0, arc: [{ to: 1, z: 0, over: 0 }] },
  { id: "cutback", name: "Cut-back", kind: "volley", side: 13, fwd: 8, pace: 11, z0: 0, arc: [{ to: 1, z: 0, over: 0 }] },
  { id: "corner", name: "Corner", kind: "header", side: 0, fwd: 0, flag: true, pace: 17.5, z0: 0, arc: [{ to: 1, z: 1.95, over: 1.9 }] },
  { id: "headcross", name: "Cross to your head", kind: "header", side: 25, fwd: 4, pace: 17, z0: 0.3, arc: [{ to: 1, z: 1.95, over: 1.5 }] },
];
/** At the bottom of the ladder a ball takes this much longer to reach you than at the top (a high cross: about 1.8 s against 1.35). How long it is good to hit does not change. */
export const SLOW_AT_BOTTOM = 1.33;
/** Its flight to `spot`, from the right (1) or the left (-1). `level`: 0 the bottom of the ladder … 1 the Premier League. */
export function ballPath(b: BallType, spot: { x: number; y: number }, side: 1 | -1, level = 1): CrossPath {
  const x0 = b.flag ? (side > 0 ? 67.6 : 0.4) : Math.max(1, Math.min(67, spot.x + side * b.side)), y0 = b.flag ? 0.4 : Math.max(1, spot.y - b.fwd);
  const durS = Math.max(0.6, Math.hypot(spot.x - x0, spot.y - y0) / b.pace) * (SLOW_AT_BOTTOM + (1 - SLOW_AT_BOTTOM) * Math.max(0, Math.min(1, level)));
  return {
    durS,
    at(t) {
      const u = Math.max(0, Math.min(1, t / durS));
      let a = 0, z = b.z0;
      for (const s of b.arc) { if (u <= s.to) { const v = (u - a) / Math.max(1e-6, s.to - a); z = z + (s.z - z) * v + 4 * s.over * v * (1 - v); break; } a = s.to; z = s.z; }
      return { x: x0 + (spot.x - x0) * u, y: y0 + (spot.y - y0) * u, z: Math.max(0, z) };
    },
  };
}
let test: { type: BallType; side: 1 | -1; level: number } | null = null;
/** The test page's pick; null puts the match's own ball back. */
export function setTestBall(id: string | null, side: 1 | -1 = 1, level = 0): void { const type = BALL_TYPES.find((b) => b.id === id); test = type ? { type, side, level } : null; }
export const testBallPath = (kind: string, spot: { x: number; y: number }): CrossPath | null => (test && test.type.kind === kind ? ballPath(test.type, spot, test.side, test.level) : null);
