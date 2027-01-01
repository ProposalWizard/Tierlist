/**
 * LIVE MATCH: whole matches through the real session (no picture), a robot playing you.
 * Each must reach the report, last about as long as it says, and give you enough to do;
 * What if? must never change the match.
 *   npx tsx tests/star/liveMatch.mts [matches] [first seed]
 */
import { Session, type Report } from "../../lib/star/live/session";
import { ROAD } from "../../lib/star/live/teams";
import { mates } from "../../lib/star/live/clubs";
import { noView, robot } from "./liveSits.mts";
import { DIVISIONS, earn, grown, leagueFoe, levelOf, meets, NEMESIS, PERKS, type Stat } from "../../lib/star/live/career";
/** A player as far on as someone who has played this far up the road: his points spread about, and his moves picked in turn. LV sets it for all. CUPS plays the league instead. CLUB (and STAY) is who you play for. */
const AT = [1, 3, 5, 6, 8, 9, 10, 12], CUPS = process.env.CUPS === undefined ? -1 : Number(process.env.CUPS);
const built = (level: number, i: number) => { const o: Stat[] = ["shooting", "speed", "dribbling", "passing", "strength", "shooting"], spent: Partial<Record<Stat, number>> = {}; for (let k = 0; k < level - 1; k++) { const s = o[(k + i) % o.length]; spent[s] = Math.min(8, (spent[s] ?? 0) + 1); } return { spent, perks: PERKS.filter((p) => level >= p.at).map((p, j) => p.pick[(i + j) % 3].id) }; };
let xpSum = 0; void levelOf; void DIVISIONS;
const N = Number(process.argv[2] ?? 3), from = Number(process.argv[3] ?? 1); let rs = from * 91 + 7; Math.random = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; };
const need = (ok: boolean, m: string) => { if (!ok) { console.error("FAIL " + m); process.exitCode = 1; } };
const clubArg = process.argv[4] === undefined ? -1 : Number(process.argv[4]), sum: Record<string, number> = {};
for (let i = 0; i < N; i++) {
  const club = clubArg >= 0 ? clubArg : (from + i) % 8, style = (["striker", "winger", "playmaker"] as const)[(from + i) % 3], foe = CUPS >= 0 ? leagueFoe(from * 10 + i, CUPS) : ROAD[club], me = built(Number(process.env.LV ?? AT[club]), i), s = new Session({ mode: "match", style, name: "You", sk: grown(style, me.spent, me.perks), perks: me.perks, mates: process.env.CLUB ? mates({ id: process.env.CLUB, games: 0, got: 0, stay: Number(process.env.STAY ?? 0) }) : undefined, nemesis: CUPS >= 0 && meets(from * 10 + i) ? NEMESIS : undefined, level: foe.level, help: Number(process.env.HELP ?? 0.65), rival: foe, goals: club, rain: foe.rain, seed: from * 100 + i, cam: "close", minutes: Number(process.env.MIN ?? 6) }); s.view = noView();
  let end: Report | null = null, t = 0, touches = 0, own = false, had = 0, tries = 0, cuts = 0, wasCut = false, cutT = 0, away = 0, far = 0, onBall = 0, slow = 0; s.onEnd = (r) => { end = r; }; const m = { wait: 0.3 }, inn = s as unknown as { real: unknown; cut: unknown; rep: unknown };
  while (!end && t < 1500) {
    robot(s, m, 1 / 60);
    if (!inn.real && s.canWhatIf && tries < 3 && Math.random() < 0.02) { const sc = [...s.S.score], ck = s.S.clock, me = { ...s.S.me }, S0 = s.S; s.whatIf(); need(!!inn.real, "What if? should open"); let k = 0; while (inn.real && k++ < 60 * 25) { robot(s, m, 1 / 60); s.frame(1 / 60); t += 1 / 60; } need(!inn.real, "What if? should close by itself"); need(s.S === S0 && s.S.score[0] === sc[0] && s.S.score[1] === sc[1] && s.S.clock === ck && JSON.stringify(me) === JSON.stringify(s.S.me), "What if? changed the match"); tries++; continue; }
    const p0 = performance.now(); s.frame(1 / 60); slow = Math.max(slow, performance.now() - p0); t += 1 / 60; const c = !!inn.cut; if (c) cutT += 1 / 60; if (c && !wasCut) cuts++; wasCut = c;
    const o = s.S.owner === s.S.you; if (o) { onBall += 1 / 60; away = 0; if (!own) touches++; } else if (!inn.rep) away += 1 / 60; own = o; far = Math.max(far, away); void had;
  }
  need(!!end, `match ${i} never ended`); const S = s.S, e = end as Report | null; need(t > 110 && t < 720, `a 6 minute match took ${(t / 60).toFixed(1)}`); need(touches >= 10, `only ${touches} touches`);
  const row: Record<string, number> = { min: t / 60, touches, perMin: touches / (t / 60), onBall, farWait: far, cuts, cutSecs: cutT, shots: S.me.shots, goals: S.me.goals, assists: S.me.assists, setUp: S.me.keyPasses, passOk: S.me.passOk, passes: S.me.passes, beaten: S.me.beaten, lost: S.me.lost, tackles: S.me.tackles, for: S.score[0], against: S.score[1], theirShots: S.stats[1].shots, theirXg: S.stats[1].xg, theirBall: 100 * S.stats[1].poss / (S.stats[0].poss + S.stats[1].poss), ourShots: S.stats[0].shots, stars: e?.stars ?? 0 }; for (const [k, v] of Object.entries(row)) sum[k] = (sum[k] ?? 0) + v / N;
  xpSum += earn(S, (e?.goals ?? []).filter((g) => g.done).length, 0).xp / N;
  console.log(`${foe.name.padEnd(16)} ${style.padEnd(9)} ${S.score.join("-")} ${Object.entries(row).map(([k, v]) => `${k} ${+v.toFixed(1)}`).join(", ")}, slowest ${slow.toFixed(0)} ms`);
}
console.log("AVERAGE", `xp ${xpSum.toFixed(1)},`, Object.entries(sum).map(([k, v]) => `${k} ${+v.toFixed(1)}`).join(", "));
