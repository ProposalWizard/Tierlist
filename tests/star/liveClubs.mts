/**
 * PRO CAREER: clubs, offers and the table, as sums (no match played).
 *   npx tsx tests/star/liveClubs.mts
 */
import { askOf, CLUBS, clubOf, kept, mates, offers, played, SEASON, sign, type Deal } from "../../lib/star/live/clubs";
import { byCups, byDay, clean, place, type Row } from "../../lib/star/live/board";
import { kitOf, load, onTable, settle } from "../../lib/star/live/progress";
import { leagueFoe } from "../../lib/star/live/career";
import type { Report } from "../../lib/star/live/session";
let bad = 0; const ok = (c: boolean, m: string) => { if (!c) { bad++; console.error("FAIL " + m); } };
ok(CLUBS.length === 21 && new Set(CLUBS.map((c) => c.id)).size === 21 && new Set(CLUBS.map((c) => c.name)).size === 21, "21 different clubs");
for (let t = 0; t < 7; t++) ok(new Set(CLUBS.filter((c) => c.tier === t).map((c) => c.kind)).size === 3, `three kinds at tier ${t}`);
ok(offers(null, 0)!.clubs.length === 3 && !offers(null, 0)!.stay, "three first clubs");
const me = { goals: 9, keyPasses: 9, beaten: 50, tackles: 50 }, none = { goals: 0, keyPasses: 0, beaten: 0, tackles: 0 };
const season = (d: Deal, m: typeof me, won: boolean) => { for (let i = 0; i < SEASON; i++) { ok(!offers(d, 6), "no offers mid-season"); d = played(d, m, won); } return d; };
for (const c of CLUBS) for (const stay of [0, 1, 2, 5]) {
  const d: Deal = { id: c.id, games: 0, got: 0, stay }, good = season(d, me, true), poor = season(d, none, false), g = offers(good, 6)!, p = offers(poor, 6)!;
  ok(kept(good) && !kept(poor), `${c.name}: ${askOf(d).text}`); ok(g.up === c.tier < 6 && g.clubs.every((q) => q.tier === Math.min(6, c.tier + 1)), "a good season brings a bigger club"); ok(!p.up && p.stay && p.clubs.length > 0 && p.clubs.every((q) => q.tier === c.tier && q.id !== c.id), "a poor one takes nothing away"); ok(played(good, me, true) === good, "a finished season stays finished");
  ok(offers(good, 0)!.clubs.every((q) => q.tier <= Math.max(c.tier, 1)), "no club far above your trophies");
}
ok(sign({ id: "c-dock", games: 5, got: 9, stay: 1 }, "c-dock").stay === 2 && sign({ id: "c-dock", games: 5, got: 9, stay: 1 }, "c-red").stay === 0, "staying counts, leaving starts again"); ok(mates({ id: "c-dock", games: 0, got: 0, stay: 2 })!.pass! > mates({ id: "c-dock", games: 0, got: 0, stay: 0 })!.pass!, "team-mates get to know you"); ok(mates(null) === undefined, "no club, no change");
// through a real save: an old one with no club still opens, and the reward comes once
const rep = { mode: "match", stars: 3, goals: [], S: { score: [2, 0], rivalDuels: [0, 0], me: { ...me, assists: 1, passOk: 5 } } } as unknown as Report; let s = load(), paid = 0; ok(!!onTable(s), "a save with no club is asked to choose"); s = { ...s, deal: sign(null, "c-dock"), kit: "c-dock" };
for (let i = 0; i < SEASON; i++) { const r = settle(s, rep, leagueFoe(s.ln, s.cups), true); paid += r.paid.gain.lines.filter((l) => l[0].startsWith("Did what")).length; ok(r.save.xp === r.paid.gain.to && r.paid.gain.lines.reduce((a, l) => a + l[1], 0) === r.paid.gain.xp, "experience adds up"); s = r.save; } ok(paid === 1, `the club's reward came ${paid} times`); ok(onTable(s)?.up === true, "offers when the season ends"); ok(settle(s, rep, leagueFoe(9, 9), false).save.deal!.games === SEASON, "the Road doesn't count"); ok(kitOf("c-dock").shirt === clubOf("c-dock")!.shirt && kitOf("gone").id === "royal", "club shirts");
// the table
const row = (name: string, cups: number, day = 0, mine = false): Row => ({ name, cups, level: 3, club: null, day, me: mine }), T = [row("A", 100, 0), row("B", 135, 900), row("C", 100, 400, true), row("D", 0)];
ok(byCups(T).map((r) => r.name).join("") === "BAC" && byDay(T).map((r) => r.name).join("") === "BC", "order"); ok(place(T) === "3rd of 3. Level with A.", place(T)); ok(place(T, true) === "2nd of 2. 500 behind B.", place(T, true)); ok(place([row("C", 5, 0, true)]) === "", "alone, no line");
const good = { cups: 10, level: 2, club: "c-dock", day: "2026-12-26", dayBest: 50 }; ok(clean(good, "2026-12-26")?.dayBest === 50 && clean(good, "2026-12-27")?.dayBest === 0, "yesterday's score is not today's");
for (const x of [null, {}, { ...good, cups: -1 }, { ...good, cups: 1.5 }, { ...good, cups: "9" }, { ...good, level: 99 }, { ...good, club: "<b>" }, { ...good, dayBest: 1e9 }]) ok(clean(x, "2026-12-26") === null, `refuse ${JSON.stringify(x)}`);
if (bad) process.exit(1); console.log("ok: clubs, offers and the table");
