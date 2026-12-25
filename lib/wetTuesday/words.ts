/** WET TUESDAY: what is said at the end of a raid: how close it was, and one thing to try. */
import type { Why } from "./sim";
export interface Told { lost: Partial<Record<Why, number>>; shots: number; saved: number; post: number; near: number; blocked: number }
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
export function endWords(goals: number, s?: Told): { head: string; line: string; tip: string } {
  const head = goals === 3 ? "Three. Job done" : goals === 2 ? "Two goals" : goals === 1 ? "One goal" : s?.post ? "The width of a post" : s && s.saved > 1 ? "Their keeper stopped it" : s?.shots ? "So close" : "They held on"; if (!s) return { head, line: "", tip: "" };
  const line = s.shots ? [plural(s.shots, "shot"), s.saved ? `${s.saved} saved` : "", s.post ? `${s.post} off the post` : "", s.blocked ? `${s.blocked} blocked` : ""].filter(Boolean).join(", ") : `You got within ${Math.max(1, Math.round(s.near))} metres of goal`;
  const w = (Object.entries(s.lost) as [Why, number][]).sort((a, b) => b[1] - a[1])[0]?.[0];
  const tip = goals === 3 ? "" : !s.shots ? "Flick at the goal as soon as you are near the box" : w === "tackle" ? "A red ring means he is about to slide. Turn, or flick it away" : w === "cut" ? "Pass when nobody stands on the dotted line" : w === "clear" ? "Keep it on the grass. Their big lad wins the high ones" : w === "saved" ? "Aim for the corner he has left open" : w === "wide" ? "Get closer before you shoot" : w === "out" ? "Shorter flicks near the touchline" : w === "flag" ? "Red ring on your own man: he is offside" : "Pass early, then shoot first time";
  return { head, line, tip };
}
