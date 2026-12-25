// The game camera in numbers (lib/star/style3d/gameCam.ts) on chances the game really serves: how big you
// are, how big the men ahead, where the ball sits, who you can pass to, how much of the picture is stand.
// Usage: npx tsx scripts/cam3d/framingDiag.mts [width height] [chances a kind]
// (the 3D picture's box: 372 704 is a 390 x 844 phone, 844 332 the same phone on its side, 1440 842 a laptop)
import { cleanServed, camChanceOf, SERVED_KINDS } from "./served.mts";
import { solveGameCam, camFromSpec, judge } from "../../lib/star/style3d/gameCam";

const [w = "372", h = "704", n = "6"] = process.argv.slice(2);
const W = +w, H = +h;
const pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const mid = (a: number[]) => { const s = [...a].sort((p, q) => p - q); return s.length ? `${pct(s[0])}..${pct(s[s.length >> 1])}..${pct(s[s.length - 1])}` : "-"; };
for (const kind of SERVED_KINDS) {
  const js = cleanServed(kind, +n).map((c) => { const ch = camChanceOf(c, W, H); const cam = camFromSpec(solveGameCam(ch), W, H); return { cam, j: judge(cam, ch) }; });
  const on = js.reduce((s, q) => s + q.j.mates.filter((m) => m.on).length, 0), all = js.reduce((s, q) => s + q.j.mates.length, 0);
  console.log(`${kind.padEnd(14)} you ${mid(js.map((q) => q.j.you)).padEnd(14)} ball ${mid(js.map((q) => q.j.ball.fr)).padEnd(14)} down  team-mates ahead on screen ${on}/${all}  stand and sky ${mid(js.map((q) => q.j.stand)).padEnd(14)} whole goal ${js.filter((q) => q.j.goal).length}/${js.length}, ${mid(js.filter((q) => q.j.goal).map((q) => q.j.goalW))} wide  ${Math.min(...js.map((q) => q.cam.elevDeg)).toFixed(0)} to ${Math.max(...js.map((q) => q.cam.elevDeg)).toFixed(0)} degrees down`);
}
