/**
 * LIVE MATCH: THE GAME ITSELF. One fixed step at a time: people think, people
 * move, the ball moves, whoever can play it plays it, and the laws of the
 * game (out, goals, offside, fouls, cards, half time) are applied.
 */
import {
  BALL_R, BOX_D, BOX_HALF, CX, L, PEN_Y, POST1, POST2, ROLES, STEP, U, V, W, Xof, Yof, angDiff, clamp, dirY, emit, gauss, goalY, hyp, k01, lerp,
  openXg, other, rand, reachTime, speedOf, top,
  type Ctl, type Man, type Restart, type RestartKind, type Role, type Side, type Skills, type State, type TeamStats, type Way,
} from "./base";
import { lookAhead, newBall, moveBall, type BallHit, type PathPt } from "./ball";
import { clear, dribbleTouch, firstTouch, ground, laneMargin, markOffside, nearest, pass, passTime, pickKind, pressure, shoot } from "./kicks";
import { goesUp, hold, keeperStep, newGk } from "./keeper";
import { AT, AWAY, MOVE, PUSH, apart, begin as beginMove, follow, guide, knock, newFeet, regained, settleFeet, stride, type Trick } from "./feet";
import { flip, having, played } from "./two";
import { aiShoot, duel, makePlan, meet, passOption, shape, shotValue, think, trick } from "./ai";

export interface PlayerIn { name: string; num: number; sk: Skills; tall?: number; build?: number }
export interface TeamIn { players: PlayerIn[] /* eleven, in ROLES order */ }
export interface MatchIn { seed: number; teams: [TeamIn, TeamIn]; /** Which of your eleven is you. */ you: Role; rain?: number; wear?: number; level?: number; /** How much the game helps you, 0..1. */ help?: number; /** Seconds of play that make a match (about 1000). */ playSeconds?: number; way?: Way; edge?: number; perks?: string[]; /** Your rival's name, when he is playing. */ nemesis?: string; /** A cup tie. */ knock?: boolean; /** You come on at 60 minutes, with the score like this. */ bench?: [number, number]; /** Somebody is playing one of the other eleven too. */ pal?: Role }

const zero = (): TeamStats => ({ shots: 0, on: 0, goals: 0, passes: 0, passOk: 0, corners: 0, fouls: 0, poss: 0, xg: 0, saves: 0, tackles: 0, offsides: 0 });
const plan = () => ({ chase: -1, chase2: -1, cover: -1, line: 52, press: 0, marks: [] as number[], hasBall: false });

export function newMatch(o: MatchIn): State {
  const men: Man[] = [];
  for (const t of [0, 1] as Side[]) ROLES.forEach((role, i) => {
    const p = o.teams[t].players[i], u = role === "GK" ? 2 : 30;
    men.push({
      id: men.length, team: t, role, slot: i, name: p.name, num: p.num, you: t === 0 && role === o.you, keeper: role === "GK", off: false,
      tall: p.tall ?? 1.82, build: p.build ?? 1, x: Xof(t, 34), y: Yof(t, u), vx: 0, vy: 0, face: t === 0 ? -Math.PI / 2 : Math.PI / 2,
      sk: { ...p.sk }, energy: 1, cool: 0, stun: 0, act: "none", actT: 9, tx: 34, ty: Yof(t, u), sp: 0, lx: 34, ly: 52, look: true, think: 0, run: null, runCool: 1 + i * 0.2,
      mark: -1, tackleAt: 0, yellow: false, gk: role === "GK" ? newGk() : null, burst: 0, shield: false,
    });
  });
  const you = men.find((m) => m.you)!.id;
  // your rival: the best defender on the side of the pitch you play
  const right = o.you === "RW", left = o.you === "LW";
  const rival = men.filter((m) => m.team === 1 && (left ? m.role === "RB" : right ? m.role === "LB" : m.role === "LCB" || m.role === "RCB")).sort((a, b) => b.sk.def - a.sk.def)[0];
  if (o.nemesis) { rival.name = o.nemesis; rival.sk.def = Math.min(97, rival.sk.def + 7); rival.sk.phys = Math.min(97, rival.sk.phys + 5); rival.sk.pace = Math.min(95, rival.sk.pace + 5); }
  const S: State = {
    seed: o.seed, r: o.seed | 0, t: 0, clock: 0, half: 1, added: 0, over: false, rate: 5400 / (o.playSeconds ?? 1000), score: [0, 0], men, ball: newBall(),
    owner: -1, last: -1, lastTeam: 0, prevToucher: -1, ownT: 0, pass: null, shot: null, shotSeq: 0, offs: [], phase: "play", phaseT: 0, restart: null, kickTeam: 0,
    human: false, you, ctl: { mx: 0, my: 0, sprint: false, shield: false }, queued: null, call: null, dummy: 0, adv: null,
    habits: { left: 0, right: 0, skill: 0, fake: 0, shotL: 0, shotR: 0, penL: 0, penR: 0, penC: 0, early: 0 }, feet: newFeet(), rival: rival.id, rivalDuels: [0, 0], momentum: 0, rain: o.rain ?? 0, wear: o.wear ?? 0,
    ev: [], stats: [zero(), zero()], me: { goals: 0, assists: 0, shots: 0, on: 0, passes: 0, passOk: 0, beaten: 0, lost: 0, tackles: 0, xg: 0, keyPasses: 0, duelsWon: 0, duelsLost: 0, touches: 0, dist: 0, top: 0 },
    plan: [plan(), plan()], planT: 0, scorer: -1, assist: -1, lastPasser: -1, practice: false, level: o.level ?? 1, help: o.help ?? 0.6, lunge: null, lungeOk: 0, slide: null, lastMinute: false, quiet: 0, way: o.way, edge: o.edge, perks: o.perks, knock: o.knock,
  };
  if (o.pal) {
    const p = men.find((m) => m.team === 1 && m.role === o.pal)!, his = men.filter((m) => m.team === 0 && (o.pal === "LW" ? m.role === "RB" : o.pal === "RW" ? m.role === "LB" : m.role === "LCB" || m.role === "RCB")).sort((a, b) => b.sk.def - a.sk.def)[0];
    S.first = 0; S.human = true; S.pal = { you: p.id, human: true, ctl: { mx: 0, my: 0, sprint: false, shield: false }, queued: null, call: null, dummy: 0, lunge: null, lungeOk: 0, slide: null, seen: 0, still: 0, straight: 0, wayA: undefined, habits: { ...S.habits }, feet: newFeet(), me: { ...S.me }, rival: his.id, rivalDuels: [0, 0], help: S.help };
  }
  if (o.bench) { S.half = 2; S.clock = 3600; S.score = [...o.bench]; for (const m of men) if (!m.you) m.energy = 0.82; }
  restart(S, "kickoff", 0, CX, L / 2, true);
  return S;
}

/** Copy the whole match, so a moment can be tried again. */
export const cloneState = (S: State): State => (typeof structuredClone === "function" ? structuredClone(S) : JSON.parse(JSON.stringify(S)));

const paths = new WeakMap<State, { t: number; p: PathPt[] }>();
/** Where the ball is going (worked out again ten times a second, or when it is played). */
export function pathOf(S: State): PathPt[] {
  const c = paths.get(S); if (c && S.t - c.t < 0.1 && S.t >= c.t) return c.p;
  const p = lookAhead(S.ball, ground(S), 3, S.t); paths.set(S, { t: S.t, p }); return p;
}
export const repath = (S: State) => { paths.delete(S); };
/** Turn the match round (two.ts), and what we know about the ball's way with it. */
export function turn(S: State) { flip(S); const c = paths.get(S); if (c) paths.set(S, { t: c.t, p: c.p.map((q) => ({ ...q, x: W - q.x, y: L - q.y })) }); }
/** Do this as your friend. */
export function asPal<T>(S: State, f: () => T): T { turn(S); const v = f(); turn(S); return v; }
const meOf = (S: State, m: Man) => (m.you ? S.me : S.pal?.you === m.id ? S.pal.me : null);

export function step(S: State, dt = STEP) {
  S.t += dt; S.phaseT += dt;
  if (S.phase === "end") return;
  if (S.phase === "play" || S.phase === "dead") tick(S, dt);
  if (S.phase === "goal" && S.golden && S.phaseT > (S.pal ? 8 : 6.5)) { S.phase = "end"; S.phaseT = 0; S.over = true; emit(S, "full"); return; }
  if (S.phase === "goal" && S.phaseT > (S.pal ? 8 : 6.5)) restart(S, "kickoff", S.kickTeam, CX, L / 2);
  if (S.phase === "break" && S.phaseT > 2.5) { S.half = 2; S.clock = 2700; S.added = 0; for (const m of S.men) m.energy = Math.min(1, m.energy + 0.12); restart(S, "kickoff", other(S.first ?? 0), CX, L / 2, true); }
  // two of you: it is always worked out from the side of whoever has the ball, so it is the same for both
  const round = !!S.pal && having(S) === 1; if (round) turn(S); live(S, dt); if (round) turn(S);
}

/** One step of people and ball. */
function live(S: State, dt: number) {
  const b = S.ball, seq = S.shotSeq, passT = S.pass?.t;
  if (S.t - S.planT > 0.1) { S.planT = S.t; makePlan(S, pathOf(S)); }
  if (S.phase === "dead") dead(S, dt);

  // people
  const path = pathOf(S);
  for (const m of S.men) {
    if (m.off) continue;
    m.actT += dt; m.cool = Math.max(0, m.cool - dt); m.stun = Math.max(0, m.stun - dt); m.burst = Math.max(0, m.burst - dt); m.runCool = Math.max(0, m.runCool - dt);
    if (m.keeper && (S.phase === "play" || S.restart?.kind === "penalty") && !(S.restart && S.restart.taker === m.id)) { keeperStep(S, m, dt); tire(S, m, dt); continue; }
    const his = m.you && S.human ? thumbs(S, m, dt) : S.pal?.you === m.id ? asPal(S, () => thumbs(S, m, dt)) : "no";
    if (his === "ran") continue;
    if (his === "wait") { /* over the ball, waiting for you */ } else if (S.phase === "play") { m.think -= dt; if (m.think <= 0) { const near = hyp(m.x - b.x, m.y - b.y); m.think = (near < 14 ? 0.1 : near < 30 ? 0.2 : 0.34) + rand(S) * 0.05; think(S, m, path); } }
    else if (S.phase === "goal") party(S, m);
    move(S, m, dt); tire(S, m, dt);
  }
  bodies(S, dt);

  // the ball
  if (S.phase === "dead") { if (S.restart?.ready || S.phaseT > 0.7) { if (S.restart) settle(S); } else roll(S, dt); }
  else {
    const o = S.owner >= 0 ? S.men[S.owner] : null;
    if (o?.keeper && o.gk!.mode === "hold") held(S, o);
    else {
      if (o && o.you && S.human && S.phase === "play") carryYou(S, o, dt);
      else { if (o) carry(S, o, dt); roll(S, dt); }
      if (S.phase === "play") { if (S.owner < 0) loose(S); else challenge(S); }
    }
  }
  if (S.shotSeq !== seq || S.pass?.t !== passT) repath(S);
  if (S.phase === "play") laws(S);
  mind(S, dt); if (S.pal) asPal(S, () => mind(S, dt));
}

/** Your man for one step: run by your thumbs, waiting over a dead ball, or (after a goal against you) like the rest. */
function thumbs(S: State, m: Man, dt: number): "ran" | "wait" | "no" {
  const b = S.ball; if (S.phase === "goal" && S.kickTeam !== 1) return "no"; if (S.phase !== "play" && S.restart?.taker === m.id && S.restart.ready) return "wait";
  // hands off the controls and nothing coming your way: he finds himself a good place
  const idle = (S.ctl.idle ?? 0) > 1.1 && !S.practice && S.phase === "play" && S.owner !== m.id && !S.ctl.press && !S.slide && !(S.owner < 0 && (S.pass?.to === m.id || hyp(b.x - m.x, b.y - m.y) < 6));
  if (idle) { m.think -= dt; if (m.think <= 0) { m.think = 0.2; think(S, m, pathOf(S)); } move(S, m, dt); } else { m.run = null; steer(S, m, S.ctl, dt); } tire(S, m, dt); return "ran";
}
/** Everything that is counted for you alone. */
function mind(S: State, dt: number) {
  if (S.queued && S.t - S.queued.at > 1.5) S.queued = null;
  if ((S.still ?? 0) > 1.4) S.lungeOk = Math.min(S.lungeOk, S.t + 0.5); // stand about and they come again, and again
  { // flat out in a straight line with it: they see it coming, and stop holding off
    const y = S.men[S.you], sp = speedOf(y), a = Math.atan2(y.vy, y.vx); if (S.owner !== S.you || !S.human || S.practice || S.lesson || sp < 6 || Math.abs(angDiff(S.wayA ?? a, a)) > 0.4) { S.straight = 0; S.wayA = a; }
    else { S.straight = (S.straight ?? 0) + dt; if (S.straight > 0.35) S.lungeOk -= dt * (S.straight > 1 ? 5 : 2.6); }
  }
  if (S.lunge && (S.owner !== S.you || S.phase !== "play")) S.lunge = null;
  if (S.slide) sliding(S);
  if (S.adv && S.t > S.adv.until) answerFoul(S, false);
  if (S.call && S.t > S.call.until) S.call = null; if (S.owner === S.you || S.phase !== "play") S.seen = S.t; S.still = S.owner === S.you && S.phase === "play" && speedOf(S.men[S.you]) < 1.6 ? (S.still ?? 0) + dt : Math.max(0, (S.still ?? 0) - dt * 3);
}

