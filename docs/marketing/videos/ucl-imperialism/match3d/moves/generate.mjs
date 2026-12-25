// THE MOMENT GENERATOR — one important moment of a simulated game (moments.mjs flavour: type, finish, buildUp, foot,
// passes) as a per-frame track of the whole pitch: 22 men in their clubs' real shapes plus a referee, a build-up of
// passes, the finish (each kind its own clip and ball flight), and what happens after (celebration and hugs, the
// other side's despair, the card). Every man, every frame: where his body is, his turn, the clip and clip time he
// plays (and the clip he is blending out of), his root in 3D (height for a jump); the ball in 3D.
//
//   import { makeMoment } from "./generate.mjs";  const track = makeMoment(spec)
//   spec = { id, seed, home, away, att: <club key>, def: <club key>, type, finish, buildUp, foot, passes, name,
//            xiAtt?, xiDef?, minute?, small? }        (xi: [{name, slot}]; missing → from the squad list)
//
// Pitch frame (as play3d and the director): metres, x across 0..68 (goal centre 34), y along 0..105, z up. The side on
// the ball (att) attacks the goal at y = 0. Facing is a pitch angle (atan2 of the way he looks).
// Output shape: docs at the end of this file (TRACK FORMAT). Nothing here touches the match engine.
import { CX, LEN, BAR, BALL_R, G, clamp, lerp, smoothstep, V, add, sub, mul, len, dist, norm, perp, ang, dirOf, wrap, onPitch, rng,
  toWorld, clipdb, has, dur, jointsAt, J, contactOf, INFO, LOOP, GAITS, managers, lineUp, xiFromSquad, lookFor, idForHead, CACHE } from "./lib.mjs";
import { KITS, kitFor } from "../kits.mjs";
import { pairGap, checkTrack } from "./check.mjs";

const POST = 3.66;
const DT = 1 / 30;
const HALF_W = 7.32 / 2;
/** A footballer's legs, from the game (lib/star/three3d/gait.ts PACE_SPEEDS: sprint 8.2 m/s at pace 100; MOVE: about
 *  0.4 s up to a run): the top speed anyone may run here (a hair under a human sprint), how fast he speeds up and
 *  slows down (m/s²). check.mjs checkMotion fails anything over 9.5 m/s or a jump. */
const APPROACH = process.env.APPROACH === "1";
/** IMP_DIVE=1 (25 Dec 2026): the keeper dives towards the ball. On this pitch a man who faces out (+y) has his left at +x, not at −x, so the
 *  old choice sent him past the ball's line before the kick (outside the post, SEEN) and then diving back at it. Off unless asked for:
 *  films already made with the old moves stay as they are. toward = the way in x, facing out from goal unless back = true */
const diveFix = () => process.env.IMP_DIVE === "1";
/** IMP_FOUL=1 (25 Dec 2026): the man who was fouled stays down until he gets up (he stood, walked and lay down again), and a second yellow and
 *  the red after it come quicker, so both fit in a clip of five seconds (the clip ended on the yellow: a red card nobody saw) */
const foulFix = () => process.env.IMP_FOUL === "1";
const diveSide = (toward, back = false) => ((toward < 0) !== (diveFix() !== back) ? "left" : "right");
export const RUN = { top: 8.6, acc: 8, stop: 10 };
/** How far a man can get in T s from a standing start (a little under RUN, for turns and the ball): the plan uses it
 *  to start men where their first job can be reached. */
export const REACH_IN = (T) => { const v = 7.2, a = 5; T = Math.max(0, T); return T < v / a ? 0.5 * a * T * T : v * T - (v * v) / (2 * a); };

// ─────────────────────────────────────────────────────────────────────────────────────────────── the ball ──
/** A ball flight from a (x,y,z) to b in T s under gravity; `curl` metres of sideways bend at the middle (a finesse). */
function flight(a, b, T, curl = 0) {
  const vz = (b.z - a.z + 0.5 * G * T * T) / T;
  const d = V(b.x - a.x, b.y - a.y), n = norm(perp(d));
  return (u) => {
    const s = clamp(u / T, 0, 1), bend = curl * Math.sin(Math.PI * s);
    return { x: a.x + d.x * s + n.x * bend, y: a.y + d.y * s + n.y * bend, z: a.z + vz * u - 0.5 * G * u * u };
  };
}
/** Along the grass from a to b in T s, slowing as a real pass does (k: how much it dies). */
function roll(a, b, T, k = 1.1) {
  const S = 1 - Math.exp(-k * T);
  return (u) => { const s = (1 - Math.exp(-k * clamp(u, 0, T))) / S; return { x: lerp(a.x, b.x, s), y: lerp(a.y, b.y, s), z: BALL_R }; };
}
/** A flight with no gravity term used for a struck shot that must arrive at b exactly (gravity bends it down). */
const shotFlight = (a, b, T, curl = 0) => flight(a, b, T, curl);

// ───────────────────────────────────────────────────────────────────────────────────────── the moment ──
class Moment {
  constructor(spec) {
    this.spec = spec;
    this.r = rng(`${spec.seed ?? "moves"}|${spec.id ?? ""}|${spec.type}|${spec.finish}`);
    this.men = [];
    this.byId = {};
    this.ball = []; // segments {t0, t1, f(t) -> {x,y,z}} or {t0,t1,who} (at his feet)
    this.events = [];
    this.beats = [];
    this.notes = [];
    this.missingLook = new Set();
    this.end = 12;
    this.ballRef = null; // where the shape men look (ball, lagged) — frozen after the moment
    this.freezeShapeAt = Infinity;
    this.setupTeams();
  }

  // ── people ──
  setupTeams() {
    const s = this.spec, M = managers();
    const shapeOf = (club) => (M[club]?.formation in { "4-3-3": 1, "4-2-3-1": 1, "3-4-2-1": 1, "3-5-2": 1, "4-4-2": 1, "4-1-4-1": 1 } ? M[club].formation : "4-3-3");
    this.shape = { att: shapeOf(s.att), def: shapeOf(s.def) };
    const kitA = kitFor(s.att, s.attKit ?? "home"), kitDh = kitFor(s.def, "home");
    const kitD = KITS.clash(kitA, kitDh) ? kitFor(s.def, "away") : kitDh;
    const gkA = kitFor(s.att, "gk"), gkD0 = kitFor(s.def, "gk");
    const gkD = KITS.clash(gkD0, gkA) ? { shirt: "#ff6a00", shorts: "#ff6a00" } : gkD0;
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const far = (c) => Math.min(...[kitA, kitD, gkA, gkD].map((k) => Math.hypot(...hex(k.shirt).map((v, i) => v - hex(c)[i]))));
    const ref = ["#141414", "#f2d21b", "#3ad15a", "#e05ad6", "#2aa7d8"].sort((a, b) => far(b) - far(a))[0];
    const kit = (k) => ({ shirt: k.shirt, trim: k.pattern?.colour ?? k.shorts, shorts: k.shorts, socks: k.shirt, pattern: k.pattern ?? null });
    this.kits = { att: kit(kitA), def: kit(kitD), gkAtt: kit(gkA), gkDef: kit(gkD), ref: { shirt: ref, trim: "#111111", shorts: "#111111", socks: "#111111" } };
    for (const side of ["att", "def"]) {
      const club = side === "att" ? s.att : s.def;
      const xi = (side === "att" ? s.xiAtt : s.xiDef) ?? xiFromSquad(club, this.shape[side]);
      const lu = lineUp(this.shape[side], xi);
      const all = [{ ...lu.keeper, l: 0, d: -0.5, family: "GK" }, ...lu.outfield];
      all.forEach((p, i) => {
        const id = `${side}${i}`;
        const look = lookFor(club, p.name, this.missingLook);
        const head = look.head ?? ["h1", "h2", "h3", "h4", "h5", "h6"][this.r() * 6 | 0];
        this.addMan({ id, pid: idForHead(`${club}|${p.name}`, head), team: side, club, name: p.name, label: p.label, l: p.l, d: p.d, family: p.family, keeper: p.family === "GK",
          kit: p.family === "GK" ? (side === "att" ? this.kits.gkAtt : this.kits.gkDef) : this.kits[side], look: { skin: look.skin, hair: look.hair, head, hairCut: look.hairCut, ...(look.likeness ? { likeness: look.likeness } : {}) }, foot: look.foot });
      });
    }
    // shirt numbers by job (GK 1, RB 2, LB 3, CB 4 5, DM 6, RW 7, CM 8, ST 9, AM 10, LW 11, the rest from 12), one each
    for (const side of ["att", "def"]) {
      const want = { GK: [1], RB: [2], RWB: [2], LB: [3], LWB: [3], CB: [4, 5, 15], DM: [6, 16], RW: [7], CM: [8, 14, 6], ST: [9, 19], AM: [10], LW: [11] };
      const used = new Set(); let spare = 12;
      for (const m of this.team(side)) { const n = (want[m.family] ?? []).find((k) => !used.has(k)) ?? (() => { while (used.has(spare)) spare++; return spare; })(); used.add(n); m.number = n; }
    }
    this.addMan({ id: "ref", pid: idForHead("referee", "h6"), team: "ref", club: null, name: "Referee", label: "REF", family: "REF", kit: this.kits.ref, look: { skin: "#d4a373", hair: "#2b1b12", head: "h6", hairCut: null } });
  }
  addMan(m) {
    Object.assign(m, { way: [], acts: [], faces: [], role: m.keeper ? "keeper" : m.team === "ref" ? "ref" : m.team === "staff" ? "staff" : "player", release: [] });
    this.men.push(m); this.byId[m.id] = m; return m;
  }
  team(side) { return this.men.filter((m) => m.team === side); }
  keeperOf(side) { return this.men.find((m) => m.team === side && m.keeper); }
  /** A man of a side by his job (labels from the shape: ST, LW, LB …), the first that fits. */
  who(side, ...want) {
    const out = this.team(side).filter((m) => !m.keeper);
    for (const w of want) { const m = out.find((x) => x.label === w || x.family === w || (w === "W" && /W$/.test(x.family)) || (w === "FB" && /^(LB|RB|LWB|RWB)$/.test(x.family))); if (m && !m.busy) return m; }
    return out.find((m) => !m.busy);
  }
  named(side, name) { return this.team(side).find((m) => m.name === name); }

  // ── where the shape wants a man (the ball at p) ──
  shapeAt(m, b) {
    if (m.team === "ref") {
      // the diagonal: behind and to one side of the ball, 12-18 m off it
      return onPitch(V(clamp(b.x - 12, 6, 62), clamp(b.y + 14, 6, 99)));
    }
    if (m.team === "att") {
      if (m.keeper) return V(CX + (b.x - CX) * 0.1, clamp(b.y + 60, 72, 100));
      const back = clamp(b.y + 30, 34, 90), front = clamp(b.y - 7, 9, back - 22);
      const y = lerp(back, front, m.d);
      const x = CX + m.l * 28 + (b.x - CX) * 0.3;
      return onPitch(V(x, y), 2);
    }
    if (m.keeper) return V(CX + clamp((b.x - CX) * 0.08, -1.6, 1.6), clamp(0.9 + b.y * 0.045, 0.9, 5));
    const line = clamp(b.y * 0.55, 6.5, 38), span = 26;
    const y = line + m.d * span;
    const x = CX - m.l * 20 + (b.x - CX) * 0.45;
    return onPitch(V(x, y), 2);
  }

  // ── plans for a man ──
  /** Be at p (body) at time t (he runs there from wherever he is; `lead`: when he sets off, seconds before t). */
  wayAt(m, t, p, lead = null) { m.way.push({ t, x: p.x, y: p.y, lead }); m.way.sort((a, b) => a.t - b.t); }
  /** From t on he holds where he is (no shape any more), until a later plan moves him. */
  hold(m, t) { m.release.push({ t, mode: "hold" }); }
  face(m, t0, t1, at) { m.faces.push({ t0, t1, at }); }
  /**
   * A one-off clip anchored so its contact point is at `ball` (x,y,z) at time tc, struck towards `dir` (pitch angle),
   * or (no ball) a clip with its root at `root`, facing `facing`, from t0.
   */
  act(m, o) {
    const clip = o.clip;
    if (!has(clip)) { this.notes.push(`missing clip ${clip}`); return null; }
    const d = dur(clip);
    let facing = o.facing, root = o.root, t0 = o.t0, from = o.from ?? 0;
    const to = Math.min(d, o.to ?? d);
    if (o.ball) {
      const c = contactOf(clip, !!o.mirror);
      if (o.dir != null && facing == null) facing = o.dir - ang(c.dir) + Math.PI / 2;
      const off = toWorld(c.p, facing, false);
      root = V(o.ball.x - off.x, o.ball.y - off.y);
      if (from > c.t) from = Math.max(0, c.t - 0.3);
      t0 = o.tc - (c.t - from);
      o.liftNeed = Math.max(0, (o.ball.z ?? 0) - c.p[2]);
    }
    const a = { m: m.id, clip, t0, t1: t0 + (to - from) / (o.rate ?? 1), from, rate: o.rate ?? 1, root, facing, mirror: !!o.mirror, lift: o.lift ?? (o.liftNeed > 0.05 ? { h: Math.min(0.9, o.liftNeed), at: o.tc, w: 0.42 } : null),
      fadeIn: o.fadeIn ?? 0.14, fadeOut: o.fadeOut ?? 0.22, hold: !!o.hold, card: o.card ?? null, tc: o.tc ?? null };
    // body (hips over the grass) when the clip starts and ends: his runs join these
    a.bodyAt = (t) => { const ct = a.from + (clamp(t, a.t0, a.t1) - a.t0) * a.rate; const h = jointsAt(clip, ct)[J.Hips]; return add(a.root, toWorld(h, a.facing, a.mirror)); };
    m.acts.push(a);
    m.acts.sort((x, y) => x.t0 - y.t0);
    return a;
  }
  ev(t, kind, who, extra = {}) { this.events.push({ ...extra, t: +t.toFixed(3), type: kind, who: who?.id ?? who ?? null }); }
  beat(t, kind, who, extra = {}) { this.beats.push({ ...extra, t: +t.toFixed(3), kind, who: who?.id ?? who ?? null }); this.ev(t, kind, who, extra); }

  // ── ball ──
  ballSeg(t0, t1, f) { this.ball.push({ t0, t1, f }); }
  ballFeet(t0, t1, who, endAt = null) { this.ball.push({ t0, t1, who: who.id, endAt }); }
  /** The man plays the ball (it is at `from` at tc) to `to` arriving after T; ground or lofted. Returns the act. */
  kick(m, tc, from, to, T, o = {}) {
    const dir = ang(sub(to, from));
    const clip = o.clip ?? (o.loft ? "pass_lofted" : "pass_inside");
    // a pass clip runs to half a second after the touch, then he is a free man again (he can step out of the way)
    const a = this.act(m, { clip, ball: from, tc, dir, mirror: o.mirror ?? false, from: o.fromT, lift: o.lift, rate: o.rate, to: (INFO[clip]?.c ?? 0.5) + 0.55, fadeOut: 0.3 });
    const f = o.loft || (to.z ?? BALL_R) > 0.3 || o.air ? flight({ ...from, z: from.z ?? BALL_R }, { ...to, z: to.z ?? BALL_R }, T, o.curl ?? 0) : roll(from, to, T, o.k ?? 1.1);
    this.ballSeg(tc, tc + T, (t) => f(t - tc));
    return a;
  }

