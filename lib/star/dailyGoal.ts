/**
 * TODAY'S GOAL ON HOME (24 Dec 2026). Asked for on the full playtest page:
 * "on the home screen not in the actual game - like a video showing what goal
 * they need to score in game and then when they get it they get the reward for
 * that day". One famous real goal a day (realGoalDaily.ts picks it, the same
 * one for everyone): a short 3D film of it, then the same chance in the real
 * match. Score it and you get one energy can, once a day.
 *
 * Pure: no React. The screen is components/star/DailyGoal.tsx.
 */
import type { CareerState } from "./types";
import type { RecreateMatch } from "./goalRecreate/plan";
import { hasClub } from "./calendar";
import { dailyGoalId, utcDate } from "./realGoalDaily";
import { kitsForGoal, realEnd, scorerShort, type RealGoal } from "./realGoals";

/** Cans you get for scoring it. */
export const DAILY_GOAL_CANS = 1;

/** Today's goal: its day and id. */
export function todaysGoal(now: number): { day: string; id: string } | null {
  const day = utcDate(now);
  const id = dailyGoalId(day);
  return id ? { day, id } : null;
}

/** It shows on Home once the first steps are behind you (three matches at your club). */
export function dailyGoalOpen(career: CareerState): boolean {
  return hasClub(career) && !career.retired && (career.careerStats?.appearances ?? 0) >= 3;
}

/** Already paid for this day (or a later one: turning the phone's clock back pays nothing). */
export const dailyGoalDone = (career: Pick<CareerState, "dailyGoalDay">, day: string): boolean =>
  !!career.dailyGoalDay && career.dailyGoalDay >= day;

/** Scored it: one basic can, once a day. */
export function claimDailyGoal(career: CareerState, day: string): CareerState {
  if (dailyGoalDone(career, day)) return career;
  return {
    ...career,
    dailyGoalDay: day,
    kibCans: { ...career.kibCans, basic: (career.kibCans?.basic ?? 0) + DAILY_GOAL_CANS },
  };
}

/** The goal as the 3D film-maker reads it (goalRecreate/plan.ts). */
export function filmOfGoal(g: RealGoal): RecreateMatch {
  const { us, them } = kitsForGoal(g);
  const side = g.shot.team === g.x.home ? "home" as const : "away" as const;
  const end = realEnd(g);
  const moves = g.x.move.filter((e) => e[2]);
  const passAt = moves.map((e) => e[1] === "P" && !!e[5]).lastIndexOf(true);
  const pass = passAt >= 0 ? moves[passAt] : null;
  const long = pass?.[3] ? Math.hypot(pass[3][0] - pass[2][0], pass[3][1] - pass[2][1]) : 0;
  const wide = pass ? Math.abs(pass[2][0] - 34) > 16 && pass[2][1] < 30 : false;
  // What he did with the ball after it reached him (metres), for the carry before the shot.
  const last = moves[moves.length - 1];
  const carried = last && last[1] === "C" && last[3] ? Math.min(12, Math.hypot(last[3][0] - last[2][0], last[3][1] - last[2][1])) : 0;
  const free = /free/i.test(g.shot.type ?? "");
  const pen = /pen/i.test(g.shot.type ?? "");
  const name = { home: g.x.home, away: g.x.away };
  const kitOf = (s: "home" | "away") => (s === side ? us : them);
  return {
    home: { name: name.home, abbr: name.home.slice(0, 3).toUpperCase(), kit: { ...kitOf("home") } },
    away: { name: name.away, abbr: name.away.slice(0, 3).toUpperCase(), kit: { ...kitOf("away") } },
    goals: [{
      minute: `${g.shot.minute}'`,
      team: g.shot.team, teamAbbr: g.shot.team.slice(0, 3).toUpperCase(), side,
      scorerName: scorerShort(g),
      assister: pass?.[4] ?? null,
      bodyPart: g.shot.body === "Head" ? "header" : /left/i.test(g.shot.body) ? "left foot" : "right foot",
      situation: pen ? "penalty" : free ? "free kick" : "open play",
      assistType: !pass ? "none" : pass[6] === 2 && wide ? "cross" : long > 18 && pass[3] && pass[3][1] < pass[2][1] - 12 ? "through ball" : "pass",
      startXY: { x: g.shot.ball[0], y: g.shot.ball[1] },
      goalMouthTarget: end.x < 32.8 ? "left" : end.x > 35.2 ? "right" : "centre",
      goalMouth: end,
      score: { home: g.x.score[0] + (side === "home" ? 1 : 0), away: g.x.score[1] + (side === "away" ? 1 : 0) },
      ...(carried > 3 ? { carry: carried } : {}),
    }],
  };
}
