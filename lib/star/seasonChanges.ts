/**
 * WHO WENT UP AND DOWN, AND WHAT CHANGED FOR YOU (Everything Left P14 and Q10, Harry's session, 30 Dec 2026).
 *
 * The card on Season Awards. The awards are shown before the season rolls over, so both halves are read ahead of it:
 * the clubs from the ladder the rollover will use (`seasonLadder`), your numbers from a dry run of the rollover itself
 * (`advanceSeason` is pure), so the card can never say something the game then does not do.
 */
import type { CareerDivision } from "./calendar";
import type { CareerState } from "./types";
import { divisionOf, leagueNameFor } from "./calendar";
import { advanceSeason } from "./careerFlow";
import { seasonLadder } from "./promotion";
import { mustMove } from "./relegationOffers";

export interface ClubsMoving { title: string; clubs: string[] }
export interface YourChange {
  label: string;
  /** Absent for money paid once, which has no "before". */
  from?: string | number;
  to: string | number;
  money?: boolean;
  /** Good, bad or neither for you: its colour. */
  tone: "good" | "bad" | "same";
}
export interface SeasonChanges {
  up: ClubsMoving | null;
  down: ClubsMoving | null;
  yours: YourChange[];
  /** Your club, when the numbers only hold if you stay there; null when you have to leave. */
  ifYouStay: string | null;
}

const SKILLS = [["pace", "Pace"], ["power", "Power"], ["aerial", "In the air"]] as const;

/** Who left your league, and who came into it when you play at the very top. */
export function clubsMoving(career: CareerState): Pick<SeasonChanges, "up" | "down"> {
  const o = seasonLadder(career), d = divisionOf(career);
  const to = (div: CareerDivision, clubs: string[]): ClubsMoving | null => clubs.length ? { title: `Up to ${leagueNameFor(div)}`, clubs } : null;
  const drop = (title: string, clubs: string[]): ClubsMoving | null => clubs.length ? { title, clubs } : null;
  switch (d) {
    case "premier": return { up: o.promotedToPremier.length ? { title: "Up from the Championship", clubs: o.promotedToPremier } : null, down: drop("Down", o.relegatedFromPremier) };
    case "championship": return { up: to("premier", o.promotedToPremier), down: drop("Down", o.relegatedFromChampionship) };
    case "league_one": return { up: to("championship", o.promotedToChampionship), down: drop("Down", o.relegatedFromLeagueOne) };
    case "league_two": return { up: to("league_one", o.promotedToLeagueOne), down: drop("Down", o.relegatedFromLeagueTwo) };
    case "national_league": return { up: to("league_two", o.promotedToLeagueTwo), down: drop("Down", o.relegatedFromNationalLeague) };
    case "national_league_north": return { up: to("national_league", o.promotedFromNorth), down: drop("Down", o.relegatedFromNorth) };
    default: return { up: to("national_league", o.promotedFromSouth), down: drop("Down", o.relegatedFromSouth) };
  }
}

/** Only the numbers that are different next season. */
export function yourChanges(career: CareerState): YourChange[] {
  const next = advanceSeason(career, false).career;
  const leaving = mustMove(career) !== null;
  const out: YourChange[] = [];
  const num = (label: string, from: number, to: number, money = false) => {
    if (Math.round(from) !== Math.round(to)) out.push({ label, from: Math.round(from), to: Math.round(to), money, tone: to > from ? "good" : "bad" });
  };
  if (!leaving && !career.placement) {
    if (divisionOf(next) !== divisionOf(career)) {
      out.push({ label: "League", from: leagueNameFor(divisionOf(career)), to: leagueNameFor(divisionOf(next)), tone: next.ladderNews?.yourMove === "relegated" ? "bad" : "good" });
    }
    num("Wage a week", career.contract.wage, next.contract.wage, true);
    num("For each goal", career.contract.goalBonus, next.contract.goalBonus, true);
    num("For each assist", career.contract.assistBonus, next.contract.assistBonus, true);
    const left = [career.contract.seasonsRemaining, next.contract.seasonsRemaining];
    if (left[0] !== left[1]) out.push({ label: "Seasons on your contract", from: left[0], to: Math.max(0, left[1]), tone: left[1] <= 1 ? "bad" : "same" });
    const paid = Math.round(next.money - career.money);
    if (paid > 0) out.push({ label: "Paid to you this summer", to: paid, money: true, tone: "good" });
  }
  out.push({ label: "Age", from: career.player.age, to: next.player.age, tone: "same" });
  for (const [k, label] of SKILLS) num(label, career.skills[k] ?? 0, next.skills[k] ?? 0);
  return out;
}

/** Null when it cannot be read (an old save that had already rolled over): the page simply has no card. */
export function seasonChanges(career: CareerState): SeasonChanges | null {
  if (career.lastSeasonAwardStats?.season !== career.season) return null;
  try {
    return { ...clubsMoving(career), yours: yourChanges(career), ifYouStay: mustMove(career) || career.placement ? null : career.player.club };
  } catch { return null; }
}
