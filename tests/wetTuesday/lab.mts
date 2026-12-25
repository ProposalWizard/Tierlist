// The balance lab: npx tsx tests/wetTuesday/lab.mts [raids a box] [skill]. Computer players against the twenty clubs and random grounds.
import { CLUBS } from "../../lib/wetTuesday/clubs";
import { PLANS, playOut } from "../../lib/wetTuesday/bots";
import type { Ground, Man, Placed } from "../../lib/wetTuesday/sim";
const N = Number(process.argv[2] ?? 60), skill = Number(process.argv[3] ?? 0.75), names = Object.keys(PLANS) as (keyof typeof PLANS)[];
let total = 0; const t0 = Date.now(), why: Record<string, number> = {}, ev: Record<string, number> = {}; let nil = 0, three = 0, att = 0, shots = 0;
function box(g: Ground, p: keyof typeof PLANS, n: number, lv?: [number, number]) { let goals = 0; for (let i = 0; i < n; i++) { const seen = { t: -1 }; const { m } = playOut({ seed: i * 7919 + 13, ground: g, five: [], lv }, PLANS[p], i * 104729 + 7, skill, (q) => { if (q.tick === seen.t) return; seen.t = q.tick; for (const e of q.ev) { ev[e.e] = (ev[e.e] ?? 0) + 1; if (e.e === "lost") why[e.why] = (why[e.why] ?? 0) + 1; } }); goals += m.goals; total++; att += m.attacks; shots += m.shots; if (!m.goals) nil++; if (m.goals >= 3) three++; } return goals / n; }
console.log("ground".padEnd(24), names.map((n) => n.padStart(6)).join("")); const avg: Record<string, number> = {};
for (const c of CLUBS) { const row = names.map((p) => box(c.ground, p, N)); const top = Math.max(...row); names.forEach((p, i) => (avg[p] = (avg[p] ?? 0) + row[i] / CLUBS.length)); console.log(c.name.padEnd(24), row.map((v) => (v.toFixed(2) + (v > top - 0.05 ? "*" : " ")).padStart(6)).join("")); }
console.log("average".padEnd(24), names.map((p) => (avg[p].toFixed(2) + " ").padStart(6)).join(""));
let s = 5; const r = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
const five = names.slice(0, 5), wins: Record<string, number> = {}; let worst = 9, right = 0, wrong = 0, mean = 0; const R = Math.max(6, Math.round(N)); const M = Number(process.argv[4] ?? 40);
for (let i = 0; i < M; i++) {
  const put: Placed[] = [], men: Man[] = ["back", "stopper", "terrier", "shadow"], c = (n: number) => Math.floor(r() * n);
  for (let k = 0; k < 4; k++) put.push({ k: men[c(4)], c: [1, 3, 4, 6][k], r: 1 + c(6) });
  for (let k = 0; k < 2; k++) { const q = c(3); if (q === 0) put.push({ k: "mud", c: c(7), r: 2 + c(6) }); else if (q === 1 && !put.some((p) => p.k === "line")) put.push({ k: "line", c: 0, r: 3 + c(4) }); else if (!put.some((p) => p.k === "bus")) put.push({ k: "bus", c: c(6), r: 3 + c(4) }); }
  for (let k = 0; k < 2; k++) { const side = [-1, 8][c(2)], q = c(3); put.push(q === 0 ? { k: "home", ...(r() < 0.5 ? { c: 3, r: -1 } : { c: side, r: 2 + c(6) }) } : { k: q === 1 ? "dugout" : "boys", c: side, r: 2 + c(6) }); }
  const g: Ground = { gk: r() < 0.5 ? "stays" : "comes", put }, row = five.map((p) => box(g, p, R)), top = Math.max(...row); worst = Math.min(worst, top); right += top / M; wrong += Math.min(...row) / M; mean += row.reduce((a, b) => a + b, 0) / 5 / M; wins[five[row.indexOf(top)]] = (wins[five[row.indexOf(top)]] ?? 0) + 1;
}
if (M) console.log(`random grounds ${M}: toughest lets in ${worst.toFixed(2)} to its best answer | right five ${right.toFixed(2)} average ${mean.toFixed(2)} wrong ${wrong.toFixed(2)} | best way in`, wins);
console.log(`${total} raids in ${((Date.now() - t0) / 1000).toFixed(1)}s | attacks ${(att / total).toFixed(1)} shots ${(shots / total).toFixed(1)} | nil ${Math.round((nil / total) * 100)}% three ${Math.round((three / total) * 100)}%`);
const per = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / total).toFixed(2)}`).join("  "); console.log("lost:", per(why)); console.log("events:", per(ev));
