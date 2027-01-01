/**
 * LIVE MATCH: THE BRAINS. How the other 21 think.
 *  - Shape: each side keeps a shape that slides with the ball.
 *  - Runs: team-mates choose one (behind, short, overlap, near post, far post,
 *    edge of the box, or drag a man away), hold it onside, and stop when the
 *    pass is not on.
 *  - The man on the ball weighs up shooting, every pass, and carrying it, and
 *    does the best one he can see.
 *  - Defenders: one goes to the ball, one covers, the rest mark goal-side and
 *    hold a line. Weaker ones react late and lose their man.
 */
import {
  BOX_HALF, CX, L, U, V, W, Xof, Yof, angDiff, clamp, dirY, emit, gauss, goalY, hyp, k01, lerp, openXg, other, rand, reachTime, sig, speedOf,
  threat, top, type Man, type Role, type RunKind, type Side, type State,
} from "./base";
import { rollSpeed, type PathPt } from "./ball";
import { clear, ground, laneMargin, nearest, offLine, pass, passArrive, passTime, pressure, shoot, type ShotAsk } from "./kicks";

/** Home position across the pitch, from a side's own left. */
const HOME: Record<Role, number> = { GK: 34, LB: 9, LCB: 26, RCB: 42, RB: 59, DM: 34, LCM: 22, RCM: 46, LW: 9, ST: 34, RW: 59 };
const isDef = (r: Role) => r === "LB" || r === "LCB" || r === "RCB" || r === "RB";
const isCb = (r: Role) => r === "LCB" || r === "RCB";
const isMid = (r: Role) => r === "DM" || r === "LCM" || r === "RCM";
const isFwd = (r: Role) => r === "LW" || r === "ST" || r === "RW";

export function makePlan(S: State, path: PathPt[]) {
  for (const t of [0, 1] as Side[]) {
    const p = S.plan[t], own = S.owner >= 0 ? S.men[S.owner] : null;
    p.hasBall = own ? own.team === t : S.pass ? S.men[S.pass.from].team === t : S.lastTeam === t;
    p.line = offLine(S, t);
    // who goes to the ball
    let a = -1, b = -1, ta = 99, tb = 99;
    for (const m of S.men) {
      if (m.off || m.team !== t || m.keeper || (m.you && S.human) || m.id === S.pal?.you) continue;
      let need = 99;
      if (own) need = reachTime(m, own.x + own.vx * 0.3, own.y + own.vy * 0.3) + (own.team !== t && U(t, m.y) > U(t, own.y) + 1 ? 0.7 : 0);
      else {
        const at = meet(S, m, path); need = at.t + (S.offs.includes(m.id) ? 50 : 0);
        if (S.pass?.to === m.id) need -= 0.5;
      }
      if (need < ta) { b = a; tb = ta; a = m.id; ta = need; } else if (need < tb) { b = m.id; tb = need; }
    }
    // stick with the man already going unless someone is clearly quicker
    if (p.chase >= 0 && p.chase !== a && p.chase === b && tb < ta + 0.18) { b = a; a = p.chase; }
    p.chase = a; p.chase2 = b;
    if (!p.hasBall) mark(S, t);
  }
}

/** Where, and how soon, a man can get to a loose ball. */
export function meet(S: State, m: Man, path: PathPt[], maxZ = 1.9): PathPt {
  for (const s of path) {
    if (s.z > maxZ || s.x < -0.5 || s.x > W + 0.5 || s.y < -0.5 || s.y > L + 0.5) continue;
    if (reachTime(m, s.x, s.y, 0.7) <= s.t + 0.06) return s;
  }
  const e = path[path.length - 1]; return { ...e, x: clamp(e.x, 0, W), y: clamp(e.y, 0, L), t: Math.max(3, reachTime(m, e.x, e.y)) };
}

/** Each dangerous attacker gets the nearest free man, goal-side. */
function mark(S: State, t: Side) {
  const o = other(t), p = S.plan[t]; p.marks = [];
  const threats = S.men.filter((m) => !m.off && m.team === o && !m.keeper && m.id !== S.owner && U(t, m.y) < 58).sort((a, b) => U(t, a.y) - U(t, b.y)).slice(0, 7);
  const free = S.men.filter((m) => !m.off && m.team === t && !m.keeper && m.id !== p.chase && !(m.you && S.human) && m.id !== S.pal?.you && !isFwd(m.role));
  for (const f of free) f.mark = -1;
  for (const a of threats) {
    let best: Man | null = null, bs = 14;
    for (const f of free) {
      if (f.mark >= 0) continue;
      const zone = Math.abs(V(t, a.x) - HOME[f.role]) * 0.22;
      let s = hyp(f.x - a.x, f.y - a.y) + zone + (isDef(f.role) ? 0 : 3);
      if (a.id === S.you && f.id === S.rival) s -= S.way?.shadow ? 30 : 7;
      if (s < bs) { bs = s; best = f; }
    }
    if (best) { best.mark = a.id; p.marks.push(best.id); }
  }
}

