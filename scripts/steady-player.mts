/**
 * A STEADY PLAYER'S SHOTS, BY SKILL (card L5, Dec 2026). The real shot and the
 * real keeper: he aims a yard inside the far post with an ordinary thumb (a
 * couple of degrees out, power not exact) and we count what goes in, next to
 * the odds "Sim this match" uses for the same chance.
 *   N=600 npx tsx scripts/steady-player.mts
 */
import { buildScenario, initDefenders, stepDefenders, stepKeeper, stepReactions, stepBall, launch, type Outcome, type ScenarioKind } from "../lib/star/canvasEngine";
import { POST_L, POST_R } from "../lib/star/pitch";
import { mulberry32 } from "../lib/star/season";
import { simOdds } from "../lib/star/simMatch";

const N = Number(process.env.N ?? 600), DT = 1 / 60;
const KINDS: ScenarioKind[] = ["one_on_one", "tight_angle", "long_range", "penalty"];
for (const kind of KINDS) {
  for (const skill of [30, 60, 80, 99]) {
    let own = 0, reb = 0, shots = 0;
    for (let i = 0; i < N; i++) {
      const rng = mulberry32(i * 1013 + 77);
      const sc = buildScenario(kind, rng, 78, 60, skill);
      initDefenders(sc, rng);
      const far = sc.keeper.x > (POST_L + POST_R) / 2 ? POST_L + 1 : POST_R - 1;
      const dx = far - sc.ball.x, dy = -sc.ball.y, d = Math.hypot(dx, dy);
      const off = (rng() + rng() - 1) * 0.06; // about 2 degrees, 3.4 at most
      const ball = launch(sc, { x: dx * Math.cos(off) - dy * Math.sin(off), y: dx * Math.sin(off) + dy * Math.cos(off) },
        Math.min(1, (0.55 + d / 70) * (0.9 + rng() * 0.2)), { cx: 0, cy: -0.1 - rng() * 0.25 }, { power: skill, technique: skill }, rng);
      let res: Outcome | null = null;
      for (let k = 0; k < 2500 && !res; k++) { stepDefenders(sc, DT, ball.pos, false, ball); stepKeeper(sc, DT); stepReactions(sc, ball, DT, rng); res = stepBall(ball, sc, rng, DT); }
      shots++;
      if (res === "goal" && !(sc.receiverShots ?? 0)) own++; else if (res === "goal" || res === "rebound") reb++;
    }
    const o = simOdds(kind, { power: skill, technique: skill, vision: skill, pace: skill }, 78);
    console.log(`${kind.padEnd(11)} skill ${skill}: played yours ${(100 * own / shots).toFixed(0)}% team-mate's ${(100 * reb / shots).toFixed(0)}% · sim ${o.shot ? `${(100 * o.goal).toFixed(0)}% / ${(100 * o.assist).toFixed(0)}%` : "-"}`);
  }
}
