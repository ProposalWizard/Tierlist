/** LIVE MATCH: the seven lessons, start to finish, with the real buttons.   npx tsx tests/star/liveLessons.mts */
import { hyp } from "../../lib/star/live/base"; import { Session } from "../../lib/star/live/session"; import { LESSONS } from "../../lib/star/live/situations"; import { noView, robot } from "./liveSits.mts";
for (let i = 0; i < 4; i++) {
  let rs = i * 77 + 5; Math.random = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; };
  const s = new Session({ mode: "lesson", style: "striker", name: "You", level: 1, rain: 0, seed: 50 + i, cam: "close" }); s.view = noView(); let up = true, end = false, t = 0, at = 0, was = 0; const m = { wait: 0.4 }, took: string[] = []; s.onEnd = () => { end = true; }; const L = s as unknown as { les: { n: number; spot: { x: number; y: number }; done: number } };
  while (!end && t < 400) {
    if (s.reading) s.ready();
    const S = s.S, y = S.men[S.you], id = LESSONS[L.les.n].id, q = S.men.find((p) => !p.off && p.team === 0 && !p.you), go = (x: number, yy: number) => { const w = Math.atan2(yy - y.y, x - y.x), h = s.cam.heading; s.stick = { x: -Math.sin(h) * Math.cos(w) + Math.cos(h) * Math.sin(w), y: -(Math.cos(h) * Math.cos(w) + Math.sin(h) * Math.sin(w)) }; };
    if (L.les.n !== was) { took.push(`${LESSONS[was].id} ${(t - at).toFixed(0)}s`); at = t; was = L.les.n; }
    if (id === "run") go(L.les.spot.x, L.les.spot.y);
    else if (id === "pass" && q) { m.wait -= 1 / 60; go(q.x, q.y); s.stick = { x: s.stick.x * 0.85, y: s.stick.y * 0.85 }; if (S.owner !== S.you) s.stick = { x: 0, y: 0 }; if (m.wait < 0 && hyp(q.x - y.x, q.y - y.y) > 5) { m.wait = 1; s.press("pass", true); s.press("pass", false); } }
    else if (id === "feet") { m.wait -= 1 / 60; if (y.y < 25) up = false; if (y.y > 60) up = true; go(34, up ? 10 : 95); s.stick = { x: s.stick.x * 0.8, y: s.stick.y * 0.8 }; if (m.wait < 0) { m.wait = 1.4; s.flick(y.face + 0.9, 3.4); } }
    else robot(s, m, 1 / 60);
    s.frame(1 / 60); t += 1 / 60;
  }
  took.push(`${LESSONS[was].id} ${(t - at).toFixed(0)}s`); console.log(`run ${i}: ${(t / 60).toFixed(1)} min, ${took.join(", ")}`); if (!end) { console.error("FAIL the lessons never ended"); process.exitCode = 1; }
}
