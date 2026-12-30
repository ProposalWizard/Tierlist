/**
 * "After you pass: Joystick" (lib/star/afterPass.ts, lib/star/playOn.ts THE
 * JOYSTICK). Harry, 14 Oct 2026.
 *
 * The same harness as playOn.mts: a served chance (makeChance), you pass to a
 * team-mate, and the real engine plays it out with CanvasMatch's substep stack
 * (stepDefenders, stepKeeper, stepReactions, stepPlayOn, stepBall). "You" are a
 * bot on the stick, played several ways:
 *   still      — you let go of the stick
 *   drift      — a small push away from goal
 *   jog        — a half push into the box
 *   sprint     — a full push into the box (toward the far post)
 * and, once a pass to you is on its way, a full push onto the ball.
 * Measured: how often he shoots, plays it to your feet, or slides you in; how
 * often you reach it; your speeds; the captain's call.
 * Proved: Old, and New on "Auto run", are byte-identical to before (a hash
 * of every chance's end, taken on the code before the joystick existed).
 */
import { makeChance } from "../../lib/star/chanceMaker";
import { mulberry32 } from "../../lib/star/season";
import {
  launch, stepBall, stepReactions, stepDefenders, stepKeeper, initDefenders, orderableRunners,
  type Scenario, type Ball, type Outcome, type ScenarioKind, type Vec2,
} from "../../lib/star/canvasEngine";
import {
  startPlayOn, stepPlayOn, startPlayOnStick, steerPlayOn, callForIt, callForItShown, playOnStickWanted, stickRead, shotValue, stickShotIsOn, stickReception,
  MAX_LAY_OFFS, PLAY_ON_RUN_SPEED, type PlayOn,
} from "../../lib/star/playOn";
import { STICK_SPRINT } from "../../lib/star/firstPersonDribble";
import { parseAfterPassMode, afterPassMode, forceAfterPassMode, AFTER_PASS_DEFAULT } from "../../lib/star/afterPass";
import { playOnFingerprint } from "./afterPassFingerprint";

let fails = 0;
function check(label: string, ok: boolean, got?: unknown) {
  if (!ok) { fails++; console.log(`FAIL ${label}`, got ?? ""); } else console.log(`ok   ${label}`);
}
const pct = (a: number, b: number) => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;

// ── 1. Auto run and Old are untouched ──
// Hashes taken on the code before the joystick (Harry branch at 4b46681).
// Re-pinned 14 Oct 2026: the shared scenario data (authoredScenarios.json) changed on main; the play-on code did not.
// Re-pinned 26 Oct 2026 (was b3e5b1b3 / 4d69dd01): every byline cross now has a
// short option (lib/star/bylineShort.ts), one more team-mate to pass to. With it
// switched off both hashes are the old ones, so the play-on code did not change.
// Taken again Dec 2026 (were c6c8d1e1, de90ae5d): the new cutback and cross drawings
// (cards M18, M19) and your own long shot (M17). With all three off, the old ones again.
// M63 (28 Dec 2026) moved the men in two drawn chances off each other (authoredScenarios.json). Checked 29 Dec: with
// those drawings as before it, 5392d5b0 and ebb734d4 again, so only the drawings moved it.
const OLD_FP = "9504e210", AUTO_FP = "5992a8cd";
check(`Old play-on fingerprint unchanged (${playOnFingerprint(false)})`, playOnFingerprint(false) === OLD_FP);
check(`New + Auto run play-on fingerprint unchanged (${playOnFingerprint(true)})`, playOnFingerprint(true) === AUTO_FP);
{
  const sc = makeChance({ source: { from: "kind", kind: "one_on_one" }, rng: mulberry32(3) }).sc;
  check("Auto run's play-on carries no stick", startPlayOn(sc, mulberry32(4)).stick === undefined);
}
check("the setting defaults to Auto run", AFTER_PASS_DEFAULT === "auto" && afterPassMode() === "auto");
check("?afterpass=stick / auto parse; anything else is ignored", parseAfterPassMode("stick") === "stick" && parseAfterPassMode("auto") === "auto" && parseAfterPassMode("x") === null);
forceAfterPassMode("stick");
check("a forced Joystick reads back", afterPassMode() === "stick");
forceAfterPassMode(null);
check("Old chances: never a joystick", !playOnStickWanted({ newChances: false, stick: true, kind: "one_on_one", youShotAtGoal: false }));
check("Auto run: never a joystick", !playOnStickWanted({ newChances: true, stick: false, kind: "one_on_one", youShotAtGoal: false }));
check("your own shot: no joystick", !playOnStickWanted({ newChances: true, stick: true, kind: "one_on_one", youShotAtGoal: true }));
check("a corner / a free kick: no joystick", !playOnStickWanted({ newChances: true, stick: true, kind: "corner", youShotAtGoal: false }) && !playOnStickWanted({ newChances: true, stick: true, kind: "free_kick", youShotAtGoal: false }));
check("a pass in a one-on-one, no build-up needed: joystick", playOnStickWanted({ newChances: true, stick: true, kind: "one_on_one", youShotAtGoal: false }));

