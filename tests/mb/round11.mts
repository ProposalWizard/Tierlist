/** Round 11 (Mikey's playtest, 29 Dec 2026): every place opens its own way, somebody is always about, and nothing sits where it cannot be seen or fairly met. npx tsx tests/mb/round11.mts */
import assert from "node:assert/strict"; import fs from "node:fs";
import { LEVELS, OLD } from "../../lib/mb/levels";
const NEW = LEVELS.slice(OLD); assert.equal(NEW.length, 64);
// 1. No two places start alike: the first 14 tiles of ground, planks and boxes are different everywhere, and so are the shape and what hangs over it.
const src = ["kitchen", "ember", "sands", "frost", "fair", "steam", "bake", "wyrm", "moments", "worlds", "isles", "shows", "peaks"].map((f) => fs.readFileSync(new URL(`../../lib/mb/${f}.ts`, import.meta.url), "utf8")).join("\n"), pairs = Array.from(src.matchAll(/open\(m, "(\w+)", "(\w+)"/g)).map((q) => `${q[1]} ${q[2]}`);
assert.equal(pairs.length, 64); assert.equal(new Set(pairs).size, 64, "two places with the same opening");
const face = NEW.map((lv) => lv.g.map((r) => Array.from(r).slice(8, 24).join("")).join("\n").trimEnd()); assert.equal(new Set(face).size, 64, "two places with the same first screen");
// 2. Somebody or something in the picture: never more than about a screen of nothing at all once a place has begun.
let sum = 0, at = 0;
for (const lv of NEW) { const H: [number, number][] = []; const put = (l: { x: number; w?: number; to?: number }[] | undefined) => { for (const q of l ?? []) H.push([Math.min(q.x, q.to ?? q.x), Math.max(q.x + (q.w ?? 3), q.to ?? 0)]); };
  put(lv.jets); put(lv.stamps); put(lv.rollers); put(lv.swings); put(lv.rushes); put(lv.winds); put(lv.tides); put(lv.lifts.map((l) => ({ x: l.x, w: l.n }))); put(lv.waters); put((lv.bumps ?? []).map((q) => ({ x: q.x - 1, w: 2 }))); if (lv.boss) H.push([lv.boss.a - 6, lv.boss.b + 4]);
  /* out over a drop, how high you are is how high your ride is */ const aboard = (x: number) => { for (const l of lv.lifts) for (let i = 1; i < (l.path?.length ?? 0); i++) { const [p, q] = [l.path![i - 1], l.path![i]]; if (x >= p[0] && x <= q[0]) return p[1] + ((q[1] - p[1]) * (x - p[0])) / Math.max(1, q[0] - p[0]); } };
  let calm = 0, last = 0; for (let x = 24; x < lv.goal.x - 10; x += 2) { let y = 0; while (y < lv.h && lv.g[y][x] !== " ") y++; if (y) last = y; else { let k = lv.h - 1; while (k > 0 && !"=qc".includes(lv.g[k][x])) k--; /* or on its boards */ y = aboard(x) ?? (k > 0 ? k + 1 : last); } const n = lv.foes.filter((f) => Math.max(f.a, f.b) > x - 10 && Math.min(f.a, f.b) < x + 16 && f.y > y - 9 && f.y < y + 13).length; sum += n; at++; calm = n || H.some(([a, b]) => b > x - 10 && a < x + 16) ? 0 : calm + 2; assert.ok(calm <= 18, `${lv.name}: nothing about near ${x}`); } }
assert.ok(sum / at > 1.4, `only ${(sum / at).toFixed(2)} creatures in the picture`);
// 3. Nobody stands on the start, and no two share a place to stand.
for (const lv of NEW) { assert.ok(!lv.foes.some((f) => Math.min(f.a, f.b) < 9), `${lv.name}: a creature on the start`); const seen = new Set<string>(); for (const f of lv.foes) { const k = [f.kind, f.a, f.b, f.y, f.phase].join(); assert.ok(!seen.has(k), `${lv.name}: two in one place ${k}`); seen.add(k); } }
console.log(`mb round11: ok · 64 openings · ${(sum / at).toFixed(2)} creatures in the picture`);
