import { bendOf, shotWord, type PathPoint } from "../../lib/star/style3d/mss/shotKind";
import { MSS_GAME, MSS_OFF, mssDraws, mssFlags, mssTestPage, setMssFlags, type MssFlags } from "../../lib/star/style3d/mss/flags";
import { RIBBON, RIBBON_VERTS, layRibbon, ribbonIndex, trailAt } from "../../lib/star/style3d/mss/ribbon";

/**
 * MSS EFFECTS (Mikey, 3 Dec 2026): the goal word, the switches and the trail.
 *  1. the game wears its own set (looks only: nothing that changes the match, nothing the match already
 *     has); a test page starts from everything off, and leaving it puts the game's set back;
 *  2. the word comes from the ball's own path: a bent shot is a Curve Goal, a high one
 *     that drops is a Lob, a long straight one a Screamer, a close one a Tap-in;
 *  3. a path too short to judge is plain GOAL!;
 *  4. the trail is one ribbon: as wide as asked, facing the eye, gone where there is no path.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// 1. the switches
const inGame = mssFlags();
check(inGame === MSS_GAME && !mssTestPage(), "the game's own set is in force from the start");
for (const k of ["trail", "goal", "celebCam", "kickScreen", "flightSlow", "keeperFx", "impactFx"] as (keyof MssFlags)[]) check(inGame[k] === true, `${k} is part of the 3D match`);
// what changes the match, draws the ball somewhere it is not, or the match already has of its own
for (const k of ["pressSlow", "flightShape", "aimHud", "thump", "goalWord", "celebFinish"] as (keyof MssFlags)[]) check(inGame[k] === false, `${k} stays on the test page`);
check(inGame.weather === "clear", "no weather of its own in the game");
setMssFlags({ goal: true });
check(mssTestPage() && mssFlags().goal && !mssFlags().trail && !mssFlags().kickScreen, "a test page starts from everything off: one switch on leaves the others off");
check(mssDraws(), "the goal moment is drawn in the scene");
setMssFlags({ kickScreen: true });
check(!mssDraws(), "nothing is built for a switch that draws nothing");
setMssFlags({});
check((Object.keys(MSS_OFF) as (keyof MssFlags)[]).every((k) => mssFlags()[k] === MSS_OFF[k]), "a page with every switch off has every switch off");
setMssFlags(null);
check(mssFlags() === MSS_GAME && !mssTestPage(), "leaving the page puts the game's set back");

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

// 4. the trail
{
  const pos = new Float32Array(RIBBON_VERTS * 3), col = new Float32Array(RIBBON_VERTS * 4), eye = { x: 34, y: 40, z: 9 };
  const path = line(24, (i) => ({ x: 34 + 2 * Math.sin((i / 23) * Math.PI), y: 24 - i * 0.9, z: 0.4 + i * 0.05, t: i * 0.04 })), now = path[23].t;
  check(layRibbon(path, now, eye, 1, pos, col) === true, "a moving ball leaves a ribbon");
  check(Array.from(pos).every(Number.isFinite) && Array.from(col).every((v) => Number.isFinite(v) && v >= 0 && v <= 1), "every corner is a real place, every colour in range");
  const idx = ribbonIndex();
  check(idx.length === (RIBBON.sections - 1) * (RIBBON.across - 1) * 6 && Math.max(...Array.from(idx)) === RIBBON_VERTS - 1, `the ribbon is one sheet (${idx.length} corners used)`);
  // its widest is its head; its tail ends in nothing
  const w = (s: number) => { const a = s * RIBBON.across * 3, b = a + (RIBBON.across - 1) * 3; return Math.hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]); };
  const widths = Array.from({ length: RIBBON.sections }, (_, s) => w(s));
  check(Math.max(...widths) <= 2 * RIBBON.head + 1e-3, `never wider than asked (${Math.max(...widths).toFixed(3)} m)`);
  const alpha = (s: number) => Math.max(...Array.from({ length: RIBBON.across }, (_, a) => col[(s * RIBBON.across + a) * 4 + 3]));
  check(Math.min(alpha(0), alpha(RIBBON.sections - 1)) < 0.05 && Math.max(...widths.map((_, s) => alpha(s))) <= RIBBON.alpha + 1e-3, "it fades out at the tail and never past its own strength");
  const mid2 = trailAt(path, now - 0.3);
  check(!!mid2 && Math.abs(mid2.y - 24 + ((now - 0.3) / 0.04) * 0.9) < 0.05, "it lies on the ball's own path");
  check(layRibbon([], 0, eye, 1, pos, col) === false && layRibbon(path.slice(0, 1), 0, eye, 1, pos, col) === false, "no path, no ribbon");
}

if (problems.length) { console.error("FAIL\n" + problems.map((p) => " - " + p).join("\n")); process.exit(1); }
console.log("PASS mssEffects (the game's own set; word from the ball path; one ribbon)");
