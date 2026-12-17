// The test reel: every rendered moment (render-test.sh) into one mp4 with its name burnt in, and a contact sheet
// (four stills per moment: build-up, the strike, just after, the end).
//   node reel.mjs [ids...]  -> .recordings/ucl-imperialism/moves-test/reel.mp4, sheet.jpg
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const T = "/home/user/Tierlist/.recordings/ucl-imperialism";
// --out=<dir> (frames in <dir>/<id>/, the reel and sheet in <dir>), --tracks=<dir> (the moments' tracks)
const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const OUT = flag("out", `${T}/moves-test`), TRACKS = flag("tracks", `${T}/moves-cache/tracks`);
const NAMES = { "left-foot": "Left-foot finish", finesse: "Finesse curl", "long-shot": "Long shot (35 yd)", "diving-header": "Diving header",
  bicycle: "Bicycle kick", "own-goal": "Own goal (deflection)", "big-save": "Big save (fingertip over)", woodwork: "Off the post", "red-card": "Sliding tackle, red card",
  "bt-save-fingertip": "Save: fingertip over (GoPro, save cam)", "bt-save-low": "Save: low dive", "bt-var": "VAR check: no goal", "bt-injury": "Injury: physio on",
  "bt-yellow": "Late tackle: yellow (ref cam)", "bt-header": "Diving header (net see-through)", "bt-long": "Long shot (net cam, ball trail)", "bt-left": "Left foot (no teleport)",
  "bt-finesse": "Finesse (names on shirts)", "bt-red": "Red card (ref cam)" };
const pos = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const ids = pos.length ? pos : Object.keys(NAMES).filter((k) => !k.startsWith("bt-"));
const ff = (a) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...a], { stdio: "inherit" });
const FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";
const segs = [], stills = [];
fs.mkdirSync(`${OUT}/seg`, { recursive: true });
for (const id of ids) {
  const dir = `${OUT}/${id}`;
  if (!fs.existsSync(`${dir}/film.json`)) { console.log(`${id}: not filmed`); continue; }
  const film = JSON.parse(fs.readFileSync(`${dir}/film.json`, "utf8"));
  const n = film.segments.reduce((a, s) => a + s.frames, 0);
  const have = fs.readdirSync(dir).filter((f) => /^f\d+\.jpg$/.test(f)).length;
  if (have < n) { console.log(`${id}: ${have}/${n} frames, skipped`); continue; }
  const title = (NAMES[id] ?? id).replace(/:/g, "\\:").replace(/'/g, "");
  // segment boundaries: label each part (live / replay)
  let f0 = 0; const parts = [];
  for (const s of film.segments) { parts.push(`drawtext=fontfile=${FONT}:text='${s.kind === "live" ? "" : "REPLAY " + s.speed + "x"}':x=w-tw-24:y=24:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=8:enable='between(n,${f0},${f0 + s.frames - 1})'`); f0 += s.frames; }
  const vf = [`drawtext=fontfile=${FONT}:text='${title}':x=24:y=24:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=10`, ...parts.filter((p) => !p.includes("text=''")), "format=yuv420p"].join(",");
  const seg = `${OUT}/seg/${id}.mp4`;
  ff(["-framerate", "15", "-i", `${dir}/f%04d.jpg`, "-vf", vf, "-c:v", "libx264", "-crf", "22", "-preset", "medium", "-r", "15", seg]);
  segs.push(seg);
  // stills: from the live part, by the track's beats
  const tr = JSON.parse(fs.readFileSync(`${TRACKS}/${id}.json`, "utf8"));
  // segment frame ranges in the frame files
  let base = 0; const segAt = film.segments.map((sg) => { const r = { ...sg, base }; base += sg.frames; return r; });
  const idx = (sg, t) => sg.base + Math.max(0, Math.min(sg.frames - 1, Math.round(((t - sg.t0) / sg.speed) * 15)));
  const typeAt = (sg, i) => sg.shots.find((x) => i - sg.base >= x.f0 && i - sg.base < x.f1)?.type;
  const live = segAt[0], rep = segAt.find((x) => x.kind === "replay") ?? live;
  const key = tr.beats.find((b) => ["shot", "header", "contact", "foul"].includes(b.kind))?.t ?? 3;
  const after = tr.beats.find((b) => ["goal", "save", "miss", "card", "var_decision", "injury"].includes(b.kind) && b.t >= key)?.t ?? key + 1;
  const ok = (sg, i) => !["crowd", "keeperPov"].includes(typeAt(sg, i));
  const pickLive = (t) => { let i = idx(live, t); for (let k = 0; k < 40 && !ok(live, i) && i > live.base; k++) i--; return i; };
  const picks = [["build-up", pickLive(Math.max(0.5, key - 2.2))], ["strike (replay)", idx(rep, Math.max(rep.t0, Math.min(rep.t1, key)))], ["after", pickLive(after + 0.6)], ["end", pickLive(live.t1 - 0.3)]];
  for (const [lab, i] of picks) stills.push({ f: `${dir}/f${String(i).padStart(4, "0")}.jpg`, lab: `${NAMES[id] ?? id} - ${lab} (${typeAt(segAt.find((x) => i >= x.base && i < x.base + x.frames), i)})` });
}
fs.writeFileSync(`${OUT}/seg/list.txt`, segs.map((s) => `file '${s}'`).join("\n"));
ff(["-f", "concat", "-safe", "0", "-i", `${OUT}/seg/list.txt`, "-c", "copy", `${OUT}/reel.mp4`]);
// sheet: 4 per row, labelled
const lab = stills.map((s, i) => { const o = `${OUT}/seg/s${i}.jpg`; ff(["-i", s.f, "-vf", `scale=480:270,drawtext=fontfile=${FONT}:text='${s.lab.replace(/:/g, "\\:").replace(/'/g, "")}':x=8:y=8:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4`, o]); return o; });
const rows = Math.ceil(lab.length / 4);
ff([...lab.flatMap((f) => ["-i", f]), "-filter_complex", `${lab.map((_, i) => `[${i}]`).join("")}xstack=inputs=${lab.length}:layout=${lab.map((_, i) => `${(i % 4) * 480}_${Math.floor(i / 4) * 270}`).join("|")}:fill=black`, "-frames:v", "1", `${OUT}/sheet.jpg`]);
console.log(`reel ${segs.length} moments -> ${OUT}/reel.mp4, sheet ${rows} rows -> ${OUT}/sheet.jpg`);