/** Where a man stands when he has nothing special to do. */
export function shape(S: State, m: Man): { x: number; y: number } {
  const t = m.team, p = S.plan[t], bu = clamp(U(t, S.ball.y), 0, L), bv = clamp(V(t, S.ball.x), 0, W), h = HOME[m.role];
  let u = 30, v = h;
  const ownSide = (h < 34) === (bv < 34);
  if (p.hasBall) {
    const def = clamp(bu - 27, 14, 58);
    if (isCb(m.role)) { u = def; v = lerp(h, bv, 0.18); }
    else if (isDef(m.role)) { u = def + (ownSide ? 20 : 9); v = lerp(h, 34, ownSide ? 0 : 0.35); }
    else if (m.role === "DM") { u = clamp(bu - 13, 22, 74); v = lerp(34, bv, 0.45); }
    else if (isMid(m.role)) { u = clamp(bu + (ownSide ? 2 : 7), 30, 90); v = lerp(h, bv, 0.3); if (bu > 76) u = Math.min(u, 88); }
    else {
      u = Math.min(p.line - 0.7, clamp(bu + (m.role === "ST" ? 17 : 13), 46, 98)); v = m.role === "ST" ? lerp(34, bv, 0.25) : lerp(h, bv, 0.12);
      if (bu > 74 && m.role !== "ST" && !ownSide) v = lerp(h, 34, 0.55);
      if (bu > 80 && m.role === "ST") v = 34 + (bv < 34 ? 3 : -3);
    }
  } else {
    const line = clamp((bu < 34 ? bu * 0.62 - 1 : bu - 17) + (t === 1 ? (S.way?.line ?? 0) * clamp((bu - 20) / 25, 0, 1) : 0), 6.5, 50);
    const pinch = (base: number) => 34 + (base - 34) * 0.62 + (bv - 34) * 0.42;
    if (isDef(m.role)) { u = line + (isCb(m.role) ? 0 : 0.8); v = pinch(h); }
    else if (m.role === "DM") { u = line + 8.5; v = lerp(34, bv, 0.55); }
    else if (isMid(m.role)) { u = line + 11.5; v = pinch(h); }
    else if (m.role === "ST") { u = Math.max(line + 24, bu + 4); v = lerp(34, bv, 0.4); u = clamp(u, 34, 66); }
    else { u = line + 15; v = pinch(h); }
  }
  // a man short: the front three drop in and everyone tucks up
  const short = S.men.filter((q) => q.team === t && q.off).length; if (short && !p.hasBall) { u -= 2; v = lerp(v, 34, 0.12); }
  return { x: Xof(t, clamp(v, 2.5, W - 2.5)), y: Yof(t, clamp(u, 3, 101)) };
}

const go = (m: Man, x: number, y: number, sp: number, lx?: number, ly?: number) => { m.tx = clamp(x, 0.4, W - 0.4); m.ty = clamp(y, -0.5, L + 0.5); m.sp = sp; m.look = lx !== undefined; if (lx !== undefined) { m.lx = lx; m.ly = ly!; } };

/** One man's thinking, a few times a second. */
export function think(S: State, m: Man, path: PathPt[]) {
  const t = m.team, p = S.plan[t], own = S.owner >= 0 ? S.men[S.owner] : null, b = S.ball, tp = top(m);
  if (m.id === S.owner) { onBall(S, m); return; }
  // a ball coming to him, or his to win
  if (!own) {
    // a pass to you or from you: the other side needs a moment to read it, longer on easy
    if (S.human && t === 1 && S.pass && (S.pass.to === S.you || S.pass.from === S.you) && S.men[S.pass.from].team === 0 && S.t - S.pass.t < 0.12 + S.help * (S.pass.through ? 0.75 : 0.5)) return;
    const mine = S.pass?.to === m.id, chaser = p.chase === m.id || (p.chase2 === m.id && !p.hasBall && S.quiet < 90);
    if ((mine || chaser) && !S.offs.includes(m.id)) {
      // offered to you: he leaves it
      const you = S.men[S.you];
      if (!(S.human && you && you.team === t && S.pass?.to === you.id && !mine)) {
        const at = meet(S, m, path); go(m, at.x, at.y, tp); m.run = null;
        if (p.chase2 === m.id && !mine) { const a = Math.atan2(goalY(other(t)) - at.y, CX - at.x); go(m, at.x + Math.cos(a) * 5, at.y + Math.sin(a) * 5, tp * 0.9, b.x, b.y); }
        return;
      }
    }
  }
  if (p.hasBall) attack(S, m, own, path); else defend(S, m, own, path);
}

// ─────────────────────────────── without the ball, attacking ───────────────────────────────

