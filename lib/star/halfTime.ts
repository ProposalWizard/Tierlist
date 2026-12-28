/**
 * HALF TIME (walkthrough card M8, Harry, Dec 2026): the first half in numbers
 * and one line from the manager. Read off the minutes the match really played
 * (the live radar's record, hiddenMatch.ts radarTrace); nothing is made up.
 */
import type { RadarTick, Side } from "./hiddenMatch";
import { hadBall } from "./matchRadar";
import { HALF_TIME_MINUTE } from "./matchLog";

export interface HalfTimeStats { shots: Record<Side, number>; possession: Record<Side, number> }

/** Shots and share of the ball up to `upTo`. The match works ahead of what you have watched, so later minutes are left out. A side never has fewer shots than goals. */
export function firstHalfStats(ticks: Iterable<RadarTick>, goals: Record<Side, number> = { user: 0, opponent: 0 }, upTo = HALF_TIME_MINUTE): HalfTimeStats {
  const shots = { user: 0, opponent: 0 };
  let ours = 0, n = 0;
  for (const t of Array.from(ticks)) {
    if (t.minute > upTo) continue;
    n++;
    if (hadBall(t) === "user") ours++;
    if (t.shot) shots[t.shot]++;
  }
  const pct = n ? Math.round((ours / n) * 100) : 50;
  shots.user = Math.max(shots.user, goals.user); shots.opponent = Math.max(shots.opponent, goals.opponent);
  return { shots, possession: { user: pct, opponent: 100 - pct } };
}

export interface HalfTimeYou { goals: number; assists: number; passPct: number; passes: number; rating: number }

/** The manager, in two or three short sentences: your half, the score, your legs. */
export function managerHalfTimeLine(a: { you: HalfTimeYou; us: number; them: number; energy: number; cans: number; seed: number }): string {
  const { you, us, them } = a;
  const pick = (l: string[]) => l[Math.abs(a.seed) % l.length];
  const lead = us - them;
  const yours = you.goals >= 2 ? pick(["Two already. Go and get a third.", "You are winning this for us."])
    : you.goals === 1 && you.assists > 0 ? "A goal and an assist. More of that."
      : you.goals === 1 ? pick(["Good goal. Now get another.", "Well taken. Keep making those runs."])
        : you.assists > 0 ? pick(["You set up the goal. Do it again.", "Lovely pass for the goal. Keep looking for it."])
          : you.rating < 6 ? pick(["That is not good enough from you. Wake up.", "I need more from you. Much more."])
            : you.passes >= 3 && you.passPct < 60 ? "You are giving the ball away. Keep it simpler."
              : pick(["You are doing fine. Now make something happen.", "Tidy half. Now go and hurt them."]);
  const game = lead >= 2 ? pick(["We are in control. No silly risks.", "Keep doing what we are doing."])
    : lead === 1 ? pick(["We are ahead. Do not sit back.", "One goal is never enough."])
      : lead === 0 ? pick(["This is there for us. Go and win it.", "The next goal decides it."])
        : lead === -1 ? pick(["One goal and we are level.", "We are still in this."])
          : pick(["We need a fast start.", "Nothing to lose now. Go at them."]);
  const legs = a.energy >= 50 ? "" : a.cans > 0 ? " Drink something, you look tired." : " You look tired, so pick your runs.";
  return `${yours} ${game}${legs}`;
}
