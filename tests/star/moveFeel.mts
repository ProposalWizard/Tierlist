/** Weight on top of the clips (lib/star/style3d/moveFeel.ts). npx tsx tests/star/moveFeel.mts */
import { BLEND, blendFor, feelStep, LEAP, leapAt, leapTo, meets, newFeel } from "../../lib/star/style3d/moveFeel";
let bad = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) bad++; };
const D = 1 / 60, loco = (n: string) => /^(walk|jog|run|sprint)$/.test(n);
const go = (v: (t: number) => [number, number], yaw: (t: number) => number, look: number | null, s: number) => {
  let m = newFeel(), lo = 9, hi = -9, bank = 0, step = 0, at = 0;
  for (let t = 0; t < s; t += D) { const p = m, [x, y] = v(t); m = feelStep(m, x, y, yaw(t), look, 1, D); lo = Math.min(lo, m.lean); hi = Math.max(hi, m.lean); if (Math.abs(m.bank) > Math.abs(bank)) bank = m.bank; step = Math.max(step, Math.abs(m.lean - p.lean), Math.abs(m.bank - p.bank), Math.abs(m.look - p.look)); at = m.look; }
  return { m, lo, hi, bank, step, at };
};
const up = go((t) => [0, Math.min(7, t * 7)], () => 0, null, 1);
ok(up.hi > 0.08, `setting off he leans into it (${up.hi.toFixed(2)} rad)`);
let b = newFeel(), back = 0;
for (let t = 0; t < 2; t += D) { b = feelStep(b, 0, t < 1 ? 7 : Math.max(0, 7 - (t - 1) * 12), 0, null, 1, D); back = Math.min(back, b.lean); }
ok(back < -0.12 && back > -0.3, `braking he leans back (${back.toFixed(2)} rad)`);
ok(Math.abs(go(() => [0, 0], () => 0, null, 1).m.lean) < 1e-3, "standing still, none");
const w = 1.4, bend = go((t) => [6 * Math.sin(w * t), 6 * Math.cos(w * t)], (t) => w * t, null, 2);
ok(bend.bank > 0.1 && bend.bank < 0.32, `round a bend to his left he leans into it (${bend.bank.toFixed(2)} rad)`);
ok(Math.max(up.step, bend.step) < 0.055, "never more than 3 degrees in a picture");
const l = go(() => [0, 3], () => 0, 0.7, 1.5), r = go(() => [0, 3], () => 0, -0.7, 1.5), behind = go(() => [0, 3], () => 0, 3.0, 1.5);
ok(l.at > 0.2 && Math.abs(l.at + r.at) < 1e-6, `his eyes go to the ball beside him (${l.at.toFixed(2)} rad)`);
// (until 28 Dec 2026 he looked away from a ball behind him; Harry: "make sure the player is always somewhat facing the ball", RUL-3D-032)
const deg = (v: number) => (v * 180) / Math.PI, side = go(() => [0, 3], () => 0, 1.5, 1.5).m, flat = go(() => [0, 8], () => 0, 3.0, 1.5).m;
ok(deg(1.5 - side.chest) < 60 && deg(1.5 - side.chest - side.look) < 5, `a ball square of his run: chest ${deg(1.5 - side.chest).toFixed(0)} degrees off it, eyes on it`);
ok(behind.m.chest <= 0.71 && behind.m.look <= 1.21 && behind.m.chest + behind.m.look > 1.6, `a ball right behind him: over his shoulder as far as a neck goes (${deg(behind.m.chest).toFixed(0)} + ${deg(behind.m.look).toFixed(0)} degrees), no further`);
ok(flat.chest < 0.45, `flat out his chest turns less (${deg(flat.chest).toFixed(0)} degrees)`);
let w0 = newFeel(), flips = 0, turned = 0;
for (let t = 0; t < 3; t += D) { const q = w0; w0 = feelStep(w0, 0, 3, 0, Math.PI + 0.3 * Math.sin(t * 9), 1, D); turned = Math.max(turned, Math.abs(w0.look + w0.chest - q.look - q.chest)); if (t > 0.6 && q.look * w0.look < 0) flips++; }
ok(flips === 0 && turned < 0.22, "a ball crossing behind him: he stays over the one shoulder, no snap round");
ok(BLEND.strike <= 0.1 && blendFor("idle", "sprint", loco) <= 0.14 && blendFor("jog", "run", loco) > 0.2, "into a strike and off his mark at once; one gait into the next softly");
const lp = leapTo({ x: 0.3, y: 0, z: 2.6 }, 1); let top = 0, last = 0, jump = 0;
if (lp) for (let t = -0.6; t < 1; t += D) { const u = leapAt(lp, t)?.up ?? 0; jump = Math.max(jump, Math.abs(u - last)); last = u; top = Math.max(top, u); }
ok(!!lp && top > 0.2 && jump < 0.12 && last === 0, `a high ball: up ${(top * 100).toFixed(0)} cm to head it and down again, no jump cut`);
const cross = { x: 6, y: 0, z: 2.9, vx: -12, vy: 0, vz: 0 }, him = { x: 0, y: 0, vx: 0, vy: 0 }, edge = meets(cross, him, LEAP.reach, 0.75), at = meets(cross, him, LEAP.reach, 0.75, LEAP.near);
ok(!!edge && !!at && at.soon > edge.soon && Math.abs(6 - 12 * at.soon - LEAP.near) < 1e-6 && at.z < edge.z - 0.2, `a dropping cross he goes up for where it gets to his head (${at?.z.toFixed(2)} m, not ${edge?.z.toFixed(2)} m)`);
console.log(bad ? `${bad} failed` : "all passed"); process.exit(bad ? 1 : 0);
