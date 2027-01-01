/**
 * LIVE MATCH: is shooting fair? Places you with only the keeper to beat and shoots many times
 * from each spot: nearer beats further, a corner beats the middle, clean beats rushed.
 *   npx tsx tests/star/liveShots.mts [tries]
 */
import { CX, angDiff } from "../../lib/star/live/base";
import { shotFlight } from "../../lib/star/live/kicks";
import { makeSituation } from "../../lib/star/live/situations";
import { step, userShoot } from "../../lib/star/live/sim";
const N = Number(process.argv[2] ?? 120);
function run(name: string, o: { x: number; d: number; tx: number; power: number; kind?: any; curl?: number; foe?: number }) {
  let goal = 0, on = 0, saved = 0;
  for (let i = 0; i < N; i++) {
    const S = makeSituation("round-keeper", { seed: 1000 + i * 37, style: "striker", name: "You", level: 1, rain: 0 }), y = S.men[S.you], b = S.ball;
    S.men.forEach((m) => { if (!m.you && !m.keeper) { m.x = m.team ? 3 : 65; m.y = 90 - (m.id % 11) * 2; } });
    const gk = S.men.find((m) => m.keeper && m.team === 1)!; gk.sk.keep += 12; /* a match keeper: set-up moments use an easier one */ gk.x = CX + (o.x - CX) * 0.16; gk.y = 1.6 + Math.min(2.2, o.d * 0.09); gk.vx = gk.vy = 0; if (gk.gk) gk.gk.mode = "set";
    y.x = o.x; y.y = o.d; y.vx = y.vy = 0; y.face = Math.atan2(-o.d, o.tx - o.x); b.x = y.x + Math.cos(y.face) * 0.4; b.y = y.y + Math.sin(y.face) * 0.4; b.z = 0.11; b.vx = b.vy = b.vz = 0; S.owner = S.you; S.human = true; S.pass = null;
    if (o.foe) { const f = S.men.find((m) => m.team === 1 && !m.keeper)!; f.x = o.x + 0.8; f.y = o.d + o.foe; }
    for (let k = 0; k < 6; k++) step(S, 1 / 60); const aim = Math.atan2(-b.y, o.tx - b.x); /* from where it is when he hits it, as the real buttons do */
    userShoot(S, { kind: o.kind ?? "auto", dx: Math.cos(aim), dy: Math.sin(aim), power: o.power, curl: o.curl ?? 0 }); let done = "";
    for (let k = 0; k < 150 && !done; k++) { S.ev.length = 0; step(S, 1 / 60); for (const e of S.ev) { if (e.k === "goal") done = "goal"; else if (e.k === "save" || e.k === "spill") done = "save"; else if (e.k === "post" || e.k === "whistle") done ||= "off"; } if (S.phase === "goal") done = "goal"; }
    if (done === "goal") { goal++; on++; } else if (done === "save") { saved++; on++; }
  }
  console.log(name.padEnd(34), `goal ${Math.round(goal / N * 100)}%  saved ${Math.round(saved / N * 100)}%  off ${Math.round((N - on) / N * 100)}%`); return goal / N;
}
void angDiff; void shotFlight;
const r = {
  c8: run("8 m, corner", { x: 34, d: 8, tx: CX + 2.9, power: 0.45 }), m8: run("8 m, middle", { x: 34, d: 8, tx: CX, power: 0.45 }),
  c12: run("12 m, corner", { x: 34, d: 12, tx: CX + 2.9, power: 0.5 }), c12r: run("12 m, corner, man on you", { x: 34, d: 12, tx: CX + 2.9, power: 0.5, foe: 1 }), a12: run("12 m, wide angle, far corner", { x: 44, d: 11, tx: CX - 3, power: 0.55, kind: "finesse", curl: -0.7 }),
  c18: run("18 m, corner", { x: 34, d: 18, tx: CX + 2.9, power: 0.6 }), f18: run("18 m, curled round him", { x: 34, d: 18, tx: CX + 2.9, power: 0.55, kind: "finesse", curl: 0.5 }), l18: run("18 m, low to the corner", { x: 34, d: 18, tx: CX + 2.9, power: 0.6, kind: "low" }),
  w18: run("18 m, angle, straight", { x: 43, d: 17, tx: CX - 2.9, power: 0.6, kind: "normal" }), w18f: run("18 m, angle, curled to far corner", { x: 43, d: 17, tx: CX - 2.9, power: 0.6, kind: "finesse" }),
  c25: run("25 m, corner", { x: 34, d: 25, tx: CX + 2.8, power: 0.75 }), p25: run("25 m, power", { x: 34, d: 25, tx: CX + 2.5, power: 0.85, kind: "power" }), c33: run("33 m", { x: 34, d: 33, tx: CX + 2.5, power: 0.85 }), over: run("12 m, blasted (too much power)", { x: 34, d: 12, tx: CX + 2.9, power: 1.1 }),
};
const need = (ok: boolean, s: string) => { if (!ok) { console.error("UNFAIR: " + s); process.exitCode = 1; } };
need(r.c8 > r.c18 && r.c12 > r.c18 && r.c18 > r.c33, "nearer should beat further"); need(r.c8 > r.m8 + 0.15, "a corner should beat the middle"); need(r.c12 > r.c12r, "a man on you should make it harder"); need(r.c12 > 0.45 && r.c12 < 0.93, "12 m corner should be a good chance"); need(r.c33 < 0.12, "33 m should be rare"); need(r.over < r.c12, "too much power should cost you");
