// Stitch the filmed moments into one mp4 with their overlays, plus a contact sheet and one full-size still per goal.
//   node stitch.mjs <out-dir> [name]   (reads <out-dir>/goals.json, takes/, frames/<take>/f*.jpg, overlay/)
//   -> <out-dir>/<name>.mp4, <name>-sheet.jpg, still-gN.jpg
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
const [outArg, name = "stu-psv"] = process.argv.slice(2);
const out = path.resolve(outArg);
const game = JSON.parse(fs.readFileSync(`${out}/goals.json`, "utf8"));
const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args], { stdio: "inherit" });
const segs = [], stills = [];
fs.mkdirSync(`${out}/seg`, { recursive: true });
for (const g of game.goals.filter((x) => x.film)) {
  for (const w of ["main", "replay"]) {
    const tf = `${out}/takes/g${g.n}-${w}.json`, dir = `${out}/frames/g${g.n}-${w}`;
    if (!fs.existsSync(tf) || !fs.existsSync(dir)) continue;
    const tk = JSON.parse(fs.readFileSync(tf, "utf8"));
    const have = fs.readdirSync(dir).filter((f) => /^f\d+\.jpg$/.test(f)).length;
    if (have < tk.n) { console.log(`g${g.n}-${w}: only ${have}/${tk.n} frames, skipped`); continue; }
    const gi = Math.round(((tk.goalT - tk.t0) / tk.speed) * 30), n = tk.n, hold = w === "main" ? 0.7 : 0, dur = n / 30 + hold, gs = (gi / 30).toFixed(3);
    const ov = `${out}/overlay`;
    const seg = `${out}/seg/g${g.n}-${w}.mp4`;
    // main: bug before / after the goal, caption fades in just after it; replay: the after bug and the REPLAY tag
    const filter = w === "main"
      ? `[0]tpad=stop_mode=clone:stop_duration=${hold}[v];[v][1]overlay=enable='lt(t,${gs})'[a];[a][2]overlay=enable='gte(t,${gs})'[b];[3]format=rgba,fade=in:st=${(+gs + 0.15).toFixed(2)}:d=0.3:alpha=1[c];[b][c]overlay[d];[d]fade=in:d=0.2,fade=out:st=${(dur - 0.25).toFixed(2)}:d=0.25,format=yuv420p`
      : `[0][2]overlay[a];[a][4]overlay[d];[d]fade=in:d=0.2,fade=out:st=${(dur - 0.25).toFixed(2)}:d=0.25,format=yuv420p`;
    ff(["-framerate", "30", "-i", `${dir}/f%04d.jpg`, "-loop", "1", "-i", `${ov}/g${g.n}-bug0.png`, "-loop", "1", "-i", `${ov}/g${g.n}-bug1.png`, "-loop", "1", "-i", `${ov}/g${g.n}-cap.png`, "-loop", "1", "-i", `${ov}/replay.png`,
      "-filter_complex", filter, "-t", dur.toFixed(3), "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-r", "30", seg]);
    segs.push(seg);
    if (w === "main") {
      // the still: a frame just after the ball goes in, overlays on
      const si = Math.min(n - 1, gi + 30);
      ff(["-ss", (si / 30).toFixed(3), "-i", seg, "-frames:v", "1", "-q:v", "2", `${out}/still-g${g.n}.jpg`]);
      stills.push(`${out}/still-g${g.n}.jpg`);
    }
    console.log(`g${g.n}-${w}: ${dur.toFixed(2)} s`);
  }
}
fs.writeFileSync(`${out}/seg/list.txt`, segs.map((s) => `file '${s}'`).join("\n"));
ff(["-f", "concat", "-safe", "0", "-i", `${out}/seg/list.txt`, "-c", "copy", `${out}/${name}.mp4`]);
const total = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", `${out}/${name}.mp4`]).toString();
// contact sheet: 12 frames spread over the whole film, 4 x 3
ff(["-i", `${out}/${name}.mp4`, "-vf", `fps=12/${total.toFixed(2)},scale=480:-1,tile=4x3`, "-frames:v", "1", "-q:v", "3", `${out}/${name}-sheet.jpg`]);
console.log(`${out}/${name}.mp4  ${total.toFixed(1)} s  (${segs.length} shots)`);
