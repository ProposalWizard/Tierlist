/**
 * THE SEASON'S SHAPE (job J, 28 Nov 2026; lib/star/life/seasonShape.ts).
 *
 *  1. Every phase word, true in its weeks and false outside them, in the Premier League (38 rounds)
 *     and League Two (46), read off the real calendar; and by fraction with no start year.
 *  2. The table words: position, teams, points, gapTop, lead, gapSafety, clearOfDrop, gapPlayoffs,
 *     gamesLeft, form, topOfLeague, inDropZone, inPlayOffs, inPromotion, from a real table.
 *  3. thisSeason: true in the season a story started, false the season after.
 *  4. {season.*} in a line: "3rd", the gaps, the form line; the checker fails an unknown key.
 *  5. The parser fails an unknown phase; old saves (no table) read 0s and no crash.
 *
 *   npx tsx tests/star/lifeSeason.mts
 */
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: () => null, length: 0 } as Storage;

const { parseCond, holds } = await import("../../lib/star/life/cond.ts");
const { ctxFor, factsOf } = await import("../../lib/star/life/facts.ts");
const { freshLife } = await import("../../lib/star/life/people.ts");
const { fillLine } = await import("../../lib/star/life/text.ts");
const S = await import("../../lib/star/life/seasonShape.ts");
const { validateArcBook } = await import("../../lib/star/life/validateArcs.ts");
const BOOK = await import("../../lib/star/life/arcBook.ts");
const { makeInitialCareer } = await import("../../lib/star/careerFlow.ts");
const { PREMIER_LEAGUE_CLUBS, LEAGUE_TWO_CLUBS } = await import("../../lib/star/clubs.ts");
import type { CareerState, StarPlayer, CareerDivision, LeagueTeam } from "../../lib/star/types";
import type { LifeArc } from "../../lib/star/life/types";

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log("FAIL", msg); } else if (process.env.V) console.log("ok  ", msg); };

function career(div: CareerDivision = "premier", clubs: readonly string[] = PREMIER_LEAGUE_CLUBS, startYear: number | undefined = 2027): CareerState {
  const player = { firstName: "Sam", lastName: "Carter", age: 22, skinTone: "light", club: clubs[0], clubBadge: null, position: "ST", nationality: "England", startYear } as StarPlayer;
  const c = makeInitialCareer(player, [...clubs], div);
  return { ...c, season: 2, week: 1 };
}
const on = (c: CareerState, cond: string, v2?: Parameters<typeof ctxFor>[4]) => holds(cond, ctxFor(c, c.life ?? freshLife(), {}, factsOf(c), v2));
/** Weeks 1..rounds where the condition holds (nothing played before week 1, `w - 1` games after). */
function weeksOf(c0: CareerState, cond: string, rounds: number): number[] {
  const out: number[] = [];
  for (let w = 1; w <= rounds + 2; w++) {
    const played = Math.min(rounds, w - 1);
    const league = c0.league.map((t) => ({ ...t, played }));
    if (on({ ...c0, week: w, league }, cond)) out.push(w);
  }
  return out;
}
const eq = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// ── 1. Phases ──
{
  // Season 1 (2026/27), the dates calendar.ts prints for it.
  const pl = { ...career(), season: 1 };
  check(eq(weeksOf(pl, "phase:pre-season", 38), [1]), "PL: pre-season is week 1 before a ball is kicked");
  check(eq(weeksOf(pl, "phase:opening-day", 38), [1]), "PL: opening day is round 1");
  check(eq(weeksOf(pl, "phase:autumn", 38), range(2, 13)), `PL: autumn is rounds 2-13 (to 28 Nov) (${weeksOf(pl, "phase:autumn", 38)})`);
  check(eq(weeksOf(pl, "phase:christmas", 38), range(16, 19)), `PL: Christmas is rounds 16-19 (19 Dec to 2 Jan) (${weeksOf(pl, "phase:christmas", 38)})`);
  check(eq(weeksOf(pl, "phase:january", 38), range(20, 25)), `PL: January is rounds 20-25 (${weeksOf(pl, "phase:january", 38)})`);
  check(eq(weeksOf(pl, "phase:run-in", 38), range(31, 38)), "PL: the run-in is the last 8 rounds");
  check(eq(weeksOf(pl, "phase:last-day", 38), [38]), "PL: the last day is round 38");
  check(eq(weeksOf(pl, "phase:over", 38), [39, 40]), "PL: over after round 38");
  // Week 1 after the game: still opening day, no longer pre-season.
  check(!on({ ...pl, week: 1, league: pl.league.map((t) => ({ ...t, played: 1 })) }, "phase:pre-season") && on({ ...pl, week: 1, league: pl.league.map((t) => ({ ...t, played: 1 })) }, "phase:opening-day"), "after the opening game: opening day, not pre-season");
  const l2 = { ...career("league_two", LEAGUE_TWO_CLUBS), season: 1 };
  check(eq(weeksOf(l2, "phase:run-in", 46), range(39, 46)) && eq(weeksOf(l2, "phase:last-day", 46), [46]), "League Two: run-in 39-46, last day 46");
  check(eq(weeksOf(l2, "phase:christmas", 46), range(23, 26)), `League Two: Christmas 23-26 (${weeksOf(l2, "phase:christmas", 46)})`);
  check(weeksOf(l2, "phase:january", 46).length >= 4, "League Two: January has 4+ rounds");
  // No start year: by fraction, every phase still has weeks.
  const nd = career("premier", PREMIER_LEAGUE_CLUBS, undefined);
  // Every season has every phase (the dates move a day a year).
  for (let season = 1; season <= 20; season++) for (const p of ["autumn", "christmas", "january", "run-in"]) {
    const n = weeksOf({ ...career(), season }, `phase:${p}`, 38).length;
    if (n < 3) check(false, `season ${season}: ${p} has only ${n} rounds`);
  }
  for (const p of ["autumn", "christmas", "january", "run-in", "last-day"]) check(weeksOf(nd, `phase:${p}`, 38).length >= 1, `no start year: ${p} still has weeks`);
  // Phases follow the real order in every division.
  const order = ["opening-day", "autumn", "christmas", "january", "run-in", "last-day"];
  const firsts = order.map((p) => weeksOf(pl, `phase:${p}`, 38)[0]);
  check(firsts.every((x, i) => i === 0 || x > firsts[i - 1]), "the phases come in the season's order");
}

