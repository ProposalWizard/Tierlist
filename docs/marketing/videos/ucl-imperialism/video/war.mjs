// The PRACTICE war for the video plan (never the locked war). Same loading as style/build-scene.mjs.
// import { practiceWar } from "./war.mjs"; practiceWar(5001) -> { run, clubs, adj }
import fs from "fs"; import path from "path";
import { setup, runWar, dramaScore } from "../engine.mjs";
import { flavour } from "../moments.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const rd = f => JSON.parse(fs.readFileSync(path.join(here, "../data", f)));
const opt = f => { try { return rd(f); } catch { return {}; } };
export function practiceWar(seed) {
  if (seed < 5000) throw new Error("practice seeds are 5000+ (the locked war is never built here)");
  const squads = rd("squads.json"); try { Object.assign(squads, rd("extra_squads.json")); } catch {}
  const clubs = setup(squads, rd("managers.json"), opt("tactics.json"), opt("positions-patch.json"));
  const adj = rd("island-adj.json").adj;
  const run = flavour(runWar(clubs, adj, seed), clubs);
  return { run, clubs, adj, drama: dramaScore(run, clubs) };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  for (let s = +(process.argv[2] || 5001); s <= +(process.argv[3] || 5010); s++) {
    const { run, drama } = practiceWar(s);
    console.log("practice", s, "games", run.events.length, "drama", drama);
  }
}
