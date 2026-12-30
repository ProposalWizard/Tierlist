/**
 * THE GAME CAMERA of the 3D match (lib/star/style3d/gameCam.ts, Harry, 25 Dec 2026: "Why is the gameplay
 * camera angle not working?"). Checked over chances the real game serves, every kind, on a phone (372 x 704),
 * a phone on its side and a laptop:
 *  1. the shape: 22-32 degrees down, the ball 62-72% down a phone's screen, a full-power drag of glass below it;
 *  2. you never cover the ball; you are on the screen, 10-21% of its height;
 *  3. the goal, when it is near: both posts and the bar on the screen, the bar high up, crowd at most about a fifth;
 *  4. the man you are looking for is on the screen; a small edge arrow points at anybody who is not;
 *  5. aiming: the arrow on the glass is dead opposite the finger, any direction; a tap on any man you see picks him;
 *  6. the director: still while a finger is down, no jump from the build-up to the net, the ball always in the picture;
 *  7. the ground round the pitch is a value: an open field with no stand and a fenced court get a good picture too;
 *  8. your dribble run: low and close behind you over real runs, your boots and the ball always in the picture, the men
 *     coming at you in front, the line to reach ahead; it never turns with a skill move, and it glides in and out.
 *
 * Run with:  npx tsx tests/star/gameCam.mts
 */
import fs from "node:fs";
import { cleanServed, camChanceOf, SERVED_KINDS } from "../../scripts/cam3d/served.mts";
import { bcPose, bcProject, type BcCamera, type BcPoint } from "../../lib/star/style3d/broadcastCam";
import { bowlSpot, groundUnder, keepInBowl, orbitCamera, type Match2DCamera } from "../../lib/star/style3d/match2dCam";
import { AIR, camAt, camFromSpec, closingMen, DIRECTOR, groundSpot, OPEN_GROUND, STADIUM_GROUND, type CamGround, dragShare, edgeMark, EDGE_MARK, elevMax, GAME_CAM, GameDirector, grassToward, isShotKind, judge, manOnGlass, manSeen, passMen, pickMan, RUN_CAM, solveGameCam, standShare, toGlass, youSpot, type CamChance, type CamSpec, type DirectorIn, type PickMan } from "../../lib/star/style3d/gameCam";
import { clearStance, stanceFor, shotTarget } from "../../lib/star/style3d/setPiece3d";
import { MAN_HEIGHT_M } from "../../lib/star/style3d/size3d";
import { airBallAt, airPathFor } from "../../lib/star/airLive";
import { mulberry32 } from "../../lib/star/season";
import { applyBurst, applySteer, CLEAR_Y, LUNGE_REACH, newRun, stepRun } from "../../lib/star/firstPersonDribble";

let bad = 0, n = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { bad++; console.log("FAIL", m); } };
const f1 = (v: number) => v.toFixed(1), pc = (v: number) => `${(v * 100).toFixed(0)}%`;
const RAD = Math.PI / 180;

// ── the closed form: the spot and a man on it land exactly where the spec says ──
for (let k = 0; k < 400; k++) {
  const r = (a: number, b: number, s: number) => a + (b - a) * (((k * s) % 97) / 97);
  const s: CamSpec = { x: r(4, 64, 13), y: r(2, 90, 31), yaw: r(-2.4, 2.4, 57), elevDeg: r(15, 40, 7), fov: r(30, 60, 41), share: r(0.06, 0.24, 23), nx: r(-0.5, 0.5, 61), fr: r(0.55, 0.75, 19) };
  const W = k % 2 ? 372 : 1200, H = k % 2 ? 704 : 700, c = camFromSpec(s, W, H);
  const p = bcProject(c, W, H, { x: s.x, y: s.y, z: 0 }), t = bcProject(c, W, H, { x: s.x, y: s.y, z: MAN_HEIGHT_M });
  if (Math.abs(p.nx - s.nx) > 1e-6 || Math.abs(p.fr - s.fr) > 1e-6 || Math.abs(p.fr - t.fr - s.share) > 1e-6) { ok(false, `closed form ${JSON.stringify(s)} → ${p.nx} ${p.fr} ${p.fr - t.fr}`); break; }
}
ok(true, "");