function attack(S: State, m: Man, own: Man | null, path: PathPt[]) {
  const t = m.team, p = S.plan[t], b = S.ball, bu = U(t, b.y), tp = top(m); void path;
  const home = shape(S, m), u = U(t, m.y);
  // you have it: the two nearest always show for you, one each side, somewhere you can really find them
  if (own?.you && S.human && S.phase === "play") {
    // the passing lesson: he stands off in front of you, always in the picture, and shifts about a little
    if (S.lesson === "pass") { const x = clamp(own.x + 4 + Math.sin(S.t * 0.5) * 3, 6, 62), u = clamp(U(t, own.y) + 12, 30, 96), d = hyp(x - m.x, Yof(t, u) - m.y); m.run = null; go(m, x, Yof(t, u), d > 4 ? tp : d > 1.5 ? 5 : 2, b.x, b.y); return; }
    // and one man is always looking to run in behind: the furthest forward you could reach
    let ahead: Man | null = null, hs = -99; for (const q of S.men) if (!q.off && q.team === t && !q.keeper && !q.you && !isCb(q.role)) { const h = U(t, q.y) - bu, w = hyp(q.x - own.x, q.y - own.y), v = Math.min(h, 24) - Math.abs(q.x - own.x) * 0.35 + (q.run?.kind === "behind" ? 5 : 0); if (h > -4 && w < 38 && w > 5 && v > hs) { hs = v; ahead = q; } }
    if (ahead === m && bu > 34) { if (m.runCool > 0.45) m.runCool = 0.45; if (!m.run && m.runCool <= 0) { const from = V(t, m.x), to = lerp(from, 34, 0.35) + (rand(S) - 0.5) * 8; m.run = { kind: "behind", x: Xof(t, clamp(to, 6, 62)), y: Yof(t, Math.min(98, Math.max(p.line, bu) + 16)), from: S.t, until: S.t + 3 }; } }
    // you're in their third: two more get into the box, one at each post
    if (bu > 72 && m !== ahead && (isFwd(m.role) || m.role === "LCM" || m.role === "RCM")) {
      const box = S.men.filter((q) => !q.off && q.team === t && !q.you && q !== ahead && (isFwd(q.role) || q.role === "LCM" || q.role === "RCM")).sort((a, c) => U(t, c.y) - U(t, a.y)).slice(0, 2), k = box.indexOf(m);
      if (k >= 0) { const side = V(t, m.x) < V(t, box[1 - k]?.x ?? 34) ? -1 : 1, v = 34 + side * 5.5 + Math.sin(S.t * 1.4 + m.id) * 1.8, x = Xof(t, v), y = Yof(t, clamp(Math.min(Math.max(p.line, bu) - 0.6, 97 + Math.cos(S.t * 1.1 + m.id)), 74, 98)); m.run = null; go(m, x, y, hyp(x - m.x, y - m.y) > 3 ? tp : 4.5, b.x, b.y); return; }
    }
    const near = S.men.filter((q) => !q.off && q.team === t && !q.keeper && !q.you && q !== ahead && !(q.run?.kind === "behind" && U(t, q.y) > bu + 6)).sort((a, c) => hyp(a.x - own.x, a.y - own.y) - hyp(c.x - own.x, c.y - own.y)).slice(0, bu > 72 ? 1 : 2 + (S.help > 0.8 ? 1 : 0)), i = near.indexOf(m);
    if (i >= 0 && m !== ahead) {
      // they never settle: every second and a half or so he looks for a new angle
      const want = m.id * 2.4 + Math.floor(S.t / 1.6 + m.id * 0.37) * 2.1; let bx = m.x, by = m.y, bs = -99; const up = Math.atan2(dirY(t), 0), taken = near.filter((q) => q !== m);
      for (let k = 0; k < 14; k++) for (const r of [8.5, 13]) {
        const a = up + (k / 14) * Math.PI * 2, x = own.x + own.vx * 0.5 + Math.cos(a) * r, y = own.y + own.vy * 0.5 + Math.sin(a) * r; if (x < 3 || x > W - 3 || y < 3 || y > L - 3 || U(t, y) > Math.max(p.line, bu, 52.5) - 0.5) continue;
        let gap = 9; for (const f of S.men) if (!f.off && f.team !== t) gap = Math.min(gap, hyp(f.x - x, f.y - y));
        let s = clamp(laneMargin(S, t, x, y, false, r / 13), -0.6, 0.5) * 3 + Math.min(gap, 5) * 0.42 - hyp(x - m.x, y - m.y) * 0.13 + Math.cos(a - up) * 0.35 + Math.cos(a - want) * 1.5; for (const q of taken) s -= clamp(9 - hyp(q.x - x, q.y - y), 0, 9) * 0.22; if (s > bs) { bs = s; bx = x; by = y; }
      }
      m.run = null; const d = hyp(bx - m.x, by - m.y); go(m, bx, by, d > 5 ? tp * 0.92 : d > 1.5 ? 5.4 : 3, b.x, b.y); return;
    }
  }
  if (m.run) {
    const r = m.run, age = S.t - r.from;
    const dead = S.t > r.until || !own && !S.pass;
    if (dead) { m.run = null; m.runCool = 0.9 + rand(S) * 1.8; }
    else {
      let x = r.x, y = r.y;
      if (r.kind === "behind") {
        // bend along the line until it is played, then go
        const waiting = !(S.pass && S.pass.to === m.id) && u > p.line - 1.6 && U(t, y) > p.line;
        if (waiting) { y = Yof(t, p.line - 0.45 - (1 - k01(m.sk.tech)) * 0.5); x = m.x + (r.x - m.x) * 0.55; go(m, x, y, tp * 0.72, b.x, b.y); if (age > 1.5) { m.run = null; m.runCool = 1.2 + rand(S); } return; }
      }
      go(m, x, y, r.kind === "short" ? tp * 0.72 : r.kind === "edge" ? tp * 0.75 : tp * 0.96); return;
    }
  }
  if (own && m.runCool <= 0 && own.id !== m.id) { const r = pickRun(S, m, own); if (r) { m.run = r; return; } m.runCool = 0.35 + rand(S) * 0.5; }
  // hold the shape, but find a gap: step off the nearest man
  let { x, y } = home;
  const n = nearest(S, m); if (n.m && n.d < 3.2 && !isCb(m.role)) { const a = Math.atan2(m.y - n.m.y, m.x - n.m.x); x += Math.cos(a) * 3; y += Math.sin(a) * 2; }
  // off the ball he drifts, drops and drags his man about rather than waiting on his mark
  if (own && !isCb(m.role)) { x += Math.sin(S.t * 0.75 + m.id * 1.9) * 4.5; y += Math.cos(S.t * 0.6 + m.id * 2.7) * 4; }
  if (U(t, y) > p.line - 0.4 && bu < p.line) y = Yof(t, p.line - 0.7);
  // give the man on the ball someone to give it to
  if (own && isMid(m.role) && hyp(m.x - own.x, m.y - own.y) > 17) { x = lerp(x, own.x, 0.25); y = lerp(y, own.y, 0.2); }
  const d = hyp(x - m.x, y - m.y); go(m, x, y, d > 9 ? tp * 0.8 : d > 3 ? 4.2 : 2.2, b.x, b.y);
}

