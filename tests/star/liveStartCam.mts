/**
 * THE LIVE START (Harry, 31 Dec 2026: "the animations look all over the place, from the live start to the play"). Real chances
 * with their real build-ups, played through the match camera (gameCam.ts planLead, playCam.ts) a frame at a time: the build-up,
 * then the run with the ball or the aim, then the strike.
 *  1. the ball and the man who has it are inside the picture on every frame, and so are you from the moment the
 *     pass to you is hit (a header or a volley you see from your own eyes from then: there, as the ball reaches you);
 *     a second into a run with the ball both posts are in the picture and stay there, wherever it goes (the goal you aim at);
 *     The goal (near post and keeper) is in from 1.5 s before the ball reaches you, and never goes out and comes back;
 *  2. one move: no jerk in the build-up, none when the play is handed to you, none when you strike it.
 * Before: the ball was out on 7% of frames, and the camera jumped 5 to 8 m at the hand-over and at the strike of a run.
 *
 * Run with:  npx tsx tests/star/liveStartCam.mts [390x780] [starts of each sort]
 */
import { GameDirector, STADIUM_GROUND, camFromSpec, pullBack } from "../../lib/star/style3d/gameCam";
import { wideFromSide, MATCH2D, keepDragRoom, SET_PIECE_CAM } from "../../lib/star/style3d/match2dCam";
import { ZOOM_HOME } from "../../lib/star/style3d/camZoom";
import { CarryCam, CamJoint, carryStart, keepIn } from "../../lib/star/style3d/playCam";
import { servedChances } from "../../lib/star/fhr/servedChances";
import { fhrBuildUpFor, fhrWantsBuildUp } from "../../lib/star/fhr/buildUp";
import { leadInCamera, leadInEntities, leadTrack } from "../../lib/star/leadIn";
import { leadWithBall } from "../../lib/star/style3d/ballTypes";
import { frameForNewView } from "../../lib/star/matchView";
import { tiltFor } from "../../lib/star/cameraTilt";
import { newCarry, stepCarry, carryMates, fillTeams } from "../../lib/star/carry";
import { mulberry32 } from "../../lib/star/season";
import { bcPose, bcProject } from "../../lib/star/style3d/broadcastCam";
import { setVisitSalt } from "../../lib/star/chanceMaker";
const [W, H] = (process.argv[2] ?? "390x780").split("x").map(Number), EACH = +(process.argv[3] ?? 8);
const RAD = Math.PI / 180;
class NewCam {
  director = new GameDirector(); carry = new CarryCam(); joint = new CamJoint(); aimBall: any = null; t = -1;
  step(f: any, W: number, H: number, cut: boolean) {
    const { viewport, facing, tilt, W: W2, H: H2 } = f.cam, fr2 = { viewport, facing, tilt, W: W2, H: H2 };
    const dragPx = SET_PIECE_CAM.dragRoomW * W2, S = { ...SET_PIECE_CAM, dragRoomW: dragPx / W }, d = this.director, dt = this.t < 0 ? 0 : f.t - this.t; this.t = f.t;
    const zoom = f.run ? 0 : ZOOM_HOME, lead = f.leadIn, you = f.figures.find((g: any) => g.sid === "you");
    const spots = (at: any) => f.figures.map((g: any) => ({ sid: g.sid, team: g.team, x: at?.[g.sid]?.x ?? g.x, y: at?.[g.sid]?.y ?? g.y }));
    let spec;
    if (f.run?.carry) { d.tick(f.t); spec = this.carry.update({ t: f.t, W, H, you, ball: f.ball, rate: f.run.rate, running: f.phase === "tdDribble" }, d.now, d.pace); d.hold(spec, dt); }
    else { this.carry.stop(); spec = d.update({ t: f.t, phase: f.phase, kind: f.kind, W, H, dragPx, ground: STADIUM_GROUND, ball: f.ball, grabAt: null, men: spots(null), keeper: f.keeper, foot: 1,
      lead: lead ? { lock: lead.lock, ball: lead.ball, men: spots(lead.at), keeper: lead.keeper, t: lead.t, track: lead.track, runEnd: lead.runs ? () => carryStart(lead.track.youAt(lead.track.durS)!, lead.ball, W, H) : undefined } : null, air: f.air ?? null, finger: false, goal: f.goalSide, cut, run: null } as any)!; }
    const def = camFromSpec(spec, W, H);
    if (f.ball && (f.phase === "aim" || f.run?.carry)) this.aimBall = lead ? { ...lead.ball } : { x: f.ball.x, y: f.ball.y };
    const far = zoom > 0 ? wideFromSide(fr2 as any, { ax: def.ax, az: def.az, elevDeg: MATCH2D.prefElev, fov: 32 }, MATCH2D, { W, H }) : def;
    const fl = f.phase === "flight" || f.phase === "result";
    const cz = zoom > 0 ? pullBack(fl ? d.play ?? d.now! : d.now!, far, zoom, W, H, STADIUM_GROUND, fl, f.phase === "flight" ? f.ball : null) : def;
    const c0 = { ...cz, elev: cz.elevDeg * RAD };
    let c = this.aimBall && zoom !== 0 && !lead ? keepDragRoom(c0, this.aimBall, W, H, S) : c0;
    c = this.joint.step(c, f.t, cut);
    if ((lead || f.run?.carry) && f.ball) { const h = lead ? lead.track.holderAt(lead.t) : you; c = keepIn(c, W, H, [{ x: f.ball.x, y: f.ball.y, z: Math.max(0.1, f.ball.z) }, ...(h ? [{ ...h, z: 0 }, { ...h, z: 1.8 }] : [])]); }
    return c;
  }
}
setVisitSalt(0);
const all = servedChances({ count: 300, seed: 29 }).filter((c) => fhrWantsBuildUp(c.sc.kind, c.moment) );
import { airCrossClock } from "../../lib/star/airLive";
import { AIR } from "../../lib/star/style3d/airCam";
const A = all.filter((c) => ["long_range", "through_ball"].includes(c.sc.kind) && (c.sc.facing ?? "up") === "up" && c.sc.ball.y >= 23).slice(0, EACH).map((c, i) => ({ c, run: true, i }));
const pick = (list: typeof all, per: number) => { const n = new Map<string, number>(), out: { c: (typeof all)[number]; run: boolean; i: number }[] = []; for (const c of list) { const k = n.get(c.sc.kind) ?? 0; if (k < per && out.length < EACH) { n.set(c.sc.kind, k + 1); out.push({ c, run: false, i: out.length }); } } return out; };
const air = ["header", "volley"], B = pick(all.filter((c) => !air.includes(c.sc.kind)), Math.ceil(EACH / 8)), C = pick(all.filter((c) => air.includes(c.sc.kind)), Math.ceil(EACH / 2));
const DT = 1 / 30, tot: any = {};
for (const { c, run, i } of [...A, ...B, ...C]) {
  const sc = JSON.parse(JSON.stringify(c.sc)); let had = { defenders: 99, mates: 99 };
  if (run) had = fillTeams(sc, mulberry32(700 + i));
  let L: any = fhrBuildUpFor(sc, c.moment); if (L.offside) continue;
  L = leadWithBall(L, sc, leadInEntities(sc).map((e) => e.key));
  const ents = leadInEntities(sc), ends = ents.map((e) => e.get());
  const facing = sc.facing ?? "up", tiltDeg = facing !== "up" || sc.kind === "byline_cross" ? 0 : 20, vp = frameForNewView(sc, 704 / 372, false, tiltDeg), lc = leadInCamera(L, ents.map((e) => e.key));
  const sid = (k: string) => k === "run" ? "run0" : k.startsWith("sec") ? `run${+k.slice(3) + 1}` : k;
  const at: any = {}; ents.forEach((e, j) => { if (e.key !== "keeper") at[sid(e.key)] = { ...ends[j] }; });
  const track = leadTrack(L, ents.map((e) => e.key)); const cam: any = new NewCam(), rows: any[] = [];
  let prev: any = null, t = 10, carry: any = null;
  const men = () => ents.filter((e) => e.key !== "keeper").map((e) => ({ sid: sid(e.key), team: e.side === "opp" ? "them" : "us", ...e.get() }));
  const go = (f: any, stage: string, cut = false, extra: any[] = []) => {
    f = { t, kind: sc.kind, keeper: { ...sc.keeper }, goalSide: null, leadIn: null, run: null, figures: [...men(), ...extra], cam: { viewport: vp, facing, tilt: tiltFor(tiltDeg, 372, 704), W: 372, H: 704 }, ...f };
    const k = cam.step(f, W, H, cut), p = bcPose(k), q = bcProject(k, W, H, { x: f.ball.x, y: f.ball.y, z: Math.max(0.11, f.ball.z) });
    const see = (m: any) => [0, 1.8].map((z) => bcProject(k, W, H, { x: m.x, y: m.y, z })).every((r) => r.depth > 1 && Math.abs(r.nx) < 1 && r.fr > 0 && r.fr < 1);
    const us = f.figures.filter((g: any) => g.team === "us").map((g: any) => ({ g, d: Math.hypot(g.x - f.ball.x, g.y - f.ball.y) })).sort((a: any, b: any) => a.d - b.d)[0];
    const you = f.figures.find((g: any) => g.sid === "you");
    const yp = bcProject(k, W, H, { x: you.x, y: you.y, z: 0 }), y2 = bcProject(k, W, H, { x: you.x, y: you.y, z: 1.8 });
    const near = [{ x: 34 + (sc.ball.x < 34 ? -3.66 : 3.66), y: 0 }, f.leadIn?.keeper ?? f.keeper].every((m: any) => { const g = bcProject(k, W, H, { ...m, z: 0 }); return g.depth > 1 && Math.abs(g.nx) < 1 && g.fr > 0; });
    const r: any = { stage, near, goal: [-3.66, 3.66].every((x) => { const g = bcProject(k, W, H, { x: 34 + x, y: 0, z: 0 }); return g.depth > 1 && Math.abs(g.nx) < 1 && g.fr > 0; }), t: t - 10, ball: q.depth > 1 && Math.abs(q.nx) < 1 && q.fr > 0 && q.fr < 1, bx: q.nx, bf: q.fr, held: us && us.d < 1.7 ? see(us.g) : null, you: see(you), share: yp.fr - y2.fr, yf: yp.fr, pos: p.pos, yaw: Math.atan2(k.ax, k.az) * 57.3, el: k.elevDeg, fov: k.fov };
    if (prev) { r.slide = Math.hypot(...p.pos.map((v: number, j: number) => v - prev.pos[j])); let d = r.yaw - prev.yaw; d = ((d + 540) % 360) - 180; r.turn = Math.abs(d) + Math.abs(r.el - prev.el); r.vel = p.pos.map((v: number, j: number) => v - prev.pos[j]); r.dyaw = d; r.dfov = Math.abs(r.fov - prev.fov); r.jerk = prev.vel ? Math.hypot(...r.vel.map((v: number, j: number) => v - prev.vel[j])) : 0; r.dbx = Math.hypot((r.bx - prev.bx) / 2 * W, (r.bf - prev.bf) * H); }
    prev = r; rows.push(r); t += DT;
  };
  const n = Math.ceil(L.durS / DT);
  let vYou = { x: 0, y: -4 };
  for (let j = 0; j < n; j++) {
    const s = j * DT; ents.forEach((e, m) => e.set(L.posAt(e.key, s) ?? ends[m]));
    const extra: any[] = []; for (let m = 0; m < (L.extraMates ?? 0); m++) { const p = L.posAt(`extra${m}`, s); if (p) extra.push({ sid: `ex${m}`, team: "us", ...p }); }
    const b = L.ballAt(s), b2 = L.ballAt(Math.min(L.durS, s + 0.02));
    const ck = airCrossClock(L), aat = (u: number) => L.ballAt(ck.t0 + u), lt = aat(Math.max(0, ck.D - AIR.lateS)), cross = air.includes(sc.kind) && s - ck.t0 >= -AIR.beforeS ? { t: s - ck.t0, D: ck.D, spot: { ...c.sc.ball }, from: { x: aat(0).x, y: aat(0).y }, late: { x: lt.x, y: lt.y, z: lt.z } } : null;
    go({ air: cross, phase: "aim", ball: { ...b, vx: (b2.x - b.x) / 0.02, vy: (b2.y - b.y) / 0.02, vz: 0, live: false }, cam: { viewport: lc.at(s, vp), facing, tilt: tiltFor(tiltDeg, 372, 704), W: 372, H: 704 },
      leadIn: { lock: lc.lockAt(s, vp), ball: { ...c.sc.ball }, keeper: { ...ends[1] }, at, t: s, track, runs: run } }, "lead", j === 0, extra);
    const y0 = L.posAt("you", Math.max(0, L.durS - 0.1)), y1 = L.posAt("you", L.durS - 0.001); if (y0 && y1) vYou = { x: (y1.x - y0.x) / 0.1, y: (y1.y - y0.y) / 0.1 };
  }
  ents.forEach((e, m) => e.set(ends[m])); sc.ball.x = c.sc.ball.x; sc.ball.y = c.sc.ball.y;
  if (run) {
    carry = newCarry({ you: sc.player, ball: sc.ball, v: vYou, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique: 60, pace: 60, opp: 0.5 * 100 }, rng: mulberry32(i + 5) });
    for (let j = 0; j < 40 && !carry.end; j++) { stepCarry(carry, DT); go({ phase: "tdDribble", ball: { ...sc.ball, z: 0.11, vx: 0, vy: 0, vz: 0, live: false }, run: { line: { y: 0 }, rate: carry.rate, carry: true, bare: true } }, "play"); }
  } else for (let j = 0; j < 30; j++) go({ phase: "aim", ball: { ...sc.ball, z: 0.11, vx: 0, vy: 0, vz: 0, live: false } }, "play");
  const b = { ...sc.ball }, dx = 34 - b.x, l = Math.hypot(dx, b.y), v = 24;
  for (let j = 0; j < 24 && b.y > 0.5; j++) { b.x += dx / l * v * DT; b.y -= b.y > 0 ? (sc.ball.y / l) * v * DT : 0; go({ phase: "flight", ball: { ...b, z: 0.4 + j * 0.03, vx: dx / l * v, vy: -sc.ball.y / l * v, vz: 0, live: true } }, "shot"); }
  const lead = rows.filter((r) => r.stage === "lead"), pl = rows.filter((r) => r.stage === "play"), sh = rows.filter((r) => r.stage === "shot");
  const max = (a: any[], k: string) => Math.max(0, ...a.map((r) => r[k] ?? 0));
  // the goal you are going for: the near post and the keeper, from 1.5 s before the ball reaches you and through your first second with it
  const win = [...lead.filter((r) => r.t > Math.max(0, (track.gets ?? L.durS) - 1.5)), ...pl.slice(0, 30)], first = win.findIndex((r) => r.near);
  const R = { run, nearOut: win.filter((r) => !r.near).length, nearLate: first < 0 ? 0 : first, outIn: first < 0 ? 0 : win.slice(first).filter((r) => !r.near).length, never: first < 0 ? 1 : 0, win: win.length, ends: pl[29]?.near, goalOut: run ? pl.slice(30).filter((r) => !r.goal).length : 0, kind: sc.kind, n: lead.length, ballOut: lead.filter((r) => !r.ball).length, holdOut: lead.filter((r) => r.held === false).length, held: lead.filter((r) => r.held !== null).length, youWay: lead.filter((r) => r.t > track.lastPass && !r.you).length, youAtEnd: lead.slice(-20).filter((r) => !r.you).length,
    turn: max(lead, "turn"), slide: max(lead, "slide"), jerk: max(lead.slice(2), "jerk"), hJump: Math.max(...pl.slice(0, 2).map((r) => r.jerk)), hTurn: max(pl.slice(0, 2), "turn"), hFov: max(pl.slice(0, 2), "dfov"), hPx: max(pl.slice(0,1), "dbx"), sJump: Math.max(...sh.slice(0, 2).map((r) => r.jerk)), sTurn: max(sh.slice(0, 2), "turn"), sSlide: max(sh, "slide"), playOut: pl.filter((r) => !r.ball || !r.you).length, shotOut: sh.filter((r) => !r.ball).length, share0: lead[0].share, minShare: Math.min(...lead.map((r) => r.share)), endShare: pl[pl.length - 1].share };
  if (process.env.EACH) console.log(R.run ? "run" : "-", R.kind, `near out ${R.nearOut}/${R.win} late ${R.nearLate} outIn ${R.outIn} never ${R.never} | you out ${R.youWay} ball ${R.ballOut} hold ${R.holdOut} | turn ${R.turn.toFixed(2)} slide ${R.slide.toFixed(2)} jerk ${R.jerk.toFixed(2)} hand ${R.hJump.toFixed(2)} minShare ${R.minShare.toFixed(3)}`);
  const k = run ? "run" : air.includes(sc.kind) ? "air" : "stand"; (tot[k] ??= []).push(R);
}
let bad = 0; const ok = (c: boolean, m: string) => { if (!c) { bad++; console.log("FAIL", m); } };
for (const [k, a] of Object.entries<any[]>(tot)) {
  const s = (q: string) => a.reduce((x, r) => x + r[q], 0), m = (q: string) => Math.max(...a.map((r) => r[q]));
  console.log(`${k}: ${a.length} starts, ${s("n")} frames | ball out ${s("ballOut")}, holder out ${s("holdOut")} | a frame: turn ${m("turn").toFixed(2)} deg, slide ${m("slide").toFixed(2)} m, jerk ${m("jerk").toFixed(2)} m | hand-over jolt ${m("hJump").toFixed(2)} m | strike jolt ${m("sJump").toFixed(2)} m`);
  ok(a.length > 0, `${k}: no starts`);
  ok(s("ballOut") === 0, `${k}: the ball leaves the picture in a build-up`); ok(s("holdOut") === 0, `${k}: the man on the ball leaves the picture`); ok(s("playOut") === 0 && s("shotOut") === 0, `${k}: the ball or you leave the picture once it is yours`);
  ok(k === "air" || s("youWay") === 0, `${k}: you are out of the picture while the pass to you is on its way (${s("youWay")} frames)`);
  ok(s("goalOut") === 0, `${k}: a second into your run a post is out of the picture (${s("goalOut")} frames): nothing to aim at`);
  ok(k !== "run" || s("nearOut") === 0, `${k}: the near post or the keeper is out of the picture as the ball comes to you (${s("nearOut")} frames)`);
  ok(k !== "stand" || a.filter((r) => r.ends && (r.outIn || r.never)).length === 0, `${k}: the goal goes out of the picture and comes back as the ball comes to you`);
  ok(a.filter((r) => r.youAtEnd > 6).length === 0, `${k}: you are not in the picture as the ball reaches you`);
  ok(m("turn") < 2.6, `${k}: turn ${m("turn")}`); ok(m("slide") < 2.4, `${k}: slide ${m("slide")}`); ok(m("jerk") < 0.35, `${k}: jerk ${m("jerk")}`); ok(m("hJump") < 0.25, `${k}: hand-over ${m("hJump")}`); ok(m("sJump") < 0.25, `${k}: strike ${m("sJump")}`);
}
console.log(bad ? `${bad} failed` : "liveStartCam: all ok"); if (bad) process.exit(1);