  // ─────────────────────────────────────────────────────────────────────── simulate everyone over time ──
  ballAt(t) {
    let seg = null;
    for (const s of this.ball) if (t >= s.t0 - 1e-6 && t <= s.t1 + 1e-6) seg = s;
    if (!seg) {
      // before the first segment: where it starts; after the last: where it ended
      const first = this.ball[0], last = this.ball[this.ball.length - 1];
      if (first && t < first.t0) return this.ballOf(first, first.t0);
      return last ? this.ballOf(last, last.t1) : { x: CX, y: 50, z: BALL_R };
    }
    return this.ballOf(seg, t);
  }
  ballOf(seg, t) {
    if (seg.f) return seg.f(t);
    const p = this.posOf(seg.who, t), fc = this.facingOf(seg.who, t);
    const fwd = dirOf(fc);
    // touches: the ball runs out ahead and is caught up with, about two a second
    const ph = (t * 2.1) % 1, reach = 0.5 + 0.35 * Math.sin(ph * Math.PI);
    let b = { x: p.x + fwd.x * reach, y: p.y + fwd.y * reach, z: BALL_R };
    if (seg.endAt) { const k = smoothstep((t - (seg.t1 - 0.3)) / 0.3); b = { x: lerp(b.x, seg.endAt.x, k), y: lerp(b.y, seg.endAt.y, k), z: BALL_R }; }
    return b;
  }
  posOf(id, t) {
    const s = this.sim?.[id];
    if (!s || !s.length) { if (this.planning) return V(CX, 50); this.planning = true; try { return this.posAtPlan(this.byId[id], t); } finally { this.planning = false; } }
    const i = clamp(Math.round((t - this.t0) / DT), 0, s.length - 1); return s[i];
  }
  facingOf(id, t) {
    const s = this.face?.[id];
    if (!s || !s.length) {
      const m = this.byId[id], a = this.actAt(m, t); if (a) return a.facing;
      const nw = m.way.find((w) => w.t > t), pw = [...m.way].reverse().find((w) => w.t <= t);
      return nw && pw && dist(nw, pw) > 0.2 ? ang(sub(nw, pw)) : m.team === "att" ? -Math.PI / 2 : Math.PI / 2;
    }
    const i = clamp(Math.round((t - this.t0) / DT), 0, s.length - 1); return s[i];
  }
  offAt(id, t) { const s = this.off?.[id]; if (!s) return null; return s[clamp(Math.round((t - this.t0) / DT), 0, s.length - 1)] ?? null; }
  actAt(m, t) { let best = null; for (const a of m.acts) if (t >= a.t0 - 1e-6 && (t <= a.t1 || a.hold)) best = a; return best; }

  simulate() {
    const t0 = this.t0, n = Math.round((this.end - t0) / DT) + 1;
    const sim = {}, face = {}, off = {};
    this.sim = sim; this.face = face; this.off = off;
    const lag = 0.7;
    // Harry, 17 Dec 2026: "players shouldn't teleport or 'fast glitch/travel' from one spot to the next just to meet
    // where the generator says they should be ... put them in the right places originally and make them get there
    // through animations". So: every man starts where his runs can really reach (startOf, worked out backwards from
    // his first job), and from then on he only ever moves at a footballer's speed and acceleration (the game's own
    // legs: lib/star/three3d/gait.ts, top pace sprint 8.2 m/s, ~0.25-0.5 s to full speed). A clip that begins where
    // he is not quite standing is joined to him over a short blend (`off`), never by a jump.
    const pos = {}, vel = {}, cur = {}, app = {};
    for (const m of this.men) {
      pos[m.id] = this.startOf(m); vel[m.id] = V(0, 0); sim[m.id] = []; face[m.id] = []; off[m.id] = []; cur[m.id] = null;
      // the moment is cut from a live game: a man with a run to make in the first two seconds is already moving
      const fw = m.way.find((w) => w.t > t0 + 0.05), fa = m.acts.find((a) => a.t0 > t0 + 0.05);
      const job = fw && (!fa || fw.t <= fa.t0) ? { t: fw.t, p: V(fw.x, fw.y) } : fa ? { t: fa.t0, p: fa.bodyAt(fa.t0) } : null;
      if (job && job.t - t0 < 2.2) { const d = sub(job.p, pos[m.id]); if (len(d) > 0.5) vel[m.id] = mul(norm(d), Math.min(6, len(d) / Math.max(0.4, job.t - t0))); }
    }
    for (let i = 0; i < n; i++) {
      const t = t0 + i * DT;
      const bRef = this.ballAt(Math.min(this.freezeShapeAt, Math.max(t0, t - lag)));
      for (const m of this.men) {
        const a = this.actAt(m, t);
        const p0 = pos[m.id], v0 = vel[m.id];
        let p;
        if (a) {
          // a clip: his body is where the clip puts it; where it starts away from him, the gap closes over a blend
          if (cur[m.id]?.a !== a) {
            const pred = i ? add(p0, mul(v0, DT)) : a.bodyAt(t);
            const err = sub(pred, a.bodyAt(t));
            // and his speed going in: the clip takes it over smoothly (a man running into a pass slows into it)
            const va = mul(sub(a.bodyAt(t + DT), a.bodyAt(t)), 1 / DT), dv = i ? sub(v0, va) : V(0, 0);
            let T = clamp(len(err) / 2 + len(dv) * 0.11 + 0.2, 0.25, 0.9);
            // a clip that meets the ball is joined before the contact
            // (a big gap may finish just after it: at most 0.12 s, by when the curve has closed all but a few cm)
            if (a.tc != null) T = Math.max(0.12, Math.min(T, (a.tc - t) * 0.9 + (len(err) > 0.5 ? Math.min(0.12, (a.tc - t) * 0.1 + 0.08) : 0)));
            cur[m.id] = { a, err, dv, t, T };
            a.startErr = i ? len(err) : 0;
          }
          const c = cur[m.id], u = clamp((t - c.t) / c.T, 0, 1);
          // a cubic from (the gap, his speed) to nothing: no jump in where he is or how fast he goes
          const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u;
          const o = add(mul(c.err, h00), mul(c.dv, c.T * h10));
          off[m.id][i] = o;
          p = add(a.bodyAt(t), o);
        } else if (this.approach(m, t, p0, v0, app)) {
          // the last strides into a strike, a tackle or a save: one smooth curve from where he is, at the speed he
          // has, onto the clip's first frame at the clip's own speed (no stop-and-turn, no jump)
          cur[m.id] = null;
          off[m.id][i] = null;
          const A = app[m.id], u = clamp((t - A.t) / A.L, 0, 1), L = A.L;
          const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
          p = V(h00 * A.p0.x + h10 * L * A.v0.x + h01 * A.p1.x + h11 * L * A.v1.x, h00 * A.p0.y + h10 * L * A.v0.y + h01 * A.p1.y + h11 * L * A.v1.y);
          // never faster than his legs: a curve that asks more leaves a small gap the clip's own join closes
          const st = sub(p, p0);
          if (len(st) > RUN.top * DT) p = add(p0, mul(norm(st), RUN.top * DT));
        } else {
          cur[m.id] = null;
          off[m.id][i] = null;
          let pp = p0;
          // the next way point he must make, and the one he just made
          // (a point the plan set just before a strike is skipped: the strike's own run-up start is where he must be)
          let next = m.way.find((w) => w.t >= t - 1e-6 && !m.acts.some((x) => x.tc != null && x.t0 >= w.t - 1e-6 && x.t0 - w.t < 0.75));
          // a clip coming up is somewhere he must be too (a reaction placed where the plan thought he would stand)
          const na = m.acts.find((x) => x.t0 > t + 1e-6);
          if (na && (!next || na.t0 <= next.t + 0.08)) { const b = na.bodyAt(na.t0); next = { t: na.t0, x: b.x, y: b.y, lead: null, act: na }; }
          // nearly there with another point soon after: run on through it (no stop and turn back)
          if (next && dist(pp, next) < 1.3 && next.t - t < 0.5) { const n2 = m.way.find((w) => w.t > next.t + 1e-6); if (n2 && n2.t - next.t < 1.2) next = n2; }
          const prev = [...m.way].reverse().find((w) => w.t < t - 1e-6);
          const held = [...m.release].reverse().find((r) => r.t <= t);
          let target = null, need = null;
          if (next) {
            // he sets off in time to make it at a footballer's pace (never later than the plan's own lead)
            const lead = Math.max(next.lead ?? 0, dist(pp, next) / 5.5 + 0.8);
            if (next.t - t <= lead) { target = next; need = dist(pp, next) / Math.max(DT, next.t - t); }
          }
          const after = prev && (!next || !target);
          if (!target) {
            if ((after && prev) || (held && (!prev || held.t >= prev.t))) target = prev && (!held || prev.t >= held.t) ? prev : null;
            if (!target && !(held && held.mode === "hold")) target = m.target ? m.target(t, bRef) : this.shapeAt(m, bRef);
          }
          let want = V(0, 0);
          if (target) {
            const d = sub(target, pp), dl = len(d);
            const cap = need != null ? RUN.top : m.keeper ? 4 : m.team === "ref" ? 6 : 6.4;
            // on a run to a point: the speed that makes it on time; else ease into the spot
            let sp = need != null ? Math.min(cap, Math.max(need, Math.min(dl * 2.2, 4))) : Math.min(cap, dl * 1.6);
            // into a clip: he brakes in time to arrive at the clip's own speed (a man slows into a strike)
            if (target.act) {
              const A = target.act, v1 = len(sub(A.bodyAt(A.t0 + DT), A.bodyAt(A.t0))) / DT;
              sp = Math.min(sp, Math.sqrt(v1 * v1 + 2 * RUN.stop * 0.7 * dl));
            }
            want = dl > 1e-3 ? mul(norm(d), dl < 0.05 ? 0 : sp) : V(0, 0);
          }
          // keep apart from everyone near (as far as both bodies reach: arms out in a celebration reach further than
          // a man jogging), as a step aside, never a jump
          let push = V(0, 0);
          const onRun = m.way.find((w) => w.t >= t - 1e-6 && w.t - t <= 1.2);
          for (const o of this.men) {
            if (o === m) continue;
            const q = sim[o.id][i] ?? pos[o.id];
            const d = sub(pp, q), dl = len(d);
            const oa = this.actAt(o, t);
            const wd = reachOf(null) + reachOf(oa) + 0.12 + (m.pad ?? 0) + (o.pad ?? 0);
            if (dl < wd) push = add(push, mul(dl > 1e-4 ? norm(d) : V(1, 0), (wd - dl) * (oa ? 1 : 0.5) * (onRun ? 0.5 : 1)));
          }
          // and off the ball's path (a man not playing it never lets it pass through him)
          if (m.ballPad) {
            const bb = this.ballAt(t), owner = this.ball.find((sg) => sg.who === m.id && t >= sg.t0 && t <= sg.t1);
            if (!owner && bb.z < 2.3) { const d = sub(pp, bb), dl = len(d), wd = 0.5 + m.ballPad; if (dl < wd) push = add(push, mul(dl > 1e-4 ? norm(d) : V(1, 0), wd - dl)); }
          }
          // the step aside is a velocity (at most 3 m/s on top of his run)
          want = add(want, mul(push, Math.min(3, len(push) * 8) / Math.max(1e-4, len(push))));
          // his legs: no faster than a sprint, no quicker to change than a footballer can
          if (len(want) > RUN.top) want = mul(norm(want), RUN.top);
          const dv = sub(want, v0), dvl = len(dv), acc = (len(want) < len(v0) ? RUN.stop : RUN.acc) * DT;
          const nv = dvl > acc ? add(v0, mul(dv, acc / dvl)) : want;
          p = add(pp, mul(nv, DT));
        }
        p = V(clamp(p.x, -3, 71), clamp(p.y, -2.5, LEN + 2.5));
        if (i > 0) vel[m.id] = mul(sub(p, p0), 1 / DT);
        if (len(vel[m.id]) > RUN.top) vel[m.id] = mul(norm(vel[m.id]), RUN.top);
        pos[m.id] = p;
        sim[m.id][i] = p;
      }
      // facing, after positions (it reads the ball, which can read anyone's feet)
      for (const m of this.men) {
        const a = this.actAt(m, t);
        const prevF = face[m.id][i - 1] ?? (m.team === "att" ? -Math.PI / 2 : Math.PI / 2);
        let want;
        const fo = [...m.faces].reverse().find((f) => t >= f.t0 && t <= f.t1);
        const v = vel[m.id], sp = len(v);
        if (a) want = a.facing;
        else {
          const nextAct = m.acts.find((x) => x.t0 > t && x.t0 - t < 0.45);
          if (nextAct) want = nextAct.facing;
          else if (fo) want = ang(sub(typeof fo.at === "function" ? fo.at(t) : fo.at, sim[m.id][i]));
          else if (sp > 1.1) want = ang(v);
          else { const b = this.ballAt(Math.max(t0, t - 0.2)); want = dist(b, sim[m.id][i]) > 0.3 ? ang(sub(b, sim[m.id][i])) : prevF; }
        }
        const rate = a ? 99 : 7.5;
        face[m.id][i] = i === 0 ? (a ? a.facing : want) : prevF + clamp(wrap(want - prevF), -rate * DT, rate * DT);
      }
    }
  }
  /** Is he on the last approach into a clip that meets the ball (app[m.id] holds the curve)? */
  approach(m, t, p0, v0, app) {
    if (!APPROACH) return false;
    const a = m.acts.find((x) => x.tc != null && x.t0 > t + 1e-6 && x.t0 - t < 2.1);
    if (!a) { app[m.id] = null; return false; }
    if (app[m.id]?.a === a) return true;
    const p1 = a.bodyAt(a.t0), v1 = mul(sub(a.bodyAt(a.t0 + DT), p1), 1 / DT);
    // the window: the curve starts as soon as it asks no more than his legs can give (speed under RUN.top, a turn
    // under ~12 m/s²); at the latest 0.9 s out, whatever it asks
    if (t <= this.t0 + 1e-6) return false;
    const Lc = a.t0 - t + DT;
    const want = clamp(Math.max(0.9 + len(sub(v0, v1)) / 7, (1.5 * dist(p0, p1)) / RUN.top), 0.9, 2);
    if (Lc > 0.9 + 1e-6) {
      if (Lc > want + 0.6) return false;
      const c = curveCost(p0, v0, p1, v1, Lc);
      if (c.v > RUN.top || c.a > 12) return false;
    }
    // (the curve starts where he was a frame ago, so this frame already moves along it)
    app[m.id] = { a, t: t - DT, L: a.t0 - t + DT, p0, v0, p1, v1 };
    return true;
  }
  /**
   * Where a man stands when the moment starts: a place set for him (a set piece, a clip from the first frame), else
   * his shape's place, moved towards his first job (a run to a point, a clip) as far as it must be for a footballer's
   * run (REACH) to get there on time. The plan is worked backwards from the contacts this way, so nobody has to
   * cover ground faster than a man can.
   */
  startOf(m) {
    const t0 = this.t0;
    const fa = m.acts[0], fw = m.way[0];
    if (fa && fa.t0 <= t0 + 0.05) return fa.bodyAt(fa.t0);
    if (fw && fw.t <= t0 + 0.05) return V(fw.x, fw.y);
    let p = this.shapeAt(m, this.ballStart);
    // his jobs in time order: the first one that cannot be reached from the shape spot pulls the spot towards it
    const jobs = [...m.way.map((w) => ({ t: w.t, p: V(w.x, w.y), soft: (w.lead ?? 0) >= 9 })), ...m.acts.map((a) => ({ t: a.t0, p: a.bodyAt(a.t0) }))].sort((a, b) => a.t - b.t);
    for (const j of jobs) {
      if (j.soft) continue;
      const R = REACH_IN(j.t - t0), d = dist(p, j.p);
      if (d > R) p = add(j.p, mul(norm(sub(p, j.p)), R));
      break;
    }
    return onPitch(p, 0.6);
  }