// ── 2. The table ──
function withTable(c: CareerState, pts: number[], youAt: number): CareerState {
  const names = c.league.map((t) => t.name).filter((n) => n !== c.player.club);
  names.splice(youAt, 0, c.player.club);
  const league: LeagueTeam[] = names.slice(0, pts.length).map((name, i) => ({ name, strength: 70, played: 20, won: 0, drawn: 0, lost: 0, goalsFor: 30 - i, goalsAgainst: 20, points: pts[i] }));
  return { ...c, week: 21, league };
}
{
  const base = career();
  const pts = [50, 48, 45, 44, 40, 38, 36, 35, 33, 30, 29, 28, 27, 26, 25, 24, 22, 20, 18, 15];
  const top = withTable(base, pts, 0);
  check(on(top, "topOfLeague") && on(top, "position==1") && on(top, "lead==2") && on(top, "gapTop==0"), "top: position 1, two clear");
  check(on(top, "teams==20") && on(top, "points==50") && on(top, "gamesLeft==18"), "teams 20, 50 points, 18 left");
  const third = withTable(base, pts, 2);
  check(on(third, "position==3") && on(third, "gapTop==5") && on(third, "lead==0") && !on(third, "topOfLeague"), "3rd: 5 off the top");
  const bottom = withTable(base, pts, 19);
  check(on(bottom, "inDropZone") && on(bottom, "gapSafety==7") && on(bottom, "clearOfDrop==0"), `bottom of 20: in the drop, 7 from safety (${factsOf(bottom).num.gapSafety})`);
  const safe = withTable(base, pts, 16);
  check(!on(safe, "inDropZone") && on(safe, "clearOfDrop==2") && on(safe, "gapSafety==0"), `17th: 2 clear of the drop (${factsOf(safe).num.clearOfDrop})`);
  check(!on(third, "inPlayOffs") && !on(third, "inPromotion") && on(third, "gapPlayoffs==0"), "the Premier League has no play-offs or promotion");
  const l2 = career("league_two", LEAGUE_TWO_CLUBS);
  const p24 = Array.from({ length: 24 }, (_, i) => 70 - i * 2);
  check(on(withTable(l2, p24, 2), "inPromotion") && !on(withTable(l2, p24, 2), "inPlayOffs"), "League Two 3rd: automatic");
  check(on(withTable(l2, p24, 3), "inPlayOffs") && on(withTable(l2, p24, 6), "inPlayOffs"), "League Two 4th-7th: play-offs");
  check(on(withTable(l2, p24, 9), "gapPlayoffs==6"), `League Two 10th: 6 off the play-offs (${factsOf(withTable(l2, p24, 9)).num.gapPlayoffs})`);
  check(on(withTable(l2, p24, 22), "inDropZone") && !on(withTable(l2, p24, 21), "inDropZone"), "League Two: 23rd and 24th go down");
  // Form: last 5 league games.
  const fx = base.fixtures.map((f, i) => (i < 7 && !f.kind ? { ...f, played: true, homeScore: f.home ? [2, 0, 1, 3, 0, 2, 1][i] : [0, 1, 1, 0, 2, 1, 1][i], awayScore: f.home ? [0, 1, 1, 0, 2, 1, 1][i] : [2, 0, 1, 3, 0, 2, 1][i] } : f));
  const formed = { ...third, fixtures: fx };
  const fl = S.seasonOf(formed).formLine;
  check(fl.length === 5 && on(formed, `form==${S.seasonOf(formed).form}`), `form reads the last 5 (${fl})`);
  check(eq([S.seasonOf(formed).form], [Array.from(fl).reduce((s, r) => s + (r === "W" ? 3 : r === "D" ? 1 : 0), 0)]), "form = 3 a win, 1 a draw");
  // A career with no table (an old save, a trialist): 0s, no crash.
  const none = { ...base, league: [] as LeagueTeam[] };
  check(on(none, "position==0") && !on(none, "topOfLeague") && !on(none, "inDropZone"), "no table: position 0, no flags");
}

