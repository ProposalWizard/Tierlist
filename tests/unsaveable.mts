/** Unsaveable: the facts, the grids, the rules, the search and the links. npx tsx tests/unsaveable.mts (about 45 seconds) */
import assert from "node:assert/strict";
import fs from "node:fs";
import { condition, CONDITIONS, meets, parsePlayers, playerKey, type Player } from "../lib/unsaveable/data";
import { dayNumber, FIRST_DAY, gridFor, keeperFor, keeperKnows, KEEPERS, parseGrids, ukDay } from "../lib/unsaveable/grids";
import { duel, goalsFrom, keysOf, linesOf, MOST, newGame, rankFor, shoot, totals, type Goal } from "../lib/unsaveable/game";
import { answersFor, TIERS } from "../lib/unsaveable/rules";
import { Finder } from "../lib/unsaveable/search";
import { cleanName, openDare, packDare } from "../lib/unsaveable/link";
import { fresh, streak } from "../lib/unsaveable/save";
import { boardGame, DIVISIONS, division, nextBoard, openBoards, parseLadder, starsFor, topDivision } from "../lib/unsaveable/boards";
import { hushed } from "../lib/unsaveable/hush";

const dir = "public/unsaveable/", read = (f: string) => fs.readFileSync(dir + f, "utf8");
const core = parsePlayers(read("players.txt")), players = core.concat(parsePlayers(read("deep.txt"), core.length)), finder = new Finder();
finder.add(players);
const book = parseGrids(read("grids.txt"));
const who = (name: string, born?: number): Player => { const p = players.find((x) => x.name === name && (!born || x.born === born)); assert.ok(p, `${name} is missing`); return p; };
const is = (p: Player, id: string) => meets(p, condition(id).n) >= 0;

// 1. the facts, on men everyone can check
const YES: [string, string][] = [["Ian Wright", "ars"], ["Lionel Messi", "ARG"], ["Lionel Messi", "wc"], ["Didier Drogba", "che"], ["John Terry", "avl"], ["Zinedine Zidane", "FRA"], ["Andrea Pirlo", "ITA"], ["Alan Shearer", "ENG"], ["Peter Crouch", "tal"], ["Lionel Messi", "sml"], ["Pelé", "old"], ["Pelé", "one"], ["Trent Alexander-Arnold", "hyp"], ["Marco Materazzi", "ini"], ["Gianluigi Buffon", "GK"], ["Kylian Mbappé", "w22"]];
const NO: [string, string][] = [["Lionel Messi", "epl"], ["Harry Kane", "wc"], ["Ryan Giggs", "ENG"], ["Peter Crouch", "sml"], ["Alan Shearer", "one"], ["Gianluigi Buffon", "FW"], ["Diego Maradona", "ucl"]];
for (const [n, id] of YES) assert.ok(is(who(n), id), `${n} should count for ${condition(id).small} ${condition(id).big}`);
for (const [n, id] of NO) assert.ok(!is(who(n), id), `${n} should not count for ${condition(id).small} ${condition(id).big}`);
assert.ok(players.length > 45_000 && players.every((p) => p.name && p.fame > 0 && p.fame < 50_000));
assert.equal(new Set(CONDITIONS.map((c) => c.id)).size, CONDITIONS.length);
assert.ok(CONDITIONS.every((c) => c.small && c.big && c.no), "every label has its words");

// 2. every grid can be finished, and no two are the same
const fits = new Map<string, ReturnType<typeof answersFor>>();
const answers = (a: string, b: string) => { const k = `${a} ${b}`; if (!fits.has(k)) fits.set(k, answersFor(players, a, b)); return fits.get(k)!; };
let thin = 99;
const check = (grid: string[], n: number, daily: boolean) => {
  assert.equal(new Set(grid).size, 6);
  const k = keeperFor(n, daily), open = Array.from({ length: 9 }, (_, i) => { const l = answers(grid[i % 3], grid[3 + Math.floor(i / 3)]); return l.slice(keeperKnows(k, l.length)).map((x) => x.p.i); });
  open.forEach((l) => { thin = Math.min(thin, l.length); assert.ok(l.length >= 3, `grid ${n} has a square with ${l.length} answers left`); });
  // nine different men can fill the nine squares
  const has = new Map<number, number>();
  const place = (sq: number, seen: Set<number>): boolean => open[sq].some((p) => { if (seen.has(p)) return false; seen.add(p); const o = has.get(p); if (o === undefined || place(o, seen)) { has.set(p, sq); return true; } return false; });
  open.forEach((_, i) => assert.ok(place(i, new Set()), `grid ${n} cannot be filled`));
};
assert.ok(book.daily.length >= 365 && book.practice.length >= 365);
book.daily.forEach((g, i) => check(g, i + 1, true));
book.practice.forEach((g, i) => check(g, i + 1, false));
assert.equal(new Set([...book.daily, ...book.practice].map((g) => g.join())).size, book.daily.length + book.practice.length, "a grid comes up twice");

