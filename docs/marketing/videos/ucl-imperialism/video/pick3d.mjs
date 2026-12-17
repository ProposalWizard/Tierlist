// Pick the few 3D moments the animatic fills with REAL renders (practice war only), write their move specs.
// node pick3d.mjs <seed> <out-specs.json>
import fs from "fs";
import { practiceWar } from "./war.mjs";
import { buildPlan } from "./plan.mjs";
import { specFromMoment } from "../match3d/moves/generate.mjs";
const seed = +process.argv[2], out = process.argv[3];
const { run, clubs } = practiceWar(seed);
// variety: a long shot, a header, a save, a red card, a bicycle, the final's last goal (celebration)
const want = [["long_shot", m => m.type === "goal" && m.finish === "long_shot"], ["header", m => m.type === "goal" && m.finish === "header"],
  ["save", m => m.type === "save"], ["red", m => m.type === "red" && m.finish !== "second_yellow"], ["bicycle", m => m.type === "goal" && m.finish === "bicycle"]];
const shown = new Set(buildPlan(seed).segments.filter(x => x.kind === "slot3d").map(x => x.slot3d.key));   // only moments the video shows
const specs = [], used = new Set();
for (const [id, f] of want) {
  for (const ev of run.events.slice(1)) { const m = (ev.moments || []).find(x => f(x) && shown.has(`${ev.turn}|${x.type}|${x.min}|${x.name}`)); if (m && shown.has(`${ev.turn}|${m.type}|${m.min}|${m.name}`) ) { used.add(ev.turn);
    specs.push({ ...specFromMoment(ev, m, clubs, { id: `${id}-g${ev.turn}` }), game: ev.turn, slotKey: `${ev.turn}|${m.type}|${m.min}|${m.name}` }); break; } }
}
const fin = run.events.at(-1), lastGoal = fin.moments.filter(m => m.type === "goal" || m.type === "ownGoal").at(-1);
if (lastGoal) specs.push({ ...specFromMoment(fin, lastGoal, clubs, { id: `final-g${fin.turn}` }), game: fin.turn, slotKey: `${fin.turn}|${lastGoal.type}|${lastGoal.min}|${lastGoal.name}`, replay: true });
fs.writeFileSync(out, JSON.stringify(specs, null, 1));
for (const s of specs) console.log(s.id, s.type, s.finish, s.name, s.minute + "'", s.att, "v", s.def);
// the crowd: the HOME club's main colour, darkened (a white shirt made a grey-white crowd). Written into each track.
// node pick3d.mjs <seed> <specs.json> <tracks-dir>   (after match3d/moves/run.mjs made the tracks)
const tracksDir = process.argv[4];
if (tracksDir) {
  const dark = h => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.45).toString(16).padStart(2, "0")).join("");
  for (const s of specs) {
    const ev = run.events[s.game - 1], home = clubs[ev.homeLand ? ev.def : ev.def];   // the land belongs to the defender: their crowd
    const f = `${tracksDir}/${s.id}.json`; if (!fs.existsSync(f)) continue;
    const tr = JSON.parse(fs.readFileSync(f)); tr.crowd = dark(home.c1); fs.writeFileSync(f, JSON.stringify(tr));
    console.log("crowd", s.id, home.short, tr.crowd);
  }
}