const SCREENS: [string, number, number, number, number][] = [["phone", 372, 704, 372, 704], ["on its side", 780, 330, 360, 330], ["laptop", 1180, 704, 384, 704]];
const all: { name: string; ch: CamChance; s: CamSpec; c: BcCamera; phone: boolean }[] = [];
for (const [screen, W, H, W2, H2] of SCREENS) for (const kind of SERVED_KINDS) for (const c of cleanServed(kind, screen === "phone" ? 12 : 5, W2, H2)) {
  const ch = camChanceOf(c, W, H), s = solveGameCam(ch);
  all.push({ name: `${screen} ${kind}-${c.seed}`, ch, s, c: camFromSpec(s, W, H), phone: screen === "phone" });
}
// ── 1-3: the picture of every chance ──
const target = { on: 0, of: 0 }, ahead = { on: 0, of: 0 };
for (const { name, ch, s, c, phone } of all) {
  const j = judge(c, ch), at = camAt(c), dist = Math.hypot(ch.ball.x - 34, ch.ball.y);
  ok(s.elevDeg >= GAME_CAM.elev[0] - 1e-6 && s.elevDeg <= elevMax(ch) + 1e-6, `${name}: ${f1(s.elevDeg)} degrees down`);
  ok(1 - j.ball.fr >= dragShare(ch.W, ch.H, ch.dragPx) - 1e-6, `${name}: ${pc(1 - j.ball.fr)} of the screen below the ball, a full drag needs ${pc(dragShare(ch.W, ch.H, ch.dragPx))}`);
  if (phone) ok(j.ball.fr >= GAME_CAM.ballFr[0] - 1e-6 && j.ball.fr <= GAME_CAM.ballFr[1] + 1e-6, `${name}: the ball ${pc(j.ball.fr)} down`);
  ok(Math.abs(j.ball.nx) <= GAME_CAM.ballNx + 1e-6, `${name}: the ball ${f1(j.ball.nx)} off the middle`);
  ok(j.gap > 0.012 * (phone ? 1 : 372 / ch.W), `${name}: you cover the ball (gap ${pc(j.gap)})`);
  ok(j.you >= 0.095 && j.you <= 0.24, `${name}: you are ${pc(j.you)} of the height`);
  const y = manOnGlass(c, ch.W, ch.H, youSpot(ch, s.yaw));
  ok(Math.abs(y.nx) + y.half <= 1.0 && y.bottom <= 0.99, `${name}: you are cut off by the screen`);
  ok(bowlSpot(at.x, at.y, at.z) !== "out", `${name}: the camera is outside the stadium`);
  ok(j.stand <= 0.245, `${name}: ${pc(j.stand)} of the picture is stand and sky`);
  if (isShotKind(ch.kind) && dist < GAME_CAM.goalRange) {
    ok(j.goal, `${name}: the goal is ${f1(dist)} m away and not all on the screen`);
    ok(j.bar >= 0.1 && j.bar <= 0.3, `${name}: the bar is ${pc(j.bar)} down`);
    if (phone && ["one_on_one", "long_range", "free_kick", "penalty"].includes(ch.kind) && dist <= 22) ok(j.goalW >= 0.25, `${name}: the goal is ${pc(j.goalW)} of the width from ${f1(dist)} m`);
  }
  for (const m of j.mates) {
    const g = ch.men.find((q) => q.sid === m.sid)!;
    if (m.sid === "run0" && !isShotKind(ch.kind)) { target.of++; if (m.on) target.on++; }
    if (g.y < ch.ball.y - 1 && !isShotKind(ch.kind)) { ahead.of++; if (m.on) ahead.on++; }
    // ── 4: whoever is off the screen has an arrow on its edge ──
    const e = edgeMark(c, ch.W, ch.H, g);
    if (!m.on && !e) ok(Math.abs(manOnGlass(c, ch.W, ch.H, g).nx) < 1.15, `${name}: ${m.sid} is off the screen and has no arrow`);
    if (e) {
      ok(e.X >= EDGE_MARK.side - 0.5 && e.X <= ch.W - EDGE_MARK.side + 0.5 && e.Y >= EDGE_MARK.top - 0.5 && (e.Y <= ch.H - EDGE_MARK.bottom + 0.5 || (ch.W > ch.H && e.Y <= ch.H * 0.78 + 0.5 && Math.abs(Math.abs(e.X - ch.W / 2) - (ch.W / 2 - EDGE_MARK.side)) < 0.5)), `${name}: ${m.sid}'s arrow at ${f1(e.X)},${f1(e.Y)}`);
      const q = toGlass(c, ch.W, ch.H, g);
      if (q.depth > 2 && Math.abs(q.X - ch.W / 2) > ch.W * 0.55) ok(Math.sign(Math.cos(e.ang)) === Math.sign(q.X - ch.W / 2), `${name}: ${m.sid}'s arrow points the wrong way`);
    }
  }
}
ok(target.on / target.of >= 0.8, `the man to find is on the screen in ${target.on} of ${target.of}`);
ok(ahead.on / ahead.of >= 0.6, `team-mates ahead on the screen: ${ahead.on} of ${ahead.of}`);