function tick(S: State, dt: number) {
  if (S.practice) return;
  S.clock += dt * S.rate; S.quiet += dt;
  if (S.owner >= 0) S.stats[S.men[S.owner].team].poss += dt;
  S.momentum *= Math.exp(-dt / 90);
  const end = S.half === 1 ? 2700 : S.golden ? 7200 : 5400;
  if (!S.added && S.clock > end - 60) S.added = (S.half === 1 ? 60 : 150) + Math.floor(rand(S) * 3) * 60;
  S.lastMinute = S.half === 2 && S.clock > end + S.added - 200;
  if (S.clock > end + S.added) {
    // never blown up in the middle of an attack
    const u = Math.min(S.ball.y, L - S.ball.y); if ((u > 32 || S.phase === "dead" && S.restart?.kind !== "penalty" && S.restart?.kind !== "corner" || S.clock > end + S.added + 220) && !S.shot) {
      S.lunge = null; S.slide = null; if (S.half === 1) { S.phase = "break"; S.phaseT = 0; S.restart = null; S.owner = -1; emit(S, "half"); }
      else if (S.knock && !S.golden && S.score[0] === S.score[1]) { S.golden = true; S.clock = 5400; S.added = 0; S.lastMinute = false; for (const m of S.men) m.energy = Math.min(1, m.energy + 0.15); emit(S, "info", { s: "golden" }); restart(S, "kickoff", rand(S) < 0.5 ? 0 : 1, CX, L / 2, true); }
      else {
        if (S.golden) S.pens = rand(S) < (S.pal ? 0.5 : 0.42 + S.help * 0.16) ? 0 : 1;
        S.phase = "end"; S.phaseT = 0; S.over = true; emit(S, "full"); }
    }
  }
}
function tire(S: State, m: Man, dt: number) {
  const s = speedOf(m); if (!S.practice) m.energy = Math.max(0.3, m.energy - dt * S.rate * (0.00003 + 0.00026 * (s / 8.5) ** 2) * (1.35 - k01(m.sk.phys) * 0.6) * (m.you ? S.perks?.includes("engine") ? 0.22 : 0.6 : 1));
  if (m.you) { S.me.dist += s * dt; S.me.top = Math.max(S.me.top, s); }
}

// ─────────────────────────────── moving ───────────────────────────────

/** Push his speed towards a wanted one: quick from standing, wide round a corner at full tilt. */
export function push(m: Man, wx: number, wy: number, dt: number) {
  const s = speedOf(m), w = hyp(wx, wy), dx = wx - m.vx, dy = wy - m.vy, d = hyp(dx, dy); if (d < 1e-6) return;
  const quick = 0.8 + k01(m.sk.pace) * 0.35;
  const a = (w < s - 0.2 ? 11.5 : lerp(12, 5.6, clamp(s / 8.8, 0, 1)) * quick) * (m.burst > 0 ? 1.6 : 1) * (m.stun > 0 ? 0.35 : 1);
  const k = Math.min(1, a * dt / d); m.vx += dx * k; m.vy += dy * k;
}
function move(S: State, m: Man, dt: number) {
  if (m.stun > 0) { push(m, 0, 0, dt); m.x += m.vx * dt; m.y += m.vy * dt; return; }
  const dx = m.tx - m.x, dy = m.ty - m.y, d = hyp(dx, dy), onBall = S.owner === m.id;
  // run a long way in a straight line with it and whoever is chasing you gains, as he would: he hasn't got a ball to look after
  const gain = m.team === 1 && S.owner === S.you && (S.straight ?? 0) > 0.5 && !m.keeper && (S.plan[1].chase === m.id || S.plan[1].chase2 === m.id) ? 1.05 + 0.05 * clamp((S.straight ?? 0) - 0.5, 0, 1) : 1;
  let s = Math.min(gain > 1 && m.sp > top(m) * 0.9 ? top(m) * gain : m.sp, top(m) * (onBall ? 0.89 + k01(m.sk.drib) * 0.07 : gain)); s = Math.min(s, Math.sqrt(2 * 7.5 * d), d * 5); if (d < 0.12) s = 0;
  if (m.shield) s = Math.min(s, 1.6);
  push(m, d > 1e-6 ? dx / d * s : 0, d > 1e-6 ? dy / d * s : 0, dt);
  m.x += m.vx * dt; m.y += m.vy * dt; turnTo(m, m.look && !onBall, dt);
}
function turnTo(m: Man, look: boolean, dt: number) {
  const s = speedOf(m); let a = m.face;
  if (look && s < 4.8) a = Math.atan2(m.ly - m.y, m.lx - m.x); else if (s > 0.6) a = Math.atan2(m.vy, m.vx); else if (m.look) a = Math.atan2(m.ly - m.y, m.lx - m.x); else return;
  const r = s > 5 ? 7 : 10; m.face += clamp(angDiff(m.face, a), -r * dt, r * dt);
}
/** You. The stick's push is how hard you run; right over is a sprint. */
function steer(S: State, m: Man, c: Ctl, dt: number) {
  const own = S.owner === m.id, b = S.ball; let mx = c.mx, my = c.my, mag = Math.min(1, hyp(mx, my)), run = c.sprint || mag > 0.94;
  m.shield = own && c.shield;
  if (S.slide) { m.vx *= 1 - 1.5 * dt; m.vy *= 1 - 1.5 * dt; m.x += m.vx * dt; m.y += m.vy * dt; return; }
  if (S.phase === "play" && !own && m.stun <= 0) {
    if (S.owner < 0 && !(S.t < S.dummy) && !S.offs.includes(m.id)) {
      // a ball on its way to you: he goes to meet it. Your stick still bends the run, or calls it off
      const mine = S.pass?.to === m.id, d0 = hyp(b.x - m.x, b.y - m.y);
      if (mine || d0 < 6 && S.t > m.cool) {
        const at = meet(S, m, pathOf(S)), dx = at.x - m.x, dy = at.y - m.y, d = hyp(dx, dy), ux = d > 1e-3 ? dx / d : 0, uy = d > 1e-3 ? dy / d : 0, along = mag > 0.1 ? (mx * ux + my * uy) / mag : 1;
        if (S.pass?.from === m.id && S.t - S.pass.t < S.pass.eta + 0.5) { /* your own pass: it's his now */ }
        else if (mine && mag >= 0.15 && along > -0.55) { // a pass to you: he runs onto it, and your push only shades it. Pull right away from it to leave it
          const k = d < 0.3 ? 0.4 : lerp(0.8, 0.96, clamp((along + 0.55) / 0.9, 0, 1)); mx = mx / mag * (1 - k) + ux * k; my = my / mag * (1 - k) + uy * k; const q = hyp(mx, my) || 1; mag = Math.max(mag, clamp(d / 1.4, 0.3, 1)); mx = mx / q * mag; my = my / q * mag; run = d > 1.1; }
        else if (mag < 0.15) { const w = d < 0.25 ? 0 : 1; mx = ux * w; my = uy * w; mag = w * clamp(d / 2.2, 0.35, 1); run = d > 2.5; }
        else if (along > -0.35 && d > 0.3) { const k = (mine ? 0.75 : 0.45) * (0.5 + S.help * 0.6) * clamp((along + 0.35) / 0.8, 0, 1); mx = mx / mag * (1 - k) + ux * k; my = my / mag * (1 - k) + uy * k; const q = hyp(mx, my) || 1; mx = mx / q * mag; my = my / q * mag; if (d > 3) run = true; }
      }
    } else if (c.press && S.owner >= 0 && S.men[S.owner].team !== m.team) {
      // PRESS: get between him and your goal, close enough to nick it
      const o = S.men[S.owner], a = Math.atan2(goalY(other(m.team)) - o.y, CX - o.x), lead = clamp(hyp(o.x - m.x, o.y - m.y) / 9, 0, 0.7), tx = o.x + o.vx * lead + Math.cos(a) * 0.8, ty = o.y + o.vy * lead + Math.sin(a) * 0.8, dx = tx - m.x, dy = ty - m.y, d = hyp(dx, dy), k = mag > 0.15 ? 0.6 : 1;
      if (d > 0.15) { mx = mx * (1 - k) + dx / d * k; my = my * (1 - k) + dy / d * k; mag = Math.min(1, hyp(mx, my)) * clamp(d / 1.2, 0.3, 1); run = d > 2; const q = hyp(mx, my) || 1; mx = mx / q * mag; my = my / q * mag; }
    }
  }
  // on the shoulder: push forward with a team-mate on the ball and you hold the line, then go the moment he plays it
  if (S.phase === "play" && !own && my * dirY(m.team) > 0 && S.owner >= 0 && S.men[S.owner].team === m.team) { const room = Math.max(S.plan[m.team].line, U(m.team, b.y), 52.5) - 0.35 - U(m.team, m.y); if (room < 2.2) { const k = clamp(room / 2.2, room < -0.4 ? -0.35 : 0, 1); my = k < 0 ? -my * 0.5 : my * k; mag = Math.min(1, hyp(mx, my)); } }
  let s = mag < 0.08 ? 0 : run ? top(m) : mag * 5.9; if (own) s *= 0.92 + k01(m.sk.drib) * 0.06; const F = S.feet; if (!own) F.on = AT;
  if (m.shield) s = Math.min(s, 2.2);
  if (m.stun > 0) s = 0;
  const wx = mag > 0.08 ? mx / mag * s : 0, wy = mag > 0.08 ? my / mag * s : 0;
  const after = own && m.stun <= 0 && F.on === AWAY ? follow(S, m, c, top(m)) : null;
  if (after) { const dx = after.x - m.vx, dy = after.y - m.vy, d = hyp(dx, dy), k = d > 1e-6 ? Math.min(1, after.acc * dt / d) : 0; m.vx += dx * k; m.vy += dy * k; }
  else if (own && c.feet && m.stun <= 0 && !m.shield) { // your sticks are your feet: he glides on the way he faces
    const fx = Math.cos(m.face), fy = Math.sin(m.face), v0 = Math.max(0, m.vx * fx + m.vy * fy), v = v0 > 4 ? v0 - 6 * dt : v0 * (1 - 0.25 * dt), dx = v * fx - m.vx, dy = v * fy - m.vy, d = hyp(dx, dy), k = d > 1e-6 ? Math.min(1, 22 * dt / d) : 0; m.vx += dx * k; m.vy += dy * k;
  } else if (own && m.stun <= 0) {
    // CLOSE CONTROL: off a jog he goes where you push at once; flat out he needs a stride
    const v = speedOf(m), dx = wx - m.vx, dy = wy - m.vy, d = hyp(dx, dy), a = lerp(34, 13, clamp((v - 4.5) / 4, 0, 1)) * (0.85 + k01(m.sk.drib) * 0.3) * (m.burst > 0 ? 1.3 : 1), faster = hyp(wx, wy) > v + 0.2 && d > 1e-6 && (dx * m.vx + dy * m.vy) > 0.8 * d * v, k = d > 1e-6 ? Math.min(1, (faster ? Math.min(a, 15) : a) * dt / d) : 0;
    m.vx += dx * k; m.vy += dy * k;
  } else push(m, wx, wy, dt);
  m.x += m.vx * dt; m.y += m.vy * dt;
  m.look = !own; m.lx = b.x; m.ly = b.y; stride(F, speedOf(m), dt);
  if (own && S.t < F.end && !m.shield && m.stun <= 0) m.face += clamp(angDiff(m.face, F.ty) * 10 * dt, -9 * dt, 9 * dt); // his body turns to follow the touch
  else if (own && c.feet) { /* he stays the way he faces */ }
  else if (own && mag > 0.15 && !m.shield && m.stun <= 0) { const r = speedOf(m) > 6.5 ? 11 : 17; m.face += clamp(angDiff(m.face, Math.atan2(my, mx)), -r * dt, r * dt); } else turnTo(m, !own && mag < 0.5, dt);
}

/** Two men can't stand in the same place; the bigger one moves less. */
function bodies(S: State, dt: number) {
  const M = S.men;
  for (let i = 0; i < M.length; i++) {
    const a = M[i]; if (a.off) continue;
    for (let j = i + 1; j < M.length; j++) {
      const b = M[j]; if (b.off) continue; const dx = b.x - a.x, dy = b.y - a.y; if (dx > 0.8 || dx < -0.8 || dy > 0.8 || dy < -0.8) continue;
      const r = 0.34 * (a.build + b.build), d = hyp(dx, dy); if (d >= r || d < 1e-5) continue;
      const wa = a.build * (0.6 + k01(a.sk.phys)) * (a.shield ? 1.6 : 1), wb = b.build * (0.6 + k01(b.sk.phys)) * (b.shield ? 1.6 : 1), k = Math.min(1, 14 * dt) * (r - d), nx = dx / d, ny = dy / d;
      a.x -= nx * k * wb / (wa + wb) * 2; a.y -= ny * k * wb / (wa + wb) * 2; b.x += nx * k * wa / (wa + wb) * 2; b.y += ny * k * wa / (wa + wb) * 2;
    }
    a.x = clamp(a.x, -1.5, W + 1.5); a.y = clamp(a.y, a.keeper ? 0.2 : -2, a.keeper ? L - 0.2 : L + 2);
  }
}