// 3. the rules
const grid = gridFor(book, 1, true), keeper = keeperFor(1, true), g = newGame(players, grid, keeper), sq = g.squares;
assert.equal(MOST, 1500);
for (const s of sq) { const order = s.answers.map((a) => TIERS.indexOf(a.tier)); assert.ok(order.every((t, i) => !i || t >= order[i - 1]), "rarer names are worth more"); assert.equal(s.answers[0].tier.id, "tapin"); }
let shot = shoot(g, 0, [sq[0].answers[0].p]);
assert.equal(shot.kind, "saved"); assert.equal(g.goals[0], null, "a save leaves the square open");
const outsider = players.find((p) => !sq[0].answers.some((a) => a.p.i === p.i))!;
shot = shoot(g, 0, [outsider]);
assert.ok(shot.kind === "wide" && !(shot.top && shot.side) && !shot.used);
const pickFor = (i: number, used: Set<number>) => sq[i].answers.slice(sq[i].knows).reverse().find((a) => !used.has(a.p.i))!;
const used = new Set<number>(); let sum = 0;
for (let i = 0; i < 9; i++) {
  const a = pickFor(i, used); used.add(a.p.i); shot = shoot(g, i, [outsider, a.p]);
  assert.ok(shot.kind === "goal", "a namesake who does not fit never spoils it");
  assert.equal(shot.goal.pts, a.tier.pts * (i === 0 || i === 2 ? 2 : 1)); sum += shot.goal.pts + shot.lines.length * 50;
  if (i === 0 && sq[1].answers.some((x) => x.p.i === a.p.i)) { const again = shoot(g, 1, [a.p]); assert.ok(again.kind === "wide" && again.used, "one goal each"); }
}
assert.deepEqual(totals(g.goals), { scored: 9, lines: 8, pts: sum }); assert.equal(linesOf(g.goals).length, 8);
assert.equal(rankFor(0).name, "Sunday League"); assert.equal(rankFor(MOST).next, null); assert.ok(rankFor(700).part > 0 && rankFor(700).part < 1);
// a refresh half way gives back the same goals
assert.deepEqual(keysOf(newGame(players, grid, keeper, keysOf(g))), keysOf(g));
// a duel is the same from both sides, and the rarer name takes the square
const G = (rank: number): Goal => ({ p: players[rank], tier: TIERS[0], pts: 10, rank }), a = [5, 9, 0, 4, 7, 2, 0, 3, 8].map((r) => (r ? G(r) : null)), b = [6, 1, 0, 4, 3, 9, 2, 0, 1].map((r) => (r ? G(r) : null));
const d1 = duel(a, b), d2 = duel(b, a);
assert.deepEqual(d1.marks, [2, 1, 0, 0, 1, 2, 2, 1, 1]); assert.equal(d1.me, d2.them); assert.equal(d1.won, -d2.won + 0);

// 4. finding a name
const FIND: [string, string][] = [["vandijk", "Virgil van Dijk"], ["mbape", "Kylian Mbappé"], ["ibrahimovich", "Zlatan Ibrahimović"], ["ode", "Martin Ødegaard"], ["ronaldo", "Cristiano Ronaldo"], ["kaka", "Kaká"], ["suarez", "Luis Suárez"], ["schweinsteger", "Bastian Schweinsteiger"], ["solskjaer", "Ole Gunnar Solskjær"], ["n golo kante", "N'Golo Kanté"], ["giggs", "Ryan Giggs"]];
for (const [typed, name] of FIND) assert.equal(finder.find(typed, 3)[0]?.name, name, `typing "${typed}"`);
assert.equal(finder.find("zzzzqq", 3).length, 0);
let late = 0; for (const p of core.slice(0, 3000)) if (!finder.find(p.name, 3).some((h) => h.players.some((x) => x.i === p.i))) late++;
assert.equal(late, 0, "typing a whole name always offers him");

// 5. links, names, days
const dare = { daily: true, n: 37, pts: 1115, from: "Dave <b>", keys: keysOf(g) };
assert.deepEqual(openDare(packDare(dare)), { ...dare, from: "Dave b" }); assert.deepEqual(goalsFrom(g, openDare(packDare(dare))!.keys).map((x) => x?.p.i), g.goals.map((x) => x?.p.i));
for (const bad of [null, "", "1d", "rubbish", packDare(dare).slice(0, 30), "1dAAAA" + "?".repeat(45) + "~x", "1dAAAA" + ".".repeat(45) + "~%E0%A4%A"]) assert.equal(openDare(bad), null);
assert.equal(cleanName("  <script>alert(1)</script>").length <= 12, true); assert.ok(!/[<>()&"]/.test(cleanName("<a&\"(x)>")));
assert.equal(dayNumber(FIRST_DAY), 1); assert.equal(dayNumber("2026-12-26"), 2); assert.equal(dayNumber("2027-12-25"), 366);
assert.equal(ukDay(new Date("2027-07-01T23:30:00Z")), "2027-07-02", "the grid changes at midnight in the UK, summer time too"); assert.equal(ukDay(new Date("2027-01-01T23:30:00Z")), "2027-01-01");
assert.deepEqual([1, 2, 3, 4].map((n) => keeperFor(n, true).id), ["top", "top", "best", "pub"], "Friday to Monday");
assert.ok(KEEPERS.every((k, i) => !i || k.knows >= KEEPERS[i - 1].knows), "harder through the week");
const day = { pts: 1, goals: 1, lines: 0, keys: [] }, s = { ...fresh(), days: { 3: day, 4: day, 5: day } };
assert.equal(streak(s, 5), 3); assert.equal(streak(s, 6), 3, "today is still to play"); assert.equal(streak(s, 7), 0);
assert.ok(hushed("Adam Johnson") && !hushed("Glen Johnson"));
assert.equal(new Set(core.slice(0, 5000).map(playerKey)).size > 4980, true, "keys are close to one a man");

