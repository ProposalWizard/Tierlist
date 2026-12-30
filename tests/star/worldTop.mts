import { holdTheTop, TOP_ROOM } from "../../lib/star/worldTop";
import type { LeagueSquad } from "../../lib/star/types";

/** THE TOP OF THE WORLD (R2): climbs stop when there is no room, nobody is marked down, and the best man may still go on. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const squad = (club: string, rs: number[]): LeagueSquad => ({ club, players: rs.map((overall, i) => ({ id: `${club}${i}`, name: `${club} ${i}`, overall })) }) as unknown as LeagueSquad;
const all = (x: LeagueSquad[][]) => x.flat().flatMap((s) => s.players.map((p) => p.overall));
const over = (x: LeagueSquad[][], r: number) => all(x).filter((o) => o >= r).length;
const old = [90, 90, 90, 89, 89, 89, 89, 89];
const before = [[squad("A", [...old, ...Array(60).fill(84)])], [squad("B", Array(80).fill(79))]];
const after = [[squad("A", [...old, ...Array(60).fill(93)])], [squad("B", Array(80).fill(83))]];
const held = holdTheTop(before, after);
for (const [r, n] of TOP_ROOM) check(over(held, r) <= n, `${r} and over: ${over(held, r)} men, room for ${n}`);
check(over(held, 93) === 1, `one man may go above the table (${over(held, 93)})`);
const b = all(before), h = all(held), a = all(after);
check(h.every((o, i) => o >= b[i] && o <= a[i]), "nobody is marked down, nobody climbs more than he earned");
// An old save already too full: its stars stay as they are.
const full = [[squad("C", Array(30).fill(94))]];
check(all(holdTheTop(full, full)).every((o) => o === 94), "an old save keeps its stars");
check(holdTheTop(before, before) === before, "nothing to do: the same squads back");
if (problems.length) { console.error(`FAIL worldTop\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("PASS worldTop");