  // ─────────────────────────────────────────────────────────────────────────────────── output frames ──
  frames(fps) {
    const out = [];
    const step = 1 / fps;
    const dists = {};
    for (const m of this.men) dists[m.id] = 0;
    let last = null;
    for (let t = this.t0; t <= this.end + 1e-6; t += step) {
      const fr = { t: +(t - this.t0).toFixed(4), men: [], ball: null };
      const b = this.ballAt(t), bn = this.ballAt(t + 0.02);
      const own = this.ball.find((sg) => sg.who && t >= sg.t0 && t <= sg.t1);
      fr.ball = { owner: own?.who ?? null, x: +b.x.toFixed(3), y: +b.y.toFixed(3), z: +Math.max(BALL_R, b.z).toFixed(3), vx: +((bn.x - b.x) / 0.02).toFixed(2), vy: +((bn.y - b.y) / 0.02).toFixed(2), vz: +((bn.z - b.z) / 0.02).toFixed(2), inNet: b.inNet ?? false };
      for (const m of this.men) {
        const p = this.posOf(m.id, t), facing = this.facingOf(m.id, t);
        const pv = this.posOf(m.id, t - 0.1), pn = this.posOf(m.id, t + 0.1);
        const sp = dist(pv, pn) / 0.2;
        if (last) dists[m.id] += dist(p, last[m.id]);
        const loco = this.locoOf(m, sp, dists[m.id], t);
        loco.clipT = +loco.clipT.toFixed(3); // the time the page plays (a loop's last frame and its first differ)
        const a = this.actAt(m, t);
        let s = { id: m.id, team: m.team, role: m.role, name: m.name, x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: 0, facing: +facing.toFixed(4), clip: loco.clip, clipT: +loco.clipT.toFixed(3) };
        if (loco.blend) s.blend = loco.blend;
        // his root: where the drawn hips (the loop and the loop it blends with, mixed as the page mixes them) land on
        // his body point, so a change of loop never moves him
        const hl = jointsAt(loco.clip, loco.clipT, true)[J.Hips], hb = loco.blend ? jointsAt(loco.blend.clip, loco.blend.clipT, true)[J.Hips] : hl, bw0 = loco.blend?.w ?? 0;
        let root = sub(p, toWorld([lerp(hl[0], hb[0], bw0), lerp(hl[1], hb[1], bw0), 0], facing));
        if (a) {
          const ct = a.from + (Math.min(t, a.t1) - a.t0) * a.rate;
          const wIn = a.fadeIn > 0 ? smoothstep((t - a.t0) / a.fadeIn) : 1;
          const wOut = a.hold ? 1 : a.fadeOut > 0 ? 1 - smoothstep((t - (a.t1 - a.fadeOut)) / a.fadeOut) : 1;
          const w = Math.min(wIn, wOut);
          s.clip = a.clip; s.clipT = +ct.toFixed(3);
          s.blend = w < 0.999 ? { clip: loco.clip, clipT: +loco.clipT.toFixed(3), w: +(1 - w).toFixed(3) } : undefined;
          if (!s.blend) delete s.blend;
          // the clip's root, plus what is left of the blend that joins it to where he really was (simulate: off);
          // while the run is still blended in, the root sits between the two (so the drawn hips never jump)
          const o = this.offAt(m.id, t);
          const fc = s.blend ? facing + wrap(a.facing - facing) * w : a.facing;
          // under the blended turn, the root that keeps the clip's hips where the clip (plus the join) puts them
          const ha = jointsAt(a.clip, ct)[J.Hips];
          let aRoot = o ? add(a.root, o) : a.root;
          if (s.blend) aRoot = sub(add(aRoot, toWorld(ha, a.facing, a.mirror)), toWorld(ha, fc, a.mirror));
          // (the run's root under the same turn: its hips land on his body point)
          const rl = sub(p, toWorld([hl[0], hl[1], 0], fc, a.mirror)); // (only the run's main loop is blended under a clip; a mirrored clip mirrors it too)
          root = s.blend ? V(lerp(aRoot.x, rl.x, 1 - w), lerp(aRoot.y, rl.y, 1 - w)) : aRoot;
          s.facing = +fc.toFixed(4);
          if (a.mirror) s.mirror = true;
          if (a.lift) { const u = (t - (a.lift.at - a.lift.w)) / (2 * a.lift.w); s.rz = +(u > 0 && u < 1 ? a.lift.h * Math.sin(Math.PI * u) : 0).toFixed(3); s.z = s.rz; }
          if (a.card) s.card = a.card;
        }
        s.rx = +root.x.toFixed(3); s.ry = +root.y.toFixed(3);
        fr.men.push(s);
      }
      last = Object.fromEntries(this.men.map((m) => [m.id, this.posOf(m.id, t)]));
      out.push(fr);
    }
    return out;
  }
  /** The loop for his speed (walk, jog, run, sprint; dribbling with the ball), its time by the ground he has covered. */
  locoOf(m, sp, d, t) {
    const owner = this.ball.find((s) => s.who === m.id && t >= s.t0 && t <= s.t1);
    if (m.keeper && sp < 2) return { clip: "ready_shuffle", clipT: (t * 1.0) % dur("ready_shuffle") };
    if (owner && sp > 1.5) { const D = dur("dribble_run"); return { clip: "dribble_run", clipT: ((d / LOOP.dribble_run) % D + D) % D }; }
    const mood = m.mood?.find((x) => t >= x.t0 && t <= x.t1);
    if (mood && sp > 0.3 && has(mood.walk)) { const D = dur(mood.walk); return { clip: mood.walk, clipT: ((d / (LOOP[mood.walk] || 1)) % D + D) % D }; }
    if (sp < 0.3) { const idle = mood?.idle ?? (m.team === "ref" ? "idle" : "idle"); const D = dur(idle); return { clip: idle, clipT: ((t + (m.id.charCodeAt(3) || 0) * 0.37) % D + D) % D }; }
    let i = 1;
    while (i < GAITS.length - 1 && sp > GAITS[i][1]) i++;
    const [g, at] = GAITS[i], [g0, at0] = GAITS[i - 1];
    const tc = (c) => { const D = dur(c); return LOOP[c] ? ((d / LOOP[c]) % D + D) % D : (t % D); };
    const k = clamp((sp - at0) / Math.max(0.1, at - at0), 0, 1);
    const main = k >= 0.5 ? g : g0, other = k >= 0.5 ? g0 : g, w = k >= 0.5 ? 1 - k : k;
    const out = { clip: main, clipT: tc(main) };
    if (w > 0.08 && other !== "idle") out.blend = { clip: other, clipT: +tc(other).toFixed(3), w: +w.toFixed(3) };
    return out;
  }
}

/** How far a man's body reaches out sideways from his hips in a clip (the most over the whole clip), metres. */
const REACH = {};
function reachOf(a) {
  if (!a) return 0.42;
  const c = a.clip;
  if (REACH[c] == null) {
    const js = clipdb().clips[c]?.joints ?? [];
    let r = 0.42;
    for (const f of js) { const h = f[J.Hips]; for (const p of f) r = Math.max(r, Math.hypot(p[0] - h[0], p[1] - h[1])); }
    REACH[c] = Math.min(1.4, r);
  }
  return REACH[c];
}

// ═══════════════════════════════════════════════════════════════════════════════════════ the stories ══
const finishGroup = (f) => ({ header: "header", diving_header: "header", bicycle: "bicycle", long_shot: "long", worldie_50y: "long", finesse: "finesse", tap_in: "tap_in",
  volley: "volley", half_volley: "volley", penalty: "penalty", panenka: "penalty", free_kick: "long", own_goal: "own_goal" }[f] ?? "run_in");

/** Where the finish is struck from, by kind (attacking the goal at y = 0). */
function finishSpot(M, f, side) {
  const r = M.r;
  switch (f) {
    case "tap_in": return V(CX + side * r.range(0.5, 2.5), r.range(3.5, 5.5));
    case "header": case "bicycle": return V(CX + side * r.range(0.5, 3.5), r.range(7, 10.5));
    case "diving_header": return V(CX + side * r.range(0.5, 3), r.range(6, 8.5));
    case "volley": case "half_volley": return V(CX + side * r.range(2, 7), r.range(11, 15));
    case "long_shot": return V(CX + side * r.range(2, 9), r.range(30, 37));
    case "worldie_50y": return V(CX + side * r.range(2, 10), r.range(43, 47));
    case "finesse": return V(CX + side * r.range(9, 13), r.range(16, 19.5));
    case "chip": return V(CX + side * r.range(1, 5), r.range(14, 18));
    case "power": return V(CX + side * r.range(3, 8), r.range(15, 20));
    case "penalty": case "panenka": return V(CX, 11);
    case "free_kick": return V(CX + side * r.range(3, 9), r.range(21, 26));
    default: return V(CX + side * r.range(2, 8), r.range(10, 15)); // placed
  }
}

/** The finish clip and how the ball leaves the foot. */
function finishStyle(f, left) {
  const m = left;
  switch (f) {
    case "tap_in": return { clip: "pass_inside", mirror: m, speed: 13, z: BALL_R };
    case "placed": return { clip: "pass_inside", mirror: m, speed: 19 };
    case "power": return { clip: m ? "kick_l" : "shot_low", mirror: false, speed: 30, fromT: m ? 0.95 : 1.15 };
    case "finesse": return { clip: "shot_r", mirror: m, speed: 21, curl: 2.6 };
    case "chip": return { clip: "chip", mirror: m, speed: 14 };
    case "volley": return { clip: "volley", mirror: m, speed: 27, inAir: 0.75 };
    case "half_volley": return { clip: "volley", mirror: m, speed: 28, inAir: 0.4 };
    case "long_shot": return { clip: m ? "kick_l" : "kick_r", mirror: false, speed: 30, fromT: 0.85, curl: 0.8 };
    case "worldie_50y": return { clip: m ? "kick_l" : "kick_r", mirror: false, speed: 31, fromT: 0.85 };
    case "header": return { clip: "header_stand", mirror: false, speed: 14, inAir: 2.05, head: true };
    case "diving_header": return { clip: "header_diving", mirror: false, speed: 13, inAir: 0.75, head: true };
    case "bicycle": return { clip: "bicycle_kick", mirror: m, speed: 22, inAir: 1.95, back: true };
    case "penalty": return { clip: m ? "kick_l" : "kick_r", mirror: false, speed: 25, fromT: 0.55 };
    case "panenka": return { clip: "chip", mirror: m, speed: 9 };
    case "free_kick": return { clip: m ? "kick_l" : "kick_r", mirror: false, speed: 24, fromT: 0.8, curl: 2.2 };
    default: return { clip: "shot_r", mirror: m, speed: 24 };
  }
}

/**
 * The build-up: n passes ending with the ball at `S` (z as the finish needs) at time `tc`, for the scorer.
 * Works backwards from the assist (by build-up kind) to the first pass, then lays the passes out forwards in time.
 * Returns { tc } (the time the ball reaches the finish spot).
 */
function buildUp(M, scorer, S, zAt, kind, n, sideX, t0) {
  const r = M.r;
  const goal = V(CX, 0);
  // ── the assist: who plays the last ball, from where, how ──
  let A, aKind, carry = 0;
  const wing = sideX || r.sign();
  switch (kind) {
    case "cross": case "corner": case "free_kick_cross": case "lofted":
      A = kind === "corner" ? V(CX + wing * 33.4, 0.8) : V(CX + wing * r.range(23, 30), r.range(13, 21)); aKind = "cross"; break;
    case "low_cross": A = V(CX + wing * r.range(20, 26), r.range(7, 12)); aKind = "low"; break;
    case "cutback": A = V(CX + wing * r.range(13, 17), r.range(1.8, 3.5)); aKind = "ground"; break;
    case "through_ball": case "counter": A = add(S, V(r.range(-8, 8), r.range(16, 22))); aKind = "ground"; carry = r.range(3, 6); break;
    case "lay_off": case "knockdown": A = add(S, V(r.range(-4, 4), r.range(-7, -4))); aKind = kind === "knockdown" ? "head" : "ground"; break;
    case "cut_inside": case "dribble": A = add(S, V(wing * r.range(10, 14), r.range(4, 9))); aKind = "ground"; carry = r.range(5, 8); break;
    case "one_two": A = add(S, V(-wing * r.range(5, 8), r.range(-1, 3))); aKind = "ground"; break;
    case "rebound": A = add(S, V(r.range(-3, 3), r.range(-1, 1))); aKind = "ground"; break;
    default: A = add(S, V(r.range(-10, 10), r.range(12, 18))); aKind = "ground";
  }
  A = onPitch(A, 0.8);
  // the man who plays it
  const wideLabel = A.x > CX ? (M.attLeftIsPlusX ? ["LW", "LAM", "LM", "LWB", "LB", "W"] : ["RW", "RAM", "RM", "RWB", "RB", "W"]) : (M.attLeftIsPlusX ? ["RW", "RAM", "RM", "RWB", "RB", "W"] : ["LW", "LAM", "LM", "LWB", "LB", "W"]);
  const assister = (aKind === "cross" || aKind === "low" || kind === "cutback") ? M.who("att", ...wideLabel) : M.who("att", "CAM", "AM", "CM", "LCM", "RCM", "DM", "W", "ST");
  assister.busy = true;
  // the chain behind him: deeper men, each pass 10-25 m back towards his own half (a switch now and then)
  const chain = [{ man: assister, at: A }];
  const passers = ["CM", "DM", "LCM", "RCM", "CB", "FB", "LDM", "RDM", "CAM"];
  for (let k = 1; k < n; k++) {
    const prev = chain[chain.length - 1].at;
    const sw = k === 2 && r() < 0.35;
    const p = onPitch(V(sw ? 68 - prev.x + r.range(-4, 4) : prev.x + r.range(-12, 12), prev.y + (sw ? r.range(-2, 6) : r.range(9, 17))), 4);
    const man = M.who("att", ...passers.slice(Math.floor(r() * 3)));
    man.busy = true;
    chain.push({ man, at: p, switch: sw });
  }
  chain.reverse();
  // ── forwards in time ──
  let t = t0 + 1.3;
  const first = chain[0];
  // the first man has it at his feet: a little carry in (already on the move when the moment starts)
  const c0 = onPitch(add(first.at, V(r.range(-1, 1), r.range(1.2, 2.2))), 1);
  M.wayAt(first.man, t0, c0, 0.01);
  M.ballFeet(t0, t + 0.01, first.man, first.at);
  M.wayAt(first.man, t - 0.25, sub(first.at, mul(norm(sub(first.at, c0)), 0.7)));
  for (let k = 0; k < chain.length; k++) {
    const cur = chain[k], nxt = chain[k + 1];
    const to = nxt ? nxt.at : S;
    const toZ = nxt ? BALL_R : zAt;
    const D = dist(cur.at, to);
    const loft = cur.switch || (!nxt && (aKind === "cross")) || D > 32;
    const low = !nxt && aKind === "low";
    const T = loft ? clamp(D / 19, 0.9, 1.9) : low ? clamp(D / 21, 0.5, 1.2) : clamp(D / 15, 0.55, 1.6);
    const left = cur.man.foot === "left";
    if (!nxt && aKind === "head") {
      M.kick(cur.man, t, { ...cur.at, z: contactOf("header_stand").p[2] }, { ...to, z: toZ }, T, { clip: "header_stand", air: true });
    } else {
      M.kick(cur.man, t, { ...cur.at, z: BALL_R }, { ...to, z: toZ }, T, { loft: loft || (!nxt && toZ > 0.5), air: low && toZ > 0.3, mirror: left, curl: loft ? r.range(-1.2, 1.2) : 0 });
    }
    M.beat(t, nxt ? "pass" : "pass", cur.man, { to: (nxt ? nxt.man : scorer).id, mode: loft ? "loft" : low ? "low" : "ground", assist: !nxt });
    // he jogs on after it, then is free again
    const fwd = norm(sub(to, cur.at));
    M.wayAt(cur.man, t + 1.4, onPitch(add(cur.at, mul(fwd, 3.5))), 99);
    t += T;
    if (nxt) {
      // the next man arrives on the ball's line (a touch on the run), then carries it a few metres
      const into = norm(sub(to, cur.at));
      M.wayAt(nxt.man, t, sub(to, mul(into, 0.6)));
      M.beat(t, "touch", nxt.man);
      const nn = chain[k + 2]?.at ?? S;
      const cdir = norm(sub(nn, to));
      const c = k === chain.length - 2 ? carry : r.range(0.5, 3);
      const end = onPitch(add(to, mul(cdir, c)), 1);
      const tc = t + 0.45 + c / 4.4; // (he has just taken it and turned: a carry at a dribbler's pace)
      M.ballFeet(t, tc, nxt.man, end);
      M.wayAt(nxt.man, tc - 0.28, sub(end, mul(cdir, 0.75)));
      nxt.at = end;
      t = tc;
    }
  }
  return { tc: t, assister, A, aKind };
}

