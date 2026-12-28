// How a filmed goal is cut: the strike and the ball going in (the shared director's own cameras), then one reaction.
// A United goal ends on the scorer arriving and celebrating. A goal against United ends on their keeper picking himself up,
// or on a defender with his head down. If there is nothing worth looking at, the clip stops just after the ball is in the net.
import { frameAt } from "./stadium.mjs";
const CX = 34, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, three = (x, y, z) => [+(x - CX).toFixed(3), +z.toFixed(3), +y.toFixed(3)];
export const BEFORE = 1.5, AFTER = .55, HAPPY = ["knee_slide", "celebrate_roar", "celebrate_airplane", "celebrate_jump", "celebrate_pump", "celebrate_own_name"];
const LOW = /dejected|frustrated/, UP = /dive|save|parry/;
export const beatsOf = tr => ({ strike: tr.beats.find(b => ["shot", "header"].includes(b.kind)), goal: tr.beats.find(b => b.kind === "goal"), party: tr.beats.find(b => b.kind === "celebration") });
/** Who to look at once it is in, and when */
export function reaction(tr, us) {
  const { goal, party } = beatsOf(tr), end = tr.frames.at(-1).t, at = (id, t) => frameAt(tr, t).men.find(m => m.id === id);
  if (us) return party && HAPPY.includes(party.style) ? { who: party.who, t0: Math.max(goal.t + AFTER, party.t - .55), t1: Math.min(end - .05, party.t + 1.75), high: party.style === "knee_slide" ? .75 : 1.25, dist: party.style === "knee_slide" ? 5.4 : 5.0, kind: party.style, pivot: party.t + (party.style === "knee_slide" ? 1.0 : .7) } : null;
  const gk = tr.men.find(m => m.team === "def" && m.keeper), t = goal.t + .95; if (gk) { const a = at(gk.id, t); if (a && UP.test(a.clip)) return { who: gk.id, t0: t, t1: Math.min(end - .05, t + 1.7), high: .85, dist: 4.8, kind: "keeper gets up", pivot: t + 1.0, pitchSide: true }; }
  // no dive to get up from: the nearest defender who drops his head
  let best = null; for (const m of tr.men.filter(m => m.team === "def" && !m.keeper)) { const f = tr.frames.find(f => f.t > goal.t + .6 && LOW.test(f.men.find(q => q.id === m.id)?.clip || "")); if (f && f.t < end - 1.6) { const p = f.men.find(q => q.id === m.id), d = Math.hypot(p.x - CX, p.y) + (f.t - goal.t) * 3; if (!best || d < best.d) best = { d, who: m.id, t0: f.t + .15, t1: f.t + 1.75, high: 1.35, dist: 4.4, kind: "defender, head down", pivot: f.t + 1 }; } } return best;
}
/** A still camera at the side of the pitch that turns with him and moves in slowly, placed where nobody stands in the way */
function reactCam(tr, r, fps) {
  const n = Math.max(2, Math.round((r.t1 - r.t0) * fps)), ts = Array.from({ length: n }, (_, i) => r.t0 + i / fps), snap = ts.map(t => frameAt(tr, t)), him = f => f.men.find(m => m.id === r.who), p = him(frameAt(tr, r.pivot)), f = r.pitchSide ? Math.atan2(1, (CX - p.x) * .02) : p.facing; let best = null;
  for (const d of [r.dist, r.dist * 1.25, r.dist * 1.5]) for (const a of [.35, -.35, 0, .7, -.7, 1.05, -1.05]) { const X = p.x + Math.cos(f + a) * d, Y = p.y + Math.sin(f + a) * d; let bad = Y < 1.2 && !r.pitchSide ? 3 : 0; if (X < -2 || X > 70) bad += 4;
    snap.forEach((s, i) => { if (i % 4) return; const h = him(s), dx = h.x - X, dy = h.y - Y, L2 = dx * dx + dy * dy || 1; if (Math.sqrt(L2) < 2.3) bad += 2; for (const m of s.men) { if (m.id === r.who) continue; const q = Math.hypot(m.x - X, m.y - Y); if (q < 1.3) bad += 2; const w = ((m.x - X) * dx + (m.y - Y) * dy) / L2; if (w > .03 && w < .9 && Math.hypot(X + dx * w - m.x, Y + dy * w - m.y) < .6) bad += 1; } });
    const sc = bad * 10 + Math.abs(a) * .6 + (d / r.dist - 1) * 2; if (!best || sc < best.sc) best = { sc, X, Y, d, bad }; }
  // the aim follows him with a little lag, like a person holding the camera
  const raw = snap.map(s => { const h = him(s); return [h.x, h.y]; }), k = 1 - Math.exp(-1 / fps / .12), sm = raw.map(q => [...q]); for (let i = 1; i < n; i++) for (const j of [0, 1]) sm[i][j] = sm[i - 1][j] + (sm[i][j] - sm[i - 1][j]) * k; for (let i = n - 2; i >= 0; i--) for (const j of [0, 1]) sm[i][j] = sm[i + 1][j] + (sm[i][j] - sm[i + 1][j]) * k;
  // who: the page hides anybody this close to the lens except the man we are looking at. If he walks right up to the camera, the shot ends there
  const out = ts.map((t, i) => { const u = ease(i / (n - 1)), [ax, ay] = sm[i], X = lerp(best.X, p.x, .1 * u), Y = lerp(best.Y, p.y, .1 * u), D = Math.hypot(ax - X, ay - Y), fov = clamp(2 * Math.atan(1.28 / Math.max(2.2, D)) * 180 / Math.PI, 16, 54); return { t, D, cam: { pos: three(X, Y, r.high + .1), at: three(ax, ay, r.high - .12), fov: +fov.toFixed(2), dof: null, who: r.who } }; }), close = out.findIndex((f, i) => i > fps * 1.1 && f.D < 2.5);
  return (close > 0 ? out.slice(0, close) : out).map(({ t, cam }) => ({ t, cam }));
}
/** Where a point of the pitch lands in the picture (0 to 1 both ways), or null when it is behind the lens */
function spot(cam, x, y, z, aspect = 16 / 9) {
  const e = cam.pos, d = [cam.at[0] - e[0], cam.at[1] - e[1], cam.at[2] - e[2]], L = Math.hypot(...d) || 1, f = d.map(q => q / L), h = Math.hypot(f[0], f[2]) || 1, r = [-f[2] / h, 0, f[0] / h], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], v = [x - CX - e[0], z - e[1], y - e[2]], q = w => v[0] * w[0] + v[1] * w[1] + v[2] * w[2], far = q(f), th = Math.tan(cam.fov * Math.PI / 360);
  return far < .3 ? null : { X: (1 + q(r) / far / (th * aspect)) / 2, Y: (1 - q(u) / far / th) / 2 };
}
/** How well a camera shows the strike (the scorer, big enough to know him, and the ball at his feet) and the ball going in (the ball, and a goal big enough to see) */
function shown(tr, part, who, sT, gT) {
  let n = 0, man = 0, big = 0, feet = 0, m = 0, fly = 0, goal = 0;
  for (const f of part) { if (f.t < sT - .5 || f.t > gT + .1) continue; const g = frameAt(tr, f.t), b = spot(f.cam, g.ball.x, g.ball.y, Math.max(.1, g.ball.z || 0)), ball = b && b.X > .02 && b.X < .98 && b.Y > .02 && b.Y < .98;
    if (f.t < sT + .07) { n++; const p = g.men.find(q => q.id === who), a = p && spot(f.cam, p.x, p.y, 0), h = p && spot(f.cam, p.x, p.y, 1.85); if (a && h && h.X > .04 && h.X < .96 && h.Y > -.02 && a.Y < 1.06) { man++; big += a.Y - h.Y; } if (ball) feet++; } else { m++; if (ball) fly++; const lo = spot(f.cam, CX, 0, 0), hi = spot(f.cam, CX, 0, 2.44); goal += lo && hi ? Math.abs(lo.Y - hi.Y) : 1; } }
  return { man: man / (n || 1), size: big / (man || 1), feet: feet / (n || 1), fly: fly / (m || 1), goal: goal / (m || 1) };
}
/** Our own camera for a shot the shared ones miss: behind him and to one side, so the man, the ball at his feet and the goal are in one
 *  picture. It runs with him, stops when he hits it, and turns with the ball. Given gT (when it crosses the line) it also zooms in
 *  behind the ball, so the goal fills about three quarters of the picture as the net takes it, both posts and the bar still in it */
