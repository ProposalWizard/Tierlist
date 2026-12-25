// The goalkeeper never touches a goal. From the kick until the ball is over the line there is clear air between the ball and every part of him,
// measured in 3D 120 times a second, and he hides the ball from the camera for one picture at most. If a goal fails, his dive is changed
// (later, shorter or lower), never the ball and never the result. A goal that passes is left exactly as it was.
import { frameAt } from "./stadium.mjs"; import { beatsOf } from "./cuts.mjs";
export const AIR = .2, HIDE = 1, BALL = .11, CX = 34;   // metres of air, pictures (at 30 a second: less than one at 12 a second), the ball's radius, the middle of the goal
const LOOPS = new Set(["idle", "walk", "jog", "run", "sprint", "dribble_run", "ready_shuffle", "slump_walk", "walk_relaxed", "celebrate_safe"]), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// the body as round bars: from joint, to joint, thickness, how far it goes on past the second joint (the glove past the wrist, the top of the head)
const BODY = [["Hips", "Spine02", .17, 0], ["Spine02", "Head", .13, .13], ["LeftArm", "RightArm", .1, 0], ["LeftUpLeg", "LeftLeg", .09, 0], ["RightUpLeg", "RightLeg", .09, 0], ["LeftLeg", "LeftFoot", .07, 0], ["RightLeg", "RightFoot", .07, 0], ["LeftFoot", "LeftToeBase", .06, .06], ["RightFoot", "RightToeBase", .06, .06],
  ["LeftArm", "LeftForeArm", .065, 0], ["RightArm", "RightForeArm", .065, 0], ["LeftForeArm", "LeftHand", .06, .16], ["RightForeArm", "RightHand", .06, .16]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function segs(p1, q1, p2, q2) {   // the distance between two bars, and how far along the first one it is
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1) || 1e-9, e = dot(d2, d2) || 1e-9, f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b; let s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  return { d: Math.hypot(...[0, 1, 2].map(i => p1[i] + d1[i] * s - p2[i] - d2[i] * t)), s };
}
/** The bars of a man where the page draws him (the clip he is leaving mixed in) */
function bars(m, T) {
  const at = c => T.jointsAt(c.clip, c.clipT, LOOPS.has(c.clip)), A = at(m), w = m.blend ? clamp(m.blend.w, 0, 1) : 0, B = w ? at(m.blend) : null, P = A.map((p, i) => { const q = B ? p.map((v, k) => v + (B[i][k] - v) * w) : p, o = T.toWorld(q, m.facing, !!m.mirror); return [(m.rx ?? m.x) + o.x, (m.ry ?? m.y) + o.y, q[2] + (m.rz ?? 0)]; });
  return BODY.map(([a, b, r, on]) => { const p = P[T.J[a]], q = P[T.J[b]]; if (!on) return [p, q, r, a + "-" + b]; const d = sub(q, p), L = Math.hypot(...d) || 1; return [p, q.map((v, i) => v + d[i] / L * on), r, a + "-" + b]; });
}
export const flight = tr => { const { strike, goal } = beatsOf(tr); return [strike?.t ?? goal.t - .7, goal.t]; };
const keeperOf = tr => tr.men.find(m => m.team === "def" && m.keeper)?.id;
/** The least air between the ball and the keeper on the way in -> { gap, t, part } */
export function air(tr, T, kid = keeperOf(tr)) {
  const [a, b] = flight(tr); let best = { gap: 9 }; for (let t = a; t <= b + 1e-6; t += 1 / 120) { const f = frameAt(tr, t), k = f.men.find(m => m.id === kid); if (!k) continue; const q = [f.ball.x, f.ball.y, Math.max(BALL, f.ball.z || 0)]; if (Math.hypot(k.x - q[0], k.y - q[1]) > 4) continue; for (const [p1, p2, r, part] of bars(k, T)) { const g = segs(p1, p2, q, q).d - r - BALL; if (g < best.gap) best = { gap: g, t: t - a, part }; } } return { ...best, gap: +best.gap.toFixed(3) };
}
/** How many pictures the ball and he are on top of each other on the screen while it is on its way, however far apart they are in depth:
 *  he covers it, or it is drawn over him (then it looks as if it goes through him). For a third of a second after the line it only counts
 *  when he covers it: from behind the goal the ball in the net is in front of him, and that is how it should look. frames: [{ t, cam }] */
export function hidden(tr, frames, T, kid = keeperOf(tr)) {
  const [a, b] = flight(tr); let n = 0; for (const fr of frames) { if (fr.t < a || fr.t > b + .34) continue; const f = frameAt(tr, fr.t), k = f.men.find(m => m.id === kid); if (k && over(k, f.ball, fr.cam, T, fr.t > b + 1 / 30)) n++; } return n;
}
/** How many pictures of the half second after the line the ball in the net is right on top of him on the screen. A few are fine; if it stays
 *  there it looks as if he has caught it */