/** The scorer's run onto the ball: he arrives so the finish clip's contact lands on the ball at tc. */
function finishAct(M, scorer, ballAt, tc, shotDir, st) {
  const a = M.act(scorer, { clip: st.clip, ball: ballAt, tc, dir: st.back ? undefined : shotDir, facing: st.back ? shotDir + Math.PI : undefined, mirror: st.mirror, from: st.fromT ?? Math.max(0, (INFO[st.clip]?.c ?? 0.4) - 0.42), lift: st.lift });
  // his run in: from 6-9 m behind where the clip starts
  const start = a.bodyAt(a.t0);
  const back = norm(sub(start, ballAt));
  // the last strides straight in from behind the ball; how he gets to them is his own run
  // from behind the ball, turned towards the side he is coming from (up to 100 degrees), so he never runs past the
  // spot and has to turn back into his own strike
  const bAng = shotDir + Math.PI; void back; // behind the ball, against the way it is struck
  const him = M.posAtPlan(scorer, a.t0 - 1.5), hAng = dist(him, start) > 0.5 ? ang(sub(him, start)) : bAng;
  // (the last 0.7 s at about the clip's own run-up pace, so he plants into the strike instead of stopping dead)
  const own = dist(a.bodyAt(a.t0), a.bodyAt(Math.min(a.t1, a.t0 + 0.2))) / 0.2;
  const rd = clamp(0.7 * (own + 1.6), 1.6, 3.5);
  let runFrom = onPitch(add(start, mul(dirOf(bAng + clamp(wrap(hAng - bAng), -1.75, 1.75)), rd)));
  // (the plan's guess of where he is can be wrong: a run-up from the goal side of the strike is cut to 50 degrees)
  if (runFrom.y < start.y - 0.3) runFrom = onPitch(add(start, mul(dirOf(bAng + clamp(wrap(hAng - bAng), -0.9, 0.9)), rd)));
  M.wayAt(scorer, a.t0 - 0.7, runFrom);
  M.wayAt(scorer, a.t0, start);
  return a;
}

/** The fastest speed and the hardest change of speed along a Hermite run of L s (p0, v0) to (p1, v1). */
function curveCost(p0, v0, p1, v1, L) {
  let vm = 0, am = 0;
  for (let k = 0; k <= 12; k++) {
    const u = k / 12;
    const d00 = 6 * u * u - 6 * u, d10 = 3 * u * u - 4 * u + 1, d01 = -6 * u * u + 6 * u, d11 = 3 * u * u - 2 * u;
    const e00 = 12 * u - 6, e10 = 6 * u - 4, e01 = -12 * u + 6, e11 = 6 * u - 2;
    const vx = (d00 * p0.x + d10 * L * v0.x + d01 * p1.x + d11 * L * v1.x) / L, vy = (d00 * p0.y + d10 * L * v0.y + d01 * p1.y + d11 * L * v1.y) / L;
    const ax = (e00 * p0.x + e10 * L * v0.x + e01 * p1.x + e11 * L * v1.x) / (L * L), ay = (e00 * p0.y + e10 * L * v0.y + e01 * p1.y + e11 * L * v1.y) / (L * L);
    vm = Math.max(vm, Math.hypot(vx, vy)); am = Math.max(am, Math.hypot(ax, ay));
  }
  return { v: vm, a: am };
}

/** The last strides into a clip that meets the ball (a tackle, a clearance): a point 0.6 s before it, on the side he
 *  comes from, at the clip's own pace plus a little, so he runs through it instead of stopping and turning. */
function runIn(M, m, a, maxD = 3) {
  const start = a.bodyAt(a.t0);
  const own = dist(start, a.bodyAt(Math.min(a.t1, a.t0 + 0.2))) / 0.2;
  const fwd = dirOf(a.facing);
  const him = M.posAtPlan(m, a.t0 - 1.2), back = ang(mul(fwd, -1));
  const hAng = dist(him, start) > 0.5 ? ang(sub(him, start)) : back;
  const p = onPitch(add(start, mul(dirOf(back + clamp(wrap(hAng - back), -1.4, 1.4)), clamp(0.6 * (own + 1.8), 1.2, maxD))));
  M.wayAt(m, a.t0 - 0.6, p);
  M.wayAt(m, a.t0, start);
}

/** A keeper's dive: hands reach `R` (x, y = his line, z) at time tc (or fall short by `short` m). */
function keeperDive(M, k, R, tc, o = {}) {
  const kp = M.posAtPlan(k, tc - 0.5);
  const side = R.x < kp.x ? 1 : -1; // facing +y, his left is −x: a dive to −x is "dive_left"
  const z = R.z;
  const h = z < 0.55 ? "_low" : z > 1.4 ? "_high" : "";
  const clip = `dive_${diveFix() ? diveSide(-side) : side > 0 ? "left" : "right"}${h}`;
  const c = contactOf(clip);
  const facing = o.facing ?? Math.PI / 2 + clamp((M.shotFrom ? ang(sub(M.shotFrom, V(R.x, R.y))) - Math.PI / 2 : 0), -0.6, 0.6);
  const off = toWorld(c.p, facing);
  let reach = V(R.x, R.y);
  if (o.short) reach = add(reach, mul(norm(V(kp.x - R.x, 0)), o.short));
  const root = sub(reach, off);
  const a = M.act(k, { clip, root, facing, tc, t0: tc - c.t + (o.late ?? 0), from: 0, lift: z - c.p[2] > 0.1 ? { h: Math.min(h === "_high" ? 1.0 : 0.7, z - c.p[2]), at: tc, w: 0.38 } : null, fadeIn: 0.08 });
  M.wayAt(k, a.t0, a.bodyAt(a.t0), 1.2);
  return a;
}

/** Celebration: the scorer off to the flag or the camera side, two or three team-mates on him, the rest walk over. */
function celebrate(M, scorer, tg) {
  const r = M.r;
  const from = M.posAtPlan(scorer, tg);
  const flagX = from.x > CX ? 64 : 4;
  const spot = r() < 0.5 ? onPitch(V(flagX, r.range(5, 12))) : onPitch(V(lerp(from.x, flagX, 0.55), clamp(from.y + r.range(4, 9), 6, 30)));
  // (no backflip: its hips flew round at 26 m/s on checkMotion)
  const kind = r.pick(["knee_slide", "celebrate_roar", "celebrate_airplane", "celebrate_corner_flag", "celebrate_statue", "celebrate_jump", "celebrate_pump", "celebrate_own_name"]);
  const arrive = tg + clamp(dist(from, spot) / 6.5, 1.0, 3.2);
  const facing = ang(sub(V(CX, 30), spot)) + r.range(-0.5, 0.5);
  M.wayAt(scorer, arrive, spot, 9);
  let a;
  if (kind === "knee_slide") {
    // the slide carries him ~5.9 m: start it that far short, sliding along his run
    const dir = ang(sub(spot, from));
    a = M.act(scorer, { clip: "knee_slide", root: sub(spot, mul(dirOf(dir), 0.0)), facing: dir, t0: arrive - 0.05, hold: true, fadeIn: 0.12 });
    scorer.way = scorer.way.filter((w) => w.t < arrive - 0.01);
    M.wayAt(scorer, arrive - 0.05, a.bodyAt(a.t0));
  } else {
    a = M.act(scorer, { clip: kind, root: spot, facing, t0: arrive, hold: kind !== "celebrate_airplane", fadeIn: 0.2 });
    if (kind === "celebrate_airplane") M.act(scorer, { clip: "celebrate_roar", root: spot, facing, t0: a.t1 - 0.2, hold: true });
  }
  M.beat(arrive, "celebration", scorer, { style: kind });
  // where he ends up: the hug ring is round that
  const endAt = a.bodyAt(a.t1);
  const mates = M.team("att").filter((m) => !m.keeper && m !== scorer).sort((p, q) => dist(M.posAtPlan(p, tg), endAt) - dist(M.posAtPlan(q, tg), endAt));
  const huggers = mates.slice(0, r.range(2, 4) | 0);
  const hugD = M.hugDistance ?? 0.62;
  const aEnd = a.t0 + Math.min(1.6, dur(a.clip));
  // the first man to him hugs him (at the distance measured so the two hugs do not pass into each other); the next
  // ones jump and shout round them, a body's reach further out
  const ring = reachOf({ clip: "hug" }) + reachOf({ clip: "celebrate_jump" }) + 0.15;
  huggers.forEach((h, j) => {
    const around = facing + Math.PI + (j === 0 ? 0 : (j % 2 ? 1 : -1) * (0.9 + 0.5 * Math.floor((j - 1) / 2)));
    const d = j === 0 ? hugD : ring;
    const at = add(endAt, mul(dirOf(around), d));
    const clip = j === 0 ? "hug" : M.r.pick(["celebrate_jump", "celebrate_pump", "celebrate_roar"]);
    const fc = ang(sub(endAt, at));
    const tA = Math.max(aEnd, tg + dist(M.posAtPlan(h, tg), at) / 7.4 + 0.3) + j * 0.3;
    M.wayAt(h, tA, at, 9);
    M.act(h, { clip, root: sub(at, toWorld(jointsAt(clip, 0)[J.Hips], fc)), facing: fc, t0: tA, hold: true, fadeIn: 0.25 });
    h.busy = true;
  });
  // the scorer turns into the first hug
  if (huggers[0]) {
    const tH = Math.max(aEnd, huggers[0].acts[huggers[0].acts.length - 1].t0);
    const hp = huggers[0].way[huggers[0].way.length - 1];
    const fc = ang(sub(V(hp.x, hp.y), endAt));
    M.act(scorer, { clip: "hug", root: sub(endAt, toWorld(jointsAt("hug", 0)[J.Hips], fc)), facing: fc, t0: tH, hold: true, fadeIn: 0.3 });
  }
  // everyone else on the side walks or jogs over; the other side: hands on hips, heads down
  for (const m of mates.slice(huggers.length)) {
    if (m.busy) continue;
    const tgt = add(endAt, mul(norm(sub(M.posAtPlan(m, tg), endAt)), r.range(4, 9)));
    M.wayAt(m, tg + r.range(3, 5), onPitch(tgt), 99);
    if (r() < 0.5) M.act(m, { clip: r.pick(["applause", "celebrate_pump", "point"]), root: onPitch(tgt), facing: ang(sub(endAt, tgt)), t0: tg + r.range(3.2, 5.5), fadeIn: 0.3 });
  }
  for (const m of M.team("def")) {
    if (m.busy) continue;
    const p = M.posAtPlan(m, tg);
    M.wayAt(m, tg + r.range(1.6, 2.6), onPitch(add(p, V(r.range(-1.5, 1.5), r.range(0.5, 2.5)))), 99);
    M.hold(m, tg + 0.1);
    if (r() < 0.65) M.act(m, { clip: r.pick(["dejected", "frustrated", "frustrated"]), root: onPitch(add(p, V(0, 1))), facing: ang(sub(V(CX, 0), p)) + r.range(-1, 1), t0: tg + r.range(1.8, 3.2), fadeIn: 0.35, hold: true });
  }
  const ref = M.byId.ref;
  M.wayAt(ref, tg + 2.2, onPitch(add(M.posAtPlan(ref, tg), V(0, 6))), 99);
  M.act(ref, { clip: "point", root: onPitch(add(M.posAtPlan(ref, tg), V(0, 6))), facing: Math.PI / 2, t0: tg + 2.3, fadeIn: 0.3 });
  M.freezeShapeAt = tg;
  return arrive;
}

/** The ball crossing the line at G (x, z) at tg, then into the back of the net and down. */
function intoNet(M, tg, Gp, vin) {
  const NET = -1.9;
  const vy = Math.min(-6, vin.y), tn = (0 - NET) / -vy;
  M.ballSeg(tg, tg + 2.8, (t) => {
    const s = t - tg;
    if (s < tn) return { x: Gp.x + vin.x * s * 0.6, y: vy * s, z: Math.max(BALL_R, Gp.z + vin.z * s - 4.9 * s * s), inNet: true };
    const q = s - tn, x0 = Gp.x + vin.x * tn * 0.6, z0 = Math.max(BALL_R, Gp.z + vin.z * tn - 4.9 * tn * tn);
    let z = z0 - 4.9 * q * q;
    if (z < BALL_R) { const tf = Math.sqrt(Math.max(0, (z0 - BALL_R) / 4.9)); const q2 = q - tf, v = 9.8 * tf * 0.3; z = Math.max(BALL_R, BALL_R + v * q2 - 4.9 * q2 * q2); }
    return { x: x0, y: Math.min(-0.3, NET + 0.6 * Math.min(1, q / 0.8)), z, inNet: true };
  });
}

Moment.prototype.posAtPlan = function (m, t) {
  // a man's planned spot at t before the simulation exists: an act, the last way point, or the shape
  const a = this.actAt(m, t);
  if (a) return a.bodyAt(t);
  const prev = [...m.way].reverse().find((w) => w.t <= t + 1e-6), next = m.way.find((w) => w.t > t);
  if (prev && next) { const k = (t - prev.t) / (next.t - prev.t); return V(lerp(prev.x, next.x, k), lerp(prev.y, next.y, k)); }
  if (prev) return V(prev.x, prev.y);
  return this.shapeAt(m, this.ballAt(Math.max(this.t0, t - 0.7)));
};

