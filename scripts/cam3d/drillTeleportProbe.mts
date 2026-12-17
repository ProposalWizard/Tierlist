// DRILL TELEPORT PROBE (Harry, 17 Dec 2026: no teleporting to a mark). Runs each 3D drill's World headless (no
// picture: the play3d rules alone), a bot as you, and logs every man's step. Reports the top speed and every
// step faster than a sprint (9.5 m/s), grouped per drill and per man. Usage: npx tsx scripts/cam3d/drillTeleportProbe.mts
import { makeTwoTouch } from "../../lib/star/play3d/twoTouch";
import { makeHeadersVolleys } from "../../lib/star/play3d/headersVolleys";
import { makeWembley } from "../../lib/star/play3d/wembley";
import { makeKeepUps } from "../../lib/star/play3d/keepUps";
import { skillsOf } from "../../lib/star/play3d/player";
import type { World } from "../../lib/star/play3d/world";

const STEP = 1 / 60, SPRINT = 9.5;
const person = (id: string) => ({ id, name: id, skills: skillsOf(72) });
const runs: [string, () => { world: World; state: { over: boolean } }, number][] = [
  ["twoTouch", () => makeTwoTouch({ seed: 3, you: person("you"), mate: person("mate"), autoYou: true }) as never, 120],
  ["headersVolleys", () => makeHeadersVolleys({ seed: 3, bot: true, you: person("you"), leftBack: person("lb"), rightBack: person("rb") }) as never, 120],
  ["wembley", () => makeWembley({ seed: 3, mode: "normal" as never, count: 5, you: person("you"), mates: [], autoYou: true }) as never, 120],
  ["keepUps", () => makeKeepUps({ seed: 3, you: person("you"), autoYou: true }) as never, 60],
];
const out: Record<string, unknown> = {};
for (const [name, make, secs] of runs) {
  const { world, state } = make();
  const last = new Map<string, [number, number]>();
  let maxV = 0, maxWho = "";
  const ev: { id: string; t: number; d: number; v: number }[] = [];
  for (let i = 0; i < secs / STEP && !state.over; i++) {
    world.step(STEP);
    for (const p of world.players) {
      const l = last.get(p.id);
      if (l) {
        const d = Math.hypot(p.x - l[0], p.y - l[1]), v = d / STEP;
        if (v > maxV) { maxV = v; maxWho = `${p.id} t=${world.t.toFixed(2)}`; }
        if (v > SPRINT) ev.push({ id: p.id, t: +world.t.toFixed(2), d: +d.toFixed(2), v: +v.toFixed(1) });
      }
      last.set(p.id, [p.x, p.y]);
    }
  }
  out[name] = { secs: +world.t.toFixed(1), maxSpeed: +maxV.toFixed(1), maxWho, overSprint: ev.length, events: ev.slice(0, 30) };
}
console.log(JSON.stringify(out, null, 1));
