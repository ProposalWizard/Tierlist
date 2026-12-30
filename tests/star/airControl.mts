/**
 * The ways to hit a header or volley (lib/star/airControl.ts), and the cross
 * and its camera in the game (lib/star/airLive.ts).
 *   npx tsx tests/star/airControl.mts
 */
import { EYES_WINDOW_K, GAME_AIR_CONTROL, airControlMode, airControlOn, airStrike, airSweetS, beatStrike, ghostStrike, preaimStrike, setTestAirControl, swipeStrike, timingWord, tooSoon } from "../../lib/star/airControl";
import { AIR_MIN_SEEN_S, airCamK, airCloseFrame, airCrossClock, airPathFor, airWideFrame, crosserK, keepIn } from "../../lib/star/airLive";
import { airContactRead } from "../../lib/star/airborneChance";
import { CX, GOAL_W } from "../../lib/star/pitch";

let fails = 0;
const check = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails++; };
const ball = { x: CX + 2, y: 6 };

check(airControlMode("header") === "beat" && GAME_AIR_CONTROL.header === "beat", "a header in the game: tap, hold, release");
check(airControlMode("volley") === "ghost", "a volley in the game: the landing ring");
check(airControlMode("one_on_one") === "screen", "no other kind of chance is touched");
setTestAirControl("swipe"); check(airControlMode("header") === "swipe" && airControlMode("corner") === "screen", "the test page can set another");
setTestAirControl(null); check(airControlMode("header") === "beat", "…and clearing it puts the game's back");
check(airControlOn("header", true) === "eyes" && airControlOn("volley", true) === "eyes" && airControlOn("one_on_one", true) === "screen", "on the 3D pitch a header and a volley are hit from your own eyes (RUL-3D-027), nothing else is");
check(airControlOn("header", false) === "beat" && airControlOn("volley", false) === "ghost", "without the 3D pitch: the game's way, as before");
check(EYES_WINDOW_K.header === 1 && EYES_WINDOW_K.volley === 1, "your own eyes: the ring's window is as long as the old control's");
check(tooSoon(-0.6, 60, "header") && !tooSoon(-0.3, 60, "header") && !tooSoon(0.6, 60, "header"), "let go far too soon does not count; early and late do");

// The cross and its camera (airLive.ts).
{
  const c = airCrossClock({ durS: 6, passStart: [0.4, 2, 4.3] });
  check(Math.abs(c.t0 - 4.3) < 1e-9 && Math.abs(c.D - 1.7) < 1e-9, "the cross to you is the build-up's last pass");
  check(airCrossClock({ durS: 6, passStart: [5.6] }).D >= AIR_MIN_SEEN_S - 1e-9, "a very short one still gives you time to read it");
  const cross = { kind: "header", ball: { x: 35, y: 6 }, teammates: [{ x: 62, y: 5 }] };
  for (const [what, sc] of [["a cross", cross], ["no crosser", { ...cross, teammates: [] }], ["the kit man's throw", { ...cross, airFrom: { x: 38.5, y: 6.5 } }]] as const) {
    const p = airPathFor(sc as never), a = p.at(0), b = p.at(p.durS);
    check(Math.hypot(b.x - 35, b.y - 6) < 1e-6 && b.z > 1.4 && Math.hypot(a.x - 35, a.y - 6) > 3 && p.durS >= 1, `${what} comes from somewhere and reaches you at head height (${p.durS.toFixed(2)} s)`);
  }
  const base = { x1: 20.5, x2: 47.5, y1: -5, y2: 53 }, hw = 58 / 27;
  const close = airCloseFrame({ x: 35, y: 6 }, base, hw), wide = airWideFrame({ x: 62, y: 5 }, { x: 35, y: 6 }, base, hw);
  const wC = close.x2 - close.x1, wW = wide.x2 - wide.x1;
  check(wC < 20 && close.x1 < CX - GOAL_W / 2 && close.x2 > CX + GOAL_W / 2, `close: ${wC.toFixed(1)} m across, the whole goal in it (the chance's own frame is 27)`);
  check(wide.x2 > 62 && wide.x1 < CX - GOAL_W / 2, `as it is crossed: ${wW.toFixed(1)} m across, the crosser and the goal both in it`);
  const low = { ...base, y1: 3.4 };
  check(airCloseFrame({ x: 35, y: 6 }, low, hw).y1 <= -4.5 && airWideFrame({ x: 62, y: 5 }, { x: 35, y: 6 }, low, hw).y1 <= -4.5, "the goal is in the picture even when the chance's own frame starts below it");
  const far = airCloseFrame({ x: 22, y: 17 }, base, hw);
  check(far.x1 < 21 && far.x2 > CX + GOAL_W / 2 && far.y2 > 22, "a wide, deep one still has the ball, you and the goal in it");
  const cam = { x1: 20, x2: 42, y1: -5, y2: 40 };
  check(keepIn(cam, { x: 62, y: 5 }, 1).x2 >= 65 && keepIn(cam, { x: 62, y: 5 }, 0).x2 === 42 && keepIn(cam, { x: 30, y: 5 }, 1).x1 === 20, "the build-up's camera slides across to the man who crosses it");
  check(crosserK(-0.9) === 0 && crosserK(-0.2) === 1, "...before he crosses it");
  check(airCamK(0, 1.7) === 0 && airCamK(1.7 * 0.7, 1.7) === 1, "the camera is still before you hit it");
}

