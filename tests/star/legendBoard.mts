/**
 * THE LEADERBOARD OF RETIRED CAREERS (lib/star/legendBoard.ts).
 *  1. Every honest made-up career passes the checks and scores 0 to 1000.
 *  2. Edited careers are turned away, one edit at a time.
 *  3. Rude or odd names are turned away; ordinary ones from anywhere are not.
 *  4. The order: score, then Golden Balls, trophies, goals.
 * Run: npx tsx tests/star/legendBoard.mts
 */
import { boardLine, boardProblem, publicNameOk, rankBoard } from "../../lib/star/legendBoard";
import { PREVIEW_SHAPES, previewCareer } from "../../lib/star/retirementPreview";
import { hallEntryFor } from "../../lib/star/hallOfFame";
import type { CareerState } from "../../lib/star/types";

let fails = 0;
const check = (ok: boolean, what: string) => { if (!ok) { fails++; console.log("FAIL", what); } };

for (const { id } of PREVIEW_SHAPES) for (const seed of [1, 2, 3]) {
  // What the server reads: the slimmed copy the Hall keeps.
  const c = { ...hallEntryFor(previewCareer(id, seed), 1).career, retired: true };
  const why = boardProblem(c), l = boardLine(c);
  check(why === null, `${id} ${seed} is allowed on (${why})`);
  check(Number.isInteger(l.score) && l.score >= 0 && l.score <= 1000, `${id} ${seed} scores 0 to 1000 (${l.score})`);
  if (seed === 1) console.log(`${id}: ${l.score} · ${l.name} · ${l.club} · ${l.goals} goals · ${l.trophies} trophies · ${l.goldenBalls} Golden Balls`);
}

const base = { ...previewCareer("legend", 1), retired: true } as CareerState;
const edits: [string, Partial<CareerState>][] = [
  ["not retired", { retired: false }],
  ["9,000 goals", { careerStats: { ...base.careerStats, goals: 9000 } }],
  ["goals typed as words", { careerStats: { ...base.careerStats, goals: "500" as unknown as number } }],
  ["minus goals", { careerStats: { ...base.careerStats, goals: -1 } }],
  ["5,000 games", { careerStats: { ...base.careerStats, appearances: 5000 } }],
  ["80 seasons", { season: 80 }],
  ["50 Golden Balls", { ballonDorWins: 50 }],
  ["the same cup twice in a season", { trophies: [...base.trophies, { season: 1, competition: "FA Cup", club: "X" }, { season: 1, competition: "FA Cup", club: "X" }] }],
  ["2,000 caps", { caps: 2000 }],
];
for (const [what, patch] of edits) check(boardProblem({ ...base, ...patch } as CareerState) !== null, `turned away: ${what}`);

for (const n of ["Sam Rivers", "Zoë O'Brien", "José María Núñez", "Jean-Luc Traoré", "Ødegård Å", "Scunthorpe Dan", "Dick Turner"]) check(publicNameOk(n), `allowed: ${n}`);
for (const n of ["", "A", "Fuck Off", "F.u.c.k You", "Sh1t Head", "http://x.com", "Call 07700900123", "<b>Bob</b>", "x".repeat(41)]) check(!publicNameOk(n), `turned away: ${n}`);

const row = (score: number, goldenBalls: number, trophies: number, goals: number) => ({ name: "x", club: "x", title: "x", score, goldenBalls, trophies, goals });
const r = rankBoard([row(900, 1, 1, 1), row(1000, 2, 9, 500), row(1000, 3, 1, 1), row(1000, 2, 9, 501)]);
check(r.map((x) => `${x.score}/${x.goldenBalls}/${x.goals}`).join(" ") === "1000/3/1 1000/2/501 1000/2/500 900/1/1", "best first, ties split");
check(r.map((x) => x.rank).join() === "1,2,3,4", "ranks 1 to 4");

console.log(fails ? `${fails} FAILED` : "legendBoard: all held");
process.exit(fails ? 1 : 0);