function strikeCam(tr, who, sT, t0, t1, fps, gT = 0) {
  const n = Math.max(2, Math.round((t1 - t0) * fps)), ts = Array.from({ length: n }, (_, i) => t0 + i / fps), him = t => frameAt(tr, Math.min(t, sT)).men.find(m => m.id === who), S = him(sT), L = Math.hypot(CX - S.x, S.y) || 1, D = [(CX - S.x) / L, -S.y / L]; let best = null;
  for (const k of [1, -1]) for (const [back, out] of [[4.2, 4.4], [5.2, 3.4], [3.4, 5.6], [6, 5.4]]) { const o = [-D[0] * back - D[1] * k * out, -D[1] * back + D[0] * k * out]; let bad = 0;
    ts.forEach((t, i) => { if (i % 4) return; const f = frameAt(tr, t), h = him(t), X = h.x + o[0], Y = h.y + o[1]; if (X < -1.5 || X > 69.5) bad += 3; for (const q of [h, f.ball]) { const dx = q.x - X, dy = q.y - Y, L2 = dx * dx + dy * dy || 1; for (const m of f.men) { if (m.id === who) continue; if (Math.hypot(m.x - X, m.y - Y) < 1.4) bad += 2; const w = ((m.x - X) * dx + (m.y - Y) * dy) / L2; if (w > .03 && w < .92 && Math.hypot(X + dx * w - m.x, Y + dy * w - m.y) < .55) bad += 1; } } });
    const sc = bad + Math.abs(back - 4.2) * .4 + Math.abs(out - 4.4) * .3; if (!best || sc < best.sc) best = { sc, o }; }
  const raw = ts.map(t => { const h = him(t); return [h.x, h.y]; }), k = 1 - Math.exp(-1 / fps / .15), sm = raw.map(q => [...q]); for (let i = 1; i < n; i++) for (const j of [0, 1]) sm[i][j] = sm[i - 1][j] + (sm[i][j] - sm[i - 1][j]) * k; for (let i = n - 2; i >= 0; i--) for (const j of [0, 1]) sm[i][j] = sm[i + 1][j] + (sm[i][j] - sm[i + 1][j]) * k;
  const end = gT && frameAt(tr, gT).ball;
  return ts.map((t, i) => { const [x, y] = sm[i], b = frameAt(tr, t).ball, u = ease((t - sT) / .4) * .8, X = x + best.o[0], Y = y + best.o[1], aim = [lerp(x + D[0] * 2.6, b.x, u), lerp(y + D[1] * 2.6, b.y, u), lerp(1, clamp(b.z || 0, 0, 3) * .6 + .5, u)]; let fov = lerp(40, 30, ease((t - sT) / .5));
    if (gT) { const z = ease((t - sT - .06) / Math.max(.3, (gT - sT) * .84)), goal = [CX + clamp(end.x - CX, -3.66, 3.66) * .12, 0, 1.2], wide = Math.abs(Math.atan2(CX + 3.66 - X, Y) - Math.atan2(CX - 3.66 - X, Y)), far = Math.hypot(CX - X, Y), near = clamp(Math.max(2 * Math.atan(Math.tan(wide / 2) / .74 * 9 / 16), 2 * Math.atan(1.22 / .46 / far)) * 180 / Math.PI, 8, 30); for (const j of [0, 1, 2]) aim[j] = lerp(aim[j], goal[j], z); fov = lerp(40, near, z); }
    return { t, cam: { pos: three(X, Y, 1.55), at: three(...aim), fov: +fov.toFixed(2), dof: null } }; });
}
/** Raised behind the goal, looking out through it: the shot comes at us, the keeper goes for it, the net takes it. The shared director only
 *  offers this one for headers */