// ── 7: no stand behind the goal, or a fence close round the pitch: the same picture of the football, the camera inside the fence or looking over it ──
{
  const court: CamGround = { x0: -5, x1: 73, y0: -5, y1: 110, edge: "fence", fenceH: 4, backMax: 0.24 };
  let moved = 0, of = 0;
  for (const [name, ground] of [["open field", OPEN_GROUND], ["fenced court", court]] as const) for (const kind of SERVED_KINDS) for (const c of cleanServed(kind, 4)) {
    const ch: CamChance = { ...camChanceOf(c), ground }, s = solveGameCam(ch), cam = camFromSpec(s, ch.W, ch.H), j = judge(cam, ch), at = camAt(cam);
    ok(groundSpot(ground)(at.x, at.y, at.z) !== "out", `${name} ${kind}-${c.seed}: the camera is outside the fence and too low to see over it (${f1(at.x)}, ${f1(at.y)}, ${f1(at.z)} up)`);
    ok(j.gap > 0.012 && j.you >= 0.09 && j.you <= 0.24 && j.ball.fr >= GAME_CAM.ballFr[0] - 1e-6 && j.ball.fr <= GAME_CAM.ballFr[1] + 1e-6, `${name} ${kind}-${c.seed}: you ${pc(j.you)}, gap ${pc(j.gap)}, ball ${pc(j.ball.fr)} down`);
    ok(j.stand <= ground.backMax + 0.035, `${name} ${kind}-${c.seed}: ${pc(j.stand)} is trees and sky`);
    if (isShotKind(kind) && Math.hypot(ch.ball.x - 34, ch.ball.y) < 30) ok(j.goal, `${name} ${kind}-${c.seed}: the goal is not all on the screen`);
    of++; const home = solveGameCam({ ...ch, ground: undefined }); if (Math.hypot(home.yaw - s.yaw, home.elevDeg - s.elevDeg, home.share - s.share) > 1e-6) moved++;
  }
  ok(moved > 0, "the ground changes the camera at least once");
  ok(solveGameCam({ ...all[0].ch, ground: STADIUM_GROUND }).yaw === all[0].s.yaw, "no ground given is the stadium");
  // a camera turned on a field with nothing round it is never lifted over stands that are not there
  const ch = all.find((a) => a.phone && a.ch.kind === "cutback")!, t = orbitCamera(ch.c as Match2DCamera, ch.ch.ball, 120);
  ok(keepInBowl(t, ch.ch.ball, 1, 372, 704, groundSpot(OPEN_GROUND)) === t, "turned on an open field: the camera stays where the finger put it");
}

// ── 5a: the aim. The finger pulls back from the ball; the aim on the grass is the other way; drawn, it is dead opposite the finger ──
let worst = 0;
for (const { ch, c } of all) {
  const { W, H } = ch, b = toGlass(c, W, H, ch.ball), L = (ch.dragPx ?? 74) * 0.85;
  const at = (X: number, Y: number) => groundUnder(c, W, H, (2 * X) / W - 1, 1 - (2 * Y) / H);
  for (let d = 0; d < 360; d += 15) {
    const fx = b.X + Math.cos(d * RAD) * L, fy = b.Y + Math.sin(d * RAD) * L;
    const g0 = grassToward((X, Y) => { const q = at(X, Y); return q ? { x: q.x, y: q.y } : null; }, b, fx, fy);
    if (!g0) { ok(false, "no grass under a drag"); continue; }
    const dx = ch.ball.x - g0.x, dy = ch.ball.y - g0.y, l = Math.hypot(dx, dy) || 1;
    // the arrow's tip 3 m along the aim (short enough to stay in front of the lens)
    const t = toGlass(c, W, H, { x: ch.ball.x + (dx / l) * 3, y: ch.ball.y + (dy / l) * 3 });
    let a = Math.atan2(t.Y - b.Y, t.X - b.X) / RAD - (d + 180); a = ((a % 360) + 540) % 360 - 180;
    worst = Math.max(worst, Math.abs(a));
  }
}
ok(worst < 0.5, `the arrow is ${worst.toFixed(2)} degrees off the finger's line`);

