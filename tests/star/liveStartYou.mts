/**
 * WHERE YOU ARE DRAWN IN A BUILD-UP (31 Dec 2026: in every 3D build-up on the ground you were drawn beside the ball, running
 * after it from man to man, up to 38 m from where the match had you).
 *  1. through every build-up the 3D may not stand you by the ball: ballIsYours is false, so you are drawn at the match's own spot;
 *     only the last steps of a build-up that ends with you standing over the ball may differ (JOIN_KICK: you come to the side you kick from);
 *  2. engineView.ts places you by the ball in two ways, and asks ballIsYours before both: neither may be taken out or added to.
 *  3. your run onto the ball is clear: nobody within YOUR_ROOM of you in your last 1.5 s before it, but the man marking you.
 * The picture itself needs a browser: this holds the rule, not the pixels.
 *
 * Run with:  npx tsx tests/star/liveStartYou.mts
 */
import fs from "node:fs";
import { ballIsYours, joinsKick, JOIN_KICK } from "../../lib/star/style3d/setPiece3d";
import { servedChances } from "../../lib/star/fhr/servedChances";
import { fhrBuildUpFor, fhrWantsBuildUp, YOUR_ROOM } from "../../lib/star/fhr/buildUp";
import { leadInEntities, leadTrack } from "../../lib/star/leadIn";
import { fillTeams } from "../../lib/star/carry";
import { mulberry32 } from "../../lib/star/season";
import { setVisitSalt } from "../../lib/star/chanceMaker";

let bad = 0; const ok = (c: boolean, m: string) => { if (!c) { bad++; console.log("FAIL", m); } };
setVisitSalt(0);
let starts = 0, frames = 0, most = 0, was = 0;
for (const c of servedChances({ count: 160, seed: 29 })) {
  if (!fhrWantsBuildUp(c.sc.kind, c.moment)) continue;
  const sc = JSON.parse(JSON.stringify(c.sc)), L = fhrBuildUpFor(sc, c.moment); if (!L) continue;
  const track = leadTrack(L, leadInEntities(sc).map((e) => e.key)); starts++;
  ok(!L.passMen?.some(Boolean) || !!L.passMen[(L.passStart ?? []).indexOf(track.lastPass)], `${sc.kind}: the camera takes your own carry for the pass to you, and leaves you out until then`);
  for (let t = 0; t < L.durS; t += 1 / 10) {
    const you = track.youAt(t), b = track.ballAt(t); if (!you) continue; frames++;
    ok(joinsKick({ t, track, runs: true }) === 0, "you run on with it: never pulled to the ball"); if (t < L.durS - JOIN_KICK.fromS) ok(joinsKick({ t, track }) === 0, "pulled to the ball before the last steps");
    const byBall = { x: b.x - 0.5, y: b.y + 1.2 }, at = ballIsYours({ leadIn: { t }, air: null }) ? byBall : you;
    most = Math.max(most, Math.hypot(at.x - you.x, at.y - you.y)); was = Math.max(was, Math.hypot(byBall.x - you.x, byBall.y - you.y));
  }
}
// 3. …with the chance's own men, and with both sides filled in (a run with the ball: /star-dribble-dev)
let near = 0;
for (const full of [false, true]) for (const [n, c] of servedChances({ count: 160, seed: 29 }).entries()) {
  if (!fhrWantsBuildUp(c.sc.kind, c.moment) || (full && !["long_range", "through_ball"].includes(c.sc.kind))) continue;
  const sc = JSON.parse(JSON.stringify(c.sc)); if (full) fillTeams(sc, mulberry32(700 + n));
  const L = fhrBuildUpFor(sc, c.moment); if (!L || L.offside) continue; near++;
  const gap = (p: { key: string }, t: number) => { const a = L.posAt(p.key, t), b = L.posAt("you", t); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 99; };
  const marks = L.people.filter((p) => p.side === "opp").sort((a, b) => gap(a, L.durS) - gap(b, L.durS))[0]?.key, gets = [...L.acts].reverse().find((a) => a.type === "pass")?.t1 ?? L.durS;
  for (const p of L.people) if (p.key !== "you" && p.key !== marks) for (let t = Math.max(0, gets - YOUR_ROOM.s); t <= L.durS; t += 1 / 15) if (gap(p, t) < YOUR_ROOM.m - 0.06) { ok(false, `${sc.kind} ${n}${full ? " (full sides)" : ""}: ${p.key} is ${gap(p, t).toFixed(2)} m from you ${(gets - t).toFixed(1)} s before the ball is`); break; }
}
ok(near > 60, `only ${near} build-ups looked at`);
const page = fs.readFileSync(new URL("../../app/star-dribble-dev/TakeOnTest.tsx", import.meta.url), "utf8");
ok(!/posAt/.test(page), "the dribble page moves the build-up's men itself: he passed from where he was not, and a team-mate ran through you");
ok(starts > 30, `only ${starts} build-ups`);
ok(most <= 0.5, `you are drawn ${most.toFixed(1)} m from where the match has you`);
ok(ballIsYours({ leadIn: null, air: null }), "the ball is yours once the build-up is over"); ok(ballIsYours({ leadIn: { t: 1 }, air: { t: 0 } }), "a cross on its way: you wait where you meet it");
const src = fs.readFileSync(new URL("../../lib/star/style3d/engineView.ts", import.meta.url), "utf8");
const calls = src.split("\n").filter((l) => /[^.\w]takerSpot\(/.test(l)), over = src.split("\n").filter((l) => /g === you && !g\.drawn && ball/.test(l));
ok(calls.length === 1 && calls[0].includes("join > 0") && /const waits = !ballIsYours\(f\), join = !waits \? 1 : g === you && f\.leadIn \? joinsKick\(f\.leadIn\) : 0;/.test(src), "takerSpot is used without asking whether the ball is yours"); ok(over.length === 1 && over[0].includes("!waits"), "you are stood over the ball without asking whether it is yours");
console.log(`${starts} build-ups, ${frames} moments: drawn at most ${most.toFixed(2)} m from the match's own spot (by the ball it would be up to ${was.toFixed(0)} m)`);
console.log(bad ? `${bad} failed` : "liveStartYou: all ok"); if (bad) process.exit(1);
