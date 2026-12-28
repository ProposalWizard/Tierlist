// THE CAMERA DIRECTOR for the 3D match moments (Harry, Dec 2026: "the camera cant always be the same, tracking cam,
// over the shoulder etc etc. Do different things and make it cinematic.").
//
// shotsFor(track, opts) turns one moment of a simulated game into a film: a shot list, the cut points, and a camera
// for every output frame ({pos, at, fov, dof}), for the live action and (big moments) two slow-motion replays.
// Pure: no randomness at draw time. The same moment + seed is always the same film; different moments differ.
//
// Ideas reused (not imported) from the game's own goal-replay cameras, lib/star/goalClip/cameras.ts and edit.ts:
// the operator's weighted-window follow of the ball, the net camera, the spider-cam behind the shooter, the low
// strike camera, the reverse angle. Game files are not touched.
//
// ── INPUT ───────────────────────────────────────────────────────────────────────────────────────────────────────
// track = {
//   frames: [{ t, men: [{ id, team, name?, role?, x, y, z?, facing?, clip?, clipT? }], ball: { x, y, z } }],  (any fps)
//   beats:  [{ t, kind: "pass"|"touch"|"shot"|"contact"|"goal"|"save"|"miss"|"card"|"celebration", who?, to?, finish? }],
//   meta:   { id, scorer?, keeper?, goalY?: 0|105, big?: bool }
// }
// Pitch metres: x across 0..68, y along 0..105 (a goal at y = 0 and at y = 105), z up. finish: "long", "header",
// "finesse", "tap_in", "run_in", "volley", "left", "own_goal", "bicycle", "penalty" (anything else = a plain shot).
//
// ── OUTPUT ──────────────────────────────────────────────────────────────────────────────────────────────────────
// { id, segments: [{ name, kind: "live"|"replay", speed, t0, t1, fps,
//     frames: [{ t, shot, cam: { pos:[x,y,z], at:[x,y,z], fov, dof: null | { focus, near, far, amount } } }],
//     shots:  [{ type, label, f0, f1, t0, t1, safe: { x, y, w, h, where } }] }],
//   cuts: [{ seg, frame, t, from, to }] }
// cam.pos / cam.at are three.js world metres (X = x - 34, Y = height, Z = y), as film.mjs and the engine view use.
// safe = where a caption can sit without covering anyone for that whole shot (0..1 screen fractions, top-left).

const CX = 34, LEN = 105;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const P = (x, y, z = 0) => ({ x, y, z });
const mix = (a, b, k) => P(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z ?? 0, b.z ?? 0, k));
const add = (a, b, k = 1) => P(a.x + b.x * k, a.y + b.y * k, (a.z ?? 0) + (b.z ?? 0) * k);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
const unit2 = (v) => { const l = Math.hypot(v.x, v.y) || 1; return P(v.x / l, v.y / l, 0); };
export const toThree = (p) => [+(p.x - CX).toFixed(3), +(p.z ?? 0).toFixed(3), +p.y.toFixed(3)];

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; }
function rng(seed) { let a = hash(String(seed)) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ── reading the track ──────────────────────────────────────────────────────────────────────────────────────────
function reader(track) {
  const F = track.frames, T0 = F[0].t, T1 = F[F.length - 1].t;
  const idx = (t) => { let lo = 0, hi = F.length - 1; if (t <= F[0].t) return [0, 0, 0]; if (t >= F[hi].t) return [hi, hi, 0]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m].t <= t) lo = m; else hi = m; } return [lo, hi, (t - F[lo].t) / (F[hi].t - F[lo].t || 1)]; };
  const ball = (t) => { const [a, b, k] = idx(t); const A = F[a].ball, B = F[b].ball; return P(lerp(A.x, B.x, k), lerp(A.y, B.y, k), lerp(A.z ?? 0, B.z ?? 0, k)); };
  const man = (id, t) => {
    const [a, b, k] = idx(t);
    const A = F[a].men.find((m) => m.id === id), B = F[b].men.find((m) => m.id === id) ?? A;
    if (!A) return null;
    return P(lerp(A.x, B.x, k), lerp(A.y, B.y, k), 0);
  };
  const info = (id) => { for (const f of F) { const m = f.men.find((q) => q.id === id); if (m) return m; } return null; };
  // the operator's follow: where something is, on average, over a window around t (weighted to the middle)
  const win = (fn, t, back, ahead, n = 10) => {
    let sx = 0, sy = 0, sz = 0, sw = 0; const mid = (back + ahead) / 2, half = Math.max(1e-3, (ahead - back) / 2);
    for (let i = 0; i <= n; i++) { const o = back + ((ahead - back) * i) / n; const p = fn(clamp(t + o, T0, T1)); if (!p) continue; const w = Math.exp(-(((o - mid) / half) ** 2) * 1.6); sx += p.x * w; sy += p.y * w; sz += (p.z ?? 0) * w; sw += w; }
    return P(sx / sw, sy / sw, sz / sw);
  };
  const vel = (fn, t, h = 0.15) => { const a = fn(clamp(t - h, T0, T1)), b = fn(clamp(t + h, T0, T1)); return P((b.x - a.x) / (2 * h), (b.y - a.y) / (2 * h), ((b.z ?? 0) - (a.z ?? 0)) / (2 * h)); };
  const carrier = (t) => { const b = ball(t); const f = F[idx(t)[0]]; let best = null, bd = 1e9; for (const m of f.men) { if (m.role === "keeper" || m.role === "ref" || m.role === "staff" || m.team === "staff" || m.team === "ref") continue; const d = Math.hypot(m.x - b.x, m.y - b.y); if (d < bd) { bd = d; best = m.id; } } return best; };
  // the way a man looks (a unit vector), averaged over a short window; null if the track has no facing
  const face = (id, t, half = 0.3) => {
    let sx = 0, sy = 0;
    for (let k = -4; k <= 4; k++) { const f = F[idx(clamp(t + (k / 4) * half, T0, T1))[0]]; const m = f.men.find((q) => q.id === id); if (!m || m.facing == null) return null; sx += Math.cos(m.facing); sy += Math.sin(m.facing); }
    const l = Math.hypot(sx, sy); return l > 1e-3 ? P(sx / l, sy / l) : null;
  };
  return { T0, T1, ball, man, info, win, vel, carrier, face, men: (t) => F[idx(t)[0]].men };
}

/** p turned by `a` radians round s (in the ground plane; height kept). */
function turnAbout(p, s, a) { const dx = p.x - s.x, dy = p.y - s.y, cs = Math.cos(a), sn = Math.sin(a); return P(s.x + dx * cs - dy * sn, s.y + dx * sn + dy * cs, p.z); }
/** A close-up camera turned by `tr` round its subject and pulled back `pl` times as far, the lens narrowed to match. */
function pulled(k, tr, pl) {
  const q = turnAbout(k.pos, k.subj, tr);
  const pos = P(k.subj.x + (q.x - k.subj.x) * pl, k.subj.y + (q.y - k.subj.y) * pl, k.pos.z);
  const fov = (2 * Math.atan(Math.tan((k.fov * Math.PI) / 360) / pl) * 180) / Math.PI;
  return { ...k, pos, fov, focus: k.focus != null ? d3(pos, k.at) : undefined };
}
/** How many bodies spoil a close-up: one within ~0.6 m of the lens (a man is ~0.35 m round, more with his arms
 *  out), one standing between the lens and the subject, or the subject himself closer than 2.4 m (an arm in the
 *  lens). Both his body point and his root point count (a diving man is long). */
function blockers(r, t, k, who) {
  let n = 0;
  for (const m of r.men(t)) {
    const pts = [[m.x, m.y]]; if (m.rx != null) pts.push([m.rx, m.ry]);
    if (m.id === who) { if (pts.some(([x, y]) => Math.hypot(x - k.pos.x, y - k.pos.y) < 2.4)) n++; continue; }
    let hit = false;
    for (const [x, y] of pts) {
      if (Math.hypot(x - k.pos.x, y - k.pos.y) < 0.95) hit = true;
      const ax = k.subj.x - k.pos.x, ay = k.subj.y - k.pos.y, L2 = ax * ax + ay * ay || 1, w = ((x - k.pos.x) * ax + (y - k.pos.y) * ay) / L2;
      if (w > 0.02 && w < 0.92 && Math.hypot(k.pos.x + ax * w - x, k.pos.y + ay * w - y) < 0.6) hit = true;
    }
    if (hit) n++;
  }
  return n;
}
const fovSpan = (span, dist, aspect) => (2 * Math.atan(span / 2 / Math.max(0.5, dist) / aspect) * 180) / Math.PI;

