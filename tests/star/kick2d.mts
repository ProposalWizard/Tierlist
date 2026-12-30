/** The 2D match's kick screen (lib/star/kick2d.ts): npx tsx tests/star/kick2d.mts */
import { readFileSync } from "node:fs";
import { kick2dAllowed } from "../../lib/star/kick2d";
let bad = 0;
const ok = (v: boolean, w: string) => { console.log(`${v ? "ok " : "BAD"} ${w}`); if (!v) bad++; };
ok(kick2dAllowed("medium", null) && kick2dAllowed("high", { effectiveType: "4g" }), "3D quality medium and high: the real kick screen");
ok(!kick2dAllowed("low", null), "low: the painted one");
ok(!kick2dAllowed("high", { saveData: true }), "data saver on: the painted one");
ok(!kick2dAllowed("high", { effectiveType: "slow-2g" }) && !kick2dAllowed("high", { effectiveType: "2g" }), "a very slow line: the painted one");
const src = readFileSync(new URL("../../components/star/ContactBall.tsx", import.meta.url), "utf8");
// both screens hand the match the spot through one function: the edge is the edge, however far outside it the finger was
const tap = src.slice(src.indexOf("const handleTap"), src.indexOf("On the 3D pitch a tap is press and let go"));
ok(/if \(d > 1\) \{ cx \/= d; cy \/= d; \}/.test(tap) && (tap.match(/onContact\(/g) ?? []).length === 1, "one reading of a tap for both screens");
ok(!/ball3d/.test(tap.replace(/if \(d > \(ball3d.*\n/, "").replace(/if \(ball3d\) mssKickBall\.tap.*\n/, "")), "the screen changes only how far outside the ball still counts, never the spot");
process.exit(bad ? 1 : 0);
