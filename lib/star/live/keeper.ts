/**
 * LIVE MATCH: THE KEEPER. He never knows where you aimed: he sees the ball
 * leave the foot, reacts, and dives at his own speed and reach. On top of the
 * old keeper he also comes off his line, spreads himself at a man through on
 * goal (so he can be rounded or chipped), claims crosses, and spills a wet
 * ball. The far keeper is the same man turned round.
 */
import {
  BALL_R, CX, GOAL_H, L, POST1, POST2, W, U, angDiff, clamp, emit, gauss, hyp, k01, other, rand, reachTime,
  type Gk, type Man, type State,
} from "./base";
import { crossAt } from "./ball";

export const newGk = (): Gk => ({ mode: "set", t: 0, shot: 0, tx: CX, tz: 0.5, react: 0, x0: CX, stretch: 1, close: 0, y0: 1, side: 1, up: 0, prog: 0 });

/** Everything below thinks the goal is at y = 0; the keeper of the far goal is turned round and back. */
interface View { x: number; y: number; vx: number; vy: number }
const turn = <T extends View>(o: T, far: boolean): T => (far ? { ...o, x: W - o.x, y: L - o.y, vx: -o.vx, vy: -o.vy } : o);

export function keeperStep(S: State, k: Man, dt: number) {
  const g = k.gk!, far = k.team === 0, r = k01(k.sk.keep), b = turn(S.ball, far);
  // he, in his own goal's frame
  let x = far ? W - k.x : k.x, y = far ? L - k.y : k.y;
  const back = () => { k.x = far ? W - x : x; k.y = far ? L - y : y; };
  const faceBall = (rate = 9) => { const a = Math.atan2(S.ball.y - k.y, S.ball.x - k.x); k.face += clamp(angDiff(k.face, a), -rate * dt, rate * dt); };
  const glide = (tx: number, ty: number, v: number) => {
    const dx = tx - x, dy = ty - y, d = hyp(dx, dy), s = Math.min(v, d / Math.max(dt, 0.14)), gx = d > 1e-6 ? dx / d * s : 0, gy = d > 1e-6 ? dy / d * s : 0, e = Math.min(1, 9 * dt);
    let vx = far ? -k.vx : k.vx, vy = far ? -k.vy : k.vy;
    vx += (gx - vx) * e; vy += (gy - vy) * e; x += vx * dt; y += vy * dt; k.vx = far ? -vx : vx; k.vy = far ? -vy : vy; back();
  };
  g.t += dt;

  if (g.mode === "hold") { k.vx *= 0.9; k.vy *= 0.9; const want = far ? -Math.PI / 2 : Math.PI / 2; k.face += clamp(angDiff(k.face, want), -4 * dt, 4 * dt); return; }
  if (g.mode === "down") { k.vx = 0; k.vy = 0; if (g.t > 0.95) { g.mode = "set"; g.prog = 0; } return; }

  // a new shot: one look at it
  const sh = S.shot && S.shot.by >= 0 && S.men[S.shot.by].team !== k.team ? S.shot : null;
  if (sh && sh.seq !== g.shot && (g.mode === "set" || g.mode === "rush")) {
    g.shot = sh.seq;
    // from distance he drops back to his line and meets it there
    const long = b.vy < -3 && (b.y - y) / -b.vy > 0.8, yp = long ? Math.min(y, 0.9) : y, X = b.vy < -3 && b.y > yp ? crossAt(S.ball, { wet: S.rain, wear: S.wear }, far ? L - yp : yp) : null, G = X ? crossAt(S.ball, { wet: S.rain, wear: S.wear }, far ? L : 0) : null, T = X ? X.t : -1;
    if (T > 0 && T < 3) {
      const lx = far ? W - X!.x : X!.x, lz = X!.z, gx = G ? (far ? W - G.x : G.x) : lx, gz = G?.z ?? lz;
      if ((lx > POST1 - 0.7 && lx < POST2 + 0.7 || gx > POST1 - 0.5 && gx < POST2 + 0.5) && gz < GOAL_H + 0.45) {
        g.close = clamp((11 - hyp(b.x - x, b.y - y)) / 5, 0, 1);
        const pen = sh.kind === "penalty";
        g.react = (pen ? 0.02 : 0.3 - g.close * 0.1) - r * 0.09 + Math.abs(gauss(S)) * 0.1;
        const knuckle = S.ball.knuckle ? 0.45 : 0, seen = screened(S, k) * 0.11;
        g.react += seen + clamp(Math.abs(S.ball.spin) * clamp(T - 0.4, 0, 0.5) * 0.3, 0, 0.05); // a bender looks like it is going wide
        const rush = clamp(1 - T / 0.7, 0, 1);
        let read = gauss(S) * (0.98 - r * 0.42 + rush * 0.45 + knuckle) * clamp(0.75 / T, 0.4, 1);
        if (sh.by === S.you) read -= learned(S, lx, pen) * (0.1 + r * 0.1);
        g.tx = clamp(lx + read, POST1 - 0.7, POST2 + 0.7); g.tz = clamp(lz, 0.2, GOAL_H + 0.2);
        if (pen) {
          // he has to go before he knows: he guesses, a little better if he has seen you before
          const know = clamp(0.36 + r * 0.16 + penRead(S, sh.by, lx) * 0.16, 0.2, 0.75);
          if (rand(S) > know && !S.practice) g.tx = CX + (lx > CX ? -1 : 1) * (rand(S) < 0.25 ? 0 : 2.2);
        }
        g.x0 = x; g.y0 = yp; g.t = 0; g.prog = 0; g.stretch = clamp(1 + gauss(S) * 0.13 + clamp((T - 0.78) * 1.3, 0, 0.55), 0.6, 1.6); // a long one gives him time to shuffle across first
        g.side = Math.sign(g.tx - x) || 1; g.up = clamp((g.tz - 0.4) / 2, 0, 1);
        g.mode = Math.abs(g.tx - x) < 0.72 && g.tz < 1.95 ? "block" : "dive";
        // a long one: he watches it, then goes
        g.react = Math.max(g.react, T - 0.68);
      }
    }
  }

  if (g.mode === "block" || g.mode === "dive") {
    faceBall(5);
    const dive = g.mode === "dive", go = g.t > g.react;
    if (y > g.y0 && b.y > 6) { y = Math.max(g.y0, y - 4 * dt); back(); }
    if (go) {
      const reach = (0.66 + r * 1.12 + g.close * 0.4) * g.stretch, v = dive ? 3.9 + r * 1.9 + g.close * 1.7 : 2.6 + r * 1.2;
      const want = dive ? clamp(g.tx - g.side * 0.72, g.x0 - reach, g.x0 + reach) : g.tx;
      x += clamp(want - x, -v * dt, v * dt); k.vx = 0; k.vy = 0; back();
      if (dive) { g.prog = clamp((g.t - g.react) / 0.34, 0, 1); if (k.act !== "dive") { k.act = "dive"; k.actT = 0; } }
    }
    const hx = x + (dive ? g.side * 0.72 * g.prog * g.stretch : 0), hz = dive ? 0.6 + (Math.min(g.tz, 2.5 - Math.abs(hx - g.x0) * 0.12) - 0.6) * g.prog : clamp(g.tz, 0.3, 2);
    const dH = hyp(b.x - hx, b.y - y, b.z - hz), dB = hyp(b.x - x, b.y - y, Math.max(0, b.z - (dive ? 0.9 : 1.8)));
    const grab = (dive ? 0.42 : 0.5) + r * 0.18;
    if (b.vy < 1 && k.cool <= 0 && (dH < grab || dB < 0.4)) { save(S, k, dH < grab * 0.75, far ? -g.side : g.side, dive); return; }
    if (g.t > g.react + (dive ? 1.0 : 1.4) || b.y < y - 1 || (b.vy > 1 && g.t > 0.3)) { if (dive && g.prog > 0.1) { g.mode = "down"; g.t = 0; } else { g.mode = "set"; g.prog = 0; } }
    return;
  }

  // ── on his feet: where to be ──
  const own = S.owner >= 0 ? S.men[S.owner] : null, foe = own && own.team !== k.team ? own : null, near = hyp(b.x - x, b.y - y), bs = hyp(b.vx, b.vy);
  const inBox = b.y < 15.5 && Math.abs(b.x - CX) < 19;
  const setPiece = S.phase !== "play";
  // through on goal, nobody between: he comes
  let come = false, tx = 0, ty = 0;
  if (!setPiece && foe && b.y < 24 && Math.abs(b.x - CX) < 17) {
    let cover = 0; for (const q of S.men) if (!q.off && q.team === k.team && !q.keeper) { const f = turn({ x: q.x, y: q.y, vx: 0, vy: 0 }, far); if (f.y < b.y - 0.5 && Math.abs(f.x - b.x) < 5 + b.y * 0.2) cover++; }
    if (!cover) {
      come = true;
      // he narrows the angle, but not so far he is chipped every time
      const d = hyp(b.x - CX, b.y), out = clamp(d * 0.42, 1.2, 7.5); tx = CX + (b.x - CX) / d * out; ty = b.y / d * out;
      const touchGap = hyp(S.ball.x - foe.x, S.ball.y - foe.y);
      if (near < 2.5 && touchGap > 0.75 || near < 1.5) { tx = b.x + b.vx * 0.12; ty = Math.max(0.4, b.y + b.vy * 0.12); }
    }
  }
  // a loose ball he can win
  if (!setPiece && !own && !sh && b.y < 20 && Math.abs(b.x - CX) < 20) {
    const T = Math.min(1.6, near / 7), px = b.x + b.vx * T * 0.9, py = Math.max(0.5, b.y + b.vy * T * 0.9), ox = far ? W - px : px, oy = far ? L - py : py;
    let foeT = 9; for (const q of S.men) if (!q.off && q.team !== k.team) foeT = Math.min(foeT, reachTime(q, ox, oy));
    const mine = hyp(px - x, py - y) / 6.2 + 0.1;
    const high = b.z > 1 || b.vz > 1;
    if (!high && mine < foeT - 0.12 && py < 17) { come = true; tx = px; ty = py; }
    // a cross dropping near him
    if (high && S.pass && S.lastTeam !== k.team) {
      const td = dropTime(b.z, b.vz, 2.2), qx = b.x + b.vx * td, qy = b.y + b.vy * td;
      if (qy > -0.5 && qy < 6 + r * 2.5 && Math.abs(qx - CX) < 6 + r * 2 && hyp(qx - x, qy - y) / 5.2 < td + 0.1) { come = true; tx = qx; ty = Math.max(0.5, qy); }
    }
  }
  if (come) { g.mode = "rush"; faceBall(); glide(tx, ty, 6 + r * 1.3); }
  else {
    g.mode = "set"; faceBall();
    const d = hyp(b.x - CX, Math.max(1, b.y)), out = clamp(d * (b.y > 45 ? 0.22 : 0.1), 0.6, b.y > 45 ? 15 : 2.6);
    let sx = clamp(CX + (b.x - CX) / d * out, POST1 + 0.45, POST2 - 0.45), sy = Math.max(0.5, Math.max(1, b.y) / d * out);
    if (S.restart?.kind === "penalty" && S.restart.team !== k.team) { sx = CX; sy = 0.3; }
    glide(sx, sy, hyp(sx - x, sy - y) > 3 ? 5.5 : 2.6 + r * 1.3);
  }

  // hands
  if (k.cool > 0 || setPiece) return;
  const reach = g.mode === "rush" ? 1.0 + r * 0.25 : 1.05;
  if (near < reach && b.z < 2.75 && (!own || foe) && inBox && b.y < 16.5 && !(S.lastTeam === k.team && S.pass && S.pass.to === k.id && b.z < 0.4)) {
    if (foe) {
      // at your feet: clean if the ball is away from your boot, else you ride it (or he brings you down)
      const gap = hyp(S.ball.x - foe.x, S.ball.y - foe.y), p = clamp(0.32 + (gap - 0.5) * 0.65 + (r - k01(foe.sk.drib)) * 0.5, 0.12, 0.85);
      k.cool = 0.85; k.act = "smother"; k.actT = 0;
      if (rand(S) < p) hold(S, k);
      else { g.mode = "down"; g.t = 0.15; if (foe.id === S.you) S.me.beaten++; emit(S, "beaten", { who: foe.id, to: k.id, team: foe.team }); }
      return;
    }
    if (bs > 15 + r * 9 && !S.pass) { save(S, k, false, Math.sign(b.vx) || 1, false); return; }
    // a high one in a crowd: hold it or punch it
    if (b.z > 1.7) {
      let crowd = 0; for (const q of S.men) if (!q.off && q.team !== k.team && hyp(q.x - k.x, q.y - k.y) < 2) crowd++;
      if (rand(S) < 0.16 + crowd * 0.13 - r * 0.12 + S.rain * 0.15) { punch(S, k); return; }
      k.act = "catch"; k.actT = 0;
    } else if (g.mode === "rush") { k.act = "smother"; k.actT = 0; } else { k.act = "catch"; k.actT = 0; }
    hold(S, k);
  }
}