// ── the shot library ───────────────────────────────────────────────────────────────────────────────────────────
// Each shot: (c, t, s) -> { pos, at, fov, focus? } in pitch metres. c = the moment, s = this shot ({ u: 0..1 through
// the shot, side, who, ... }). `tau` = how hard the move is smoothed (s); `fixed` = the camera body does not move.
export const SHOTS = {
  broadcast: { label: "Broadcast tracking", tau: 0.5, cam(c, t, s) {
    // the TV main camera, lower and closer than the first test: 11 m up, 16 m back from the touchline, on a rail
    // that follows the play along the pitch; pans with the ball, leads where it is going, holds the goal mouth
    // in shot as the ball gets near.
    const b = c.r.win(c.r.ball, t, -0.5, 0.4), v = c.r.vel(c.r.ball, t, 0.25);
    const lead = P(b.x + clamp(v.x, -14, 14) * 0.3, b.y + clamp(v.y, -14, 14) * 0.3, 0.9);
    const near = clamp((24 - d2(b, c.goal)) / 24, 0, 0.4);
    const at = P(lerp(lead.x, CX, near * 0.6), lerp(lead.y, c.goal.y, near), 0.9);
    const pos = P(s.side < 0 ? -16 : 68 + 16, clamp(lerp(52.5, b.y, 0.72), 6, 99), 11);
    const span = clamp(21 + Math.hypot(v.x, v.y) * 0.45 + near * 12, 21, 36);
    return { pos, at, fov: fovSpan(span, d3(pos, at), c.aspect) };
  } },
  reverse: { label: "Reverse angle", tau: 0.5, cam(c, t, s) {
    // the other touchline, low and close (8 m off it, 6 m up), on a rail that keeps level with the ball
    const b = c.r.win(c.r.ball, t, -0.4, 0.3);
    const pos = P(s.side < 0 ? 68 + 8 : -8, clamp(lerp(52.5, b.y, 0.9), 4, 101), 6);
    const at = P(b.x, b.y, 0.9);
    return { pos, at, fov: fovSpan(16, d3(pos, at), c.aspect) };
  } },
  dolly: { label: "Low tracking dolly", tau: 0.35, cam(c, t, s) {
    // a camera on a track at grass level beside the man on the ball, running with him
    const who = s.who ?? c.r.carrier(t);
    const m = c.r.win((tt) => c.r.man(who, tt), t, -0.3, 0.3) ?? c.r.ball(t);
    const v = c.r.vel((tt) => c.r.man(who, tt) ?? c.r.ball(tt), t, 0.3);
    const dir = Math.hypot(v.x, v.y) > 1 ? unit2(v) : P(0, c.aDir);
    const pos = P(m.x + s.side * 7.5 - dir.x * 1.5, m.y - dir.y * 1.5, 1.25);
    const at = P(m.x + dir.x * 2.2, m.y + dir.y * 2.2, 1.0);
    return { pos, at, fov: 34, focus: d3(pos, P(m.x, m.y, 1)), who };
  } },
  ots: { label: "Over the shoulder", tau: 0.25, cam(c, t, s) {
    // behind the shooter's shoulder, seeing what he sees as he strikes; after the strike the camera stays planted
    // and turns with the ball
    const tS = c.strikeT ?? t;
    const who = s.who ?? c.shooter;
    const me = c.r.man(who, Math.min(t, tS)) ?? c.r.ball(Math.min(t, tS));
    const D = unit2(P(c.goal.x - me.x, c.goal.y - me.y));
    const perp = P(-D.y * s.side, D.x * s.side);
    const pos = P(me.x - D.x * 2.6 + perp.x * 0.8, me.y - D.y * 2.6 + perp.y * 0.8, 1.8);
    const look = P(me.x + D.x * 14, me.y + D.y * 14, 0.9);
    const b = c.r.win(c.r.ball, t, -0.08, 0.08, 6);
    const k = ease((t - tS) / 0.35);
    const at = mix(look, P(b.x, b.y, clamp(b.z, 0, 3) * 0.8 + 0.3), k * 0.85);
    return { pos, at, fov: 40, who };
  } },
  behind: { label: "Behind the shooter", tau: 0.22, cam(c, t, s) {
    // (cut 2, 25 Dec 2026) planted well behind the spot he strikes it from, a little to his right, so he, the ball and
    // the goal are all clear of the bottom corners; after the strike it turns with the ball and closes in on the goal,
    // and stays there with the ball in the net
    const tS = c.strikeT ?? t, S0 = c.r.man(c.shooter, tS) ?? c.shotFrom, D = unit2(P(c.goal.x - S0.x, c.goal.y - S0.y));
    const back = s.back ?? 8, off = s.off ?? 1.4;
    const pos = P(S0.x - D.x * back - D.y * off, S0.y - D.y * back + D.x * off, s.up ?? 2.7);
    const b = c.r.win(c.r.ball, t, -0.08, 0.08, 6), look = P(S0.x + D.x * 10, S0.y + D.y * 10, 0.9);
    const fly = Math.max(0.45, c.endT - tS), k = ease((t - tS) / fly), kb = t < tS ? 0.35 : lerp(0.35, 0.8, ease((t - tS) / 0.3));
    const at = mix(look, P(b.x, b.y, clamp(b.z, 0, 3) * 0.6 + 0.5), kb);
    return { pos, at, fov: lerp(44, Math.min(44, fovSpan(13, d2(pos, c.goal), c.aspect)), k), who: c.shooter };
  } },
  netcam: { label: "Net camera", tau: 0.2, net: 0.12, cam(c, t, s) {
    // low behind the goal, through the net, looking back out at the shot
    const b = c.r.win(c.r.ball, t, -0.3, 0.15);
    // (Harry, 17 Dec: "hard to see" through the net: the lens now sits inside it, 1.7 m back of the line, and the
    // page draws the net nearly see-through on this shot: `net`)
    const pos = P(CX + clamp((b.x - CX) * 0.25, -1.6, 1.6) + s.side * 0.9, c.goal.y + c.out * 1.7, 1.05);
    const at = mix(P(b.x, b.y, clamp(b.z, 0, 2.6) * 0.7 + 0.35), P(CX, c.goal.y - c.out * 11, 1.0), 0.3);
    return { pos, at, fov: 54 };
  } },
  behindGoal: { label: "Behind the goal", tau: 0.35, net: 0.3, cam(c, t, s) {
    // raised, in the front row of the end stand: the header, the cross, the keeper all in one line
    const b = c.r.win(c.r.ball, t, -0.4, 0.3);
    const pos = P(CX + clamp((b.x - CX) * 0.25, -3, 3) + s.side * 1.5, c.goal.y + c.out * 12, s.up ?? 5.2);
    const at = mix(P(b.x, b.y, clamp(b.z, 0, 3) * 0.5 + 0.4), P(CX, c.goal.y - c.out * 9, 0.8), 0.3);
    const span = clamp(14 + Math.abs(b.y - c.goal.y) * 0.25, 14, 26);
    return { pos, at, fov: fovSpan(span, d3(pos, at), c.aspect) };
  } },
  keeperPov: { label: "Keeper POV", tau: 0.15, cam(c, t, s) {
    // from the keeper's eyes as the shot comes; the eye is planted where he stood when it was struck
    const k = c.keeper ? c.r.man(c.keeper, Math.min(t, (c.strikeT ?? t) - 0.05)) : P(CX, c.goal.y - c.out * 1.5);
    // the ball, up to the moment it passes him (the eye never turns round to watch it go in behind)
    let tb = t; if (c.strikeT != null && t > c.strikeT) for (let u = c.strikeT; u <= t; u += 1 / 60) { if ((c.r.ball(u).y - k.y) * c.out > -0.4) { tb = u; break; } }
    // (nor up after a ball he has tipped over the bar: the eye stops at the save)
    if (c.saveT != null) tb = Math.min(tb, c.saveT);
    const b = c.r.win(c.r.ball, tb, -0.06, 0.06, 4);
    const D = unit2(P(c.shotFrom.x - k.x, c.shotFrom.y - k.y));
    const pos = P(k.x + D.x * 0.7, k.y + D.y * 0.7, 1.72);
    const at = P(b.x, b.y, clamp(b.z, 0, 4) * 0.9 + 0.2);
    return { pos, at, fov: 58 };
  } },
  spider: { label: "Spider-cam sweep", tau: 0.6, cam(c, t, s) {
    // flown high behind the play, sweeping across as it goes: the whole build-up, the long shot's flight
    const b = c.r.win(c.r.ball, t, -0.7, 0.6);
    const toward = clamp(0.12 + 0.35 * (1 - d2(b, c.goal) / 40), 0.12, 0.45);
    const at = mix(P(b.x, b.y, 0), P(CX, c.goal.y, 1), toward);
    const back = 13 + 4 * (1 - s.u);
    const pos = P(lerp(b.x, CX, 0.35) + s.side * (s.u - 0.5) * 14, b.y - c.aDir * back, 17 - 3 * s.u);
    return { pos, at, fov: fovSpan(30, d3(pos, at), c.aspect) };
  } },
  goalLine: { label: "Goal-line camera", tau: 0.25, fixed: true, cam(c, t, s) {
    // on the goal line beside the post, long lens across the mouth
    const b = c.r.win(c.r.ball, t, -0.2, 0.15);
    const pos = P(CX + s.side * 17, c.goal.y + c.out * 0.3, 0.75);
    const at = P(CX + clamp(b.x - CX, -2.5, 2.5) * 0.4, c.goal.y - c.out * 1.2, 1.05);
    return { pos, at, fov: 21 };
  } },
  closeup: { label: "Celebration close-up", tau: 0.5, cam(c, t, s) {
    // in front of the scorer, on the side his face points to, slow push-in, background soft
    return faceRig(c, t, s, s.who ?? c.scorer, lerp(5.2, 3.9, ease(s.u)), 1.45, 32);
  } },
  keeperReact: { label: "Keeper reaction", tau: 0.4, cam(c, t, s) {
    // the keeper is often on the grass after a dive: aim lower, the pitch side of him (his face to the play)
    return faceRig(c, t, s, c.keeper, lerp(5.2, 4.4, ease(s.u)), 0.9, 30, unit2(P(0, -c.out)));
  } },
  crowd: { label: "Crowd reaction", tau: 0.6, cam(c, t, s) {
    // (not cut to by plan(): it read as a flat dark wall.) Framed with the pitch edge and the boards in the
    // lower third, the stand above them, a slow pan.
    const pos = P(CX - s.side * 12, c.goal.y - c.out * 16, 1.6);
    const at = P(CX + s.side * lerp(-12, 6, s.u), c.goal.y + c.out * 14, 3.2);
    return { pos, at, fov: 34 };
  } },
  sideCurve: { label: "Side-on tracking", tau: 0.45, cam(c, t, s) {
    // on a rail parallel to the line of the shot (or the tackle), 15 m off it, sliding with the ball: the strike,
    // the curve, the dip, with the men big enough to read (no longer the whole flight in one wide frame)
    const A = s.from ?? c.shotFrom, B = s.to ?? P(CX, c.goal.y);
    const D = unit2(P(B.x - A.x, B.y - A.y));
    let perp = P(-D.y, D.x); if (Math.sign(perp.x || 1) !== Math.sign(s.side)) perp = P(-perp.x, -perp.y);
    const b = c.r.win(c.r.ball, t, -0.3, 0.3);
    const along = clamp((b.x - A.x) * D.x + (b.y - A.y) * D.y, -4, d2(A, B) + 2);
    const base = P(A.x + D.x * along * 0.9, A.y + D.y * along * 0.9);
    const pos = P(base.x + perp.x * 15, base.y + perp.y * 15, 2.4);
    const at = P(b.x, b.y, clamp(b.z, 0, 4) * 0.5 + 0.8);
    return { pos, at, fov: 30 };
  } },
  refTwo: { label: "Referee and player", tau: 0.5, cam(c, t, s) {
    const R = c.r.win((tt) => c.r.man(c.ref, tt), t, -0.3, 0.3), F = c.r.win((tt) => c.r.man(c.offender, tt), t, -0.3, 0.3);
    const M = mix(R, F, 0.5), D = unit2(P(F.x - R.x, F.y - R.y));
    let perp = P(-D.y, D.x); if (Math.sign(perp.x || 1) !== Math.sign(s.side)) perp = P(-perp.x, -perp.y);
    const dist = lerp(6.5, 5.2, ease(s.u));
    const pos = P(M.x + perp.x * dist, M.y + perp.y * dist, 1.6);
    const at = P(M.x, M.y, 1.3);
    return { pos, at, fov: fovSpan(d2(R, F) + 3.2, dist, c.aspect), focus: dist, who: [c.ref, c.offender] };
  } },
  playerClose: { label: "Player close-up", tau: 0.5, cam(c, t, s) {
    // the sent-off man from the side his face points to (no facing: toward the referee, who he is facing)
    const who = s.who ?? c.offender;
    const F = c.r.man(who, t), Rf = c.ref ? c.r.man(c.ref, t) : null;
    return faceRig(c, t, s, who, lerp(4.4, 3.6, ease(s.u)), 1.45, 30, Rf && F ? unit2(P(Rf.x - F.x, Rf.y - F.y)) : null);
  } },
  // ── Harry, 17 Dec 2026: "GoPro in the top corners" and "ref cam" ──
  goPro: { label: "GoPro, top corner", tau: 0.08, fixed: true, net: 0.08, cam(c, t, s) {
    // a little wide-lens camera strapped inside the goal's top corner (s.corner: -1 or +1 across), just behind the
    // line, looking out at the play: the ball comes straight at it, the keeper flies across it
    const k = s.corner ?? s.side;
    const pos = P(CX + k * 3.3, c.goal.y + c.out * 0.3, 2.3);
    const b = c.r.win(c.r.ball, t, -0.1, 0.1, 6);
    const far = P(CX - k * 1.5, c.goal.y - c.out * 14, 0.9);
    const at = mix(far, P(b.x, b.y, clamp(b.z, 0, 3)), clamp(1 - d2(b, c.goal) / 30, 0, 0.55));
    // near: the camera's near clip at 0.75 m, so the post and bar it is strapped to (0.2-0.4 m away) are cut out of
    // the picture instead of filling a third of it (fix round, 17 Dec)
    return { pos, at, fov: 92, who: c.keeper ?? null, near: 0.75 };
  } },
  refCam: { label: "Ref cam", tau: 0.1, cam(c, t, s) {
    // the referee's chest camera: on him, 1.35 m up, looking the way he looks (or at s.look: the man he books, the
    // monitor), with the small bob of a man walking or running
    const ref = s.ref ?? c.ref;
    const R = c.r.man(ref, t);
    if (!R) return SHOTS.broadcast.cam(c, t, s);
    const lookAt = s.look === "ball" || !s.look ? c.r.ball(t) : typeof s.look === "string" ? (c.r.man(s.look, t) ?? c.r.ball(t)) : s.look;
    // (the lens sits on the side of him that faces what he looks at: inside a clip his body can turn away from the
    // track's facing, and a lens placed by facing then saw the back of his own collar)
    const fwd = Math.hypot(lookAt.x - R.x, lookAt.y - R.y) > 0.5 ? unit2(P(lookAt.x - R.x, lookAt.y - R.y)) : c.r.face(ref, t, 0.15) ?? P(0, -c.out);
    const v = c.r.vel((tt) => c.r.man(ref, tt), t, 0.1), sp = Math.hypot(v.x, v.y);
    const bob = Math.sin(t * (sp > 1 ? 11 : 4)) * Math.min(0.06, 0.012 + sp * 0.008);
    // (0.6 m ahead of his hips: clear of his own chest and arms when his body turns inside a clip)
    const pos = P(R.x + fwd.x * 0.6, R.y + fwd.y * 0.6, 1.45 + bob);
    const tgt = P(lookAt.x, lookAt.y, s.lookZ ?? (typeof s.look === "string" ? 1.1 : clamp(lookAt.z ?? 0.4, 0.2, 2.5)));
    // he looks where his body points; the lens swings toward what he is looking at
    const ahead = P(pos.x + fwd.x * 8, pos.y + fwd.y * 8, 1.0);
    const at = mix(ahead, tgt, 0.75);
    // the referee is the camera: the page hides his body on this shot (cam.hide)
    return { pos, at, fov: 70, hide: ref };
  } },
  saveCam: { label: "Save close-up", tau: 0.3, fixed: true, cam(c, t, s) {
    // side-on to the dive at the keeper's own height, close enough to see the fingertips meet the ball
    const tS = c.saveT ?? c.endT, K = c.r.man(c.keeper, tS) ?? c.goal, B = c.r.ball(tS);
    const D = unit2(P(B.x - c.shotFrom.x, B.y - c.shotFrom.y));
    let perp = P(-D.y, D.x); if (perp.y * c.out < 0) perp = P(-perp.x, -perp.y); // from the pitch side of the line
    const mid = mix(K, B, 0.5);
    const pos = P(mid.x + perp.x * 6.5 - D.x * 2.2, mid.y - c.out * 1.0 + perp.y * 0.4 - D.y * 2.2, clamp(B.z * 0.8 + 0.3, 0.5, 1.9));
    const at = P(lerp(K.x, B.x, 0.6), lerp(K.y, B.y, 0.6), clamp(B.z * 0.85 + 0.15, 0.4, 2.3));
    // (fix round, 17 Dec: was 36 degrees, the keeper small; 21 frames his dive at about 35-45% of the height)
    return { pos, at, fov: 21, who: c.keeper ?? null };
  } },
  monitorCam: { label: "VAR monitor", tau: 0.4, cam(c, t, s) {
    // over the referee's shoulder at the pitch-side screen
    const M = c.monitor ?? P(-1.6, 52.5), R = c.r.man(c.ref, t) ?? P(M.x + 1, M.y);
    const away = unit2(P(R.x - M.x, R.y - M.y));
    const side = P(-away.y, away.x);
    // (always on the pitch side of the screen: never behind the boards)
    // IMP_FOUL=1: a step further back, and he is the man the shot is about. He was hidden for standing too near: an empty screen (SEEN, 25 Dec 2026)
    const his = process.env.IMP_FOUL === "1", b = his ? 2.7 : 1.6, w = his ? 1.7 : 0.9;
    const pos = P(Math.max(M.x + 1.3, R.x + away.x * b + side.x * w), R.y + away.y * b + side.y * w, 1.85);
    const at = P(lerp(M.x, R.x, 0.25), lerp(M.y, R.y, 0.25), 1.35);
    return { pos, at, fov: lerp(46, 38, ease(s.u)), ...(his && { who: c.ref }) };
  } },
  wideWait: { label: "Wide, waiting", tau: 0.8, cam(c, t, s) {
    // the main camera pulled wide: the players standing about, the referee with a finger to his ear
    // (the scorer and the men round him, the referee at the edge of it: 17 m off, 6 m up)
    const R = c.r.man(c.ref, t) ?? c.r.ball(t), F = s.who ? c.r.man(s.who, t) ?? R : R;
    const at = P(lerp(F.x, R.x, 0.3), lerp(F.y, R.y, 0.3), 1.0);
    const pos = P(at.x + (s.side < 0 ? -15 : 15), at.y + c.out * -6, 6);
    return { pos, at, fov: fovSpan(clamp(d2(R, F) * 0.8 + 12, 12, 30), d3(pos, at), c.aspect) };
  } },
  injuryClose: { label: "Player down", tau: 0.5, cam(c, t, s) {
    // low beside the man on the grass, his face and the hand on the knock in frame
    const who = s.who ?? c.victim;
    const m = c.r.win((tt) => c.r.man(who, tt), t, -0.3, 0.3);
    const a = (s.side < 0 ? 2.3 : 0.8) + s.u * 0.35;
    const pos = P(m.x + Math.cos(a) * 3.4, m.y + Math.sin(a) * 3.4, 0.9);
    return { pos, at: P(m.x, m.y, 0.35), fov: 34, focus: 3.4, who };
  } },
};
// Where each camera leaves the net (a number for the page's net opacity; none = as drawn)
export const NET_SEE = Object.fromEntries(Object.entries(SHOTS).filter(([, d]) => d.net != null).map(([k, d]) => [k, d.net]));

