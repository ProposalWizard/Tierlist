/**
 * The sixteen story places, proved by searching real moves with every hazard running: each lantern from the one
 * before, the bell from the last one, and all three moon seeds from a lantern nearby. Small body, no suits.
 *   npx tsx tests/mb/worlds.mts            the list of jobs
 *   npx tsx tests/mb/worlds.mts 17 [18 …]  every job of those places (place numbers as in LEVELS, from 1)
 *   npx tsx tests/mb/worlds.mts 17:sly     the second bell, if it has one
 *   npx tsx tests/mb/worlds.mts 17:top     the TOP of the bell, from the last lantern, creatures and all
 *   npx tsx tests/mb/worlds.mts 17:leg0 17:seed2 …   FOES=1 with enemies · BIG=1 with the tall body · SECS=20 each
 */
import assert from "node:assert/strict";
import { LEVELS, OLD } from "../../lib/mb/levels"; import { BELL_TOP, World, type Input } from "../../lib/mb/sim";
const FOES = !!process.env.FOES, BIG = process.env.BIG ? 2 : 1, SECS = +(process.env.SECS ?? 20); let bad = 0;
const jobs = process.argv.slice(2).flatMap((a) => { const [n, j] = a.split(":"), lv = LEVELS[+n - 1]; return j ? [{ lv, j }] : [...Array.from({ length: lv.lamps.length + 1 }, (_, i) => ({ lv, j: "leg" + i })), ...(FOES ? [] : [0, 1, 2].map((i) => ({ lv, j: "seed" + i })))]; });
if (!jobs.length) { for (const lv of LEVELS.slice(OLD)) console.log(lv.id + 1, lv.name, `${lv.w} long, ${lv.lamps.length} lanterns, seeds ${lv.seeds.map((s) => `${s.x},${s.y}`).join(" ")}`); process.exit(0); }
const T: Input[] = [[1, 1, 1, 0, 0], [1, 0, 1, 0, 0], [-1, 1, 1, 0, 0], [-1, 0, 1, 0, 0], [0, 1, 0, 0, 0], [0, 0, 0, 0, 0], [1, 1, 0, 0, 0], [-1, 1, 0, 0, 0], [0, 0, 0, 1, 0], [1, 0, 1, 0, 1], [-1, 0, 1, 0, 1], [1, 0, 1, 1, 0], [-1, 0, 1, 1, 0]].map(([x, j, r, d, s]) => ({ x, jump: !!j, run: !!r, down: !!d, spin: !!s }));
for (const { lv, j } of jobs) {
  assert.equal(lv.seeds.length, 3, lv.name); for (const r of lv.g) assert.ok(r.length === lv.w && r.every((c) => typeof c === "string"), lv.name);
  const kind = j.slice(0, 3), n = kind === "sly" ? 0 : kind === "top" ? lv.lamps.length : +j.slice(-1), aim = kind === "sly" ? { x: lv.sly!.x, y: lv.sly!.y } : kind === "top" ? { x: lv.goal.x, y: lv.goal.y + BELL_TOP + 0.5 } : kind === "leg" ? lv.lamps[n] ?? lv.goal : { x: lv.seeds[n].x + 0.5, y: lv.seeds[n].y }, w = new World({ ...lv, foes: FOES || kind === "top" ? lv.foes : [], boss: undefined, g: lv.g.map((r) => r.map((c) => (c === "G" || c === "E" ? " " : c))) }, [0], 1), p = w.p[0];
  const from = kind === "sly" ? [lv.start, ...lv.lamps].sort((a, b) => Math.hypot(a.x - aim.x, a.y - aim.y) - Math.hypot(b.x - aim.x, b.y - aim.y)).slice(0, 1) : kind !== "see" ? [n ? lv.lamps[n - 1] : lv.start] : [lv.start, ...lv.lamps].sort((a, b) => Math.abs(a.x - aim.x) - Math.abs(b.x - aim.x)).filter((l, i) => !i || Math.abs(l.x - aim.x) < 75);
  /** What has to be set off on the way (never the great stones: they only open a store). */ const need = (lv.pulls ?? []).map((q, i) => ({ ...q, i })).filter((q) => q.look !== "stone" && kind === "leg" && q.x > Math.min(from[0].x, aim.x) - 2 && q.x < Math.max(from[0].x, aim.x) + 2), via = (pu: number[]) => need.find((q) => pu[q.i] < 0);
  type S = { p: typeof p; t: number; pots: string[]; cr: [string, number][]; st: ReturnType<typeof w.snap> }; interface Cell { x: number; d: number; y: number; q: S[]; v: number; seen: Set<string> } const cells = new Map<string, Cell>(), list: Cell[] = []; let near = 1e9, nx = 0, ny = 0, tries = 0, won = false;
  const put = (s: S) => { const X = Math.floor(s.p.x), Y = Math.floor(s.p.y), k = `${X},${Y},${s.st.pl.some((t) => s.t - t < 6) ? 1 : 0}${s.st.td.some((d) => s.t - d.t0 < 24) ? 2 : 0}${s.st.rl.some((d) => s.t - d.t0 < 12) ? 4 : 0}${s.st.pu.map((t) => (t >= 0 ? 1 : 0)).join("")}${s.st.ri.some((d) => s.t - d.t0 < 40) ? 8 : 0}${s.st.ru.some((d) => s.t - d.t0 < 40) ? 9 : 0}`; let c = cells.get(k); if (!c) { const g = via(s.st.pu); c = { x: X, y: Y, d: g ? 60 + Math.hypot(X - g.x - g.w / 2, Y - g.y) : Math.hypot(X - aim.x, Y - aim.y), q: [], v: 0, seen: new Set() }; cells.set(k, c); list.push(c); } const id = `${s.p.ground ? 1 : 0}${s.p.held ? 1 : 0}${Math.round(s.p.vx / 5)}${Math.round(s.p.vy / 8)}${Math.floor(s.t * 1.5) % 6}${s.pots.length}`; if (c.seen.has(id) && Math.random() > 0.03) return; c.seen.add(id); c.q.push(s); if (c.q.length > 14) c.q.splice(Math.floor(Math.random() * 13), 1); const d = Math.hypot(s.p.x - aim.x, s.p.y - aim.y); if (d < near) { near = d; nx = s.p.x; ny = s.p.y; } };
  for (const l of from) for (let i = 0; i < 6; i++) put({ p: { ...p, x: l.x, y: l.y, held: false, spinHeld: false, hearts: BIG }, t: 0.5 + i * 0.6, pots: [], cr: [], st: w.snap() });
  const end = Date.now() + SECS * 1000;
  while (!won && Date.now() < end) {
    let c = list[0], best = 1e9; const greedy = tries % 3 ? 0.9 : 0.05; for (let i = 0; i < 26; i++) { const o = list[Math.floor(Math.random() * list.length)], s = o.d * greedy + o.v * 0.7; if (o.q.length && s < best) { best = s; c = o; } } c.v++; tries++; let s = c.q[Math.floor(Math.random() * c.q.length)]; if (!s) continue;
    const roll = 3 + Math.floor(Math.random() * 5); let k = T[Math.floor(Math.random() * T.length)];
    for (let r = 0; r < roll && !won; r++) {
      Object.assign(p, s.p); w.t = s.t; w.marks.clear(); w.items.clear(); w.deadAt.clear(); w.lamp = -1; w.won = w.ring = 0; w.both = false; p.rang = 0; for (const m of s.pots) w.marks.add(m); w.crumbs = new Map(s.cr); w.put(s.st); w.sly = false; w.seeds = 0; const hp = p.hearts, len = [8, 12, 18, 26][Math.floor(Math.random() * 4)];
      for (let i = 0; i < len && !p.out; i++) w.step(() => k); w.fx.length = w.news.length = 0; won = kind === "sly" ? w.sly : kind === "top" ? p.rang === 3 : kind === "leg" ? (n < lv.lamps.length ? w.marks.has("l" + n) : !!w.ring) : !!(w.seeds & (1 << n)); if (p.out || p.hearts < hp || w.ring) break; p.power = ""; p.hearts = BIG; p.inv = 0; p.flown = false; s = { p: { ...p }, t: w.t, pots: Array.from(w.marks).filter((m) => m[0] === "p"), cr: Array.from(w.crumbs).filter(([, t]) => w.t - t < 5), st: w.snap() }; put(s); if (Math.random() < 0.6) k = T[Math.floor(Math.random() * T.length)];
    }
  }
  if (!won) bad++; console.log(`${won ? "ok " : "BAD"} ${lv.id + 1}:${j} ${lv.name} to ${aim.x},${aim.y}${won ? "" : ` · nearest ${nx.toFixed(1)},${ny.toFixed(1)}`} · ${tries} tries`);
}
process.exit(bad ? 1 : 0);
