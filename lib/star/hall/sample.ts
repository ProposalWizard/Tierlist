/** MADE-UP LEGENDS for the Hall's test page (/star-hall-dev) and its test: invented players and careers, nobody real. */
import { hallEntryFor, type HallEntry } from "../hallOfFame";
import type { CareerGoal } from "../goalLog";
import { previewCareer, type PreviewShape } from "../retirementPreview";
import { sampleMenuCareer } from "../menu/sampleCareers";
import type { CareerState } from "../types";

interface Who { shape: PreviewShape; seed: number; first: string; last: string; skin: string; hair: string; cut: string; head: string; body: string; number: number; upTo?: number }
const PEOPLE: Who[] = [
  { shape: "legend", seed: 3, first: "Marlon", last: "Adeyo", skin: "deep", hair: "black", cut: "own.k.0..", head: "h1", body: "c2", number: 10 },
  { shape: "oneClub", seed: 5, first: "Tom", last: "Harrowby", skin: "fair", hair: "fair", cut: "own.s.0..", head: "h2", body: "c1", number: 4 },
  { shape: "journeyman", seed: 8, first: "Rafe", last: "Castellan", skin: "tan", hair: "brown", cut: "own.w.0..", head: "h4", body: "c3", number: 9 },
  { shape: "grafter", seed: 2, first: "Jonah", last: "Pell", skin: "brown", hair: "black", cut: "own.c.0..", head: "h1", body: "c3", number: 11 },
  { shape: "legend", seed: 12, first: "Isak", last: "Nordvall", skin: "porcelain", hair: "blond", cut: "own.w.0..", head: "h2", body: "c2", number: 7 },
  { shape: "quiet", seed: 6, first: "Bartholomew", last: "Featherstonehaugh", skin: "olive", hair: "brown", cut: "own.s.0..", head: "h4", body: "c1", number: 23 },
];

/** His best goals: three with a story to tell (none recorded: a made-up career has no films). */
function goals(c: CareerState): CareerGoal[] {
  const last = Math.max(1, c.seasonArchive?.length ?? c.season), club = c.player.club, at = (s: number) => Math.max(1, Math.min(last, s));
  return ([
    { id: "a", season: at(9), week: 31, minute: 90, opponent: "Chelsea", home: false, competition: "Champions League", score: "2-1", how: "volley", distance: 27 },
    { id: "b", season: at(6), week: 20, minute: 71, opponent: "Everton", home: true, competition: "FA Cup", score: "3-0", how: "free kick", distance: 31 },
    { id: "c", season: at(4), week: 12, minute: 88, opponent: "Aston Villa", home: false, competition: "Premier League", score: "1-0", how: "header", distance: 8 },
  ] as Omit<CareerGoal, "club">[]).map((g) => ({ ...g, club }) as CareerGoal);
}

function finished(w: Who): CareerState {
  const c = previewCareer(w.shape, w.seed);
  const player = { ...c.player, firstName: w.first, lastName: w.last, nickname: undefined, skinTone: w.skin, hairColour: w.hair, head3d: w.head, body3d: w.body } as CareerState["player"];
  return { ...c, player, hair: w.cut, squadNumber: w.number, retired: true, goalLog: w.shape === "quiet" ? [] : goals(c), ...(w.shape === "quiet" ? { trophies: [], awards: [], ballonDorWins: 0 } : {}) } as CareerState;
}

export type HallSample = "empty" | "fresh" | "one" | "six";
export const HALL_SAMPLES: { id: HallSample; label: string }[] = [
  { id: "empty", label: "Empty, playing now" }, { id: "fresh", label: "Empty, no career" }, { id: "one", label: "One legend" }, { id: "six", label: "Six legends" },
];
/** Theo Brennan, four seasons in and still going. */
function playingNow(): CareerState { const c = sampleMenuCareer("premier")!; return { ...c, careerStats: { ...c.careerStats, goals: 61, assists: 27, appearances: 118 } }; }
export function sampleHall(s: HallSample): { entries: HallEntry[]; playing: CareerState | null } {
  const n = s === "one" ? 1 : s === "six" ? PEOPLE.length : 0;
  return { entries: PEOPLE.slice(0, n).map((w, i) => ({ ...hallEntryFor(finished(w), 1_790_000_000_000 - i * 86_400_000), id: `sample-${i + 1}` })), playing: s === "fresh" ? null : playingNow() };
}