/** A close-up from the side a man's face points to: the camera `dist` m off him in the way he looks (turned a
 *  little toward the camera side), aimed at his head and chest (`aimZ`), so they sit in the centre of the frame.
 *  Where the track has no facing: `fallback`, then the way he moves, then the camera side. */
function faceRig(c, t, s, who, dist, aimZ, fov, fallback = null) {
  const m = c.r.win((tt) => c.r.man(who, tt), t, -0.3, 0.3);
  let dir = c.r.face(who, t, 0.4);
  if (!dir) { const v = c.r.vel((tt) => c.r.man(who, tt), t, 0.5); dir = fallback ?? (Math.hypot(v.x, v.y) > 1.2 ? unit2(v) : unit2(P(s.side, -c.aDir * 0.4))); }
  const tw = turnAbout(P(dir.x, dir.y), P(0, 0), 0.3 * (dir.x * -s.side >= 0 ? 1 : -1));
  const pos = P(m.x + tw.x * dist, m.y + tw.y * dist, aimZ + 0.15);
  const at = P(m.x, m.y, aimZ);
  return { pos, at, fov, focus: d3(pos, at), subj: P(m.x, m.y, aimZ), who };
}

// ── the editor ─────────────────────────────────────────────────────────────────────────────────────────────────
const FAMILY = { long: "long", long_range: "long", long_shot: "long", header: "header", diving_header: "header", bicycle: "acro", scissor: "acro", volley: "acro", finesse: "finesse", curl: "finesse", tap_in: "tap", own_goal: "tap", run_in: "run", penalty: "pen", left: "foot", left_foot: "foot", placed: "plain", power: "plain" };

