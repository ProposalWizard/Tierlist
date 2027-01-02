/**
 * HANGS THE STARS. For every level (or every kick of a longer one) it kicks a few thousand balls, keeps the ones that go in,
 * and looks for two places in the air where
 *   - one good kick goes through both and in, about as often as this level should be hard (GOAL),
 *   - the plain shot (the easiest way in) misses at least one of them, and so do most lucky ones,
 *   - you can see them from where you stand, clear of the ball, the target and each other.
 * It likes the kick that did the level's old trick in words (off the swing, off the lid), so the trick IS the way through.
 *
 *   npx tsx tools/toss/hang.mts                 every level that has no stars in the air yet
 *   npx tsx tools/toss/hang.mts g03 p07         these again      (a place's name does all of it)
 *   npx tsx tools/toss/hang.mts all
 * Then  npx tsx tools/toss/robot.mts --write    proves it, and saves the winning kicks.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
process.env.TOSS_WORDS = "1"; // the levels as they are written, with their old words
const { LEVELS, WORLDS, worldOf } = await import("../../lib/toss/worlds"), { leg, legFrom, legsOf } = await import("../../lib/toss/legs"), { moves, play } = await import("../../lib/toss/play"), { pull } = await import("../../lib/toss/aim"), { STEP } = await import("../../lib/toss/sim"), { eyesOf, inPicture, Sight } = await import("../../lib/toss/view"), { Judge } = await import("../../lib/toss/stars");
const { touch } = await import("../../lib/toss/shapes");
import type { Hung } from "../../lib/toss/hang";
import type { Kick, Level } from "../../lib/toss/types";
type V = { x: number; y: number; z: number };
const TALL = 844, FILE = new URL("../../lib/toss/hang.json", import.meta.url), OLD = new URL("./wins.json", import.meta.url), HERE = fileURLToPath(import.meta.url);
const R0 = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
interface Shot { px: number; py: number; w: number; in: boolean; old: boolean[]; path: Float32Array }
const dist = (p: Float32Array, q: V) => { let m = 1e9; for (let i = 0; i + 5 < p.length; i += 3) { const dx = p[i + 3] - p[i], dy = p[i + 4] - p[i + 1], dz = p[i + 5] - p[i + 2], L = dx * dx + dy * dy + dz * dz || 1e-9, k = Math.min(1, Math.max(0, ((q.x - p[i]) * dx + (q.y - p[i + 1]) * dy + (q.z - p[i + 2]) * dz) / L)), d = (p[i] + dx * k - q.x) ** 2 + (p[i + 1] + dy * k - q.y) ** 2 + (p[i + 2] + dz * k - q.z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
const near = (p: Float32Array, q: V) => { let m = 1e9, at = 0; for (let i = 0; i < p.length; i += 3) { const d = (p[i] - q.x) ** 2 + (p[i + 1] - q.y) ** 2 + (p[i + 2] - q.z) ** 2; if (d < m) { m = d; at = i; } } return { x: p[at], y: p[at + 1], z: p[at + 2] }; };

interface Found { at: V[]; r: number[]; steady: number; lucky: number; plain: boolean; old: boolean; seen: number; kick: Kick; wait: number; score: number; safe: number }
/** Two (or `want` 1: one) stars for one kick. */
function search(l: Level, want: 1 | 2, goal: number, wins: ({ kick: Kick; wait: number } | null)[], N: number): Found | null {
  const R = R0(l.id.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 99)), gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), live = moves(l), early = Math.ceil(0.5 / STEP);
  const kick = (px: number, py: number, w: number, raw?: Kick): Shot | null => { const k = raw ?? pull(l, px / TALL, py / TALL); if (!k) return null; const P: number[] = []; let n = 0, over = false; const r = play(l, k, w, (s) => { if (over) return; if (n++ % 4 === 0) P.push(s.ball.p.x, s.ball.p.y, s.ball.p.z); if (s.events.some((e) => e.e === "in")) { P.push(s.ball.p.x, s.ball.p.y, s.ball.p.z); over = true; } }, true); return { px, py, w, in: r.in, old: [...r.stars], path: new Float32Array(P) }; };
  const cloud: Shot[] = [], ins: Shot[] = [], add = (s: Shot | null) => { if (s) { cloud.push(s); if (s.in) ins.push(s); } return s; };
  for (let i = 0; i < N; i++) { const len = (0.12 + 0.88 * R()) * 0.235 * TALL, a = (R() - 0.5) * 1.7; add(kick(Math.sin(a) * len, Math.cos(a) * len, live ? early + Math.floor(R() * 900) : 0)); }
  const lucky = ins.length; for (let i = 0; i < N * 0.6 && ins.length; i++) { const b = ins[Math.floor(R() * Math.min(ins.length, lucky || 1))]; add(kick(b.px + gauss() * 9, b.py + gauss() * 9, live ? Math.max(early, b.w + Math.round(gauss() * 20)) : 0)); }
  const near_ = (a: Shot, b: Shot) => Math.hypot(a.px - b.px, a.py - b.py) + Math.abs(a.w - b.w) * 0.5;
  const known = wins.filter(Boolean).map((w) => kick(0, 0, w!.wait, w!.kick)!).filter((s) => s.in); if (!ins.length && !known.length) return null;
  // the saved kicks, back on the glass
  const { unpull } = AIM; known.forEach((s, i) => { const u = unpull(l, wins.filter(Boolean)[i]!.kick); s.px = u.dx * TALL; s.py = u.dy * TALL; });
  // the plain shot: the middle of the biggest patch of kicks that go in
  const some = ins.slice(0, 500), plain = [...some, ...known].map((a) => ({ a, c: some.filter((b) => near_(a, b) < 12).length })).sort((x, y) => y.c - x.c).slice(0, 1).map((x) => x.a)[0];
  // kicks worth teaching: the old trick first, then others spread over everything that goes in
  const tricks: Shot[] = [...known.filter((s) => s.old.every(Boolean)).slice(0, 2)], pool = [...ins].sort((a, b) => b.old.filter(Boolean).length - a.old.filter(Boolean).length); for (const s of pool) { if (tricks.length >= 12) break; if (tricks.every((t) => near_(t, s) > 14)) tricks.push(s); }
  const eyes = eyesOf(l.cam), sight = new Sight(l), T = sight.toys.find((t) => t.id === l.target)!, m = T.mouth()!.p, tm = inPicture(eyes, m), tb = inPicture(eyes, { x: m.x, y: m.y - 0.22, z: m.z }), ball = inPicture(eyes, { x: l.ball[0], y: l.ball[1] + 0.11, z: l.ball[2] });
  /** Half inside something, cloth and nets too. */
  const buried = (q: V, r: number) => !sight.open(q, r) || sight.toys.some((t) => t.parts.some((c) => touch(c, q, r)));
  const size = (q: V) => { const d = Math.hypot(q.x - eyes.at.x, q.y - eyes.at.y, q.z - eyes.at.z), t = Math.tan((eyes.fov * Math.PI) / 360); return Math.min(4, Math.max(0.34, d * t * 0.11)); };
  // how safe the plain shot is: no star asks for a steadier foot than that
  let safe = 0; for (let i = 0; i < 24; i++) if (kick(plain.px + gauss() * 3, plain.py + gauss() * 3, live ? Math.max(early, plain.w + Math.round(gauss() * 8)) : 0)?.in) safe++; safe /= 24; goal = Math.min(goal, safe * 0.92);
  let best: Found | null = null;
  for (const t of tricks) {
    const around: Shot[] = [t]; for (let i = 0; i < 34; i++) { const s = kick(t.px + gauss() * 3, t.py + gauss() * 3, live ? Math.max(early, t.w + Math.round(gauss() * 8)) : 0); if (s) around.push(s); } const go = around.filter((s) => s.in); if (go.length < around.length * 0.15) continue;
    // places along its way, and a little to the side the plain shot does not go
    const P = t.path, len: number[] = [0]; for (let i = 3; i < P.length; i += 3) len.push(len[len.length - 1] + Math.hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2], P[i + 2] - P[i - 1])); const L = len[len.length - 1], spots: { q: V; f: number; r: number; d: number; hit: boolean[]; bad: number; at: { x: number; y: number }; seen: boolean; plain: boolean; luck: boolean[] }[] = [], sample = ins.slice(0, 260);
    for (let f = 0.14; f < 0.93; f += 0.06) { let i = len.findIndex((x) => x >= f * L) * 3; if (i < 0) continue; const c = { x: P[i], y: P[i + 1], z: P[i + 2] }; for (const side of [0, 0.55]) {
      const dia = size(c), r = dia * 0.62 + 0.1; let q = c; if (side) { const o = near(plain.path, c), d = Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z); if (d < 0.02) continue; q = { x: c.x + ((c.x - o.x) / d) * r * side, y: c.y + ((c.y - o.y) / d) * r * side, z: c.z + ((c.z - o.z) / d) * r * side }; }
      if (Math.hypot(q.x - m.x, q.y - m.y, q.z - m.z) < dia * 0.55 || !sight.open(q, Math.min(0.12, dia * 0.3))) continue; const at = inPicture(eyes, q), h = dia / 2 / (Math.tan((eyes.fov * Math.PI) / 360) * Math.max(0.1, at.d)), seen = at.d > 0.5 && Math.abs(at.x) < 0.9 && at.y > -0.9 && at.y < 0.74 && sight.clear(eyes.at, q, [l.target]);
      const gapT = Math.min(...[tm, tb].map((w) => Math.hypot((at.x - w.x) * 0.46, at.y - w.y))) / h, gapB = Math.hypot((at.x - ball.x) * 0.46, at.y - ball.y) / h; spots.push({ q, f, r, d: dia, at, seen, bad: (seen ? 0 : 0.7) + Math.max(0, 1.7 - gapT) * 0.6 + Math.max(0, 2 - gapB) * 0.3 + (side ? 0.03 : 0) + (at.y > 0.62 && at.x < 0.3 ? 0.5 : 0) /* under the words */ + (buried(q, dia * 0.36) ? 0.7 : 0), hit: around.map((s) => s.in && dist(s.path, q) < r), plain: dist(plain.path, q) < r, luck: sample.map((s) => dist(s.path, q) < r) }); } }
    const put = (a: (typeof spots)[0], b: (typeof spots)[0] | null) => { const n = around.length, steady = around.reduce((s, _, i) => s + (a.hit[i] && (!b || b.hit[i]) ? 1 : 0), 0) / n, luck = sample.length ? sample.reduce((s, _, i) => s + (a.luck[i] && (!b || b.luck[i]) ? 1 : 0), 0) / sample.length : 0, both = a.plain && (!b || b.plain), old = t.old.every(Boolean), h = Math.max(a.d, b?.d ?? 0), apart = b ? Math.hypot(a.q.x - b.q.x, a.q.y - b.q.y, a.q.z - b.q.z) / h : 9, apartSeen = b ? Math.hypot((a.at.x - b.at.x) * 0.46, a.at.y - b.at.y) / 0.11 : 9; if (apart < 1.1 || !a.hit[0] || (b && !b.hit[0])) return;
      const score = -(steady < goal ? 2.6 : 0.9) * Math.abs(steady - goal) - (both ? 1.6 : 0) - Math.max(0, luck - 0.45) * 1.2 + (old ? 0.34 : t.old[1] || t.old[2] ? 0.16 : 0) - a.bad - (b?.bad ?? 0) - Math.max(0, 1.5 - apartSeen) * 0.4 + Math.min(0.12, apartSeen * 0.02); if (!best || score > best.score) best = { at: b ? [a.q, b.q] : [a.q], r: b ? [a.r, b.r] : [a.r], steady, lucky: luck, plain: both, old, seen: (a.seen ? 1 : 0) + (b ? (b.seen ? 1 : 0) : 1), kick: pull(l, t.px / TALL, t.py / TALL) ?? wins.find(Boolean)!.kick, wait: t.w, score, safe }; };
    if (want === 1) for (const a of spots) put(a, null); else for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) put(spots[i], spots[j]);
  }
  return best;
}
const AIM = await import("../../lib/toss/aim"); void Judge;
/** How often one steady thumb should take all three, by place and how far into it you are. */
const GOAL: Record<string, [number, number]> = { garden: [0.92, 0.62], playground: [0.72, 0.5], street: [0.62, 0.42], rooftops: [0.56, 0.38], stadium: [0.52, 0.34], dam: [0.5, 0.32], moon: [0.5, 0.3] };