// ── 5b: taps. Every man you can see is under a finger on his chest, or a man standing in front of him is ──
let taps = 0, hits = 0, covered = 0, wrong = 0;
for (const { name, ch, c } of all) {
  const men: PickMan[] = ch.men.filter((m) => m.team === "us" && m.sid !== "you").map((m) => {
    const g = manOnGlass(c, ch.W, ch.H, m);
    return { sid: m.sid, feet: toGlass(c, ch.W, ch.H, m), head: toGlass(c, ch.W, ch.H, { ...m, z: 1.75 }), depth: g.depth };
  });
  for (const m of men) {
    const man = ch.men.find((q) => q.sid === m.sid)!;
    if (!manSeen(manOnGlass(c, ch.W, ch.H, man))) continue;
    taps++;
    const X = m.feet.X + (m.head.X - m.feet.X) * 0.65, Y = m.feet.Y + (m.head.Y - m.feet.Y) * 0.65, got = pickMan(men, X, Y, 30);
    if (got === m.sid) hits++;
    else {
      const o = men.find((q) => q.sid === got)!, tall = Math.hypot(o.head.X - o.feet.X, o.head.Y - o.feet.Y);
      if (o && o.depth < m.depth && Math.abs(o.feet.X - X) < tall / 4) covered++; else { wrong++; ok(false, `${name}: a tap on ${m.sid} picks ${got}`); }
    }
  }
}
ok(hits / taps > 0.95, `taps: ${hits} of ${taps} on the man, ${covered} on a man in front of him, ${wrong} wrong`);

// ── the stance: never between the camera and the ball, whichever way you aim; no hopping from side to side ──
{
  const ball = { x: 30, y: 24 };
  for (const camYaw of [-0.6, 0, 0.5]) for (const foot of [1, -1]) {
    const back = { x: -Math.sin(camYaw), y: Math.cos(camYaw) };
    let side = 0, flips = 0, last: BcPoint | null = null, step = 0;
    for (let a = -100; a <= 100; a++) {
      const yaw = camYaw + a * RAD, to = { x: ball.x + Math.sin(yaw) * 20, y: ball.y - Math.cos(yaw) * 20 };
      const st = clearStance(ball, stanceFor("long_range", ball, to, foot), back, foot, side);
      const off = Math.abs(Math.atan2(back.x * (st.y - ball.y) - back.y * (st.x - ball.x), back.x * (st.x - ball.x) + back.y * (st.y - ball.y))) / RAD;
      ok(off >= 34, `stance ${f1(off)} degrees off the camera's line (aim ${a})`);
      if (side && st.side !== side) flips++;
      else if (last) step = Math.max(step, Math.hypot(st.x - last.x, st.y - last.y));
      side = st.side; last = st;
    }
    ok(flips <= 1 && step < 0.08, `turning the aim once round: ${flips} changes of side, ${step.toFixed(2)} m the longest step between two aims a degree apart`);
  }
}