/** Seconds until it drops to height z. */
export function dropTime(z0: number, vz: number, z: number) { const d = vz * vz + 2 * 9.8 * (z0 - z); return d < 0 ? 0 : (vz + Math.sqrt(d)) / 9.8; }

/** Bodies between him and the ball as it is struck: he sees it late. */
function screened(S: State, k: Man) {
  const b = S.ball, dx = b.x - k.x, dy = b.y - k.y, d2 = dx * dx + dy * dy || 1; let n = 0;
  for (const q of S.men) { if (q.off || q === k || q.id === S.last) continue; const f = ((q.x - k.x) * dx + (q.y - k.y) * dy) / d2; if (f > 0.1 && f < 0.95 && hyp(k.x + dx * f - q.x, k.y + dy * f - q.y) < 0.55) n++; }
  return Math.min(2, n);
}
/** DEFENDERS LEARN YOU: he has seen which side you like. -1..1 pull towards it. */
function learned(S: State, lx: number, pen: boolean) {
  const h = S.habits, n = h.shotL + h.shotR; if (pen || n < 3) return 0;
  const bias = (h.shotR - h.shotL) / n; return lx > CX ? -bias * 0.9 : bias * 0.9;
}
function penRead(S: State, by: number, lx: number) {
  if (by !== S.you) return 0;
  const h = S.habits, n = h.penL + h.penR + h.penC; if (!n) return 0;
  const same = lx < CX - 1 ? h.penL : lx > CX + 1 ? h.penR : h.penC; return (same / n - 0.33) * Math.min(1.5, n);
}