// ── cut 2 (25 Dec 2026, opt-in) ───────────────────────────────────────────────────────────────────────────────
// Where the camera behind the shooter stands (25 Dec 2026: a defender's back covered the finish). It tries places further
// back, to either side and higher up, and takes the first good one: from the strike until the ball is in nobody but the
// shooter is in the picture within 5 m of the lens, nobody hides the ball, the keeper or him, and the ball goes in inside
// the picture, clear of the bottom right corner (the facecam). Lifting the lens is what lets it see over a man's head.
function clearBehind(c, t0, t1) {
  const tS = c.strikeT, tG = c.endT, asp = c.aspect, see = (k, x, y, z) => project({ pos: toThree(k.pos), at: toThree(k.at), fov: k.fov }, toThree(P(x, y, z)), asp);
  const times = []; for (let t = t0; t <= t1 + 1e-6; t += 0.1) times.push(t); times.push(tS, tG);
  let best = null;
  for (const up of [2.7, 3.6, 4.6, 5.8]) for (const back of [8, 6.6, 9.5, 11.5, 5.4]) for (const off of [1.4, 2.6, 0.4, -1.4, 4, -2.6, -4]) {
    let bad = Math.abs(back - 8) * 0.12 + Math.abs(off - 1.4) * 0.12 + (off < 0 ? 0.3 : 0) + (up - 2.7) * 0.35;
    if (best && bad >= best.bad) continue;
    for (const t of times) {
      const k = SHOTS.behind.cam(c, t, { back, off, up }); if (k_out(k.pos)) { bad += 9; break; }
      const b = c.r.ball(t), B = see(k, b.x, b.y, b.z), main = t >= tS - 0.12 && t <= tG + 0.12, men = c.r.men(t);
      if (main && (!B || B.X < 0.06 || B.X > 0.94 || B.Y < 0.06 || B.Y > 0.93)) bad += 2;
      if (B && Math.abs(t - tG) < 0.12 && B.X > 0.66 && B.Y > 0.66) bad += 4;
      const want = [B && { q: B, z: Math.hypot(b.x - k.pos.x, b.y - k.pos.y) }];
      if (main) for (const id of [c.shooter, c.keeper]) { const m = id && men.find((q) => q.id === id); if (m) want.push({ q: see(k, m.x, m.y, 1), z: Math.hypot(m.x - k.pos.x, m.y - k.pos.y), id }); }
      for (const m of men) {
        const d = Math.hypot(m.x - k.pos.x, m.y - k.pos.y); if (d < 1.6) bad += main ? 5 : 2;
        if (m.id === c.shooter && t < tS + 0.1) continue;
        const h = see(k, m.x, m.y, 1.85), f = see(k, m.x, m.y, 0), top = h ? h.Y : f ? 2 : 2; if (!h) continue;
        const tall = f ? Math.abs(f.Y - h.Y) : 1, w = Math.max(0.012, tall * 0.13);
        if (h.X > -w && h.X < 1 + w && top < 0.93) { if (m.id !== c.shooter && d < 5) bad += main ? 3 : 0.6; else if (tall > 0.5 && m.id !== c.shooter) bad += main ? 1.2 : 0.35; }
        for (const g of want) if (g && g.q && g.id !== m.id && d < g.z - 0.4 && Math.abs(h.X - g.q.X) < w + 0.006 && g.q.Y > top - 0.01 && (!f || g.q.Y < f.Y)) bad += main ? 1.6 : 0.5;
      }
      if (best && bad >= best.bad) break;
    }
    if (!best || bad < best.bad) best = { back, off, up, bad: +bad.toFixed(2) };
  }
  return { back: best.back, off: best.off, up: best.up, bad: best.bad };
}
// A track may carry the film it wants: track.cut = { dur, tail, spell, reps, rep }. The live part is then planned for
// that window and no other: it ends `tail` s after the ball is in (saved, off the post), so nothing is sliced off
// afterwards. The strike is seen from behind the shooter, and that shot is held until the ball has been in the net for
// 0.8 s; the camera inside the goal is not used. spell: open play that ends before any shot. reps: replays of `rep` s each.
function plan2(c, R, cut) {
  const pick = (xs) => xs[Math.floor(R() * xs.length) % xs.length];
  const fam = FAMILY[c.finish] ?? "plain", tS = c.strikeT, tG = c.endT, live = [], replays = [];
  const passes = c.beats.filter((b) => (b.kind === "pass" || b.kind === "cross") && b.t < tS - 0.15), last = passes[passes.length - 1];
  let t1 = Math.min(c.r.T1, cut.spell ? Math.min(tS - 0.35, (last?.t ?? tS - 1) + 0.3) : tG + cut.tail), t0 = t1 - cut.dur;
  if (t0 < c.r.T0) { t0 = c.r.T0; if (!cut.spell) t1 = Math.min(c.r.T1, t0 + cut.dur); }
  // the build-up: one wide camera; a long one changes camera once, on a pass near its middle
  // (the camera beside a man only when he has the ball for most of the shot: a run without a ball says nothing)
  const has = (x, y) => { const n = {}; for (let q = 0; q <= 10; q++) { const t = lerp(x, y, q / 10), w = c.r.carrier(t), m = w && c.r.man(w, t), b = c.r.ball(t); if (m && b.z < 1.3 && d2(m, b) < 1.6) n[w] = (n[w] || 0) + 1; } const [w, k] = Object.entries(n).sort((p, q) => q[1] - p[1])[0] ?? [null, 0]; return k >= 7 ? w : null; };
  const wide = (a, b) => { const types = fam === "long" ? ["spider", "broadcast"] : ["broadcast", "spider", "broadcast", "dolly"], A = pick(types), dolly = (x, y) => (type) => { const w = type === "dolly" ? has(x, y) : null; return type === "dolly" && !w ? { type: "broadcast", t0: x, t1: y } : { type, t0: x, t1: y, who: w ?? undefined }; };
    if (b - a < 7) return [dolly(a, b)(A)];
    const mid = passes.map((p) => p.t + 0.05).filter((x) => x - a > 2.8 && b - x > 2.4).sort((x, y) => Math.abs(x - (a + b) / 2) - Math.abs(y - (a + b) / 2))[0] ?? (a + b) / 2;
    return [dolly(a, mid)(A), dolly(mid, b)(A === "broadcast" ? pick(["dolly", "spider"]) : "broadcast")]; };
  if (cut.spell) return { live: wide(t0, t1), replays, extra: [] };
  // the strike: from behind him, a header too (from behind the goal, the goal and the keeper sat under the facecam box)
  const type = "behind", tb = clamp(last && tS - last.t > 0.7 ? last.t + 0.05 : tS - 1.1, tS - 1.5, tS - 0.7);
  const B = { type, t0: tb < t0 + 0.8 ? t0 : tb };
  Object.assign(B, clearBehind(c, B.t0, Math.min(t1, tG + 0.85)));
  if (B.t0 > t0) live.push(...wide(t0, B.t0));
  const hold = 0.85, rest = t1 - (tG + hold);
  B.t1 = rest >= 1 ? tG + hold : t1; live.push(B);
  if (rest >= 1) live.push({ type: c.scored ? "closeup" : c.saved && c.keeper ? "keeperReact" : "closeup", t0: B.t1, t1, who: c.scored ? c.scorer : c.shooter });
  // the replays: other angles, every one of which shows the ball go in, slowed to fill the time they are given
  const table = { acro: ["sideCurve", "behindGoal", "reverse"], long: ["sideCurve", "behindGoal"], finesse: ["sideCurve", "behindGoal"], header: ["goalLine", "sideCurve", "reverse"], tap: ["goalLine", "behindGoal", "reverse"], run: ["sideCurve", "goalLine", "reverse"], pen: ["sideCurve", "behindGoal"] }[fam] ?? ["sideCurve", "goalLine", "reverse", "behindGoal"];
  // the angle that sees the ball go in comes first (another man in the way, or the ball out of the picture, counts against it)
  // (the boards behind the goal are 1 m high, 3.6 m back: from the front row, 5.2 m up, they hid the ball in the net. This cut looks from 7.4 m)
  const UP = { behindGoal: 7.4 }, board = (k, b) => { const o = c.out, B = 3.6, d = (k.pos.y - c.goal.y) * o, e = (b.y - c.goal.y) * o; return d > B && e < B && b.z + ((k.pos.z - b.z) * (B - e)) / (d - e) < 1.06; };
  const seen = (ty) => { let n = 0; for (let t = tS - 0.15; t <= tG + 0.36; t += 0.05) { const k = SHOTS[ty].cam(c, t, { type: ty, side: c.side, u: 0.5, up: UP[ty] }), b = c.r.ball(t); if (board(k, b)) { n += 1; continue; } const S = (x, y, z) => project({ pos: toThree(k.pos), at: toThree(k.at), fov: k.fov }, toThree(P(x, y, z)), c.aspect), B = S(b.x, b.y, b.z);
    if (!B || B.X < 0.03 || B.X > 0.97 || B.Y < 0.03 || B.Y > 0.97) { n += 1; continue; }
    if (c.r.men(t).some((m) => { const h = S(m.x, m.y, 1.85), f = S(m.x, m.y, 0); return h && f && Math.hypot(m.x - k.pos.x, m.y - k.pos.y) < Math.hypot(b.x - k.pos.x, b.y - k.pos.y) - 0.4 && Math.abs(h.X - B.X) < Math.abs(f.Y - h.Y) * 0.13 && B.Y > h.Y && B.Y < f.Y; })) n += 1; } return n; };
  const order = c.saved ? ["saveCam", "behindGoal"] : table.map((x) => [x, R(), seen(x)]).sort((x, y) => x[2] - y[2] || x[1] - y[1]).map((x) => x[0]);
  const [first, second] = order;
  [first, second].slice(0, cut.reps || 0).forEach((ty) => { const fly = tG - tS, after = c.saved ? 0.5 : 0.36, a = clamp(cut.rep * 0.36 - fly - after, 0.5, 1.2), r0 = Math.max(c.r.T0, tS - a), r1 = Math.min(c.r.T1, tG + after);
    replays.push({ type: ty, t0: r0, t1: r1, speed: +((r1 - r0) / cut.rep).toFixed(4), ...(UP[ty] && { up: UP[ty] }) }); });
  return { live, replays, extra: [] };
}
const k_out = (p) => p.x < -8 || p.x > 76;