export function pickRun(S: State, m: Man, own: Man): Run | null {
  const t = m.team, p = S.plan[t], bu = U(t, own.y), bv = V(t, own.x), u = U(t, m.y), v = V(t, m.x);
  const R = (kind: RunKind, vv: number, uu: number, dur: number): Run => ({ kind, x: Xof(t, clamp(vv, 1.5, W - 1.5)), y: Yof(t, clamp(uu, 4, 102)), from: S.t, until: S.t + dur });
  const going = S.men.filter((q) => q.team === t && q.run && q !== m).length; if (going > 3) return null;
  const facing = Math.abs(angDiff(own.face, Math.atan2(goalY(t) - own.y, CX - own.x))) < 1.9, free = pressure(S, own) < 0.65, roll = rand(S), boost = Math.max(0, S.momentum * (t === 0 ? 1 : -1)) * 0.15;
  const wide = bv < 17 || bv > 51;
  // into the box when it is out wide
  if (bu > 72 && wide && (isFwd(m.role) || m.role === "LCM" || m.role === "RCM") && roll < 0.75 + boost) {
    const near = bv < 34 ? 30.5 : 37.5, far = bv < 34 ? 40.5 : 27.5;
    if (m.role === "ST") return R(rand(S) < 0.55 ? "near" : "far", rand(S) < 0.55 ? near : 34, 99.5, 2.2);
    if (isFwd(m.role)) return Math.abs(v - bv) < 16 ? null : R("far", far, 98.5, 2.4);
    return R("edge", 34 + (rand(S) - 0.5) * 14, 87 + rand(S) * 3, 2.4);
  }
  if (isFwd(m.role) && facing && free && p.line < 97 && u > p.line - 16 && roll < 0.7 + boost) {
    const gap = v + (rand(S) - 0.5) * 12 + (m.role === "LW" ? 6 : m.role === "RW" ? -6 : 0);
    return R("behind", gap, p.line + 15, 2.7);
  }
  if ((isFwd(m.role) || isMid(m.role)) && !free && roll < 0.6 && hyp(m.x - own.x, m.y - own.y) < 28) return R("short", lerp(v, bv, 0.45), lerp(u, bu + 3, 0.55), 1.3);
  if ((m.role === "LB" || m.role === "RB") && bu > 48 && Math.abs(v - bv) < 22 && u < bu + 3 && u > bu - 22 && roll < 0.4 + boost) return R("overlap", v < 34 ? 5 : 63, Math.min(100, bu + 14), 3);
  if ((m.role === "LCM" || m.role === "RCM") && bu > 55 && facing && roll < 0.42 + boost) return R("behind", v + (34 - v) * 0.4, Math.min(100, p.line + 10), 2.4);
  if (isFwd(m.role) && roll > 0.9) return R("decoy", v < 34 ? v - 7 : v + 7, u - 3, 1.5);
  return null;
}
type Run = NonNullable<Man["run"]>;

// ─────────────────────────────── defending ───────────────────────────────

