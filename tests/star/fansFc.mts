/**
 * tests/star/fansFc.mts — Fans FC's pure parts (Harry, 1 Dec 2026):
 * the shirt-name filter, the table maths, the vote logic, and that a matchday
 * is played by the career's own sim (season.ts), the same every time for a seed.
 */
import { checkShirtName, hasBlockedWord, parsePosition, NAME_MAX } from "@/lib/fansFc/names";
import { checkNewVote, currentVote, decided, validWinner, winnerOf, type FansVote } from "@/lib/fansFc/votes";
import { FANS, LEAGUE_CLUBS, LEAGUE_LEVEL, MATCHDAYS, OPPONENTS, computeTable, opponentStrength, resultWord } from "@/lib/fansFc/league";
import { FIXTURES, asLeagueSquad, playMatchday } from "@/lib/fansFc/play";
import { DIVISION_LEVEL } from "@/lib/star/world/clubRating";
import * as CLUBS from "@/lib/star/clubs";
import type { FansMatch, FansPlayer } from "@/lib/fansFc/types";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };

console.log("Shirt names");
ok(checkShirtName("  Big   Dave ").ok && (checkShirtName("  Big   Dave ") as { name: string }).name === "Big Dave", "spaces tidied");
ok(checkShirtName("Zoë 10").ok, "accents and numbers are fine");
ok(!checkShirtName("").ok && !checkShirtName("   ").ok && !checkShirtName(42).ok, "empty or not text is refused");
ok(checkShirtName("A".repeat(NAME_MAX)).ok && !checkShirtName("A".repeat(NAME_MAX + 1)).ok, `${NAME_MAX} characters at most`);
ok(!checkShirtName("Dave!").ok && !checkShirtName("<b>x</b>").ok && !checkShirtName("@everyone").ok, "only letters, numbers and spaces");
ok(!checkShirtName("123").ok, "at least one letter");
for (const bad of ["shit", "Sh1t Head", "s h i t", "FUCK", "hitler fan", "Big Rapist"]) ok(!checkShirtName(bad).ok, `"${bad}" is blocked`);
for (const good of ["Arsenal Andy", "Essex Boy", "Dickson", "Hancock", "Fagan", "Scunthorpe Sam", "Draper", "Grape", "Torpedo", "Badminton"]) ok(checkShirtName(good).ok, `"${good}" is allowed`);
ok(hasBlockedWord("s e x") && !hasBlockedWord("Sussex"), "spaced-out short words caught, place names not");
ok(parsePosition("fwd") === "FWD" && parsePosition("striker") === null, "positions: GK/DEF/MID/FWD only");

console.log("Votes");
const v = checkNewVote("  What should we be called? ", "Fans FC\n\nTikTok Town\n KIB United ");
ok(v.ok && v.options.length === 3 && v.question === "What should we be called?", "question and options tidied, blank lines dropped");
ok(!checkNewVote("Q?", ["one"]).ok, "one option is not a vote");
ok(!checkNewVote("Q?", ["A", "a"]).ok, "two options the same are refused");
ok(!checkNewVote("", ["A", "B"]).ok, "a question is needed");
const vote = (day: number, w: number | null, at = "2026-12-01T10:00:00Z"): FansVote => ({ id: `v${day}${at}`, day, question: `Q${day}`, options: ["A", "B", "C"], winning_option: w, source_note: null, created_at: at });
ok(validWinner(vote(1, null), 2) && !validWinner(vote(1, null), 3) && !validWinner(vote(1, null), 1.5), "the winner must be one of the options");
ok(winnerOf(vote(1, 1)) === "B" && winnerOf(vote(1, null)) === null, "winner words, or none while open");
ok(currentVote([vote(1, 0), vote(3, null), vote(2, 1)])?.day === 3, "the page shows the newest day's vote");
ok(currentVote([vote(2, null, "2026-12-02T09:00:00Z"), vote(2, null, "2026-12-02T18:00:00Z")])?.created_at === "2026-12-02T18:00:00Z", "two on one day: the later one");
ok(decided([vote(1, 0), vote(2, null), vote(3, 2)]).map((x) => x.day).join() === "3,1", "decided votes, newest first");

console.log("The league");
ok(LEAGUE_LEVEL === DIVISION_LEVEL.step3, "the league sits at the game's lowest ladder level");
ok(MATCHDAYS === 30 && LEAGUE_CLUBS.length === 16, "16 clubs, 30 matchdays");
const real = new Set(Object.values(CLUBS).filter((v): v is readonly string[] => Array.isArray(v) && typeof v[0] === "string").flat().map((c) => c.toLowerCase()));
ok(OPPONENTS.every((c) => !real.has(c.toLowerCase())), "no opponent is a real club on the game's ladder");
ok(OPPONENTS.every((c) => opponentStrength(c) >= 46 && opponentStrength(c) <= 54), "opponents rated 46 to 54");
for (let d = 1; d <= MATCHDAYS; d++) {
  const n = FIXTURES.filter((f) => f.week === d && (f.home === FANS || f.away === FANS)).length;
  if (n !== 1) ok(false, `day ${d}: Fans FC plays exactly once (got ${n})`);
}
ok(true, "Fans FC plays exactly once every day");

