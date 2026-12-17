// Proof that the VAR / injury / yellow incidents change no result (17 Dec 2026).
// node incidents-proof.mjs > before.txt ; (change moments.mjs) ; node incidents-proof.mjs > after.txt ; diff
// Hashes each war's results (every game's clubs, score, pens, scorers, lands, rebellions, window, champion) and every
// moment the engine made, with its old flavour (finish, foot, build-up). New incident moments are left out on purpose.
// The locked war prints ONE hash only: its seed and results are never printed, and this file never shows them.
import fs from "fs"; import path from "path"; import crypto from "crypto";
import { setup, runWar } from "../engine.mjs";
import { flavour } from "../moments.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const rd = f => JSON.parse(fs.readFileSync(path.join(here, "../data", f)));
const opt = f => { try { return rd(f); } catch { return {}; } };
const NEW = new Set(["var_check", "injury", "yellow_bad_tackle"]);
function warHash(seed) {
  const squads = rd("squads.json"); try { Object.assign(squads, rd("extra_squads.json")); } catch {}
  const clubs = setup(squads, rd("managers.json"), opt("tactics.json"), opt("positions-patch.json"));
  const run = flavour(runWar(clubs, rd("island-adj.json").adj, seed), clubs);
  const res = run.events.map(e => ({ att: e.att, def: e.def, winner: e.winner, loser: e.loser, score: e.score, pens: e.pens, scorers: e.scorers,
    lands: e.landsTaken, reb: e.rebellion, win: e.window, wild: e.wildcard,
    moments: (e.moments || []).filter(m => !NEW.has(m.type)).map(({ type, min, name, side, finish, foot, buildUp, passes, by, funny, score }) => ({ type, min, name, side, finish, foot, buildUp, passes, by, funny, score })) }));
  return crypto.createHash("sha256").update(JSON.stringify({ res, champion: run.champion })).digest("hex").slice(0, 16);
}
const seeds = [1, ...Array.from({ length: 50 }, (_, i) => 5001 + i)];
for (const s of seeds) console.log(s, warHash(s));
const lockedFile = path.join(here, "../locked-seed.txt");
if (fs.existsSync(lockedFile)) {
  const m = String(fs.readFileSync(lockedFile)).match(/\d+/);
  console.log("locked", m ? warHash(+m[0]) : "no seed found");
}
