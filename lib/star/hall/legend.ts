/**
 * ONE LEGEND, READY TO SHOW: everything the three new Halls draw, read from a career in the Hall (or from the one you are
 * still playing: `onTheWay`). Pure, tested in tests/star/hallLooks.mts. It only reads: what a finished career stores
 * (lib/star/hallOfFame.ts) is not touched, and anything an old career never recorded is left out, never guessed.
 */
import type { CareerState } from "../types";
import type { HallEntry } from "../hallOfFame";
import { hallCardFor } from "../hallOfFame";
import { careerOverview, HONOUR_ORDER } from "../careerOverview";
import { bestGoals, goalHowLabel, type CareerGoal } from "../goalLog";
import { seasonStartYear, hasClub } from "../calendar";
import { kitDesign, type KitDesign } from "../menu/career/look";
import { trophyMetal, trophyShape, winsOf, type TrophyShape } from "../home3d/trophies";
import { CLUB_SHORT_NAMES } from "../clubs";

export interface LegendTrophy {
  name: string; count: number; shape: TrophyShape; metal: "gold" | "silver";
  /** Its picture in public/star/hall (one of ours, never a real trophy's). */
  pic: string;
}
export interface LegendClub { club: string; short: string; years: string; seasons: number; apps: number; goals: number; assists: number; trophies: number; kit: KitDesign }
export interface LegendMoment { id: string; big: string; line: string; goal?: CareerGoal }

export interface Legend {
  id: string;
  /** Null while the career is still being played. */
  entry: HallEntry | null;
  career: CareerState;
  onTheWay: boolean;
  first: string; last: string; name: string;
  /** "Golden Ball winner", "Club legend"… For a career still going: the season he is in. */
  title: string;
  years: string;
  position: string; nation: string; age: number;
  club: string; clubShort: string; number: number | null; kit: KitDesign;
  seasons: number; apps: number; goals: number; assists: number; caps: number;
  /** Everything won with a team; the Golden Balls; every single prize as well. */
  trophyCount: number; balls: number;
  trophies: LegendTrophy[];
  clubs: LegendClub[];
  moments: LegendMoment[];
}

export const shortClubName = (club: string) => CLUB_SHORT_NAMES[club] ?? club.replace(/\s+(FC|AFC)$/i, "").replace(/^(FC|AFC)\s+/i, "");

/** The pictures made for the Hall (tools/hall/trophies.py): a shape in the metal it comes in. */
const MADE: Record<TrophyShape, ("gold" | "silver")[]> = { cup: ["gold", "silver"], jug: ["silver"], ball: ["gold"], globe: ["gold"], boot: ["gold"], star: ["gold"], plaque: ["gold"] };
export function trophyPicture(name: string): string {
  const shape = trophyShape(name), metal = trophyMetal(name);
  return shape === "ball" ? "/star/hall/ball.webp" : `/star/hall/${shape}-${MADE[shape].includes(metal) ? metal : MADE[shape][0]}.webp`;
}
/** How tall each stands beside the others (the Golden Ball is the one that matters). */
export const TROPHY_TALL: Record<TrophyShape, number> = { ball: 1.16, jug: 1, globe: 0.94, star: 0.98, cup: 0.86, plaque: 0.78, boot: 0.5 };

const PERSONAL = ["Golden Boot", "Player of the Season", "Young Player of the Season", "Assist King", "Golden Glove", "Player of the Month"];
const rank = (n: string) => { const i = [...HONOUR_ORDER, ...PERSONAL].indexOf(n); return i < 0 ? 99 : i; };

export function legendTrophies(career: CareerState): LegendTrophy[] {
  return Array.from(winsOf({ trophies: career.trophies ?? [], awards: career.awards ?? [], ballonDorWins: career.ballonDorWins ?? 0 }))
    .sort((a, b) => rank(a[0]) - rank(b[0]) || b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count, shape: trophyShape(name), metal: trophyMetal(name), pic: trophyPicture(name) }));
}

const HOW: [RegExp, string][] = [[/free/i, "Free kick"], [/pen/i, "Penalty"], [/bicycle|overhead/i, "Overhead kick"], [/volley/i, "Volley"], [/header|head/i, "Header"]];
function goalMoment(g: CareerGoal): LegendMoment {
  const what = HOW.find(([r]) => r.test(g.how ?? ""))?.[1] ?? (g.finish === "chip" ? "Chip" : g.finish === "curl" ? "Curler" : g.how ? goalHowLabel(g.how) : "Goal");
  const [us, them] = g.score.split("-").map(Number);
  const end = Number.isFinite(us) && Number.isFinite(them) ? ` ${us > them ? "Won" : us < them ? "Lost" : "Drew"} ${us}-${them}` : "";
  return { id: g.id, big: typeof g.distance === "number" && g.distance >= 16 ? `${Math.round(g.distance)} m` : `${g.minute}'`, line: `${what} v ${shortClubName(g.opponent)}.${end}`, goal: g };
}

