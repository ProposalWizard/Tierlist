/**
 * THE CAMERA, CHECKED. Runs the game's own camera (components/toss/rig.ts) with nothing drawn, over every
 * kick of every level and, where there is a second kick, over many places the first can leave the ball.
 *   npx tsx tools/toss/camera.mts [level or world …] [--v] [--n=12]
 * It counts the pictures in which the ball has left the frame or is behind something, the camera is inside
 * something or turns too fast, anything you need is out of focus; whether you can aim from where it stops; and how long you wait.
 */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { leg, legFrom, legsOf } from "../../lib/toss/legs";
import { play } from "../../lib/toss/play";
import { BALL_R, Sim } from "../../lib/toss/sim";
import type { Kick, Level } from "../../lib/toss/types";
import { inPicture, Sight } from "../../lib/toss/view";
import { LEVELS } from "../../lib/toss/worlds";
import { carriedBall, type Kicked, Rig, smooth, softAt } from "../../components/toss/rig";
import { landings, look } from "./views.mts";

type V = { x: number; y: number; z: number };
const DT = 1 / 30, WINS = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8")) as Record<string, ({ kick: Kick; wait: number } | null)[]>;
export interface Seen { id: string; what: string; frames: number; out: number; hid: number; /** longest time behind something, seconds */ hidRun: number; wall: number; /** fastest turn, degrees a second */ fast: number; soft: number; wait: number; why: string[] }
/** Write a kick down the way the game does. */
export function record(l: Level, k: Kick, wait: number): { f: Kicked; sim: Sim; seat: V } {
  const pts: V[] = []; let seat: V = { x: 0, y: 0, z: 0 }; const s = new Sim(l); for (let i = 0; i < wait; i++) s.step(); seat = { ...s.ridden().d }; s.kick(k); pts.push({ ...s.ball.p }); for (let i = 1, tail = 0; i < 4000 && tail < 48; i++) { s.step(); if (s.phase === "over") tail++; if (i % 2 === 0) pts.push({ ...s.ball.p }); }
  const inn = s.events.find((e) => e.e === "in"), end = (pts.length - 1) / 60, at = (t: number) => { const x = Math.min(pts.length - 1, Math.max(0, t * 60)), i = Math.floor(x), a = pts[i], b = pts[Math.min(pts.length - 1, i + 1)], q = x - i; return { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, z: a.z + (b.z - a.z) * q }; };
  return { f: { at, over: true, inAt: inn?.t ?? -1, end, closest: inn?.t ?? 0, near: false }, sim: s, seat };
}
/** Play it through the camera: aim, kick, and on to the next kick if there is one. */
export function watch(L: Level, k: number, l: Level, kick: Kick, wait: number, what: string, frame?: (at: V, look: V, fov: number, ball: V, t: number) => void): { seen: Seen; next: Level | null; sim: Sim } {
  const rig = new Rig(), { f, sim, seat } = record(l, kick, wait), S0 = new Sim(l), seen: Seen = { id: l.id, what, frames: 0, out: 0, hid: 0, hidRun: 0, wall: 0, fast: 0, soft: 0, wait: 0, why: [] }, eyes = new Sight(l, sim.toys), last = k === legsOf(L) - 1; let was: { y: number; p: number } | null = null, run = 0, clock = 0;
  rig.lay(l, S0); const m = sim.toy(l.target)!.mouth(), but = [l.target, ...(l.on ? [l.on] : [])];
  const see = (s: { at: V; look: V; fov: number }, b: V, needs = true, walk = false) => {
    seen.frames++; clock += DT; const q = inPicture(s, b); if (q.d < 0 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) seen.out++; if (needs && !eyes.clear(s.at, b, but)) { seen.hid++; run += DT; seen.hidRun = Math.max(seen.hidRun, run); } else run = 0; if (!eyes.open(s.at as V, 0.02)) seen.wall++;
    const dx = s.look.x - s.at.x, dy = s.look.y - s.at.y, dz = s.look.z - s.at.z, h = Math.hypot(dx, dz), now = { y: Math.atan2(dx, -dz), p: Math.atan2(dy, h) }; if (was) { const dy_ = Math.abs(((now.y - was.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.cos(now.p), v = (Math.hypot(dy_, now.p - was.p) / DT) * (180 / Math.PI); seen.fast = Math.max(seen.fast, v); } was = now;
    if (needs && rig.needs) { const sharp = rig.focus({ ...(s as never as Parameters<Rig["focus"]>[0]) }, b).sharp; for (const p of [b, ...(m ? [m.p] : [])]) if (softAt(sharp, s.at, p) > 0.02) seen.soft++; } frame?.(s.at, s.look, s.fov, b, clock); void walk;
  };
  const start = { x: l.ball[0] + seat.x, y: l.ball[1] + BALL_R + seat.y, z: l.ball[2] + seat.z }; for (let i = 0; i < 8; i++) see(rig.aiming(DT, i / 8, seat, start), start);
  const stop = f.inAt < 0 ? f.closest + 0.6 : last ? f.inAt + 0.62 : f.end - 0.4; let next: Level | null = null, t = 0, rate = 1; const ride = sim.ride ? sim.ridden() : null; void ride;
  for (; t < stop; t += DT * rate) {
    const left = f.end - 0.4 - t; if (!last && f.inAt >= 0) { rate = t > f.inAt + 0.6 ? Math.min(7, Math.max(1, (f.end - 1 - f.inAt) / 1.4)) : 1; if (!next && t > f.inAt + 0.3 && !sim.lost) { next = legFrom(L, k + 1, sim); const rest = { x: next.ball[0], y: next.ball[1] + BALL_R, z: next.ball[2] }, e = f.at(f.end), t0 = t, L_ = Math.min(1.7, left), pace = Math.max(1, left / Math.max(0.1, L_)); if (Math.hypot(e.x - rest.x, e.y - rest.y, e.z - rest.z) < 0.6) rig.onward(next, sim, { ball: (x) => f.at(Math.min(f.end, t0 + x * pace)), rest, left: L_, via: L.then![k].via }); } }
    const s = 0.5 * (1 - Math.exp(-t / 0.5)), c = { x: seat.x + 0 * s, y: seat.y, z: seat.z }; see(rig.following(DT, { play: t, f, carry: c, rides: !!sim.ride, mouth: m && m.p, rolls: !!l.rolls, won: false }), f.at(t), !last || f.inAt < 0 || t < f.inAt); if (f.inAt >= 0 && t > f.inAt) seen.wait += DT;
  }
  if (next) { const from = f.at(t), S = new Sim(next), rest = { x: next.ball[0], y: next.ball[1] + BALL_R, z: next.ball[2] }; if (!rig.arrive(next, S)) rig.onward(next, S, { ball: carriedBall(from, rest), rest, left: L.then![k].secs ?? 1.2, via: L.then![k].via }); const long = rig.trip ? rig.trip.secs - rig.trip.t : 1, t1 = clock, hop = () => { const e = smooth(Math.min(1, ((clock - t1) / long) * 1.25)); return { x: from.x + (rest.x - from.x) * e, y: from.y + (rest.y - from.y) * e, z: from.z + (rest.z - from.z) * e }; }; for (let i = 0; i < 200 && rig.trip; i++) { const b = hop(); see(rig.aiming(DT, undefined, { x: 0, y: 0, z: 0 }, b), b); seen.wait += DT; } const j = look(next); if (!j.ok) seen.why.push(...j.why); }
  return { seen, next, sim };
}
const poor = (s: Seen) => s.out > 1 || s.hidRun > 0.55 || s.wall > 1 || s.fast > 190 || s.soft > 0 || s.why.length > 0 || (s.next !== undefined && s.wait > 4.6);
declare module "./views.mts" {}
interface Seen { next?: number }
export function survey(L: Level, n: number, secs: number): Seen[] {
  const out: Seen[] = [], seen = new Set<string>(), one = (l: Level, k: number, from: string) => { let got: ReturnType<typeof watch> | null = null; (WINS[leg(L, k).id] ?? []).forEach((w, i) => { if (!w) return; const key = `${k}${from}${w.kick.power}${w.kick.yaw}`; if (seen.has(key)) return; seen.add(key); const r = watch(L, k, l, w.kick, w.wait, `${from}star ${i + 1}`); if (r.next) r.seen.next = 1; out.push(r.seen); got ??= r; }); return got as ReturnType<typeof watch> | null; };
  const a = one(leg(L, 0), 0, ""); if (legsOf(L) > 1) { if (a?.next) one(a.next, 1, "then "); for (const { kick, wait } of landings(L, n, secs)) { const r = watch(L, 0, leg(L, 0), kick, wait, `landing`); if (r.sim.lost) continue; r.seen.next = 1; if (r.next) r.seen.what = `lands ${r.next.ball.map((x) => x.toFixed(1)).join(",")}`; out.push(r.seen); } }
  return out;
}
if (!isMainThread && workerData?.camera) { const rows = survey(LEVELS.find((l) => l.id === workerData.camera)!, workerData.n, 12); parentPort!.postMessage(rows.map((r) => ({ ...r, poor: poor(r) }))); }
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), ids = args.filter((x) => !x.startsWith("--")), v = args.includes("--v"), n = Number(args.find((x) => x.startsWith("--n="))?.slice(4) ?? 14), todo = LEVELS.filter((l) => !l.dash).filter((l) => !ids.length || ids.includes(l.id) || ids.includes(l.set)).map((l) => l.id), lines = new Map<string, string[]>(), order = [...todo]; let bad = 0, all = 0;
  await Promise.all([0, 1, 2].map(async () => { for (let id = todo.shift(); id; id = todo.shift()) await new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { camera: id, n } }); w.on("error", no); w.on("exit", () => ok()); w.on("message", (rows: (Seen & { poor: boolean })[]) => { all += rows.length; lines.set(id!, rows.filter((r) => { if (r.poor) bad++; return r.poor || v; }).map((r) => `${r.poor ? "x" : " "} ${r.id.padEnd(6)} ${r.what.padEnd(26)} out ${r.out} hidden ${r.hidRun.toFixed(2)}s wall ${r.wall} turn ${r.fast.toFixed(0)}°/s soft ${r.soft}${r.next ? ` wait ${r.wait.toFixed(1)}s` : ""} ${r.why.join(", ")}`)); }); }); }));
  for (const id of order) for (const x of lines.get(id) ?? []) console.log(x); console.log(`${all} kicks watched, ${bad} poor`); process.exit(bad ? 1 : 0);
}