// ─────────────────────────────────────────────────────────────────────────────────────── per type ──
function goalMoment(M) {
  const s = M.spec, r = M.r;
  const f = s.finish ?? "placed";
  const side = r.sign();
  const scorer = (s.name && M.named("att", s.name)) || M.who("att", f.includes("header") ? "ST" : "ST", "LW", "RW", "CAM");
  scorer.busy = true;
  const left = (s.foot ?? scorer.foot) === "left";
  const st = finishStyle(f, left);
  const S = finishSpot(M, f, side);
  // where it goes in
  const tx = f === "panenka" ? CX + r.range(-0.4, 0.4) : CX + (r() < 0.75 ? -Math.sign(S.x - CX || 1) : Math.sign(S.x - CX || 1)) * r.range(1.6, 3.1);
  const tz = f === "chip" || f === "panenka" ? r.range(0.9, 1.7) : f === "finesse" || f === "free_kick" ? r.range(1.6, 2.15) : f === "long_shot" || f === "worldie_50y" ? r.range(1.2, 2.1) : f === "tap_in" ? BALL_R : r.range(0.25, 1.9);
  const Gp = { x: tx, y: 0, z: tz };
  // a header or an overhead kick meets the ball where the clip's head or foot is (plus the leap we give him)
  if (st.head || st.back) { st.jump = f === "header" ? 0.32 : st.back ? 0.12 : 0; st.inAir = contactOf(st.clip, st.mirror).p[2] + st.jump; }
  const bz = st.inAir ?? BALL_R;
  const setPiece = f === "penalty" || f === "panenka" || f === "free_kick";
  let tc;
  if (setPiece) {
    tc = M.t0 + 3.2;
    M.ballSeg(M.t0, tc, () => ({ ...S, z: BALL_R }));
    M.beat(M.t0 + 0.3, "whistle", "ref");
  } else {
    const bu = buildUp(M, scorer, S, bz, s.buildUp ?? "through_ball", clamp(s.passes ?? 3, 2, s.long ?? 5), side, M.t0);
    tc = bu.tc;
  }
  // the strike
  const D = Math.hypot(Gp.x - S.x, Gp.y - S.y, Gp.z - bz);
  const T = D / st.speed;
  const curl = (st.curl ?? 0) * (Gp.x > S.x ? 1 : -1) * (left ? -1 : 1);
  const shotDir = st.back ? ang(sub(S, V(Gp.x, Gp.y))) : ang(sub(V(Gp.x, Gp.y), S));
  finishAct(M, scorer, { ...S, z: bz }, tc, ang(sub(V(Gp.x, Gp.y), S)), { ...st, lift: st.jump ? { h: st.jump, at: tc, w: 0.38 } : null });
  const fl = shotFlight({ ...S, z: bz }, Gp, T, curl);
  M.ballSeg(tc, tc + T, (t) => fl(t - tc));
  M.shotFrom = S;
  M.beat(tc, st.head ? "header" : "shot", scorer, { finish: finishGroup(f) === "run_in" && left ? "left" : finishGroup(f), foot: st.head ? "head" : left ? "left" : "right", move: f });
  M.beat(tc, "contact", scorer);
  const tg = tc + T;
  // keeper: dives, beaten (a chip or Panenka: committed early the other way)
  const k = M.keeperOf("def");
  if (f === "panenka") keeperDive(M, k, { x: CX + side * 2.6, y: 0.4, z: 0.9 }, tc + 0.25);
  else if (f === "chip") { M.wayAt(k, tc, V(S.x * 0.3 + CX * 0.7, 5.5)); keeperDive(M, k, { ...fl(T * 0.55), z: 1.9 }, tc + T * 0.55, { short: 0.9 }); }
  else keeperDive(M, k, { x: Gp.x, y: 0.5, z: Gp.z }, tg - 0.06, { short: f === "tap_in" ? 1.6 : r.range(0.25, 0.7) });
  // defenders: one goal-side of the scorer (a step late), one on the line if close
  const mk = M.who("def", "CB", "LCB", "RCB");
  if (mk && !setPiece && S.y < 30) {
    // a step late: goal-side, but a body's width off the line the shot takes (he never blocks it)
    const u = norm(sub(V(Gp.x, Gp.y), S)), n = perp(u);
    const sgn = dist(add(S, n), M.posAtPlan(mk, tc)) < dist(sub(S, n), M.posAtPlan(mk, tc)) ? 1 : -1;
    const at = add(add(S, mul(u, 1.7)), mul(n, sgn * 1.5));
    M.wayAt(mk, tc - 0.15, at, 2.2);
    mk.busy = true;
    if (r() < 0.6) M.act(mk, { clip: "poke_tackle", root: sub(at, toWorld(jointsAt("poke_tackle", 0)[J.Hips], ang(sub(S, at)))), facing: ang(sub(S, at)), t0: tc - 0.32, fadeIn: 0.1 });
  }
  if (setPiece) setPieceShape(M, f, S, scorer, tc);
  intoNet(M, tg, Gp, { x: (Gp.x - S.x) / T, y: -st.speed * 0.8, z: (fl(T).z - fl(T - 0.05).z) / 0.05 });
  M.beat(tg, "goal", scorer);
  M.end = celebrate(M, scorer, tg) + 3.6;
  M.meta = { scorer: scorer.id, finish: f };
}

/** Penalties and free kicks: everyone where the laws put them. */
function setPieceShape(M, f, S, taker, tc) {
  const r = M.r;
  const outside = M.men.filter((m) => !m.keeper && m !== taker && m.team !== "ref");
  if (f === "penalty_taker_only") { /* the shoot-out: only the run-up */ }
  else if (f === "penalty" || f === "panenka") {
    outside.forEach((m, i) => {
      const k = i / (outside.length - 1);
      const p = V(CX + (k - 0.5) * 38 + r.range(-0.6, 0.6), 20 + (i % 3) * 1.4 + (Math.abs(k - 0.5) < 0.2 ? 1.5 : 0));
      M.wayAt(m, M.t0, p, 0.01); M.wayAt(m, tc + 0.2, p, 0.01);
      M.wayAt(m, tc + 0.9, add(p, V(0, -4)), 0.6);
    });
    M.wayAt(M.byId.ref, M.t0, V(CX + 14, 16), 0.01);
    M.wayAt(M.byId.ref, tc + 0.3, V(CX + 14, 16), 0.01);
  } else {
    const u = norm(sub(V(CX, 0), S)), n = perp(u);
    const wall = add(S, mul(u, 9.15));
    M.team("def").filter((m) => !m.keeper).slice(0, 5).forEach((m, i) => { const p = add(wall, mul(n, (i - 2) * 0.62)); M.wayAt(m, M.t0, p, 0.01); M.wayAt(m, tc + 0.2, p, 0.01); m.busy = true; });
  }
  // the taker's run-up: back from the ball along the strike line
  const a = taker.acts[taker.acts.length - 1];
  const start = a.bodyAt(a.t0);
  const back = add(start, mul(norm(sub(start, S)), 2.5));
  M.wayAt(taker, M.t0, back, 0.01);
  M.wayAt(taker, a.t0 - 0.9, back, 0.01);
  M.wayAt(taker, a.t0, start);
}

/** Keeper howlers: a tame shot spilled behind him, a ball through his legs, a cross he drops at a striker's feet. */
function howlerMoment(M) {
  const s = M.spec, r = M.r;
  const f = s.finish;
  const side = r.sign();
  const k = M.keeperOf("def");
  const scorer = (s.name && M.named("att", s.name)) || M.who("att", "ST", "LW", "RW", "CAM");
  scorer.busy = true;
  const left = (s.foot ?? scorer.foot) === "left";
  const kAt = V(CX + side * 0.4, 1.6);
  M.wayAt(k, M.t0, kAt, 0.01);
  if (f === "fumble_cross") {
    // the cross, the keeper comes for it and drops it, the striker turns it in
    const C = V(CX + side * 1.2, 4.2), Cz = contactOf("high_claim").p[2] + 0.1;
    const bu = buildUp(M, scorer, C, Cz, "cross", clamp(s.passes ?? 3, 2, s.long ?? 4), side, M.t0);
    const tc = bu.tc;
    const a = M.act(k, { clip: "high_claim", ball: { ...C, z: Cz }, tc, dir: Math.PI / 2, from: 0.1 });
    M.wayAt(k, a.t0, a.bodyAt(a.t0), 1.6);
    const D = add(C, V(-side * 1.4, 1.3));
    const fd = flight({ ...C, z: Cz }, { ...D, z: BALL_R }, 0.55);
    M.ballSeg(tc + 0.12, tc + 0.67, (t) => fd(t - tc - 0.12));
    M.ballSeg(tc, tc + 0.12, () => ({ ...C, z: Cz }));
    M.beat(tc + 0.1, "save", k, { move: "fumble" });
    const t2 = tc + 0.95;
    M.ballSeg(tc + 0.67, t2, (t) => ({ ...D, z: BALL_R }));
    const Gp = { x: CX - side * r.range(0.5, 2.0), y: 0, z: 0.25 };
    const st = finishStyle("tap_in", left);
    finishAct(M, scorer, { ...D, z: BALL_R }, t2, ang(sub(V(Gp.x, Gp.y), D)), st);
    const T = dist(D, Gp) / 12, fl = flight({ ...D, z: BALL_R }, Gp, T);
    M.ballSeg(t2, t2 + T, (t) => fl(t - t2));
    M.beat(t2, "shot", scorer, { finish: "tap_in", move: "fumble_cross" });
    M.beat(t2, "contact", scorer);
    M.act(k, { clip: "dejected", root: a.bodyAt(a.t1), facing: Math.PI / 2, t0: a.t1 + 0.3, hold: true, fadeIn: 0.4 });
    intoNet(M, t2 + T, Gp, { x: (Gp.x - D.x) / T, y: -8, z: 0 });
    M.beat(t2 + T, "goal", scorer);
    M.end = celebrate(M, scorer, t2 + T) + 3.4;
    M.meta = { scorer: scorer.id, finish: f, howler: true };
    return;
  }
  // a shot from 18-24 m, straight at him
  const S = V(CX + side * r.range(3, 7), r.range(18, 24));
  const st = finishStyle(f === "through_legs" ? "placed" : "power", left);
  const bu = buildUp(M, scorer, S, BALL_R, s.buildUp ?? "lay_off", clamp(s.passes ?? 3, 2, s.long ?? 4), side, M.t0);
  const tc = bu.tc;
  M.shotFrom = S;
  if (f === "through_legs") {
    // he sets himself (ready stance), it goes along the grass between his feet
    const Gp = { x: kAt.x, y: 0, z: BALL_R };
    const T = dist(S, Gp) / 17;
    finishAct(M, scorer, { ...S, z: BALL_R }, tc, ang(sub(V(Gp.x, Gp.y), S)), st);
    const fl = roll(S, Gp, T, 0.4);
    M.ballSeg(tc, tc + T, (t) => fl(t - tc));
    M.face(k, tc - 1, tc + T, S);
    M.wayAt(k, tc + T, kAt, 0.01);
    M.beat(tc, "shot", scorer, { finish: "run_in", move: f });
    M.beat(tc, "contact", scorer);
    M.act(k, { clip: "frustrated", root: sub(kAt, toWorld(jointsAt("frustrated", 0)[J.Hips], ang(sub(S, kAt)))), facing: ang(sub(S, kAt)) + Math.PI, t0: tc + T + 0.5, hold: true, fadeIn: 0.4 });
    intoNet(M, tc + T, Gp, { x: 0, y: -9, z: 0 });
    M.beat(tc + T, "goal", scorer);
    M.end = celebrate(M, scorer, tc + T) + 3.4;
  } else {
    // spill: at his chest, it pops out of his hands, drops and squirms in by the post
    const R = { x: kAt.x, y: kAt.y, z: contactOf("catch_chest").p[2] };
    const T = Math.hypot(R.x - S.x, R.y - S.y) / 22;
    const tC = tc + T;
    finishAct(M, scorer, { ...S, z: BALL_R }, tc, ang(sub(V(R.x, R.y), S)), st);
    const fl = flight({ ...S, z: BALL_R }, R, T);
    M.ballSeg(tc, tC, (t) => fl(t - tc));
    const a = M.act(k, { clip: "catch_chest", ball: R, tc: tC, dir: Math.PI / 2, from: 0.15 });
    M.wayAt(k, a.t0, a.bodyAt(a.t0), 1.0);
    const out = { x: R.x + side * 0.9, y: R.y - 0.2, z: BALL_R };
    const f1 = flight(R, out, 0.45);
    M.ballSeg(tC, tC + 0.45, (t) => f1(t - tC));
    const Gp = { x: CX + side * 2.4, y: 0, z: BALL_R };
    const T2 = 1.1, f2 = roll(out, Gp, T2, 0.3);
    M.ballSeg(tC + 0.45, tC + 0.45 + T2, (t) => f2(t - tC - 0.45));
    M.beat(tc, "shot", scorer, { finish: "long", move: f });
    M.beat(tc, "contact", scorer);
    M.beat(tC, "save", k, { move: "spill" });
    // too late, he dives back at it
    const kp = a.bodyAt(a.t1);
    const dive = diveFix() ? `dive_${diveSide(side, true)}_low` : side > 0 ? "dive_left_low" : "dive_right_low";
    M.act(k, { clip: dive, root: sub(kp, toWorld(jointsAt(dive, 0)[J.Hips], -Math.PI / 2)), facing: -Math.PI / 2, t0: Math.max(a.t1 - 0.2, tC + 0.6), fadeIn: 0.15 });
    const tg = tC + 0.45 + T2;
    intoNet(M, tg, Gp, { x: 0, y: -3, z: 0 });
    M.beat(tg, "goal", scorer);
    M.end = celebrate(M, scorer, tg) + 3.4;
  }
  M.meta = { scorer: scorer.id, finish: f, howler: true };
}

/** A penalty shoot-out kick: everyone else on the halfway line, arm in arm; scored or saved. */
function shootoutMoment(M) {
  const s = M.spec, r = M.r;
  const taker = (s.name && M.named("att", s.name)) || M.who("att", "ST", "CAM", "CM");
  taker.busy = true;
  const k = M.keeperOf("def"), kA = M.keeperOf("att");
  const left = (s.foot ?? taker.foot) === "left";
  const saved = s.saved || s.finish === "saved";
  const S = V(CX, 11);
  const tc = M.t0 + 3.4;
  M.ballSeg(M.t0, tc, () => ({ ...S, z: BALL_R }));
  // the line on the halfway, both sides; the other keeper on the edge of the box
  const rest = M.men.filter((m) => !m.keeper && m !== taker && m.team !== "ref");
  rest.forEach((m, i) => { const p = V(CX - 15 + (i / (rest.length - 1)) * 30, 52.5 + (i % 2) * 0.3); M.wayAt(m, M.t0, p, 0.01); M.hold(m, M.t0); m.busy = true; M.face(m, M.t0, 99, V(CX, 0)); });
  M.wayAt(kA, M.t0, V(CX + 16, 17), 0.01); M.hold(kA, M.t0);
  M.wayAt(M.byId.ref, M.t0, V(CX + 3, 5), 0.01); M.hold(M.byId.ref, M.t0);
  M.wayAt(k, M.t0, V(CX, 0.6), 0.01);
  const dirSide = r.sign();
  const Gp = { x: CX + dirSide * r.range(1.8, 3.0), y: 0, z: r.range(0.3, 1.2) };
  const st = finishStyle("penalty", left);
  const T = dist(S, Gp) / st.speed;
  finishAct(M, taker, { ...S, z: BALL_R }, tc, ang(sub(V(Gp.x, Gp.y), S)), st);
  setPieceShape(M, "penalty_taker_only", S, taker, tc);
  const fl = flight({ ...S, z: BALL_R }, Gp, T);
  M.shotFrom = S;
  M.beat(tc, "shot", taker, { finish: "penalty", move: saved ? "shootout_saved" : "shootout" });
  M.beat(tc, "contact", taker);
  let after;
  if (saved) {
    const tS = tc + T * 0.92, R = fl(T * 0.92);
    M.ballSeg(tc, tS, (t) => fl(t - tc));
    keeperDive(M, k, R, tS);
    const away = { x: R.x + dirSide * 4, y: 5, z: BALL_R }, f2 = flight(R, away, 0.6);
    M.ballSeg(tS, tS + 0.6, (t) => f2(t - tS));
    M.beat(tS, "save", k, { move: "shootout" });
    after = tS;
    const kp = V(R.x, 1.5);
    M.act(k, { clip: "celebrate_roar", root: kp, facing: Math.PI / 2, t0: tS + 1.9, hold: true, fadeIn: 0.4 });
    const tp = add(S, V(0, 1));
    M.act(taker, { clip: "dejected", root: tp, facing: Math.PI / 2, t0: tc + 1.4, hold: true, fadeIn: 0.4 });
    M.team("def").filter((m) => !m.keeper).forEach((m) => { const p = M.posAtPlan(m, tS); M.act(m, { clip: M.r.pick(["celebrate_jump", "celebrate_pump", "celebrate_roar"]), root: p, facing: -Math.PI / 2 + M.r.range(-0.3, 0.3), t0: tS + M.r.range(0.4, 0.9), hold: true, fadeIn: 0.3 }); });
    M.team("att").filter((m) => !m.keeper && m !== taker).forEach((m) => { const p = M.posAtPlan(m, tS); if (M.r() < 0.6) M.act(m, { clip: "dejected", root: p, facing: -Math.PI / 2, t0: tS + M.r.range(0.4, 1.0), hold: true, fadeIn: 0.3 }); });
  } else {
    // spec.guess: he guesses right and is still beaten, a hand short of it; else he goes the other way
    if (s.guess) keeperDive(M, k, { x: Gp.x, y: 0.5, z: Gp.z }, tc + T - 0.04, { short: r.range(0.45, 0.8) }); else keeperDive(M, k, { x: CX - dirSide * 2.6, y: 0.6, z: 0.8 }, tc + 0.3);
    M.ballSeg(tc, tc + T, (t) => fl(t - tc));
    intoNet(M, tc + T, Gp, { x: 0, y: -st.speed * 0.8, z: 0 });
    M.beat(tc + T, "goal", taker);
    after = tc + T;
    const tp = add(S, V(0, 2.5));
    M.wayAt(taker, after + 1.0, tp, 1.2);
    M.act(taker, { clip: "celebrate_roar", root: tp, facing: -Math.PI / 2, t0: after + 1.05, hold: true, fadeIn: 0.3 });
    M.beat(after + 1.05, "celebration", taker, { style: "shootout" });
    M.team("att").filter((m) => !m.keeper && m !== taker).forEach((m) => { const p = M.posAtPlan(m, after); M.act(m, { clip: M.r.pick(["celebrate_jump", "celebrate_pump", "applause"]), root: p, facing: -Math.PI / 2 + M.r.range(-0.3, 0.3), t0: after + M.r.range(0.3, 0.8), hold: true, fadeIn: 0.3 }); });
    M.team("def").filter((m) => !m.keeper).forEach((m) => { const p = M.posAtPlan(m, after); if (M.r() < 0.5) M.act(m, { clip: "dejected", root: p, facing: -Math.PI / 2, t0: after + M.r.range(0.4, 1.0), hold: true, fadeIn: 0.3 }); });
  }
  M.freezeShapeAt = 0;
  M.end = after + 4;
  M.meta = { scorer: taker.id, finish: saved ? "shootout_saved" : "penalty", shootout: true };
}