// ── 3. thisSeason ──
{
  const c = { ...career(), season: 3, week: 12 };
  const at = (season: number, week: number) => ({ arc: { v: {}, k: {}, club: c.player.club, at: (season - 1) * 50 + week } });
  check(on(c, "thisSeason", { v2: at(3, 2) }), "thisSeason: started week 2 this season");
  check(!on(c, "thisSeason", { v2: at(2, 30) }), "thisSeason: started last season = false");
  check(!on(c, "thisSeason"), "thisSeason: no story = false");
}

// ── 4. Lines ──
{
  const c = withTable(career(), [50, 48, 45, 44, 40, 38, 36, 35, 33, 30, 29, 28, 27, 26, 25, 24, 22, 20, 18, 15], 2);
  const ctx = ctxFor(c, freshLife(), {}, factsOf(c));
  check(fillLine("We're {season.position}, {season.gapTop} off the top, {season.gamesLeft} to go.", c, {}, ctx) === "We're 3rd, 5 off the top, 18 to go.", "fills {season.position} {season.gapTop} {season.gamesLeft}");
  check(fillLine("{if topOfLeague}Top.{/if}{if position<=4}Top four.{/if}", c, {}, ctx) === "Top four.", "{if position<=4} in a line");
  check(S.ordinal(1) === "1st" && S.ordinal(2) === "2nd" && S.ordinal(3) === "3rd" && S.ordinal(11) === "11th" && S.ordinal(22) === "22nd" && S.ordinal(23) === "23rd", "ordinals");
  check(fillLine("{season.leader} are top.", c, {}, ctx).endsWith("are top.") && !fillLine("{season.leader}", c, {}, ctx).includes("{"), "{season.leader}");
}

// ── 5. The parser and the checker ──
{
  check(typeof parseCond("phase:christmas") !== "string" && typeof parseCond("phase:run-in && gapTop<=3") !== "string", "phase words parse");
  check(typeof parseCond("phase:summer") === "string", "an unknown phase fails");
  for (const w of ["position<=4", "teams>=20", "points>=40", "gamesLeft<=8", "gapTop<=3", "lead>=1", "gapSafety>=1", "clearOfDrop<=2", "gapPlayoffs<=3", "form>=10", "topOfLeague", "inDropZone", "inPlayOffs", "inPromotion", "thisSeason", "!thisSeason"])
    check(typeof parseCond(w) !== "string", `"${w}" parses`);
  const kit = BOOK.ARCS.find((a) => a.id === "arc-hundred-balls")!;
  const bad = JSON.parse(JSON.stringify(kit)) as LifeArc;
  bad.beats[0].event.setup = ["{season.wages} and {season.position}."];
  bad.start = { ...bad.start!, when: [...(bad.start!.when ?? []), "phase:spring"] };
  const probs = validateArcBook([bad]).map((p) => p.problem).join(" | ");
  check(probs.includes("{season.wages}") && !probs.includes("{season.position}"), "the checker fails {season.wages}, passes {season.position}");
  check(probs.includes("unknown season phase \"spring\""), "the checker fails phase:spring");
}

console.log(fails ? `\n${fails} FAILED` : "lifeSeason: all passed");
process.exit(fails ? 1 : 0);
