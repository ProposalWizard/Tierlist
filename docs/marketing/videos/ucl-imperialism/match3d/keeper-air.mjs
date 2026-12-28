// The goalkeeper never touches a goal, and the ball never crosses him on the screen (25 Dec 2026: "the ball was drawn through the keeper").
// The method is v79's (../../v79-ai-saves-man-united/season/film/keeper.mjs): his body as round bars, the air between them and the ball
// 120 times a second from the kick to the line, and every picture where the two are on top of each other, however far apart in depth. A goal
// that fails gets another dive (lower, a step aside, a step out, later); the ball and the result never change. Its own copy, because that
// film is still being worked on and a war takes a day to film. Added here: a slow replay is counted at the speed of the match, every shot
// of a goal has to pass, and he is lifted when a changed dive would put an arm or a shin under the grass.
export const AIR = .2, HIDE = 1.1, BALL = .11, CX = 34;   // metres of air, pictures at 30 a second (one, or three of a slow replay), the ball's radius, the middle of the goal
const LOOPS = new Set(["idle", "walk", "jog", "run", "sprint", "dribble_run", "ready_shuffle", "slump_walk", "walk_relaxed", "celebrate_safe"]), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, lerp = (a, b, k) => a + (b - a) * k;
const BODY = [["Hips", "Spine02", .17, 0], ["Spine02", "Head", .13, .13], ["LeftArm", "RightArm", .1, 0], ["LeftUpLeg", "LeftLeg", .09, 0], ["RightUpLeg", "RightLeg", .09, 0], ["LeftLeg", "LeftFoot", .07, 0], ["RightLeg", "RightFoot", .07, 0], ["LeftFoot", "LeftToeBase", .06, .06], ["RightFoot", "RightToeBase", .06, .06],
  ["LeftArm", "LeftForeArm", .065, 0], ["RightArm", "RightForeArm", .065, 0], ["LeftForeArm", "LeftHand", .06, .16], ["RightForeArm", "RightHand", .06, .16]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
/** The men and the ball at any moment, between two frames of the track */
export function frameAt(tr, t) {
  const F = tr.frames, dt = F[1].t - F[0].t, f = clamp((t - F[0].t) / dt, 0, F.length - 1.0001), i = Math.floor(f), k = f - i, A = F[i], B = F[i + 1] ?? A; if (k < 1e-3) return A;
  const by = new Map(B.men.map(m => [m.id, m])), men = A.men.map(a => { const b = by.get(a.id); if (!b) return a; const m = { ...a }; for (const q of ["x", "y", "z", "rx", "ry", "rz"]) if (a[q] != null && b[q] != null) m[q] = lerp(a[q], b[q], k); m.facing = turn(a.facing, b.facing, k); if (a.clip === b.clip && b.clipT >= a.clipT) m.clipT = lerp(a.clipT, b.clipT, k); return m; });
  const ball = {}; for (const q in A.ball) ball[q] = typeof A.ball[q] === "number" ? lerp(A.ball[q], B.ball[q], k) : A.ball[q]; return { t, men, ball };
}
function segs(p1, q1, p2, q2) {   // the distance between two bars, and how far along the first one it is
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1) || 1e-9, e = dot(d2, d2) || 1e-9, f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b; let s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  return { d: Math.hypot(...[0, 1, 2].map(i => p1[i] + d1[i] * s - p2[i] - d2[i] * t)), s };
}
function bars(m, T) {   // him where the page draws him (the clip he is leaving mixed in)
  const at = c => T.jointsAt(c.clip, c.clipT, LOOPS.has(c.clip)), A = at(m), w = m.blend ? clamp(m.blend.w, 0, 1) : 0, B = w ? at(m.blend) : null, P = A.map((p, i) => { const q = B ? p.map((v, k) => v + (B[i][k] - v) * w) : p, o = T.toWorld(q, m.facing, !!m.mirror); return [(m.rx ?? m.x) + o.x, (m.ry ?? m.y) + o.y, q[2] + (m.rz ?? 0)]; });
  return BODY.map(([a, b, r, on]) => { const p = P[T.J[a]], q = P[T.J[b]]; if (!on) return [p, q, r]; const d = sub(q, p), L = Math.hypot(...d) || 1; return [p, q.map((v, i) => v + d[i] / L * on), r]; });
}
/** Where his shirt is, from the belly to the collar, and how thick (flicker.mjs looks at its colour there) */
export const chest = (m, T) => { const [[hips, back], [, head]] = bars(m, T), on = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); return [on(hips, back, .75), on(back, head, .4), .16]; };
// from the kick to the line. When he saves it first and it goes in off the rebound he has to touch it: then from a moment after the save
const goalOf = tr => tr.beats.find(b => b.kind === "goal"), lastBefore = (tr, ...kinds) => tr.beats.filter(b => kinds.includes(b.kind) && b.t < goalOf(tr).t).at(-1), savedFirst = tr => { const s = lastBefore(tr, "save"), k = lastBefore(tr, "shot", "header"); return s && (!k || s.t > k.t) ? s : null; };
const flight = tr => { const g = goalOf(tr), sv = savedFirst(tr), k = lastBefore(tr, "shot", "header"); return [sv ? Math.min(sv.t + .3, g.t - .1) : k?.t ?? g.t - .7, g.t]; };
const keeperOf = tr => tr.men.find(m => m.team === "def" && m.keeper)?.id, him = (f, kid) => f.men.find(m => m.id === kid);
/** The least air between the ball and the keeper on the way in, in metres */
export function air(tr, T, kid = keeperOf(tr)) {
  const [a, b] = flight(tr); let best = 9; for (let t = a; t <= b + 1e-6; t += 1 / 120) { const f = frameAt(tr, t), k = him(f, kid); if (!k) continue; const q = [f.ball.x, f.ball.y, Math.max(BALL, f.ball.z || 0)]; if (Math.hypot(k.x - q[0], k.y - q[1]) > 4) continue; for (const [p1, p2, r] of bars(k, T)) best = Math.min(best, segs(p1, p2, q, q).d - r - BALL); } return +best.toFixed(3);
}
function over(k, ball, cam, T) { const c = [cam.pos[0] + CX, cam.pos[2], cam.pos[1]], q = [ball.x, ball.y, Math.max(BALL, ball.z || 0)], d = sub(q, c), L = Math.hypot(...d), far = c.map((v, i) => v + d[i] / L * (L + 40)); return bars(k, T).some(([p1, p2, r]) => { const s = segs(c, far, p1, p2); return s.d < r + .04 + BALL * .9 * s.s * (L + 40) / L; }); }
/** Pictures with the ball and him on top of each other on its way in: the worst of the film's segments, a replay counted at match speed */
export function hidden(tr, film, T, kid = keeperOf(tr)) {
  const [a, b] = flight(tr); let worst = 0; for (const s of film.segments) { let n = 0; for (const fr of s.frames) { if (fr.t < a || fr.t > b + 1 / 30) continue; const f = frameAt(tr, fr.t), k = him(f, kid); if (k && over(k, f.ball, fr.cam, T)) n++; } worst = Math.max(worst, n * Math.min(1, s.speed || 1)); } return +worst.toFixed(1);
}
/** Another dive: o = metres further from the ball, y = metres further out from his line, late = seconds later, low = the low dive with less height */
function moved(tr, { o, late, low, y = 0 }, kid, T) {
  const [a, b] = flight(tr), dive = tr.frames.find(f => f.t > a - .8 && /^dive_/.test(him(f, kid)?.clip || ""))?.t ?? a, bx = frameAt(tr, b).ball.x, way = Math.sign((him(frameAt(tr, dive), kid)?.x ?? CX) - bx) || 1, down = c => c.replace(/^(dive_(?:left|right))(_high)?$/, (_, d, h) => h ? d : d + "_low");
  // him at another moment: never halfway between two different moves, the place his body hangs from is not the same in both
  const F = tr.frames, step = F[1].t - F[0].t, nth = i => him(F[clamp(i, 0, F.length - 1)], kid), then = t => { const v = Math.max(0, (t - F[0].t) / step), i = Math.floor(v), A = nth(i), B = nth(i + 1); return A && B && (A.clip !== B.clip || A.blend?.clip !== B.blend?.clip) ? (v - i < .5 ? A : B) : him(frameAt(tr, Math.max(F[0].t, t)), kid); };
  const lowest = c => Math.min(...T.jointsAt(c.clip, c.clipT, LOOPS.has(c.clip)).map(p => p[2])), SKIN = .055;
  const frames = F.map(f => { const k0 = him(f, kid); if (!k0) return f; const k = { ...(late ? then(f.t - late * ease((f.t - dive + .7) / .7)) || k0 : k0) }; k.x += way * o; k.y += y; if (k.rx != null) { k.rx += way * o; k.ry += y; } if (low) { if (/^dive_/.test(k.clip)) { k.clip = down(k.clip); k.rz = (k.rz ?? 0) * .4; } if (k.blend && /^dive_/.test(k.blend.clip)) k.blend = { ...k.blend, clip: down(k.blend.clip) }; }
    const z = lerp(lowest(k), k.blend ? lowest(k.blend) : 0, k.blend ? clamp(k.blend.w, 0, 1) : 0), up = SKIN - z - (k.rz ?? 0); if (up > .02) k.rz = +((k.rz ?? 0) + up - .02).toFixed(4);
    return { ...f, men: f.men.map(m => m.id === kid ? k : m) }; });
  return { ...tr, frames };
}
function room(tr, kid) { const [a, b] = flight(tr); let d = 9; for (const f of tr.frames) { if (f.t < a - 1 || f.t > b + 1.5) continue; const k = him(f, kid); for (const m of f.men) if (k && m.id !== kid) d = Math.min(d, Math.hypot(m.x - k.x, m.y - k.y)); } return d; }
// every other dive that is tried: a step aside, a step out, later, low
const TRY = [0, .15, .3, .45, .6, .9, 1.2, 1.5].flatMap(o => [0, .2, .4, .8, 1.2].flatMap(y => [0, .12, .24].flatMap(late => [0, 1].map(low => ({ o, y, late, low })))));
/** His try: which way he dives against where the ball goes in, and how long after the kick he goes. way: 1 the ball's way, -1 the other, 0 no dive */
export function effort(tr, T, kid = keeperOf(tr)) {
  const [a, b] = flight(tr), f = tr.frames.find(f => f.t > a - .8 && /^dive_/.test(him(f, kid)?.clip || "")); if (!f) return { way: 0, after: null };
  // the way his head points once he is stretched out, against where the ball crosses the line
  const k = him(f, kid), l = him(frameAt(tr, Math.min(tr.frames.at(-1).t, Math.max(b, f.t + .5))), kid), B = bars(l, T), go = B[1][1][0] - B[0][0][0], to = frameAt(tr, b).ball.x - (k.rx ?? k.x);
  return { way: Math.abs(to) < .4 || Math.abs(go) < .2 ? 0 : Math.sign(go) === Math.sign(to) ? 1 : -1, after: +(f.t - a).toFixed(2), go: +go.toFixed(2), to: +to.toFixed(2) };
}
/** How far his body goes past a post (metres, 0 = never) in the two seconds before the kick, and in the flight. Only near his goal: a keeper
 *  who has come out further than 4 m for a man on his own may be where the ball is. A dive ends outside the post when the ball does */