/** Own goals: a ball across the box turned in by a defender (or the keeper palms it in). */
function ownGoalMoment(M) {
  const s = M.spec, r = M.r;
  const side = r.sign();
  const f = s.finish ?? "deflection";
  if (f === "keeper_palm_in") return palmIn(M);
  const unlucky = (s.name && M.named("def", s.name)) || M.who("def", "CB", "RCB", "LCB");
  unlucky.busy = true;
  const target = M.who("att", "ST");
  target.busy = true;
  const P = f === "header_into_own_net" ? V(CX + side * r.range(0.5, 2.5), r.range(6, 9)) : f === "back_pass_miss" ? V(CX + side * r.range(3, 8), r.range(22, 28)) : V(CX + side * r.range(1, 3), r.range(3, 5.5));
  const z = f === "header_into_own_net" ? contactOf("header_stand").p[2] : f === "back_pass_miss" ? BALL_R : r.range(0.3, 0.6);
  const bu = buildUp(M, target, P, z, f === "back_pass_miss" ? "through_ball" : "low_cross", clamp(s.passes ?? 3, 2, s.long ?? 4), side, M.t0);
  const tc = bu.tc;
  // the striker attacks the ball, a yard short
  M.wayAt(target, tc - 0.05, add(P, V(side * 1.5, 1.4)), 2.5);
  const Gp = { x: CX - side * r.range(0.5, 2.6), y: 0, z: f === "header_into_own_net" ? 1.6 : f === "back_pass_miss" ? BALL_R : r.range(0.3, 1.3) };
  const clip = f === "header_into_own_net" ? "header_stand" : f === "back_pass_miss" ? "pass_inside" : r() < 0.5 ? "sliding_tackle" : "poke_tackle";
  const comeFrom = sub(P, mul(norm(sub(bu.A, P)), -1));
  const dirIn = ang(sub(V(Gp.x, Gp.y), P));
  // he stretches to cut it out, back towards his own goal
  const a = M.act(unlucky, { clip, ball: { ...P, z }, tc, dir: dirIn, from: clip === "sliding_tackle" ? 0.25 : undefined });
  M.wayAt(unlucky, a.t0, a.bodyAt(a.t0), 2);
  void comeFrom;
  const T = Math.hypot(Gp.x - P.x, P.y, Gp.z - z) / (f === "back_pass_miss" ? 9 : 16);
  const fl = f === "back_pass_miss" ? roll(P, Gp, T, 0.2) : flight({ ...P, z }, Gp, T);
  M.ballSeg(tc, tc + T, (t) => fl(t - tc));
  M.beat(tc, "shot", unlucky, { finish: "own_goal" });
  M.beat(tc, "contact", unlucky);
  const k = M.keeperOf("def");
  if (f === "back_pass_miss") {
    // the keeper comes to take it and it bobbles over his foot
    const Q = fl(T * 0.55);
    const miss = mul(perp(norm(sub(V(Gp.x, Gp.y), P))), 0.32);
    const a2 = M.act(k, { clip: "first_touch", ball: { ...add(Q, miss), z: BALL_R }, tc: tc + T * 0.55, dir: ang(sub(V(CX, 30), Q)), fadeIn: 0.15 });
    M.wayAt(k, a2.t0, a2.bodyAt(a2.t0), 1.5);
    M.act(k, { clip: "frustrated", root: a2.bodyAt(a2.t1), facing: -Math.PI / 2, t0: a2.t1 + 0.3, hold: true, fadeIn: 0.4 });
  } else keeperDive(M, k, { x: CX + side * 1.8, y: 0.6, z: 0.5 }, tc - 0.05, { short: 0.2 });
  intoNet(M, tc + T, Gp, { x: (Gp.x - P.x) / T, y: -12, z: 0 });
  M.beat(tc + T, "goal", unlucky, { own: true });
  // the striker celebrates (he got the touch? no: the side does), the defender on the floor, head in hands
  M.act(unlucky, { clip: "dejected", root: a.bodyAt(a.t1), facing: Math.PI / 2, t0: a.t1 + 0.4, hold: true, fadeIn: 0.5 });
  M.end = celebrate(M, target, tc + T) + 3.4;
  M.meta = { scorer: unlucky.id, finish: "own_goal", ownGoal: true };
}

/** The keeper gets a hand to a shot going wide and turns it into his own net. */
function palmIn(M) {
  const s = M.spec, r = M.r, side = r.sign();
  const k = M.keeperOf("def");
  const shooter = M.who("att", "ST", "LW", "RW");
  shooter.busy = true;
  const S = finishSpot(M, "power", side);
  const st = finishStyle("power", false);
  const bu = buildUp(M, shooter, S, BALL_R, s.buildUp ?? "through_ball", clamp(s.passes ?? 3, 2, s.long ?? 4), side, M.t0);
  const tc = bu.tc;
  const wide = { x: CX + -Math.sign(S.x - CX || 1) * (HALF_W + 0.9), y: 0, z: 0.9 };
  const T = dist(S, wide) / st.speed;
  finishAct(M, shooter, { ...S, z: BALL_R }, tc, ang(sub(V(wide.x, wide.y), S)), st);
  const fl = flight({ ...S, z: BALL_R }, wide, T);
  const u = 0.93, tS = tc + T * u, R = fl(T * u);
  M.ballSeg(tc, tS, (t) => fl(t - tc));
  M.shotFrom = S;
  keeperDive(M, k, R, tS);
  const Gp = { x: CX + Math.sign(R.x - CX) * (HALF_W - 0.4), y: 0, z: 0.5 };
  const T2 = dist(R, Gp) / 5 + 0.1, f2 = flight(R, Gp, T2);
  M.ballSeg(tS, tS + T2, (t) => f2(t - tS));
  M.beat(tc, "shot", shooter, { finish: "run_in", move: "keeper_palm_in" });
  M.beat(tc, "contact", shooter);
  M.beat(tS, "save", k, { move: "palm_in" });
  intoNet(M, tS + T2, Gp, { x: 0, y: -4, z: 0 });
  M.beat(tS + T2, "goal", k, { own: true });
  M.end = celebrate(M, shooter, tS + T2) + 3.4;
  M.meta = { scorer: k.id, finish: "own_goal", ownGoal: true };
}

/** Saves, woodwork, off the line, misses: a finish that does not go in. */
function chanceMoment(M) {
  const s = M.spec, r = M.r;
  const side = r.sign();
  const type = s.type;
  const shooter = (s.name && M.named("att", s.name)) || M.who("att", "ST", "LW", "RW", "CAM");
  shooter.busy = true;
  const left = (s.foot ?? shooter.foot) === "left";
  const fin = type === "openGoalMiss" ? "tap_in" : r.pick(["power", "placed", "finesse", "volley"]);
  const st = finishStyle(fin, left);
  const S = type === "openGoalMiss" ? V(CX + side * r.range(1, 3), r.range(4, 6)) : finishSpot(M, fin, side);
  const bz = st.inAir ?? BALL_R;
  const bu = buildUp(M, shooter, S, bz, type === "openGoalMiss" ? "cutback" : s.buildUp ?? r.pick(["through_ball", "cutback", "one_two"]), clamp(s.passes ?? 3, 2, s.long ?? 5), side, M.t0);
  const tc = bu.tc;
  const k = M.keeperOf("def");
  let Gp, after = null, kind = "miss";
  const f = s.finish;
  if (type === "save" && f === "one_on_one_spread") {
    // he rushes out and spreads himself: the save is made 3-4 m off his line
    M.wayAt(k, tc - 0.5, V(lerp(CX, S.x, 0.3), Math.max(3.5, S.y * 0.45)), 1.6);
    Gp = { x: CX + -Math.sign(S.x - CX || 1) * r.range(1.5, 2.5), y: 0, z: 0.3 };
    kind = "save";
  } else if (type === "save") {
    // Harry, 17 Dec: "Make the goalie saves super good": aimed for the corners, so every save is at full stretch
    Gp = { x: CX + -Math.sign(S.x - CX || 1) * r.range(2.75, 3.4), y: 0, z: f === "low_dive" ? 0.28 : f === "fingertip_over" ? r.range(2.08, 2.25) : r.range(0.5, 1.9) };
    kind = "save";
  } else if (type === "woodwork") {
    const bar = /bar/.test(f ?? "");
    Gp = bar ? { x: CX + r.range(-2.6, 2.6), y: 0, z: BAR + 0.03 } : { x: CX + (r() < 0.5 ? -1 : 1) * (POST + 0.06), y: 0, z: r.range(0.4, 1.7) };
    kind = "woodwork";
  } else if (type === "offTheLine") {
    Gp = { x: CX + -Math.sign(S.x - CX || 1) * r.range(1.4, 2.8), y: 0, z: f === "header_clear" ? contactOf("header_stand").p[2] : f === "overhead_hook" ? contactOf("bicycle_kick").p[2] : 0.3 };
    kind = "clear";
  } else {
    // open goal miss: skied, or wide from two yards
    Gp = f === "skied" ? { x: CX + r.range(-2, 2), y: -0.5, z: 5.5 } : { x: CX + side * (POST + r.range(0.6, 1.6)), y: 0, z: f === "fell_over" ? BALL_R : 0.35 };
    if (f === "fell_over") st.speed = 7;
  }
  const T = Math.hypot(Gp.x - S.x, Gp.y - S.y, Gp.z - bz) / st.speed;
  const shotDir = ang(sub(V(Gp.x, Gp.y), S));
  finishAct(M, shooter, { ...S, z: bz }, tc, shotDir, st);
  const fl = shotFlight({ ...S, z: bz }, Gp, T, (st.curl ?? 0) * (Gp.x > S.x ? 1 : -1) * (left ? -1 : 1));
  M.shotFrom = S;
  M.beat(tc, "shot", shooter, { finish: finishGroup(fin), foot: left ? "left" : "right", move: fin });
  M.beat(tc, "contact", shooter);
  if (type === "save") {
    // the hands meet it short of the line; it goes off at an angle (over the bar, round the post, or back out)
    const u = f === "one_on_one_spread" ? clamp(1 - (M.posAtPlan(k, tc).y + 0.6) / Math.max(1, S.y), 0.3, 0.95) : 0.94;
    const tS = tc + T * u, Rp = fl(T * u);
    M.ballSeg(tc, tS, (t) => fl(t - tc));
    if (f === "point_blank") { const ka = M.act(k, { clip: "catch_chest", ball: Rp, tc: tS, dir: Math.PI / 2, from: 0.2 }); M.wayAt(k, ka.t0, ka.bodyAt(ka.t0), 1.2); }
    else keeperDive(M, k, { ...Rp, y: Rp.y }, tS);
    if (f === "double_save") {
      // parried out to a second man; his shot is blocked by the keeper scrambling across again
      const tw = M.who("att", "LW", "RW", "CAM", "CM");
      tw.busy = true;
      const P2 = V(Rp.x + Math.sign(CX - Rp.x || 1) * 2 + r.range(-1, 1), r.range(6, 8));
      const t2 = tS + 0.75;
      const f1 = roll(Rp, P2, 0.75, 0.6);
      M.ballSeg(tS, t2, (t) => f1(t - tS));
      const st2 = finishStyle("placed", false);
      finishAct(M, tw, { ...P2, z: BALL_R }, t2, ang(sub(V(CX - Math.sign(Rp.x - CX || 1) * 2, 0), P2)), st2);
      M.beat(t2, "shot", tw, { finish: "tap_in", move: "rebound" });
      const R2 = { x: CX - Math.sign(Rp.x - CX || 1) * 0.8, y: 1.0, z: 0.35 };
      const T2 = dist(P2, R2) / 16, g2 = flight({ ...P2, z: BALL_R }, R2, T2);
      M.ballSeg(t2, t2 + T2, (t) => g2(t - t2));
      const kp = M.posAtPlan(k, tS + 0.7);
      const dv = diveFix() ? `dive_${diveSide(R2.x - kp.x)}_low` : R2.x < kp.x ? "dive_left_low" : "dive_right_low";
      const c = contactOf(dv);
      M.act(k, { clip: dv, root: sub(V(R2.x, R2.y), toWorld(c.p, Math.PI / 2)), facing: Math.PI / 2, t0: t2 + T2 - c.t, from: 0, fadeIn: 0.1 });
      const away2 = { x: R2.x, y: 9, z: BALL_R }, g3 = flight(R2, away2, 0.8);
      M.ballSeg(t2 + T2, t2 + T2 + 0.8, (t) => g3(t - t2 - T2));
      M.beat(t2 + T2, "save", k, { move: "double_save" });
      after = t2 + T2;
    }
    const away = f === "fingertip_over" ? { x: Rp.x + Math.sign(Rp.x - CX) * 1, y: -2.2, z: 3.4 } : { x: Rp.x + Math.sign(Rp.x - CX || 1) * 7, y: r.range(2, 6), z: BALL_R };
    if (f !== "double_save") {
      const f2 = flight(Rp, away, 0.7);
      M.ballSeg(tS, tS + 0.7, (t) => f2(t - tS));
      const f3 = roll(away, add(away, V(Math.sign(away.x - CX || 1) * 3, -1.5)), 1.2);
      M.ballSeg(tS + 0.7, tS + 1.9, (t) => ({ ...f3(t - tS - 0.7), z: f === "fingertip_over" ? Math.max(BALL_R, 1.2 - (t - tS - 0.7) * 2) : BALL_R }));
      after = tS;
    }
    M.beat(tS, "save", k, { move: f });
  } else if (type === "woodwork") {
    const tH = tc + T;
    M.ballSeg(tc, tH, (t) => fl(t - tc));
    const bar = Gp.z > 2;
    const out = bar ? { x: Gp.x + r.range(-1, 1), y: f === "bar_down_not_in" ? 0.45 : 7, z: BALL_R } : { x: Gp.x - Math.sign(Gp.x - CX) * r.range(1, 4), y: f === "post_and_out_along_line" ? 0.6 : 9, z: BALL_R };
    const f2 = flight(Gp, out, bar ? 0.55 : 0.6);
    M.ballSeg(tH, tH + 0.6, (t) => f2(t - tH));
    const f3 = roll(out, add(out, V(f === "post_and_out_along_line" ? Math.sign(CX - Gp.x) * 9 : r.range(-3, 3), f === "post_and_out_along_line" ? 0 : 6)), 1.5, 0.9);
    M.ballSeg(tH + 0.6, tH + 2.1, (t) => f3(t - tH - 0.6));
    keeperDive(M, k, { x: Gp.x, y: 0.5, z: Math.min(2.2, Gp.z) }, tH - 0.05, { short: 0.5 });
    M.beat(tH, bar ? "bar" : "post", shooter);
    M.ev(tH, "woodwork", shooter, { where: bar ? "bar" : "post" });
    after = tH;
    kind = "miss";
  } else if (type === "offTheLine") {
    keeperDive(M, k, { x: Gp.x, y: 0.6, z: 0.5 }, tc + T * 0.5, { short: 1.0 });
    const def = M.who("def", "LB", "RB", "FB", "CB");
    def.busy = true;
    const tCl = tc + T * 0.9, Cp = fl(T * 0.9);
    M.ballSeg(tc, tCl, (t) => fl(t - tc));
    const clip = f === "header_clear" ? "header_stand" : f === "overhead_hook" ? "bicycle_kick" : "sliding_tackle";
    const awayDir = ang(V(Math.sign(Cp.x - CX || 1), 0.6));
    const a = M.act(def, { clip, ball: Cp, tc: tCl, dir: clip === "bicycle_kick" ? undefined : awayDir, facing: clip === "bicycle_kick" ? ang(V(-Math.sign(Cp.x - CX || 1), -0.6)) : undefined, from: clip === "sliding_tackle" ? 0.2 : undefined });
    runIn(M, def, a);
    const away = { x: Cp.x + Math.sign(Cp.x - CX || 1) * 16, y: 14, z: BALL_R };
    const f2 = flight(Cp, away, 1.1);
    M.ballSeg(tCl, tCl + 1.1, (t) => f2(t - tCl));
    M.beat(tCl, "save", def, { move: "cleared_off_the_line" });
    after = tCl;
  } else {
    // open goal miss: the keeper is down and out (stranded on the far side), the man misses from nowhere
    M.wayAt(k, tc - 1.2, V(CX + side * 2.6, 2.6), 2);
    keeperDive(M, k, { x: CX + side * 3.4, y: 2.2, z: 0.4 }, tc - 0.55, { short: 0.6 });
    M.ballSeg(tc, tc + T, (t) => fl(t - tc));
    if (f === "fell_over") {
      // he slips as he shoots: the ball dribbles wide, he goes down on his front and gets up slowly
      const sp0 = M.posAtPlan(shooter, tc + 0.3), fc = ang(sub(V(CX, 0), sp0));
      const fall = M.act(shooter, { clip: "header_diving", root: sub(sp0, toWorld(jointsAt("header_diving", 0.2)[J.Hips], fc)), facing: fc, t0: tc + 0.32, from: 0.2, fadeIn: 0.1 });
      M.act(shooter, { clip: "get_up_side", root: fall.bodyAt(fall.t1), facing: fc + Math.PI / 2, t0: fall.t1 + 1.2, fadeIn: 0.4, rate: 0.8 });
    }
    const f2 = Gp.z > 2 ? flight(Gp, { x: Gp.x, y: -14, z: 1.5 }, 0.9) : roll(Gp, { x: Gp.x + side * 2, y: -6, z: BALL_R }, 1.4);
    M.ballSeg(tc + T, tc + T + 1.2, (t) => f2(t - tc - T));
    M.beat(tc + T, "miss", shooter, { move: f });
    after = tc + T;
  }
  // reactions: the shooter's hands on his head, his mates the same; the keeper's side relieved
  const sp = M.posAtPlan(shooter, after + 0.5);
  if (f !== "fell_over") M.act(shooter, { clip: "frustrated", root: sp, facing: ang(sub(V(CX, 0), sp)), t0: after + 0.75, fadeIn: 0.3, hold: true });
  M.team("att").filter((m) => !m.keeper && m !== shooter).slice(0, 4).forEach((m) => { if (M.r() < 0.6) M.act(m, { clip: M.r.pick(["frustrated", "dejected"]), root: M.posAtPlan(m, after + 1.2), facing: ang(sub(V(CX, 0), M.posAtPlan(m, after))), t0: after + M.r.range(0.9, 1.6), fadeIn: 0.35, hold: true }); });
  M.team("def").filter((m) => !m.keeper).slice(0, 3).forEach((m) => { if (M.r() < 0.5) M.act(m, { clip: "applause", root: M.posAtPlan(m, after + 1.5), facing: ang(sub(M.posAtPlan(k, after), M.posAtPlan(m, after))), t0: after + M.r.range(1.2, 2), fadeIn: 0.35 }); });
  M.freezeShapeAt = after + 0.4;
  if (type !== "save" && type !== "openGoalMiss") M.beat(after, "miss", shooter, { move: f });
  M.end = after + 4.2;
  M.meta = { scorer: shooter.id, finish: fin, noGoal: type };
}

