/**
 * lib/fansFc/words.ts — the words Fans FC says about a match (Harry, 1 Dec 2026).
 * Used by the page and the Discord post. Pure.
 */
import type { FansGoal, FansMatch } from "./types";

/** "Big Dave 23'", or "A trialist 23'" for a goal with no squad name. */
export const goalLine = (g: FansGoal) => `${g.name ?? "A trialist"} ${g.minute}'`;

/** "Fans FC 2-1 Red Lion FC" with the home side first. */
export function scoreLine(fansName: string, m: Pick<FansMatch, "home" | "opponent" | "goals_for" | "goals_against">): string {
  return m.home ? `${fansName} ${m.goals_for}-${m.goals_against} ${m.opponent}` : `${m.opponent} ${m.goals_against}-${m.goals_for} ${fansName}`;
}

/** The #announcements post for a result. */
export function matchPost(fansName: string, m: FansMatch): string {
  const goals = m.scorers.length ? `\n⚽ ${m.scorers.map(goalLine).join(", ")}` : "";
  return `**Day ${m.day}: ${scoreLine(fansName, m)}**${goals}\nWant your name on a shirt? Type /join-squad here.\nhttps://knowitball.co.uk/fans-fc`;
}
