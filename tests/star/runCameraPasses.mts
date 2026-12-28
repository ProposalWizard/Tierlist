/**
 * AFTER YOUR PASS, YOU STAY IN THE PICTURE (M30, M44; Harry, 24 Dec 2026).
 *
 * "Keep the same side-on picture after a wide pass. Only move the camera
 * enough to keep you, the ball and the goal in view." Every kind that plays on
 * after a pass is served, framed as the match frames it, passed, and played
 * out in the real engine with CanvasMatch's substep stack; the run's camera
 * (runCamera.ts runCamWant + followRun) films it at 60 fps on a phone.
 * Counted, on the glass (the 20° tilt's cropped corners included): you, the
 * ball in play and the goal; and the smallest the men are drawn.
 */
import { makeChance } from "../../lib/star/chanceMaker";
import { mulberry32 } from "../../lib/star/season";
import { launch, stepBall, stepReactions, stepDefenders, stepKeeper, initDefenders, orderableRunners, type Scenario, type Ball, type ScenarioKind, type Vec2, type Viewport } from "../../lib/star/canvasEngine";
import { startPlayOnRun, stepPlayOn, runAfterWanted, MAX_LAY_OFFS } from "../../lib/star/playOn";
import { followRun, runCamWant } from "../../lib/star/runCamera";
import { frameForNewView, turnWideChance, FIXED_MAN_M } from "../../lib/star/matchView";
import { tiltFor, visibleOnScreen } from "../../lib/star/cameraTilt";
import { POST_L, POST_R } from "../../lib/star/pitch";

const HW = 744 / 366, TILT = 20, H = 1 / 180, N = 60;
const MIN_MAN_PX = 15;
let fails = 0;
const check = (label: string, ok: boolean) => { if (!ok) fails++; console.log(`${ok ? "ok  " : "FAIL"} ${label}`); };

for (const kind of ["byline_cross", "cutback", "tight_angle", "through_ball", "long_range", "one_on_one"] as ScenarioKind[]) {
  if (!runAfterWanted({ kind, youShotAtGoal: false })) { check(`${kind}: plays on after a pass`, false); continue; }
  let frames = 0, you = 0, ballOff = 0, goal = 0, small = Infinity, passes = 0, lostYou = 0, maxStep = 0;
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(5300 + i * 61 + kind.length * 13);
    const sc: Scenario = makeChance({ source: { from: "kind", kind }, rng }).sc;
    turnWideChance(sc, true, HW);
    const turned = (sc.facing ?? "up") !== "up", tiltDeg = turned ? 0 : TILT;
    let cam: Viewport = { ...frameForNewView(sc, HW, false, tiltDeg) };
    initDefenders(sc, rng);
    const mates = orderableRunners(sc);
    if (!mates.length) continue;
    const to = mates[i % mates.length].pos, dx = to.x - sc.ball.x, dy = to.y - sc.ball.y, d = Math.hypot(dx, dy) || 1;
    const ball: Ball = launch(sc, { x: dx, y: dy }, 0.5, { cx: 0, cy: 0 }, { power: 70, technique: 70 }, rng);
    const sp = Math.max(12, Math.min(22, 10 + d * 0.45));
    ball.vel = { x: (dx / d) * sp, y: (dy / d) * sp }; ball.vz = 0; ball.z = 0.08; ball.spin = 0; ball.shot = false; ball.youStruckAtGoal = false;
    const st = startPlayOnRun(sc, rng, to, { pace: 70, energy: 90 }), lr = mulberry32(0x51ab ^ i);
    const t = tiltFor(tiltDeg, 1, HW);
    const on = (p: Vec2) => {
      const fx = (p.x - cam.x1) / (cam.x2 - cam.x1), fy = (p.y - cam.y1) / (cam.y2 - cam.y1);
      return turned ? fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1 : visibleOnScreen(t, fx, fy);
    };
    passes++;
    let off = 0;
    for (let k = 0; k < 14 * 180; k++) {
      stepDefenders(sc, H, ball.pos, false, ball); stepKeeper(sc, H); stepReactions(sc, ball, H, rng);
      if (stepPlayOn(st, sc, ball, H, lr, MAX_LAY_OFFS) === "caught") break;
      const res = stepBall(ball, sc, rng, H);
      if (ball.event) ball.event = null;
      if (res) break;
      if (k % 3) continue;
      const was = cam;
      cam = followRun(cam, runCamWant(cam, { you: sc.player, ball: { pos: ball.pos, vel: ball.vel }, area: sc.viewport, tiltDeg, turned }), 1 / 60);
      const across = turned ? cam.y2 - cam.y1 : cam.x2 - cam.x1;
      maxStep = Math.max(maxStep, Math.hypot(cam.x1 - was.x1, cam.y1 - was.y1) * 366 / across);
      frames++;
      if (!on(sc.player)) { you++; off++; }
      if (!on(ball.pos)) ballOff++;
      if (!on({ x: POST_L, y: 0 }) || !on({ x: POST_R, y: 0 })) goal++;
      small = Math.min(small, (FIXED_MAN_M * 366) / across);
    }
    if (off / 60 > 0.3) lostYou++;
  }
  const pc = (n: number) => `${((100 * n) / Math.max(1, frames)).toFixed(1)}%`;
  console.log(`${kind}: ${passes} passes, ${(frames / 60).toFixed(0)} s · off the glass: you ${pc(you)} (over 0.3 s in ${lostYou}), the ball ${pc(ballOff)}, the goal ${pc(goal)} · smallest man ${small.toFixed(1)} px · fastest pan ${maxStep.toFixed(1)} px a frame`);
  check(`${kind}: you are never lost for more than 0.3 s`, lostYou === 0);
  check(`${kind}: men never smaller than ${MIN_MAN_PX} px`, small >= MIN_MAN_PX);
  check(`${kind}: the ball is off the glass in under 2% of frames`, ballOff <= frames * 0.02);
}
console.log(fails ? `\n${fails} FAILED` : "\nrunCameraPasses: all passed");
process.exit(fails ? 1 : 0);
