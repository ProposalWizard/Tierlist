/** The eight balls that come to you, by division (lib/star/style3d/ballTypes.ts; Harry, 30 Dec 2026: "Use all eight"). */
import { makeChance, PictureMemory } from "../../lib/star/chanceMaker";
import { mulberry32 } from "../../lib/star/season";
import { careerBuildUp } from "../../lib/star/leadInGen";
import { leadInEntities } from "../../lib/star/leadIn";
import { airCrossClock, airPathFor } from "../../lib/star/airLive";
import { dribbleLevelFor } from "../../lib/star/dribbleDeal";
import { BALL_COLUMN, BALL_MIX, BALL_TYPES, ballOf, drawingBrings, leadWithBall, pickBall } from "../../lib/star/style3d/ballTypes";
import { playPool } from "../../lib/star/authoredChance";
import { airZOf } from "../../lib/star/airDrawings";
import type { Scenario } from "../../lib/star/canvasEngine";

let n = 0, bad = 0;
const ok = (v: boolean, m: string) => { n++; if (!v && ++bad <= 20) console.log("BAD", m); };
const men = (sc: Scenario) => [...sc.teammates, ...(sc.runner ? [sc.runner.pos] : []), ...sc.secondaryRunners.map((r) => r.pos)].map((p) => `${p.x.toFixed(6)},${p.y.toFixed(6)}`).sort().join(" ");

for (let c = 0; c < 5; c++) {
  const sum = (k: string) => BALL_TYPES.filter((b) => b.kind === k).reduce((a, b) => a + BALL_MIX[b.id][c], 0);
  ok(sum("header") === 48 && sum("volley") === 52, `column ${c}: headers 48, first-time hits 52, so the match's own split stays`);
  for (const k of ["header", "volley"]) { // the table is what is dealt
    const got: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) { const b = pickBall(k, c, (i + 0.5) / 1000)!; got[b.id] = (got[b.id] ?? 0) + 1; }
    for (const b of BALL_TYPES) if (b.kind === k) ok(Math.abs(got[b.id] - (1000 * BALL_MIX[b.id][c]) / sum(k)) < 1.5, `column ${c}: ${b.id} as often as the table says`);
  }
}
ok(pickBall("cutback", 4, 0.5) === null && pickBall("one_on_one", 0, 0.1) === null, "any other chance is a still ball");
ok(BALL_COLUMN[dribbleLevelFor("national_league_north", "FA Cup")] === 0 && BALL_COLUMN[dribbleLevelFor("league_one", "FA Cup")] === 2 && BALL_COLUMN[dribbleLevelFor("championship", "Europa League")] === 4 && BALL_COLUMN[dribbleLevelFor(undefined)] === 4, "a cup goes by your own division, Europe by the top");
for (const b of BALL_TYPES) ok(playPool(b.kind).filter((m) => drawingBrings(m, b)).length >= 5, `${b.id}: five drawings or more bring it`);

