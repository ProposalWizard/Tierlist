import { SETTLE_S, CLOSEUP_S, EASE_OUT_S, GOALEND_AT_Y, HOLD_AFTER_RESULT_S, MAX_S, ShotCam, isShot, type ShotCamBall, type ShotCamIn } from "../../lib/star/style3d/mss/shotCam";

/**
 * MSS SHOT CAMERA (Mikey, 3 Dec 2026): the plan for the three shots.
 *  1. only a fast ball heading for the goal mouth starts it: not a pass, a cross or a wide shot;
 *  2. the order is close-up, chase, goal-end, then it eases back to the match's camera;
 *  3. a new chance ends it at once (it is never in the way of play), and it can never run past MAX_S;
 *  4. every number it gives is a real number (no NaN).
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const ball = (o: Partial<ShotCamBall>): ShotCamBall => ({ x: 34, y: 33, z: 0.4, vx: 0, vy: -26, vz: 0, live: true, ...o });

// 1. what starts it
check(isShot(ball({})), "a fast ball at the goal mouth is a shot");
check(!isShot(ball({ vy: -9 })), "a slow ball is a pass, not a shot");
check(!isShot(ball({ vx: 22, vy: -3 })), "a fast ball going across, not at goal, is not a shot");
check(!isShot(ball({ y: 70 })), "a long ball from the halfway line is not a shot");
check(!isShot(ball({ x: 52, vx: 4 })), "a ball heading wide of the post is not a shot");
check(!isShot(ball({ live: false })) && !isShot(null), "a dead ball or no ball is not a shot");

// 2. the order
const cam = new ShotCam();
const dt = 1 / 60;
let t = 0;
let b = ball({});
const step = (phase: string, goalSide: ShotCamIn["goalSide"] = null) => {
  const pose = cam.update({ t, dt, phase, ball: b, goalSide });
  t += dt;
  return pose;
};
check(step("aim") === null && step("contact") === null, "nothing before the ball is struck");
const seen: string[] = [];
let bad = false;
for (let n = 0; n < 200 && b.y > 0.3; n++) {
  b = { ...b, y: b.y + b.vy * dt };
  const p = step("flight");
  if (p) {
    if (seen[seen.length - 1] !== p.shot) seen.push(p.shot);
    if (![...p.pos, ...p.look, p.fov, p.w].every(Number.isFinite)) bad = true;
  }
}
check(seen.join(">") === "closeup>chase>goalend", `shots in order (${seen.join(">")})`);
check(!bad, "no NaN in any pose");
check(cam.active, "still on as the ball arrives");
// the close-up lasts as long as it says
{
  const c2 = new ShotCam(); let tt = 0; let first = "", at = -1;
  const bb = ball({});
  for (let n = 0; n < 60; n++) {
    const p = c2.update({ t: tt, dt, phase: "flight", ball: { ...bb, y: 33 - n * 0.25 }, goalSide: null });
    if (n === 0) first = p?.shot ?? "";
    if (p && p.shot !== "closeup" && at < 0) at = tt;
    tt += dt;
  }
  check(first === "closeup", "the first frame is the close-up");
  check(at >= CLOSEUP_S - 2 * dt && at <= CLOSEUP_S + 2 * dt, `the close-up lasts ${CLOSEUP_S} s (${at.toFixed(2)})`);
}
// hand-over to the goal-end camera at the right distance
{
  const c3 = new ShotCam(); let tt = 0; let shot = "";
  c3.update({ t: tt, dt, phase: "flight", ball: ball({ y: 30 }), goalSide: null });
  for (const y of [20, 16, GOALEND_AT_Y - 1]) { tt += 1; shot = c3.update({ t: tt, dt, phase: "flight", ball: ball({ y }), goalSide: null })?.shot ?? ""; }
  check(shot === "goalend", `inside ${GOALEND_AT_Y} m it is the goal-end camera (${shot})`);
}
// the result: held, then eases back
{
  const c4 = new ShotCam(); let tt = 0;
  c4.update({ t: tt, dt, phase: "flight", ball: ball({ y: 12 }), goalSide: null });
  tt += 1;
  const p1 = c4.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.5, vy: -3 }), goalSide: "us" });
  check(!!p1 && p1.w === 1, "the result keeps the goal-end camera");
  tt += HOLD_AFTER_RESULT_S + EASE_OUT_S / 2;
  const p2 = c4.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.5, vy: -3 }), goalSide: "us" });
  tt += 0.01;
  const p3 = c4.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.5, vy: -3 }), goalSide: "us" });
  check(!!p3 && p3.w < 1 && p3.w > 0, `it eases back (weight ${p3?.w.toFixed(2)})`);
  tt += EASE_OUT_S;
  check(c4.update({ t: tt, dt, phase: "result", ball: ball({ y: -0.5, vy: -3 }), goalSide: "us" }) === null && !c4.active, "then it is off");
  void p2;
}

// a save and a rebound: it hands back when the ball stops, or comes back out
{
  const c8 = new ShotCam(); let tt = 0;
  c8.update({ t: tt, dt, phase: "flight", ball: ball({ y: 12 }), goalSide: null });
  tt += 1;
  c8.update({ t: tt, dt, phase: "flight", ball: ball({ y: 1, vy: -2, vx: 0 }), goalSide: null });
  tt += SETTLE_S + 0.1;
  c8.update({ t: tt, dt: SETTLE_S + 0.1, phase: "flight", ball: ball({ y: 1, vy: -1, vx: 0 }), goalSide: null });
  tt += 0.3;
  const q = c8.update({ t: tt, dt, phase: "flight", ball: ball({ y: 1, vy: -1, vx: 0 }), goalSide: null });
  check(!q || q.w < 1, "a stopped ball ends the goal-end shot");
  const c9 = new ShotCam();
  c9.update({ t: 0, dt, phase: "flight", ball: ball({ y: 12 }), goalSide: null });
  c9.update({ t: 1, dt, phase: "flight", ball: ball({ y: 6, vy: 9 }), goalSide: null });
  const q2 = c9.update({ t: 1 + EASE_OUT_S + 0.2, dt, phase: "flight", ball: ball({ y: 9, vy: 9 }), goalSide: null });
  check(q2 === null, "a ball coming back out ends it");
}

// a free kick: the close-up is shorter, then the camera behind the taker, then the goal-end camera
{
  const fk = new ShotCam(); let tt = 0; const seenFk: string[] = []; let bb = ball({ x: 30, y: 24, vx: 4, vy: -22, vz: 5 });
  for (let n = 0; n < 120 && bb.y > 0.5; n++) {
    bb = { ...bb, x: bb.x + bb.vx * dt, y: bb.y + bb.vy * dt, z: Math.max(0.3, bb.z + 0.6 * Math.sin(n / 14)) };
    const pz = fk.update({ t: tt, dt, phase: "flight", kind: "free_kick", ball: bb, goalSide: null });
    tt += dt;
    if (pz && seenFk[seenFk.length - 1] !== pz.shot) seenFk.push(pz.shot);
    if (pz && ![...pz.pos, ...pz.look, pz.fov].every(Number.isFinite)) problems.push("free kick: NaN in a pose");
  }
  check(seenFk.join(">") === "closeup>wall>goalend", `a free kick: close-up, behind the taker, goal-end (${seenFk.join(">")})`);
}

// one shot, one film: a rebound in the same flight does not start it again; a new chance can
{
  const c10 = new ShotCam(); let tt = 0;
  c10.update({ t: tt, dt, phase: "flight", ball: ball({ y: 12 }), goalSide: null });
  tt += 1;
  c10.update({ t: tt, dt, phase: "flight", ball: ball({ y: 6, vy: 9 }), goalSide: null }); // comes back out: ends
  tt += EASE_OUT_S + 0.2;
  c10.update({ t: tt, dt, phase: "flight", ball: ball({ y: 5, vy: 9 }), goalSide: null });
  tt += 0.2;
  check(c10.update({ t: tt, dt, phase: "flight", ball: ball({ y: 30 }), goalSide: null }) === null, "no second film in the same flight");
  tt += 0.2;
  c10.update({ t: tt, dt, phase: "aim", ball: ball({ vy: 0 }), goalSide: null });
  tt += 0.2;
  check(c10.update({ t: tt, dt, phase: "flight", ball: ball({ y: 30 }), goalSide: null }) !== null, "a new chance can have its own film");
}

// 3. never in the way of play
{
  const c5 = new ShotCam();
  c5.update({ t: 0, dt, phase: "flight", ball: ball({}), goalSide: null });
  check(c5.active, "on during the flight");
  check(c5.update({ t: 0.1, dt, phase: "aim", ball: ball({ vy: 0 }), goalSide: null }) === null && !c5.active, "a new chance (aim) ends it at once");
  const c6 = new ShotCam();
  c6.update({ t: 0, dt, phase: "flight", ball: ball({}), goalSide: null });
  check(c6.update({ t: MAX_S + 0.5, dt, phase: "flight", ball: ball({ y: 10 }), goalSide: null }) === null, `it never runs past ${MAX_S} s`);
  const c7 = new ShotCam();
  c7.update({ t: 0, dt, phase: "flight", ball: ball({}), goalSide: null });
  check(c7.update({ t: 0.2, dt, phase: "flight", ball: null, goalSide: null }) === null, "no ball: it ends");
}

if (problems.length) { console.error("FAIL mssShotCam\n- " + problems.join("\n- ")); process.exit(1); }
console.log("PASS mssShotCam (close-up, chase, goal-end, then back; never in the way of play)");