export function outside(tr, T, kid = keeperOf(tr)) {
  const [a, b] = flight(tr), most = (p, q) => tr.frames.reduce((w, f) => { if (f.t < p || f.t > q) return w; const k = him(f, kid); return k && k.y < 4 ? Math.max(w, Math.abs(k.x - CX) - 3.66) : w; }, 0); return { before: +most(a - 2, a).toFixed(2), flight: +most(a, b).toFixed(2) };
}
/** -> { tr, film, gap, hide, was, fix }: the goal with clear air round him. cut(track) gives its film: the cameras follow the men, so another
 *  dive is another film, and it only counts if it passes with the cameras it will be filmed with. No goal, or no keeper: left alone */
export function clearKeeper(tr, cut, T) {
  const kid = keeperOf(tr), film = cut(tr); if (!kid || !goalOf(tr)) return { tr, film }; const was = { gap: air(tr, T, kid), hide: hidden(tr, film, T, kid) }, start = { tr, film, ...was, was }; if ((was.gap >= AIR && was.hide <= HIDE) || savedFirst(tr)) return start;   // a save that spills stays as it is: another move is tried instead (batch3d.mjs)
  // of all the dives that pass, the one that gets closest to the ball: with two metres of air he looks as if he does not try (25 Dec 2026).
  // A later start costs a little, it slows him down and then hurries him
  const near = Math.min(.75, room(tr, kid)), side = effort(tr, T, kid).way, score = (gap, hide) => Math.min(gap, AIR) * 10 - Math.max(0, hide - HIDE) * .5, L = []; let best = null;
  for (const c of TRY) { const q = moved(tr, c, kid, T), gap = air(q, T, kid); if (gap < 0 || room(q, kid) < near - .02 || (side === 1 && effort(q, T, kid).way !== 1)) continue; L.push({ c, q, gap, first: hidden(q, film, T, kid), cost: gap + (c.late ? .1 + c.late : 0) + c.low * .05 + (gap < AIR ? 5 : 0) }); }
  L.sort((x, y) => (x.first > 4) - (y.first > 4) || x.cost - y.cost);
  for (const { c, q, gap } of L.slice(0, 40)) { const own = cut(q), hide = hidden(q, own, T, kid), r = { tr: q, film: own, gap, hide, was, fix: c, sc: score(gap, hide) }; if (gap >= AIR && hide <= HIDE) return r; if (!best || r.sc > best.sc) best = r; }
  return best && best.sc > score(was.gap, was.hide) ? best : start;
}
