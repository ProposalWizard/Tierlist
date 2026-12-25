/**
 * Makes the yard's ball questions: thousands of kicks are played and only the fair ones kept.
 *   npx tsx tools/read-the-game/yard.mts        writes public/read-the-game/yard.json
 * THE RULE a kick must pass (asked for by Harry, 25 Dec 2026: "some of them are really bad"):
 *   safe      the same kick a hair harder, softer, higher or wider ends the same way
 *   seen      everything you must judge is on a 390-wide phone, between the strip and the buttons
 *   a reason  one line says why, from the same numbers
 *   a choice  each wrong answer is a place the ball really could have gone
 */
import fs from "node:fs";
import { at, copyKick, flight, steady, type Flight, type Ground, type World } from "../../lib/readTheGame/yard/ball";
import { bendFlight, bounceOf, crossing, endOf, GOAL_PROP, inView, kickOf, landFlight, spinMoved, trickEnd, trickFlight, trickWorld, whichFlights, type BendQ, type FlagQ, type LineQ, type SkillQ, type TackleQ, type BounceQ, type CamQ, type Hit, type LandQ, type PenQ, type TrickQ, type WhichQ, type YardQ } from "../../lib/readTheGame/yard/quiz";
import { worldOf, type Prop } from "../../lib/readTheGame/yard/props";

let seed = 20261225; const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = (a: number, b: number, d = 2) => +(a + (b - a) * rnd()).toFixed(d), pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)], gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const N = 40;
/** Turns and zooms the camera so these spots fill the free part of the picture. */
function fit(c: CamQ, pts: { x: number; y: number; z: number }[], room = 1.14, least = 18): CamQ {
  const ang = pts.map((p) => { const x = p.x - c.at[0], y = p.y - c.at[1], z = c.at[2] - p.z; return [x / z, y / z]; }), lo = [0, 1].map((i) => Math.min(...ang.map((a) => a[i]))), hi = [0, 1].map((i) => Math.max(...ang.map((a) => a[i]))), w = Math.max(hi[0] - lo[0], hi[1] - lo[1]) * room, far = 10, mid = [0, 1].map((i) => (lo[i] + hi[i]) / 2);
  return { at: c.at, look: [+(c.at[0] + mid[0] * far).toFixed(2), +(c.at[1] + mid[1] * far).toFixed(2), +(c.at[2] - far).toFixed(2)], fov: +Math.max(least, (Math.atan(w / 2) * 360) / Math.PI).toFixed(1) };
}

