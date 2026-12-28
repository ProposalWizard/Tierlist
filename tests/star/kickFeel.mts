/** Your kick in the 3D match, from the tap to the next step (lib/star/style3d/kickPlay.ts). npx tsx tests/star/kickFeel.mts */
import { KICK_PLAY, OUT_PACE, landTime, outStep, settledAt, settledSwing, SETTLED, swingFrom, swingTime, waitFor } from "../../lib/star/style3d/kickPlay";
import { waitingAt } from "../../lib/star/style3d/kickStance";
let bad = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) bad++; };
const C = 1.367, D = 1 / 48;
for (const wait of [0.05, 0.1, 0.165]) {
  const from = swingFrom(C, wait);
  let last = -1, t = 0, up = true, seen = 0;
  for (let l = wait; l > 1e-6; l -= D) { t = swingTime(C, from, l - D, wait - D); up &&= t >= last - 1e-9; last = t; if (t < C - 1e-6) seen++; }
  ok(up && Math.abs(t - C) < 1e-6, `unseen until now, ${(wait * 1000).toFixed(0)} ms at the ball: the leg only goes forward and is on the ball in the last picture`);
  ok(C - from >= KICK_PLAY.backMin && seen >= 1, `  and the way in is seen (${seen} pictures before the ball)`);
}
for (const clip of Object.keys(SETTLED)) for (const total of [0.12, 0.2, 0.35]) {
  const s = settledAt(clip, C); let most = 0, step = 0, last = s;
  for (let l = total; l > -D; l -= 1 / 240) { const t = settledSwing(clip, C, l, total); most = Math.max(most, C - t); step = Math.max(step, Math.abs(t - last)); last = t; }
  ok(Math.abs(settledSwing(clip, C, total, total) - s) < 0.02 && last === C, `${clip}, ${total} s: from settled to the ball`);
  ok(most <= SETTLED[clip].back + 1e-6 && step < 0.012, `  drawn back a little (${(most * 1000).toFixed(0)} ms of clip), never a jump`);
}
ok(waitFor(0) < waitFor(1) && waitFor(1) < 0.2, "a harder kick waits a little longer at the ball");
const land = landTime(C, 2.6, [[0.4, 0.6], [2.1, 2.5]]);
ok(land > C + 0.3 && land <= C + KICK_PLAY.outAfter, `the follow-through plays ${(land - C).toFixed(2)} s, then he steps on`);
let o = { v: 0.6, into: true }, far = 0, top = 0, s = 0;
while (o.v > 0 && s < 6) { o = outStep(o, D); far += o.v * D; top = Math.max(top, o.v); s += D; }
ok(top <= OUT_PACE && far > 0.6 && far < 1.6 && s < 3, `out of it: ${far.toFixed(1)} m of a walk that slows to a stand in ${s.toFixed(1)} s`);
let b0 = 9, b1 = -9, u0 = 9, u1 = -9, j = 0, was = waitingAt(0);
for (let t = 0; t < 12; t += D) { const w = waitingAt(t); b0 = Math.min(b0, w.breath); b1 = Math.max(b1, w.breath); u0 = Math.min(u0, w.up); u1 = Math.max(u1, w.up); j = Math.max(j, Math.abs(w.up - was.up)); was = w; }
ok(b1 - b0 > 0.9 && u0 < 0.05 && u1 > 0.95 && j < 0.15, "waiting he breathes, and looks from the ball up to the goal and back, never in a snap");
console.log(bad ? `${bad} failed` : "all passed"); process.exit(bad ? 1 : 0);
