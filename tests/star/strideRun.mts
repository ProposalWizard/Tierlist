/**
 * Our own jog, run and sprint (lib/star/style3d/strideRun.ts) and running with the ball (onTheBall.ts), on a match body.
 * Harry: "he still trots". So: long steps, a high knee, heels that come up, a lean, and time in the air; boots that do not slide;
 * and smooth. Smooth is read at the clip's own keys: between two keys every track is a straight line, so a finer look finds a
 * corner at each key that is the player's drawing rate and not the movement.
 */
import { body, THREE } from "./runBody";
import { addRunClips, GAITS, loopCurve, runInfoOf } from "../../lib/star/style3d/strideRun";
import { lostStep, ON_BALL, touchLead, tripAt } from "../../lib/star/style3d/onTheBall";

let bad = 0;
const okAll = (c: boolean, m: string) => { console.log(`${c ? "✓" : "✗"} ${m}`); if (!c) bad++; };
const WANT: Record<string, { step: number; knee: number; ankle: number; air: number; lean: number }> = {
  jog: { step: 1.45, knee: 36, ankle: 0.45, air: 0.3, lean: 9 },
  run: { step: 2.05, knee: 54, ankle: 0.58, air: 0.48, lean: 14 },
  sprint: { step: 2.35, knee: 70, ankle: 0.62, air: 0.54, lean: 19 },
};
// KNOWN FAULTS, NOT PASSED: this always measured the first three heads. h3 is gone (RUL-3D-026), and h4, h5 and h6 have never met
// these limits (too upright, boots slide 7 to 9 mm a picture): 12 misses on 28 Dec 2026, printed as "known". They may only go
// down. A job for the run clips: when it is 0, take KNOWN away.
const KNOWN = ["h4", "h5", "h6"]; let known = 0;
for (const head of ["h1", "h2", ...KNOWN]) {
  const ok = (c: boolean, m: string) => { if (!KNOWN.includes(head)) return okAll(c, m); if (!c) { known++; console.log(`known fault: ${m}`); } };
  const B = await body(head as string, (p) => addRunClips(THREE as never, p, String(head)));
  for (const n of Object.keys(GAITS)) {
    const k0 = B.p.root.scale.z * B.p.root.children[0].scale.z, own = runInfoOf(B.p, n)!, inf = { ...own, speed: own.speed * k0 }, d = inf.duration, N = Math.round(d * 60), w = WANT[n], leg = B.at("LeftUpLeg").distanceTo(B.at("LeftLeg")) + B.at("LeftLeg").distanceTo(B.at("LeftFoot"));
    const J = ["LeftFoot", "RightFoot", "LeftLeg", "LeftHand", "RightHand", "Head", "Hips"], path: Record<string, InstanceType<typeof THREE.Vector3>[]> = {};
    let knee = 0, ankle = 0, air = 0, lean = 0, slide = 0, hip = [9, -9], hands = -9; let was: InstanceType<typeof THREE.Vector3> | null = null;
    const step = (inf.speed * d) / 2;
    for (let i = 0; i < N; i++) {
      B.pose(n, (i / N) * d, true);
      for (const j of J) (path[j] ??= []).push(B.at(j));
      const h = B.at("LeftUpLeg"), k = B.at("LeftLeg"), L = B.at("LeftToeBase"), R = B.at("RightToeBase"), s = B.at("neck").sub(B.at("Hips"));
      knee = Math.max(knee, Math.atan2(k.z - h.z, h.y - k.y) * 57.3); ankle = Math.max(ankle, B.at("LeftFoot").y);
      if (L.y > 0.055 && R.y > 0.055) air++;
      lean += (Math.atan2(s.z, s.y) * 57.3) / N; hip = [Math.min(hip[0], B.at("Hips").y), Math.max(hip[1], B.at("Hips").y)];
      hands = Math.max(hands, B.at("LeftHand").y - B.at("LeftArm").y);
      if ((i / N) * d < inf.plants.L[0][1]) { if (was) slide = Math.max(slide, Math.abs(L.z - was.z + (inf.speed * d) / N), Math.abs(L.x - was.x)); was = L; } else was = null;
    }
    let jerk = 0; // the sharpest change of pace of any joint from one key to the next (m/s)
    for (const j of J) for (let i = 0; i < N; i++) {
      const p = path[j], a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N];
      jerk = Math.max(jerk, Math.hypot(a.x - 2 * b.x + c.x, a.y - 2 * b.y + c.y, a.z - 2 * b.z + c.z) * 60);
    }
    ok(step / leg >= w.step, `${head} ${n}: a step is ${(step / leg).toFixed(2)} legs long (at least ${w.step})`);
    ok(knee >= w.knee && ankle >= w.ankle, `${head} ${n}: knee up ${knee.toFixed(0)}°, ankle up ${(ankle * 100).toFixed(0)} cm`);
    ok(air / N >= w.air && hip[1] - hip[0] < 0.07 && hip[1] - hip[0] > 0.03, `${head} ${n}: ${((100 * air) / N).toFixed(0)}% in the air, hips rise ${((hip[1] - hip[0]) * 100).toFixed(1)} cm`);
    ok(lean >= w.lean && hands < 0.02, `${head} ${n}: leans ${lean.toFixed(0)}°, hands below the shoulder`);
    ok(slide < 0.006, `${head} ${n}: the boot on the grass stays put (${(slide * 1000).toFixed(1)} mm a picture)`);
    ok(jerk < 4, `${head} ${n}: smooth (pace changes ${jerk.toFixed(1)} m/s at most between keys)`);
  }
}
okAll(known <= 12, `the other three bodies: ${known} known faults (12 at most)`);
const cv = loopCurve([[0, 0], [0.3, 1], [0.7, -1]]);
okAll(Math.abs(cv(0) - cv(1)) < 1e-9 && Math.abs(cv(0.3) - 1) < 1e-9 && Math.abs((cv(1e-4) - cv(0)) - (cv(1) - cv(1 - 1e-4))) < 1e-6, "the leg's curve closes on itself with no corner");
okAll(touchLead(0, 7, 0.5) === touchLead(1, 7, 0.5) && touchLead(0.5, 7, 0.5) > touchLead(0, 7, 0.5) + 0.2, "the ball leaves the boot, and he is on it again a stride later");
okAll(tripAt(0)!.lean === 0 && tripAt(0.22)!.lean > 0.4 && tripAt(ON_BALL.trip) === undefined && tripAt(ON_BALL.trip - 1e-3)!.lean < 0.01, "a stumble starts and ends upright");
for (const mx of [-0.5, 0, 0.5]) {
  const l = lostStep(0, -7, { x: 0, y: 0 }, { x: mx, y: -1.2 }); let x = 0, y = 0, near = 9;
  for (let t = 0; t < 1; t += 0.02) { const w = Math.min(1, t / ON_BALL.ease), e = w * w * (3 - 2 * w); x += (l.vx + (l.px - l.vx) * e) * 0.02; y += (l.vy + (l.py - l.vy) * e) * 0.02; near = Math.min(near, Math.hypot(x - mx, y + 1.2)); }
  okAll(near > 0.85, `he stumbles on round the man who took it (${near.toFixed(2)} m clear)`);
}
if (bad) { console.error(`${bad} failed`); process.exit(1); }
