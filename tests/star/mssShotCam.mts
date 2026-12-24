import { HOLD_AFTER_GOAL_S, NET_IN_S, EASE_OUT_S, FOLLOW_BACK, HOLD_AFTER_RESULT_S, MAX_S, SETTLE_S, ShotCam, isShot, type ShotCamBall, type ShotCamIn } from "../../lib/star/style3d/mss/shotCam";
import { CX } from "../../lib/star/pitch";

/**
 * MSS FLIGHT CAMERA (Mikey, 3 Dec 2026): the kicker's-side follow camera.
 *  1. only a fast ball heading for the goal mouth starts it: not a pass, a cross or a wide shot;
 *  2. it stays BEHIND the ball (the kicker's side) the whole flight, never round at the goal end,
 *     and it follows the ball forward;
 *  3. after the result it holds, then eases back; a stopped ball or a rebound ends it;
 *  4. a new chance ends it at once, one shot gets one film, no NaN anywhere.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const ball = (o: Partial<ShotCamBall>): ShotCamBall => ({ x: 34, y: 33, z: 0.4, vx: 0, vy: -26, vz: 0, live: true, ...o });
const dt = 1 / 60;

// 1. what starts it
check(isShot(ball({})), "a fast ball at the goal mouth is a shot");
check(!isShot(ball({ vy: -9 })), "a slow ball is a pass, not a shot");
check(!isShot(ball({ vx: 22, vy: -3 })), "a fast ball going across is not a shot");
check(!isShot(ball({ y: 70 })), "a ball from the halfway line is not a shot");
check(!isShot(ball({ x: 52, vx: 4 })), "a ball heading wide of the post is not a shot");
check(!isShot(ball({ live: false })) && !isShot(null), "a dead ball or no ball is not a shot");

// 2. behind the ball, following forward
{
  const cam = new ShotCam(); let t = 0; let b = ball({});
  check(cam.update({ t, dt, phase: "aim", ball: b, goalSide: null }) === null, "nothing before the strike");
  let behindAlways = true, bad = false, lastCz = Infinity, forward = true, n0 = 0;
  for (let n = 0; n < 120 && b.y > 1; n++) {
    b = { ...b, y: b.y + b.vy * dt };
    const p = cam.update({ t, dt, phase: "flight", ball: b, goalSide: null }); t += dt;
    if (!p) continue;
    n0++;
    if (p.shot !== "follow") problems.push("only the follow shot exists");
    if (p.pos[2] < b.y) behindAlways = false; // the camera is further out than the ball (the kicker's side)
    if (![...p.pos, ...p.look, p.fov, p.w].every(Number.isFinite)) bad = true;
    if (p.pos[2] > lastCz + 1e-6) forward = false; lastCz = p.pos[2];
  }
  check(n0 > 20, `it shows for the whole flight (${n0} frames)`);
  check(behindAlways, "the camera never gets in front of the ball, or round at the goal end");
  check(forward, "the camera moves forward with the ball");
  check(!bad, "no NaN in any pose");
  const first = new ShotCam().update({ t: 0, dt, phase: "flight", ball: ball({}), goalSide: null });
  check(!!first && Math.abs(first.pos[2] - (33 + FOLLOW_BACK)) < 0.01 && Math.abs(first.pos[0] - (34 - CX)) < 0.01, "it starts behind the ball along its path");
}

// 3. the result: held, then eases back
{
  const c = new ShotCam(); let tt = 0;
  c.update({ t: tt, dt, phase: "flight", ball: ball({ y: 12 }), goalSide: null });
  tt += 1;
  const p1 = c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.5, vy: -3 }), goalSide: "us" });
  check(!!p1 && p1.w === 1, "the result keeps the camera");
  tt += HOLD_AFTER_GOAL_S + EASE_OUT_S / 2;
  c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.5, vy: -3 }), goalSide: "us" });
  tt += 0.01;
  const p3 = c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.5, vy: -3 }), goalSide: "us" });
  check(!!p3 && p3.w < 1 && p3.w > 0, `it eases back (weight ${p3?.w.toFixed(2)})`);
  tt += EASE_OUT_S;
  check(c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.5, vy: -3 }), goalSide: "us" }) === null && !c.active, "then it is off");
}
// a goal: the camera goes to the net, from the side the ball went in, and holds longer
{
  const c = new ShotCam(); let tt = 0;
  c.update({ t: tt, dt, phase: "flight", ball: ball({ y: 12, x: 36 }), goalSide: null });
  tt += 0.5; c.update({ t: tt, dt, phase: "flight", ball: ball({ y: 1, x: 36, vy: -20 }), goalSide: null });
  tt += 0.1; c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.4, x: 36, vy: -3 }), goalSide: "us" });
  tt += NET_IN_S + 0.1;
  const n = c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.4, x: 36, vy: -3 }), goalSide: "us" });
  check(!!n && n.shot === "net" && n.pos[0] > 5 && Math.abs(n.pos[2] - 9) < 0.05, "after a goal the camera is at the net, on the side the ball went in");
  tt += HOLD_AFTER_RESULT_S + 0.1;
  check(!!c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.4, x: 36, vy: -3 }), goalSide: "us" }) && c.active, "a goal holds longer than a save");
  tt += HOLD_AFTER_GOAL_S;
  c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.4, x: 36, vy: -3 }), goalSide: "us" });
  tt += EASE_OUT_S + 0.05;
  check(c.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.4, x: 36, vy: -3 }), goalSide: "us" }) === null, "then it eases back");
}
// a stopped ball ends it
{
  const c = new ShotCam(); let tt = 0;
  c.update({ t: tt, dt, phase: "flight", ball: ball({ y: 12 }), goalSide: null });
  tt += 1; c.update({ t: tt, dt, phase: "flight", ball: ball({ y: 1, vy: -2, vx: 0 }), goalSide: null });
  tt += SETTLE_S + 0.1; c.update({ t: tt, dt: SETTLE_S + 0.1, phase: "flight", ball: ball({ y: 1, vy: -1, vx: 0 }), goalSide: null });
  tt += EASE_OUT_S + 0.1;
  check(c.update({ t: tt, dt, phase: "flight", ball: ball({ y: 1, vy: -1, vx: 0 }), goalSide: null }) === null, "a stopped ball ends it");
}

// 4. never in the way of play; one shot, one film
{
  const c = new ShotCam();
  c.update({ t: 0, dt, phase: "flight", ball: ball({}), goalSide: null });
  check(c.active, "on during the flight");
  check(c.update({ t: 0.1, dt, phase: "aim", ball: ball({ vy: 0 }), goalSide: null }) === null && !c.active, "a new chance (aim) ends it at once");
  const c2 = new ShotCam();
  c2.update({ t: 0, dt, phase: "flight", ball: ball({}), goalSide: null });
  check(c2.update({ t: MAX_S + 0.5, dt, phase: "flight", ball: ball({ y: 10 }), goalSide: null }) === null, `it never runs past ${MAX_S} s`);
  const c3 = new ShotCam(); let tt = 0;
  c3.update({ t: tt, dt, phase: "flight", ball: ball({ y: 12 }), goalSide: null });
  tt += 1; c3.update({ t: tt, dt, phase: "flight", ball: ball({ y: 6, vy: 9 }), goalSide: null }); // comes back out
  tt += EASE_OUT_S + 0.2; c3.update({ t: tt, dt, phase: "flight", ball: ball({ y: 5, vy: 9 }), goalSide: null });
  tt += 0.2;
  check(c3.update({ t: tt, dt, phase: "flight", ball: ball({ y: 30 }), goalSide: null }) === null, "no second film in the same flight");
  tt += 0.2; c3.update({ t: tt, dt, phase: "aim", ball: ball({ vy: 0 }), goalSide: null });
  tt += 0.2;
  check(c3.update({ t: tt, dt, phase: "flight", ball: ball({ y: 30 }), goalSide: null }) !== null, "a new chance can have its own film");
}

// a curling ball leans the camera; a straight one does not
{
  const lean = (curl: number) => { const c = new ShotCam(); let bb = ball({ vx: 0 }); let last = 0;
    for (let n = 0; n < 40; n++) { bb = { ...bb, y: bb.y + bb.vy * dt, vx: curl * n * 0.12 }; const p = c.update({ t: n * dt, dt, phase: "flight", ball: bb, goalSide: null }); if (p) last = p.roll; } return last; };
  check(Math.abs(lean(0)) < 1e-6, "a straight shot leans nothing");
  check(Math.abs(lean(1)) > 0.003 && Math.abs(lean(1)) <= 0.12 + 1e-9, "a curling shot leans, never more than 0.12 rad");
  check(lean(1) * lean(-1) < 0, "a curl the other way leans the other way");
}
if (problems.length) { console.error("FAIL mssShotCam\n- " + problems.join("\n- ")); process.exit(1); }
console.log("PASS mssShotCam (the kicker's-side follow camera: behind the ball, forward with it, then back)");
