import { bendOf, shotWord, type PathPoint } from "../../lib/star/style3d/mss/shotKind";
import { MSS_OFF, mssAny, mssFlags, setMssFlags } from "../../lib/star/style3d/mss/flags";

/**
 * MSS EFFECTS (Mikey, 3 Dec 2026): the goal word and the switches.
 *  1. every switch is off until a test page turns one on, and off again when it leaves;
 *  2. the word comes from the ball's own path: a bent shot is a Curve Goal, a high one
 *     that drops is a Lob, a long straight one a Screamer, a close one a Tap-in;
 *  3. a path too short to judge is plain GOAL!.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// 1. the switches
check(!mssAny() && mssFlags().trail === MSS_OFF.trail && mssFlags().goal === MSS_OFF.goal && mssFlags().shotCam === MSS_OFF.shotCam && mssFlags().celebCam === MSS_OFF.celebCam && !mssFlags().flightShape && !mssFlags().keeperFx && !mssFlags().kickScreen && !mssFlags().flightSlow, "all switches start off");
setMssFlags({ goal: true });
check(mssAny() && mssFlags().goal && !mssFlags().trail, "one switch on leaves the other off");
setMssFlags(null);
check(!mssAny(), "leaving the page turns them all off");

// 2. the word
const line = (n: number, f: (i: number) => PathPoint): PathPoint[] => Array.from({ length: n }, (_, i) => f(i));
const straight = line(20, (i) => ({ x: 34, y: 25 - i * 1.25, z: 0.3, t: i * 0.05 }));            // 25 m out, straight down the middle
check(shotWord(straight) === "Screamer!", `a long straight shot is a Screamer (${shotWord(straight)})`);
const bent = line(20, (i) => ({ x: 30 + i * 0.2 + 3 * Math.sin((i / 19) * Math.PI), y: 16 - i * 0.8, z: 0.4, t: i * 0.05 }));
check(bendOf(bent) >= 1, `the bent path bends at least 1 m (${bendOf(bent).toFixed(2)})`);
check(shotWord(bent) === "Curve Goal!", `a bent shot is a Curve Goal (${shotWord(bent)})`);
const lob = line(20, (i) => ({ x: 34, y: 10 - i * 0.45, z: 3.2 * Math.sin((i / 19) * Math.PI) + (i === 19 ? 0 : 0), t: i * 0.05 }));
lob[19].z = 1.6;
check(shotWord(lob) === "Lob!", `a high shot that drops is a Lob (${shotWord(lob)})`);
const tap = line(6, (i) => ({ x: 34, y: 4 - i * 0.6, z: 0.1, t: i * 0.05 }));
check(shotWord(tap) === "Tap-in!", `a shot from 4 m is a Tap-in (${shotWord(tap)})`);

// 3. too short to judge, and the kinds
check(shotWord([]) === "GOAL!" && shotWord([{ x: 34, y: 5, z: 0, t: 0 }]) === "GOAL!", "no path: plain GOAL!");
check(shotWord([], "header") === "Header!" && shotWord(straight, "volley") === "Volley!", "a header and a volley say so");
const mid = line(10, (i) => ({ x: 30, y: 12 - i * 0.8, z: 0.3, t: i * 0.05 }));
check(["Unbelievable!", "Ruthless!", "Clinical!", "Perfect!"].includes(shotWord(mid)) && shotWord(mid) === shotWord(mid), "an ordinary goal gets one word of praise, the same each time");

if (problems.length) { console.error("FAIL\n" + problems.map((p) => " - " + p).join("\n")); process.exit(1); }
console.log("PASS mssEffects (switches off by default; word from the ball path)");