function behindCam(tr, t0, t1, side, fps) {
  const n = Math.max(2, Math.round((t1 - t0) * fps)), ts = Array.from({ length: n }, (_, i) => t0 + i / fps), rows = ts.map(t => { const b = frameAt(tr, t).ball, y = Math.max(0, b.y), pos = [CX + clamp((b.x - CX) * .25, -3, 3) + side * 1.5, -11, 4.8], at = [lerp(b.x, CX, lerp(.35, .82, ease(1 - y / 12))), lerp(b.y, 9, .35), lerp(clamp(b.z || 0, 0, 3) * .5 + .4, .8, .35) + .32], D = Math.hypot(at[0] - pos[0], at[1] - pos[1], at[2] - pos[2]), span = clamp(13 + y * .2, 13, 20); return [...pos, ...at, 2 * Math.atan(span / 2 / D / (16 / 9)) * 180 / Math.PI]; });
  const k = 1 - Math.exp(-1 / fps / .3); for (let i = 1; i < n; i++) for (let j = 0; j < 7; j++) rows[i][j] = rows[i - 1][j] + (rows[i][j] - rows[i - 1][j]) * k; for (let i = n - 2; i >= 0; i--) for (let j = 0; j < 7; j++) rows[i][j] = rows[i + 1][j] + (rows[i][j] - rows[i + 1][j]) * k;
  return ts.map((t, i) => { const r = rows[i]; return { t, cam: { pos: three(r[0], r[1], r[2]), at: three(r[3], r[4], r[5]), fov: +r[6].toFixed(2), dof: null, net: .3 } }; });
}
/** Low beside the six-yard box, looking across the goal: the dive, the ball going past him and the net behind it are in one picture. (The shared
 *  view along the goal line has the keeper behind the post and the ball a dot.) It starts with the ball in it and closes in on the goal: both
 *  posts, the bar and the ball in the net stay in the picture */
