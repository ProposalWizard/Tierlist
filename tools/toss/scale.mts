/**
 * How big is each kick? One line a level: how far the ball goes over the ground on the robot's straightest winning kick (every kick of it),
 * how much height there is (the highest the ball gets, over the lowest place it is kicked from
 * or has to reach), and how wide the picture is where the target stands. `size` is far + high.
 *   npx tsx tools/toss/scale.mts            the table
 *   npx tsx tools/toss/scale.mts --json     the same for a drawing
 */
import { readFileSync } from "node:fs";
import { leg, legFrom, legsOf } from "../../lib/toss/legs";
import { play } from "../../lib/toss/play";
import { buildToys } from "../../lib/toss/toys";
import type { Kick, Level } from "../../lib/toss/types";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";

type Win = { kick: Kick; wait: number; steady: number };
const WINS: Record<string, Win[]> = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8"));
export interface Size { n: number; id: string; name: string; world: string; far: number; high: number; wide: number; size: number; ball: number; target: number; steady: number[] }
/** How much of the screen's height the ball, and the way into the target, are from this camera. */
export function sizeOf(L: Level, n: number): Size { return [0, 1, 2].map((i) => sizeBy(L, n, i)).reduce((a, b) => (b.size < a.size ? b : a)); } // the straightest of the robot's three wins
function sizeBy(L: Level, n: number, star: number): Size {
  let far = 0, top = -1e9, low = 1e9, wide = 0, ball = 9, target = 9, was: ReturnType<typeof play> | null = null;
  for (let k = 0; k < legsOf(L); k++) {
    const own = leg(L, k), first = WINS[L.id]?.[star], l = k && was ? legFrom(L, k, was.sim) : own, w = k ? WINS[own.id]?.[star] : first;
    const m = buildToys(l).find((t) => t.id === l.target)!.mouth()!, p = m.p, c = l.cam.at, tan = Math.tan((l.cam.fov * Math.PI) / 360), d = Math.hypot(p.x - c[0], p.y - c[1], p.z - c[2]), db = Math.hypot(l.ball[0] - c[0], l.ball[1] - c[1], l.ball[2] - c[2]);
    low = Math.min(low, l.ball[1], p.y); top = Math.max(top, l.ball[1], p.y); wide = Math.max(wide, 2 * tan * d); ball = Math.min(ball, 0.22 / (2 * tan * db)); target = Math.min(target, 1 / (2 * tan * d));
    let went = 0, bx = NaN, bz = 0; if (w) was = play(l, w.kick, w.wait, (s) => { const b = s.ball.p; top = Math.max(top, b.y); if (s.phase === "fly") { if (bx === bx) went += Math.hypot(b.x - bx, b.z - bz); bx = b.x; bz = b.z; } });
    far += Math.max(went, Math.hypot(p.x - l.ball[0], p.z - l.ball[2]) - 0.5);
  }
  const high = top - low; return { n, id: L.id, name: L.name, world: L.set, far, high, wide, size: far + high, ball, target, steady: Array.from({ length: legsOf(L) }, (_, k) => WINS[leg(L, k).id]?.map((x) => x?.steady) ?? []).flat() };
}
if (process.argv[1]?.endsWith("scale.mts")) {
  const all = LEVELS.flatMap((l, i) => (l.dash ? [] : [sizeOf(l, i + 1)])); if (process.argv.includes("--json")) console.log(JSON.stringify(all));
  else for (const w of WORLDS.filter((x) => x.levels.length)) { console.log(`\n${w.name}`); for (const s of all.filter((x) => x.world === w.id)) console.log(`${String(s.n).padStart(3)} ${s.id} ${s.name.padEnd(20)} far ${s.far.toFixed(1).padStart(5)} high ${s.high.toFixed(1).padStart(5)} wide ${s.wide.toFixed(1).padStart(5)}  size ${s.size.toFixed(1).padStart(5)} ${"█".repeat(Math.round(s.size))}  1 m at target = ${(s.target * 844).toFixed(0)}px`); }
}
