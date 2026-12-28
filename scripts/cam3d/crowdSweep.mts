/**
 * How much stand the match camera shows, how big the men are, and whether the goal is whole, over chances the game serves,
 * for a list of camera settings (gameCam.ts PULL_BACK, camZoom.ts). Run: npx tsx scripts/cam3d/crowdSweep.mts
 */
import { cleanServed, camChanceOf, SERVED_KINDS } from "./served.mts";
import { camFromSpec, judge, PULL_BACK, pullBack, solveGameCam } from "../../lib/star/style3d/gameCam";
import { MATCH2D, wideFromSide } from "../../lib/star/style3d/match2dCam";
type Try = { n: string; z: number; crowd: number; elevMax: number; lift: number };
const TRIES: Try[] = [
  { n: "z0.12 e34 c0.1", z: 0.12, crowd: 0.1, elevMax: 34, lift: 0.24 },
  { n: "z0.12 e36 c0.08", z: 0.12, crowd: 0.08, elevMax: 36, lift: 0.24 },
  { n: "z0.15 e35 c0.1", z: 0.15, crowd: 0.1, elevMax: 35, lift: 0.24 },
  { n: "z0.2 e36 c0.1", z: 0.2, crowd: 0.1, elevMax: 36, lift: 0.24 },
];
const med = (a: number[]) => [...a].sort((p, q) => p - q)[a.length >> 1], p90 = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length * 0.9)], pc = (v: number) => `${(v * 100).toFixed(0)}`.padStart(3);
for (const [scr, W, H, W2, H2] of [["phone", 366, 716, 366, 716], ["computer", 1440, 900, 384, 704]] as [string, number, number, number, number][]) {
  console.log(`\n${scr}: stand % middle/worst 1 in 10 · man % · ball down % · degrees down · goal cut off (near goal)`);
  const set = SERVED_KINDS.flatMap((k) => cleanServed(k, 6, W2, H2).map((c) => { const ch = camChanceOf(c, W, H); return { k, c, ch, s: solveGameCam(ch) }; }));
  for (const t of TRIES) {
    Object.assign(PULL_BACK, { crowd: t.crowd, elevMax: t.elevMax, lift: t.lift });
    const r = set.map(({ k, c, ch, s }) => { const d = camFromSpec(s, W, H), far = wideFromSide(c.f, { ax: d.ax, az: d.az, elevDeg: MATCH2D.prefElev, fov: 32 }, MATCH2D, { W, H }), q = pullBack(s, far, t.z, W, H), j = judge(q, ch); return { k, j, e: (q.elev * 180) / Math.PI, near: Math.hypot(ch.ball.x - 34, ch.ball.y) < 25, side: k === "corner" }; });
    console.log(t.n.padEnd(20), pc(med(r.map((x) => x.j.stand))), pc(p90(r.map((x) => x.j.stand))), "·", pc(med(r.map((x) => x.j.you))), "·", pc(med(r.map((x) => x.j.ball.fr))), "·", med(r.map((x) => x.e)).toFixed(0), "·", r.filter((x) => x.near && !x.side && !x.j.goal).length, "of", r.filter((x) => x.near && !x.side).length, " | worst:", [...r].sort((a, b) => b.j.stand - a.j.stand).slice(0, 4).map((x) => `${x.k} ${pc(x.j.stand)}`).join(", "));
    if (process.argv.includes("kinds")) for (const k of SERVED_KINDS) { const q = r.filter((x) => x.k === k); console.log("   ", k.padEnd(14), "stand", pc(med(q.map((x) => x.j.stand))), "man", pc(med(q.map((x) => x.j.you))), "ball", pc(med(q.map((x) => x.j.ball.fr))), "goal whole", q.filter((x) => x.j.goal).length, "of", q.length); }
  }
}