function defend(S: State, m: Man, own: Man | null, path: PathPt[]) {
  const t = m.team, p = S.plan[t], b = S.ball, tp = top(m), def = k01(m.sk.def); m.run = null;
  const gx = CX, gy = goalY(other(t));
  if (own && own.keeper) { const h = shape(S, m); go(m, h.x, h.y, 3.8, b.x, b.y); return; }
  if (own && p.chase === m.id) {
    // get goal-side, slow him, then nick it
    const d = hyp(own.x - m.x, own.y - m.y), a = Math.atan2(gy - own.y, gx - own.x), goalSide = U(t, m.y) < U(t, own.y) + 0.3;
    const lead = clamp(d / 9, 0, 0.8), ox = own.x + own.vx * lead, oy = own.y + own.vy * lead;
    const deep = U(t, own.y) < 26, off = d > 5 ? 1.3 : S.lunge?.by === m.id || S.t > m.tackleAt && !(own.id === S.you && S.human) ? 0.1 : own.id === S.you && S.human ? lerp(1.75, 0.85, clamp(((S.still ?? 0) - 0.5) / 1.3, 0, 1)) : deep ? 1.0 : 1.55 - def * 0.3;
    go(m, ox + Math.cos(a) * off, oy + Math.sin(a) * off, d > 3.2 || !goalSide ? tp : Math.min(tp, Math.max(2.4, speedOf(own) * 1.03 + 0.5)), b.x, b.y);
    if (S.t > m.tackleAt + 1.4) m.tackleAt = S.t + 0.35 + rand(S) * (1.5 - def * 0.6) + (own.id === S.you ? 0.25 : 0);
    return;
  }
  if (own && p.chase2 === m.id && hyp(own.x - m.x, own.y - m.y) < 20) {
    // cover behind him, a yard inside
    const a = Math.atan2(gy - own.y, gx - own.x); const st = own.you && S.human ? clamp(((S.still ?? 0) - 1) / 1.5, 0, 1) : 0, r = lerp(5.2 - (t === 1 ? S.way?.press ?? 0 : 0) * 2.4, 1.5, st), sw = own.you ? Math.sin(S.t * 1.3 + m.id) * 0.45 + st * 1.1 : 0; // stand still and he comes to help
    go(m, own.x + Math.cos(a + sw) * r, own.y + Math.sin(a + sw) * r, tp * 0.85, b.x, b.y); return;
  }
  // a pressing side: anyone near enough joins in for the first few seconds
  if (own && t === 1 && (S.way?.press ?? 0) > 0.2 && !isCb(m.role) && S.t - S.ownT < 2.5 + S.way!.press! * 2) { const d = hyp(own.x - m.x, own.y - m.y); if (d < 7 + S.way!.press! * 6 && d > 2.8) { go(m, lerp(m.x, own.x + own.vx * 0.5, 0.8), lerp(m.y, own.y + own.vy * 0.5, 0.8), tp * 0.92, b.x, b.y); return; } }
  const h = shape(S, m), mk = m.mark >= 0 ? S.men[m.mark] : null;
  if (mk && !mk.off) {
    const u = U(t, mk.y), danger = 1 - smooth01((u - 12) / 34), a = Math.atan2(gy - mk.y, gx - mk.x);
    // the poorer the defender, the later he reads the run
    const shadow = mk.id === S.you && S.way?.shadow && m.id === S.rival, read = 0.12 + (1 - def) * 0.45, mx = mk.x + mk.vx * (0.35 - read), my = mk.y + mk.vy * (0.35 - read), gap = lerp(4.4, 2.1, danger) * (t === 1 ? S.way?.room ?? 1 : S.edge !== undefined ? 1.3 + S.edge * 0.4 : 1) * (mk.id === S.you && S.way?.shadow && m.id === S.rival && S.human ? 1.3 * (S.perks?.includes("ghost") ? 1.4 : 1) : mk.id === S.you ? (S.human ? (1.15 + S.help * 1.05) * (S.perks?.includes("ghost") ? 1.35 : 1) : m.id === S.rival ? 0.65 : 1) : S.human && S.owner === S.you ? 1 + S.help * 0.45 : 1);
    let x = mx + Math.cos(a) * gap, y = my + Math.sin(a) * gap;
    const w = shadow ? 0.95 : clamp(0.35 + danger * 0.6, 0, 0.95) * (isDef(m.role) ? 1 : 0.75);
    x = lerp(h.x, x, w); y = lerp(h.y, y, w);
    if (own?.you && S.human) { x += Math.sin(S.t * 1.1 + m.id * 2.3) * 1.3; y += Math.cos(S.t * 0.9 + m.id * 1.7) * 1; } // on his toes
    // a back four keeps its line until the ball is behind it
    const beaten = S.pass?.through || U(t, b.y) < U(t, m.y);
    if (isDef(m.role) && !shadow && !beaten && U(t, y) < U(t, h.y) - 3) y = Yof(t, U(t, h.y) - 3);
    const d = hyp(x - m.x, y - m.y); go(m, x, y, d > 4 || speedOf(mk) > 5 ? tp * 0.97 : d > 1.2 ? 4.6 : 2.4, b.x, b.y); return;
  }
  // nobody to mark: fill the hole; a midfielder races back when it has gone past him
  let sp = 3.6; const d = hyp(h.x - m.x, h.y - m.y);
  if (d > 12 || U(t, m.y) > U(t, b.y) + 4 && !isFwd(m.role)) sp = tp * 0.92; else if (d > 5) sp = 5.4; else if (d < 1.5) sp = 2;
  go(m, h.x, h.y, sp, b.x, b.y); void path; void own;
}
const smooth01 = (x: number) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };

// ─────────────────────────────── on the ball ───────────────────────────────

