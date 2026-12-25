// When the ball crosses the line in every goal clip, so the score board changes then and not when the clip starts
// (24 Dec 2026). No 3D is drawn: the clip's move is worked out again from its job (the same generator batch3d.mjs
// used) and the ball is followed to the goal line. A clip whose kick no longer lands on the frame written down when it
// was filmed (the generator changed since) is marked: it gets the usual time instead, and is listed.
//   node goaltimes.mjs [--game=1,2]    (IMP_CFG as everywhere) -> <out>/3d/goals.json { clip id: { t, how } }, t = seconds into the clip
import fs from "fs"; import path from "path";
const CFG = process.env.IMP_CFG ? (await import(process.env.IMP_CFG)).default : {};
if (CFG.dataDir) { process.env.IMP_DATA = CFG.dataDir; process.env.IMP_KITS = path.join(CFG.dataDir, "kits.mjs"); }   // the same squads and kits its batch3d.mjs had, set before the generator loads
const { makeMoment, trackOf } = await import("../match3d/moves/generate.mjs"), { shotsFor } = await import("../match3d/director.mjs");
const D = path.join(CFG.out || "/home/user/Tierlist/.recordings/ucl-imperialism/video", "3d"), FPS = 30, FILE = path.join(D, "goals.json");
const games = process.argv.find(a => a.startsWith("--game="))?.slice(7).split(",").map(Number);
const jobs = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(D, "jobs.json"), "utf8")).map(j => [j.id, j]));
const done = fs.readdirSync(path.join(D, "clips3d")).filter(f => /^done.*\.jsonl$/.test(f)).map(f => fs.readFileSync(path.join(D, "clips3d", f), "utf8")).join("\n").split("\n").filter(Boolean).map(l => JSON.parse(l));
const out = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
const later = [];   // kick to line, over the clips that check out: the usual time for the ones that do not
for (const c of done) {
  const j = jobs[c.id]; if (!j || !["goal", "ownGoal"].includes(j.spec.type) || c.part !== 0 || (games && !games.includes(+c.id.match(/^g(\d+)/)[1]))) continue;
  const w = c.windows[0]; let g = null, why = "";
  try {
    const tr = trackOf(makeMoment(j.spec), FPS), shot = tr.beats.filter(b => ["shot", "header"].includes(b.kind)).sort((a, b) => a.t - b.t)[0] || tr.beats.find(b => b.kind === "contact");
    // the clip is cut from the director's film (he trims the build-up), so frames are counted in that film, as batch3d.mjs does
    const F = shotsFor(tr, { fps: FPS, seed: w.seed }).segments.find(s => s.name === "live").frames, at = t => { const i = F.findIndex(f => f.t >= t); return i < 0 ? F.length - 1 : i; };
    const k = at(shot.t), beat = tr.beats.find(b => b.kind === "goal");
    if (Math.abs(k - w.strike) > 1) why = `kick moved ${k - w.strike} frames`;
    else if (!beat) why = "no goal beat";
    else { const i = at(beat.t); g = (i - w.from) / FPS;
      if (process.argv.includes("--debug")) console.log(c.id, "kick", w.strike - w.from, "line", i - w.from, "of", w.to - w.from);
      later.push(g - (w.strike - w.from) / FPS); }
  } catch (e) { why = String(e.message).slice(0, 80); }
  out[c.id] = g != null ? { t: +g.toFixed(3), how: "track" } : { t: null, how: why, strike: (w.strike - w.from) / FPS };
}
const mid = later.sort((a, b) => a - b)[later.length >> 1] ?? 0.6;
for (const k in out) if (out[k].t == null) out[k].t = +(out[k].strike + mid).toFixed(3);
fs.writeFileSync(FILE, JSON.stringify(out, null, 1));
const bad = Object.entries(out).filter(([, v]) => v.how !== "track");
console.log(`${Object.keys(out).length} goal clips, ${Object.keys(out).length - bad.length} from the ball, ${bad.length} at the usual ${mid.toFixed(2)} s after the kick`); bad.slice(0, 12).forEach(([k, v]) => console.log("  ", k, v.how));