/** The best of it, biggest first: his best goals, then the records he set. Five at most. */
function momentsOf(career: CareerState): LegendMoment[] {
  const out = bestGoals(career.goalLog ?? [], 3).map(goalMoment);
  const b = career.careerBests ?? {};
  const seen = out.some((m) => m.goal && b.furthestGoal && Math.round(m.goal.distance ?? 0) === b.furthestGoal.metres);
  if (b.furthestGoal && !seen) out.push({ id: "far", big: `${b.furthestGoal.metres} m`, line: `Longest goal, v ${shortClubName(b.furthestGoal.opponent)}` });
  if (b.mostGoalsMatch && b.mostGoalsMatch.goals > 1) out.push({ id: "match", big: String(b.mostGoalsMatch.goals), line: `Goals in one match, v ${shortClubName(b.mostGoalsMatch.opponent)}` });
  if (b.mostGoalsSeason && b.mostGoalsSeason.goals > 0) out.push({ id: "season", big: String(b.mostGoalsSeason.goals), line: "Goals in his best season" });
  if (career.careerStats?.hatTricks > 0) out.push({ id: "hats", big: String(career.careerStats.hatTricks), line: career.careerStats.hatTricks === 1 ? "Hat-trick" : "Hat-tricks" });
  return out.slice(0, 5);
}

function build(career: CareerState, entry: HallEntry | null): Legend {
  const p = career.player, card = entry?.card ?? hallCardFor(career), live = !career.retired;
  let clubs: LegendClub[] = [];
  try {
    clubs = careerOverview(career, { calendarYears: true }).clubs.filter((c) => c.club).map((c) => ({
      club: c.club, short: shortClubName(c.club), years: c.years, seasons: c.seasons, apps: c.apps, goals: c.goals, assists: c.assists,
      trophies: c.trophies.reduce((n, t) => n + t.count, 0), kit: kitDesign(c.club, career.clubKits),
    }));
  } catch { /* a very odd save: no list of clubs */ }
  const club = (live ? (hasClub(career) ? p.club : "") : card.mainClub) || "";
  const y = seasonStartYear(card.firstYear, 1), end = y + Math.max(1, card.seasons);
  const first = (p.firstName ?? "").trim(), last = (p.lastName ?? "").trim();
  return {
    id: entry?.id ?? "on-the-way", entry, career, onTheWay: live,
    first, last: last || first, name: card.name || last || first || "Your player",
    title: live ? `Season ${career.season}` : card.title || "Retired",
    years: live ? `${y}–` : `${y}–${end}`,
    position: card.position, nation: card.nation, age: p.age,
    club, clubShort: club ? shortClubName(club) : "No club yet", number: club ? career.squadNumber ?? 9 : null, kit: kitDesign(club, career.clubKits),
    seasons: card.seasons, apps: card.apps, goals: card.goals, assists: card.assists, caps: career.caps ?? 0,
    trophyCount: card.trophies, balls: card.ballonDors, trophies: legendTrophies(career), clubs, moments: momentsOf(career),
  };
}

export const legendOf = (entry: HallEntry): Legend => build(entry.career, entry);
/** His career as his picture reads it (lib/star/youPicture/look.ts): in the shirt of the club he is remembered for. The Hall keeps
 *  a career without its league table (hallOfFame.ts slimCareer), which reads as a man with no club, in a plain white shirt. */
export const inHisShirt = (l: Legend): CareerState => (l.onTheWay || !l.club ? l.career : { ...l.career, player: { ...l.career.player, club: l.club }, league: l.career.league?.length ? l.career.league : ([{}] as never) });
/** The career you are playing now, as the next place in the Hall. Null when there is none, or it is already finished. */
export function legendOnTheWay(career: CareerState | null | undefined): Legend | null {
  if (!career?.player || career.retired) return null;
  try { return build(career, null); } catch { return null; }
}

/** The Hall in the order you walk it: newest first, then the next place (yours on the way, or an empty one). */
export interface HallRoom { legends: Legend[]; next: Legend | null }
export function hallRoom(entries: readonly HallEntry[], playing: CareerState | null | undefined): HallRoom {
  const legends: Legend[] = [];
  for (const e of entries) { try { legends.push(legendOf(e)); } catch { /* one broken career never shuts the Hall */ } }
  return { legends, next: legendOnTheWay(playing) };
}

/** "1 trophy", "12 trophies". */
export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;
