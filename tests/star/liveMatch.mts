/**
 * LIVE MATCH: whole matches through the real session (no picture), a robot playing you.
 * Each must reach the report, last about as long as it says, and give you enough to do;
 * What if? must never change the match.
 *   npx tsx tests/star/liveMatch.mts [matches] [first seed]
 */
import { Session, type Report } from "../../lib/star/live/session";
import { ROAD } from "../../lib/star/live/teams";
import { noView, robot } from "./liveSits.mts";
const N = Number(process.argv[2] ?? 3), from = Number(process.argv[3] ?? 1); let rs = from * 91 + 7; Math.random = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; };
const need = (ok: boolean, m: string) => { if (!ok) { console.error("FAIL " + m); process.exitCode = 1; } };
const clubArg = process.argv[4] === undefined ? -1 : Number(process.argv[4]), sum: Record<string, number> = {};
for (let i = 0; i < N; i++) {
  const club = clubArg >= 0 ? clubArg : (from + i) % 8, style = (["striker", "winger", "playmaker"] as const)[(from + i) % 3], s = new Session({ mode: "match", style, name: "You", level: ROAD[club].level, help: 0.65, rival: ROAD[club], goals: club, rain: ROAD[club].rain, seed: from * 100 + i, cam: "close", minutes: 6 }); s.view = noView();
  let end: Report | null = null, t = 0, touches = 0, own = false, had = 0, tries = 0, cuts = 0, wasCut = false, cutT = 0, away = 0, far = 0, onBall = 0, slow = 0; s.onEnd = (r) => { end = r; }; const m = { wait: 0.3 }, inn = s as unknown as { real: unknown; cut: unknown; rep: unknown };
  while (!end && t < 1500) {
    robot(s, m, 1 / 60);
    if (!inn.real && s.canWhatIf && tries < 3 && Math.random() < 0.02) { const sc = [...s.S.score], ck = s.S.clock, me = { ...s.S.me }, S0 = s.S; s.whatIf(); need(!!inn.real, "What if? should open"); let k = 0; while (inn.real && k++ < 60 * 25) { robot(s, m, 1 / 60); s.frame(1 / 60); t += 1 / 60; } need(!inn.real, "What if? should close by itself"); need(s.S === S0 && s.S.score[0] === sc[0] && s.S.score[1] === sc[1] && s.S.clock === ck && JSON.stringify(me) === JSON.stringify(s.S.me), "What if? changed the match"); tries++; continue; }
    const p0 = performance.now(); s.frame(1 / 60); slow = Math.max(slow, performance.now() - p0); t += 1 / 60; const c = !!inn.cut; if (c) cutT += 1 / 60; if (c && !wasCut) cuts++; wasCut = c;
    const o = s.S.owner === s.S.you; if (o) { onBall += 1 / 60; away = 0; if (!own) touches++; } else if (!inn.rep) away += 1 / 60; own = o; far = Math.max(far, away); void had;
  }
  need(!!end, `match ${i} never ended`); const S = s.S, e = end as Report | null; need(t > 170 && t < 720, `a 6 minute match took ${(t / 60).toFixed(1)}`); need(touches >= 14, `only ${touches} touches`);
  const row: Record<string, number> = { min: t / 60, touches, perMin: touches / (t / 60), onBall, farWait: far, cuts, cutSecs: cutT, shots: S.me.shots, goals: S.me.goals, assists: S.me.assists, setUp: S.me.keyPasses, passOk: S.me.passOk, passes: S.me.passes, beaten: S.me.beaten, lost: S.me.lost, tackles: S.me.tackles, for: S.score[0], against: S.score[1], stars: e?.stars ?? 0 }; for (const [k, v] of Object.entries(row)) sum[k] = (sum[k] ?? 0) + v / N;
  console.log(`${ROAD[club].name.padEnd(16)} ${style.padEnd(9)} ${S.score.join("-")} ${Object.entries(row).map(([k, v]) => `${k} ${+v.toFixed(1)}`).join(", ")}, slowest ${slow.toFixed(0)} ms`);
}
console.log("AVERAGE", Object.entries(sum).map(([k, v]) => `${k} ${+v.toFixed(1)}`).join(", "));
