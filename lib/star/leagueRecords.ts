/**
 * YOUR LEAGUE'S OWN RECORDS (Everything Left V25, 30 Dec 2026): most goals and most assists in one season of the league
 * you play in, so a League Two player has something to chase. The Premier League keeps its own list (records.ts).
 *
 * The holder is the best of two lists the game already has: the real top scorers in data/competition-history (every row
 * has a source there) and the seasons played in this career. A real list shorter than MIN_REAL seasons is no record, so
 * it is left out: then the best of this career's seasons counts, and before the first one there is no record yet.
 */
import type { CareerState } from "./types";
import { divisionOf, leagueNameFor, seasonStartYear } from "./calendar";
import { leagueBestKey } from "./records";
import { compHistoryFor } from "./world/history";
import { careerFirstYear, loadRealHistory, type HistoryLine } from "./world/realHistory";

export const MIN_REAL = 10;

export interface RecordHolder { name: string; club: string; n: number; season: string; real: boolean }
export interface LeagueRecord {
  id: "goals" | "assists";
  label: string;
  /** Null: nobody has set it yet. */
  holder: RecordHolder | null;
  /** Yours this season, and your best season in this league. */
  now: number;
  best: number;
}

/** Pure: the two records from the real list and the career. */
export function leagueRecordsFrom(career: CareerState, real: HistoryLine[]): LeagueRecord[] {
  const division = divisionOf(career), comp = leagueNameFor(division), startYear = career.player.startYear || 2027, start = careerFirstYear(startYear);
  const labelOf = (n: number) => { const y = seasonStartYear(startYear, n); return `${y}-${String((y + 1) % 100).padStart(2, "0")}`; };
  const you = `${career.player.firstName} ${career.player.lastName}`;
  return (["goals", "assists"] as const).map((id) => {
    const field = id === "goals" ? "scorers" : "assisters";
    // A real season your career plays itself is not counted twice.
    const old = real.filter((r) => r.year < start && r[field]?.length);
    const all: RecordHolder[] = [
      ...(old.length >= MIN_REAL ? old : []).flatMap((r) => r[field]!.map((x) => ({ ...x, season: r.label, real: true }))),
      ...compHistoryFor(career, comp).filter((r) => r.season < career.season)
        .flatMap((r) => (r[field] ?? []).map((x) => ({ ...x, season: labelOf(r.season), real: false }))),
    ];
    // First to a number keeps it: the real ones come first in the list and only a higher one takes over.
    const holder = all.reduce<RecordHolder | null>((a, b) => (!a || b.n > a.n || (b.n === a.n && a.name !== you && b.name === you) ? b : a), null);
    const now = career.leagueSeasonStats?.[id] ?? 0;
    return { id, label: id === "goals" ? "Most goals in a season" : "Most assists in a season", holder, now, best: Math.max(now, career.personalBests?.[leagueBestKey(division, id)] ?? 0) };
  });
}

/** The records of the league you are in; [] in the Premier League. */
export async function loadLeagueRecords(career: CareerState): Promise<LeagueRecord[]> {
  if (divisionOf(career) === "premier") return [];
  return leagueRecordsFrom(career, await loadRealHistory(leagueNameFor(divisionOf(career))));
}
