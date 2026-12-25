// PL Past & Present Imperialism: the war. The engine, the moment flavour and the 3D moves are the UCL war's
// (../ucl-imperialism/engine.mjs, moments.mjs, match3d/moves); only the 40 sides, the island and the rules differ.
//   loadWar() -> { clubs, adj }   runPL(seed) -> { run, clubs, adj, drama }
import fs from "fs"; import path from "path";
import { setup, runWar, dramaScore, RULES as UCL_RULES } from "../ucl-imperialism/engine.mjs";
import { flavour } from "../ucl-imperialism/moments.mjs";
import { ENGINE_CLUBS, SIDES } from "./data/clubs.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const rd = f => JSON.parse(fs.readFileSync(path.join(here, "data", f)));
// the same rules as UCL, with the transfer window at 20 sides (halfway of 40)
export const RULES = { ...UCL_RULES, windowAt: 20 };
export function loadWar() {
  const clubs = setup(rd("squads.json"), rd("managers.json"), rd("tactics.json"), {}, ENGINE_CLUBS);
  clubs.forEach((c, i) => Object.assign(c, { era: SIDES[i].era, clubKey: SIDES[i].club, clubShort: SIDES[i].clubShort }));
  // island borders (island/config.mjs + the shared builder), plus each club's Past-Present border wherever the
  // two lands only touch at a corner (one pair on this island): the derby must always be possible
  const adj = rd("island-adj.json").adj.map(a => a.slice());
  for (let i = 0; i < SIDES.length; i += 2) if (!adj[i].includes(i + 1)) { adj[i].push(i + 1); adj[i + 1].push(i); }
  return { clubs, adj };
}
// likeness.json is written side by side, but a stolen man plays for another side: he keeps his own foot, hair and skin there
// (until 25 Dec 2026 he lost all three the moment he was stolen). No name is in two sides, so one list of all men is exact.
export const everyMan = lk => Object.assign({}, ...Object.entries(lk).filter(([k]) => !k.startsWith("_")).map(([, men]) => men));
export function runPL(seed, likeness = null) {
  const { clubs, adj } = loadWar();
  const men = everyMan(likeness || rd("likeness.json")), lk = Object.fromEntries(clubs.map(c => [c.key, men]));
  const run = flavour(runWar(clubs, adj, seed, RULES), clubs, lk);
  return { run, clubs, adj, drama: dramaScore(run, clubs) };
}