check(airSweetS(30) < airSweetS(60) && airSweetS(60) < airSweetS(90), "Aerial widens the clean window");
check(timingWord(0) === "PERFECT" && timingWord(-0.25) === "EARLY" && timingWord(0.25) === "LATE" && timingWord(0.6) === "MISSED IT", "the four timing words");

// A clean header nods down; early loops up; late glances.
const read = (o: ReturnType<typeof airStrike>, kind: "header" | "volley") => airContactRead({ kind, lift: o.contact.lift, cx: o.contact.cx, cy: o.contact.cy, tech: 60, aerial: 60 });
const base = { kind: "header" as const, ball, aimX: CX - 2, power: 0.9, aerial: 60 };
check(read(airStrike({ ...base, dt: 0 }), "header").good, "a header on time is clean");
check(read(airStrike({ ...base, dt: -0.3 }), "header").label === "LOOPED UP", "early: under it, looped up");
check(read(airStrike({ ...base, dt: 0.3 }), "header").label === "GLANCED", "late: off its side, glanced");
const vb = { ...base, kind: "volley" as const };
check(read(airStrike({ ...vb, dt: 0 }), "volley").good, "a volley on time is sweet");
{
  const W = airSweetS(60, "volley"), hard = airStrike({ ...vb, power: 0.92, dt: -W * 0.9 }).contact, soft = airStrike({ ...vb, power: 0.45, dt: -W * 0.9 }).contact;
  check(hard.cy > soft.cy + 0.3 && airStrike({ ...vb, dt: 0 }).contact.cy <= -0.1, "a volley a touch early flies higher the harder it is hit; on the exact moment it does not");
  check(airSweetS(60, "volley") < airSweetS(60, "header"), "a volley is harder to time than a header");
}
check(read(airStrike({ ...vb, dt: -0.3 }), "volley").label === "MISTIMED" && read(airStrike({ ...vb, dt: 0.3 }), "volley").label === "MISTIMED", "a volley early or late is mistimed");
check(airStrike({ ...base, dt: 1 }).contact.late === true, "far off: the ball screen's own late touch");

// Each idea's aim goes where its input says.
check(ghostStrike("header", ball, { dx: 40, dy: 120 }, 0).aimX < CX && ghostStrike("header", ball, { dx: -40, dy: 120 }, 0).aimX > CX, "ghost: drag back-left aims right (the ground shot's arrow)");
check(ghostStrike("volley", ball, { dx: 0, dy: 160 }, 0).aim.power > ghostStrike("volley", ball, { dx: 0, dy: 30 }, 0).aim.power, "ghost: a longer drag is harder");
check(preaimStrike("header", ball, -1, 0.2, 0).aimX < CX - GOAL_W / 2 + 0.5, "pick the spot: the left post");
check(swipeStrike("volley", ball, 0.3, 1500, 0, 0).aimX > CX && swipeStrike("volley", ball, 2000 / 1e9, 2400, 0, 0).aim.power > swipeStrike("volley", ball, 0, 400, 0, 0).aim.power, "swipe: right aims right, faster is harder");
check(read(beatStrike("header", ball, 0.1, 0.4, 0, 0), "header").label !== "FIRM HEADER" || beatStrike("header", ball, 0.1, 0.4, 0, 0).word !== "PERFECT", "three-beat: taking off late costs the timing");
check(beatStrike("header", ball, -0.5, 0.4, 0.5, 0).word === "PERFECT", "three-beat: up in time and released on the line is perfect");

if (fails) { console.log(`\n${fails} failed`); process.exit(1); }
console.log("\nall passed");
