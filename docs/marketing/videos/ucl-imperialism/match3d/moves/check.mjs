// The overlap check (RUL-3D-005) on a generated track: every pair of men, every frame, limb capsules from the measured
// joints. Also: how near the struck/headed ball is to the foot/head at each contact beat.
//   import { checkTrack } from "./check.mjs";  node check.mjs <track.json>...
import fs from "node:fs";
import { jointsAt, J, toWorld, clipdb, LOOP } from "./lib.mjs";

const LOOPS = new Set(["idle", "walk", "jog", "run", "sprint", "dribble_run", "ready_shuffle", "slump_walk", "walk_relaxed", "celebrate_safe"]);
export function worldJoints(s) {
  const js = jointsAt(s.clip, s.clipT, LOOPS.has(s.clip));
  return js.map((p) => { const w = toWorld(p, s.facing, !!s.mirror); return [s.rx + w.x, s.ry + w.y, p[2] + (s.rz ?? 0)]; });
}
const BONES = [["Hips", "Head", 0.15], ["LeftUpLeg", "LeftLeg", 0.075], ["RightUpLeg", "RightLeg", 0.075], ["LeftLeg", "LeftFoot", 0.06], ["RightLeg", "RightFoot", 0.06],
  ["LeftFoot", "LeftToeBase", 0.05], ["RightFoot", "RightToeBase", 0.05], ["LeftArm", "LeftForeArm", 0.055], ["RightArm", "RightForeArm", 0.055], ["LeftForeArm", "LeftHand", 0.045], ["RightForeArm", "RightHand", 0.045]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sb = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function ptSeg(p, a, b) {
  const ab = sb(b, a), l2 = dot(ab, ab), u = l2 > 1e-12 ? Math.min(1, Math.max(0, dot(sb(p, a), ab) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - ab[0] * u, p[1] - a[1] - ab[1] * u, p[2] - a[2] - ab[2] * u);
}
function segDist(p1, q1, p2, q2) {
  const d1 = sb(q1, p1), d2 = sb(q2, p2), r = sb(p1, p2);
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s, t;
  const c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b;
  s = den > 1e-9 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
  t = (b * s + f) / e;
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
  const c1 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], c2 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
  return Math.hypot(...sb(c1, c2));
}
/** The worst gap between two men (negative: bodies pass into each other), with the parts. */
export function pairGap(A, B) {
  let worst = { gap: 9 };
  for (const [a0, a1, ra] of BONES) for (const [b0, b1, rb] of BONES) {
    const g = segDist(A[J[a0]], A[J[a1]], B[J[b0]], B[J[b1]]) - ra - rb;
    if (g < worst.gap) worst = { gap: g, pa: `${a0}-${a1}`, pb: `${b0}-${b1}` };
  }
  return worst;
}
export function checkTrack(tr, o = {}) {
  clipdb();
  const tol = o.tol ?? -0.03; // a hug or a tackle may touch; passing into each other by more than 3 cm is a fail
  const bad = [];
  for (const fr of tr.frames) {
    const W = fr.men.map((s) => ({ s, w: worldJoints(s) }));
    for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) {
      const A = W[i], B = W[j];
      if (Math.hypot(A.w[J.Hips][0] - B.w[J.Hips][0], A.w[J.Hips][1] - B.w[J.Hips][1]) > 2.6) continue;
      const g = pairGap(A.w, B.w);
      if (g.gap < tol) bad.push({ t: fr.t, a: A.s.id, b: B.s.id, ca: A.s.clip, cb: B.s.clip, ...g });
    }
  }
  // group per pair
  const byPair = {};
  for (const b of bad) { const k = `${b.a}|${b.b}`; (byPair[k] ??= []).push(b); }
  const pairs = Object.entries(byPair).map(([k, v]) => { const w = v.reduce((x, y) => (y.gap < x.gap ? y : x)); return { pair: k, frames: v.length, from: v[0].t, to: v.at(-1).t, worst: +w.gap.toFixed(3), at: w.t, parts: `${w.pa} x ${w.pb}`, clips: `${w.ca} / ${w.cb}` }; });
  // the ball through a body: anyone but the man playing it (a beat of his within 0.3 s, or the ball at his feet)
  const ballHits = [];
  const near = (id, t) => (tr.beats ?? []).some((b) => (b.who === id || b.to === id) && Math.abs(b.t - t) < 0.3);
  for (const fr of tr.frames) {
    const b = fr.ball; if (!b || b.inNet) continue;
    const bp = [b.x, b.y, b.z];
    for (const s of fr.men) {
      if (s.id === b.owner || Math.hypot(s.x - b.x, s.y - b.y) > 1.6) continue;
      if (near(s.id, fr.t)) continue;
      const w = worldJoints(s);
      let g = 9, part = "";
      for (const [a0, a1, ra] of BONES) { const d = ptSeg(bp, w[J[a0]], w[J[a1]]) - ra - 0.11; if (d < g) { g = d; part = `${a0}-${a1}`; } }
      if (g < -0.02) ballHits.push({ t: fr.t, id: s.id, clip: s.clip, gap: +g.toFixed(3), part });
    }
  }
  // contacts
  const contacts = [];
  for (const b of tr.beats.filter((x) => x.kind === "contact" || x.kind === "pass" || x.kind === "header" || x.kind === "shot")) {
    const fr = tr.frames.reduce((x, y) => (Math.abs(y.t - b.t) < Math.abs(x.t - b.t) ? y : x));
    const s = fr.men.find((m) => m.id === b.who); if (!s) continue;
    const w = worldJoints(s), ball = [fr.ball.x, fr.ball.y, fr.ball.z];
    const parts = ["LeftToeBase", "RightToeBase", "LeftFoot", "RightFoot", "Head", "LeftLeg", "RightLeg"];
    let best = { d: 9 };
    for (const p of parts) { const d = Math.hypot(...sb(w[J[p]], ball)); if (d < best.d) best = { d, p }; }
    contacts.push({ t: b.t, kind: b.kind, who: b.who, clip: s.clip, d: +best.d.toFixed(2), part: best.p });
  }
  return { pairs, contacts, ballHits };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of process.argv.slice(2)) {
    const r = checkTrack(JSON.parse(fs.readFileSync(f, "utf8")));
    console.log(`\n== ${f.split("/").pop()}  overlaps: ${r.pairs.length} pairs`);
    for (const p of r.pairs.sort((a, b) => a.worst - b.worst).slice(0, 12)) console.log("  ", JSON.stringify(p));
    if (r.ballHits.length) console.log("  ball through a body:", r.ballHits.slice(0, 6).map((h) => `${h.t.toFixed(2)} ${h.id} ${h.clip} ${h.gap} ${h.part}`).join(" | "), `(${r.ballHits.length} frames)`);
    console.log("  contacts:", r.contacts.map((c) => `${c.t.toFixed(1)} ${c.kind} ${c.clip} ${c.d}m(${c.part})`).join(" | "));
  }
}
