/**
 * How much stand the match camera shows, how big the men are, and whether the goal is whole, over chances the game serves,
 * for a list of camera settings (gameCam.ts PULL_BACK, camZoom.ts). Run: npx tsx scripts/cam3d/crowdSweep.mts
 */
import { cleanServed, camChanceOf, SERVED_KINDS } from "./served.mts";
import { GAME_CAM, camFromSpec, judge, PULL_BACK, pullBack, solveGameCam } from "../../lib/star/style3d/gameCam";
import { MATCH2D, wideFromSide } from "../../lib/star/style3d/match2dCam";
// `cam`: gameCam.ts GAME_CAM (elev, fov, prefFov …), `pull`: PULL_BACK
type Try = { n: string; z: number; cam?: object; pull?: object };
const CAM0 = { ...GAME_CAM }, PULL0 = { ...PULL_BACK };
const TRIES: Try[] = [
  { n: "as it is", z: ZOOM_HOME },
  { n: "lens 34/42", z: ZOOM_HOME, cam: { fov: [28, 54], prefFov: 34, passFov: 42, prefElev: 25, prefFr: 0.72, ballFr: [0.66, 0.77] } },
  { n: "lens 30/38", z: ZOOM_HOME, cam: { fov: [26, 50], prefFov: 30, passFov: 38, prefElev: 25, prefFr: 0.73, ballFr: [0.66, 0.78] } },
  { n: "lens 34/42 low", z: ZOOM_HOME, cam: { elev: [19, 32], fov: [28, 54], prefFov: 34, passFov: 42, prefElev: 23, prefFr: 0.73, ballFr: [0.66, 0.78] }, pull: { elevMax: 26 } },
];
import { ZOOM_HOME } from "../../lib/star/style3d/camZoom";
const med = (a: number[]) => [...a].sort((p, q) => p - q)[a.length >> 1], p90 = (a: number[]) => [...a].sort((p, q) => p - q)[Math.floor(a.length * 0.9)], pc = (v: number) => `${(v * 100).toFixed(0)}`.padStart(3);
for (const [scr, W, H, W2, H2] of [["phone", 366, 716, 366, 716], ["computer", 1440, 900, 384, 704]] as [string, number, number, number, number][]) {
  console.log(`\n${scr}: stand % middle/worst 1 in 10 · man % · ball down % · degrees down · goal cut off (near goal)`);
  for (const t of TRIES) {
Object.assign(GAME_CAM, CAM0, t.cam); Object.assign(PULL_BACK, PULL0, t.pull);
    const set = SERVED_KINDS.flatMap((k) => cleanServed(k, 6, W2, H2).map((c) => { const ch = camChanceOf(c, W, H); return { k, c, ch, s: solveGameCam(ch) }; }));
    const r = set.map(({ k, c, ch, s }) => { const d = camFromSpec(s, W, H), far = wideFromSide(c.f, { ax: d.ax, az: d.az, elevDeg: MATCH2D.prefElev, fov: 32 }, MATCH2D, { W, H }), q = pullBack(s, far, t.z, W, H), j = judge(q, ch); return { k, j, e: (q.elev * 180) / Math.PI, near: Math.hypot(ch.ball.x - 34, ch.ball.y) < 25, side: k === "corner" }; });
    console.log(t.n.padEnd(20), pc(med(r.map((x) => x.j.stand))), pc(p90(r.map((x) => x.j.stand))), "·", pc(med(r.map((x) => x.j.you))), "·", pc(med(r.map((x) => x.j.ball.fr))), "·", med(r.map((x) => x.e)).toFixed(0), "·", r.filter((x) => x.near && !x.side && !x.j.goal).length, "of", r.filter((x) => x.near && !x.side).length, " | worst:", [...r].sort((a, b) => b.j.stand - a.j.stand).slice(0, 4).map((x) => `${x.k} ${pc(x.j.stand)}`).join(", "));
    if (process.argv.includes("kinds")) for (const k of SERVED_KINDS) { const q = r.filter((x) => x.k === k); console.log("   ", k.padEnd(14), "stand", pc(med(q.map((x) => x.j.stand))), "man", pc(med(q.map((x) => x.j.you))), "ball", pc(med(q.map((x) => x.j.ball.fr))), "goal wide", pc(med(q.map((x) => x.j.goalW))), "mates seen", `${q.reduce((a, x) => a + x.j.mates.filter((m) => m.on).length, 0)}/${q.reduce((a, x) => a + x.j.mates.length, 0)}`, "down", med(q.map((x) => x.e)).toFixed(0), "goal whole", q.filter((x) => x.j.goal).length, "of", q.length); }
  }
}