// 6. "Play on": our own boards, the new ones, and the way up
const classics = JSON.parse(read("classics.json")), boards = parseLadder(read("ladder.txt"), classics), team = JSON.parse(fs.readFileSync("tools/unsaveable/ttt/boards.json", "utf8"));
assert.equal(boards.length, 180); assert.equal(new Set(boards.map((b) => b.id)).size, 180); assert.equal(boards.filter((b) => b.fixed).length, 17, "every one of our own boards is in");
assert.ok(DIVISIONS.every((_, d) => boards.filter((b) => b.div === d).length === 20) && !boards[0].fixed);
const YES2: [string, string][] = [["Zinedine Zidane", "wfs"], ["Lionel Messi", "wfs"], ["Harry Kane", "pgb"], ["Harry Kane", "euf"], ["Alan Shearer", "g1h"], ["Didier Drogba", "cfs"], ["Steven Gerrard", "cfs"], ["Diego Milito", "cfs"], ["Petr Čech", "ggl"], ["Mohamed Salah", "clf"], ["Kevin De Bruyne", "clf"], ["Marcus Rashford", "elf"], ["Kylian Mbappé", "wcf"]];
const NO2: [string, string][] = [["Alan Shearer", "wcf"], ["Harry Kane", "wcf"], ["Lionel Messi", "g1h"], ["Ian Rush", "pgb"], ["Ryan Giggs", "euf"]];
for (const [n, id] of YES2) assert.ok(is(who(n), id), `${n} should count for ${condition(id).small} ${condition(id).big}`);
for (const [n, id] of NO2) assert.ok(!is(who(n), id), `${n} should not count for ${condition(id).small} ${condition(id).big}`);
const fill = (open: number[][]) => { const has = new Map<number, number>(), place = (q: number, seen: Set<number>): boolean => open[q].some((x) => { if (seen.has(x)) return false; seen.add(x); const o = has.get(x); if (o !== undefined && !place(o, seen)) return false; has.set(x, q); return true; }); return open.every((_, q) => place(q, new Set())); };
let answersIn = 0;
for (const b of boards) {
  const bg = boardGame(players, b);
  assert.ok(fill(bg.squares.map((q) => q.answers.slice(q.knows).map((x) => x.p.i))), `${b.id} cannot be won with all nine`);
  if (!b.fixed) continue;
  bg.squares.forEach((q, i) => {
    assert.equal(q.answers.length * 5, b.fixed![i].a.length, `${b.id} square ${i + 1}: an answer is missing from the players`);
    assert.ok(q.answers.length > 4 || q.knows === 0, "the keeper never has one of only four");
    answersIn += q.answers.length;
  });
}
assert.equal(team.length, 17); assert.ok(answersIn > team.reduce((n: number, b: { squares: { answers: unknown[] }[] }) => n + b.squares.reduce((m, q) => m + q.answers.length, 0), 0) - 12, "the team's answers all count");
const old = { ...fresh(), ...JSON.parse('{"v":1,"days":{"1":{"pts":1,"goals":1,"lines":0,"keys":[]}},"half":null,"practice":3,"book":{},"sound":true,"me":"A"}') };
assert.equal(nextBoard(boards, old), boards[0], "a save from before Play on starts at board 1"); assert.equal(openBoards(boards, old, 0).size, 3); assert.equal(openBoards(boards, old, 1).size, 0);
assert.deepEqual([4, 5, 6, 7, 8, 9].map(starsFor), [0, 1, 1, 2, 2, 3]);
let climb = old, played = 0; for (let b = nextBoard(boards, climb); b; b = nextBoard(boards, climb, b)) { climb = { ...climb, ladder: { ...climb.ladder, [b.id]: [2, 500] } }; played++; }
assert.equal(played, 180, "two stars a board takes you through every board"); assert.equal(topDivision(boards, climb), 8); assert.equal(division(boards, climb, 0).part, 1);

console.log(`unsaveable: ok · ${players.length.toLocaleString("en-GB")} players, ${book.daily.length} daily and ${book.practice.length} extra grids, every one can be filled; thinnest square keeps ${thin} answers after the keeper`);