// ── trick shots ──
interface Set { place: TrickQ["place"]; ground: Ground; props: Prop[]; ball: [number, number, number]; hit: () => Hit; cam: CamQ; into: Prop["kind"][]; must: string[]; top: Record<string, number> }
const SETS: Record<string, () => Set> = {
  van: () => ({ place: "street", ground: "concrete", props: [{ kind: "van", x: R(-0.6, 0.6), z: -4, yaw: R(-14, 14, 0) }], ball: [R(-1.6, 1.6), 0.11, 4.4], hit: () => [R(10, 17), R(16, 34), R(-22, 22), R(-3, 3), R(-3, 6)], cam: { at: [0, 3.0, 9.6], look: [0, 0.9, -1.2], fov: 42 }, into: ["bin", "bin", "bin"], must: ["van"], top: {} }),
  wall: () => ({ place: "hall", ground: "wood", props: [{ kind: "wall", x: R(-0.8, 0.8), z: -4, yaw: R(-20, 20, 0), k: 2.6 }], ball: [R(-1.8, 1.8), 0.11, 4.2], hit: () => [R(9, 12.5), R(26, 46), R(-16, 16), R(-3, 3), R(-2, 5)], cam: { at: [0, 2.9, 9.4], look: [0, 0.9, -1.2], fov: 42 }, into: ["bin", "bucket", "bin"], must: ["wall"], top: {} }),
  hoop: () => ({ place: "street", ground: "concrete", props: [{ kind: "wall", x: R(-1, 1), z: -3.6, yaw: R(-10, 10, 0), k: 1.6 }], ball: [R(-1.4, 1.4), 0.11, 4.6], hit: () => [R(9, 13), R(48, 64), R(-14, 14), R(-2, 2), R(-2, 2)], cam: { at: [0, 2.6, 10.4], look: [0, 1.7, -1.5], fov: 44 }, into: ["hoop", "hoop", "bin"], must: [], top: {} }),
  beach: () => ({ place: "beach", ground: "sand", props: [{ kind: "plank", x: R(-0.9, 0.9), z: -1.6, y: 0.45, yaw: R(-16, 16, 0) }], ball: [R(-1.2, 1.2), 0.11, 5], hit: () => [R(9, 13), R(38, 60), R(-12, 12), R(-2, 2), R(-3, 3)], cam: { at: [0, 2.5, 9.8], look: [0, 1.1, -1.6], fov: 42 }, into: ["bucket", "bucket", "bucket"], must: ["plank"], top: {} }),
  skip: () => ({ place: "street", ground: "concrete", props: [{ kind: "van", x: R(-1.2, 1.2), z: -5.2, yaw: 0 }], ball: [R(-1.4, 1.4), 0.11, 4.8], hit: () => [R(9, 14), R(40, 58), R(-14, 14), R(-2, 2), R(-3, 3)], cam: { at: [0, 3.2, 10.4], look: [0, 1.1, -1.8], fov: 42 }, into: ["bin", "skip", "bin"], must: ["van"], top: {} }),
};
const LIP: Record<string, number> = { bin: 0.95, bucket: 0.52, hoop: 2.95, skip: 0.95 };
function trick(kind: string): TrickQ | null {
  const s = SETS[kind](), hit = s.hit(), base = worldOf(s.ground, s.props), kick = kickOf(s.ball, hit), f = flight(kick, base, 6), first = f.notes.find((n) => s.must.includes(n.what)); if (s.must.length && !first) return null;
  // where it comes down after its knock: that is where the right one stands
  const from = first ? first.t + 0.05 : 0.5, main = s.into[Math.floor(rnd() * s.into.length)], lip = LIP[main], c: number[] = []; for (let i = Math.ceil(from * 120); i < f.n - 1; i++) { const y = f.path[i * 3 + 1], y1 = f.path[i * 3 + 4]; if (y > lip && y1 <= lip) c.push(i); } if (!c.length) return null;
  const i = c[Math.min(c.length - 1, Math.floor(rnd() * 2))], p = { x: f.path[i * 3], z: f.path[i * 3 + 2] }, V = [0, 1, 2].map((o) => (f.path[i * 3 + 3 + o] - f.path[i * 3 + o]) * 120); if (Math.hypot(V[0], V[2]) > -V[1] * 0.95) return null;
  const spots = [{ kind: main, x: p.x, z: p.z }], ok = (q: { x: number; z: number }, k: string) => { const own = k === "skip" ? 1.7 : 0.5; if (!inView(s.cam, { x: q.x - own, y: 0, z: q.z }, 0.92) || !inView(s.cam, { x: q.x + own, y: LIP[k] + 0.35, z: q.z }, 0.92)) return false; if (Math.hypot(q.x - s.ball[0], q.z - s.ball[2]) < 2.2) return false; if (s.props.some((o) => !["goal", "plank"].includes(o.kind) && q.z < o.z + (k === "skip" ? 2.2 : 1.35))) return false; return s.props.every((o) => o.kind === "goal" || Math.hypot((q.x - o.x) / (o.kind === "van" ? 3.6 : o.kind === "plank" ? 1.9 : 2.8), (q.z - o.z) / 1.5) > 1 + (k === "skip" ? 0.6 : 0)); };
  if (!ok(p, main)) return null;
  // the wrong ones: beside it, short of it or past it, never touching the real path
  const rest = [...s.into]; rest.splice(rest.indexOf(main), 1);
  for (const k of rest) { let got = false; for (let n = 0; n < 60 && !got; n++) { const a = rnd() * 6.283, r = 1.0 + (k === "skip" || main === "skip" ? 1.5 : 0) + rnd() * 1.9, q = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; if (!ok(q, k) || spots.some((o) => gap(o, q) < (k === "skip" || o.kind === "skip" ? 2.5 : 1.15) || Math.abs((o.x - s.cam.at[0]) / (s.cam.at[2] - o.z) - (q.x - s.cam.at[0]) / (s.cam.at[2] - q.z)) * (s.cam.at[2] - q.z) < (k === "skip" || o.kind === "skip" ? 2.3 : 0.95))) continue; spots.push({ kind: k, x: q.x, z: q.z }); got = true; } if (!got) return null; }
  spots.sort((a, b) => a.x - b.x); const names = spots.map((_, j) => "ABC"[j]), stop = +(first ? Math.max(0.12, first.t - 0.1) : f.secs * 0.2).toFixed(3), q: TrickQ = { k: "trick", place: s.place, ground: s.ground, cam: s.cam, seed: Math.floor(rnd() * 99), props: [...s.props, ...spots.map((o, j): Prop => ({ kind: o.kind, x: +o.x.toFixed(2), z: +o.z.toFixed(2), name: names[j] }))], ball: s.ball, hit, stop: first ? stop : +(Math.min(0.7, stop)).toFixed(3), names };
  const g = trickFlight(q), ans = trickEnd(q, g); if (ans < 0 || q.props[s.props.length + ans].x !== +p.x.toFixed(2) || g.secs > 6) return null;
  if (Math.max(...Array.from({ length: g.n }, (_, j) => (inView(s.cam, at(g, j / 120), 1.15) ? 0 : 1)))) return null;
  q.cam = fit(q.cam, [...q.names.flatMap((n) => { const o = q.props.find((x) => x.name === n)!, w = o.kind === "skip" ? 1.75 : 0.5; return [{ x: o.x - w, y: 0, z: o.z }, { x: o.x + w, y: LIP[o.kind] + 0.5, z: o.z }]; }), at(g, q.stop), at(g, q.stop * 0.4), ...(first ? [first.p] : []), ...s.props.map((o) => ({ x: o.x, y: 1.2, z: o.z }))]);
  if (Array.from({ length: Math.ceil((g.inAt - q.stop) * 30) }, (_, j) => inView(q.cam, at(g, q.stop + j / 30), 1.12)).some((x) => !x)) return null;
  return steady(kickOf(q.ball, q.hit), trickWorld(q), (h) => trickEnd(q, h), 0.004) ? q : null;
}
// ── three shots, one goal ──
function which(): WhichQ | null {
  const ball: [number, number, number] = [R(-7, 7), 0.11, R(17, 23)], w = worldOf("grass", [GOAL_PROP]), aim = (Math.atan2(-ball[0], ball[2]) * 180) / Math.PI, one = (): { hit: Hit; f: Flight; end: string } => { const side = R(-9, 9, 1), hit: Hit = [R(20, 28), R(9, 24), +(aim + R(-13, 13)).toFixed(2), side, R(-8, 7, 1)]; const f = flight(kickOf(ball, hit), w, 5); return { hit, f, end: endOf(f) }; };
  const good: ReturnType<typeof one>[] = [], bad: ReturnType<typeof one>[] = [], close = (f: Flight) => { const p = crossing(f); return p ? Math.max(Math.abs(p.x) - 3.66, p.y - 2.44) : 9; };
  for (let i = 0; i < 260 && (good.length < 1 || bad.length < 2); i++) { const o = one(), c = close(o.f); if (o.end === "in") { const p = crossing(o.f)!; if (good.length < 1 && p.y > 0.35 && c > -1.1 && c < -0.22) good.push(o); } else if (bad.length < 2 && c > 0.2 && c < 2.2 && (o.end === "over" || o.end === "wide" || o.end === "bar") && !bad.some((b) => b.end === o.end && rnd() < 0.7)) bad.push(o); }
  if (good.length < 1 || bad.length < 2) return null; const all = shuffle([good[0], ...bad]), stop = +(0.36 * good[0].f.notes.reduce((m) => m, crossing(good[0].f)!.t)).toFixed(3), P = all.map((o) => at(o.f, stop)); for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y) < 0.75) return null;
  if (!all.every((o) => steady(kickOf(ball, o.hit), w, endOf, 0.004))) return null;
  // the hard bit: a straight look must not give it away
  const line = (o: ReturnType<typeof one>) => { const a = at(o.f, stop - 0.06), b = at(o.f, stop), k = b.z / Math.max(0.01, a.z - b.z); return Math.max(Math.abs(b.x + (b.x - a.x) * k) - 3.66, b.y + (b.y - a.y) * k - 2.44); }; const order = all.map(line); if (order.indexOf(Math.min(...order)) === all.indexOf(good[0]) && rnd() < 0.75) return null;
  const cam: CamQ = { at: [+(ball[0] * 1.32).toFixed(2), 2.5, +(ball[2] + 6.4).toFixed(2)], look: [+(ball[0] * 0.1).toFixed(2), 2.6, 0], fov: 32 }; Object.assign(cam, fit(cam, [{ x: -3.9, y: 0, z: 0 }, { x: 3.9, y: 2.7, z: 0 }, ...P.map((p) => ({ x: p.x, y: p.y + 0.8, z: p.z }))], 1.1, 12)); if (![[-3.66, 0, 0], [3.66, 0, 0], ...P.map((p) => [p.x, p.y, p.z])].every(([x, y, z]) => inView(cam, { x, y, z }, 0.93))) return null; return { k: "which", place: "stadium", ground: "grass", cam, seed: 0, ball, hits: all.map((o) => o.hit), stop };
}
// ── where does it land ──
function land(): LandQ | null {
  const ball: [number, number, number] = [R(-6, 6), 0.11, 40], q: LandQ = { k: "land", place: "stadium", ground: "grass", cam: { at: [0, 8, 54], look: [0, 0.9, 22], fov: 36 }, seed: Math.floor(rnd() * 99), ball, hit: [R(20, 28), R(24, 44), R(-13, 13), R(-9, 9, 1), R(-7, 8, 1)], stop: 0 }, f = landFlight(q); if (!f.land) return null; const p = f.land.p; if (p.z < 6 || p.z > 26 || Math.abs(p.x) > 8.5) return null; q.stop = +(f.land.t * R(0.5, 0.62)).toFixed(3);
  const m = spinMoved(q, f.land.t * 0.96, f); if (Math.hypot(m.side, m.up) < 0.9 && rnd() < 0.8) return null; for (let i = 0; i < f.land.t * 120; i += 4) if (!inView(q.cam, at(f, i / 120), 1.06)) return null; return inView(q.cam, p, 0.85) ? q : null;
}
// ── round or over the wall ──
function bend(): BendQ | null {
  const ball: [number, number, number] = [R(-9, 9), 0.11, R(18, 24)], d = Math.hypot(ball[0], ball[2]), ux = -ball[0] / d, uz = -ball[2] / d, near = ball[0] > 0 ? 1 : -1, c = { x: ball[0] + ux * 9.15, z: ball[2] + uz * 9.15 }, off = 0.7 * near, wall = [0, 1, 2, 3].map((i): [number, number] => [+(c.x - uz * (i - 1.5) * 0.58 + off * -uz).toFixed(2), +(c.z + ux * (i - 1.5) * 0.58 + off * ux).toFixed(2)]);
  const aim = (Math.atan2(-ball[0], ball[2]) * 180) / Math.PI, q: BendQ = { k: "bend", place: "stadium", ground: "grass", cam: { at: [+(ball[0] - ux * 7.6 - uz * 0.7).toFixed(2), 2.3, +(ball[2] - uz * 7.6 + ux * 0.7).toFixed(2)], look: [+(ball[0] * 0.12).toFixed(2), 1.6, 0], fov: 33 }, seed: Math.floor(rnd() * 99), ball, hit: [R(21, 27), R(13, 22), +(aim + R(-15, 15)).toFixed(2), R(-10, 10, 1), R(-7, 3, 1)], stop: 0, wall };
  const f = bendFlight(q); if (f.in !== "goal" || f.notes[0]?.t < (crossing(f)?.t ?? 0)) return null; const p = crossing(f)!; if (p.y < 0.4 || p.y > 2.2 || Math.abs(p.x) > 3.4) return null; const m = spinMoved(q, p.t, f); if (Math.abs(m.side) < 1.3 && m.up > -0.8) return null; const w = crossing(f, Math.min(...wall.map((x) => x[1]))); if (!w) return null; q.stop = +(w.t + 0.02).toFixed(3); const s = at(f, q.stop);
  q.cam = fit(q.cam, [{ x: -3.9, y: 0, z: 0 }, { x: 3.9, y: 2.9, z: 0 }, s, ...wall.map(([x, z]) => ({ x, y: 0, z })), at(f, q.stop * 0.5)], 1.08, 12);
  if (![[-3.66, 0, 0], [3.66, 2.6, 0], [s.x, s.y, s.z]].every(([x, y, z]) => inView(q.cam, { x, y, z }, 0.95))) return null; return steady(kickOf(ball, q.hit), worldOf("grass", [GOAL_PROP]), endOf, 0.003) ? q : null;
}
const fill = <T,>(n: number, make: (i: number) => T | null, name: string, most = 60000): T[] => { const out: T[] = []; let k = 0; for (; k < most && out.length < n; k++) { const q = make(out.length); if (q) out.push(q); } console.log(name.padEnd(8), out.length, "kept of", k); return out; };
const FLOORS: [Ground, BounceQ["place"]][] = [["grass", "stadium"], ["concrete", "street"], ["sand", "beach"], ["wood", "hall"], ["wet", "stadium"], ["mud", "stadium"], ["mat", "hall"]];
function bounce(i: number): BounceQ | null { const [ground, place] = FLOORS[i % 7], from = R(2.4, 6.4, 1), nth: 1 | 2 = i % 3 === 2 && !["sand", "mud"].includes(ground) ? 2 : 1, q: BounceQ = { k: "bounce", place, ground, from, nth, seed: i, cam: { at: [0, 1.9, 12.5], look: [0, 2.75, 0], fov: 34 } }; return bounceOf(q).top > 0.14 ? q : null; }
function pen(i: number): PenQ | null { const way = (["left", "right", "middle", "right", "left"] as const)[(i * 7 + Math.floor(rnd() * 5)) % 5], q: PenQ = { k: "pen", place: "stadium", ground: "grass", way, seed: i, hit: [R(21, 26), R(2, 9), way === "middle" ? R(-3, 3) : way === "left" ? R(-16.5, -12.5) : R(12.5, 16.5), 0, 0], cam: { at: [0, 2.7, -6.6], look: [0, 1.15, 1], fov: 46 } }, f = flight(kickOf([0, 0.11, 11], q.hit), worldOf("grass", [GOAL_PROP]), 3); return f.in === "goal" && !f.notes.some((n) => /bar|post/.test(n.what) && n.t < f.inAt) ? q : null; }

