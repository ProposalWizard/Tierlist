/**
 * TWO PEOPLE IN ONE MATCH: turning it round changes nothing, neither side is
 * better, and two screens a slow line apart show the same match.
 *   npx tsx tests/star/liveTwo.mts [matches] [first seed]
 */
import { hyp, type State } from "../../lib/star/live/base";
import { asPal, cloneState, newMatch, step, turn, userPlay, userShoot, userSkill, userTackle, passTarget, canHit } from "../../lib/star/live/sim";
import { duelFor } from "../../lib/star/live/teams";
import { doIt, Guest, Host, pack, unpack, type Do, type Down, type Up } from "../../lib/star/live/net";
let bad = 0; const ok = (c: boolean, m: string) => { if (!c) { bad++; if (bad < 20) console.error("FAIL " + m); } };
let rs = 1; const R = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; };
/** Somebody plain at the controls, always seen as team 0. */
function brain(S: State, m: { wait: number }, dt: number, act: (d: Do) => void) {
  const y = S.men[S.you], b = S.ball, c = S.ctl, o = S.owner >= 0 ? S.men[S.owner] : null, to = (x: number, z: number) => { const d = hyp(x - y.x, z - y.y); c.mx = d > 0.3 ? (x - y.x) / d : 0; c.my = d > 0.3 ? (z - y.y) / d : 0; }; c.sprint = c.shield = c.press = false; c.idle = 0; m.wait -= dt;
  if (S.phase === "dead") { if (S.restart?.taker === S.you && S.restart.ready && m.wait < 0) { m.wait = 0.6; if (S.restart.kind === "penalty" || S.restart.direct) act({ k: "shoot", a: { kind: "auto", dx: 34 + (R() < 0.5 ? -2.8 : 2.8) - b.x, dy: -b.y, power: 0.7, curl: 0 } }); else { const t = passTarget(S, false); if (t) act({ k: "play", t }); } } return; }
  if (S.phase !== "play") return;
  if (o === y) { const near = Math.min(...S.men.filter((q) => q.team === 1 && !q.off).map((q) => hyp(q.x - y.x, q.y - y.y))); to(34 + Math.sin(S.t) * 6, 6); c.sprint = near > 5; if (m.wait < 0 && canHit(S)) { if (b.y < 20 && Math.abs(b.x - 34) < 15) { act({ k: "shoot", a: { kind: "auto", dx: 34 + (R() < 0.5 ? -2.9 : 2.9) - b.x, dy: -b.y, power: 0.72, curl: 0 } }); m.wait = 0.8; } else if (S.lunge && R() < 0.5) { act({ k: "skill" }); m.wait = 0.5; } else if (near < 3) { const t = passTarget(S, R() < 0.3); if (t && t.p > 0.4) act({ k: "play", t }); m.wait = 0.5; } } }
  else if (o && o.team === 0) { to(34 + (y.x > 34 ? 8 : -8), Math.max(14, b.y - 14)); if (m.wait < 0 && R() < 0.01) { act({ k: "call" }); m.wait = 2; } }
  else if (o) { if (hyp(b.x - y.x, b.y - y.y) < 22) { to(b.x, b.y); c.press = true; c.sprint = true; if (hyp(b.x - y.x, b.y - y.y) < 1.8 && m.wait < 0) { act({ k: "tackle" }); m.wait = 0.8; } } else to(34, Math.min(70, b.y + 5)); }
  else to(b.x + b.vx * 0.3, b.y + b.vy * 0.3);
}
const clean = (S: State) => JSON.stringify(S, (_, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 + 0 : v)), fresh = (seed: number, minutes = 4) => newMatch(duelFor({ seed, a: { name: "Ann", style: (["striker", "winger", "playmaker"] as const)[seed % 3] }, b: { name: "Bo", style: (["striker", "winger", "playmaker"] as const)[seed % 3] }, minutes }));
const N = Number(process.argv[2] ?? 8), sd = Number(process.argv[3] ?? 1); rs = sd * 77 + 3;
// round and back again is where you were; and a match seen from the other end is the same match
{ const S = fresh(4), A = { wait: 0 }, B = { wait: 0 }; for (let i = 0; i < 4000; i++) { brain(S, A, 1 / 60, (d) => doIt(S, d)); asPal(S, () => brain(S, B, 1 / 60, (d) => doIt(S, d))); step(S); if (i % 97 === 0) { const a = clean(S); turn(S); ok(S.men[S.you].you && S.men[S.you].team === 0 && S.men.every((m, j) => m.id === j && m.team === (j < 11 ? 0 : 1)), "turned round it is a proper match"); const T = cloneState(S); turn(S); const same = (p: string, q: string) => p.replace(/"face":-?[\d.]+|"wayA":-?[\d.]+/g, "") === q.replace(/"face":-?[\d.]+|"wayA":-?[\d.]+/g, ""); ok(same(clean(S), a), "round and back is where you were"); const U = cloneState(S); step(U); step(T); turn(T); ok(S.phase !== "play" || hyp(U.ball.x - T.ball.x, U.ball.y - T.ball.y) < 1e-6 && U.men.every((m, j) => hyp(m.x - T.men[j].x, m.y - T.men[j].y) < 1e-6), "the same step from either end"); const V = cloneState(S); unpack(V, pack(S, true)); ok(V.men.every((m, j) => Math.abs(m.x - S.men[j].x) < 0.002) && V.phase === S.phase && V.owner === S.owner && JSON.stringify(V.score) === JSON.stringify(S.score), "packed and unpacked"); } S.ev = []; } }
// neither end is better
{ let a = 0, b = 0, w = 0, t = 0, mine = 0, his = 0, tk = 0; for (let k = 0; k < N; k++) { const S = fresh(sd * 100 + k), A = { wait: 0 }, B = { wait: 0 }; let n = 0; while (S.phase !== "end" && n++ < 60 * 700) { brain(S, A, 1 / 60, (d) => doIt(S, d)); asPal(S, () => brain(S, B, 1 / 60, (d) => doIt(S, d))); step(S); S.ev = []; } ok(S.phase === "end", "it ends"); ok(S.score[0] !== S.score[1] || S.pens !== undefined, "somebody wins"); a += S.score[0]; b += S.score[1]; if (S.score[0] > S.score[1] || S.pens === 0) w++; t += n / 3600; mine += S.me.touches; his += S.pal!.me.touches; tk += S.me.tackles + S.pal!.me.tackles; } console.log(`${N} matches: goals ${a} and ${b}, the first won ${w}, ${(t / N).toFixed(1)} minutes each, touches ${mine} and ${his}, tackles by the two ${tk}`); ok(Math.abs(mine - his) < 0.35 * (mine + his), "both are in the game"); }
// two screens, 60 to 110 ms apart each way, one message in twenty lost
for (const [lag, wob, lose, slow] of [[2, 1, 0, 1], [5, 3, 0.05, 1], [12, 4, 0.05, 1], [6, 4, 0, 2]]) {
  const S = fresh(sd + 50, 2), G = fresh(sd + 50, 2); turn(G); const wire: { at: number; m: Up | Down }[] = []; let now = 0, size = 0, msgs = 0; const post = (m: Up | Down) => { msgs++; size += JSON.stringify(m).length; if (R() >= lose) wire.push({ at: now + lag + Math.floor(R() * wob), m: JSON.parse(JSON.stringify(m)) }); };
  const h = new Host(S, post, 4 * slow), g = new Guest(G, post, slow > 1 ? 5 : 2), A = { wait: 0 }, B = { wait: 0 }; let downs = 0, ball = 0, you = 0, far = 0, k = 0, acc = 0, goals = 0, hg = 0, ms = 0; const seen: number[][] = [];
  g.onFix = (f) => { const y = G.men[G.you], x = y.x, z = y.y, n = g.n, p = G.phase; f(); if (g.n === n && p === "play" && G.phase === "play") { const d = hyp(y.x - x, y.y - z); you += d; k++; if (d > 0.5) far++; } };
  while (S.phase !== "end" && now++ < 60 * 400) {
    for (let i = 0; i < wire.length; i++) if (wire[i].at <= now) { const m = wire.splice(i--, 1)[0].m; const t0 = performance.now(); if (m.k === "dn") downs++; if (m.k === "up") h.hear(m); else g.hear(m); if (m.k === "dn") ms += performance.now() - t0; }
    brain(S, A, 1 / 60, (d) => doIt(S, d)); for (const e of h.step(1 / 60)) if (e.k === "goal") hg++; seen[h.n] = [S.men[S.pal!.you].x, S.men[S.pal!.you].y, S.ball.x, S.ball.y];
    acc += g.rate; while (acc >= 1) { acc--; if (g.stuck) { g.tell(); continue; } brain(G, B, 1 / 60, (d) => { if (doIt(G, d)) g.did(d); }); for (const e of g.step(1 / 60)) if (e.k === "goal") goals++; }
  }
  const ahead = g.n - h.n; ok(ahead < 45, `${ahead} steps ahead`);
  for (let i = 0; i < 60; i++) { now++; h.tell(); for (let j = 0; j < wire.length; j++) if (wire[j].at <= now) { const m = wire.splice(j--, 1)[0].m; if (m.k === "up") h.hear(m); else g.hear(m); } if (!g.stuck) for (const e of g.step(1 / 60)) if (e.k === "goal") goals++; g.tell(); }
  console.log(`${lag * 17} ms each way: ${Math.round(size / now * 60 / 1000)} KB and ${Math.round(msgs / now * 60)} messages a second, his man put right by ${(you / k * 100).toFixed(1)} cm on average, over half a metre ${(far / k * 100).toFixed(1)}%, ${(ms / downs).toFixed(2)} ms a message (${Math.round(k / downs * 100)}% needed putting right), ${ahead} steps ahead; score ${S.score.join("-")}, he saw ${G.score[1]}-${G.score[0]}, goals heard ${goals} of ${hg}`);
  ok(S.phase === "end" && G.phase === "end", "both see the end"); ok(S.score[0] === G.score[1] && S.score[1] === G.score[0], "the same score on both"); ok(goals === hg, "every goal is heard once"); ok(you / k < 0.25, "his man stays where he put him"); void ball; void seen;
}
void userPlay; void userShoot; void userSkill; void userTackle;
if (bad) { console.error(`${bad} failures`); process.exit(1); } console.log("ok: two people in one match");