/** A sliding tackle from the side on a man breaking through: the foul, the referee runs in, the red card, the walk off. */
function redMoment(M, o = {}) {
  const s = M.spec, r = M.r;
  const side = r.sign();
  const f = s.finish ?? (o.colour === "yellow" ? "late_tackle" : o.injury ? "knock" : "two_footed_slide");
  const victim = M.who("att", "ST", "LW", "RW");
  victim.busy = true;
  const villain = (s.name && M.named("def", s.name)) || M.who("def", "CB", "RCB", "LCB", "DM");
  villain.busy = true;
  // he breaks into space 25-30 m out, the ball runs ahead of him
  const B = V(CX + side * r.range(2, 8), r.range(24, 30));
  const bu = buildUp(M, victim, B, BALL_R, "through_ball", clamp(s.passes ?? 3, 2, s.long ?? 4), side, M.t0);
  const t1 = bu.tc;
  const run = norm(sub(V(CX, 0), B));
  // he takes it on: three more strides with it, then the tackle comes in from the side
  const C = add(B, mul(run, 5.5));
  const tF = t1 + 1.05;
  M.ballFeet(t1, tF - 0.05, victim, C);
  M.wayAt(victim, tF - 0.25, sub(C, mul(run, 0.6)));
  const slide = /^(last_man_trip|trip|shirt_pull|collision)$/.test(f) ? "poke_tackle" : f === "elbow" ? "header_stand" : "sliding_tackle";
  const comeDir = ang(add(mul(run, 0.55), mul(perp(run), side)));
  // the slider's studs meet the ball's spot just after the ball is gone: his foot through the victim's standing leg.
  // An elbow: he goes up beside him as if for a header, arm out, a metre to the side.
  const hit = f === "elbow" ? { ...add(C, mul(perp(run), side * 0.55)), z: contactOf("header_stand").p[2] } : { ...add(C, mul(run, 0.25)), z: BALL_R };
  const a = M.act(villain, { clip: slide, ball: hit, tc: tF, dir: f === "elbow" ? ang(run) : comeDir, from: slide === "poke_tackle" ? 0 : 0.1 });
  runIn(M, villain, a);
  // the ball squirts on; the victim goes down over the leg (the diving-header clip is a full-length fall forward)
  const loose = add(C, mul(run, 5));
  const fr = roll(C, loose, 1.2);
  M.ballSeg(tF - 0.05, tF + 1.2, (t) => fr(t - tF + 0.05));
  const fallAt = add(C, mul(run, 0.95));
  const fall = M.act(victim, { clip: "header_diving", root: sub(fallAt, toWorld(jointsAt("header_diving", 0.12)[J.Hips], ang(run))), facing: ang(run), t0: tF + 0.02, from: 0.12, hold: !!o.injury || foulFix(), fadeIn: 0.08 });
  if (o.injury) return injuryAfter(M, { victim, villain, fall, run, tF, f, C });
  M.act(victim, { clip: "get_up_side", root: fall.bodyAt(fall.t1), facing: ang(run) + Math.PI / 2, t0: fall.t1 + 1.6, from: 0, fadeIn: 0.4, rate: 0.9 });
  M.beat(tF, "foul", villain, { to: victim.id, move: f });
  M.beat(tF, "tackle", villain, { to: victim.id });
  M.beat(tF, "contact", villain, { to: victim.id });
  // the whistle; the referee sprints in, stops two metres off the villain, shows red
  const ref = M.byId.ref;
  const vEnd = a.bodyAt(a.t1);
  const refAt = add(vEnd, mul(norm(V(-side, 0.8)), 2.6));
  const quick = foulFix() && f === "second_yellow" && o.colour !== "yellow", tR = tF + (quick ? 1.7 : 2.6);
  M.wayAt(ref, tR, refAt, 3);
  M.beat(tF + 0.15, "whistle", ref);
  // the villain gets up and stands (the slide clip gets him up), turns to the ref
  M.act(villain, { clip: "frustrated", root: vEnd, facing: ang(sub(refAt, vEnd)), t0: a.t1 + 0.2, fadeIn: 0.3 });
  let card;
  if (o.colour === "yellow") {
    // a booking: the yellow, he holds his hands up, then jogs back into the game
    card = M.act(ref, { clip: "show_card", root: refAt, facing: ang(sub(vEnd, refAt)), t0: tR + 0.15, card: "yellow", fadeIn: 0.25 });
    M.beat(tR + 0.15 + 0.55, "card", villain, { colour: "yellow", ref: ref.id });
  } else if (f === "second_yellow") {
    // the second yellow, then the red
    const y = M.act(ref, { clip: "show_card", root: refAt, facing: ang(sub(vEnd, refAt)), t0: tR + 0.15, card: "yellow", fadeIn: 0.25, to: quick ? 1.05 : 1.5 });
    M.beat(tR + 0.7, "card", villain, { colour: "yellow", ref: ref.id });
    card = M.act(ref, { clip: "show_card", root: refAt, facing: ang(sub(vEnd, refAt)), t0: y.t1 - 0.1, card: "red", fadeIn: 0.15 });
    M.beat(card.t0 + 0.55, "card", villain, { colour: "red", ref: ref.id, second: true });
  } else {
    card = M.act(ref, { clip: "show_card", root: refAt, facing: ang(sub(vEnd, refAt)), t0: tR + 0.15, card: "red", fadeIn: 0.25 });
    M.beat(tR + 0.15 + 0.55, "card", villain, { colour: "red", ref: ref.id });
  }
  // the walk off: head down, towards the near touchline (a booking: he jogs back to his place)
  const off = V(vEnd.x > CX ? 70 : -2, vEnd.y + 6);
  const tW = card.t1 - 0.2;
  if (o.colour === "yellow") {
    M.act(villain, { clip: "talk", root: vEnd, facing: ang(sub(refAt, vEnd)), t0: tR + 0.5, fadeIn: 0.3, to: 2.6 });
    M.wayAt(villain, tW + 1.5, onPitch(add(vEnd, V(r.range(-4, 4), 8))), 99);
  } else {
    villain.mood = [{ t0: tW, t1: 99, walk: "slump_walk" }];
    M.wayAt(villain, tW + 0.2, vEnd, 0.01);
    M.wayAt(villain, tW + 0.2 + dist(vEnd, off) / 1.1, off, 99);
  }
  // team-mates of the victim run in to the ref; the villain's mates protest
  M.team("att").filter((m) => !m.keeper && m !== victim).sort((p, q) => dist(M.posAtPlan(p, tF), C) - dist(M.posAtPlan(q, tF), C)).slice(0, 3).forEach((m, j) => {
    const at = add(refAt, mul(dirOf(ang(sub(refAt, vEnd)) + (j - 1) * 0.9), 2.2 + j * 0.4));
    M.wayAt(m, tR - 0.3 + j * 0.3, at, 3);
    M.act(m, { clip: j === 0 ? "point" : "frustrated", root: at, facing: ang(sub(vEnd, at)), t0: tR + j * 0.3, fadeIn: 0.3 });
  });
  M.team("def").filter((m) => !m.keeper && m !== villain).sort((p, q) => dist(M.posAtPlan(p, tF), C) - dist(M.posAtPlan(q, tF), C)).slice(0, 2).forEach((m, j) => {
    const at = add(refAt, mul(dirOf(ang(sub(refAt, vEnd)) + Math.PI * 0.5 * (j ? 1 : -1)), 2.6));
    M.wayAt(m, tR + 0.4, at, 3);
    M.act(m, { clip: "talk", root: at, facing: ang(sub(refAt, at)), t0: tR + 0.5, fadeIn: 0.3, to: 2.4 });
  });
  M.freezeShapeAt = tF + 0.6;
  M.end = tW + 3.2;
  M.meta = { scorer: null, finish: f, offender: villain.id, victim: victim.id, ref: "ref", card: o.colour ?? "red" };
}

/** An injury: the tackle (or a clash), he stays down, the referee stops it and waves the physio on, the physio runs
 *  on and kneels over him, the players stand round; then he gets up slowly. No card. */