if (!isMainThread) {
  const L = LEVELS.find((l) => l.id === workerData.id)!, W = JSON.parse(readFileSync(OLD, "utf8")) as Record<string, ({ kick: Kick; wait: number } | null)[]>, w = WORLDS[worldOf(L)].levels, at = w.indexOf(L) / Math.max(1, w.length - 1), [a, b] = GOAL[L.set] ?? [0.5, 0.35], goal = a + (b - a) * at, n = legsOf(L), N = workerData.n as number, out: Hung[] = [], say: string[] = [], r2 = (x: number) => Math.round(x * 1000) / 1000;
  const note = (k: number, f: Found) => { f.at.forEach((q, i) => out.push([k, r2(q.x), r2(q.y), r2(q.z), r2(f.r[i])])); say.push(`kick ${k + 1}: steady ${Math.round(f.steady * 100)}% (goal ${Math.round(goal * 100)}), plain shot in ${Math.round(f.safe * 100)}%, lucky ${Math.round(f.lucky * 100)}%${f.plain ? ", PLAIN SHOT TAKES THEM" : ""}${f.old ? ", the old trick" : ""}${f.seen < 2 ? `, ${2 - f.seen} NOT SEEN` : ""}`); };
  const one = W[leg(L, 0).id] ?? [], split = n > 1 && !L.then![0].free; // where the second kick starts from is anybody's guess: both stars belong to the first
  const f = search(leg(L, 0), split ? 1 : 2, split ? Math.sqrt(goal) : goal, one, N); if (f) note(0, f);
  if (f && split) { const from = play(leg(L, 0), f.kick, f.wait), g = search(legFrom(L, 1, from.sim), 1, Math.sqrt(goal), W[leg(L, 1).id] ?? [], N); if (g) note(1, g); }
  parentPort!.postMessage({ id: L.id, name: L.name, out: out.length === 2 ? out : null, say: say.join("; ") });
} else {
  const args = process.argv.slice(2), ids = args.filter((a) => !a.startsWith("--")), num = (k: string, d: number) => Number(args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d), had = (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {}) as Record<string, Hung[]>, list = LEVELS.filter((l) => !l.clock && (ids.length ? ids.includes("all") || ids.includes(l.id) || ids.includes(l.set) : !had[l.id])), queue = [...list]; let bad = 0;
  const mine = new Set<string>(), save = () => { /* only what this run has hung: another run may have written in the meantime */ const now = JSON.parse(readFileSync(FILE, "utf8")) as typeof had; for (const id of Array.from(mine)) now[id] = had[id]; writeFileSync(FILE, `{\n${LEVELS.filter((l) => now[l.id]).map((l) => `"${l.id}": ${JSON.stringify(now[l.id])}`).join(",\n")}\n}\n`); };
  await Promise.all(Array.from({ length: num("jobs", 2) }, async () => { for (let l = queue.shift(); l; l = queue.shift()) { const t0 = Date.now(), m = await new Promise<{ id: string; name: string; out: Hung[] | null; say: string }>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { id: l!.id, n: num("n", 900) } }); w.once("message", ok); w.once("error", no); }); console.log(m.id, m.name, "-", m.out ? m.say : `NOTHING FOUND ${m.say}`, `${Math.round((Date.now() - t0) / 1000)}s`); if (m.out) { had[m.id] = m.out; mine.add(m.id); save(); } else bad++; } }));
  process.exit(bad ? 1 : 0);
}
