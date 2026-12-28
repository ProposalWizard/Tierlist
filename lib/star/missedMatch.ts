/**
 * THE MATCH YOU WATCHED FROM THE STANDS (card L3, Dec 2026).
 *
 * A match you missed used to be a bare score. Its goals now belong to men on
 * the two team sheets, picked the way the played match picks them, and
 * careerFlow's simulateMissedFixture credits them like any other goal. And the
 * card after it says why you were out, off the same facts `selectionFor`
 * decides on, with one thing that helps.
 *
 * Pure. Tests: tests/star/missedMatch.mts.
 */
import type { CareerState, Fixture, GoalEvent, OppGoalEvent } from "./types";
import { mulberry32 } from "./season";
import { isBan } from "./injurySwitch";
import { pickSquadScorer, pickSquadAssist } from "./squadData";
import { startingTeammateRoles, onPitchToday, fillMissingFromFullRoster, opponentStartingXI } from "./teamsheet";
import { selectionFor, recentForm, MIN_ENERGY_TO_SUB } from "./selection";

export interface MissedGoals { goalEvents: GoalEvent[]; oppGoalEvents: OppGoalEvent[] }

/** `n` different minutes, in order. */
function minutes(n: number, rng: () => number): number[] {
  const at = new Set<number>();
  while (at.size < n) at.add(1 + Math.floor(rng() * 90));
  return Array.from(at).sort((a, b) => a - b);
}

/**
 * Who scored. `us`/`them` is the score from your side. Its own random stream,
 * so no other result of the week moves. A side with no team sheet to read (an
 * international, a club with no squad) comes back with no names.
 */
export function missedMatchGoals(career: CareerState, fixture: Fixture, us: number, them: number): MissedGoals {
  const none: MissedGoals = { goalEvents: [], oppGoalEvents: [] };
  if (fixture.kind === "international" || us + them === 0) return none;
  const rng = mulberry32((career.season * 7349 + career.week * 131 + fixture.week * 17 + 90210) >>> 0);
  const when = minutes(us + them, rng);
  // Which of those minutes are yours.
  const mine = new Set<number>();
  while (mine.size < us) mine.add(when[Math.floor(rng() * when.length)]);
  const roles = us ? startingTeammateRoles(career, fixture) : null;
  const ours = us ? onPitchToday(fillMissingFromFullRoster(career.squad ?? [], roles, career), roles) : [];
  const theirs = them ? (opponentStartingXI(career, fixture) ?? []).map((p) => ({ id: p.id, name: p.name, position: p.role })) : [];
  const out: MissedGoals = { goalEvents: [], oppGoalEvents: [] };
  for (const minute of when) {
    if (mine.has(minute)) {
      const s = pickSquadScorer(ours, rng);
      if (!s) continue;
      const a = pickSquadAssist(ours, s.id, rng);
      out.goalEvents.push({ minute, scorer: s.name, isUserGoal: false, ...(a ? { assist: a.name } : {}) });
    } else {
      const s = pickSquadScorer(theirs, rng);
      if (!s) continue;
      const a = pickSquadAssist(theirs, s.id, rng);
      out.oppGoalEvents.push({ minute, scorerId: s.id, scorer: s.name, ...(a ? { assistId: a.id, assist: a.name } : {}) });
    }
  }
  return out;
}

export interface WhyOut { why: string; back: string | null }

/**
 * Why you were out, and the way back. Read BEFORE the match is counted: the
 * week that follows softens the manager and tops your energy up. Null when you
 * were not left out at all.
 */
export function whyOut(career: CareerState): WhyOut | null {
  const v = selectionFor(career);
  if (v.away || v.watch) return { why: v.reason, back: null };
  if (career.injury) {
    const left = career.injury.weeksRemaining - 1;
    const banned = isBan(career.injury);
    return {
      why: banned ? "You're banned." : /serious/i.test(career.injury.note) ? "You're injured, and it's a bad one." : "You're injured.",
      back: left <= 0 ? "You're free to play the next one." : `${left} more week${left === 1 ? "" : "s"}, then you can be picked.`,
    };
  }
  if (v.status !== "Squad") return null;
  if (selectionFor({ ...career, energy: 100 }).status !== "Squad") {
    return {
      why: `You had ${Math.round(career.energy)} energy. He won't put anybody on the bench under ${MIN_ENERGY_TO_SUB}.`,
      back: "Rest, or drink a can before the next one.",
    };
  }
  // Which of the four things he goes by is costing you most, against a player
  // who is getting picked (selectionStanding's own weights).
  const form = recentForm(career.form);
  const cost = {
    boss: (55 - career.relationships.boss) * 0.4,
    form: (6.6 - form) * 10 * 0.35,
    fit: (75 - career.matchFitness) * 0.1,
    stars: ((2.5 - career.starRating) / 5) * 100 * 0.15,
  };
  const worst = (Object.keys(cost) as (keyof typeof cost)[]).sort((a, b) => cost[b] - cost[a])[0];
  const games = Math.min(3, career.form.length);
  switch (worst) {
    case "form": return {
      why: `Your last ${games === 1 ? "game" : `${games} games`} averaged ${(career.form.slice(0, 3).reduce((a, b) => a + b, 0) / Math.max(1, games)).toFixed(1)}.`,
      back: "Get the manager on side and he'll give you the bench again. Then play well when you come on.",
    };
    case "fit": return { why: "You're not match fit. You haven't played enough.", back: "Get the manager on side. Every game you play after that sharpens you up." };
    case "stars": return { why: "He thinks the others are better than you.", back: "Train. The better you get, the harder you are to leave out." };
    default: return {
      why: `The manager's gone off you. You're on ${Math.round(career.relationships.boss)} out of 100 with him.`,
      back: "Open Relationships on your phone and play his game. He comes round a little every week too.",
    };
  }
}