function plan(c, R, opts) {
  const pick = (xs) => xs[Math.floor(R() * xs.length) % xs.length];
  const pickNot = (xs, not) => { const ys = xs.filter((x) => !not.includes(x)); return pick(ys.length ? ys : xs); };
  const big = opts.big;
  const live = [], replays = [];
  if (c.card) {
    // a card (red or yellow): the tackle, the contact, the referee's own chest camera as he goes to the man, the
    // referee and the player, the player alone
    const tc = c.contactT ?? c.card.t - 1.5, tk = c.card.t;
    const t0 = Math.max(c.r.T0, tc - 2.4), t1 = Math.min(c.r.T1, tk + (big ? 3.2 : 2.2));
    live.push({ type: pick(["broadcast", "spider"]), t0, t1: tc + 0.06 });
    // IMP_FOUL=1: no referee's camera here. The men round him stood closer than a metre and were hidden, so it showed an empty pitch (SEEN, 25 Dec 2026)
    const foul = process.env.IMP_FOUL === "1", tr = foul ? tk - 0.9 : c.ref && tk - tc > 2.6 ? tk - 1.5 : tk - 0.1;
    live.push({ type: "dolly", t0: tc + 0.06, t1: tr, who: c.victim ?? c.offender });
    if (!foul && tr < tk - 0.2) live.push({ type: "refCam", t0: tr, t1: tk - 0.1, look: c.offender });
    live.push({ type: "refTwo", t0: foul ? tr : tk - 0.1, t1: Math.min(t1, tk + 1.7) });
    if (t1 > tk + 2.3) live.push({ type: "playerClose", t0: tk + 1.7, t1, who: c.offender });
    if (big) replays.push({ type: "sideCurve", t0: tc - 0.9, t1: tc + 0.6, speed: 0.4, from: c.r.man(c.offender, tc - 0.6), to: c.r.man(c.victim ?? c.offender, tc) });
    return { live, replays };
  }
  if (c.injury) {
    // a bad knock (no card): the tackle, the man down, the referee's camera as he waves for help, then two jumps in
    // time: the player on the grass close, the physio with him, back on his feet
    const tc = c.contactT ?? c.r.T0 + 4, tw = c.whistleT ?? tc + 0.9;
    const t0 = Math.max(c.r.T0, tc - 2.4);
    live.push({ type: pick(["broadcast", "spider"]), t0, t1: tc + 0.06 });
    live.push({ type: "dolly", t0: tc + 0.06, t1: tw + 0.8, who: c.victim });
    live.push({ type: "refCam", t0: tw + 0.8, t1: tw + 2.8, look: c.victim });
    const extra = [];
    const ti = c.injury.t ?? tw + 4;
    extra.push({ name: "down", list: [{ type: "injuryClose", t0: ti - 0.6, t1: ti + 2.2, who: c.victim }] });
    if (c.physio) extra.push({ name: "physio", list: [{ type: "wideWait", t0: c.physio.t - 1.6, t1: c.physio.t + 2.4, who: c.victim }] });
    if (c.backUp) extra.push({ name: "back_up", list: [{ type: "reverse", t0: c.backUp.t - 0.8, t1: Math.min(c.r.T1, c.backUp.t + 2.4) }] });
    if (big) replays.push({ type: "sideCurve", t0: tc - 0.9, t1: tc + 0.6, speed: 0.4, from: c.r.man(c.offender, tc - 0.6), to: c.r.man(c.victim ?? c.offender, tc) });
    return { live, replays, extra };
  }
  const fam = FAMILY[c.finish] ?? "plain";
  const tS = c.strikeT, tG = c.endT; // endT = goal, save or miss
  const passes = c.beats.filter((b) => (b.kind === "pass" || b.kind === "cross") && b.t < tS - 0.25);
  const lastPass = passes[passes.length - 1];
  let t0 = passes.length ? passes[Math.max(0, passes.length - 3)].t - 0.7 : tS - 3.2;
  t0 = clamp(t0, Math.max(c.r.T0, tS - 6.5), tS - 1.2);
  const t1 = Math.min(c.r.T1, tG + (big ? 4.3 : 2.2), c.var ? c.var.check - 0.1 : Infinity);
  // A: the build-up
  const aType = fam === "long" ? pick(["spider", "spider", "broadcast"]) : fam === "run" ? pick(["broadcast", "dolly", "spider"]) : pick(["broadcast", "broadcast", "spider", "dolly"]);
  // cut on the last pass (the cross, the through ball) if both sides of it are long enough to read
  let cutA = lastPass && tS - lastPass.t >= 0.6 && lastPass.t - t0 >= 0.6 ? lastPass.t + 0.05 : tS - 0.9 - t0 >= 0.8 ? tS - 0.9 : null;
  // B: framing the strike
  // (a left-footed finish: a camera that shows the foot; an overhead kick: side-on, low)
  let bType = fam === "long" ? aType : fam === "header" ? "behindGoal" : fam === "finesse" ? "ots" : fam === "tap" ? pick(["goalLine", "broadcast"]) : fam === "run" ? pick(["dolly", "ots"]) : fam === "foot" ? pick(["ots", "dolly"]) : fam === "acro" ? pick(["dolly", "broadcast"]) : pick(["ots", "broadcast", "dolly"]);
  if (!big) bType = aType;
  if (cutA == null || bType === aType) { cutA = null; live.push({ type: aType, t0, t1: tS, who: aType === "dolly" ? c.r.carrier(lerp(t0, tS, 0.6)) : undefined }); }
  else { live.push({ type: aType, t0, t1: cutA, who: aType === "dolly" ? c.r.carrier(lerp(t0, cutA, 0.6)) : undefined }); live.push({ type: bType, t0: cutA, t1: tS, who: bType === "dolly" ? c.shooter : undefined }); }
  // C: the flight, cut on the contact (only if the flight is long enough to read)
  const flightType = c.saved && big ? pickNot(["goPro", "keeperPov", "goPro"], [bType]) : fam === "long" ? "netcam" : fam === "header" ? (big ? "behindGoal" : bType) : fam === "finesse" ? "ots" : fam === "acro" ? "netcam" : big ? pickNot(["netcam", "goalLine", "keeperPov", "netcam"], [bType]) : bType;
  const cutS = tS + 0.07, hold = big ? 0.75 : 0.5;
  if (tG - tS >= 0.5 && flightType !== live[live.length - 1].type) live.push({ type: flightType, t0: cutS, t1: tG + hold });
  else live[live.length - 1].t1 = tG + hold;
  // D, E, F: the reaction and the celebration
  let at = tG + hold;
  // a save: the keeper is the hero, always his close-up; a goal: his despair, sometimes
  if (big && c.keeper && (c.saved || (c.scored && R() < 0.65)) && t1 - at > 2.4) { live.push({ type: "keeperReact", t0: at, t1: at + (c.saved ? 1.5 : 1.05) }); at += c.saved ? 1.5 : 1.05; }
  const crowd = false; // Harry's review, 17 Dec: the crowd shot read as a flat dark wall; dropped from the edit
  const who = c.scored ? c.scorer : c.shooter;
  live.push({ type: "closeup", t0: at, t1: crowd ? t1 - 1.1 : t1, who });
  if (crowd) live.push({ type: "crowd", t0: t1 - 1.1, t1 });
  // fix up joins: every shot ends where the next begins
  for (let i = 0; i < live.length - 1; i++) live[i].t1 = live[i + 1].t0;
  // replays: two different angles for a big goal, slow
  if (big && opts.replays > 0) {
    const table = { acro: ["sideCurve", "behindGoal", "keeperPov", "reverse"], foot: ["ots", "sideCurve", "keeperPov", "reverse"], long: ["sideCurve", "keeperPov", "netcam", "ots"], header: ["goalLine", "sideCurve", "keeperPov", "reverse"], finesse: ["sideCurve", "keeperPov", "netcam"], tap: ["goalLine", "netcam", "reverse"], run: ["ots", "keeperPov", "sideCurve", "reverse"], pen: ["keeperPov", "netcam", "behindGoal"], plain: ["ots", "keeperPov", "sideCurve", "reverse", "goalLine", "netcam"] }[fam];
    const used = live.map((s) => s.type);
    // a save (Harry, 17 Dec: "super-good saves"): the dive side-on at his own height, then the corner GoPro, slow
    const first = c.saved ? "saveCam" : fam === "long" || fam === "finesse" ? "sideCurve" : pickNot(table, used);
    const second = c.saved ? (used.includes("goPro") ? "keeperPov" : "goPro") : pickNot(table.filter((x) => x !== first), used);
    [first, second].slice(0, opts.replays).forEach((type, i) => {
      // the strike always in, a beat of run-up before it, the ball in the net after; 0.3-0.5x, at most ~5 s on screen
      const r0 = Math.max(c.r.T0, tS - (i === 0 ? 0.8 : 0.55)), r1 = Math.min(c.r.T1, tG + 0.45);
      const want = i === 0 ? pick([0.4, 0.45]) : pick([0.3, 0.35]);
      const speed = +clamp(Math.max(want, (r1 - r0) / 5.2), 0.3, 0.5).toFixed(2);
      const sv = c.saved ? { corner: Math.sign(c.r.ball(tG).x - CX) || 1 } : {};
      replays.push({ type, t0: r0, t1: Math.min(r1, r0 + 5.2 * speed), speed: c.saved ? Math.min(speed, 0.33) : speed, ...sv });
    });
  }
  // the corner GoPro on a save: the corner the ball goes towards (it flies at the lens, the glove meets it)
  for (const sh of live) if (sh.type === "goPro") sh.corner = Math.sign(c.r.ball(tG).x - CX) || 1;
  // VAR (Harry, 17 Dec): after the celebration, two jumps in time: the check (everyone waiting, the referee's finger
  // to his ear), then the referee at the screen and the decision
  const extra = [];
  if (c.var) {
    const v = c.var;
    extra.push({ name: "var_check", list: [{ type: "wideWait", t0: v.check - 0.2, t1: v.check + 2.4, who: c.scorer }, { type: "refCam", t0: v.check + 2.4, t1: v.check + 4.4, look: P(v.monitor.x, v.monitor.y, 1.3), lookZ: 1.3 }] });
    extra.push({ name: "var_review", list: [{ type: "monitorCam", t0: v.review - 0.8, t1: v.decision - 0.2 }, { type: "closeup", t0: v.decision - 0.2, t1: v.decision + 1.6, who: c.ref }, { type: "closeup", t0: v.decision + 1.6, t1: Math.min(c.r.T1, v.decision + 4), who: c.scorer }] });
  }
  return { live, replays, extra };
}