function postCam(tr, t0, t1, gT, fps) {
  const n = Math.max(2, Math.round((t1 - t0) * fps)), ts = Array.from({ length: n }, (_, i) => t0 + i / fps), kid = tr.men.find(m => m.team === "def" && m.keeper)?.id, end = frameAt(tr, gT).ball; let best = null;
  for (const side of [1, -1]) for (const [dx, dy] of [[9, 6.4], [8, 7.6], [10.5, 5.6], [9.5, 8.4]]) { const X = CX + side * dx, Y = dy; let bad = 0; ts.forEach((t, i) => { if (i % 3) return; const f = frameAt(tr, t); for (const m of f.men) { if (m.id === kid) continue; if (Math.hypot(m.x - X, m.y - Y) < 1.8) bad += 3; for (const [qx, qy, v] of [[f.ball.x, f.ball.y, 1], [CX, 0, .6], [CX + side * 3, 0, .6], [CX - side * 3, 0, .4]]) { const ex = qx - X, ey = qy - Y, L2 = ex * ex + ey * ey || 1, w = ((m.x - X) * ex + (m.y - Y) * ey) / L2; if (w > .03 && w < .95 && Math.hypot(X + ex * w - m.x, Y + ey * w - m.y) < .5) bad += v; } } });
    const sc = bad + (Math.sign(end.x - CX) === side ? 0 : .4) + Math.abs(dy - 6.4) * .1; if (!best || sc < best.sc) best = { sc, X, Y }; }
  const { X, Y } = best, dir = (x, y) => Math.atan2(y - Y, x - X), near = (a, b) => { while (a - b > Math.PI) a -= 2 * Math.PI; while (b - a > Math.PI) a += 2 * Math.PI; return a; }, net = frameAt(tr, gT + .22).ball, ends = [dir(CX - 3.66, 0)]; for (const [x, y] of [[CX + 3.66, 0], [net.x, net.y]]) ends.push(near(dir(x, y), ends[0])); const p = Math.min(...ends), q = Math.max(...ends), mid = (p + q) / 2, wide = q - p, D = Math.hypot(CX - X, Y), close = Math.min(...[-3.66, 3.66].map(x => Math.hypot(CX + x - X, Y) * Math.cos(near(dir(CX + x, 0), mid) - mid)));
  // it turns with the ball and arrives on the goal just before the ball does
  return ts.map(t => { const b = frameAt(tr, Math.min(t, gT)).ball, u = ease((t - t0) / Math.max(.25, (gT - t0) * .85)), ball = near(dir(b.x, b.y), mid), a = lerp(ball, mid, .15 + .85 * u), h = clamp(Math.max(wide / lerp(.5, .68, u), 2.35 * Math.abs(ball - a), u * 2 * Math.atan(1.42 / .92 / close * 16 / 9)), .3, 1.2); return { t, cam: { pos: three(X, Y, 1.45), at: three(X + Math.cos(a) * D, Y + Math.sin(a) * D, 1.2), fov: +(2 * Math.atan(Math.tan(h / 2) * 9 / 16) * 180 / Math.PI).toFixed(2), dof: null } }; });
}
/** The whole clip: [{t, cam}], and where in it the strike and the ball over the line are, in seconds. The shared director offers a few ways
 *  to film the same goal. The best camera for the strike and the best one for the ball going in win, and no shot is shorter than half a second.
 *  not: cameras that may not show the ball going in. turn: which goal of the film this is. Behind the goal, beside the goal and behind the scorer take turns, unless one of them shows it badly */