export function caught(tr, frames, T, kid = keeperOf(tr)) {
  const b = flight(tr)[1]; let n = 0; for (const fr of frames) { if (fr.t <= b + 1 / 30 || fr.t > b + .5) continue; const f = frameAt(tr, fr.t), k = f.men.find(m => m.id === kid); if (k && over(k, f.ball, fr.cam, T)) n++; } return n;
}
/** Seen from this camera, is the ball on top of him or behind him? covered: only when it is behind him */
export function over(k, ball, cam, T, covered = false) {
  const c = [cam.pos[0] + CX, cam.pos[2], cam.pos[1]], q = [ball.x, ball.y, Math.max(BALL, ball.z || 0)], d = sub(q, c), L = Math.hypot(...d), far = c.map((v, i) => v + d[i] / L * (L + 40)); return bars(k, T).some(([p1, p2, r]) => { const s = segs(c, far, p1, p2); return s.d < r + .04 + BALL * .9 * s.s * (L + 40) / L && (!covered || s.s * (L + 40) < L); });
}
/** His dive changed: o = metres he stands further from the ball, all the way through; y = metres further out from his line; late = seconds later; low = the low dive, and he gets less height */
export function moved(tr, { o, late, low, y = 0 }, kid = keeperOf(tr)) {
  const [a, b] = flight(tr), at = t => frameAt(tr, t).men.find(m => m.id === kid), dive = tr.frames.find(f => f.t > a - .8 && /^dive_/.test(f.men.find(m => m.id === kid)?.clip || ""))?.t ?? a, bx = frameAt(tr, b).ball.x, way = Math.sign((at(dive)?.x ?? CX) - bx) || 1, down = c => c.replace(/^(dive_(?:left|right))(_high)?$/, (_, d, h) => h ? d : d + "_low");
  // him at another moment. Never halfway between two different moves: the place his body hangs from is not the same in both
  const F = tr.frames, step = F[1].t - F[0].t, him = i => F[Math.max(0, Math.min(F.length - 1, i))].men.find(m => m.id === kid), then = t => { const v = Math.max(0, t / step), i = Math.floor(v), A = him(i), B = him(i + 1); return A && B && (A.clip !== B.clip || A.blend?.clip !== B.blend?.clip) ? (v - i < .5 ? A : B) : frameAt(tr, Math.max(0, t)).men.find(m => m.id === kid); };
  const frames = tr.frames.map(f => { const k0 = f.men.find(m => m.id === kid); if (!k0) return f; const k = { ...(late ? then(f.t - late * ease((f.t - dive + .7) / .7)) || k0 : k0) }; k.x += way * o; k.y += y; if (k.rx != null) { k.rx += way * o; k.ry += y; } if (low) { if (/^dive_/.test(k.clip)) { k.clip = down(k.clip); k.rz = (k.rz ?? 0) * .4; } if (k.blend && /^dive_/.test(k.blend.clip)) k.blend = { ...k.blend, clip: down(k.blend.clip) }; } return { ...f, men: f.men.map(m => m.id === kid ? k : m) }; });
  return { ...tr, frames };
}
/** The nearest another man gets to him while the ball is on its way */
function room(tr, kid) { const [a, b] = flight(tr); let d = 9; for (const f of tr.frames) { if (f.t < a - 1 || f.t > b + 1.5) continue; const k = f.men.find(m => m.id === kid); for (const m of f.men) if (k && m.id !== kid) d = Math.min(d, Math.hypot(m.x - k.x, m.y - k.y)); } return d; }
// cheapest first: a low dive, a step aside, a step out. A later start is the last resort, because it slows him down and then hurries him
const TRY = [0, .3, .6, .9, 1.2, 1.5].flatMap(o => [0, .4, .8, 1.2].flatMap(y => [0, .12, .24].flatMap(late => [0, 1].map(low => ({ o, y, late, low, cost: o / .45 + y / .6 + (late ? 3 + late * 5 : 0) + low * .7 }))))).sort((x, y) => x.cost - y.cost);
/** -> { tr, gap, hide, was, fix }: the goal with clear air round him. frames: the cameras this goal is filmed with */
export function clear(tr, frames, T) {
  const kid = keeperOf(tr); if (!kid) return { tr, gap: 9, hide: 0 }; const was = { ...air(tr, T, kid), hide: hidden(tr, frames, T, kid) }; if (was.gap >= AIR && was.hide <= HIDE) return { tr, gap: was.gap, hide: was.hide, was }; const near = Math.min(.75, room(tr, kid)); let best = null;
  for (const c of TRY) { const q = moved(tr, c, kid), g = air(q, T, kid); if (best && g.gap < Math.min(AIR, best.gap)) continue; if (room(q, kid) < near - .02) continue; const h = hidden(q, frames, T, kid), ok = g.gap >= AIR && h <= HIDE, sc = Math.min(g.gap, AIR) * 10 - Math.max(0, h - HIDE) * .5; if (ok) return { tr: q, gap: g.gap, hide: h, was, fix: c }; if (!best || sc > best.sc) best = { tr: q, gap: g.gap, hide: h, was, fix: c, sc }; }
  return best;
}
