/**
 * WHAT REALLY HAPPENED TO IT. One word for every kick, from what the match saw, and the only one the words after it may
 * go by: the line under the picture (moments.ts) and the script's own ("It hits the bar.", script/*.txt: `fifth.how=bar`).
 * A line with no word for how it missed must be true of any miss. Pure; tests/star/storyMatches.mts reads every line.
 */
import type { GroundId } from "./ground";
import type { MomentPlan } from "./moments";

export type How =
  | "in" | "saved" | "bar" | "post"
  /** Over, and gone: the fence, the roof, row Z. */
  | "over"
  /** Over the bar, and no further than the fence behind it. */
  | "high"
  | "wide"
  /** A man, or it never got there. */
  | "stopped";
export const HOWS: How[] = ["in", "saved", "bar", "post", "over", "high", "wide", "stopped"];

/** How high it has to cross the line to be gone: over the cage's wire, over the garages, over the fence nine metres behind the goal. 0: a stand, any height. */
const GONE: Record<GroundId, number> = { cage: 4, garages: 2.6, training: 3.2, rec: 3.2, small: 0, national: 0 };

export interface Seen {
  outcome: string; goal: boolean;
  /** Where it crossed the goal line, or null: it never did. */
  crossed: { x: number; z: number } | null;
  /** How near it came to the bar and to a post, metres. */
  bar: number; post: number;
  posts: [number, number];
}
export function cameOf(s: Seen, ground: GroundId): How {
  if (s.goal) return "in";
  if (s.outcome === "saved" || s.outcome === "caught" || s.outcome === "tipped") return "saved";
  if (s.outcome === "post") return s.bar < s.post ? "bar" : "post";
  const c = s.crossed, gone = GONE[ground];
  if (c && gone && c.z > gone) return "over";
  if (s.outcome === "over" || (c && c.z > 2.44 && c.x > s.posts[0] - 0.2 && c.x < s.posts[1] + 0.2)) return gone ? "high" : "over";
  return s.outcome === "wide" || s.outcome === "out" ? "wide" : "stopped";
}

/** Where it went in, as he says it ("Bottom left."), from behind the ball. */
export function cornerOf(c: { x: number; z: number } | null): string | undefined {
  if (!c) return undefined;
  const side = c.x < 33 ? "left" : c.x > 35 ? "right" : "";
  return side ? `${c.z > 1.22 ? "Top" : "Bottom"} ${side}` : "Down the middle";
}

/** The words after it. `mate`: somebody else had the shot. */
export function lineAfter(plan: MomentPlan, how: How, o: { good: boolean; pass?: boolean; mate?: boolean }): string | undefined {
  if (o.good) return plan.good;
  if ((o.pass || o.mate) && plan.got) return plan.got;
  return (how === "bar" || how === "post" ? plan.post : how === "in" ? undefined : plan[how]) ?? (how === "high" ? plan.wide : undefined) ?? plan.bad;
}