// ─────────────────────────────── the ball at a man's feet ───────────────────────────────

function carry(S: State, m: Man, dt: number) {
  const b = S.ball, s = speedOf(m), n = nearest(S, m);
  let ux = Math.cos(m.face), uy = Math.sin(m.face);
  if (s > 1.2) { ux = m.vx / s; uy = m.vy / s; }
  const d = hyp(b.x - m.x, b.y - m.y);
  if (s < 1.3 || m.shield) {
    if (m.shield && n.m && n.d < 4) { const a = Math.atan2(m.y - n.m.y, m.x - n.m.x); ux = Math.cos(a); uy = Math.sin(a); }
    if (d < 1.6 && b.z < 0.9) { const k = Math.min(1, dt * 12); b.x = lerp(b.x, m.x + ux * 0.46, k); b.y = lerp(b.y, m.y + uy * 0.46, k); b.vx = m.vx; b.vy = m.vy; if (b.z < 0.25) { b.z = BALL_R; b.vz = 0; } return; }
  } else if (m.cool <= 0 && b.z < 0.6 && d < 1.35) {
    const along = b.vx * ux + b.vy * uy, fd = hyp(b.x - m.x - ux * 0.42, b.y - m.y - uy * 0.42), bs = hyp(b.vx, b.vy), wrong = bs > 1 && Math.abs(angDiff(Math.atan2(b.vy, b.vx), Math.atan2(uy, ux))) > 0.45;
    if (fd < 0.5 && along <= s + 0.35 || wrong && d < 1.2) dribbleTouch(S, m, ux, uy, m.you && S.human ? (s > 6 ? 0 : 0.7) : n.d < 2.5 ? 0.6 : 0.1);
  }
  if (d > 2.9 || S.t - S.ownT > 0.5 && d > 2.3 && b.vx * ux + b.vy * uy > s + 2.5) { S.owner = -1; repath(S); }
}

/**
 * The ball at YOUR feet (feet.ts). It goes out and in with your stride and
 * turns when you turn. Knock it and it rolls by itself until you catch it up.
 * Nothing here is luck; you lose it to a tackle you didn't get away from, or by
 * running or knocking it into someone.
 */
function carryYou(S: State, m: Man, dt: number) {
  const b = S.ball, F = S.feet;
  if (F.on === AWAY) {
    F.t += dt; if (F.t > 0.18 && b.z < 0.3) { const k = Math.exp(-dt * 1.3); b.vx *= k; b.vy *= k; } /* a touch has a little give in it */ roll(S, dt); if (S.owner !== m.id || S.phase !== "play") return; apart(S, m.x, m.y);
    if (regained(S, m)) { settleFeet(S, m); const q = S.queued; if (q && !q.hold) { S.queued = null; hit(S, m, q, 0, true); } return; }
    // too far: now it's anybody's
    const d = hyp(b.x - m.x, b.y - m.y); if (d > (b.z > 0.4 ? 4.6 : 3.1) || F.t > 2.5) { F.on = AT; S.owner = -1; S.pass = null; repath(S); } return;
  }
  let away: number | null = null; if (m.shield) { const n = nearest(S, m); away = n.m && n.d < 5 ? Math.atan2(m.y - n.m.y, m.x - n.m.x) : m.face; }
  if (F.tick) { F.tick = 0; if (F.on === AT && speedOf(m) > 0.7 && !m.shield) { F.job = 0; S.me.touches++; S.last = m.id; S.lastTeam = m.team; if (m.act === "none" || m.actT > 0.5) { m.act = "touch"; m.actT = 0; } } }
  if (guide(S, m, dt, away)) repath(S);
  if (hyp(b.x - m.x, b.y - m.y) > 3) { F.on = AT; S.owner = -1; repath(S); }
}

function roll(S: State, dt: number) {
  const hits: BallHit[] = []; moveBall(S.ball, dt, ground(S), true, hits, S.t);
  for (const h of hits) {
    if (h === "bounce") emit(S, "bounce");
    else if (h === "post") { emit(S, "post", { who: S.last }); S.quiet = 0; repath(S); }
    else if (h === "goal" && S.phase === "play") goal(S);
  }
}
function held(S: State, k: Man) {
  const b = S.ball; b.x = k.x + Math.cos(k.face) * 0.32; b.y = k.y + Math.sin(k.face) * 0.32; b.z = 1.15; b.vx = b.vy = b.vz = 0;
  if (k.gk!.t < 1.5) return;
  // roll it out short if someone is free, else a long one
  let best: { q: Man; s: number; x: number; y: number; loft: boolean } | null = null;
  b.z = BALL_R;
  for (const q of S.men) { if (q.off || q.team !== k.team || q === k) continue; const o = passOption(S, k, q); if (o && o.p > 0.55 && (!best || o.s > best.s)) best = { q, s: o.s, x: o.x, y: o.y, loft: o.loft }; }
  k.gk!.mode = "set"; k.gk!.t = 0;
  if (best) { pass(S, k, { to: best.q.id, x: best.x, y: best.y, loft: best.loft, act: "throw" }); }
  else { const t = k.team; clear(S, k, Xof(t, 14 + rand(S) * 40), Yof(t, 62 + rand(S) * 12)); }
  k.cool = 0.8; repath(S);
}

// ─────────────────────────────── a ball nobody has ───────────────────────────────

function loose(S: State) {
  const b = S.ball; if (b.inNet) return;
  const sp = hyp(b.vx, b.vy), age = S.pass ? S.t - S.pass.t : S.shot ? S.t - S.shot.t : 9;
  const near: Man[] = [];
  for (const m of S.men) {
    if (m.off || m.keeper || m.cool > 0 || m.stun > 0) continue;
    if (Math.abs(m.x - b.x) > 1.6 || Math.abs(m.y - b.y) > 1.6) continue;
    if (m.id === S.you && S.human && S.t < S.dummy) continue;
    if (S.pal?.you === m.id && S.t < S.pal.dummy) continue;
    // it's for you, and you're nearly there: your own men leave it
    if (S.human && S.pass?.to === S.you && m.team === S.men[S.you].team && !m.you && S.t > S.dummy && hyp(S.men[S.you].x - b.x, S.men[S.you].y - b.y) < 25 && age < S.pass.eta + 0.6) continue;
    const d = hyp(m.x - b.x, m.y - b.y), hurry = S.shot && sp > 13 && S.men[S.shot.by].team !== m.team;
    const toYou = S.human && !!S.pass && m.team !== S.men[S.you].team && (S.pass.to === S.you || S.pass.from === S.you), reach = b.z > 1.35 ? (S.human && S.pass?.from === S.you && S.pass.to === m.id ? 1.15 : toYou ? 0.8 - S.help * 0.3 : 0.85) : b.z > 0.7 ? (S.human && S.pass?.from === S.you && S.pass.to === m.id ? 1.2 : toYou ? 0.66 - S.help * 0.24 : m.you && S.human ? 0.95 : 0.7) : m.you && S.human ? (S.pass?.to === m.id ? 1.4 : 1.15) : S.pal?.you === m.id ? 1 : S.human && S.pass?.from === S.you && S.pass.to === m.id ? 1.25 : (S.pass?.to === S.you || S.pass?.from === S.you) && S.human && m.team !== S.men[S.you].team || S.pass && S.pass.from === S.you && S.human && m.team !== S.men[S.you].team ? 0.76 - S.help * 0.5 : 0.78, tall = m.tall + 0.28 + k01(m.sk.phys) * 0.38;
    if (b.z > tall) continue;
    if (hurry) { if (d < 0.72 && b.z < 1.95 && age > 0.05) { block(S, m); return; } continue; }
    if (S.shot && sp > 13 && S.men[S.shot.by].team === m.team) continue;
    if (age < 0.12 && d > 0.42 && m.id !== S.pass?.to) continue;
    // your pass gets away from your feet cleanly, and you don't run off with it yourself
    if (S.human && S.pass?.from === S.you && m.id !== S.pass.to) { if (m.you && age < S.pass.eta + 0.3) continue; if (!m.you && age < 0.1 + S.help * 0.3 && d > 0.3) continue; }
    // one that flies past too quickly to take, unless it is meant for him
    if (sp > 17 && m.id !== S.pass?.to && d > 0.5) continue;
    if (d < reach) near.push(m);
  }
  if (!near.length) return;
  let m = near[0];
  if (near.length > 1) {
    const high = b.z > 1.25, w = near.map((q) => { const d = hyp(q.x - b.x, q.y - b.y); return Math.max(0.05, high ? Math.exp((q.tall - 1.8) * 5) * (0.35 + k01(q.sk.head)) * (0.6 + k01(q.sk.phys) * 0.6) * (1.25 - d) : (0.4 + k01(q.sk.def + q.sk.phys) * 0.4) * (1.1 - d)) * (q.id === S.pass?.to ? S.human && S.pass.from === S.you ? 1.6 + S.help * 2 : 1.35 : 1) * (q.you && S.human ? 1.6 + S.help * 1.4 : 1); });
    let r = rand(S) * w.reduce((a, c) => a + c, 0); for (let i = 0; i < near.length; i++) { r -= w[i]; if (r <= 0) { m = near[i]; break; } }
    for (const q of near) if (q !== m) q.cool = 0.35;
  }
  play(S, m, near.length > 1);
}

/** You've just got it: how long before anyone dives in. He stands off and sizes you up, for less time the better his club; stand still and it runs out early (step). */
const sizeUp = (S: State) => 0.45 + S.help * 0.6 + (S.practice || S.lesson ? 0 : 0.25 + rand(S) * (1 - (S.edge ?? 0) * 0.8));

/** He gets to it first: what he does with it. */
function play(S: State, m: Man, contested: boolean) {
  if (S.pal?.you === m.id) { asPal(S, () => play(S, m, contested)); return; }
  const b = S.ball, t = m.team;
  if (S.offs.includes(m.id)) { S.stats[t].offsides++; emit(S, "offside", { who: m.id, team: t }); restart(S, "free-kick", other(t), clamp(m.x, 2, W - 2), clamp(m.y, 2, L - 2)); return; }
  S.offs = [];
  if (S.pass) { const f = S.men[S.pass.from]; if (f.team === t) { S.stats[t].passOk++; if (f.you) S.me.passOk++; } else { emit(S, "interception", { who: m.id, team: t }); if (m.you) S.me.tackles++; } S.pass = null; }
  if (S.lastTeam !== t) S.lastPasser = -1;
  S.shot = null; S.prevToucher = S.last;
  if (m.you && S.human) {
    const q = S.queued; S.queued = null;
    if (q && !q.hold) { const gap = S.t - q.at; hit(S, m, q, clamp((gap - 0.15) / 0.55, 0, 1), true); return; }
    // your touch is good: the ball comes down to your feet and goes the way you are pushing
    const rel = hyp(b.vx - m.vx, b.vy - m.vy);
    if (rel < 27) { const own = S.prevToucher === m.id && S.t - S.feet.kt < 3; S.owner = m.id; settleFeet(S, m); S.ownT = S.t; S.last = m.id; S.lastTeam = t; m.cool = 0; S.lunge = null; if (!own) S.lungeOk = Math.max(S.lungeOk, S.t + sizeUp(S)); /* your own touch buys you no extra time */ m.act = b.z > 1.4 ? "header" : b.z > 1.0 ? "chest" : b.z > 0.55 ? "thigh" : "touch"; m.actT = 0; S.me.touches++; emit(S, "touch", { who: m.id, team: t }); repath(S); return; }
    firstTouch(S, m, S.ctl.mx, S.ctl.my); repath(S); return;
  }
  const u = U(t, b.y), g = goalY(t), xg = openXg(t, b.x, b.y);
  // in the air
  if (b.z > 1.3) {
    if (u > 90 && Math.abs(b.x - CX) < 12 && xg > 0.06) { aiShoot(S, m, true); repath(S); return; }
    if (u < 12 && contested && rand(S) < 0.35) { clear(S, m, m.x + (m.x < CX ? -7 : 7), m.y - dirY(t) * 12); repath(S); return; }
    if (u < 30) { clear(S, m, clamp(m.x + (m.x < CX ? -1 : 1) * (6 + rand(S) * 12), 3, W - 3), m.y + dirY(t) * (14 + rand(S) * 10)); repath(S); return; }
    // head it on to a mate
    let best: Man | null = null, bd = 18; for (const q of S.men) if (!q.off && q.team === t && q !== m) { const d = hyp(q.x - m.x, q.y - m.y); if (d > 3 && d < bd && nearest(S, q).d > 1.5) { bd = d; best = q; } }
    if (best && (contested || rand(S) < 0.4)) { pass(S, m, { to: best.id, x: best.x + best.vx * 0.5, y: best.y + best.vy * 0.5, loft: true, act: "header" }); const k = 0.8; b.vx *= k; b.vy *= k; repath(S); return; }
  }
  // your pass, near goal: he hits it first time rather than dither
  if (S.human && t === S.men[S.you].team && S.lastPasser === S.you && u > 84 && b.z < 1.3 && xg > 0.07 && shotValue(S, m) > 0.035 && rand(S) < 0.85) { aiShoot(S, m, true); repath(S); return; }
  // first time at goal
  if (u > 86 && Math.abs(b.x - CX) < 13 && xg > 0.1 && b.z < 1.3 && rand(S) < (pressure(S, m) > 0.3 ? 0.85 : 0.5) && shotValue(S, m) > 0.06) { aiShoot(S, m, true); repath(S); return; }
  if (u < 14 && contested && rand(S) < 0.35) { clear(S, m, m.x + (m.x < CX ? -9 : 9), m.y - dirY(t) * 14); repath(S); return; } // behind for a corner
  if (u < 14 && contested && rand(S) < 0.6) { clear(S, m, m.x < CX ? 4 : W - 4, m.y + dirY(t) * 30); repath(S); return; }
  // take it away from the nearest man, or on towards goal
  const n = nearest(S, m); let ax = CX - m.x, ay = g - m.y; const d = hyp(ax, ay) || 1; ax = ax / d * 0.6; ay = ay / d * 0.6;
  if (n.m && n.d < 3) { ax += (m.x - n.m.x) / n.d * 0.7; ay += (m.y - n.m.y) / n.d * 0.7; }
  firstTouch(S, m, ax, ay); m.think = 0.18 + (1 - k01(m.sk.tech)) * 0.2; repath(S);
}

