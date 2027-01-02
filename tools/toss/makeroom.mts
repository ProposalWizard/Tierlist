/** Slides and tips the camera of these levels until the ball is clear of the edges on a phone. It never turns it: a kick still goes where it did.  npx tsx tools/toss/makeroom.mts p01 s01 */
import * as T from "three";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { leg } from "../../lib/toss/legs";
import { LEVELS } from "../../lib/toss/worlds";
for (const id of process.argv.slice(2)) {
  const g = leg(LEVELS.find((x) => x.id === id)!, 0), c = new T.PerspectiveCamera(g.cam.fov, 390 / 844, 0.05, 500), at = new T.Vector3(...g.cam.at), d = new T.Vector3(...g.cam.look).sub(at), far = d.length(), yaw = Math.atan2(d.x, -d.z), right = new T.Vector3(Math.cos(yaw), 0, Math.sin(yaw)), b = new T.Vector3(g.ball[0], g.ball[1] + 0.11, g.ball[2]), p = new T.Vector3(); let pitch = Math.asin(d.y / far);
  const to = (k: number) => [at.x + Math.sin(yaw) * Math.cos(pitch) * k, at.y + Math.sin(pitch) * k, at.z - Math.cos(yaw) * Math.cos(pitch) * k] as [number, number, number], R = (x: number) => Math.round(x * 100) / 100;
  for (let i = 0; i < 600; i++) { c.position.copy(at); c.lookAt(...to(1)); c.updateMatrixWorld(); p.copy(b).project(c); let ok = true; if (Math.abs(p.x) > 0.38) { at.addScaledVector(right, Math.sign(p.x) * 0.01); ok = false; } if (p.y < -0.77) { pitch -= 0.002; ok = false; } if (ok) break; }
  const old = `cam: { at: [${g.cam.at.join(", ")}], look: [${g.cam.look.join(", ")}]`, now = `cam: { at: [${at.toArray().map(R).join(", ")}], look: [${to(far).map(R).join(", ")}]`; let done = false;
  const num = (s: string) => s.replace(/(\.\d*?)0+(?=[,\]])/g, "$1").replace(/\.(?=[,\]])/g, "");
  for (const f of readdirSync("lib/toss/levels").filter((f) => f.endsWith(".ts"))) { const P = `lib/toss/levels/${f}`, s = readFileSync(P, "utf8"), i = s.indexOf(`id: "${id}"`); if (i < 0) continue; const m = s.slice(i, i + 900).match(/cam: \{ at: \[[^\]]*\], look: \[[^\]]*\]/); if (!m || num(m[0]) !== num(old)) continue; const j = i + m.index!; writeFileSync(P, s.slice(0, j) + now + s.slice(j + m[0].length)); done = true; }
  console.log(id, done ? "moved" : `not found: ${old}`, p.x.toFixed(2), p.y.toFixed(2));
}