export function hold(S: State, k: Man) {
  const b = S.ball; S.owner = k.id; S.ownT = S.t; S.last = k.id; S.lastTeam = k.team; S.offs = [];
  if (S.shot && S.men[S.shot.by].team !== k.team && !S.shot.saved) { S.shot.saved = true; if (S.shot.on) S.stats[k.team].saves++; emit(S, "save", { who: k.id, team: k.team, s: "held" }); }
  else emit(S, "catch", { who: k.id, team: k.team });
  S.shot = null; S.pass = null; b.vx = b.vy = b.vz = 0; b.spin = 0; b.knuckle = 0; k.gk!.mode = "hold"; k.gk!.t = 0;
}

function save(S: State, k: Man, clean: boolean, side: number, dived: boolean) {
  const b = S.ball, r = k01(k.sk.keep), sp = hyp(b.vx, b.vy, b.vz), g = k.gk!;
  const spill = S.rain * 0.3;
  const parry = S.practice && S.shot?.kind === "penalty";
  if (!parry && clean && sp < 13 + r * 12 && rand(S) < 0.4 + r * 0.5 - spill) { k.act = dived ? "dive" : "catch"; if (!dived) k.actT = 0; hold(S, k); if (dived) { g.mode = "hold"; g.t = -0.6; } return; }
  if (S.shot && !S.shot.saved) { S.shot.saved = true; if (S.shot.on) S.stats[k.team].saves++; }
  emit(S, S.rain > 0.3 && clean ? "spill" : "save", { who: k.id, team: k.team, s: dived ? "dive" : "block" });
  const out = k.team === 0 ? -1 : 1; // up the pitch from his goal
  const strong = !parry && rand(S) < (S.practice ? 0.4 + r * 0.4 : 0.66 + r * 0.28);
  // a good hand sends it wide or behind; a weak one drops it in front
  b.vx = side * (strong ? 5 + rand(S) * 6 : 1.5 + rand(S) * 3) + b.vx * 0.12;
  b.vy = strong ? out * (rand(S) * 4 - 3.4) : out * (2 + rand(S) * 4); b.vz = 1 + rand(S) * 3; b.spin = 0; b.knuckle = 0;
  // Penalty rebound: it comes back out near you, and the taker is still off balance
  if (parry) { const y = S.men[S.you], tx = y.x + (y.x > CX ? -1.5 : 1.5), ty = y.y + out * 3, d = Math.max(1, hyp(tx - b.x, ty - b.y)); b.vx = (tx - b.x) / d * 7; b.vy = (ty - b.y) / d * 7; b.vz = 1.5; const w = S.shot ? S.men[S.shot.by] : null; if (w && !w.you) w.stun = 1.3; }
  S.last = k.id; S.lastTeam = k.team; S.pass = null; S.offs = S.offs.filter((i) => S.men[i].team !== k.team);
  k.cool = 0.55; g.mode = dived ? "down" : "set"; g.t = 0; if (!dived) { k.act = "block"; k.actT = 0; }
}
function punch(S: State, k: Man) {
  const b = S.ball, out = k.team === 0 ? -1 : 1, a = (rand(S) - 0.5) * 1.6, s = 10 + rand(S) * 6;
  b.vx = Math.sin(a) * s; b.vy = out * Math.cos(a) * s; b.vz = 4 + rand(S) * 2; b.spin = 0; S.last = k.id; S.lastTeam = k.team; S.pass = null; S.shot = null;
  k.cool = 0.7; k.act = "punch"; k.actT = 0; emit(S, "save", { who: k.id, team: k.team, s: "punch" });
}
/** Would his side rather he stayed? (He goes up for a last-minute corner.) */
export const goesUp = (S: State, k: Man) => S.restart?.kind === "corner" && S.restart.team === k.team && S.lastMinute && S.score[k.team] < S.score[other(k.team)] && U(k.team, S.restart.y) > 90;
