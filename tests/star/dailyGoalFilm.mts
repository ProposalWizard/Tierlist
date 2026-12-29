/**
 * TODAY'S GOAL, THE FILM (M68): the ball is seen crossing the line in every goal
 * of the daily list, on a phone and on a computer, with nobody in front of it,
 * and the keeper is in the picture.
 *
 * Run: npx tsx tests/star/dailyGoalFilm.mts
 */
import { loadGoals } from "./realGoals/harness.mts";
import { joinGoals } from "../../lib/star/realGoals";
import { readFileSync } from "node:fs";
import RG_INDEX from "../../data/realmoments/rg_index.json";
import { DAILY_LIST } from "../../lib/star/realGoalDaily";
import { filmOfGoal } from "../../lib/star/dailyGoal";
import { planGoal, pathAt } from "../../lib/star/goalRecreate/plan";
import { cutsOf } from "../../lib/star/goalRecreate/v2cuts";
import { goalCam } from "../../lib/star/goalRecreate/goalCam";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };
type P = { x: number; y: number; z: number };

const files = (RG_INDEX as unknown as { daily: Record<string, { file: string }> }).daily;
const cache = new Map<string, ReturnType<typeof loadGoals>>();
const goalsIn = (file: string) => {
  if (!cache.has(file)) cache.set(file, file === "wc" ? loadGoals() : (() => { const r = JSON.parse(readFileSync(file === "bangers" ? "data/realmoments/bangers.json" : `data/realmoments/wyscout_${file.replace("-", "_")}.json`, "utf8")); return joinGoals(r.shots, r.goals); })());
  return cache.get(file)!;
};

/** Where a point is in the picture: 0..1 across and down (null behind the camera). */
function onGlass(c: { pos: P; look: P; fov: number }, aspect: number, p: P) {
  const f = { x: c.look.x - c.pos.x, y: c.look.y - c.pos.y, z: c.look.z - c.pos.z }, L = Math.hypot(f.x, f.y, f.z);
  f.x /= L; f.y /= L; f.z /= L;
  // to the right of the picture: looking up the pitch (towards y = 0) the attacker's right is +x
  const h = Math.hypot(f.x, f.y), r = { x: -f.y / h, y: f.x / h }, u = { x: -f.z * f.x / h, y: -f.z * f.y / h, z: h };
  const d = { x: p.x - c.pos.x, y: p.y - c.pos.y, z: p.z - c.pos.z };
  const depth = d.x * f.x + d.y * f.y + d.z * f.z;
  if (depth < 0.5) return null;
  const T = Math.tan((c.fov * Math.PI) / 360) * depth;
  return { x: 0.5 + (d.x * r.x + d.y * r.y) / (T * aspect) / 2, y: 0.5 - (d.x * u.x + d.y * u.y + d.z * u.z) / T / 2 };
}
/** How near a sight line from the camera to the ball passes a man (0 = through him). */
function hides(cam: P, ball: P, man: { x: number; y: number }) {
  const dx = ball.x - cam.x, dy = ball.y - cam.y, L2 = dx * dx + dy * dy;
  const s = ((man.x - cam.x) * dx + (man.y - cam.y) * dy) / L2;
  if (s <= 0 || s >= 0.995) return false;
  const z = cam.z + (ball.z - cam.z) * s;
  return z < 1.8 && Math.hypot(cam.x + dx * s - man.x, cam.y + dy * s - man.y) < 0.3;
}

/** The diving keeper, stretched out: is he between the camera and the ball? (body 0.9 m behind his middle to his hands 1.6 m in front) */
function keeperHides(cam: P, b: P, k: { x: number; y: number }, d: { t0: number; side: number; up: number; travel: number }, t: number) {
  if (b.y >= k.y) return false;
  const pr = Math.max(0, Math.min(1, (t - d.t0) / 0.35)), kx = k.x + d.side * d.travel * (1 - (1 - pr) ** 2);
  const s = (cam.y - k.y) / (cam.y - b.y), x = cam.x + (b.x - cam.x) * s, z = cam.z + (b.z - cam.z) * s;
  const u = (x - kx) * d.side, off = Math.abs(z - (0.35 + 2 * d.up * pr));
  return (u > -0.9 && u < 1.1 && off < 0.32) || (u >= 1.1 && u < 1.6 && off < 0.15);
}

const SHAPES = [{ name: "phone", aspect: 390 / 844, top: 0.11, foot: 0.8 }, { name: "computer", aspect: 1280 / 800, top: 0.1, foot: 0.82 }];
const lost: string[] = [], line: string[] = [], keeper: string[] = [], behind: string[] = [], through: string[] = [];
let n = 0;
for (const id of DAILY_LIST) {
  const g = goalsIn(files[id]?.file).find((q) => q.id === id);
  if (!g) { failed++; console.error("  FAIL no goal " + id); continue; }
  n++;
  const plan = planGoal(filmOfGoal(g).goals[0], { seed: 1, clearOfKeeper: true });
  const C = cutsOf(plan, plan.actors.some((a) => a.id === "assist"));
  for (const s of SHAPES) {
    const inside = (q: { x: number; y: number } | null, m = 0.03) => !!q && q.x > m && q.x < 1 - m && q.y > s.top && q.y < s.foot;
    let hid = 0, kept = 0;
    for (let t = C.toLine; t <= plan.tGoal + 0.3; t += 1 / 60) {
      const b = plan.ball(t), cam = goalCam(plan.shotFrom, plan.target.x, b, s.aspect < 0.8);
      const q = onGlass(cam, s.aspect, b);
      if (!inside(q)) lost.push(`${id} ${s.name} ${(t - plan.tGoal).toFixed(2)} ${q ? `${q.x.toFixed(2)},${q.y.toFixed(2)}` : "behind"}`);
      const crossing = Math.abs(t - plan.tGoal) < 0.1;
      if (crossing && !inside(q)) line.push(`${id} ${s.name}`);
      if (crossing) for (const a of plan.actors) {
        const p = pathAt(a.path, t);
        if (a.keeper && a.dive) p.x += a.dive.side * a.dive.travel;
        if (!a.keeper && hides(cam.pos, b, p)) hid++;
        if (a.keeper && a.dive && keeperHides(cam.pos, b, pathAt(a.path, t), a.dive, t)) kept++;
        if (a.keeper) { const k = onGlass(cam, s.aspect, { ...p, z: 1 }); if (!inside(k, 0.04)) keeper.push(`${id} ${s.name} ${k?.x.toFixed(2)},${k?.y.toFixed(2)}`); }
      }
    }
    if (hid > 4) behind.push(`${id} ${s.name} ${hid} frames`);
    if (kept > 0) through.push(`${id} ${s.name} ${kept} frames`);
  }
}
const say = (l: string[]) => (l.length ? `: ${l.length}, ${l.slice(0, 6).join(" | ")}` : "");
ok(n === DAILY_LIST.length, `every goal of the daily list is filmed (${n})`);
ok(line.length === 0, `the ball is in the picture as it crosses the line${say(line)}`);
ok(lost.length === 0, `…and from the strike to the net${say(lost)}`);
ok(keeper.length === 0, `the keeper is in the picture as it goes in${say(keeper)}`);
ok(behind.length === 0, `nobody stands in front of the ball as it goes in${say(behind)}`);
ok(through.length === 0, `the ball does not go in through the keeper${say(through)}`);
if (failed) process.exit(1);