/** A body in the way of a shot. */
function block(S: State, m: Man) {
  const b = S.ball, s = hyp(b.vx, b.vy), by = S.shot!.by, inBox = U(m.team, b.y) < BOX_D && Math.abs(b.x - CX) < BOX_HALF;
  if (b.z > 0.8 && b.z < 1.6 && rand(S) < 0.02) { emit(S, "handball", { who: m.id, team: m.team }); foulAt(S, m, S.men[by], 0.4, inBox); return; }
  const glance = rand(S) < 0.5, a = Math.atan2(b.vy, b.vx) + (glance ? (rand(S) - 0.5) * 0.7 : Math.PI + (rand(S) - 0.5) * 2.2), v = s * (glance ? 0.62 : 0.2 + rand(S) * 0.25);
  b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.vz = 0.5 + rand(S) * 3.4; b.spin = 0; b.knuckle = 0;
  m.cool = 0.4; m.act = "block"; m.actT = 0; S.last = m.id; S.lastTeam = m.team; S.offs = []; repath(S);
  if (glance && S.shot) { S.shotSeq++; S.shot = { ...S.shot, seq: S.shotSeq, on: false }; emit(S, "deflect", { who: m.id }); } else { S.shot = null; emit(S, "block", { who: m.id, team: m.team, to: by }); }
  if (m.you) S.me.tackles++;
}

// ─────────────────────────────── tackles and fouls ───────────────────────────────

function challenge(S: State) {
  const o = S.men[S.owner]; if (o.keeper) return;
  if (o.you && S.human) { onYou(S, o); return; }
  for (const m of S.men) {
    if (m.off || m.keeper || m.team === o.team || m.cool > 0 || m.stun > 0 || played(S, m)) continue;
    const db = hyp(m.x - S.ball.x, m.y - S.ball.y); if (db > 1.55) continue;
    // a ball knocked too far ahead is anyone's
    if (db < 0.62 && hyp(o.x - S.ball.x, o.y - S.ball.y) > 1.0 && S.ball.z < 1) { S.owner = -1; repath(S); play(S, m, true); if (o.you) S.me.lost++; return; }
    if (S.t < m.tackleAt || db > 1.3) continue;
    m.tackleAt = S.t + 0.85 + rand(S) * 0.8; tackle(S, m, o, false); return;
  }
}

/**
 * A MAN COMING IN ON YOU. He shows it first (the red ring closing in). Turn
 * away, knock it past him, do a skill or shield it before the ring shuts and
 * he has missed. Stand there and he takes it. Only one goes in at a time.
 */
function onYou(S: State, o: Man) {
  const b = S.ball, g = S.lunge;
  if (g) {
    const m = S.men[g.by], d = hyp(m.x - b.x, m.y - b.y); if (m.off || m.stun > 0) { S.lunge = null; return; }
    // run dead straight at him and he goes in as you get there, not when the ring shuts
    if (S.t < g.at && !(g.front && (S.straight ?? 0) > 0.7 && S.t > g.t0 + 0.42 && d < 1.3 && !S.practice && !S.lesson)) return; S.lunge = null; S.lungeOk = S.t + clamp(1.75 - (S.level - 0.7) * 0.9 + S.help * 0.5, 0.7, 2.4);
    const s0 = hyp(g.vx, g.vy), s1 = speedOf(o), turn = s0 > 1 && s1 > 1.5 ? Math.abs(angDiff(Math.atan2(g.vy, g.vx), Math.atan2(o.vy, o.vx))) : 0, went = !!g.front && turn < 0.6 && s1 > 4.5 && !S.practice && !S.lesson, away = d > (went ? 3.1 : 1.7), turned = turn > 0.85 && s1 > 2.4 || s0 <= 1 && s1 > 4.2;
    m.act = "tackle"; m.actT = 0; m.cool = 0.4;
    if (away && !g.front && turn < 0.6 && !S.practice && !S.lesson) { if (d > 2) { m.stun = 0.15; S.lungeOk = S.t + 0.8; return; } } // he was never in front of you: you just had the legs on him
    else if (away || turned) { m.stun = 0.6 + S.help * 0.25; S.me.beaten++; o.burst = 0.35; duel(S, o, m, true); emit(S, "beaten", { who: o.id, to: m.id, s: "turn", team: o.team }); return; }
    if (d > (went ? 3.1 : S.practice || S.lesson ? 1.55 : 2)) return;
    if (o.shield) { if (rand(S) < 0.3) { foul(S, m, o, 0.3 + rand(S) * 0.4); return; } if (rand(S) > clamp(0.14 - k01(o.sk.phys) * 0.08 + (S.still ?? 0) * 0.13, 0.08, 0.85)) { m.stun = 0.45; duel(S, o, m, true); emit(S, "miss-tackle", { who: m.id, to: o.id, team: m.team }); return; } }
    const p = clamp(0.62 + (k01(m.sk.def) - k01(o.sk.drib)) * 0.5 + (S.level - 1) * 0.4 - S.help * 0.18 - (o.you && S.perks?.includes("feet") ? 0.12 : 0) + (went ? 0.32 - (S.edge ?? 0) * 0.18 : s1 > 5 ? -0.12 : 0), 0.2, 0.93);
    if (rand(S) < p) rob(S, m, o, false, went); else if (rand(S) < 0.16) foul(S, m, o, 0.25 + rand(S) * 0.5); else { m.stun = 0.55; duel(S, o, m, true); emit(S, "miss-tackle", { who: m.id, to: o.id, team: m.team }); }
    return;
  }
  for (const m of S.men) {
    if (m.off || m.keeper || m.team === o.team || m.cool > 0 || m.stun > 0) continue; const d = hyp(m.x - b.x, m.y - b.y);
    // run it straight into a man and it is his
    const gap = hyp(o.x - b.x, o.y - b.y); if (d < 0.42 && b.z < 1.1 && S.feet.on === AWAY && S.feet.nut !== m.id && gap > 0.3) { // knocked at his feet: through his legs, or straight to him
      S.feet.nut = m.id; const v = hyp(b.vx, b.vy), p = clamp(lerp(0.5, 0.26, clamp((S.level - 0.8) / 0.4, 0, 1)) + (k01(o.sk.drib) - k01(m.sk.def)) * 0.3 + Math.min(0.2, 0.05 * speedOf(m)) + (gap > 2 ? -0.15 : gap < 0.9 ? -0.12 : 0.05) + (v > 5 ? 0.08 : -0.1) - (S.habits.skill > 6 ? 0.08 : 0), 0.06, 0.9);
      if (rand(S) < p) { m.stun = Math.max(m.stun, S.pal?.you === m.id ? 0.4 : 0.7); m.act = "stumble"; m.actT = 0; S.me.beaten++; S.lungeOk = Math.max(S.lungeOk, S.t + 0.5); duel(S, o, m, true); emit(S, "beaten", { who: o.id, to: m.id, s: "nutmeg", team: o.team }); continue; } }
    if (d < 0.42 && b.z < 1.1 && (S.feet.on === AWAY || S.t > Math.min(S.lungeOk - 0.4, S.ownT + 0.5)) && gap > 0.85) { S.owner = -1; repath(S); play(S, m, true); S.me.lost++; emit(S, "tackle", { who: m.id, to: o.id, team: m.team }); return; }
    if (S.pal?.you === m.id) continue; // your friend goes in when your friend wants to
    const sp = speedOf(o), front = sp > 4.5 && Math.abs(angDiff(Math.atan2(o.vy, o.vx), Math.atan2(m.y - b.y, m.x - b.x))) < 1; // sprint at a man and he times it for when you get there
    if (b.z > 1.1 || S.t < S.lungeOk || d > 2.05 + (front && !S.practice && !S.lesson ? sp * ((S.straight ?? 0) > 0.7 ? 0.42 : 0.24) : 0)) continue;
    const T = clamp(0.6 - (S.level - 0.7) * 0.22 + S.help * 0.14, 0.36, 0.8); S.lunge = { by: m.id, t0: S.t, at: S.t + T, vx: o.vx, vy: o.vy, front }; emit(S, "lunge", { who: m.id, to: o.id }); return;
  }
}
/** He takes it off him. */
function rob(S: State, m: Man, o: Man, slide: boolean, clean = false) {
  const b = S.ball; S.stats[m.team].tackles++; if (m.you) S.me.tackles++; { const q = meOf(S, o); if (q) q.lost++; }
  duel(S, o, m, false); emit(S, "tackle", { who: m.id, to: o.id, team: m.team, s: slide ? "slide" : clean ? "read" : "" });
  const mine = m.you && S.human, keep = mine ? !slide || rand(S) < 0.6 : rand(S) < (clean ? 0.9 : 0.45 + k01(m.sk.tech) * 0.2) && !slide; o.stun = Math.max(o.stun, mine ? 0.9 : clean ? 0.75 : 0.3); /* run straight onto him and he comes away with it */ o.cool = 0.5; if (clean) { o.stun = 1.05; for (const q of S.men) if (!q.off && !q.keeper && q.team === m.team && (q === m || q.slot >= 8)) q.burst = Math.max(q.burst, 1.6); } /* and they break on you */ o.act = "stumble"; o.actT = 0; S.last = m.id; S.lastTeam = m.team; S.lastPasser = -1; S.offs = []; S.lunge = null;
  if (keep) { S.owner = m.id; S.ownT = S.t; m.cool = 0; b.vx = m.vx; b.vy = m.vy; m.think = 0.25; if (mine) S.lungeOk = S.t + 1.1; }
  else { const a = Math.atan2(b.y - m.y, b.x - m.x) + gauss(S) * 0.6, s = 3.5 + rand(S) * 4.5; b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; b.vz = rand(S) * 1.6; S.owner = -1; }
  repath(S);
}
/** Your slide: it wins the ball only if you reach it. */
function sliding(S: State) {
  const q = S.slide!, m = S.men[S.you], b = S.ball; if (S.t > q.until || S.phase !== "play") { S.slide = null; m.stun = Math.max(m.stun, q.hit ? 0.25 : 0.55); return; } if (q.hit) return;
  if (hyp(b.x - m.x, b.y - m.y) < 1.25 && b.z < 0.8) {
    q.hit = true; const o = S.owner >= 0 ? S.men[S.owner] : null; if (!o) { S.owner = -1; play(S, m, false); return; } if (o.team === m.team || o.keeper) return;
    const behind = Math.abs(angDiff(o.face, Math.atan2(m.y - o.y, m.x - o.x))) > 2.2; if (rand(S) < (behind ? 0.5 : 0.82 + S.help * 0.1)) rob(S, m, o, true); else if (rand(S) < (behind ? 0.7 : 0.4)) foul(S, m, o, behind ? 0.75 : 0.5); else emit(S, "miss-tackle", { who: m.id, to: o.id, team: m.team });
  }
}

