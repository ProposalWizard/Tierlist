/**
 * GOAL RECREATIONS (matchday highlights, 2 Dec 2026): lib/star/goalRecreate/plan.ts
 * and lib/star/three3d/proClubsCam.ts. For every kind of goal (open play, through
 * ball, cross header, corner, penalty, free kick, own goal): the ball reaches the
 * scorer at the strike, goes in where the data says, ends in the net; no two men
 * closer than 1.4 m at any moment (RUL-3D-005); the same goal is the same film.
 */
import { planGoal, pathAt, type RecreateGoal } from "../../lib/star/goalRecreate/plan";
import { makeProClubsCam, stepProClubsCam } from "../../lib/star/three3d/proClubsCam";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } else console.log("ok  ", m); };
const base = { minute: "10'", team: "A", teamAbbr: "AAA", side: "home" as const, scorerName: "X", score: { home: 1, away: 0 } };
const goals: RecreateGoal[] = [
  { ...base, bodyPart: "right foot", situation: "open play", assistType: "pass", assister: "Y", startXY: { x: 34.5, y: 16.4 }, goalMouthTarget: "bottom left", goalMouth: { x: 31.6, z: 0.25 } },
  { ...base, bodyPart: "left foot", situation: "open play", assistType: "through ball", assister: "Y", startXY: { x: 43, y: 9.4 }, goalMouthTarget: "bottom right", goalMouth: { x: 36.6, z: 0.25 } },
  { ...base, bodyPart: "header", situation: "open play", assistType: "cross", assister: "Y", startXY: { x: 32.9, y: 7.4 }, goalMouthTarget: "top left", goalMouth: { x: 31.2, z: 2.05 } },
  { ...base, bodyPart: "header", situation: "corner", assistType: "corner", assister: "Y", startXY: { x: 39.5, y: 4.5 }, goalMouthTarget: "bottom left", goalMouth: { x: 31.3, z: 0.25 } },
  { ...base, bodyPart: "right foot", situation: "penalty", assistType: "none", startXY: { x: 34, y: 11 }, goalMouthTarget: "bottom left", goalMouth: { x: 31.4, z: 0.25 } },
  { ...base, bodyPart: "right foot", situation: "free kick", assistType: "none", startXY: { x: 28, y: 22 }, goalMouthTarget: "top right", goalMouth: { x: 36.6, z: 2.05 } },
  { ...base, bodyPart: "right foot", situation: "own goal", assistType: "none", startXY: { x: 33, y: 2.8 }, goalMouthTarget: "centre", goalMouth: { x: 33.5, z: 1.0 } },
  { ...base, bodyPart: "right foot", situation: "open play", assistType: "none", startXY: { x: 20, y: 12 }, goalMouthTarget: "bottom right", goalMouth: { x: 37, z: 0.25 } },
];
for (const g of goals) {
  const name = `${g.situation}/${g.bodyPart}/${g.assistType}`;
  const p = planGoal(g, { seed: 1 });
  const b = p.ball(p.tContact - 1e-3);
  ok(Math.hypot(b.x - p.shotFrom.x, b.y - p.shotFrom.y) < 0.6, `${name}: the ball is at the strike spot at the strike`);
  const inG = p.ball(p.tGoal + 1e-3);
  ok(Math.abs(inG.x - g.goalMouth.x) < 0.4 && Math.abs(inG.z - g.goalMouth.z) < 0.4 && inG.inNet, `${name}: in at the ${g.goalMouthTarget} (x ${inG.x.toFixed(2)}, z ${inG.z.toFixed(2)})`);
  const end = p.ball(p.duration);
  ok(end.inNet && end.y < 0 && end.y > -2.0 && end.z >= 0.1, `${name}: ends in the net`);
  let minD = 99;
  for (let t = 0; t <= p.duration; t += 0.05) for (const a of p.actors) for (const c of p.actors) if (a.id < c.id) {
    const A = pathAt(a.path, t), C = pathAt(c.path, t);
    minD = Math.min(minD, Math.hypot(A.x - C.x, A.y - C.y));
  }
  ok(minD >= 1.4, `${name}: no two men closer than 1.4 m (closest ${minD.toFixed(2)})`);
  const q = planGoal(g, { seed: 1 });
  ok(JSON.stringify(q.actors) === JSON.stringify(p.actors), `${name}: same goal, same film`);
}
// the Pro Clubs camera: behind and above the man, looking the way he attacks
const cam = makeProClubsCam();
let c = stepProClubsCam(cam, { you: { x: 34, y: 20, vx: 0, vy: -5 }, ball: { x: 34, y: 19.4, z: 0.11 }, attack: { x: 34, y: 0 } }, 1 / 30);
ok(c.pos.y > 20 + 5 && c.pos.z > 2.5 && c.look.y < 20, `Pro Clubs camera behind (y ${c.pos.y.toFixed(1)}) and above (z ${c.pos.z.toFixed(1)}) him, looking up the pitch`);
for (let i = 0; i < 60; i++) c = stepProClubsCam(cam, { you: { x: 34 + i * 0.1, y: 20, vx: 6, vy: 0 }, ball: { x: 34, y: 19, z: 0.11 }, attack: { x: 34, y: 0 } }, 1 / 30);
const off = Math.abs((c.heading * 180) / Math.PI + 90);
ok(off > 5 && off <= 71, `a run across the pitch turns it ${off.toFixed(0)}° (never more than 70° off the goal)`);
if (fails) { console.log(`${fails} failed`); process.exit(1); }
console.log("all passed");