console.log("Table maths");
const m = (day: number, opponent: string, home: boolean, gf: number, ga: number, others: FansMatch["events"]["others"] = []): FansMatch =>
  ({ day, opponent, home, goals_for: gf, goals_against: ga, scorers: [], events: { goals: [], others, seed: 1, strength: 47, opponentStrength: 50 } });
const t = computeTable([
  m(1, "Red Lion FC", true, 2, 1, [{ home: "Inter Mildew", away: "Real Ale Madrid", hs: 0, as: 0 }]),
  m(2, "Inter Mildew", false, 0, 3),
], "Tok Town");
const us = t.find((r) => r.isFans)!;
ok(us.club === "Tok Town" && us.played === 2 && us.won === 1 && us.lost === 1 && us.points === 3 && us.gf === 2 && us.ga === 4 && us.gd === -2, "our row: P2 W1 L1, 2-4, 3 points");
const im = t.find((r) => r.club === "Inter Mildew")!;
ok(im.played === 2 && im.won === 1 && im.drawn === 1 && im.points === 4 && im.gf === 3, "the rest of the round counts too");
ok(t[0].club === "Inter Mildew", "most points on top");
ok(t.length === 16 && t.filter((r) => r.played === 0).length === 12, "every club listed, even before it plays");
ok(t.reduce((s, r) => s + r.gf, 0) === t.reduce((s, r) => s + r.ga, 0), "goals for = goals against across the league");
ok(resultWord({ goals_for: 1, goals_against: 1 }) === "D" && resultWord({ goals_for: 0, goals_against: 2 }) === "L", "W / D / L");

console.log("A matchday, played by the career's sim");
const squad: FansPlayer[] = [
  ["k", "Keeper Kev", "GK"], ["d1", "Dan", "DEF"], ["m1", "Mo", "MID"], ["f1", "Big Dave", "FWD"], ["f2", "Sid", "FWD"], ["p", "Pending Pete", "FWD"],
].map(([id, display_name, position], i) => ({ id, display_name, position: position as FansPlayer["position"], shirt_number: i + 1, joined_at: "2026-12-01", status: id === "p" ? "pending" : "approved" }));
ok(asLeagueSquad(squad, 47).players.length === 5 && asLeagueSquad(squad, 47).players[0].position === "GK", "only approved names play; the keeper first");
const a = playMatchday({ day: 1, strength: 47, squad, seed: 1234 })!;
const b = playMatchday({ day: 1, strength: 47, squad, seed: 1234 })!;
ok(JSON.stringify(a) === JSON.stringify(b), "same seed, same match");
ok(a.scorers.length === a.goals_for && a.events.goals.length === a.goals_for + a.goals_against, "every goal is listed");
ok(a.scorers.every((g) => g.squad_id === null || ["k", "d1", "m1", "f1", "f2"].includes(g.squad_id)), "scorers come from the approved squad");
ok(a.events.others.length === 7, "the other 7 games of the round are played");
ok(playMatchday({ day: 31, strength: 47, squad, seed: 1 }) === null && playMatchday({ day: 0, strength: 47, squad, seed: 1 }) === null, "no day 0 or 31");
const empty = playMatchday({ day: 2, strength: 60, squad: [], seed: 99 })!;
ok(empty.scorers.length === empty.goals_for && empty.scorers.every((g) => g.squad_id === null), "an empty squad's goals go to a trialist");
// Strength matters: over 400 games a 60 side beats a 40 side's record.
let strong = 0, weak = 0;
for (let s = 0; s < 200; s++) { strong += playMatchday({ day: 1, strength: 60, squad, seed: s })!.goals_for; weak += playMatchday({ day: 1, strength: 40, squad, seed: s })!.goals_for; }
ok(strong > weak * 1.5, `squad strength matters (${strong} goals at 60 v ${weak} at 40)`);
// A whole season adds up.
const season: FansMatch[] = [];
for (let d = 1; d <= MATCHDAYS; d++) season.push(playMatchday({ day: d, strength: 50, squad, seed: d * 7 })!);
const full = computeTable(season, "Fans FC");
ok(full.every((r) => r.played === 30), "after 30 days every club has played 30");

if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log("\nAll Fans FC checks passed.");