// ── 6: the director ──
const eye = (c: BcCamera) => { const p = bcPose(c); return p.pos; };
const FPS = 60;
let moved = 0, gone = 0, jump = 0, frames = 0;
for (const kind of SERVED_KINDS) for (const c0 of cleanServed(kind, 3)) {
  const ch = camChanceOf(c0), d = new GameDirector();
  const you = ch.men.find((m) => m.sid === "you")!;
  const base: DirectorIn = { t: 0, phase: "aim", kind, W: ch.W, H: ch.H, dragPx: ch.dragPx, ball: { x: ch.ball.x, y: ch.ball.y, z: 0, vx: 0, vy: 0, vz: 0, live: false }, men: ch.men, keeper: ch.keeper, foot: 1, finger: false, goal: null, cut: true };
  let t = 0, last: BcCamera | null = null, lastV = 0;
  const air = ch.cross ? { t: 9, D: 1, spot: { x: ch.ball.x, y: ch.ball.y }, from: ch.cross[0], late: ch.cross[0] } : null; // a header or volley: the cross has got to you
  const play = (i: Partial<DirectorIn>, watch = true) => {
    t += 1 / FPS;
    const s = d.update({ ...base, air, cut: false, ...i, t })!, c = camFromSpec(s, ch.W, ch.H);
    if (last && watch) {
      const p = eye(last), q = eye(c), v = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * FPS;
      // no cut: the camera's own speed never leaps (m/s between two frames)
      jump = Math.max(jump, Math.abs(v - lastV)); lastV = v; frames++;
    }
    last = c;
    return c;
  };
  play({ cut: true }, false); lastV = 0;
  for (let k = 0; k < 90; k++) play({});
  // it settles where the solver put it
  const s = solveGameCam(ch), now = d.now!;
  ok(Math.abs(now.fr - s.fr) < 0.004 && Math.abs(now.nx - s.nx) < 0.02 && Math.abs(now.yaw - s.yaw) < 1.5 * RAD, `${kind}-${c0.seed}: settles on the chance's own camera`);
  // a finger down for two seconds: not a hair of movement once it has stopped (0.35 s)
  for (let k = 0; k < 21; k++) play({ finger: true });
  const h0 = eye(last!);
  for (let k = 0; k < 120; k++) play({ finger: true });
  const h1 = eye(last!); moved = Math.max(moved, Math.hypot(h1[0] - h0[0], h1[1] - h0[1], h1[2] - h0[2]));
  for (let k = 0; k < 30; k++) play({ phase: "contact", finger: false });
  // the kick: at the goal, or up to the man
  const run = ch.men.find((m) => m.sid === "run0");
  const to = isShotKind(kind) || !run ? { x: 34 + 2.6, y: 0, z: 1.6 } : { x: run.x, y: run.y, z: 0 };
  const dist = Math.hypot(to.x - ch.ball.x, to.y - ch.ball.y), speed = isShotKind(kind) ? 24 : 15, T = dist / speed, up = isShotKind(kind) ? 1.2 : 3;
  for (let k = 0; k <= T * FPS; k++) {
    const u = k / (T * FPS), z = to.z * u + up * 4 * u * (1 - u);
    const b = { x: ch.ball.x + (to.x - ch.ball.x) * u, y: ch.ball.y + (to.y - ch.ball.y) * u, z, vx: (to.x - ch.ball.x) / T, vy: (to.y - ch.ball.y) / T, vz: 0, live: true };
    const c = play({ phase: "flight", ball: b, men: ch.men.map((m) => (m.sid === "you" ? { ...you } : m)) });
    const q = bcProject(c, ch.W, ch.H, b);
    if (!(q.depth > 1 && Math.abs(q.nx) < 1 && q.fr > 0 && q.fr < 1)) { gone++; if (gone < 6) console.log(`  ${kind}-${c0.seed}: ball off the screen ${pc(u)} of the way (nx ${q.nx.toFixed(2)}, ${pc(q.fr)} down)`); }
  }
  // a goal: the net, the whole goal on the screen
  const inNet = { x: to.x, y: -1, z: 1, vx: 0, vy: 0, vz: 0, live: false };
  if (isShotKind(kind)) {
    let c: BcCamera = last!;
    for (let k = 0; k < 90; k++) c = play({ phase: "result", ball: inNet, goal: "us" });
    for (const x of [34 - 3.66, 34 + 3.66]) for (const z of [0, 2.44]) { const q = bcProject(c, ch.W, ch.H, { x, y: 0, z }); ok(q.depth > 1 && Math.abs(q.nx) <= 1 && q.fr > 0.02 && q.fr < 0.98, `${kind}-${c0.seed}: the whole goal is on the screen after a goal (nx ${q.nx.toFixed(2)}, ${pc(q.fr)})`); }
  }
}
ok(moved < 0.002, `with a finger down the camera moved ${(moved * 100).toFixed(2)} cm in two seconds`);
ok(gone === 0, `the ball left the picture in ${gone} frames`);
ok(jump < 9, `the camera's speed leaps by ${f1(jump)} m/s between two frames`);

// ── a cross to you (headers and volleys): from the man who hits it to the chance's own view ──
const airStats: string[] = [];
for (const [screen, W, H, W2] of [["phone", 372, 704, 372], ["computer", 1440, 820, 384]] as const) {
  let of = 0, chances = 0, both = 9, late = 0, fast = 0, still = 0, solves = 0, open = 0;
  for (const kind of ["header", "volley"]) for (const c0 of cleanServed(kind, 10, W2, 704)) {
    const ch = camChanceOf(c0, W, H), path = airPathFor(c0.sc as Parameters<typeof airPathFor>[0]), D = path.durS, d = new GameDirector();
    const spot = { x: ch.ball.x, y: ch.ball.y }, from = path.at(0);
    let aimable = D, last: BcCamera | null = null, spec: CamSpec | null = null, end: CamSpec | null = null;
    chances++;
    for (let k = -30; k <= D * FPS; k++) {
      const t = k / FPS, b = airBallAt(path, t);
      const s = d.update({ t: 5 + t, phase: "aim", kind, W, H, dragPx: ch.dragPx, ball: { ...b, vx: 0, vy: 0, vz: 0, live: false }, men: ch.men, keeper: ch.keeper, foot: 1, finger: false, goal: null, cut: k === -30, air: { t, D, spot, from, late: path.at(Math.max(0, D - AIR.lateS)) } })!;
      if (end && d.chance !== end) solves++;
      end = d.chance;
      const c = camFromSpec(s, W, H), j = judge(c, ch), q = bcProject(c, W, H, b);
      const on = q.depth > 1 && Math.abs(q.nx) < 1 && q.fr > 0 && q.fr < 1;
      if (k === 0 && on) open++;
      if (last) { const p = eye(last), e = eye(c); fast = Math.max(fast, Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]) * FPS); }
      if (!(j.goal && Math.abs(j.ball.nx) < 0.95 && j.ball.fr < 0.95)) aimable = D - t;
      if (D - t <= AIR.lateS - 0.03) { of++; if (!on) late++; }
      last = c; spec = s;
    }
    both = Math.min(both, aimable / D);
    still = Math.max(still, Math.abs(spec!.fr - end!.fr), Math.abs(spec!.nx - end!.nx), Math.abs(Math.log(spec!.share / end!.share)));
  }
  ok(solves === 0, `${screen}: the chance's view is worked out again ${solves} times while the cross is in the air`);
  ok(open === chances, `${screen}: the man who crosses it is in the picture as he hits it in ${open} of ${chances}`);
  ok(both >= 0.3, `${screen}: the goal and the spot you meet it are both on the picture for only the last ${pc(both)} of a cross`);
  ok(late === 0, `${screen}: the ball is off the picture in ${late} of the last ${of} frames before you hit it`);
  ok(still < 0.08, `${screen}: the camera is still ${still.toFixed(2)} away from the chance's view as the ball arrives`);
  airStats.push(`${screen}: goal and spot on for the last ${pc(both)} at least, fastest ${fast.toFixed(0)} m/s`);
}