// ── 2. The joystick, measured ──
const H = 1 / 180;
const N = 300;
const KINDS: ScenarioKind[] = ["one_on_one", "long_range", "cutback", "through_ball", "byline_cross"];
type Bot = "still" | "drift" | "jog" | "sprint";
interface Run { choice: string | null; caught: boolean; res: Outcome | null; maxSpeed: number; youValue: number; hisValue: number; note: string | null; called: boolean }

function play(kind: ScenarioKind, i: number, bot: Bot, call: "no" | "early" | "late" = "no"): Run | null {
  const rng = mulberry32(9100 + i * 53 + kind.length * 7);
  const sc: Scenario = makeChance({ source: { from: "kind", kind }, rng }).sc;
  initDefenders(sc, rng);
  const mates = orderableRunners(sc);
  if (!mates.length) return null;
  const to = mates[i % mates.length].pos;
  const dx = to.x - sc.ball.x, dy = to.y - sc.ball.y, d = Math.hypot(dx, dy) || 1;
  const ball: Ball = launch(sc, { x: dx, y: dy }, 0.5, { cx: 0, cy: 0 }, { power: 70, technique: 70 }, rng);
  const sp = Math.max(12, Math.min(22, 10 + d * 0.45));
  ball.vel = { x: (dx / d) * sp, y: (dy / d) * sp }; ball.vz = 0; ball.z = 0.08; ball.spin = 0; ball.shot = false; ball.youStruckAtGoal = false;
  sc.player = { x: sc.ball.x, y: sc.ball.y };
  const st: PlayOn = startPlayOnStick(sc, rng, to);
  const lr = mulberry32(0x51ab ^ i);
  const gcx = (sc.goal.x1 + sc.goal.x2) / 2;
  // Into the box, on the other side of the man you passed to.
  const runTo: Vec2 = { x: gcx + (to.x < gcx ? 5 : -5), y: 9 };
  let prev = { ...sc.player }, maxSpeed = 0;
  let res: Outcome | null = null, caught = false, youValue = 0, hisValue = 0, called = false;
  for (let t = 0; t < 14 && !res; t += H) {
    const p = sc.player;
    if (st.layOffLive) {
      const lead = { x: ball.pos.x + ball.vel.x * 0.3, y: ball.pos.y + ball.vel.y * 0.3 };
      steerPlayOn(st, lead.x - p.x, lead.y - p.y);
    } else if (bot === "still") steerPlayOn(st, 0, 0);
    else if (bot === "drift") steerPlayOn(st, 0, 0.3);
    else {
      const ux = runTo.x - p.x, uy = runTo.y - p.y, ul = Math.hypot(ux, uy) || 1;
      const k = ul < 1 ? 0 : bot === "jog" ? 0.6 : 1;
      steerPlayOn(st, (ux / ul) * k, (uy / ul) * k);
    }
    if (call === "early" && t > 0.05 && !called) { callForIt(st, sc); called = true; }
    if (call === "late" && sc.receiverShot && !st.layOffLive && !called) { called = true; st.stick!.note = callForIt(st, sc) === "late" ? "late" : null; }
    stepDefenders(sc, H, ball.pos, false, ball); stepKeeper(sc, H); stepReactions(sc, ball, H, rng);
    const wasChoice = st.stick!.choice;
    if (stepPlayOn(st, sc, ball, H, lr, MAX_LAY_OFFS) === "caught") { caught = true; res = "delivered"; break; }
    if (wasChoice === null && st.stick!.choice !== null) { youValue = shotValue(sc, sc.player); hisValue = st.stick!.read?.his ?? 0; }
    res = stepBall(ball, sc, rng, H);
    if (ball.event) ball.event = null;
    maxSpeed = Math.max(maxSpeed, Math.hypot(sc.player.x - prev.x, sc.player.y - prev.y) / H);
    prev = { ...sc.player };
  }
  return { choice: st.stick!.choice, caught, res, maxSpeed, youValue, hisValue, note: st.stick!.note, called };
}