/** One man goes for the ball at another's feet. */
export function tackle(S: State, m: Man, o: Man, slide: boolean) {
  const b = S.ball, gap = hyp(b.x - o.x, b.y - o.y), mine = hyp(b.x - m.x, b.y - m.y), behind = Math.abs(angDiff(o.face, Math.atan2(m.y - o.y, m.x - o.x))) > 2.1;
  const lvl = m.team === 1 ? (S.level - 1) * 0.35 : S.human ? S.help * 0.14 * (1 - (S.edge ?? 0)) : 0, /* your lot win it back quicker */ you = o.id === S.you && S.human;
  let p = 0.5 + (k01(m.sk.def) - k01(o.sk.drib)) * 0.75 + (gap - mine) * 0.28 - (o.shield ? 0.12 + k01(o.sk.phys) * 0.18 : 0) - (behind ? 0.16 : 0) - (o.burst > 0 ? 0.2 : 0) + lvl - (you ? 0.16 + (S.perks?.includes("feet") ? 0.12 : 0) + (o.shield && S.perks?.includes("wall") ? 0.25 : 0) : 0) + (m.you ? S.perks?.includes("hunter") ? 0.3 : 0.14 : 0) + (slide ? 0.08 : 0);
  p = clamp(p, 0.05, 0.86);
  m.act = slide ? "slide" : "tackle"; m.actT = 0; m.cool = 0.35;
  if (rand(S) < p) {
    S.stats[m.team].tackles++; if (m.you) S.me.tackles++; if (o.you) S.me.lost++;
    duel(S, o, m, false); emit(S, "tackle", { who: m.id, to: o.id, team: m.team });
    const keep = rand(S) < 0.45 + k01(m.sk.tech) * 0.2 && !slide; o.stun = Math.max(o.stun, 0.3); o.cool = 0.45; o.act = "stumble"; o.actT = 0; S.last = m.id; S.lastTeam = m.team; S.lastPasser = -1; S.offs = [];
    if (keep) { S.owner = m.id; S.ownT = S.t; m.cool = 0.1; b.vx = m.vx; b.vy = m.vy; m.think = 0.25; }
    else { const a = Math.atan2(b.y - m.y, b.x - m.x) + gauss(S) * 0.6, s = 3.5 + rand(S) * 4.5; b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; b.vz = rand(S) * 1.6; S.owner = -1; }
    if (slide) m.stun = 0.75; repath(S); return;
  }
  const f = clamp(0.1 + (behind ? 0.2 : 0) + (slide ? 0.13 : 0) + (o.shield ? 0.12 : 0) + (1 - k01(m.sk.def)) * 0.1 + S.rain * 0.05, 0, 0.55);
  if (rand(S) < f) { foul(S, m, o, clamp(0.25 + (slide ? 0.3 : 0) + (behind ? 0.2 : 0) + rand(S) * 0.4, 0, 1)); return; }
  m.stun = slide ? 1.0 : 0.42 + rand(S) * 0.3; m.act = slide ? "slide" : "stumble"; if (o.you) S.me.beaten++;
  duel(S, o, m, true); emit(S, "miss-tackle", { who: m.id, to: o.id, team: m.team });
}

function foul(S: State, m: Man, o: Man, hard: number) {
  const box = U(m.team, o.y) < BOX_D && Math.abs(o.x - CX) < BOX_HALF;
  S.stats[m.team].fouls++; m.stun = 0.5; o.act = "stumble"; o.actT = 0;
  // PLAY THE REFEREE: stay on your feet, or take the kick
  if (o.you && S.human && !S.adv && !S.pal) { S.adv = { by: m.id, until: S.t + 0.55, x: o.x, y: o.y, hard, box }; o.stun = 0; emit(S, "foul", { who: m.id, to: o.id, team: m.team, s: "ask" }); return; }
  // the referee waits if they are away anyway
  const u = U(o.team, o.y); if (!box && u > 70 && nearest(S, o).d > 3.5 && rand(S) < 0.4) { emit(S, "info", { s: "advantage" }); return; }
  foulAt(S, m, o, hard, box);
}
export function answerFoul(S: State, up: boolean) {
  const a = S.adv; if (!a) return; S.adv = null; const o = S.men[S.you], m = S.men[a.by];
  if (up) { o.stun = 0; o.burst = 0.4; m.stun = 0.9; if (S.owner < 0) { S.owner = o.id; S.ownT = S.t; } emit(S, "info", { s: "stayed-up", who: o.id }); return; }
  foulAt(S, m, o, a.hard, a.box);
}
function foulAt(S: State, m: Man, o: Man, hard: number, box: boolean) {
  o.act = "fall"; o.actT = 0; o.stun = 0.9; emit(S, "foul", { who: m.id, to: o.id, team: m.team });
  const last = U(m.team, o.y) < 40 && !S.men.some((q) => !q.off && q.team === m.team && !q.keeper && q !== m && U(m.team, q.y) < U(m.team, o.y) - 1);
  const red = hard > 0.88 && rand(S) < 0.12 || last && !box && rand(S) < 0.16, yel = !red && (hard > 0.8 && !m.yellow || last && rand(S) < 0.4 || rand(S) < 0.04);
  if (red || yel && m.yellow) { emit(S, "red", { who: m.id, team: m.team }); sendOff(S, m); } else if (yel) { m.yellow = true; emit(S, "yellow", { who: m.id, team: m.team }); }
  restart(S, box ? "penalty" : "free-kick", o.team, box ? CX : clamp(o.x, 1, W - 1), box ? Yof(o.team, L - PEN_Y) : clamp(o.y, 1, L - 1));
}
export function sendOff(S: State, m: Man) { if (m.keeper || m.you || S.pal?.you === m.id) return; m.off = true; m.run = null; m.vx = m.vy = 0; if (S.rival === m.id) { const r = S.men.find((q) => q.team === 1 && !q.off && (q.role === "LCB" || q.role === "RCB")); if (r) S.rival = r.id; } }

// ─────────────────────────────── the laws ───────────────────────────────

function goal(S: State) {
  const t: Side = S.ball.y < L / 2 ? 0 : 1, by = S.shot ? S.men[S.shot.by] : S.men[S.last]; const own = by.team !== t;
  S.score[t]++; S.stats[t].goals++; S.scorer = by.id; S.assist = !own && S.lastPasser >= 0 && S.lastPasser !== by.id && S.men[S.lastPasser].team === t ? S.lastPasser : -1;
  if (S.shot && !S.shot.on) { S.stats[t].on++; if (by.you) S.me.on++; }
  { const q = own ? null : meOf(S, by), a = S.assist >= 0 ? meOf(S, S.men[S.assist]) : null; if (q) q.goals++; if (a) a.assists++; }
  S.momentum = clamp(S.momentum + (t === 0 ? 0.5 : -0.5), -1, 1); S.kickTeam = other(t); S.phase = "goal"; S.phaseT = 0; S.owner = -1; S.pass = null; S.offs = []; S.quiet = 0;
  emit(S, "goal", { who: by.id, team: t, to: S.assist, s: own ? "own" : S.shot?.kind }); S.shot = null; S.queued = null; S.call = null; S.adv = null;
  if (S.practice) { S.phase = "goal"; }
}

function laws(S: State) {
  const b = S.ball; if (b.inNet) return;
  if (b.x < -BALL_R || b.x > W + BALL_R) { const t = other(S.lastTeam); miss(S); restart(S, "throw-in", t, b.x < 0 ? 0 : W, clamp(b.y, 1, L - 1)); return; }
  if (b.y < -BALL_R || b.y > L + BALL_R) {
    const def: Side = b.y < 0 ? 1 : 0; // whose goal line it is
    miss(S);
    if (S.lastTeam === def) { S.stats[other(def)].corners++; emit(S, "corner", { team: other(def) }); restart(S, "corner", other(def), b.x < CX ? 0.4 : W - 0.4, def === 1 ? 0.4 : L - 0.4); }
    else restart(S, "goal-kick", def, CX + (b.x < CX ? -5 : 5), def === 1 ? 5.5 : L - 5.5);
  }
}
function miss(S: State) { if (S.shot) { const e = Math.min(Math.abs(S.ball.x - POST1), Math.abs(S.ball.x - POST2)), over = S.ball.x > POST1 && S.ball.x < POST2 ? S.ball.z - 2.44 : 0; if (e < 1.6 && S.ball.z < 3.6 || over > 0 && over < 1.1) emit(S, "wide", { who: S.shot.by, team: S.men[S.shot.by].team, s: over > 0 ? "over" : "wide" }); const m = S.men[S.shot.by]; m.act = "despair"; m.actT = 0; S.momentum = clamp(S.momentum + (m.team === 0 ? 0.05 : -0.05), -1, 1); } }

// ─────────────────────────────── restarts ───────────────────────────────

export function restart(S: State, kind: RestartKind, team: Side, x: number, y: number, now = false) {
  if (S.practice && S.phase !== "end" && !now) { S.phase = "end"; S.phaseT = 0; S.owner = -1; emit(S, "whistle", { s: kind, team }); return; }
  const u = U(team, y), star = S.men.find((m) => m.team === team && !m.off && (m.you || S.pal?.you === m.id));
  // who takes it
  let taker = -1; const pick = (f: (m: Man) => number) => { let bs = -1e9, id = -1; for (const m of S.men) if (!m.off && m.team === team) { const s = f(m); if (s > bs) { bs = s; id = m.id; } } return id; };
  if (kind === "goal-kick") taker = S.men.find((m) => m.team === team && m.keeper)!.id;
  else if (kind === "kickoff") taker = pick((m) => (m === star ? 20 : m.role === "ST" ? 10 : 0));
  else if (kind === "penalty") taker = star ? star.id : pick((m) => (m.keeper ? -9 : m.sk.shoot));
  else if (kind === "free-kick" && u > 68 && star) taker = star.id;
  else if (kind === "free-kick" && u > 68) taker = pick((m) => (m.keeper ? -9 : m.sk.tech + m.sk.shoot));
  else if (kind === "corner") taker = pick((m) => (m.keeper || m.role === "ST" || m === star && m.role !== "LCM" && m.role !== "RCM" ? -99 : m.sk.pass - Math.abs(m.x - x) * 0.4));
  else taker = pick((m) => (m.keeper ? -99 : -hyp(m.x - x, m.y - y) - (m === star && kind === "throw-in" ? 8 : 0)));
  const direct = kind === "free-kick" && u > 73 && hyp(x - CX, goalY(team) - y) < 31;
  S.phase = "dead"; S.phaseT = 0; S.owner = -1; S.pass = null; S.shot = null; S.offs = []; S.queued = null; S.call = null; S.adv = null; S.dummy = 0; S.lastPasser = -1; S.lunge = null; S.slide = null;
  S.restart = { kind, team, x, y, taker, t: S.t, ready: false, quick: kind === "free-kick" && !now, wall: [], direct };
  for (const m of S.men) { m.run = null; m.shield = false; if (m.gk) { m.gk.mode = "set"; m.gk.prog = 0; } }
  emit(S, kind === "goal-kick" ? "goal-kick" : kind === "throw-in" ? "throw-in" : kind === "corner" ? "whistle" : kind, { team, who: taker });
  places(S);
  if (now) { for (const m of S.men) { m.x = m.tx; m.y = m.ty; m.vx = m.vy = 0; m.face = Math.atan2(y - m.y, x - m.x); } S.ball = newBall(x, y); }
}