/** What the man on the ball can do, best first (also what a team-mate's shout is judged on). */
function onBall(S: State, m: Man) {
  const t = m.team, b = S.ball, u = U(t, b.y), v = V(t, b.x), pr = pressure(S, m), held = S.t - S.ownT, tp = top(m);
  if (hyp(b.x - m.x, b.y - m.y) > 1.5 || m.stun > 0) { go(m, b.x + b.vx * 0.2, b.y + b.vy * 0.2, tp); return; }
  const flair = k01(m.sk.tech), noise = () => gauss(S) * (0.004 + (1 - flair) * 0.012);
  let best = -9, act: () => void = () => {};
  const consider = (v0: number, f: () => void) => { const s = v0 + noise(); if (s > best) { best = s; act = f; } };
  const late = S.lastMinute && S.score[t] < S.score[other(t)] ? 1.35 : 1;

  // shoot
  if (u > 70) {
    const xg = shotValue(S, m) * (1 + clamp(held - 1.5, 0, 2) * 0.05);
    if (xg > 0.016) consider(xg * 2 * late * (S.human && t === S.men[S.you].team && S.lastPasser === S.you ? xg > 0.09 ? 3 : xg > 0.05 ? 1.4 : 0.5 : t === 1 && S.edge !== undefined ? t === 1 ? 1.6 : 1 - S.edge * 0.45 : 1) + (u > 88 ? 0.05 : u > 79 ? 0.03 : 0.008), () => aiShoot(S, m, false));
  }
  // pass
  for (const q of S.men) {
    if (q.off || q.team !== t || q === m || q.stun > 0.4) continue;
    const o = passOption(S, m, q); if (o && (held > 0.35 || pr > 0.5 || o.s > 0.12)) consider(o.s, () => pass(S, m, { to: q.id, x: o.x, y: o.y, loft: o.loft, through: o.through, cross: o.cross, exact: q.id === S.you && S.human }));
  }
  // carry it: the best way open
  let cs = -9, cx = 0, cy = 0;
  for (const a of [0, 0.5, -0.5, 1.0, -1.0, 1.7, -1.7]) {
    const base = Math.atan2(goalY(t) - m.y, lerp(m.x, CX, u > 75 ? 0.8 : 0.35) - m.x), an = base + a, x = m.x + Math.cos(an) * 6.5, y = m.y + Math.sin(an) * 6.5;
    if (x < 1.5 || x > W - 1.5 || y < 1 || y > L - 1) continue;
    let gap = 3; for (const q of S.men) if (!q.off && q.team !== t && q.stun < 0.3) gap = Math.min(gap, reachTime(q, x, y, 0.8) - 6.5 / (tp * 0.9), (hyp(q.x - (m.x + x) / 2, q.y - (m.y + y) / 2) - 0.8) / 6.5);
    const keep = clamp(sig(gap * 4.5 + (k01(m.sk.drib) - 0.6) * 1.8 + 0.9), 0.03, 0.97), s = (S.practice && t === 0 ? Math.cos(a) * 0.012 : 0) + keep * (threat(t, x, y) + (U(t, y) > 88 && Math.abs(x - CX) < 17 ? 0.025 : 0)) - (1 - keep) * loss(t, m.x, m.y);
    if (s > cs) { cs = s; cx = x; cy = y; }
  }
  const tired = Math.max(0, held - 2.2) * 0.012;
  consider(cs * (t === 1 ? 1.02 - (S.way?.keep ?? 0) * 0.3 : 1.02) - tired, () => {
    go(m, cx, cy, tp * (pr > 0.35 || U(t, cy) > u + 2 ? 0.93 : 0.65));
    // take a man on
    const n = nearest(S, m); if (n.m && n.d < 2.3 && rand(S) < (k01(m.sk.drib) - 0.35) * 0.55) trick(S, m, n.m, rand(S) < 0.5 ? 1 : -1);
  });
  // under the cosh by your own goal: get rid
  if (u < 24 && pr > 0.45 && best < 0.012) { clear(S, m, Xof(t, v < 34 ? 6 : 62), Yof(t, u + 45)); return; }
  act();
}

/** What losing it here costs. */
export const loss = (t: Side, x: number, y: number) => 0.55 * threat(other(t), x, y) + 0.004;

/** A shot from here, with the bodies in the way counted. */
export function shotValue(S: State, m: Man): number {
  const t = m.team, b = S.ball, gy = goalY(t); let x = openXg(t, b.x, b.y) * (0.75 + k01(m.sk.shoot) * 0.5);
  const dx = CX - b.x, dy = gy - b.y, d = hyp(dx, dy) || 1;
  for (const q of S.men) {
    if (q.off || q.team === t || q.keeper) continue;
    const f = ((q.x - b.x) * dx + (q.y - b.y) * dy) / (d * d); if (f <= 0.02 || f > 1) continue;
    const w = 0.5 + f * 2.2, s = hyp(b.x + dx * f - q.x, b.y + dy * f - q.y); if (s < w) x *= f < 0.35 ? 0.42 : 0.68;
  }
  return x * (1 - pressure(S, m) * 0.35);
}

/** Is one of them standing in the way of a pass along the ground? */
function inWay(S: State, t: Side, x: number, y: number) {
  const b = S.ball, dx = x - b.x, dy = y - b.y, d2 = dx * dx + dy * dy || 1, T = Math.min(passTime(S, Math.sqrt(d2), false), 1.4);
  // where he stands, and where he'll be when the ball comes past
  const at = (qx: number, qy: number, r: number) => { const f = ((qx - b.x) * dx + (qy - b.y) * dy) / d2; return f > 0.06 && f < 0.92 && hyp(b.x + dx * f - qx, b.y + dy * f - qy) < r + f * 0.45; };
  return S.men.some((q) => { if (q.off || q.team === t || q.stun > 0.4) return false; if (at(q.x, q.y, 0.7)) return true; const f = clamp(((q.x - b.x) * dx + (q.y - b.y) * dy) / d2, 0, 1) * T; return at(q.x + q.vx * f, q.y + q.vy * f, 0.75); });
}