// headers from right in front of goal are the tightest picture on a phone: many more of them
{
  let cut = 0, crowd = 0;
  const many = cleanServed("header", 80);
  for (const c0 of many) { const ch = camChanceOf(c0), j = judge(camFromSpec(solveGameCam(ch), ch.W, ch.H), ch); if (!j.goal) cut++; if (j.stand > 0.245) crowd++; }
  ok(cut === 0 && crowd === 0, `of ${many.length} headers on a phone the goal is cut off in ${cut}, too much crowd in ${crowd}`);
}

// ── your dribble run: low and close behind you, whatever your feet are doing ──
/** Where he is drawn against the match's own spot for him after a flick, every 0.1 s: metres behind it, metres short of it sideways (measured off the real clips: the quickest move, the one that loses most, the longest). */
const TRAILS: [string, number[], number[]][] = [
  ["chop", [0, 0.5, 1, 1.2, 1.2, 1, 0.8, 0.6, 0.4, 0.2, 0], [0, 1.2, 1.4, 1, 0.5, 0.2, 0, 0, 0, 0, 0]],
  ["elastico", [0, 0.5, 1.1, 1.6, 1.9, 2.1, 2, 1.8, 1.6, 1.4, 1.2, 1, 0.8, 0.5, 0.3, 0.1, 0], [0, 1.2, 1.6, 1.5, 1.1, 0.6, 0.3, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["roulette", [0, 0.4, 0.9, 1.4, 1.7, 1.9, 2, 1.9, 1.8, 1.6, 1.5, 1.2, 1, 0.8, 0.6, 0.4, 0.2, 0], [0, 1.2, 1.6, 1.4, 1, 0.7, 0.4, 0.2, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
];
const trailAt = (a: number[], t: number) => { const u = Math.max(0, t * 10), i = Math.floor(u); return i >= a.length - 1 ? 0 : a[i] + (a[i + 1] - a[i]) * (u - i); };
const runStats: string[] = [];
for (const [screen, W, H] of [["phone", 372, 704], ["phone on its side", 844, 390], ["laptop", 1440, 900]] as [string, number, number][]) {
  let frames = 0, off = 0, near = 0, nearOn = 0, wave = 0, waveOn = 0, turnMost = 0, turnFast = 0, standMost = 0, leap = 0, small = 1, big = 0, low = 0, high = 1, ballOff = 0, lineBad = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const run = newRun({ pace: 100, oppStrength: 100, rng: mulberry32(seed * 101 + 7), waveSizes: [1 + (seed % 4), 1 + ((seed >> 1) % 4), 1 + ((seed >> 2) % 3)], mates: 2 });
    const d = new GameDirector(), seen = new Set<unknown>(), yaws: number[] = [];
    let t = 0, move = 0, movedAt = -9, dir = 1, steered = -1, last: BcCamera | null = null, lastV = 0;
    const T = () => TRAILS[(seed + move) % TRAILS.length];
    for (let k = 0; k < 60 * 14 && run.phase === "running"; k++) {
      t += 1 / 60;
      if (k > 30) { // the first touch, then away: into the widest gap, and a flick away from each man as he shows
        if (run.activeRound >= 0 && run.activeRound !== steered) {
          steered = run.activeRound;
          const xs = [run.minX, ...run.defenders.filter((m) => m.round === steered).map((m) => m.x).sort((a, b) => a - b), run.maxX];
          let best = 34, w = 0; for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > w) { w = xs[i] - xs[i - 1]; best = (xs[i] + xs[i - 1]) / 2; }
          applySteer(run, best);
        }
        const m = run.defenders.filter((q) => q.phase === "telegraph" && !seen.has(q)).sort((a, b) => b.y - a.y)[0];
        if (m) { const away = run.x >= m.x + m.commitSide * LUNGE_REACH ? 1 : -1; if (applyBurst(run, away as 1 | -1)) { seen.add(m); move++; movedAt = t; dir = away; } }
        stepRun(run, 1 / 60);
      }
      const men = [{ sid: "you", team: "us", x: run.x, y: run.y }, ...run.defenders.map((m, i) => ({ sid: `td${i}`, team: "them", x: m.x, y: m.y })), ...run.mates.map((m, i) => ({ sid: `tdm${i}`, team: "us", x: m.x, y: m.y }))];
      const s = d.update({ t, phase: "tdDribble", kind: "long_range", W, H, ball: { x: run.x, y: run.y - 0.9, z: 0, vx: 0, vy: 0, vz: 0, live: false }, men, keeper: null, foot: 1, finger: k % 50 < 20, goal: null, cut: false, run: { line: CLEAR_Y, rate: run.timeScale, move } })!;
      const c = camFromSpec(s, W, H);
      if (last) { const p = eye(last), q = eye(c), v = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * 60; if (k > 1) leap = Math.max(leap, Math.abs(v - lastV)); lastV = v; }
      last = c;
      if (k < 90) continue;
      const him = manOnGlass(c, W, H, { x: run.x - dir * trailAt(T()[2], t - movedAt), y: run.y + trailAt(T()[1], t - movedAt) });
      const ball = bcProject(c, W, H, { x: run.x + 0.3 - dir * trailAt(T()[2], t - movedAt), y: run.y - 0.9 + trailAt(T()[1], t - movedAt), z: 0.1 }), line = bcProject(c, W, H, { x: run.x, y: CLEAR_Y, z: 0 });
      frames++;
      small = Math.min(small, him.share); big = Math.max(big, him.share); low = Math.max(low, him.bottom); high = Math.min(high, him.top);
      if (Math.abs(him.nx) > 0.92) off++;
      if (Math.abs(ball.nx) > 0.95 || ball.fr > 0.9) ballOff++;
      if (!(line.depth > 1 && line.fr > 0.15 && line.fr < 0.8)) lineBad++;
      for (const m of run.defenders) {
        const ahead = run.y - m.y;
        if (ahead < 1 || ahead > 14 || m.phase === "beaten") continue;
        const g = manOnGlass(c, W, H, m), on = g.depth > 1 && Math.abs(g.nx) - g.half * 0.3 < 1;
        wave++; if (on) waveOn++;
        if (Math.abs(m.x - run.x) < 4) { near++; if (on) nearOn++; }
      }
      yaws.push(s.yaw); turnMost = Math.max(turnMost, Math.abs(s.yaw));
      if (yaws.length > 36) turnFast = Math.max(turnFast, Math.abs(s.yaw - yaws[yaws.length - 37]));
      standMost = Math.max(standMost, standShare(c, W, H));
    }
  }
  const tall = screen === "phone";
  ok(small > 0.2 && big < 0.4, `run, ${screen}: you are ${pc(small)} to ${pc(big)} of the height`);
  ok(low < (tall ? 0.905 : 0.885) && high > 0.25, `run, ${screen}: your boots ${pc(low)} down at most, your head never above ${pc(high)}`);
  ok(off / frames < 0.01, `run, ${screen}: you are at the edge of the picture in ${off} of ${frames} frames`);
  ok(ballOff === 0, `run, ${screen}: the ball is off the picture in ${ballOff} frames`);
  ok(lineBad === 0, `run, ${screen}: the line to reach is not ahead of you on the screen in ${lineBad} frames`);
  ok(nearOn / near > (tall ? 0.8 : 0.995), `run, ${screen}: the men coming at you (within 4 m of your line) on the screen ${pc(nearOn / near)}`);
  ok(standMost < (tall ? 0.3 : 0.35), `run, ${screen}: stand and sky ${pc(standMost)}`);
  ok(turnMost <= RUN_CAM.yawMax * RAD + 1e-6 && turnFast < 3 * RAD, `run, ${screen}: turned ${f1(turnMost / RAD)} degrees at most, ${f1(turnFast / RAD)} in any 0.6 s`);
  ok(leap < 6, `run, ${screen}: the camera's speed leaps by ${f1(leap)} m/s between two frames`);
  runStats.push(`${screen}: you ${pc(small)}-${pc(big)}, men near your line ${pc(nearOn / near)}, all in front ${pc(waveOn / wave)}, stand ${pc(standMost)}`);
}
// in from the chance and out to the next one is one move; a skill move alone never turns or shifts it sideways; slow motion changes nothing but the time
for (const kind of ["long_range", "midfield_pass"] as const) {
  const [c0, c1] = cleanServed(kind, 2), a = camChanceOf(c0), b = camChanceOf(c1), d = new GameDirector();
  const base = (ch: CamChance) => ({ W: ch.W, H: ch.H, dragPx: ch.dragPx, kind, foot: 1, finger: false, goal: null, keeper: ch.keeper, men: ch.men, ball: { x: ch.ball.x, y: ch.ball.y, z: 0, vx: 0, vy: 0, vz: 0, live: false } });
  let t = 0, last: BcCamera | null = null, lastV = 0, leap = 0, y = Math.min(48, a.ball.y + 6);
  const go = (i: DirectorIn) => {
    const c = camFromSpec(d.update(i)!, a.W, a.H);
    if (last) { const p = eye(last), q = eye(c), v = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * 60; leap = Math.max(leap, Math.abs(v - lastV)); lastV = v; }
    last = c; return c;
  };
  for (let k = 0; k < 90; k++) go({ ...base(a), t: t += 1 / 60, phase: "aim", cut: false });
  const runIn = (move: number, over = false): DirectorIn => ({ ...base(a), men: [{ sid: "you", team: "us", x: 34, y }], t: t += 1 / 60, phase: over ? "result" : "tdDribble", cut: false, run: { line: CLEAR_Y, rate: 1, move } });
  for (let k = 0; k < 200; k++) go(runIn(0));
  const yaw0 = d.now!.yaw;
  let side = 0;
  for (let k = 0; k < 90; k++) { y -= 6 / 60; go(runIn(k > 20 ? 1 : 0)); side = Math.max(side, Math.abs(d.now!.x - 34), Math.abs(d.now!.yaw - yaw0)); }
  ok(side < 0.02, `${kind}: a move on the spot (a roulette) shifts or turns the camera by ${side.toFixed(3)}`);
  for (let k = 0; k < 70; k++) go(runIn(1, true));
  // the next chance, where the run ended
  const next = { ...b, ball: { x: 34, y: Math.max(8, y - 4) } };
  for (let k = 0; k < 120; k++) go({ ...base(next), t: t += 1 / 60, phase: "aim", cut: k === 0 });
  ok(leap < 6, `${kind}: into a run and out of it, the camera's speed leaps by ${f1(leap)} m/s between two frames`);
  const s = solveGameCam({ ...next, kind }), now = d.now!;
  ok(Math.abs(now.fr - s.fr) < 0.004 && Math.abs(now.nx - s.nx) < 0.02, `${kind}: after a run it settles on the next chance's own camera`);
}

// ── a run: the men still to beat, nearest first (an arrow for one the picture does not show) ──
{
  const man = (sid: string, x: number, y: number, team = "them") => ({ sid, x, y, team });
  const got = closingMen({ x: 34, y: 30 }, [man("td0", 26, 20), man("td1", 34, 28), man("behind", 34, 33), man("far", 30, 10), man("tdm0", 36, 26, "us")]).map((m) => m.sid).join();
  ok(got === "td1,td0", `men closing on you: ${got}`);
}

// ── the 3D match uses it: one director, the stance clear of the lens, the edge arrows, men picked as they are seen ──
const src = fs.readFileSync(new URL("../../lib/star/style3d/engineView.ts", import.meta.url), "utf8");
for (const need of ["new GameDirector()", "camFromSpec(spec, W, H)", "clearStance(bl, st0,", "edgeMark(camNow, size.w, size.h - topBar, m)", "closingMen(at, f.figures)", "pickMan(men, cx - r.left, cy - r.top, PICK_PX)", "grassToward("]) ok(src.includes(need), `engineView.ts: ${need}`);
ok(DIRECTOR.fingerS <= 0.1, "a finger stops the camera at once");
ok(shotTarget("corner", null, { x: 0, y: 0 }).y === 11 && passMen({ kind: "penalty", ball: { x: 34, y: 11 }, men: [] }).length === 0, "helpers");

const phone = all.filter((a) => a.phone);
console.log(`gameCam: ${n} checks over ${all.length} served chances (${phone.length} on a phone); the man to find on the screen ${target.on}/${target.of}, team-mates ahead ${ahead.on}/${ahead.of}; taps ${hits}/${taps} (${covered} behind another man); aim line off by ${worst.toFixed(2)} degrees; ${frames} director frames, biggest speed step ${f1(jump)} m/s; ${bad} failed`);
console.log(`  a cross to you: ${airStats.join("; ")}`);
console.log(`  the run view: ${runStats.join("; ")}`);
if (bad) process.exit(1);