/** Where everyone goes while the ball is dead. */
function places(S: State) {
  const r = S.restart!, t = r.team, d = other(t), gy = goalY(t), bx = r.x, by = r.y; S.ball.inNet = false;
  const keepB = { ...S.ball }; S.ball.x = clamp(bx, 0, W); S.ball.y = clamp(by, 0, L);
  S.lastTeam = t; S.plan[t].hasBall = true; S.plan[d].hasBall = false;
  const set = (m: Man, x: number, y: number) => { m.tx = clamp(x, 0.5, W - 0.5); m.ty = clamp(y, 0.4, L - 0.4); m.sp = 6.2; m.look = true; m.lx = bx; m.ly = by; };
  if (r.kind === "kickoff") {
    const off: Record<Role, [number, number]> = { GK: [34, 3], LB: [9, 30], LCB: [25, 27], RCB: [43, 27], RB: [59, 30], DM: [34, 36], LCM: [23, 42], RCM: [45, 42], LW: [10, 49], ST: [34, 49], RW: [58, 49] };
    for (const m of S.men) { const [v, u] = off[m.role]; set(m, Xof(m.team, v), Yof(m.team, m.team !== t && u > 42 ? Math.min(u, 42.5) : u)); }
    const k = S.men[r.taker]; set(k, CX - dirY(t) * 0.2, by - dirY(t) * 0.55); const mate = S.men.find((m) => m.team === t && m.role === "RCM" && !m.off); if (mate && mate !== k) set(mate, CX + 4, by - dirY(t) * 5);
  } else {
    for (const m of S.men) { const h = shape(S, m); set(m, h.x, h.y); if (m.keeper) set(m, CX, Yof(m.team, 2)); }
    const k = S.men[r.taker];
    if (r.kind === "corner") {
      const s = bx < CX ? 1 : -1, spots: [number, number][] = [[-2.8, 6], [0.5, 8.5], [3.5, 7], [6, 10], [-6, 11], [1.5, 13.5]]; let i = 0;
      const box = S.men.filter((m) => !m.off && m.team === t && m !== k && !m.keeper && m.role !== "LB" && m.role !== "RB" && m.role !== "DM").slice(0, 6);
      for (const m of box) { const [a, b] = spots[i++ % 6]; if (!(m.you && S.human)) set(m, CX + a * s, gy - dirY(t) * b); }
      const mk = S.men.filter((m) => !m.off && m.team === d && !m.keeper).sort((a, b) => b.sk.head - a.sk.head); i = 0;
      for (const a of box) { const m = mk[i++]; if (m && !(m.you && S.human)) set(m, a.tx + (CX - a.tx) * 0.08 + 0.4 * s, a.ty + dirY(t) * 0.95); }
      if (mk[i]) set(mk[i++], CX - 3.2 * s, gy - dirY(t) * 0.8); if (mk[i]) set(mk[i++], CX + 9 * s, gy - dirY(t) * 15);
      const gk = S.men.find((m) => m.team === t && m.keeper)!; if (goesUp(S, gk)) set(gk, CX + 2, gy - dirY(t) * 9.5);
    } else if (r.kind === "penalty") {
      let i = 0; for (const m of S.men) if (!m.off && !m.keeper && m !== k && U(t, m.ty) > 84) { const a = -8 + (i++ % 9) * 2; set(m, CX + a, gy - dirY(t) * (18.2 + (i % 2) * 1.2)); }
      for (const m of S.men) if (!m.off && m.keeper && m.team === d) set(m, CX, gy);
    } else if (r.kind === "free-kick") {
      if (r.direct) {
        const a = Math.atan2(gy - by, CX - bx), n = hyp(CX - bx, gy - by) < 24 ? 4 : 3, side = bx < CX ? -1 : 1, near = Math.atan2(gy - by, CX + side * 2.4 - bx); r.wall = [];
        const men = S.men.filter((m) => !m.off && m.team === d && !m.keeper && !(m.you && S.human)).sort((p, q) => hyp(p.x - bx, p.y - by) - hyp(q.x - bx, q.y - by)).slice(0, n);
        men.forEach((m, i) => { const o = (i - (n - 1) / 2) * 0.62, w = near * 0.6 + a * 0.4; set(m, bx + Math.cos(w) * 9.15 - Math.sin(w) * o, by + Math.sin(w) * 9.15 + Math.cos(w) * o); r.wall.push(m.id); });
        const box = S.men.filter((m) => !m.off && m.team === t && m !== k && !m.keeper && !isBack(m)).slice(0, 4); box.forEach((m, i) => { if (!(m.you && S.human)) set(m, CX - 6 + i * 4, gy - dirY(t) * 13); });
      }
      for (const m of S.men) if (!m.off && m.team === d && !m.keeper && !r.wall.includes(m.id) && hyp(m.tx - bx, m.ty - by) < 9.2) { const a = Math.atan2(m.ty - by, m.tx - bx); set(m, bx + Math.cos(a) * 9.3, by + Math.sin(a) * 9.3); }
    } else if (r.kind === "throw-in") {
      let i = 0; for (const m of S.men.filter((q) => !q.off && q.team === t && q !== k && !q.keeper).sort((p, q) => hyp(p.x - bx, p.y - by) - hyp(q.x - bx, q.y - by)).slice(0, 3)) { const s = bx < CX ? 1 : -1; if (!(m.you && S.human)) set(m, bx + s * (5 + i * 5), by + dirY(t) * (i - 1) * 7); i++; }
    }
    const run = r.kind === "penalty" ? 2.6 : r.kind === "free-kick" ? 1.7 : 0.7, a = Math.atan2(gy - by, CX - bx);
    if (r.kind === "goal-kick") set(k, bx, by + (t === 0 ? 1 : -1) * 0.9); else if (r.kind === "throw-in") set(k, bx < CX ? 0.1 : W - 0.1, by); else if (r.kind === "corner") set(k, bx < CX ? 0.5 : W - 0.5, by + (by < 9 ? -0.1 : 0.1)); else set(k, bx - Math.cos(a) * run, by - Math.sin(a) * run);
  }
  Object.assign(S.ball, keepB);
}
const isBack = (m: Man) => m.role === "LB" || m.role === "LCB" || m.role === "RCB" || m.role === "RB";

function settle(S: State) { const r = S.restart!, b = S.ball; b.x = r.x; b.y = r.y; b.z = r.kind === "throw-in" ? 1.9 : BALL_R; b.vx = b.vy = b.vz = 0; b.spin = 0; b.top = 0; b.knuckle = 0; b.inNet = false; }

function dead(S: State, dt: number) {
  const r = S.restart!; void dt; const k = S.men[r.taker], near = hyp(k.x - k.tx, k.y - k.ty) < 0.6, wait = r.kind === "kickoff" ? 1 : r.kind === "penalty" ? 2.4 : r.kind === "corner" || r.direct ? 1.8 : r.kind === "goal-kick" ? 0.9 : 0.6;
  if (r.quick && S.phaseT > 2.4) r.quick = false;
  if (!r.ready) {
    // hurry: nobody watches men walk back
    for (const m of S.men) if (!m.off && !(played(S, m) && r.taker !== m.id)) { m.sp = 7.4; if (hyp(m.tx - m.x, m.ty - m.y) > 14) { const a = Math.atan2(m.ty - m.y, m.tx - m.x); m.x += Math.cos(a) * 5 * STEP; m.y += Math.sin(a) * 5 * STEP; } }
    if (k.you && S.human && !(S.phaseT < 0.2)) { const dx = k.tx - k.x, dy = k.ty - k.y, d = hyp(dx, dy); if (d > 0.3) { k.x += dx / d * Math.min(d, 7 * STEP); k.y += dy / d * Math.min(d, 7 * STEP); } }
    if (near && S.phaseT > wait || S.phaseT > 7) {
      r.ready = true; if (S.phaseT > 7) for (const m of S.men) if (!m.off && !(played(S, m) && r.taker !== m.id)) { m.x = m.tx; m.y = m.ty; }
      r.t = S.t; k.face = Math.atan2(goalY(r.team) - k.y, CX - k.x); k.vx = k.vy = 0; if (k.you) { k.x = k.tx; k.y = k.ty; }
      if (r.kind !== "throw-in" && r.kind !== "goal-kick") emit(S, "whistle", { s: "go", team: r.team });
    }
    return;
  }
  if (k.you && S.human) { // a kick-off, or a quick free kick: push off and just run with it
    if (r.kind === "kickoff" && S.t - r.t > 0.25 && hyp(S.ctl.mx, S.ctl.my) > 0.4) { begin(S); S.owner = k.id; S.ownT = S.t; S.last = k.id; S.lastTeam = k.team; S.lungeOk = S.t + 1.2; repath(S); return; }
    if (S.t - r.t < 14) return; } // yours: take your time
  if (S.t - r.t < 0.35) return;
  takeAi(S);
}

/** The ball is live again: whoever takes it steps up to it. */
export function begin(S: State) {
  const r = S.restart!, k = S.men[r.taker]; settle(S); if (r.kind === "throw-in") S.ball.z = 2; const d = hyp(r.x - k.x, r.y - k.y) || 1; k.x = r.x - (r.x - k.x) / d * Math.min(d, 0.55); k.y = r.y - (r.y - k.y) / d * Math.min(d, 0.55);
  S.phase = "play"; S.phaseT = 0; S.restart = null; S.ownT = S.t; k.cool = 0; k.stun = 0; repath(S); return r;
}
function takeAi(S: State) {
  const r = begin(S), k = S.men[r.taker], t = r.team, gy = goalY(t);
  if (r.kind === "penalty") { const side = rand(S) < 0.5 ? -1 : 1; shoot(S, k, { kind: "penalty", dx: CX + side * (2.5 + rand(S) * 0.75) - S.ball.x, dy: gy - S.ball.y, power: 0.55 + rand(S) * 0.35, curl: 0, timing: rand(S) * 0.3 }); }
  else if (r.kind === "corner") {
    const men = S.men.filter((m) => !m.off && m.team === t && m !== k && U(t, m.y) > 88), q = (S.men[S.you].team === t && men.includes(S.men[S.you]) && S.human && rand(S) < 0.6 ? S.men[S.you] : men[Math.floor(rand(S) * men.length)]) ?? S.men.find((m) => m.team === t && m !== k)!;
    const s = r.x < CX ? 1 : -1, x = q.you && S.human ? q.x + q.vx * 0.9 : CX + (rand(S) - 0.45) * 7 * s, y = q.you && S.human ? clamp(q.y + q.vy * 0.9, Math.min(gy - dirY(t) * 4, gy - dirY(t) * 14), Math.max(gy - dirY(t) * 4, gy - dirY(t) * 14)) : gy - dirY(t) * (5.5 + rand(S) * 5);
    if (!(q.you && S.human)) q.run = { kind: "near", x, y, from: S.t, until: S.t + 2 }; pass(S, k, { to: q.id, x, y, loft: true, cross: true });
  } else if (r.direct && rand(S) < 0.75) aiShoot(S, k, false, "free-kick");
  else {
    let best: { s: number; q: Man; x: number; y: number; loft: boolean } | null = null; const z = S.ball.z; S.ball.z = BALL_R; const line = S.plan[t].line; if (r.kind === "throw-in" || r.kind === "goal-kick") S.plan[t].line = 200;
    for (const q of S.men) { if (q.off || q.team !== t || q === k || q.keeper) continue; const d = hyp(q.x - S.ball.x, q.y - S.ball.y); if (r.kind === "throw-in" && d > 20 || r.kind === "kickoff" && d > 16) continue; const o = passOption(S, k, q); if (o && (r.kind !== "kickoff" || U(t, q.y) < 53)) { const s = o.p * 0.04 + o.s; if (!best || s > best.s) best = { s, q, x: o.x, y: o.y, loft: r.kind === "throw-in" ? false : o.loft }; } }
    S.plan[t].line = line; S.ball.z = z;
    if (!best) { const q = S.men.filter((m) => !m.off && m.team === t && m !== k && !m.keeper).sort((a, b) => hyp(a.x - k.x, a.y - k.y) - hyp(b.x - k.x, b.y - k.y))[0]; best = { s: 0, q, x: q.x, y: q.y, loft: false }; }
    pass(S, k, { to: best.q.id, x: best.x, y: best.y, loft: best.loft, act: r.kind === "throw-in" ? "throw-in" : undefined });
    if (r.kind === "throw-in") { const d = hyp(best.x - S.ball.x, best.y - S.ball.y), T = 0.35 + d * 0.045; S.ball.vx = (best.x - S.ball.x) / T; S.ball.vy = (best.y - S.ball.y) / T; S.ball.vz = (0.6 - 1.9) / T + 4.9 * T; S.ball.z = 1.9; }
    if (r.kind !== "free-kick") S.offs = [];
  }
  repath(S);
}

/** After a goal: the scorer goes, the rest follow him. */
function party(S: State, m: Man) {
  const sc = S.men[S.scorer], won = other(S.kickTeam), b = S.ball; m.look = false;
  if (m.team !== won) { m.sp = 1.4; m.tx = Xof(m.team, 34 + (V(m.team, m.x) - 34) * 0.9); m.ty = Yof(m.team, Math.min(46, U(m.team, m.y) + 6)); if (S.phaseT < 0.1 && rand(S) < 0.5) { m.act = "despair"; m.actT = 0; } return; }
  if (m.keeper) { m.sp = 0; if (S.phaseT < 0.1) { m.act = "roar"; m.actT = 0; } return; }
  if (m === sc && !(m.you && S.human)) {
    const side = m.x < CX ? 3 : W - 3; m.tx = side; m.ty = goalY(won) - dirY(won) * 6; m.sp = S.phaseT < 2.2 ? top(m) * 0.85 : 0;
    if (S.phaseT > 2.2 && m.act !== "knee-slide" && m.act !== "airplane" && m.act !== "roar" && m.act !== "backflip") { m.act = (["knee-slide", "airplane", "roar", "backflip"] as const)[Math.floor(rand(S) * 4)]; m.actT = 0; } return;
  }
  const a = m.slot * 0.62; m.tx = sc.x + Math.cos(a) * 1.6; m.ty = sc.y + Math.sin(a) * 1.6; m.sp = S.phaseT < 0.5 ? 0 : hyp(m.x - sc.x, m.y - sc.y) > 30 ? 4 : top(m) * 0.85; if (S.phaseT > 0.25 && S.phaseT < 0.35) { m.act = "roar"; m.actT = 0; } m.lx = sc.x; m.ly = sc.y; m.look = true; void b;
}

// ─────────────────────────────── you ───────────────────────────────

export interface HitAsk { kind: import("./base").ShotKind | "auto"; dx: number; dy: number; power: number; curl: number; high?: number }

function hit(S: State, m: Man, a: HitAsk, timing: number, first: boolean) {
  let kind = a.kind; const auto = pickKind(S, m, a.dx, a.dy, first);
  // the ball decides: you can't chip a ball at head height
  if (kind === "auto" || S.ball.z > 0.62 || auto === "backheel") kind = auto;
  // room, an angle and the far corner on: he bends it, the way he would
  { const off = S.ball.x - CX, d = Math.abs(goalY(m.team) - S.ball.y), at = S.ball.x + a.dx / (a.dy || 1e-6) * (goalY(m.team) - S.ball.y) - CX; if (a.kind === "auto" && kind === "normal" && a.power < 0.86 && d > 12 && d < 25 && Math.abs(off) > 5 && at * off < 0 && nearest(S, m).d > 1.6) kind = "finesse"; }
  if (kind === "normal" && Math.abs(a.curl) > 0.45) { const foot = (a.curl > 0) === (S.ball.x < CX) ? "finesse" : "outside"; kind = foot; }
  shoot(S, m, { kind, dx: a.dx, dy: a.dy, power: a.power, curl: kind === "outside" ? a.curl * 0.6 : a.curl, timing: timing * (1 - S.help * 0.6), steady: 0.78 - S.help * 0.18 + clamp((Math.abs(goalY(0) - S.ball.y) - 19) / 16, 0, 0.75), high: a.high }); repath(S);
}