export interface PassOption { s: number; x: number; y: number; loft: boolean; through: boolean; cross: boolean; p: number }
export function passOption(S: State, m: Man, q: Man): PassOption | null {
  const t = m.team, b = S.ball, p = S.plan[t], qu = U(t, q.y), bu = U(t, b.y);
  const d0 = hyp(q.x - b.x, q.y - b.y); if (d0 < 3.5 || d0 > 48) return null;
  if (qu > Math.max(p.line, bu, 52.5) + 0.05 + (q.you && S.human ? 0 : (1 - k01(m.sk.tech)) * 1.1) && !S.lesson) return null; // offside (some don't see it)
  if (q.keeper && (bu > 40 || pressure(S, m) < 0.5)) return null;
  const behind = q.run?.kind === "behind" || q.run?.kind === "near" || q.run?.kind === "far" || (q.you && S.human && speedOf(q) > 4.5 && q.vy * dirY(t) > 3);
  let out: PassOption | null = null;
  const wide = (V(t, b.x) < 18 || V(t, b.x) > 50) && bu > 78, inBox = qu > 88 && Math.abs(q.x - CX) < 13;
  for (const loft of [false, true]) {
    if (loft && (d0 < 14 || S.practice && t === 1 && bu < 34)) continue;
    let x = q.x, y = q.y, T = 0;
    for (let i = 0; i < 3; i++) { const d = hyp(x - b.x, y - b.y); T = passTime(S, d, loft); const lead = Math.min(T, 1.7) * (behind ? 1.05 : 0.9); x = q.x + q.vx * lead; y = q.y + q.vy * lead; }
    if (behind && q.run) { const k = clamp((T * top(q)) / Math.max(1, hyp(q.run.x - q.x, q.run.y - q.y)), 0, 1); x = lerp(q.x, q.run.x, k * 0.95); y = lerp(q.y, q.run.y, k * 0.95); T = passTime(S, hyp(x - b.x, y - b.y), loft); }
    if (x < 1 || x > W - 1 || y < 1 || y > L - 1) continue;
    const d = hyp(x - b.x, y - b.y), mar = laneMargin(S, t, x, y, loft, T);
    let near = 9; for (const o of S.men) if (!o.off && o.team !== t) near = Math.min(near, reachTime(o, x, y, 0.5));
    const race = near - Math.max(T, reachTime(q, x, y, 0.5));
    const sk = k01(m.sk.pass), cross = wide && inBox && loft;
    let pr = loft ? sig(race * 3.2 + (sk - 0.55) * 2.2 - d * 0.028 + 0.1) * (cross ? 0.93 : 0.8) : sig(Math.min(mar * 7 + 0.7, race * 4 + 1.1) + (sk - 0.5) * 1.5 - d * 0.018);
    pr = clamp(pr - pressure(S, m) * 0.1, 0.02, 0.97);
    if (m.you && S.human && !loft) pr = sig(Math.min(mar * 4.2 + 1.1, race * 3 + 1.4) - d * 0.02);
    // you check to him and he finds you: a man at your back is no reason not to give it
    if (q.id === S.you && S.human && !loft) pr = Math.max(pr, lerp(pr, 0.93, clamp((mar + 0.5) / 0.9, 0, 1) * (0.35 + S.help * 0.55)));
    // don't lump it at you: over the top or in behind only when you'd really get there first
    if (q.id === S.you && S.human && !loft && inWay(S, t, x, y)) continue;
    if (q.id === S.you && S.human && !cross) { const you1 = reachTime(q, x, y, 0.8), air = loft ? 0.75 + d * 0.036 : passTime(S, d, false); let foe = 9; for (const o of S.men) if (!o.off && o.team !== t && !o.keeper) foe = Math.min(foe, reachTime(o, x, y, 0.5)); const lead = foe - Math.max(you1, air); if (loft && (lead < 0.4 || you1 > air + 0.7) || behind && U(t, y) > U(t, q.y) + 3 && lead < -0.45) continue; }
    let val = threat(t, x, y); if (cross) val = openXg(t, x, y) * 0.5; else if (inBox && !loft) val = Math.max(val, openXg(t, x, y) * 0.95 + 0.02);
    // room to turn, and forward is better than sideways
    val += clamp(near - 0.5, 0, 1.4) * 0.007 + clamp((U(t, y) - bu) / 30, -1, 1) * (bu < 45 ? 0.022 : 0.016) * (t === 1 && S.edge !== undefined ? 1.6 : 1); // a club you meet on the road comes at you
    // clean through: nobody left but the keeper
    if (behind && U(t, y) > p.line + 1 && U(t, y) > 70) val += 0.05;
    let s = pr * val - (1 - pr) * loss(t, x, y);
    // you are the man they look for, more so the freer you are
    if (q.id === S.you) { if (S.practice && !S.human) s += 0.007; else s += (0.065 + clamp(near - 0.35, 0, 1.2) * 0.07) * (S.human ? 1 + clamp((U(t, y) - 60) / 22, 0, 1) * (1.3 + (S.edge ?? 0) * 2.2) : 1) * (0.5 + S.help * 0.6) * pr * (1 + clamp((S.t - (S.seen ?? 0) - 3) / 5, 0, 4.5)); }
    // in a set-up move your side goes for goal
    if (S.practice && t === 0 && U(t, y) < bu - 2) s -= 0.03;
    if (q.id === S.you && S.call && S.t < S.call.until) s += 0.3 * pr + 0.05;
    if (q.id === S.pass?.from) s -= 0.01;
    // give and go: he looks for whoever gave it to him, if you kept running
    if (q.id === S.you && S.human && S.lastPasser === S.you && speedOf(q) > 3) s += 0.07 * pr;
    if (!out || s > out.s) out = { s, x, y, loft, through: behind && U(t, y) > U(t, q.y) + 3, cross, p: pr };
  }
  return out;
}