const all: Record<Bot, Run[]> = { still: [], drift: [], jog: [], sprint: [] };
for (const bot of ["still", "drift", "jog", "sprint"] as Bot[]) {
  for (const kind of KINDS) for (let i = 0; i < N; i++) { const r = play(kind, i, bot); if (r) all[bot].push(r); }
  const rs = all[bot];
  const decided = rs.filter((r) => r.choice !== null);
  const feet = decided.filter((r) => r.choice === "feet").length, thr = decided.filter((r) => r.choice === "through").length;
  const passes = feet + thr, caught = rs.filter((r) => r.caught).length;
  console.log(`\n${bot}: ${decided.length} times a team-mate had your pass`);
  console.log(`  he shoots ${pct(decided.length - passes, decided.length)} · to your feet ${pct(feet, decided.length)} · through ball ${pct(thr, decided.length)} · you reach it ${pct(caught, passes)} of his passes`);
  check(`${bot}: you never run faster than a sprint (${Math.max(...rs.map((r) => r.maxSpeed)).toFixed(2)} m/s)`, rs.every((r) => r.maxSpeed <= PLAY_ON_RUN_SPEED * STICK_SPRINT + 0.05));
}
const share = (b: Bot, c: string) => { const d = all[b].filter((r) => r.choice !== null); return d.filter((r) => r.choice === c).length / Math.max(1, d.length); };
const passShare = (b: Bot) => share(b, "feet") + share(b, "through");
check("standing still: never a through ball", share("still", "through") === 0);
check(`a sprint into the box gets through balls (${(100 * share("sprint", "through")).toFixed(1)}%)`, share("sprint", "through") > 0.05);
check("running in gets the ball more than drifting away", passShare("sprint") > passShare("drift") && passShare("jog") > passShare("drift"));
check("he still shoots most of the time", (["still", "drift", "jog", "sprint"] as Bot[]).every((b) => passShare(b) < 0.7));
{
  const ps = all.sprint.filter((r) => r.choice === "feet" || r.choice === "through");
  const caught = ps.filter((r) => r.caught).length;
  check(`steering onto it, you reach most passes (${pct(caught, ps.length)})`, caught >= 0.6 * ps.length);
}
{
  // A better-placed you gets it more often: split every decision by how good your spot was against his.
  const d = [...all.still, ...all.jog, ...all.sprint, ...all.drift].filter((r) => r.choice !== null);
  const better = d.filter((r) => r.youValue > r.hisValue * 1.2), worse = d.filter((r) => r.youValue < r.hisValue * 0.8);
  const pb = better.filter((r) => r.choice !== "shoot").length / Math.max(1, better.length);
  const pw = worse.filter((r) => r.choice !== "shoot").length / Math.max(1, worse.length);
  console.log(`\nyou better placed than him: passed to you ${(100 * pb).toFixed(1)}% (n ${better.length}) · worse placed: ${(100 * pw).toFixed(1)}% (n ${worse.length})`);
  check("a better-placed you is found far more often", pb > pw * 2 && pb > 0.2);
}

