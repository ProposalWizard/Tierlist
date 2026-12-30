/**
 * KICKABOUT's best streak (Harry's N to Z list, O47, 30 Dec 2026): goals in a row, and the most you ever got, kept in
 * your career. No reward: the number is the reason to open it again. Pure, tested in tests/star/kickabout.mts.
 */
export interface KickRun { goals: number; chances: number; run: number; best: number }

export const newKickRun = (best = 0): KickRun => ({ goals: 0, chances: 0, run: 0, best: Math.max(0, Math.floor(best) || 0) });

/** After a chance. A goal from it (yours or the man you found) adds one; anything else ends the row. A kick that was
 *  never yours (their penalty, a move stopped in its build-up) changes nothing. */
export function afterChance(k: KickRun, r: { outcome: string; autoKick?: "us" | "them"; buildUp?: boolean }): KickRun {
  if (r.autoKick || r.buildUp) return k;
  const goal = r.outcome === "goal", run = goal ? k.run + 1 : 0;
  return { goals: k.goals + (goal ? 1 : 0), chances: k.chances + 1, run, best: Math.max(k.best, run) };
}
