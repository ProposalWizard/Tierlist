// Run the PL war 1,000 times, score each for drama (the UCL scorer), lock the best seed BLIND.
//   node pick.mjs [n=1000]          spread only (no result shown)
//   node pick.mjs 1000 --lock       writes SPOILER-locked/locked-run.json (git-ignored) + locked-seed.txt
// Never print the locked run. Harry records blind.
import fs from "fs"; import path from "path";
import { loadWar, RULES } from "./war.mjs";
import { runWar, dramaScore, strengthOf } from "../ucl-imperialism/engine.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const N = +(process.argv[2] || 1000), lock = process.argv.includes("--lock");
const { clubs, adj } = loadWar();
const runs = [];
for (let s = 1; s <= N; s++) { const r = runWar(clubs, adj, s, RULES); runs.push({ seed: s, score: dramaScore(r, clubs), champ: clubs[r.champion], n: r.events.length,
  derbies: r.events.filter(e => clubs[e.att].clubKey === clubs[e.def].clubKey).length }); }
runs.sort((a, b) => b.score - a.score);
const pastWins = runs.filter(r => r.champ.era === "past").length;
console.log("games per war: avg", (runs.reduce((a, r) => a + r.n, 0) / N).toFixed(1), "| derbies per war: avg", (runs.reduce((a, r) => a + r.derbies, 0) / N).toFixed(2));
console.log(`a Past side wins ${(100 * pastWins / N).toFixed(0)}% of wars, a Present side ${(100 - 100 * pastWins / N).toFixed(0)}%`);
console.log("drama: top", runs[0].score, "median", runs[N >> 1].score);
if (lock) {
  const { runPL } = await import("./war.mjs");
  const best = runPL(runs[0].seed);
  fs.mkdirSync(path.join(here, "SPOILER-locked"), { recursive: true });
  fs.writeFileSync(path.join(here, "SPOILER-locked/locked-run.json"), JSON.stringify({ ...best.run, clubs: best.clubs.map(({ squad, ...c }) => c), adj, drama: runs[0].score }, null, 1));
  fs.writeFileSync(path.join(here, "locked-seed.txt"), `${runs[0].seed}\nlocked ${new Date().toISOString().slice(0, 10)} on the PL island (40 sides), rules: ${JSON.stringify(RULES)}\nDo not run this seed if you are Harry: it is the result.\n`);
  console.log("locked (seed in locked-seed.txt; the war is in SPOILER-locked/, never shown)");
} else {
  const sp = {}; runs.forEach(r => sp[r.champ.short] = (sp[r.champ.short] || 0) + 1);
  console.log("winners spread:", Object.entries(sp).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x.join(" ")).join(", "));
}