// ── 3. The captain's call ──
{
  let n = 0, passed = 0, noLane = 0, late = 0, lateN = 0, base = 0;
  for (const kind of KINDS) for (let i = 0; i < 150; i++) {
    const r = play(kind, i, "jog", "early"); const b = play(kind, i, "jog", "no");
    if (r && r.choice !== null) { n++; if (r.choice !== "shoot") passed++; if (r.note === "noLane") noLane++; }
    if (b && b.choice !== null && b.choice !== "shoot") base++;
    const l = play(kind, i, "jog", "late");
    if (l && l.called) { lateN++; if (l.note === "late") late++; }
  }
  console.log(`\ncall for it (jogging in): passed to you ${pct(passed, n)} (no call ${pct(base, n)}) · no lane ${pct(noLane, n)} · called while he was shooting: "too late" ${pct(late, lateN)}`);
  check("calling for it gets the ball far more often", passed > base * 1.5);
  check("every call is answered: a pass, or 'no lane'", passed + noLane >= n * 0.98, { passed, noLane, n });
  check("a call while he is shooting is too late", late === lateN && lateN > 0);
  check("Call for it shows only when you are captain", callForItShown({ captain: true, stickLive: true, layOffLive: false }) && !callForItShown({ captain: false, stickLive: true, layOffLive: false }));
  check("…or when your one-twos are open (Vision 60, M35)", callForItShown({ captain: false, oneTwo: true, stickLive: true, layOffLive: false }) && !callForItShown({ captain: false, oneTwo: true, stickLive: false, layOffLive: false }));
  check("…only while the joystick is live and nothing is on its way", !callForItShown({ captain: true, stickLive: false, layOffLive: false }) && !callForItShown({ captain: true, stickLive: true, layOffLive: true }));
}

// ── 4. The read itself ──
{
  const sc = makeChance({ source: { from: "kind", kind: "one_on_one" }, rng: mulberry32(11) }).sc;
  sc.defenders = [];
  const at = { x: 34, y: 28 }, you = { x: 38, y: 16 };
  const r = stickRead(sc, at, you, { x: 0, y: -6 });
  check("open, onside, running in, nobody about: feet and through both on, he passes often", r.feet !== null && r.through !== null && r.pPass > 0.5, r);
  sc.defenders = [{ ...sc.keeper, x: 36, y: 22 } as unknown as Scenario["defenders"][number]];
  const r2 = stickRead(sc, at, you, { x: 0, y: -6 });
  check("a man in the lane to you: no ball to your feet", r2.feet === null, r2);
}