/** Can you strike it right now? */
export function canHit(S: State): boolean { const m = S.men[S.you], b = S.ball; if (S.phase === "dead") return !!S.restart && S.restart.taker === S.you && (S.restart.ready || S.restart.quick); return S.phase === "play" && m.stun <= 0 && !(S.owner >= 0 && S.owner !== m.id) && hyp(b.x - m.x, b.y - m.y) < 1.5 && b.z < m.tall + 0.5; }

export function userShoot(S: State, a: HitAsk): boolean {
  const m = S.men[S.you];
  if (S.phase === "dead" && canHit(S)) {
    const r = begin(S), h = S.habits;
    if (r.kind === "penalty") { const x = S.ball.x + a.dx / (a.dy || 1e-6) * (goalY(m.team) - S.ball.y); shoot(S, m, { ...a, kind: "penalty", timing: 0, steady: 0.8 }); if (x < CX - 1) h.penL++; else if (x > CX + 1) h.penR++; else h.penC++; }
    else shoot(S, m, { ...a, kind: a.kind === "auto" ? (Math.abs(a.curl) > 0.2 ? "free-kick" : r.direct ? "free-kick" : "normal") : a.kind, timing: 0 });
    repath(S); return true;
  }
  if (S.phase !== "play") return false;
  if (S.owner === m.id || canHit(S) && S.owner < 0 && m.cool <= 0 && hyp(S.ball.x - m.x, S.ball.y - m.y) < 1.4) { const b = S.ball; if (S.owner === m.id && hyp(b.x - m.x, b.y - m.y) > 1.9) { S.queued = { ...a, at: S.t, hold: false }; return true; } S.pass = null; hit(S, m, a, 0, S.owner !== m.id); return true; }
  // on its way: it goes when it gets to you
  if (S.owner < 0) { S.queued = { ...a, at: S.t, hold: false }; return true; }
  return false;
}

/** Tap: to a man, or into a space for someone to run on to. */
export function userPass(S: State, o: { to?: number; x?: number; y?: number; loft?: boolean }): boolean {
  const m = S.men[S.you];
  if (S.phase === "dead") { if (!canHit(S) || S.restart!.kind === "penalty") return false; begin(S); }
  else if (S.phase !== "play" || !(S.owner === m.id || canHit(S) && S.owner < 0)) return false;
  const b = S.ball; let q = o.to !== undefined ? S.men[o.to] : null, x = o.x ?? 0, y = o.y ?? 0, through = false;
  if (!q && o.x !== undefined) {
    let bt = 9; for (const c of S.men) { if (c.off || c.team !== m.team || c === m || c.keeper) continue; const T = reachTime(c, x, y); if (T < bt) { bt = T; q = c; } }
    through = true;
  }
  if (!q) q = bestMate(S, m, Math.atan2(S.ctl.my || Math.sin(m.face), S.ctl.mx || Math.cos(m.face)));
  if (!q) return false;
  if (!through) { const d0 = hyp(q.x - b.x, q.y - b.y), loft0 = o.loft ?? false; x = q.x; y = q.y; for (let i = 0; i < 3; i++) { const T = Math.min(1.8, passTime(S, hyp(x - b.x, y - b.y), loft0)); x = q.x + q.vx * T; y = q.y + q.vy * T; } void d0; }
  x = clamp(x, 0.8, W - 0.8); y = clamp(y, 0.8, L - 0.8);
  const d = hyp(x - b.x, y - b.y), t = m.team, wide = Math.abs(b.x - CX) > 13 && U(t, b.y) > 80, inBox = U(t, y) > 88 && Math.abs(x - CX) < 14;
  const blocked = laneBlocked(S, t, x, y), loft = o.loft ?? (d > 34 || d > 11 && blocked || wide && inBox && d > 17), cross = wide && inBox && loft;
  if (through || cross) q.run = { kind: "behind", x, y, from: S.t, until: S.t + 3 };
  pass(S, m, { to: q.id, x, y, loft, through, cross, exact: true, act: Math.abs(angDiff(m.face, Math.atan2(y - m.y, x - m.x))) > 2.3 && d < 14 ? "backheel" : undefined });
  repath(S); return true;
}
function laneBlocked(S: State, t: Side, x: number, y: number) {
  const b = S.ball, dx = x - b.x, dy = y - b.y, d2 = dx * dx + dy * dy || 1;
  return S.men.some((q) => { if (q.off || q.team === t) return false; const f = ((q.x - b.x) * dx + (q.y - b.y) * dy) / d2; return f > 0.08 && f < 0.92 && hyp(b.x + dx * f - q.x, b.y + dy * f - q.y) < 0.9; });
}
export function bestMate(S: State, m: Man, a: number): Man | null {
  let best: Man | null = null, bs = 1e9; for (const q of S.men) { if (q.off || q.team !== m.team || q === m || q.keeper) continue; const d = hyp(q.x - m.x, q.y - m.y), e = Math.abs(angDiff(a, Math.atan2(q.y - m.y, q.x - m.x))), s = d * (1 + e * 2.2) + (e > 1.2 ? 50 : 0); if (s < bs) { bs = s; best = q; } } return best;
}

/** Shout for it, to feet or into a space you point at. */
export function userCall(S: State, at?: { x: number; y: number }) {
  const m = S.men[S.you]; if (S.phase !== "play" || S.owner === m.id) return;
  S.call = { x: at?.x ?? m.x, y: at?.y ?? m.y, until: S.t + 2.6, space: !!at }; if (at) { m.act = "point"; m.actT = 0; }
  const o = S.owner >= 0 ? S.men[S.owner] : null; if (o && o.team === m.team) o.think = Math.min(o.think, 0.08); emit(S, at ? "point" : "call", { who: m.id });
  if (o && at && o.team === m.team && !o.keeper && hyp(o.x - S.ball.x, o.y - S.ball.y) < 1.6) {
    // he plays it there if he can see it
    const d = hyp(at.x - S.ball.x, at.y - S.ball.y), loft = laneBlocked(S, m.team, at.x, at.y) && d > 11; if (d < 42 && (!loft || o.sk.pass > 55) && pressure(S, o) < 0.85) { pass(S, o, { to: m.id, x: at.x, y: at.y, loft, through: true }); repath(S); }
  }
}

/** Whose turn it is, which is what the buttons follow. */
export type Side3 = "ball" | "attack" | "defend" | "loose";
export function mode(S: State): Side3 {
  const m = S.men[S.you], o = S.owner >= 0 ? S.men[S.owner] : null; if (S.phase === "dead" && S.restart) return S.restart.team !== m.team ? "defend" : S.restart.taker === S.you ? "ball" : "attack";
  if (o === m) return "ball"; if (o) return o.team === m.team ? "attack" : "defend"; if (S.pass) return S.men[S.pass.from].team === m.team ? "attack" : "defend"; return "loose";
}

export interface Target { id: number; x: number; y: number; p: number; loft: boolean; through: boolean }
/**
 * Who a pass would find: the man you are pushing towards, and of those the one
 * it would really reach. `ahead`: into the space in front of him instead.
 */
/** `only`: the man you are pointing at, if you are. */
export function passTarget(S: State, ahead: boolean, was = -1, only = -1): Target | null {
  const m = S.men[S.you], b = S.ball, cm = hyp(S.ctl.mx, S.ctl.my), a = cm > 0.2 ? Math.atan2(S.ctl.my, S.ctl.mx) : m.face, t = m.team; let best: Target | null = null, bs = 1e9;
  for (const q of S.men) {
    if (only >= 0 && q.id !== only) continue; if (q.off || q.team !== t || q === m || q.keeper && (ahead || U(t, b.y) > 45)) continue; const d = hyp(q.x - m.x, q.y - m.y); if (d < (ahead ? 6 : 2.5) || d > 46 || ahead && U(t, q.y) < U(t, m.y) - 5) continue; // nobody plays it off a man
    const offs = U(t, q.y) > Math.max(S.plan[t].line, U(t, b.y), 52.5) + 0.1; if (offs && S.phase === "play" && !S.lesson) continue;
    let x = q.x, y = q.y, p = 0.4, loft = false;
    if (ahead) { let bp = -9; const px0 = q.x, py0 = q.y; for (const bend of [0.72, 1, 0.45]) for (const more of [0.7, 1, 1.45]) { const g = goalY(t), gx = CX + (px0 - CX) * bend - px0, gy = g - py0, gd = hyp(gx, gy) || 1, room = clamp((5 + d * 0.16 + speedOf(q) * 0.7) * more, 4.5, 18), k = Math.min(room, Math.max(2, Math.abs(g - py0) - 7)), x1 = clamp(px0 + gx / gd * k, 2, W - 2), y1 = py0 + gy / gd * k; const D = hyp(x1 - b.x, y1 - b.y), late = 0.12 + S.help * 0.75; let foe = 9; for (const o of S.men) if (!o.off && o.team !== t) foe = Math.min(foe, reachTime(o, x1, y1, 0.4) + (o.keeper ? 0 : late * 0.8));
      const him = reachTime(q, x1, y1, 0.4); for (const l1 of D > 14 ? [false, true] : [false]) { const T = l1 ? clamp(him, 0.75 + D * 0.036, 1.1 + D * 0.05) : passTime(S, D, false), room1 = Math.min(foe - Math.max(T, him), l1 ? 9 : laneMargin(S, t, x1, y1, false, T) + late * 0.8 + 0.1), p1 = clamp(0.42 + room1 * 0.55, 0.05, 0.95) - (l1 ? 0.24 : 0) - Math.max(0, him - T - 0.8) * 0.15, v = Math.min(p1, 0.85) + k * 0.008; if (v > bp) { bp = v; p = clamp(p1, 0.05, 0.95); x = x1; y = y1; loft = l1; } } }
      if (q.run?.kind === "behind") p = Math.min(0.97, p + 0.08); }
    else { const o = passOption(S, m, q); if (o) { x = o.x; y = o.y; p = o.p; loft = o.loft; } else { const T = Math.min(1.6, passTime(S, d, false)); x = clamp(q.x + q.vx * T, 1, W - 1); y = clamp(q.y + q.vy * T, 1, L - 1); loft = laneBlocked(S, t, x, y) && d > 11; } }
    const e = Math.abs(angDiff(a, Math.atan2(y - m.y, x - m.x))), s = e * (cm > 0.2 ? 1.5 : 0.6) + d * 0.016 - Math.min(p, 0.75) * 1.5 - clamp(U(t, y) - U(t, m.y), -12, 25) * (ahead ? 0.02 : 0.006) + (e > 1.5 && cm > 0.2 ? 3 : 0) - (q.id === was ? 0.22 : 0);
    if (s < bs) { bs = s; best = { id: q.id, x, y, p, loft, through: ahead }; }
  }
  return best;
}
/** Play it to him. */
export function userPlay(S: State, a: Target, loft?: boolean): boolean {
  const m = S.men[S.you], q = S.men[a.id]; if (S.phase === "dead") { if (!canHit(S) || S.restart!.kind === "penalty") return false; begin(S); } else if (S.phase !== "play" || !(S.owner === m.id || canHit(S) && S.owner < 0)) return false;
  const b = S.ball, t = m.team, d = hyp(a.x - b.x, a.y - b.y), wide = Math.abs(b.x - CX) > 13 && U(t, b.y) > 80, inBox = U(t, a.y) > 88 && Math.abs(a.x - CX) < 14, high = loft ?? (a.loft || d > 36 || wide && inBox && d > 17), cross = wide && inBox && high;
  if (a.through || cross) q.run = { kind: "behind", x: a.x, y: a.y, from: S.t, until: S.t + 3.2 }; else q.run = null; if (a.through) q.burst = Math.max(q.burst, 0.8); // he's off
  pass(S, m, { to: q.id, x: a.x, y: a.y, loft: high, through: a.through, cross, meet: a.through ? reachTime(q, a.x, a.y, 0.3) + 0.05 : undefined, exact: true, act: Math.abs(angDiff(m.face, Math.atan2(a.y - m.y, a.x - m.x))) > 2.3 && d < 14 ? "backheel" : undefined }); S.lunge = null; S.lungeOk = S.t; repath(S); return true;
}