// ── people: skill moves, the tackle, the line, the flag (made up, and never said to be real) ──
const MOVE = ["stepover", "elastico", "feint", "croqueta", "cruyff", "dragback", "fakeshot", "roulette", "nutmeg"], LOOK: [SkillQ["place"], Ground][] = [["stadium", "grass"], ["street", "concrete"], ["hall", "wood"], ["stadium", "wet"]], FACE: CamQ = { at: [0, 1.62, 4.9], look: [0, 0.86, 0], fov: 33 }, SIDE: CamQ = { at: [3.4, 1.7, 5.2], look: [0, 0.76, 0.1], fov: 37 };
function skill(i: number): SkillQ { const [place, ground] = LOOK[(i * 3 + Math.floor(i / 9)) % 4]; return { k: "skill", place, ground, cam: FACE, seed: i, move: MOVE[(i * 4 + Math.floor(i / 9)) % 9], left: rnd() < 0.5 }; }
function name(i: number): SkillQ { const [place, ground] = LOOK[(i * 5 + 1) % 4], move = MOVE[(i * 5 + 2 + Math.floor(i / 9)) % 9], left = rnd() < 0.5; return { k: "name", place, ground, cam: { ...SIDE, at: [i % 2 ? 3.4 : -3.4, 1.7, 5.2] }, seed: i + 3, move, left, options: shuffle([move, ...shuffle(MOVE.filter((m) => m !== move)).slice(0, 3)]) }; }
function tackle(i: number): TackleQ | null { const taps = Array.from({ length: 6 }, () => R(0.55, 1.15)), big = 1 + Math.floor(rnd() * 5); taps[big] = R(1.75, 2.3); const two = 1 + Math.floor(rnd() * 5); if (Math.abs(two - big) > 1) taps[two] = R(1.25, 1.45); const [place, ground] = LOOK[i % 4]; return { k: "tackle", place, ground, cam: { at: [0, 1.7, 7.4], look: [0, 0.72, 0], fov: 31 }, seed: i, left: rnd() < 0.5, taps }; }
function line(i: number): LineQ { const hard = i / N, one = () => { const c = R(3, 16 - 8 * hard, 0) / 100; return rnd() < 0.5 ? c : -c; }; const over = [one(), one(), one()]; if (Math.sign(over[0]) === Math.sign(over[1]) && Math.sign(over[1]) === Math.sign(over[2])) over[1] = -over[1]; return { k: "line", place: "stadium", ground: i % 4 === 3 ? "wet" : "grass", cam: { at: [5.6, 2.1, 5.4], look: [0, 0.55, 0], fov: 20 }, seed: i, over, x: [0, 1, 2].map(() => R(1.6, 3.0) * (rnd() < 0.5 ? -1 : 1)), y: [0, 1, 2].map(() => pick([0.11, 0.11, R(0.3, 0.9)])) }; }
function flag(i: number): FlagQ { const hard = i / N, one = () => { const c = R(22, 95 - 50 * hard, 0) / 100; return rnd() < 0.5 ? c : -c; }; const past = [one(), one(), one()]; if (Math.sign(past[0]) === Math.sign(past[1]) && Math.sign(past[1]) === Math.sign(past[2])) past[2] = -past[2]; return { k: "flag", place: "stadium", ground: "grass", cam: { at: [0, 6.2, 36.5], look: [0, 0.4, 18.5], fov: 26 }, seed: i, past, pace: [0, 1, 2].map(() => R(5.2, 7.4)), side: [0, 1, 2].map(() => (rnd() < 0.5 ? -1 : 1)) }; }

const weave = <T,>(a: T[][]) => { const o: T[] = []; for (let i = 0; i < 99; i++) for (const l of a) if (l[i]) o.push(l[i]); return o; };
const kinds = Object.keys(SETS), out: Partial<Record<YardQ["k"], YardQ[]>> = {
  trick: weave(kinds.map((k) => fill(8, () => trick(k), `trick ${k}`, 15000))), which: fill(N, which, "which"), land: fill(N, land, "land"), bend: fill(N, bend, "bend"), bounce: fill(42, bounce, "bounce"), pen: fill(N, pen, "pen"), skill: fill(36, skill, "skill"), name: fill(36, name, "name"), tackle: fill(N, tackle, "tackle"), line: fill(N, line, "line"), flag: fill(N, flag, "flag"),
};
void copyKick; fs.writeFileSync("public/read-the-game/yard.json", JSON.stringify(out)); console.log(Math.round(fs.statSync("public/read-the-game/yard.json").size / 1024), "KB");
