// After a crash or a restart of the machine: throw away what was only half written, so the next run makes it again.
//   node mend.mjs <3d folder> [parts folder]      prints counts only (a clip's name would give a locked war away)
// 3D: a clip counts only if it plays, has its line in done.jsonl and is as long as that line says; a line without its clip goes too.
// Parts: every part must open and have a length; locks go (run.sh starts one worker, so at this point nobody holds one).
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const [D3, PARTS] = process.argv.slice(2), C = path.join(D3, "clips3d"), F = path.join(C, "done.jsonl");
const frames = f => { try { return +execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", f], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || 0; } catch { return 0; } };
if (fs.existsSync(C)) {
  const raw = fs.existsSync(F) ? fs.readFileSync(F, "utf8").split("\n").filter(x => x.trim()) : [], line = {}; let torn = 0;
  for (const l of raw) try { const j = JSON.parse(l); line[j.id] = j; } catch { torn++; }
  const mp4 = fs.readdirSync(C).filter(f => f.endsWith(".mp4")); let gone = 0;
  for (const f of mp4) { const j = line[f.slice(0, -4)]; if (f.endsWith(".part.mp4") || !j || Math.abs(frames(path.join(C, f)) - j.frames) > 1) { fs.rmSync(path.join(C, f)); gone++; } }
  const keep = Object.values(line).filter(j => fs.existsSync(path.join(C, j.id + ".mp4")));
  if (keep.length !== raw.length) { fs.writeFileSync(F + ".new", keep.map(j => JSON.stringify(j) + "\n").join("")); fs.renameSync(F + ".new", F); }
  console.log(`3D: ${keep.length} good clips, ${gone} half-made ones removed, ${torn} torn lines`);
}
if (PARTS && fs.existsSync(PARTS)) {
  let ok = 0, gone = 0; for (const f of fs.readdirSync(PARTS)) { const p = path.join(PARTS, f); if (f.endsWith(".lock")) fs.rmSync(p); else if (/^s\d+\.mp4$/.test(f)) { if (frames(p) > 0) ok++; else { fs.rmSync(p); gone++; } } }
  console.log(`parts: ${ok} good, ${gone} half-made ones removed`);
}
