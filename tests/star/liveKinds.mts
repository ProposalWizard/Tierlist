/**
 * LIVE MATCH: THREE KINDS OF PLAYER, through the real session with the real buttons.
 *  mixer:    runs, cuts inside, answers tackles, passes, and uses every touch and trick
 *  sprinter: sprints straight at goal and shoots. Must not be an easy win
 *  passer:   gives it early, moves, shoots when it is on
 *   npx tsx tests/star/liveKinds.mts [matches] [first seed] [kind]
 */
import { Session, type Report } from "../../lib/star/live/session";
import { ROAD } from "../../lib/star/live/teams";
import { CX, hyp, openXg, goalY } from "../../lib/star/live/base";
import { noView, robot, type Mind } from "./liveSits.mts";
export const KINDS = ["mixer", "sprinter", "passer"] as const;
type Kind = (typeof KINDS)[number];
const toStick = (s: Session, x: number, y: number) => { const y0 = s.S.men[s.S.you], a = Math.atan2(y - y0.y, x - y0.x), h = s.cam.heading, wx = Math.cos(a), wy = Math.sin(a); s.stick = { x: -Math.sin(h) * wx + Math.cos(h) * wy, y: -(Math.cos(h) * wx + Math.sin(h) * wy) }; };
function play(s: Session, kind: Kind, m: Mind & { skip?: number }, dt: number) {
  const S = s.S, y = S.men[S.you], gd = hyp(CX - y.x, y.y); m.skip = (m.skip ?? 0) - dt;
  if (S.phase !== "play" || S.owner !== S.you) { robot(s, m, dt); return; }
  if (kind === "sprinter") {
    m.wait -= dt; if (s.charge) { if (s.charge.t > 0.5) s.press("shoot", false); return; } s.press("pass", false);
    toStick(s, CX + (y.x - CX) * 0.3, goalY(0)); s.sprint = true; if (gd < 19 && m.wait < 0) { m.wait = 0.9; s.press("shoot", true); } return;
  }
  if (kind === "passer") {
    if (!s.charge && m.skip <= 0 && !(gd < 20 && openXg(0, y.x, y.y) > 0.09)) { const open = (s as unknown as { open: Map<number, number> }).open; let b = 0.5, q = -1; for (const [id, p] of open) { const c = S.men[id], v = p + (y.y - c.y) * 0.012; if (p > 0.5 && v > b) { b = v; q = id; } } if (q >= 0) { m.skip = 0.6; const c = S.men[q]; toStick(s, c.x, c.y); const w = Math.atan2(c.y - y.y, c.x - y.x); S.ctl.mx = Math.cos(w); S.ctl.my = Math.sin(w); s.press("pass", true); s.press("pass", false); return; } }
    robot(s, m, dt); return;
  }
  // the mixer: touches and tricks as well, when the game has them
  const T = s as unknown as { flick?: (a: number, v: number) => void; trick?: (k: string) => void };
  // a trick for a man who is on him, a touch round one further off; near goal he just shoots
  if (!s.charge && m.skip <= 0 && T.flick && gd > 17 && !process.env.PLAIN) {
    const q = S.men.filter((c) => !c.off && c.team === 1 && !c.keeper && c.stun <= 0).sort((a, b) => hyp(a.x - y.x, a.y - y.y) - hyp(b.x - y.x, b.y - y.y))[0], d = q ? hyp(q.x - y.x, q.y - y.y) : 99, a = q ? Math.atan2(q.y - y.y, q.x - y.x) : 0, infront = Math.abs(Math.atan2(Math.sin(a - y.face), Math.cos(a - y.face))) < 1, side = y.x > CX ? -1 : 1;
    if (infront && d < 2.8 && Math.random() < 0.06) { m.skip = 1.1; T.trick?.(["stepover", "elastico", "croqueta", "chop"][Math.floor(Math.random() * 4)]); return; }
    if (infront && d < 4.5 && d > 2.8 && Math.random() < 0.03) { m.skip = 1.1; T.flick(a + side * (0.6 + Math.random() * 0.4), 2.4 + Math.random() * 2); return; }
  }
  robot(s, m, dt);
}
if (process.argv[1]?.includes("liveKinds")) {
  const N = Number(process.argv[2] ?? 4), from = Number(process.argv[3] ?? 1), only = process.argv[4]; const need = (ok: boolean, m: string) => { if (!ok) { console.error("FAIL " + m); process.exitCode = 1; } }, pts: Record<string, number> = {};
  for (const kind of KINDS) {
    if (only && only !== kind) continue; let w = 0, d = 0, l = 0, gf = 0, ga = 0, mine = 0, shots = 0, lost = 0, beat = 0;
    for (let i = 0; i < N; i++) {
      let rs = (from + i) * 91 + 7; Math.random = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; };
      const c = (from + i) % 8, s = new Session({ mode: "match", style: (["striker", "winger", "playmaker"] as const)[(from + i) % 3], name: "You", level: ROAD[c].level, help: 0.65, rival: ROAD[c], rain: ROAD[c].rain, seed: 700 + from + i, cam: "close", minutes: 6 }); s.view = noView(); let end: Report | null = null, t = 0; s.onEnd = (r) => { end = r; }; const m = { wait: 0.3 };
      while (!end && t < 1500) { play(s, kind, m, 1 / 60); s.frame(1 / 60); t += 1 / 60; } need(!!end, `${kind} ${i} never ended`);
      const [a, b] = s.S.score; if (a > b) w++; else if (a < b) l++; else d++; gf += a; ga += b; const q = s.S.me; mine += q.goals; shots += q.shots; lost += q.lost; beat += q.beaten;
    }
    pts[kind] = w / N; console.log(`${kind.padEnd(8)} won ${w} drew ${d} lost ${l} of ${N} | ${(gf / N).toFixed(2)} - ${(ga / N).toFixed(2)} | you: goals ${(mine / N).toFixed(2)} shots ${(shots / N).toFixed(1)} beaten ${(beat / N).toFixed(1)} lost it ${(lost / N).toFixed(1)}`);
  }
  // run dead straight at goal all match and it is no better than playing properly (20 or more matches, or it is only luck)
  if (N >= 20 && !only) need(pts.sprinter <= pts.mixer + 0.05 && pts.sprinter < 0.66, `sprinting straight at goal wins ${Math.round(pts.sprinter * 100)}%, mixing it up ${Math.round(pts.mixer * 100)}%`);
}