export function cutOf(tr, us, shotsFor, seed, fps = 30, turn = null, not = []) {
  const { strike, goal } = beatsOf(tr), sT = strike?.t ?? goal.t - .7, first = tr.frames[0].t, r = reaction(tr, us), to = goal.t + (r ? AFTER : .42), at = sT + .065, who = strike?.who, head = strike?.kind === "header" || /header/.test(strike?.finish || ""), ways = [];
  for (let i = 0; i < 16; i++) { const s = shotsFor(tr, { fps, seed: i ? `${seed}|${i}` : seed }).segments.find(q => q.name === "live"), kind = f => s.shots[f.shot]?.type; let part = s.frames.filter(f => f.t >= Math.max(first, sT - BEFORE) && f.t <= to); if (!part.length) continue;
    // the opening shot: give it time to be read, or leave it out
    const next = part.find(f => f.shot !== part[0].shot); if (next && next.t - part[0].t < .6) { if (!head && sT - next.t >= .85) part = part.filter(f => f.t >= next.t); else { const a = part[0].shot, from = Math.max(first, next.t - .85); part = s.frames.filter(f => f.t >= from && f.t <= to && (f.t >= next.t || f.shot === a)); } }
    ways.push({ i, f: part.map(f => ({ t: f.t, cam: f.cam, kind: kind(f) })) }); }
  let dice = 0; for (const c of seed) dice = (dice * 31 + c.charCodeAt(0)) >>> 0; const pick = k => ((dice >>> k) % 100) / 100, LIKE = turn == null ? { behind: pick(1) * .7, post: pick(5) * .7, ours: pick(9) * .7 } : Object.fromEntries(["behind", "post", "ours"].map((k, i) => [k, turn % 3 === i ? .75 : .1])), grid = t => Math.ceil(t * fps - 1e-6) / fps;
  if (who && !head) ways.push({ i: "ours", f: strikeCam(tr, who, sT, grid(Math.max(first, sT - 1.35)), to, fps, goal.t).map(f => ({ ...f, kind: "ours" })) }); if (!head) ways.push({ i: "behind", f: behindCam(tr, grid(at), to, pick(3) < .5 ? -1 : 1, fps).map(f => ({ ...f, kind: "behind" })) }); ways.push({ i: "post", f: postCam(tr, grid(at), to, goal.t, fps).map(f => ({ ...f, kind: "post" })) });
  const bad = f => f.some(q => q.kind === "closeup" || q.kind === "keeperReact") ? 9 : 0; let best = null;
  // a shot of one or two frames at the join would only be a flash: the shot next to it is held instead
  const tail = f => { const n = f.length; let k = n - 1; while (k > 0 && f[k - 1].kind === f[n - 1].kind) k--; return k > 0 && n - k < 6 ? f.map((q, i) => i < k ? q : { ...q, cam: f[k - 1].cam, kind: f[k - 1].kind }) : f; }, lead = f => { const c = f.findIndex(q => q.kind !== f[0].kind); return c > 0 && c < 6 ? f.map((q, i) => i < c ? { ...q, cam: f[c].cam, kind: f[c].kind } : q) : f; };
  const A = ways.map(w => { const f = tail(w.f.filter(q => q.t < at)), v = shown(tr, f, who, sT, goal.t); return { ...w, f, v, end: f.at(-1)?.kind, sc: f.length ? 3 * v.man + 2 * Math.min(1, v.size / .3) + v.feet + (head && f[0].kind === "dolly" ? .4 : 0) - (w.i === "ours" ? .6 : 0) - bad(f) : -99 }; });
  const B = ways.map(w => { const f = lead(w.f.filter(q => q.t >= at)), v = shown(tr, f, who, sT, goal.t); return { ...w, f, v, start: f[0]?.kind, sc: f.length ? 1.5 * v.fly + Math.min(1, v.goal / .3) - (f.some(q => ["keeperPov", "netcam", "goalLine"].includes(q.kind)) ? .9 : 0) + (LIKE[f[0].kind] || 0) - bad(f) : -99 }; });
  for (const a of A) for (const b of B) { const same = a.i === b.i; if ((!same && a.end === b.start) || b.f.some(q => not.includes(q.kind))) continue; const sc = a.sc + b.sc + (same ? .3 : 0) - (typeof a.i === "number" ? a.i * .001 : 0); if (!best || sc > best.sc) best = { sc, a, b }; }
  const live = [...best.a.f, ...best.b.f], kinds = live.map(f => f.kind).filter((k, i, l) => k !== l[i - 1]), back = r ? reactCam(tr, r, fps) : [];
  return { frames: [...live.map(({ t, cam }) => ({ t, cam })), ...back], strike: Math.max(0, sT - live[0].t), line: goal.t - live[0].t, cut: live.length / fps, react: r?.kind || "none", who: r?.who, shots: kinds.join(">"), ...(process.env.V79_WAYS ? { ways: B.filter(b => typeof b.i !== "number").map(b => ({ kind: b.i, sc: b.sc, fly: b.v.fly, goal: b.v.goal })) } : {}), shows: { ...best.a.v, fly: best.b.v.fly, goal: best.b.v.goal } };
}
/** The shot in the opening: a short wide look at the move, then behind the scorer, a third of the speed as he hits it. It stops when the ball has left his boot, so nobody sees whether it goes in */
export function openingCut(tr, us, shotsFor, seed, fps = 30) {
  const { strike, goal } = beatsOf(tr), sT = strike.t, first = tr.frames[0].t, head = strike.kind === "header" || /header/.test(strike.finish || ""), grid = t => Math.ceil(t * fps - 1e-6) / fps, end = Math.min(sT + .34, goal.t - .16); let near;
  if (head) { near = cutOf(tr, us, shotsFor, seed, fps).frames.filter(f => f.t < sT + .065); for (let t = near.at(-1).t + 1 / fps; t < end; t += 1 / fps) near.push({ t, cam: near.at(-1).cam }); } else near = strikeCam(tr, strike.who, sT, grid(Math.max(first, sT - 1.95)), end, fps * 3).filter((f, i) => f.t >= sT - .13 || i % 3 === 0);
  const swap = near[0].t, from = Math.max(first, sT - 2.9); let wide = []; for (let i = 0; i < 24 && !wide.length; i++) { const s = shotsFor(tr, { fps, seed: `${seed}|open${i}` }).segments.find(q => q.name === "live"), f = s.frames.filter(q => q.t >= from && q.t < swap - .001), k = new Set(f.map(q => s.shots[q.shot]?.type)); if (f.length > 18 && k.size === 1 && (k.has("broadcast") || k.has("spider"))) wide = f; }
  const live = [...wide.map(f => ({ t: f.t, cam: f.cam })), ...near.map(f => ({ t: f.t, cam: f.cam }))]; const hit = live.findIndex(f => f.t >= sT) / fps; return { frames: live, strike: hit, line: live.length / fps, cut: live.length / fps, react: "none", shots: `${wide.length ? "wide>" : ""}${head ? "near" : "ours"}`, shows: {} };
}
