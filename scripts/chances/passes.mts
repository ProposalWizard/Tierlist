// How often a passing chance ends in a goal, on the drawings the game serves.
//   npx tsx scripts/chances/passes.mts <kind> [chances] [each: one line a drawing]
// A steady human pass (0.5 m off the man, 8% off the power) from someone who picks
// the best man and the best height for it: a good player's choice.
// New drawings (not picked yet) and the ones picked before are counted apart.
import { makeChance, PictureMemory } from "../../lib/star/chanceMaker";
import { initDefenders, launch, stepBall, stepDefenders, stepKeeper, stepReactions, type Outcome, type ScenarioKind, type Vec2 } from "../../lib/star/canvasEngine";
import { mulberry32 } from "../../lib/star/season";

const kind = process.argv[2] as ScenarioKind, N = Number(process.argv[3] ?? 900), DT = 1 / 180;
const EACH = process.argv.includes("each");
const rows: Record<string, { n: number; goals: number; found: number; offside: number }> = {};
const memory = new PictureMemory("passes", false);
for (let s = 0; s < N; s++) {
  const rng = mulberry32(s * 1013 + 77);
  const made = makeChance({ source: { from: "kind", kind }, rng, memory }), sc = made.sc, b = sc.ball;
  initDefenders(sc, rng);
  const mates: Vec2[] = [...(sc.runner ? [sc.runner.pos] : []), ...sc.secondaryRunners.map((r) => r.pos), sc.follower].filter((m) => m.x > 0 && m.x < 68 && m.y < 60);
  // Every man, low and lifted: 3 goes each finds the best idea; 3 fresh goes score it.
  const go = (t: Vec2, lifted: boolean, seed: number) => {
    const c = structuredClone(sc), r = mulberry32(seed), u = { power: 60, technique: 60 };
    const at = kind === "through_ball" ? { x: t.x + (34 - t.x) * 0.15, y: t.y - 2.5 } : t;
    const d = Math.hypot(at.x - b.x, at.y - b.y);
    const ball = launch(c, { x: at.x - b.x + (r() - 0.5), y: at.y - b.y + (r() - 0.5) }, Math.min(0.95, 0.2 + d / 32) * (0.92 + r() * 0.16),
      { cx: 0, cy: lifted ? -0.2 - r() * 0.6 : -0.05 }, u, r);
    let res: Outcome | null = null;
    for (let i = 0; i < 2500 && !res; i++) { stepDefenders(c, DT, ball.pos, false, ball); stepKeeper(c, DT); stepReactions(c, ball, DT, r); res = stepBall(ball, c, r, DT); }
    return { goal: res === "goal" || res === "rebound", found: !!c.receiverReached, off: res === "offside" };
  };
  let best = { v: -1, t: mates[0], lifted: false };
  for (const t of mates) for (const lifted of [false, true]) {
    let v = 0;
    for (let k = 0; k < 3; k++) { const o = go(t, lifted, s * 97 + k * 31 + 5); v += (o.goal ? 1 : 0) + (o.found ? 0.2 : 0); }
    if (v > best.v) best = { v, t, lifted };
  }
  for (let k = 0; k < 3; k++) {
    const o = go(best.t, best.lifted, s * 97 + k * 31 + 50001);
    const row = rows[EACH ? made.sourceId ?? "?" : made.sourceId?.startsWith("new-") ? "new" : "before"] ??= { n: 0, goals: 0, found: 0, offside: 0 };
    row.n++; if (o.goal) row.goals++; if (o.found) row.found++; if (o.off) row.offside++;
  }
}
for (const [k, r] of Object.entries(rows).sort()) console.log(`${kind} ${k}: ${r.n} chances, goals ${(100 * r.goals / r.n).toFixed(1)}, found a man ${(100 * r.found / r.n).toFixed(1)}, offside ${(100 * r.offside / r.n).toFixed(1)} in 100`);