// ── caption safety: which screen corner stays clear of people for the whole shot ──────────────────────────────
const BOXES = [
  { where: "bottom-left", x: 0.05, y: 0.73, w: 0.42, h: 0.18 },
  { where: "bottom-right", x: 0.53, y: 0.73, w: 0.42, h: 0.18 },
  { where: "top-right", x: 0.53, y: 0.13, w: 0.42, h: 0.18 },
  { where: "top-left", x: 0.05, y: 0.13, w: 0.42, h: 0.18 },
  { where: "bottom-centre", x: 0.29, y: 0.73, w: 0.42, h: 0.18 },
];
export function project(cam, p3, aspect = 16 / 9) {
  const [px, py, pz] = cam.pos, [ax, ay, az] = cam.at;
  let f = [ax - px, ay - py, az - pz]; const fl = Math.hypot(...f); f = f.map((v) => v / fl);
  let r = [f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0]; const rl = Math.hypot(...r) || 1; r = r.map((v) => v / rl); // f × up
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [p3[0] - px, p3[1] - py, p3[2] - pz];
  const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  if (z < 0.3) return null;
  const th = Math.tan((cam.fov * Math.PI) / 360);
  const x = (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z / (th * aspect), y = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z / th;
  return { X: (x + 1) / 2, Y: (1 - y) / 2, z };
}
function safeFor(c, frames, aspect) {
  const score = BOXES.map(() => 0);
  for (let i = 0; i < frames.length; i += 2) {
    const { t, cam } = frames[i];
    const pts = c.r.men(t).map((m) => [P(m.x, m.y, 0), P(m.x, m.y, 1.9)]);
    const b = c.r.ball(t); pts.push([P(b.x, b.y, b.z - 0.12), P(b.x, b.y, b.z + 0.12)]);
    for (const [foot, head] of pts) {
      const a = project(cam, toThree(foot), aspect), h = project(cam, toThree(head), aspect);
      if (!a || !h) continue;
      const top = Math.min(a.Y, h.Y), bot = Math.max(a.Y, h.Y), half = Math.max(0.006, (bot - top) * 0.22);
      const x0 = a.X - half, x1 = a.X + half;
      BOXES.forEach((bx, k) => {
        const ox = Math.max(0, Math.min(x1, bx.x + bx.w) - Math.max(x0, bx.x)), oy = Math.max(0, Math.min(bot, bx.y + bx.h) - Math.max(top, bx.y));
        score[k] += ox * oy * 1000 + (ox > 0 && oy > 0 ? 1 : 0);
      });
    }
  }
  let best = 0; score.forEach((s, k) => { if (s < score[best] - 1e-9) best = k; });
  return { ...BOXES[best], clear: score[best] === 0, score: +score[best].toFixed(2) };
}

// zero-phase smoothing (forward then backward) inside one shot, so a cut stays a cut
function smooth(rows, tau, dt) {
  if (tau <= 0) return rows;
  const k = 1 - Math.exp(-dt / tau), a = rows.map((r) => [...r]);
  for (let i = 1; i < a.length; i++) for (let j = 0; j < a[i].length; j++) a[i][j] = a[i - 1][j] + (a[i][j] - a[i - 1][j]) * k;
  for (let i = a.length - 2; i >= 0; i--) for (let j = 0; j < a[i].length; j++) a[i][j] = a[i + 1][j] + (a[i][j] - a[i + 1][j]) * k;
  return a;
}

/** The film of one moment. opts: { fps = 30, seed, big = true, replays = 2 (big only), side = -1 (the camera side of
 *  the 180-degree line: -1 the main stand at x < 0), aspect = 16/9 }. */
export function shotsFor(track, opts = {}) {
  const o = { fps: 30, big: track.meta?.big ?? true, replays: 2, aspect: 16 / 9, ...opts };
  const id = track.meta?.id ?? "moment";
  const R = rng(`${o.seed ?? ""}|${id}`);
  const r = reader(track);
  const beats = [...(track.beats ?? [])].sort((a, b) => a.t - b.t);
  const shot = beats.find((b) => b.kind === "shot" || b.kind === "header");
  // (cut 2: a keeper who drops it in is a save and then a goal: the goal is the end of it)
  const end = (track.cut && beats.find((b) => b.kind === "goal")) || beats.find((b) => (b.kind === "goal" || b.kind === "save" || b.kind === "miss") && (!shot || b.t >= shot.t));
  const card = beats.find((b) => b.kind === "card");
  const contact = beats.find((b) => b.kind === "contact" || b.kind === "foul" || b.kind === "tackle");
  const strikeT = shot?.t ?? contact?.t ?? r.T0;
  const endT = end?.t ?? strikeT + 1.2;
  const endBall = r.ball(endT);
  const goalY = track.meta?.goalY ?? (endBall.y < LEN / 2 ? 0 : LEN);
  const out = goalY === 0 ? -1 : 1;
  const shooter = shot?.who ?? r.carrier(strikeT);
  const side = o.side ?? -1; // one side for the whole moment, live and replays: the 180-degree line ("reverse" crosses it on purpose)
  const c = {
    r, beats, aspect: o.aspect, goal: P(CX, goalY, 0), out, aDir: out, side,
    strikeT: shot ? strikeT : null, endT, finish: shot?.finish ?? track.meta?.finish ?? (shot?.kind === "header" ? "header" : "plain"),
    shooter, scorer: track.meta?.scorer ?? (end?.kind === "goal" ? end.who ?? shooter : shooter), scored: end?.kind === "goal", saved: end?.kind === "save",
    keeper: track.meta?.keeper ?? null, shotFrom: r.ball(strikeT),
    card, contactT: contact?.t, offender: card?.who ?? track.meta?.offender ?? contact?.who, victim: contact?.to ?? track.meta?.victim, ref: card?.ref ?? track.meta?.ref,
    saveT: beats.find((b) => b.kind === "save")?.t ?? null,
    var: track.meta?.var ?? null, monitor: track.meta?.var?.monitor ? P(track.meta.var.monitor.x, track.meta.var.monitor.y) : null,
    injury: track.meta?.injury ? beats.find((b) => b.kind === "injury") ?? { t: null } : null,
    physio: beats.find((b) => b.kind === "physio") ?? null, backUp: beats.find((b) => b.kind === "back_up") ?? null,
    whistleT: beats.find((b) => b.kind === "whistle")?.t ?? null,
  };
  // own goals: the scorer is a defender; film it like a tap-in
  if (c.finish === "own_goal") c.scorer = end?.who ?? shooter;
  const cut2 = track.cut && c.strikeT != null && !c.card && !c.injury && !c.var ? track.cut : null;
  const { live, replays, extra = [] } = cut2 ? plan2(c, R, cut2) : plan(c, R, o);
  // segments: the live action, the slow replays, then any later live parts (a jump in time: VAR, an injury)
  const segs = [{ name: "live", kind: "live", speed: 1, list: live }, ...replays.map((s, i) => ({ name: `replay${i + 1}`, kind: "replay", speed: s.speed, list: [s] })),
    ...extra.map((e) => ({ name: e.name, kind: "live", speed: 1, list: e.list.map((x) => ({ ...x, t0: clamp(x.t0, r.T0, r.T1), t1: clamp(x.t1, r.T0, r.T1) })).filter((x) => x.t1 > x.t0 + 0.2) })).filter((e) => e.list.length)];
  const outSegs = [], cuts = [];
  for (const [si, sg] of segs.entries()) {
    const t0 = sg.list[0].t0, t1 = sg.list[sg.list.length - 1].t1;
    const n = Math.max(2, Math.round(((t1 - t0) / sg.speed) * o.fps));
    const frames = [], shots = [];
    for (const [k, sh] of sg.list.entries()) {
      const f0 = Math.round(((sh.t0 - t0) / sg.speed) * o.fps), f1 = k === sg.list.length - 1 ? n : Math.round(((sh.t1 - t0) / sg.speed) * o.fps);
      if (f1 <= f0) continue;
      const def = SHOTS[sh.type];
      const rows = [], foc = [], subj = [], tags = [];
      // close-ups: orbit round the subject and/or pull back (narrowing the lens to keep the framing) until no body
      // is near the lens and nobody stands between the lens and him, over the whole shot
      let turn = 0, pull = 1;
      const probe = def.cam(c, lerp(sh.t0, sh.t1, 0.5), { ...sh, u: 0.5, side });
      if (probe.subj) {
        let best = 1e9;
        for (const pl of [1, 1.3, 1.65]) for (const tr of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
          let bad = 0;
          for (let q = 0; q <= 8; q++) {
            const u = q / 8, tt = lerp(sh.t0, sh.t1, u), k = def.cam(c, tt, { ...sh, u, side });
            bad += blockers(r, tt, pulled(k, tr, pl), probe.who);
          }
          const sc = bad * 10 + Math.abs(tr) * 0.5 + (pl - 1) * 1.2;
          if (sc < best) { best = sc; turn = tr; pull = pl; }
        }
      }
      for (let i = f0; i < f1; i++) {
        const t = t0 + (i / o.fps) * sg.speed, u = (i - f0) / Math.max(1, f1 - f0 - 1);
        let cam = def.cam(c, t, { ...sh, u, side });
        if (cam.subj) {
          cam = pulled(cam, turn, pull);
          // last resort, frame by frame: back off along the line until clear (at most 4 m more)
          for (let e = 0; e < 8 && blockers(r, t, cam, cam.who); e++) cam = pulled(cam, 0, 1 + 0.5 / Math.max(1, d2(cam.pos, cam.subj)) * 1.0);
        }
        // a replay's men at least ~18% of the frame's height: the lens never wider than that at this distance
        if (sg.kind === "replay" && !cam.subj && sh.type !== "keeperPov" && sh.type !== "netcam" && sh.type !== "goPro") cam.fov = Math.min(cam.fov, (2 * Math.atan(1.85 / 0.18 / 2 / Math.max(1, d3(cam.pos, cam.at))) * 180) / Math.PI);
        rows.push([cam.pos.x, cam.pos.y, cam.pos.z, cam.at.x, cam.at.y, cam.at.z, cam.fov]);
        foc.push(cam.focus ?? null);
        tags.push({ who: cam.who ?? null, hide: cam.hide ?? null, near: cam.near ?? null });
        subj.push(cam.subj ? cam : null);
      }
      const dt = sg.speed / o.fps;
      let sm = smooth(rows.map((r) => r.slice(3)), def.tau, dt);
      let sp = def.fixed ? rows.map(() => rows[Math.floor(rows.length / 2)].slice(0, 3)) : smooth(rows.map((r) => r.slice(0, 3)), def.tau * 1.4, dt);
      if (subj[0]) {
        // a close-up is smoothed AROUND its subject (angle, distance), never straight across: when he turns round,
        // the camera swings round him instead of cutting through his body
        let prev = null;
        const pol = rows.map((rw) => { let a = Math.atan2(rw[1] - rw[4], rw[0] - rw[3]); if (prev != null) { while (a - prev > Math.PI) a -= 2 * Math.PI; while (a - prev < -Math.PI) a += 2 * Math.PI; } prev = a; return [a, Math.hypot(rw[0] - rw[3], rw[1] - rw[4]), rw[2]]; });
        const ps = smooth(pol, Math.max(0.8, def.tau * 1.6), dt);
        // then, frame by frame, how far it must still back off to be clear; that push is held a little and smoothed
        const push = ps.map((q, j) => {
          const t = t0 + ((f0 + j) / o.fps) * sg.speed, S = P(sm[j][0], sm[j][1], sm[j][2]);
          for (let e = 0; e <= 4; e += 0.25) {
            const pos = P(S.x + Math.cos(q[0]) * (q[1] + e), S.y + Math.sin(q[0]) * (q[1] + e), q[2]);
            if (!blockers(r, t, { pos, subj: S }, subj[j].who)) return e;
          }
          return 4;
        });
        const hold = Math.round(0.4 / dt), held = push.map((_, j) => Math.max(...push.slice(Math.max(0, j - hold), j + hold + 1)));
        const ph = smooth(held.map((e) => [e]), 0.25, dt).map((x, j) => Math.max(x[0], push[j]));
        sp = ps.map((q, j) => [sm[j][0] + Math.cos(q[0]) * (q[1] + ph[j]), sm[j][1] + Math.sin(q[0]) * (q[1] + ph[j]), q[2]]);
        // keep the framing as it backs off: narrow the lens by the same ratio
        sm = sm.map((x, j) => [x[0], x[1], x[2], (2 * Math.atan(Math.tan((x[3] * Math.PI) / 360) * ps[j][1] / (ps[j][1] + ph[j])) * 180) / Math.PI]);
      }
      // cut 2: what matters sits left of the middle (0.43 of the width), clear of the facecam in the bottom right corner
      if (cut2 && !subj[0]) sm = sm.map((x, j) => { const p = sp[j], dx = x[0] - p[0], dy = x[1] - p[1], L = Math.hypot(dx, dy) || 1, q = 0.14 * Math.hypot(L, x[2] - p[2]) * Math.tan((x[3] * Math.PI) / 360) * o.aspect; return [x[0] - (dy / L) * q, x[1] + (dx / L) * q, x[2], x[3]]; });
      const startIdx = frames.length;
      for (let j = 0; j < rows.length; j++) {
        const i = f0 + j, t = t0 + (i / o.fps) * sg.speed;
        const pos = P(sp[j][0], sp[j][1], sp[j][2]), at = P(sm[j][0], sm[j][1], sm[j][2]);
        const focus = foc[j] != null ? d3(pos, at) : null;
        frames.push({ t: +t.toFixed(4), shot: shots.length, cam: { pos: toThree(pos), at: toThree(at), fov: +clamp(sm[j][3], 8, 95).toFixed(2), dof: focus ? { focus: +focus.toFixed(2), near: +(focus + 1.2).toFixed(2), far: +(focus + 9).toFixed(2), amount: 1 } : null, ...(def.net != null ? { net: def.net } : {}), ...(tags[j].who ? { who: tags[j].who } : {}), ...(tags[j].hide ? { hide: tags[j].hide } : {}), ...(tags[j].near ? { near: tags[j].near } : {}) } });
      }
      shots.push({ type: sh.type, label: def.label + (sg.kind === "replay" ? ` (replay ${sg.speed}x)` : ""), f0: startIdx, f1: frames.length, t0: +sh.t0.toFixed(3), t1: +sh.t1.toFixed(3) });
      if (startIdx > 0) cuts.push({ seg: si, frame: startIdx, t: +sh.t0.toFixed(3), from: shots[shots.length - 2].type, to: sh.type });
    }
    for (const s of shots) s.safe = safeFor(c, frames.slice(s.f0, s.f1), o.aspect);
    outSegs.push({ name: sg.name, kind: sg.kind, speed: sg.speed, fps: o.fps, t0: +t0.toFixed(4), t1: +t1.toFixed(4), frames, shots });
  }
  return { id, side, finish: c.finish, segments: outSegs, cuts };
}

// ── engine frames for film.mjs ─────────────────────────────────────────────────────────────────────────────────
// A track can carry the engine frame the game's 3D view draws (frames[i].engine, e.g. from make-tracks.mts); the
// film then needs it at any time (slow motion), so it is blended between the two nearest. Otherwise one is built
// from the men and the beats (engineFromMen). Either way the frame's viewport is centred on what the camera looks
// at, so the view's lights and shadows follow the shot.
const BASE = 1000;
export function engineAt(track, t, kits) {
  const F = track.frames;
  let lo = 0, hi = F.length - 1;
  if (t <= F[0].t) hi = 0; else if (t >= F[hi].t) lo = hi; else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m].t <= t) lo = m; else hi = m; }
  const A = F[lo].engine ?? engineFromMen(track, F[lo], kits), B = F[hi].engine ?? engineFromMen(track, F[hi], kits);
  const k = hi === lo ? 0 : (t - F[lo].t) / (F[hi].t - F[lo].t);
  const L = (a, b) => (typeof a === "number" && typeof b === "number" ? a + (b - a) * k : k < 0.5 ? a : b);
  const near = k < 0.5 ? A : B;
  const ball = Object.fromEntries(Object.keys(A.ball).map((q) => [q, L(A.ball[q], B.ball[q])]));
  const figures = A.figures.map((g) => { const h = B.figures.find((q) => q.sid === g.sid) ?? g; return { ...(k < 0.5 ? g : h), x: L(g.x, h.x), y: L(g.y, h.y) }; });
  const keeper = A.keeper ? { ...near.keeper, x: L(A.keeper.x, B.keeper.x), y: L(A.keeper.y, B.keeper.y), dive: L(A.keeper.dive, B.keeper.dive), saveLunge: L(A.keeper.saveLunge, B.keeper.saveLunge), idleT: t } : null;
  return { ...near, t: BASE + t, ball, figures, keeper };
}
export function engineFromMen(track, f, kits) {
  const meta = track.meta ?? {};
  const att = meta.attTeam;
  const tS = (track.beats ?? []).find((b) => b.kind === "shot")?.t ?? Infinity;
  const tG = (track.beats ?? []).find((b) => b.kind === "goal")?.t ?? Infinity;
  const figures = [];
  let keeper = null;
  for (const m of f.men) {
    if (m.id === meta.keeper) { keeper = { x: m.x, y: m.y, dive: m.dive ?? 0, saveLunge: m.lunge ?? 0, saveDir: m.dir ?? 0, saveKind: m.saveKind ?? null, idleT: f.t, shirt: kits.gk.shirt, shorts: kits.gk.shorts, drawn: true }; continue; }
    const us = m.team === att;
    const kit = m.role === "ref" ? kits.ref : m.role === "keeper" ? kits.gk2 ?? kits.gk : us ? kits.atk : kits.def;
    const ev = [...(track.beats ?? [])].reverse().find((e) => e.who === m.id && e.t <= f.t + 0.32 && ["shot", "pass", "touch", "cross"].includes(e.kind));
    const act = ev && f.t - ev.t < 1.6 ? { kind: ev.kind === "cross" ? "pass" : ev.kind, mode: ev.mode, start: BASE + ev.t - (ev.kind === "touch" ? 0.12 : 0.32) } : undefined;
    figures.push({ sid: m.id, x: m.x, y: m.y, team: us ? "us" : "them", shirt: kit.shirt, shorts: kit.shorts, kick: false, kickFoot: m.foot === "left" ? -1 : 1, drawn: true, ...(act ? { act } : {}) });
  }
  const b = f.ball;
  return {
    t: BASE + f.t, phase: f.t < tS ? "aim" : "flight", kind: "one_on_one",
    cam: { viewport: { x1: 0, x2: 68, y1: -4, y2: 40 }, facing: "up", tilt: null, W: 1920, H: 1080 },
    ball: { x: b.x, y: b.y, z: Math.max(0.11, b.z ?? 0.11), vx: b.vx ?? 0, vy: b.vy ?? 0, vz: b.vz ?? 0, live: f.t < tG, inNet: f.t >= tG },
    landing: null, keeper, figures, aim: null, ring: null, goalSide: f.t >= tG + 0.35 ? "us" : null, goalInView: true, orders: null,
  };
}
/** One segment of a film as a take film.mjs can draw ({ kits, n, frames: [{ frame, cam }] }). */
export function takeFor(track, film, segName, kits, size = { W: 1920, H: 1080 }) {
  const sg = film.segments.find((s) => s.name === segName);
  const frames = sg.frames.map((fr) => {
    const e = engineAt(track, fr.t, kits);
    const ax = fr.cam.at[0] + CX, ay = fr.cam.at[2];
    e.cam = { ...e.cam, viewport: { x1: ax - 22, x2: ax + 22, y1: ay - 14, y2: ay + 14 }, W: size.W, H: size.H };
    return { frame: e, cam: fr.cam, shot: fr.shot };
  });
  return { kits, n: frames.length, speed: sg.speed, fps: sg.fps, seg: segName, shots: sg.shots, frames };
}