// ── 5. The tempo after your pass (Harry, 14 Oct 2026: "the play needs to slow down a bit") ──
// Auto run is untouched by the tempo change: these are main's hashes on 14 Oct
// 2026 (the pre-joystick hashes in §1 had already moved on main before this).
check(`tempo change: Old play-on unchanged (${playOnFingerprint(false)})`, playOnFingerprint(false) === OLD_FP);
check(`tempo change: Auto run unchanged (${playOnFingerprint(true)})`, playOnFingerprint(true) === AUTO_FP);
{
  const sc = makeChance({ source: { from: "kind", kind: "one_on_one" }, rng: mulberry32(21) }).sc;
  sc.defenders = [];
  const gcx = (sc.goal.x1 + sc.goal.x2) / 2;
  check("8 m out, central, nobody near: first time", stickShotIsOn(sc, { x: gcx + 1, y: 8 }) && stickReception(sc, { x: gcx + 1, y: 8 }, "ground", false).firstTime);
  check("25 m out: not first time", !stickShotIsOn(sc, { x: gcx, y: 25 }));
  check("on the byline, no angle: not first time", !stickShotIsOn(sc, { x: gcx + 14, y: 1 }));
  sc.defenders = [{ ...sc.keeper, x: gcx + 1.5, y: 8.5 } as unknown as Scenario["defenders"][number]];
  check("a man on him: not first time", !stickShotIsOn(sc, { x: gcx + 1, y: 8 }));
  const r = stickReception(sc, { x: gcx + 1, y: 8 }, "ground", false);
  check(`not on: a real touch and look up (${r.holdT} s, engine's own is 0.45)`, !r.firstTime && r.holdT >= 0.9);
  check("a loose ball run down: a quicker touch", stickReception(sc, { x: gcx + 1, y: 8 }, "ground", true).holdT < r.holdT);
}
{
  // Measured, the same pass as §2 with you jogging in: from your pass to his
  // shot or pass, and whether he hit it first time, by where he took it.
  // Before (main, 14 Oct): on the ball 0.46 s every time; pass→release median
  // 1.09 s; first time 0% (no names) / 14% with names — 17% when the shot was
  // on, 20% from outside the box.
  type T = { on: boolean; first: boolean; hold: number; total: number };
  const ts: T[] = [];
  for (const kind of KINDS) for (let i = 0; i < 100; i++) {
    const rng = mulberry32(9100 + i * 53 + kind.length * 7);
    const sc: Scenario = makeChance({ source: { from: "kind", kind }, rng }).sc;
    initDefenders(sc, rng);
    const mates = orderableRunners(sc);
    if (!mates.length) continue;
    for (const m of mates) m.who = { name: "M", overall: 80, shooting: 82, passing: 76 } as never;
    const to = mates[i % mates.length].pos;
    const dx = to.x - sc.ball.x, dy = to.y - sc.ball.y, d = Math.hypot(dx, dy) || 1;
    const ball: Ball = launch(sc, { x: dx, y: dy }, 0.5, { cx: 0, cy: 0 }, { power: 70, technique: 70 }, rng);
    const sp = Math.max(12, Math.min(22, 10 + d * 0.45));
    ball.vel = { x: (dx / d) * sp, y: (dy / d) * sp }; ball.vz = 0; ball.z = 0.08; ball.spin = 0; ball.shot = false; ball.youStruckAtGoal = false;
    sc.player = { x: sc.ball.x, y: sc.ball.y };
    const st = startPlayOnStick(sc, rng, to);
    const lr = mulberry32(0x51ab ^ i);
    const gcx = (sc.goal.x1 + sc.goal.x2) / 2;
    const runTo: Vec2 = { x: gcx + (to.x < gcx ? 5 : -5), y: 9 };
    let recvT = -1, relT = -1, on = false, res: Outcome | null = null;
    for (let t = 0; t < 10 && !res; t += H) {
      const p = sc.player, ux = runTo.x - p.x, uy = runTo.y - p.y, ul = Math.hypot(ux, uy) || 1;
      steerPlayOn(st, ul < 1 ? 0 : (ux / ul) * 0.6, ul < 1 ? 0 : (uy / ul) * 0.6);
      stepDefenders(sc, H, ball.pos, false, ball); stepKeeper(sc, H); stepReactions(sc, ball, H, rng);
      const wasDone = sc.receiverDone, wasShot = sc.receiverShot, wasPass = st.layOffLive;
      if (stepPlayOn(st, sc, ball, H, lr, MAX_LAY_OFFS) === "caught") break;
      if (!wasPass && st.layOffLive && relT < 0) relT = t;
      res = stepBall(ball, sc, rng, H);
      if (recvT < 0 && (sc.receiverDone || sc.receiverShot) && !wasDone) { recvT = t; on = stickShotIsOn(sc, sc.receivedAt ?? ball.pos); }
      if (relT < 0 && sc.receiverShot && !wasShot) relT = t;
      if (ball.event) ball.event = null;
    }
    if (recvT >= 0 && relT >= 0) ts.push({ on, first: relT - recvT < 0.05, hold: relT - recvT, total: relT });
  }
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0;
  const onS = ts.filter((x) => x.on), notS = ts.filter((x) => !x.on);
  const ft = (a: T[]) => a.filter((x) => x.first).length;
  console.log(`\ntempo (${ts.length} passes): shot on ${onS.length} → first time ${pct(ft(onS), onS.length)} · not on ${notS.length} → first time ${pct(ft(notS), notS.length)}, on the ball median ${med(notS.map((x) => x.hold)).toFixed(2)} s · pass→release median ${med(ts.map((x) => x.total)).toFixed(2)} s`);
  check("shot on: he hits it first time (≥95%)", ft(onS) >= 0.95 * onS.length && onS.length > 10);
  check("shot not on: never first time (≤2%)", ft(notS) <= 0.02 * notS.length);
  check("not on: he is on the ball ≥0.9 s (was 0.46)", med(notS.map((x) => x.hold)) >= 0.9);
  check("your pass → his shot or pass: median ≥1.5 s (was 1.09)", med(ts.map((x) => x.total)) >= 1.5);
}

console.log(fails ? `\n${fails} FAILED` : "\nall ok");
process.exit(fails ? 1 : 0);
