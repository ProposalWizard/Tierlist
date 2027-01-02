/** Is there room to pull back? Where the ball is in the picture before the first kick of every level, on a phone and a computer. x, y: -1..1 (y -1 = the bottom).  npx tsx tools/toss/room.mts */
import * as T from "three";
import { leg } from "../../lib/toss/legs";
import { LEVELS } from "../../lib/toss/worlds";
let bad = 0; for (const l of LEVELS) { const g = leg(l, 0), out: string[] = []; let no = false; for (const [n, a] of [["phone", 390 / 844], ["pc", 1.6]] as const) { const c = new T.PerspectiveCamera(g.cam.fov, a, 0.05, 500); c.position.set(...g.cam.at); c.lookAt(...g.cam.look); c.updateMatrixWorld(); const p = new T.Vector3(g.ball[0], g.ball[1] + 0.11, g.ball[2]).project(c); out.push(`${n} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`); if (Math.abs(p.x) > 0.5 || p.y < -0.84) no = true; } if (no) { bad++; console.log(l.id, out.join(" | "), JSON.stringify(g.cam), JSON.stringify(g.ball)); } }
console.log(bad ? `${bad} levels with the ball too near the edge` : "room: ok"); process.exit(bad ? 1 : 0);
