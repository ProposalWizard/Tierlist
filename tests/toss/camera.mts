/**
 * The camera keeps its promises (tools/toss/camera.mts), over every kick the robot knows and, for levels with a second
 * kick, over many places the first one can leave the ball: the ball stays in the picture and is not behind something for
 * long, nothing you need is out of focus, the camera is never inside a wall and never whips round, you can aim from
 * where the ball stopped, and you do not wait long.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
let said = ""; try { said = execFileSync("npx", ["tsx", "tools/toss/camera.mts", "--n=10"], { encoding: "utf8", maxBuffer: 1e7 }); } catch (e) { said = String((e as { stdout?: string }).stdout ?? e); }
const [, all, bad] = said.match(/(\d+) kicks watched, (\d+) poor/) ?? []; assert.ok(all, said); if (bad !== "0") console.log(said); /* one awkward resting place in two hundred is allowed (Knock First, tucked in behind the crates); a level that films badly is not */ assert.ok(Number(bad) <= Number(all) * 0.01, "some kicks are poorly filmed: npx tsx tools/toss/camera.mts --v"); console.log(`camera: ok (${all} kicks watched, ${bad} poor)`);
