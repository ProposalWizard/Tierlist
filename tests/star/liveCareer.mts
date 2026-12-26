/**
 * PRO CAREER: growing, the league and the rival, as sums (no match played).
 *   npx tsx tests/star/liveCareer.mts
 */
import { cupsAfter, DIVISIONS, division, earn, grown, leagueFoe, levelOf, meets, need, PERKS, TOP_LEVEL } from "../../lib/star/live/career";
import { lift, load, perkWaiting, pointsLeft, settle, type Save } from "../../lib/star/live/progress";
import type { Report } from "../../lib/star/live/session";
let bad = 0; const ok = (c: boolean, m: string) => { if (!c) { bad++; console.error("FAIL " + m); } };
const rep = (a: number, b: number, duels: [number, number] = [0, 0], done = 1) => ({ mode: "match", stars: a > b ? 1 + done : 0, goals: [{ text: "x", done: done > 0 }, { text: "y", done: done > 1 }], S: { score: [a, b], rivalDuels: duels, me: { goals: a, assists: 0, beaten: 5, tackles: 4, passOk: 10 } } }) as unknown as Report;
// levels: always forward, points match, an old save opens as level 1
let s: Save = load(); ok(levelOf(s.xp).level === 1 && pointsLeft(s) === 0 && !perkWaiting(s), "a new player starts at level 1");
let sum = 0; for (let l = 1; l < TOP_LEVEL; l++) { ok(levelOf(sum + need(l) - 1).level === l, `just under level ${l + 1}`); sum += need(l); ok(levelOf(sum).level === l + 1, `level ${l + 1}`); } ok(levelOf(sum * 9).level === TOP_LEVEL, "levels stop at the top");
ok(earn(rep(0, 5).S, 0, 0).xp >= 50, "a defeat still earns"); ok(earn(rep(2, 0).S, 1, 0).xp > earn(rep(2, 2).S, 1, 0).xp, "a win earns more than a draw");
for (const st of ["striker", "winger", "playmaker"] as const) { const lo = grown(st, {}), hi = grown(st, { speed: 8, shooting: 8, passing: 8, dribbling: 8, strength: 8, defending: 8 }); ok(hi.shoot > lo.shoot && hi.pace > lo.pace && Math.max(...Object.values(hi)) <= 97, `${st} grows, within limits`); }
ok(new Set(PERKS.flatMap((p) => p.pick.map((q) => q.id))).size === 12, "twelve different moves");
// the league: never out of a division you reached; a win always helps, a loss never takes more than a win gives
for (let c = 0; c < 2200; c += 7) { ok(cupsAfter(c, 1, 0, c) > c, "a win adds"); ok(c - cupsAfter(c, -1, 0, c) < 30, "a loss costs less than a win gives"); ok(division(cupsAfter(c, -1, 0, c)) >= division(c), "no dropping out"); }
let last = ""; const names = new Set<string>(); for (let n = 0; n < 60; n++) { const f = leagueFoe(n, 300); names.add(f.name); ok(f.name !== last, `the same club twice running (${f.name})`); last = f.name; ok(JSON.stringify(f) === JSON.stringify(leagueFoe(n, 300)), "the next club stays put"); } ok(names.size > 35, `enough clubs (${names.size})`); ok(leagueFoe(1, 1600).level > leagueFoe(1, 100).level, "more trophies, better clubs");
// a season: wins and losses, the rival's score, help after defeats
for (let n = 0; n < 40; n++) { const his = meets(s.ln), r = settle(s, rep(n % 3 ? 2 : 0, 1, [3, 1]), leagueFoe(s.ln, s.cups), true); ok(his === !!r.paid.him, "the rival turns up when he should"); ok(r.save.xp > s.xp && r.save.ln === s.ln + 1, "it counts"); s = r.save; }
ok(s.him[0] === 10 && s.him[1] === 0, `rival score ${s.him}`); ok(s.cups > 0 && s.bestCups >= s.cups, "trophies"); console.log(`after 40 league matches: level ${levelOf(s.xp).level}, ${s.cups} trophies, ${DIVISIONS[division(s.cups)].name}`);
const foe = { ...leagueFoe(1, 0), id: "harbour" }; let q = load(); for (let i = 0; i < 2; i++) q = settle(q, rep(0, 1), foe, false).save; ok(lift(q, "harbour", false) > 0 && lift(q, "harbour", true) === 0, "help after two defeats, never on Hard"); q = settle(q, rep(2, 0), foe, false).save; ok(lift(q, "harbour", false) === 0 && q.stars.harbour === 2, "and it stops once you win");
if (bad) process.exit(1); console.log("ok: growing, league and rival");