function injuryAfter(M, { victim, villain, fall, run, tF, f, C }) {
  const r = M.r;
  M.beat(tF, "foul", villain, { to: victim.id, move: f, injury: true });
  M.beat(tF, "contact", villain, { to: victim.id });
  const ref = M.byId.ref;
  const down = fall.bodyAt(fall.t1);
  M.beat(tF + 0.9, "whistle", ref);
  // the villain checks on him, a hand up (no foul meant)
  const va = villain.acts[villain.acts.length - 1], vAt = va.bodyAt(va.t1);
  M.act(villain, { clip: "frustrated", root: vAt, facing: ang(sub(down, vAt)), t0: va.t1 + 0.2, fadeIn: 0.3 });
  // the referee comes over and waves for the physio
  const refAt = add(down, mul(norm(V(Math.sign(CX - down.x) || 1, 0.5)), 2.4));
  const tR = tF + 1.2 + dist(M.posAtPlan(ref, tF), refAt) / 5.2;
  M.wayAt(ref, tR, refAt, 3);
  M.act(ref, { clip: "point", root: refAt, facing: ang(V(down.x > CX ? 1 : -1, 0)), t0: tR + 0.2, fadeIn: 0.3 });
  M.beat(tR + 0.5, "injury", victim, { ref: ref.id });
  // the physio: from the bench side touchline (x < 0), a jog with the bag
  const physio = M.addMan({ id: "physio", pid: idForHead("physio", "h3"), team: "staff", club: null, name: "Physio", label: "PHY", family: "STAFF",
    kit: { shirt: "#22c55e", trim: "#14532d", shorts: "#111827", socks: "#111827" }, look: { skin: "#c68642", hair: "#1b120c", head: "h3", hairCut: null } });
  const bench = V(-2.4, clamp(down.y + 8, 10, 95));
  const kneel = add(down, mul(norm(sub(bench, down)), 0.95));
  const tP0 = tR + 0.8, tP = tP0 + dist(bench, kneel) / 5.0 + 0.4;
  M.wayAt(physio, M.t0, bench, 0.01); M.hold(physio, M.t0);
  M.wayAt(physio, tP0, bench, 0.01);
  M.wayAt(physio, tP, kneel);
  const pk = M.act(physio, { clip: "pickup", root: sub(kneel, toWorld(jointsAt("pickup", 0)[J.Hips], ang(sub(down, kneel)))), facing: ang(sub(down, kneel)), t0: tP + 0.05, from: 0.4, to: 1.8, fadeIn: 0.3, hold: true });
  M.beat(tP, "physio", physio, { to: victim.id });
  // the players stand round, hands on hips
  const near = M.men.filter((m) => !m.keeper && m.team !== "ref" && m.team !== "staff" && m !== victim && m !== villain).sort((p, q) => dist(M.posAtPlan(p, tF), down) - dist(M.posAtPlan(q, tF), down)).slice(0, 4);
  near.forEach((m, j) => {
    const at = add(down, mul(dirOf(ang(sub(M.posAtPlan(m, tF), down)) + (j % 2 ? 0.3 : -0.3)), 3.4 + j * 0.5));
    M.wayAt(m, tF + 2.4 + j * 0.4, onPitch(at), 4);
    M.act(m, { clip: r.pick(["frustrated", "idle_relaxed", "talk"]), root: onPitch(at), facing: ang(sub(down, at)), t0: tF + 2.6 + j * 0.4, fadeIn: 0.35, hold: true });
  });
  // he gets up, slowly, with the physio
  const up = M.act(victim, { clip: "get_up_side", root: down, facing: ang(run) + Math.PI / 2, t0: tP + 3.4, fadeIn: 0.5, rate: 0.75 });
  M.act(physio, { clip: "idle", root: pk.bodyAt(pk.t0), facing: pk.facing, t0: up.t0 + 1.6, fadeIn: 0.5, hold: true });
  M.beat(up.t1, "back_up", victim);
  M.freezeShapeAt = tF + 0.6;
  M.end = up.t1 + 1.6;
  M.meta = { scorer: null, finish: f, offender: villain.id, victim: victim.id, ref: "ref", injury: true, physio: physio.id };
}

/** A VAR check on a goal: the goal and the celebration, the referee's hand to his ear, the wait, his run to the
 *  pitch-side monitor, the review, the decision (the screen signal), and both sides' reaction. The decision is the
 *  spec's (`decision: "goal" | "no_goal"`), else seeded. */
function varMoment(M) {
  const s = M.spec, r = M.r;
  goalMoment(M);
  const tg = M.beats.find((b) => b.kind === "goal").t;
  const ref = M.byId.ref, scorer = M.byId[M.meta.scorer];
  const decision = s.decision ?? (r() < 0.5 ? "no_goal" : "goal");
  const reason = s.reason ?? (s.finish === "penalty_checked" ? "Possible handball" : r.pick(["Possible offside", "Possible foul in the build-up", "Possible handball"]));
  const tV = tg + 3.2;
  const rp = M.posAtPlan(ref, tV);
  M.act(ref, { clip: "talk", root: rp, facing: ang(sub(V(CX, 0), rp)), t0: tV, fadeIn: 0.3, to: 1.6 });
  M.beat(tV, "var_check", ref, { reason });
  // everyone waits: hands on hips, talking, looking at the ref
  for (const m of M.men) {
    if (m.keeper || m.team === "ref" || m.team === "staff") continue;
    const p = M.posAtPlan(m, tV + 1);
    M.act(m, { clip: r.pick(["idle_relaxed", "idle_relaxed_m", "talk", "frustrated"]), root: p, facing: ang(sub(rp, p)), t0: tV + r.range(0.6, 1.6), fadeIn: 0.45, hold: true });
  }
  // the monitor on the touchline at halfway (the bench side), the run to it
  const mon = V(-1.4, 36.5) /* clear of the dugouts (y 40-65) and the tunnel canopy at halfway */, at = add(mon, V(1.1, 0));
  const tGo = tV + 1.7, tA = tGo + dist(rp, at) / 5.4 + 0.6;
  M.wayAt(ref, tGo, rp, 0.01);
  M.wayAt(ref, tA, at);
  const look = M.act(ref, { clip: "idle_relaxed", root: at, facing: ang(sub(mon, at)), t0: tA + 0.05, fadeIn: 0.3, hold: true });
  M.beat(tA, "var_review", ref);
  const tD = tA + 4.2;
  // the decision: the TV signal (both arms, the "point" clip), then a point to the centre spot or for a goal kick
  M.act(ref, { clip: "point", root: at, facing: decision === "goal" ? 0 : Math.PI / 2, t0: tD, fadeIn: 0.25 });
  M.beat(tD, "var_decision", ref, { decision, reason });
  void look;
  const winners = decision === "goal" ? "att" : "def";
  for (const m of M.men) {
    if (m.keeper || m.team === "ref" || m.team === "staff") continue;
    const p = M.posAtPlan(m, tD);
    const happy = m.team === winners;
    M.act(m, { clip: happy ? r.pick(["celebrate_pump", "celebrate_roar", "applause"]) : r.pick(["frustrated", "dejected"]), root: p, facing: ang(sub(at, p)) + r.range(-0.6, 0.6), t0: tD + r.range(0.3, 1.0), fadeIn: 0.3, hold: true });
  }
  void scorer;
  M.end = tD + 3.6;
  M.meta = { ...M.meta, var: { check: +tV.toFixed(3), review: +tA.toFixed(3), decision: +tD.toFixed(3), result: decision, reason, monitor: mon } };
  M.props = [...(M.props ?? []), { kind: "monitor", x: mon.x, y: mon.y, facing: 0 }];
}

/** The nearest two men can stand, hips apart, both playing "hug" face to face, with no part passing into the other
 *  by more than 3 cm at any time of the clip (RUL-3D-005). Measured once. */
let HUG = null;
function fitHug() {
  if (HUG) return HUG;
  const D = dur("hug");
  const h0 = jointsAt("hug", 0)[J.Hips];
  for (let d = 0.45; d < 1.4; d += 0.02) {
    let worst = 9;
    for (let t = 0; t <= D; t += 1 / 15) {
      const js = jointsAt("hug", t);
      const A = js.map((p) => { const w = toWorld([p[0] - h0[0], p[1] - h0[1]], Math.PI / 2); return [w.x, w.y, p[2]]; });
      const B = js.map((p) => { const w = toWorld([p[0] - h0[0], p[1] - h0[1]], -Math.PI / 2); return [w.x, w.y + d, p[2]]; });
      worst = Math.min(worst, pairGap(A, B).gap);
    }
    if (worst >= -0.03) { HUG = +d.toFixed(2); return HUG; }
  }
  return (HUG = 1.0);
}

/** The name on his back: the surname (the last word; "van Dijk", "De Bruyne" keep their particle), capitals. */
export function shirtName(name) {
  const w = String(name ?? "").trim().split(/\s+/);
  if (w.length < 2) return (w[0] ?? "").toUpperCase();
  const pre = w[w.length - 2].toLowerCase();
  const last = /^(van|von|de|da|di|del|der|le|la|dos|do)$/.test(pre) ? `${w[w.length - 2]} ${w[w.length - 1]}` : w[w.length - 1];
  return last.toUpperCase();
}

// ─────────────────────────────────────────────────────────────────────────────────────── entry ──
export function makeMoment(spec, o = {}) {
  clipdb();
  const M = new Moment(spec);
  M.t0 = 0;
  M.attLeftIsPlusX = true;
  M.hugDistance = o.hugDistance ?? fitHug();
  M.ballStart = V(CX + M.r.range(-12, 12), 55);
  const type = spec.type;
  if (type === "goal" && /^(spill|through_legs|fumble_cross)$/.test(spec.finish ?? "")) howlerMoment(M);
  else if (type === "goal") goalMoment(M);
  else if (type === "ownGoal") ownGoalMoment(M);
  else if (type === "red") redMoment(M);
  else if (type === "yellow") redMoment(M, { colour: "yellow" });
  else if (type === "injury") redMoment(M, { injury: true });
  else if (type === "var") varMoment(M);
  else if (type === "shootout") shootoutMoment(M);
  else chanceMoment(M);
  M.ball.sort((a, b) => a.t0 - b.t0);
  M.ballStart = M.ballAt(0);
  M.simulate();
  // the overlap check (RUL-3D-005): a man not in a clip who passes into another gets more room and we run it again
  M.overlaps = [];
  for (let round = 0; round < 10; round++) {
    const { pairs, ballHits } = checkTrack({ frames: M.frames(30), beats: M.beats });
    M.overlaps = pairs;
    M.ballHits = ballHits;
    let moved = false;
    // a reaction or celebration that would begin before he has got there waits for him (no skating into it)
    for (const m of M.men) for (const a of m.acts) {
      if (a.tc != null || a.card || !(a.startErr > 0.6) || a.t0 <= M.t0 + 0.05) continue;
      const d = Math.min(2.5, a.startErr / 5 + 0.15);
      for (const b of m.acts) if (b.t0 >= a.t0 - 1e-6) { b.t0 += d; b.t1 += d; if (b.lift) b.lift.at += d; }
      for (const w of m.way) if (w.t >= a.t0 - d - 0.05) w.t += d;
      M.end = Math.max(M.end, Math.min(M.end + 1, a.t1));
      a.startErr = 0;
      moved = true;
    }
    // a strike whose run-up starts where he cannot be: the run-up is cut shorter (the contact keeps its time and place)
    for (const m of M.men) for (const a of m.acts) {
      if (a.tc == null || !(a.startErr > 0.8) || a.t0 <= M.t0 + 0.05) continue;
      const k = Math.min(0.12, a.tc - 0.22 - a.t0);
      if (k <= 0.01) continue;
      a.from += k * a.rate; a.t0 += k; a.startErr = 0; moved = true;
    }
    for (const h of ballHits) {
      const m = M.byId[h.id], a = M.actAt(m, h.t);
      if (!a) { m.ballPad = Math.min(1.2, (m.ballPad ?? 0) + 0.25); moved = true; }
      else if (a.tc == null) {
        const bb = M.ballAt(h.t), me = M.posAtPlan(m, h.t);
        const d = mul(len(sub(me, bb)) > 1e-3 ? norm(sub(me, bb)) : V(1, 0), 0.25);
        for (const x of m.acts) if (x.t0 >= a.t0 - 1e-6) x.root = add(x.root, d);
        for (const w of m.way) if (w.t >= a.t0 - 0.5) { w.x += d.x; w.y += d.y; }
        moved = true;
      }
    }
    for (const p of pairs) {
      const ids = p.pair.split("|"), ms = ids.map((id) => M.byId[id]), as = ms.map((m) => M.actAt(m, p.at));
      ms.forEach((m, j) => { if (!as[j]) { m.pad = (m.pad ?? 0) + 0.12; moved = true; } });
      if (as[0] && as[1]) {
        // both in clips: the one not tied to the ball (a reaction, a celebration, a dive placed by hand) steps away,
        // with every clip of his that comes after it
        const free = [0, 1].filter((j) => as[j].tc == null && ms[j].id !== M.meta?.scorer);
        const j = free.length ? free[free.length - 1] : [0, 1].find((k) => as[k].tc == null);
        if (j == null) continue;
        const other = M.posAtPlan(ms[1 - j], p.at), me = M.posAtPlan(ms[j], p.at);
        const d = mul(len(sub(me, other)) > 1e-3 ? norm(sub(me, other)) : V(1, 0), 0.2);
        for (const a of ms[j].acts) if (a.t0 >= as[j].t0 - 1e-6) a.root = add(a.root, d);
        for (const w of ms[j].way) if (w.t >= as[j].t0 - 0.5) { w.x += d.x; w.y += d.y; }
        moved = true;
      }
    }
    if (!moved) break;
    M.simulate();
  }
  return M;
}

/** The track: what the page draws and the director films. */
export function trackOf(M, fps = 30) {
  const frames = M.frames(fps);
  const s = M.spec;
  return {
    id: s.id ?? `${s.type}-${s.finish}`, fps, tod: "night",
    extraClipsFile: `${CACHE}/extra-clips.glb`,
    kits: { att: M.kits.att, def: M.kits.def, gk: M.kits.gkDef },
    men: M.men.map((m) => ({ id: m.id, pid: m.pid, team: m.team, role: m.role, name: m.name, club: m.club, slot: m.label, keeper: !!m.keeper, kit: m.kit, look: m.look, ...(m.number ? { number: m.number, shirtName: shirtName(m.name) } : {}) })),
    props: M.props ?? [],
    meta: { id: s.id, type: s.type, finish: s.finish, buildUp: s.buildUp, att: s.att, def: s.def, attTeam: "att", goalY: 0, big: !s.small, keeper: M.keeperOf("def").id, ref: "ref", ...M.meta, notes: M.notes, overlaps: M.overlaps, ballHits: M.ballHits?.length ?? 0, missingLikeness: [...M.missingLook] },
    beats: M.beats.sort((a, b) => a.t - b.t),
    events: M.events.sort((a, b) => a.t - b.t),
    frames,
  };
}

// TRACK FORMAT
// { id, fps, tod, kits, men: [{ id, pid (the id the scene builds his head from), team: att|def|ref, role, name, club, slot,
//   keeper, kit, look: { skin, hair, head, hairCut } }],
//   meta: { scorer, keeper, ref, goalY: 0, finish, … }, beats: [{ t, kind, who, … }], events: [{ t, type, who, … }],
//   frames: [{ t, ball: { x, y, z, vx, vy, vz, inNet }, men: [{ id, team, role, x, y (his body), z (height of his root),
//     facing, clip, clipT, blend?: { clip, clipT, w } (the clip he is leaving, weight w), rx, ry, rz (his root),
//     mirror? (the clip played left-handed), card? }] }] }

/**
 * A moment of the simulated war (engine.mjs ev.moments[i], flavoured by moments.mjs) as a generator spec.
 * Sides as the engine writes them: a goal, a miss or a save: m.side is the side shooting; an own goal: m.side gains
 * it and m.name is the other side's defender; a red: m.side is the side of the man sent off. clubs: the engine's list
 * (clubs[id].key is the club name the data files use).
 */
export function specFromMoment(ev, m, clubs, o = {}) {
  const other = (s) => (s === "att" ? "def" : "att");
  const shooting = m.type === "red" ? other(m.side ?? "att") : (m.side ?? "att");
  const clubOf = (s) => clubs[s === "att" ? ev.att : ev.def]?.key ?? clubs[s === "att" ? ev.att : ev.def]?.name;
  const xiOf = (s) => (s === "att" ? ev.xiAtt : ev.xiDef);
  return {
    id: o.id ?? `t${ev.turn ?? 0}-${m.type}-${m.min ?? 0}`, seed: o.seed ?? `war|${ev.turn ?? 0}|${m.min ?? 0}`,
    att: clubOf(shooting), def: clubOf(other(shooting)), xiAtt: xiOf(shooting), xiDef: xiOf(other(shooting)),
    type: m.type, finish: m.finish, buildUp: m.buildUp, foot: m.foot === "head" ? undefined : m.foot, passes: m.passes,
    name: m.name, minute: m.min, small: !ev.bigGame, saved: m.saved,
  };
}
