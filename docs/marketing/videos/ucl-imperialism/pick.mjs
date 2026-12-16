// Run the war N times, score each for drama, lock the best seed.
// Usage: node pick.mjs <d3 path> <n> [out]
import fs from "fs"; import path from "path"; import { pathToFileURL } from "url";
import { setup, neighbours, runWar, dramaScore, makeProjection, strengthOf } from "./engine.mjs";
const [d3p, N = "1000", out = ""] = process.argv.slice(2);
const d3 = await import(pathToFileURL(d3p).href);
const here = path.dirname(new URL(import.meta.url).pathname);
const squads = JSON.parse(fs.readFileSync(path.join(here, "data/squads.json")));
const mgrPath = new URL("./data/managers.json", import.meta.url);
const managers = fs.existsSync(mgrPath) ? JSON.parse(fs.readFileSync(mgrPath)) : {};
const tacPath = new URL("./data/tactics.json", import.meta.url);
const tactics = fs.existsSync(tacPath) ? JSON.parse(fs.readFileSync(tacPath)) : {};
const posPatch = fs.existsSync(here + "/data/positions-patch.json") ? JSON.parse(fs.readFileSync(here + "/data/positions-patch.json")) : {};
const clubs = setup(squads, managers, tactics, posPatch);
const proj = makeProjection(d3);
const pts = clubs.map(c => proj([c.lon, c.lat]));
const adj = neighbours(pts, d3.Delaunay);
const runs = [];
for (let s = 1; s <= +N; s++) { const r = runWar(clubs, adj, s); runs.push({ seed: s, score: dramaScore(r, clubs), champ: clubs[r.champion].short, n: r.events.length }); }
runs.sort((a, b) => b.score - a.score);
const champs = {}; runs.forEach(r => champs[r.champ] = (champs[r.champ] || 0) + 1);
console.log("strength (best XI):", clubs.map(c => [c.short, strengthOf(c.squad, c.formation).toFixed(1)]).sort((a,b)=>b[1]-a[1]).map(x=>x.join(" ")).join(", "));
console.log("matches per run: avg", (runs.reduce((a,r)=>a+r.n,0)/runs.length).toFixed(1));
console.log("drama score: top", runs[0].score, "median", runs[runs.length>>1].score);
if (out) { const best = runWar(clubs, adj, runs[0].seed); fs.writeFileSync(out, JSON.stringify({ ...best, clubs: clubs.map(({squad,...c})=>c), adj, pts, drama: runs[0].score }, null, 1)); console.log("locked seed written (spoiler file)"); }
else console.log("winners spread:", Object.entries(champs).sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>x.join(" ")).join(", "));
