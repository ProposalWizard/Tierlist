// Picks from what find.mts found and writes lib/footballchess/puzzles.ts:  node choose.mjs two.txt three.txt
import fs from "node:fs";
const load = (f) => { const at = new Map(); for (const l of fs.readFileSync(f, "utf8").split("\n").filter(Boolean)) { const q = JSON.parse(l); at.set(q.p, q); } return [...at.values()]; };
/** harder: more turns that look right, more men, a quiet or passing start */
const hard = (q) => Math.min(q.threat, 9) * 1 + q.n * 0.6 + { take: 0, run: 1.5, pass: 2.5 }[q.first] + (q.own ? 0 : -0.5) - (q.threat < 1 ? 3 : 0);
/** no two alike: men in nearly the same places */
const men = (p) => new Set(p.slice(0, -2).match(/.{3}/g)), like = (a, b) => { const x = men(a.p), y = men(b.p); let n = 0; for (const m of x) if (y.has(m)) n++; return n / Math.max(x.size, y.size) > 0.6; };
const thin = (l) => { const out = []; for (const q of l) if (!out.some((o) => like(o, q))) out.push(q); return out; };
const line = (q) => `${q.k}|${q.p}|${q.s.join(",")}`, two = thin(load(process.argv[2])).sort((a, b) => hard(a) - hard(b)), three = thin(load(process.argv[3])).sort((a, b) => hard(a) - hard(b));
const take = (l, n) => { const got = Array.from({ length: Math.min(n, l.length) }, (_, i) => l[Math.floor((i + 0.5) * (l.length / Math.min(n, l.length)))]); return [got, l.filter((q) => !got.includes(q))]; };
const [a, rest2] = take(two, 40), [b, rest3] = take(three, 20); let s = 5; const mix = (l) => l.map((q) => [(s = (s * 16807) % 2147483647), q]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
// a day: mostly two turns; every seventh is three, while they last
const d2 = mix(rest2), d3 = mix(rest3), days = []; for (let i = 0; d2.length; i++) days.push(i % 7 === 6 && d3.length ? d3.pop() : d2.pop());
fs.writeFileSync(new URL("../../lib/footballchess/puzzles.ts", import.meta.url), `/** Made by tools/footballchess (find.mts, choose.mjs). Each: turns to score | the men and the ball | the one first turn that does it. */\nexport const PACK: string[] = ${JSON.stringify([...a, ...b].map(line), null, 1)};\nexport const DAYS: string[] = ${JSON.stringify(days.map(line), null, 1)};\n`);
console.log(`book ${a.length} + ${b.length}; days ${days.length}; found ${two.length} and ${three.length} different`);