export type SkillCtx = "dummy" | "beat" | "knock" | "tackle" | "slide" | "none";
/** What the skill button would do now (it says so on the button). */
export function skillNow(S: State): SkillCtx {
  const m = S.men[S.you], o = S.owner >= 0 ? S.men[S.owner] : null; if (S.phase !== "play" || m.stun > 0 || S.slide) return "none";
  if (o === m) return S.lunge || nearest(S, m).d < 3.6 ? "beat" : "knock";
  if (o && o.team !== m.team && !o.keeper) { const d = hyp(S.ball.x - m.x, S.ball.y - m.y); return d < 2.8 ? "tackle" : d < 6 ? "slide" : "none"; }
  if (!o && S.pass && S.men[S.pass.from].team === m.team && hyp(S.ball.x - m.x, S.ball.y - m.y) < 14) return "dummy";
  return "none";
}
export function userSkill(S: State): SkillCtx {
  const c = skillNow(S), m = S.men[S.you], b = S.ball, cm = hyp(S.ctl.mx, S.ctl.my); if (c === "none" || m.cool > 0.2 && c !== "dummy" && c !== "beat") return "none";
  const dir = cm > 0.2 ? Math.atan2(S.ctl.my, S.ctl.mx) : m.face;
  if (c === "beat") move1(S, m, dir, cm > 0.2);
  else if (c === "knock") { const s = Math.max(speedOf(m), 4) + 5; b.vx = Math.cos(dir) * s; b.vy = Math.sin(dir) * s; b.x = m.x + Math.cos(dir) * 0.6; b.y = m.y + Math.sin(dir) * 0.6; m.cool = 0.42; m.burst = 0.9; m.act = "touch"; m.actT = 0; S.feet.kt = S.t; S.feet.job = 0; S.owner = -1; S.last = m.id; S.lastTeam = m.team; S.pass = null; S.lunge = null; repath(S); emit(S, "skill", { who: m.id, s: "knock" }); }
  else if (c === "tackle") userTackle(S);
  else if (c === "slide") userSlide(S);
  else if (c === "dummy") {
    S.dummy = S.t + 1; m.act = "feint"; m.actT = 0; emit(S, "dummy", { who: m.id });
    // it runs on to the next man, and whoever is marking you goes with you
    const v = Math.atan2(b.vy, b.vx); let q: Man | null = null, bd = 30; for (const c2 of S.men) if (!c2.off && c2.team === m.team && c2 !== m && !c2.keeper) { const d = hyp(c2.x - m.x, c2.y - m.y); if (d < bd && Math.abs(angDiff(v, Math.atan2(c2.y - m.y, c2.x - m.x))) < 0.7) { bd = d; q = c2; } }
    if (S.pass && q) S.pass.to = q.id; const n = nearest(S, m); if (n.m && n.d < 3 && rand(S) < 0.7) n.m.stun = Math.max(n.m.stun, 0.6);
  }
  return c;
}
/**
 * YOUR SKILL MOVES. Which one depends on where you push: across him is a
 * stepover, straight at him goes through his legs, back the way you came is a
 * drag-back. Done as he comes in (the red ring) it nearly always works; done
 * from nothing it is a gamble, and he reads the one you keep using.
 */
function move1(S: State, m: Man, dir: number, pushed: boolean) {
  const g = S.lunge, q = g ? S.men[g.by] : nearest(S, m).m; if (!q) return; const d = hyp(q.x - m.x, q.y - m.y), toQ = Math.atan2(q.y - m.y, q.x - m.x), off = angDiff(toQ, dir), side = Math.sign(off) || (rand(S) < 0.5 ? 1 : -1);
  const kind = !pushed ? "stepover" : Math.abs(off) > 2.1 ? "drag" : Math.abs(off) < 0.4 && d < 2.6 ? "nutmeg" : Math.abs(off) < 1.2 ? "stepover" : "cut";
  const won = sold(S, m, q, kind, g ? 1 : 0, d, side), a = kind === "drag" ? dir : kind === "nutmeg" ? toQ + side * 0.12 : kind === "cut" ? dir : toQ + side * 0.95, s = clamp(speedOf(m) + (kind === "drag" ? 0 : 1.6), 4.6, top(m) + 0.6), F = S.feet, right = angDiff(m.face, a) > 0 ? 1 : 0;
  m.act = kind === "drag" ? "dragback" : kind; m.actT = 0; if (kind === "stepover") F.over = 0; F.i = right; F.job = 9;
  m.face = a; m.vx = Math.cos(a) * s; m.vy = Math.sin(a) * s; m.cool = 0; m.burst = won ? 1 : 0.2;
  // he takes it with him, or (through the legs) it goes on ahead
  const v = s + (kind === "nutmeg" ? 3.4 : kind === "drag" ? 0.4 : 1.5); knock(S, m, Math.cos(a) * v, Math.sin(a) * v, 0, 0.1); F.nut = q.id; repath(S); if (!won) S.lunge = { by: q.id, t0: S.t, at: S.t + 0.24, vx: m.vx, vy: m.vy };
}
/** Does he fall for it? As he comes in (`red`) it nearly always works. He learns the man who is always doing it. */
type Sold = Trick | "cut" | "drag" | "nutmeg";
function sold(S: State, m: Man, q: Man, kind: Sold, red: number, d: number, side: number): boolean {
  S.habits.skill++; if (side * dirY(0) > 0) S.habits.left++; else S.habits.right++; const bored = clamp(S.habits.skill * 0.02, 0, 0.16);
  const base = { stepover: 0.64, cut: 0.7, drag: 0.82, nutmeg: 0.45, chop: 0.78, croqueta: 0.72, elastico: 0.74, rainbow: 0.52 }[kind], ring = { stepover: 0.95, cut: 0.96, drag: 0.97, nutmeg: 0.86, chop: 0.96, croqueta: 0.93, elastico: 0.95, rainbow: 0.84 }[kind];
  const won = rand(S) < (red ? ring : d > 3 ? 0.98 : clamp(base + (k01(m.sk.drib) - k01(q.sk.def)) * 0.6 + S.help * 0.12 - bored - (S.level - 1) * 0.3, 0.12, 0.95)); S.lunge = null;
  if (won) { S.lungeOk = S.t + 0.9 + S.help * 0.6; q.stun = Math.max(q.stun, 0.75 + rand(S) * 0.35); q.act = "stumble"; q.actT = 0; S.me.beaten++; emit(S, "beaten", { who: m.id, to: q.id, s: kind, team: m.team }); duel(S, m, q, true); }
  else emit(S, "skill", { who: m.id, to: q.id, team: m.team });
  return won;
}
/** The ball is there to be played with a foot. */
const atFeet = (S: State) => { const m = S.men[S.you], b = S.ball, d = hyp(b.x - m.x, b.y - m.y); return S.phase === "play" && m.stun <= 0 && (S.owner === m.id || S.owner < 0 && S.last === m.id && !S.shot && !S.pass && S.t - S.feet.kt < 1) && d < 1.3 && b.z < 0.46; };
/** A touch with one foot: this way, this hard (m/s on top of your run). It really goes, and you go after it. */
export function userTouch(S: State, a: number, v: number, foot: number): boolean {
  const m = S.men[S.you], F = S.feet; if (!Number.isFinite(a + v) || !atFeet(S) || F.on === MOVE) return false; S.owner = m.id; const rear = Math.abs(angDiff(m.face, a)) > 2.2;
  // moved off his line: whoever was sizing you up has to shift his feet first. Once: keep tapping and he waits for it
  if (Math.abs(angDiff(m.face, a)) > 0.4 && S.t - F.kt > 1.1) S.lungeOk = Math.max(S.lungeOk, S.t + 0.4 + S.help * 0.3 - (S.level - 1) * 0.5);
  S.straight = 0; S.wayA = undefined;
  F.on = PUSH; F.t = 0; F.a = angDiff(0, a); F.v = (rear ? 2.6 : clamp(v, 1.8, 4.6) * 1.35) * (speedOf(m) > 6.4 ? 1.2 : 1); while (F.v > 1.8 && hyp(m.vx + Math.cos(a) * F.v, m.vy + Math.sin(a) * F.v) > top(m) + 3.3) F.v -= 0.1; /* never one he can't catch himself */ F.i = foot ? 1 : 0; F.job = 9; F.tick = 0; m.shield = false; m.act = "touch"; m.actT = 0; m.burst = Math.max(m.burst, 0.25); S.me.touches++; return true;
}
/** It was the start of a roll after all: bring it back. */
export function userTake(S: State): boolean { const F = S.feet; if (F.on !== PUSH || F.t > 0.14 || S.owner !== S.you) return false; F.on = AT; return true; }
/** One of the five. `dir`: 1 to your right, -1 to your left. `f`: the way you faced when your thumbs began it. */
export function userTrick(S: State, k: Trick, dir: number, foot: number, f: number): boolean {
  const m = S.men[S.you], F = S.feet; if (!Number.isFinite(f) || !atFeet(S) || F.on === MOVE || k === "stepover" && F.over < 0.3) return false; S.owner = m.id; const sd = dir < 0 ? -1 : 1;
  // who it is for: the man coming in, or the nearest in front of you
  const g = S.lunge, n = g ? S.men[g.by] : S.men.filter((q) => !q.off && q.team !== m.team && !q.keeper && q.stun <= 0 && hyp(q.x - m.x, q.y - m.y) < 3.2 && Math.abs(angDiff(f, Math.atan2(q.y - m.y, q.x - m.x))) < 1.4).sort((p, q) => hyp(p.x - m.x, p.y - m.y) - hyp(q.x - m.x, q.y - m.y))[0];
  S.straight = 0; S.wayA = undefined; beginMove(S, m, k, sd, foot ? 1 : 0, angDiff(0, f)); F.job = 9; F.tick = 0; m.shield = false; m.act = k === "stepover" || k === "elastico" ? "stepover" : k === "chop" ? "cut" : "feint"; m.actT = 0; S.me.touches++;
  if (n) { const won = sold(S, m, n, k, g ? 1 : 0, hyp(n.x - m.x, n.y - m.y), sd); m.burst = won ? 0.9 : 0.2; F.nut = n.id; if (!won) S.lunge = { by: n.id, t0: S.t, at: S.t + 0.32, vx: m.vx, vy: m.vy }; } else { m.burst = Math.max(m.burst, 0.4); emit(S, "skill", { who: m.id, s: k, team: m.team }); }
  repath(S); return true;
}
/** Go for the ball, standing up. */
export function userTackle(S: State): boolean {
  const m = S.men[S.you], b = S.ball, o = S.owner >= 0 ? S.men[S.owner] : null; if (S.phase !== "play" || m.stun > 0 || m.cool > 0.05 || S.slide) return false; const d = hyp(b.x - m.x, b.y - m.y);
  if (!o || o.team === m.team || o.keeper || d > 3.1) return false; const behind = Math.abs(angDiff(o.face, Math.atan2(m.y - o.y, m.x - o.x))) > 2.2;
  { const a = Math.atan2(b.y - m.y, b.x - m.x), v = Math.max(speedOf(m), 3 + d * 2.2); m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; m.face = a; } m.act = "tackle"; m.actT = 0; m.cool = 0.4; const p = clamp(0.68 + (k01(m.sk.def) - k01(o.sk.drib)) * 0.3 + S.help * 0.24 - (behind ? 0.14 : 0) - (S.pal?.you === o.id ? 0.14 + (o.burst > 0 ? 0.25 : 0) + (o.shield ? 0.12 : 0) : 0) - Math.max(0, d - 1.6) * 0.2 - (S.level - 1) * 0.3, 0.2, 0.93);
  if (rand(S) < p) rob(S, m, o, false); else if (rand(S) < (behind ? 0.4 : 0.14)) foul(S, m, o, 0.3 + rand(S) * 0.3); else { m.stun = 0.35; emit(S, "miss-tackle", { who: m.id, to: o.id, team: m.team }); }
  return true;
}
/** Go to ground. Reaches further, but miss and you are out of it for a moment. */
export function userSlide(S: State): boolean {
  const m = S.men[S.you], b = S.ball; if (S.phase !== "play" || m.stun > 0 || S.slide || S.owner === m.id) return false;
  const d = hyp(b.x - m.x, b.y - m.y), T = clamp(d / 11, 0.05, 0.5), a = d < 8 ? Math.atan2(b.y + b.vy * T - m.y, b.x + b.vx * T - m.x) : m.face, v = Math.max(8.6, speedOf(m) + 1.6); m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; m.face = a; m.act = "slide"; m.actT = 0; m.cool = 0; S.slide = { until: S.t + 0.55, hit: false }; return true;
}

/** Pull back to shoot, then don't: whoever is closing you down may throw himself at it. */
export function userFake(S: State): number {
  const m = S.men[S.you]; if (S.owner !== m.id) return 0; let n = 0; m.act = "feint"; m.actT = 0; m.burst = 0.45; S.habits.fake++;
  for (const q of S.men) { if (q.off || q.team === m.team || q.keeper) continue; const d = hyp(q.x - m.x, q.y - m.y); if (d < 3.6 && q.stun <= 0 && rand(S) < clamp(0.62 - (S.habits.fake - 1) * 0.09 - k01(q.sk.def) * 0.15 + k01(m.sk.tech) * 0.15, 0.08, 0.8)) { q.act = d < 2.2 ? "slide" : "block"; q.actT = 0; q.stun = 0.75; n++; duel(S, m, q, true); if (n === 1) { S.me.beaten++; emit(S, "beaten", { who: m.id, to: q.id, s: "fake", team: m.team }); } } }
  return n;
}
export function userCelebrate(S: State, a: Man["act"]) { const m = S.men[S.you]; m.act = a; m.actT = 0; }
export { hold, markOffside, POST1, POST2 };
