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
  return ts.map((t, i) => { const u = ease(i / (n - 1)), [ax, ay] = sm[i], X = lerp(best.X, p.x, .1 * u), Y = lerp(best.Y, p.y, .1 * u), D = Math.hypot(ax - X, ay - Y), fov = clamp(2 * Math.atan(1.28 / Math.max(2.2, D)) * 180 / Math.PI, 16, 46); return { t, cam: { pos: three(X, Y, r.high + .1), at: three(ax, ay, r.high - .12), fov: +fov.toFixed(2), dof: null } }; });
}
/** The whole clip: [{t, cam}], and where in it the strike and the ball over the line are, in seconds */
export function cutOf(tr, us, shotsFor, seed, fps = 30) {
  const { strike, goal } = beatsOf(tr), sT = strike?.t ?? goal.t - .7, from = Math.max(tr.frames[0].t, sT - BEFORE), r = reaction(tr, us), to = goal.t + (r ? AFTER : .42); let live = null;
  for (const sd of [seed, `${seed}|b`, `${seed}|c`, `${seed}|d`]) { const s = shotsFor(tr, { fps, seed: sd }).segments.find(q => q.name === "live"), part = s.frames.filter(f => f.t >= from && f.t <= to), kinds = new Set(part.map(f => s.shots[f.shot]?.type)); const ok = !kinds.has("closeup") && !kinds.has("keeperReact"); live ||= { part, kinds, s }; if (ok && !kinds.has("keeperPov")) { live = { part, kinds, s }; break; } }
  const a = live.part.map(f => ({ t: f.t, cam: f.cam })), b = r ? reactCam(tr, r, fps) : [];
  return { frames: [...a, ...b], strike: Math.max(0, sT - a[0].t), line: goal.t - a[0].t, cut: a.length / fps, react: r?.kind || "none", who: r?.who, shots: [...live.kinds].join(">") };
}