for (const kind of ["header", "volley"] as const) for (const column of [0, 2, 4]) {
  const memory = new PictureMemory(`t${kind}${column}`, false), pick = mulberry32(5);
  for (let i = 0; i < 120; i++) {
    const seed = i * 7919 + 11, u = pick(), sc = makeChance({ source: { from: "kind", kind }, rng: mulberry32(seed), memory, airBall: { column, u } }).sc, b = ballOf(sc)!;
    ok(!!b && b === pickBall(kind, column, u), "it is the ball that was dealt");
    if (!b) continue;
    const p = airPathFor(sc), a = p.at(0), e = p.at(p.durS), c = sc.teammates[0];
    ok(Math.hypot(a.x - c.x, a.y - c.y) < 1e-6 && Math.hypot(e.x - sc.ball.x, e.y - sc.ball.y) < 1e-6, `${b.id}: from him to you`);
    ok(Math.abs(e.z - airZOf(sc)) < 1e-6, `${b.id}: it reaches you at the height you hit it`);
    ok(p.durS >= 1.1 && p.durS < 2.6, `${b.id}: time to see it (${p.durS.toFixed(2)})`);
    for (let k = 1; k < 24; k++) { const q = p.at((p.durS * k) / 24); if (q.z < 1.95 && Math.hypot(q.x - e.x, q.y - e.y) > 1.2) ok([...sc.defenders, sc.keeper].every((d) => Math.hypot(d.x - q.x, d.y - q.y) > 0.85), `${b.id}: it does not go through a defender`); }
    const again = makeChance({ source: { from: "kind", kind }, rng: mulberry32(seed), airBall: { column, u } }).sc;
    ok(JSON.stringify(ballOf(JSON.parse(JSON.stringify(again)) as Scenario)) === JSON.stringify(b), "a copy (a replay) keeps its ball");
    if (i % 4) continue;
    const L = careerBuildUp(sc, { opening: false, fresh: true, seed, us: "Us", them: "Them", usStrength: 75, themStrength: 75, frame: { ...sc.viewport }, minute: 30, scoreDiff: 0 } as never);
    if (!L || L.offside) continue;
    const before = men(sc), keys = leadInEntities(sc).map((q) => q.key), W = leadWithBall(L, sc, keys), clock = airCrossClock(W), last = W.ballAt(W.durS);
    { // the build-up moves the match's own ball about while it plays: the pass must not follow it (30 Dec 2026: it stayed at the passer's feet)
      const at = { x: sc.ball.x, y: sc.ball.y }, mid = W.ballAt(clock.t0 + clock.D * 0.6), q = W.ballAt(clock.t0);
      Object.assign(sc.ball, { x: q.x, y: q.y }); const now = W.ballAt(clock.t0 + clock.D * 0.6); Object.assign(sc.ball, at);
      ok(Math.hypot(now.x - mid.x, now.y - mid.y) < 1e-6, "the pass goes where it goes, whatever the match's ball does");
    }
    ok(Math.hypot(last.x - sc.ball.x, last.y - sc.ball.y) < 1e-6 && clock.D >= 1.1 - 1e-6, `${b.id}: the build-up ends on it`);
    for (const key of keys) {
      const x = L.posAt(key, L.durS), y = W.posAt(key, W.durS); ok((!x && !y) || (!!x && !!y && Math.hypot(x.x - y.x, x.y - y.y) < 1e-6), `${b.id}: everyone ends where the drawing has him`);
      for (let t = clock.t0 + 0.1; t < W.durS; t += 0.1) { const q = W.posAt(key, t - 0.1), r = W.posAt(key, t); if (q && r) ok(Math.hypot(q.x - r.x, q.y - r.y) < 1.05, `${b.id}: nobody sprints faster than a man can (${(Math.hypot(q.x - r.x, q.y - r.y) * 10).toFixed(1)} m/s)`); }
    }
    let was = W.ballAt(0);
    for (let t = 0.02; t <= W.durS; t += 0.02) { const q = W.ballAt(t); ok(Math.hypot(q.x - was.x, q.y - was.y) < 0.8, `${b.id}: the ball never jumps`); was = q; }
    ok(men(sc) === before, "building it moves nobody");
  }
}
{ // nobody stands anywhere new: the same people in the same places as without the ball
  let same = 0, all = 0;
  for (let i = 0; i < 200; i++) for (const b of BALL_TYPES) {
    const made = makeChance({ source: { from: "kind", kind: b.kind }, rng: mulberry32(i * 31 + 7) }).sc, was = men(made), had = JSON.stringify([made.defenders, made.keeper, made.player, made.ball]);
    const { giveBall } = await import("../../lib/star/style3d/ballTypes");
    if (!giveBall(made, b, 0.5)) continue;
    all++; if (men(made) === was && JSON.stringify([made.defenders, made.keeper, made.player, made.ball]) === had) same++;
  }
  ok(all > 300 && same === all, `every man where the drawing has him (${same} of ${all})`);
}
console.log(bad ? `FAIL ballTypes (${bad} of ${n})` : `PASS ballTypes (${n} checks)`);
process.exit(bad ? 1 : 0);
