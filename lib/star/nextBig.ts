/**
 * THE NEXT BIG THING (24 Dec 2026, from the full playtest): one line on Home
 * that always says what you are close to. "3 goals from a League One scout",
 * "2 wins from the promotion places", "1 win from safety". Every line is read
 * from the real career; the closest one wins.
 *
 * Pure: no React.
 */
import type { CareerState } from "./types";
import { divisionOf, leagueNameFor, relegationPlaces, DIVISION_ORDER, type CareerDivision } from "./calendar";
import { sortLeague } from "./season";
import { levelOf, seasonReport } from "./transferInterest";
import { rivalLine } from "./goldenRival";

export interface NextBig { id: "scout" | "promotion" | "title" | "europe" | "safety" | "rival" | "goals"; text: string; /** How far off, small = close. */ steps: number }

/** Clubs that go straight up from each division (promotion.ts). */
const UP: Partial<Record<CareerDivision, number>> = {
  championship: 2, league_one: 2, league_two: 3, national_league: 1, national_league_north: 1, national_league_south: 1,
};
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

function divisionAt(level: number): CareerDivision | null {
  return DIVISION_ORDER.find((d) => levelOf(d) === level) ?? null;
}

/** Goals in your next match or two that would bring scouts from a league higher. */
function scoutLine(career: CareerState): NextBig | null {
  const own = levelOf(divisionOf(career));
  const now = seasonReport(career);
  if (now.apps < 8 || own + now.ceiling >= 5) return null;
  for (let n = 1; n <= 6; n++) {
    const s = career.seasonStats;
    const later = seasonReport({ ...career, seasonStats: { ...s, goals: s.goals + n, appearances: s.appearances + 1 } });
    if (later.ceiling > now.ceiling) {
      const d = divisionAt(own + later.ceiling);
      return d ? { id: "scout", text: `${plural(n, "goal")} from a ${leagueNameFor(d)} scout`, steps: n } : null;
    }
  }
  return null;
}

/** Wins that close a gap in points (level on points is not past them). */
const winsFor = (gap: number) => Math.floor(gap / 3) + 1;

function tableLine(career: CareerState): NextBig | null {
  const div = divisionOf(career);
  const table = sortLeague(career.league ?? []);
  const at = table.findIndex((t) => t.name === career.player.club);
  const me = table[at];
  if (!me || me.played < 6) return null;
  // The league is over (the summer: play-offs, a World Cup): nothing left to hold on to or to win in it.
  const left = 2 * (table.length - 1) - me.played;
  if (left <= 0) return null;
  const gapTo = (place: number) => (table[place - 1]?.points ?? 0) - me.points;
  // The bottom first: it matters more than anything above.
  const safe = table.length - relegationPlaces(div);
  if (at + 1 > safe) {
    const w = winsFor(gapTo(safe));
    return w <= 4 ? { id: "safety", text: `${plural(w, "win")} from safety`, steps: Math.max(1, w - 1) } : null;
  }
  const up = UP[div];
  if (up) {
    if (at + 1 <= up) return left <= 12 ? { id: "promotion", text: `Going up: ${plural(left, "game")} to hold on`, steps: 2 } : null;
    const w = winsFor(gapTo(up));
    return w <= 4 ? { id: "promotion", text: `${plural(w, "win")} from the promotion places`, steps: w } : null;
  }
  if (at === 0) return left <= 12 ? { id: "title", text: `Top of the league: ${plural(left, "game")} to hold on`, steps: 1 } : null;
  const title = winsFor(gapTo(1));
  if (title <= 3) return { id: "title", text: `${plural(title, "win")} from the top of the league`, steps: title };
  if (at + 1 > 4) {
    const w = winsFor(gapTo(4));
    if (w <= 3) return { id: "europe", text: `${plural(w, "win")} from the Champions League places`, steps: w };
  }
  return null;
}

/** The next round number of career goals (25, 50, 100, then every 50). Always there, so Home always has a line. */
function goalsLine(career: CareerState): NextBig | null {
  const g = (career.careerStats?.goals ?? 0);
  const next = [10, 25, 50, 75, 100].find((n) => n > g) ?? Math.ceil((g + 1) / 50) * 50;
  const off = next - g;
  if (g === 0) return { id: "goals", text: "Score your first goal", steps: 0.5 };
  return { id: "goals", text: `${plural(off, "goal")} from ${next} in your career`, steps: off + 0.5 };
}

/** The closest big thing, or null. */
export function nextBigThing(career: CareerState): NextBig | null {
  const all: (NextBig | null)[] = [];
  for (const f of [tableLine, scoutLine, rivalLine, goalsLine]) { try { all.push(f(career)); } catch { /* an odd old save: no line */ } }
  const got = all.filter((x): x is NextBig => !!x);
  return got.sort((a, b) => a.steps - b.steps)[0] ?? null;
}
