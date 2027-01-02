/**
 * Runs Home for Tea without a picture, with a few made-up thumbs, and prints how each race went.
 *   npx tsx tools/toss/dash.mts [-v]
 */
import { Dash } from "../../lib/toss/dash/race";
import { MINE } from "../../lib/toss/dash/course";
import { HOME_FOR_TEA } from "../../lib/toss/levels/dash";
import { strike, STEP } from "../../lib/toss/sim";
import { dashThumb, THUMBS } from "../../lib/toss/dash/thumbs";

const v = process.argv.includes("-v");
for (const name of Object.keys(THUMBS) as (keyof typeof THUMBS)[]) {
  const d = new Dash(HOME_FOR_TEA), think = dashThumb(THUMBS[name]); d.go(); let real = 0, n = 0; const t0 = performance.now();
  while (!d.over && n < 120 * 90) { const a = think(d); if (a.kick) { const l = d.aim(); if (l) { const s = strike(l, a.kick); d.kick(s.v, s.w, a.kick); } } d.step(a.lane); real += STEP / d.slow; n++; if (v && n % 60 === 0) console.log(d.t.toFixed(1), d.mode, "s", d.you.s.toFixed(1), "lane", d.you.lane.toFixed(2), "ball", d.sb.toFixed(1), d.lb.toFixed(2), d.sim.ball.p.y.toFixed(2), "| deano", d.deano.act, d.deano.s.toFixed(1)); }
  const c = (e: string) => d.tells.filter((t) => t.e === e).length;
  console.log(`${name.padEnd(10)} ${d.over ? "home" : "LOST"} ${d.yourHome.toFixed(2)}s  Deano ${d.hisHome.toFixed(2)}s  on the clock ${real.toFixed(1)}s  stars ${d.stars.map(Number).join("")}  lost the ball ${c("lose")} (${d.tells.flatMap((t) => (t.e === "lose" ? [t.why] : []))})  new ball ${c("fresh")}  goes at the window ${d.tries}  nicked ${c("nick")}  ${(performance.now() - t0).toFixed(0)}ms`);
}
void MINE;