/** The computer's shot: a corner he fancies, and the kick that suits. */
export function aiShoot(S: State, m: Man, first: boolean, forced?: ShotAsk["kind"]) {
  const t = m.team, b = S.ball, gy = goalY(t), sh = k01(m.sk.shoot), k = S.men.find((q) => q.keeper && q.team !== t && !q.off), d = hyp(CX - b.x, gy - b.y);
  let side = k ? (k.x > CX ? -1 : 1) : rand(S) < 0.5 ? -1 : 1; if (rand(S) < 0.35) side = -side;
  const x = CX + side * (3.66 - 0.45 - (1 - sh) * 0.7 - rand(S) * 0.5);
  let kind: ShotAsk["kind"] = forced ?? (b.z > 1.35 ? "header" : b.z > 0.6 ? "volley" : b.z > 0.24 ? "half-volley" : first ? "first-time" : "normal");
  const r = rand(S), out = k ? hyp(k.x - CX, k.y - gy) : 0;
  if (!forced && kind === "normal") { if (d > 15 && d < 26 && r < 0.4 * k01(m.sk.tech) + 0.08) kind = "finesse"; else if (d > 21 && r > 0.82) kind = r > 0.93 ? "knuckle" : "power"; else if (d < 14 && r < 0.45) kind = "low"; if (out > 4.5 && d < 24 && d > 9 && r < 0.25 + sh * 0.2) kind = "chip"; }
  shoot(S, m, { kind, dx: x - b.x, dy: gy - b.y, power: clamp(0.5 + d * 0.014 + rand(S) * 0.2, 0.4, 0.98), curl: 0, timing: first ? rand(S) * 0.5 : rand(S) * 0.12, steady: S.human && t === S.men[S.you].team && S.lastPasser === S.you ? S.perks?.includes("vision") ? 0.42 : 0.62 : t === 1 && S.edge !== undefined ? lerp(0.65, 0.5, S.edge) : undefined });
}

/**
 * Beating a man: a drop of the shoulder and away. It works when he is close
 * and committed; too early or too often and he reads it (he learns).
 */
export function trick(S: State, m: Man, q: Man, side: number): boolean {
  const mine = m.id === S.you, read = mine ? clamp(S.habits.skill * 0.035, 0, 0.22) : 0;
  const d = hyp(q.x - m.x, q.y - m.y), sweet = 1 - clamp(Math.abs(d - 1.7) / 1.7, 0, 1), lunging = q.act === "tackle" && q.actT < 0.4 ? 0.25 : 0;
  const p = clamp(0.3 + (k01(m.sk.drib) - k01(q.sk.def)) * 0.8 + sweet * 0.27 + lunging - read, 0.08, 0.92), won = rand(S) < p;
  m.act = speedOf(m) > 3 ? "feint" : "stepover"; m.actT = 0; m.burst = won ? 0.75 : 0.15;
  const a = m.face + side * (won ? 0.95 : 0.55), b = S.ball, s = speedOf(m);
  b.vx = Math.cos(a) * (s + 2.6); b.vy = Math.sin(a) * (s + 2.6); m.cool = 0.16; b.x = m.x + Math.cos(a) * 0.5; b.y = m.y + Math.sin(a) * 0.5;
  if (won) { q.stun = Math.max(q.stun, 0.55 + rand(S) * 0.35); q.act = "stumble"; q.actT = 0; if (mine) S.me.beaten++; emit(S, "beaten", { who: m.id, to: q.id, team: m.team }); duel(S, m, q, true); }
  else { q.tackleAt = S.t; emit(S, "skill", { who: m.id, to: q.id, team: m.team }); }
  return won;
}
/** Your running fight with their best defender. */
export function duel(S: State, a: Man, b: Man, aWon: boolean) {
  const y = S.you; if (a.id !== y && b.id !== y) return;
  const youWon = (a.id === y) === aWon; if (youWon) S.me.duelsWon++; else S.me.duelsLost++;
  if (a.id === S.rival || b.id === S.rival) S.rivalDuels[youWon ? 0 : 1]++;
}
export { BOX_HALF, rollSpeed, passArrive, ground };
