// The animatic: the whole video on the PRACTICE war, every screen drawn with the agreed style code,
// 3D moments as labelled slot cards except a few filled with real renders (match3d/moves).
//   node animatic.mjs stills [seed=5001]     draw every still (skips ones on disk)
//   node animatic.mjs encode [seed=5001]     one small mp4 per segment, then the whole film
// Output: .recordings/ucl-imperialism/video/ (git-ignored: never put images or mp4s in git).
import fs from "fs"; import path from "path"; import { execFileSync } from "child_process"; import { createRequire } from "module";
import { buildPlan } from "./plan.mjs";
const require = createRequire("/home/user/Tierlist/package.json");
const here = path.dirname(new URL(import.meta.url).pathname);
const REC = "/home/user/Tierlist/.recordings";
// Another war (PL Past & Present): IMP_CFG = a module whose default export says where things are and what the screens
// say (pl-past-present-imperialism/video/config.mjs). Unset, everything is the UCL war as before.
const CFG = process.env.IMP_CFG ? (await import(process.env.IMP_CFG)).default : {};
const TAG = CFG.tag ?? "PRACTICE WAR — NOT THE REAL RESULT";
const tagText = () => TAG ? `,drawtext=fontfile=${FONT}:text='${TAG}':fontsize=15:fontcolor=white:box=1:boxcolor=0xaa1428@0.85:boxborderw=6:x=(w-text_w)/2:y=h-26` : "";
const OUT = CFG.out || path.join(REC, "ucl-imperialism/video"), ST = path.join(OUT, "stills"), SEGS = path.join(OUT, "segs");
const FONT = path.join(REC, "fonts/Poppins-ExtraBold.ttf");
const [mode = "stills", seedArg = "5001"] = process.argv.slice(2);
const plan = buildPlan(+seedArg); CFG.patchPlan?.(plan); const { segments, snaps, boots, run, clubs } = plan;
const ev = g => run.events[g - 1], short = i => clubs[i].short;
const specs = fs.existsSync(path.join(OUT, "3d/specs.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "3d/specs.json"))) : [];
const realBy = Object.fromEntries(specs.map(s => [s.slotKey, s]));

// ---- each segment -> a list of [still, seconds]; each still has its draw data
const jobs = new Map();
const still = (name0, d) => { const name = name0.normalize("NFD").replace(/[^A-Za-z0-9-]+/g, "_"); if (!jobs.has(name)) jobs.set(name, d); return name; };
function shotsOf(s) {
  const g = s.game, e = g ? ev(g) : null, sn = g ? snaps[g - 1] : null, cam = !!g;
  const T = s.dur;
  switch (s.kind) {
    case "cold": {   // no teaser (17 Dec): Harry's premise line over the island; pairs of big clubs light up in turn (the push is in final mode)
      const id = k => clubs.findIndex(c => c.key === k), pairs = (CFG.hookPairs || [["Real Madrid", "Bayern"], ["Liverpool", "PSG"], ["Barcelona", "Inter"], ["Man City", "Arsenal"], ["Atlético", "Dortmund"]]).map(p => p.map(id)).filter(p => p.every(i => i >= 0));
      return pairs.map(([a, b]) => [still(`hook-${a}-${b}`, { scr: "board", mode: "plain", snap: { ...snaps[0], att: a, def: b } }), T / pairs.length]);
    }
    case "title": return [[still("title", { scr: "text", head: CFG.title || "CHAMPIONS LEAGUE IMPERIALISM", headSize: CFG.titleSize || 92, body: CFG.titleBody || "36 clubs · one island · one survives" }), T]];
    case "rule": return [[still("rule-" + s.head, { scr: "text", head: s.head, headSize: 100, body: s.body, note: "voice-over: you, recorded before" }), T]];
    case "call": return [[still(`call-${s.id}`, { scr: "call", prompt: s.prompt, cut: s.cut, snap: g && s.tag !== "winner" ? sn : null }), T]];
    case "react": return [[still(`call-${s.id}`, { scr: "call", react: true, prompt: s.prompt, cut: s.cut }), T]];
    case "wild": return [[still(`wild-${g}`, { scr: "text", bg: "stad", head: "WILDCARD", body: `${short(e.att)} were knocked out. One match to win their home city back from ${short(e.def)}.`, badges: [e.att, e.def] }), T]];
    case "wheel": {   // a smooth spin that eases out (ease-out cubic), 2.5 turns, then lands; one still per ~1/15 s of spin
      const spin = T * 0.6, N = Math.max(8, Math.min(30, Math.round(spin * 15))), sh = [];
      for (let i = 0; i < N; i++) { const u = i / N, o = Math.round(900 * (1 - u) ** 3); if (o < 1) break; sh.push([still(`wheel-${g}-${o}`, { scr: "wheel", snap: sn, spin: o, wild: !!e.wildcard, cam }), spin / N]); }
      return [...sh, [still(`wheel-${g}`, { scr: "wheel", snap: sn, wild: !!e.wildcard, cam }), T - spin]];
    }
    case "arrow": {   // board, then the arrow draws on from the attacker's badge (ease-out), then holds
      const g0 = Math.min(0.6, T * 0.3), gr = Math.min(0.6, T * 0.3), K = 9;
      const grow = Array.from({ length: K }, (_, i) => { const u = (i + 1) / K, k = +(1 - (1 - u) ** 2).toFixed(2); return [still(`board-${g}-arrow-${Math.round(k * 100)}`, { scr: "board", mode: "arrow", grow: k, snap: sn, cam }), gr / K]; });
      return [[still(`board-${g}-plain`, { scr: "board", mode: "plain", snap: sn, cam }), g0], ...grow.slice(0, -1), [still(`board-${g}-arrow`, { scr: "board", mode: "arrow", snap: sn, cam }), T - g0 - gr + gr / K]];
    }
    case "card": return [[still(`card-${g}`, { scr: "card", snap: sn, cam }), T]];
    case "lineup": return [[still(`lineup-${g}-${s.side}`, { scr: "lineup", side: s.side, snap: sn, cam }), T]];
    case "kickoff": return [[still(`kick-${g}`, { scr: "kick", snap: sn, score: [0, 0], cam }), T]];
    case "fulltime": return [[still(`ft-${g}`, { scr: "kick", ft: 1, snap: sn, score: e.score, cam }), T]];
    case "slot3d": { const k = s.slot3d, sc = k.type === "shootout" ? e.score : k.score;
      return [[still(`slot-${s.id}`, { scr: "slot", snap: sn, slot: k, label: s.label, dur: T, score: sc, min: k.type === "shootout" ? null : k.min, cam }), T]]; }
    case "result": return [[still(`result-${g}`, { scr: "result", snap: sn, winner: e.winner, score: e.score, pens: e.pens, scorers: e.scorers, out: e.loser, cam }), T]];
    case "steal": return [[still(`steal-${g}-${s.steal.name}`, { scr: "steal", snap: sn, steal: s.steal, winner: e.winner, loser: e.loser, cam }), T]];
    case "reclaim": return [[still(`reclaim-${g}`, { scr: "text", bg: "stad", head: "THEY'RE HOME", body: `${short(e.att)} take back ${e.wildcard.reclaimed.map(r => r.name).join(", ")}`, badges: [e.att], cam }), T]];
    case "after": return [[still(`board-${g}-plain`, { scr: "board", mode: "plain", snap: sn, cam }), T * 0.4], [still(`board-${g}-after`, { scr: "board", mode: "after", snap: sn, winner: e.winner, taken: e.landsTaken.length, cam }), T * 0.6]];
    case "rebel": return [[still(`rebel-${g}`, { scr: "text", bg: "stad", head: "REBELLION", body: s.label.replace("REBELLION: ", ""), cam }), T]];
    case "windowIntro": return [[still(`winintro-${g}`, { scr: "text", bg: "stad", head: "TRANSFER WINDOW", body: `Halfway: ${e.alive} clubs left. The weakest club picks first, from every knocked-out squad.`, cam }), T]];
    case "window": return [[still(`window-${s.id}`, { scr: "window", picks: s.picks, cam }), T]];
    case "boot": return [[still(`boot-${s.id}`, { scr: "boot", boot: boots[g - 1], cam }), T]];
    case "winner": return [[still(`board-${g}-after`, { scr: "board", mode: "after", snap: sn, winner: e.winner, taken: e.landsTaken.length }), T * 0.5],
      [still("winner", { scr: "text", bg: "stad", head: short(run.champion).toUpperCase(), headSize: 150, body: CFG.winnerBody || "LAST CLUB STANDING (practice war)", badges: [run.champion] }), T * 0.5]];
    case "recap": { const gs = [1, 4, 8, 12, 16, 20, 24, 27, 30, 33, 35, 37, 38, 39].filter(x => x <= run.events.length);
      return gs.map(x => [still(`board-${x}-after`, { scr: "board", mode: "after", snap: snaps[x - 1], winner: ev(x).winner, taken: ev(x).landsTaken.length }), T / gs.length]); }
    case "outro": return [[still("outro", { scr: "text", head: "OUTRO", body: "Your verdict: best moment, biggest shock, who you would have bet on, what we do next.", note: "recorded after (or straight after the winner, same take)" }), T]];
    case "end": return [[still("end", { scr: "text", head: "KNOWITBALL", body: "Subscribe · next war: ?" }), T]];
  }
  throw new Error("no shots for " + s.kind);
}
const film = segments.map(s => ({ s, shots: shotsOf(s), real: s.kind === "slot3d" ? realBy[s.slot3d.key] : null }));
for (const f of film) if (f.real) f.bug = still(`bug-${f.s.id}`, { scr: "bug", snap: snaps[f.s.game - 1], score: f.s.slot3d.score, min: f.s.slot3d.min });
// the full practice cut: every slot is a real clip from batch3d.mjs (3d/clips3d), the bug says only the score
const CL = path.join(OUT, "3d/clips3d"), DONE = fs.existsSync(path.join(CL, "done.jsonl")) ? fs.readFileSync(path.join(CL, "done.jsonl"), "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
const clipsBy = {}; for (const c of DONE) (clipsBy[c.key] ||= []).push(c);
for (const k in clipsBy) clipsBy[k].sort((a, b) => a.part - b.part);
if (mode === "final" || mode === "finalstills") for (const f of film) if (f.s.kind === "slot3d") {
  const k = f.s.slot3d; f.fbug = still(`fbug-${f.s.id}`, { scr: "bug", tag: false, snap: snaps[f.s.game - 1], score: k.type === "shootout" ? ev(f.s.game).score : k.score, min: k.type === "shootout" ? null : k.min });
}

if (mode === "stills" || mode === "finalstills") {
  const { chromium } = require("playwright");
  fs.mkdirSync(ST, { recursive: true });
  const base = JSON.parse(fs.readFileSync(CFG.scene || path.join(REC, "ucl-imperialism/style-v5/work/scene.json")));
  delete base.moment;
  const assets = { fonts: "file://" + REC + "/fonts", badges: "file://" + (CFG.badges || REC + "/badges-ucl"), brand: "file://" + REC + "/brand-kit", out: "file://" + path.join(REC, "ucl-imperialism/style-v5"), clean: !!CFG.clean };
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 / 3 });
  page.on("pageerror", e => console.error("PAGE ERROR", e.message));
  await page.goto("file://" + path.join(here, "page.html"));
  const isPng = n => n.startsWith("bug-") || n.startsWith("fbug-");
  const todo = [...jobs].filter(([n]) => !fs.existsSync(path.join(ST, n + (isPng(n) ? ".png" : ".jpg"))));
  const only = process.argv[4] ? new RegExp(process.argv[4]) : null;
  console.log(`${jobs.size} stills, ${todo.length} to draw`); const t0 = Date.now(); let n = 0;
  for (const [name, d] of todo) {
    if (only && !only.test(name)) continue;
    await page.evaluate(([b, a, dd]) => window.drawOne(b, a, dd), [base, assets, d]);
    const isBug = isPng(name);
    await page.screenshot({ path: path.join(ST, name + (isBug ? ".png" : ".jpg")), type: isBug ? "png" : "jpeg", quality: isBug ? undefined : 88, omitBackground: isBug });
    if (++n % 25 === 0) console.log(n, name, `${((Date.now() - t0) / n / 1000).toFixed(2)} s/still`);
  }
  console.log(`drew ${n} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await browser.close();
}

if (mode === "encode") {
  fs.mkdirSync(SEGS, { recursive: true });
  const enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p", "-r", "15", "-threads", "2"];
  const lines = []; let n = 0; const t0 = Date.now();
  for (const { s, shots, real, bug } of film) {
    const out = path.join(SEGS, s.id + ".mp4"); lines.push(`file '${out}'`);
    if (fs.existsSync(out) && !process.argv.includes("--force")) continue;
    const list = path.join(SEGS, s.id + ".txt");
    let vf = "fps=15,scale=1280:720,setsar=1";
    if (real) {
      // real 3D: frames from match3d/moves, played around the key beat, at least 5 s so the level is visible
      const dir = path.join(OUT, "3d/frames", real.id), fj = JSON.parse(fs.readFileSync(path.join(dir, "film.json")));
      const frames = fs.readdirSync(dir).filter(f => /^f\d+\.jpg$/.test(f)).sort();
      const tr = JSON.parse(fs.readFileSync(path.join(OUT, "3d/tracks", real.id + ".json")));
      const key = (tr.beats.find(b => ["contact", "foul", "save"].includes(b.kind)) || { t: 4 }).t;
      const live = fj.segments[0], want = Math.max(s.dur, real.replay ? 14 : 5.5);
      let i0 = Math.max(0, Math.round((key - 3.2) * 15)); const nF = Math.min(frames.length - i0, Math.round(want * 15));
      if (nF < want * 15) i0 = Math.max(0, frames.length - Math.round(want * 15));
      const use = frames.slice(i0, i0 + Math.round(want * 15));
      fs.writeFileSync(list, use.map(f => `file '${path.join(dir, f)}'\nduration ${(1 / 15).toFixed(5)}`).join("\n") + `\nfile '${path.join(dir, use.at(-1))}'\n`);
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-i", path.join(ST, bug + ".png"),
        "-filter_complex", `[0:v]fps=15,scale=1280:720,setsar=1[a];[a][1:v]overlay=0:0${tagText()}`, ...enc, out]);
      s.realDur = use.length / 15;
    } else {
      fs.writeFileSync(list, shots.map(([st, d]) => `file '${path.join(ST, st + ".jpg")}'\nduration ${d.toFixed(3)}`).join("\n") + `\nfile '${path.join(ST, shots.at(-1)[0] + ".jpg")}'\n`);
      if (s.kind === "call" || s.kind === "react") vf += `,drawtext=fontfile=${FONT}:text='%{eif\\:max(1\\,ceil(${s.dur}-t))\\:d}':fontsize=72:fontcolor=white:x=1020-text_w/2:y=505-text_h/2`;
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", vf, "-t", String(s.dur), ...enc, out]);
    }
    if (++n % 50 === 0) console.log(n, s.id, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  fs.writeFileSync(path.join(SEGS, "all.txt"), lines.join("\n"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(SEGS, "all.txt"), "-c", "copy", "-movflags", "+faststart", path.join(OUT, "animatic.mp4")]);
  fs.writeFileSync(path.join(OUT, "real3d.json"), JSON.stringify(film.filter(f => f.real).map(f => ({ seg: f.s.id, at: f.s.t, label: f.s.label, plannedDur: f.s.dur, realDur: f.s.realDur, id: f.real.id })), null, 1));
  console.log(`encoded ${n} segments in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// ---- the full practice video: 1280x720 30 fps, every 3D slot a real clip, quick transitions, then the sound (mix.py)
if (mode === "final") {
  const FO = path.join(OUT, "final"), FS = path.join(FO, "segs"); fs.mkdirSync(FS, { recursive: true });
  const enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", "-r", "30", "-threads", "2"];
  const FLASH = new Set(["wild", "result", "steal", "winner", "windowIntro", "rebel", "reclaim", "boot", "title"]);
  const punch = "scale=w='trunc(1280*(1+0.06*max(0\\,1-t/0.22))/2)*2':h=-2:eval=frame,crop=1280:720";
  const lines = [], cues = []; let n = 0, t = 0, prev = null, missing = 0; const t0 = Date.now();
  for (const { s, shots, fbug } of film) {
    const out = path.join(FS, s.id + ".mp4"); lines.push(`file '${out}'`);
    const fresh = prev !== s.kind; prev = s.kind;
    const fx = [fresh ? punch : null, fresh && (FLASH.has(s.kind) || (s.kind === "slot3d")) ? "fade=t=in:st=0:d=0.14:color=white" : null].filter(Boolean).join(",");
    const cue = { seg: s.id, kind: s.kind, game: s.game, t, dur: s.dur, fresh, phase: s.phase, music: s.music, label: s.label };
    const list = path.join(FS, s.id + ".txt"), skip = fs.existsSync(out) && !process.argv.includes("--force");
    const clips = s.kind === "slot3d" ? clipsBy[s.slot3d.key] : null;
    if (clips && clips.length === clips[0].parts) {
      cue.slot = { type: s.slot3d.type, what: s.slot3d.what, small: !!clips[0].small, parts: clips.map(c => ({ id: c.id, frames: c.frames, strike: (c.windows[0].strike - c.windows[0].from) / 30, saved: /k\d/.test(c.id) ? null : undefined })) };
      fs.writeFileSync(list, clips.map(c => `file '${path.join(CL, c.id + ".mp4")}'`).join("\n") + "\n");
      if (!skip) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-loop", "1", "-i", path.join(ST, fbug + ".png"),
        "-filter_complex", `[0:v]fps=30,scale=1280:720,setsar=1,tpad=stop_mode=clone:stop_duration=3[a];[a][1:v]overlay=0:0:shortest=1${tagText()}${fx ? "," + fx : ""}`, "-t", String(s.dur), "-an", ...enc, out]);
    } else {
      if (s.kind === "slot3d") missing++;
      // motion on every 2D screen (17 Dec, "the motion graphics are weak"): a pop-in on a new kind of screen, then a slow push
      // the whole time; the island opening pushes further and drifts across. Colour a notch richer (saturation, contrast).
      const N = Math.max(1, Math.round(s.dur * 30));
      const drift = { cold: 0.16, call: 0.015, react: 0.015, wheel: 0.012, window: 0.02, recap: 0.05 }[s.kind] ?? 0.035;
      const pop = fresh ? 0.07 : 0;
      const z = `1+${drift}*on/${N}+${pop}*pow(max(0\\,1-on/8)\\,2)`;
      const px = s.kind === "cold" ? `(iw-iw/zoom)*(0.2+0.6*on/${N})` : "iw/2-(iw/zoom/2)";
      const motion = `scale=2560:1440:flags=bicubic,zoompan=z='${z}':d=1:x='${px}':y='ih/2-(ih/zoom/2)':s=1280x720:fps=30,eq=saturation=1.18:contrast=1.06`;
      let pre = "";
      if (s.kind === "call" || s.kind === "react") pre = `,drawtext=fontfile=${FONT}:text='%{eif\\:max(1\\,ceil(${s.dur}-t))\\:d}':fontsize=72:fontcolor=white:x=1020-text_w/2:y=505-text_h/2`;
      const flash = fresh && FLASH.has(s.kind) ? ",fade=t=in:st=0:d=0.14:color=white" : "";
      if (s.kind === "wheel") cue.spin = shots.filter(([st]) => /-\d+$/.test(st)).map(([st, d]) => [+st.split("-").at(-1), d]);
      if (!skip) {
        if ((s.kind === "after" || s.kind === "cold") && shots.length >= 2) {   // states blend into each other (the land changing hands, clubs lighting up)
          const XF = 0.3, ins = [], parts = [];
          shots.forEach(([st, d], i) => ins.push("-loop", "1", "-t", String(d + XF), "-i", path.join(ST, st + ".jpg")));
          let lab = "[0:v]", off = 0;
          for (let i = 1; i < shots.length; i++) { off += shots[i - 1][1]; parts.push(`${lab}[${i}:v]xfade=transition=fade:duration=${XF}:offset=${(off - XF / 2).toFixed(3)}[x${i}]`); lab = `[x${i}]`; }
          const fc = shots.map((_, i) => `[${i}:v]fps=30,scale=1280:720,setsar=1[i${i}]`).join(";") + ";" + parts.join(";").replace(/\[(\d+):v\]/g, "[i$1]") + `;${lab}${pre},${motion}${flash}`;
          execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...ins, "-filter_complex", fc, "-t", String(s.dur), "-an", ...enc, out]);
        } else {
          fs.writeFileSync(list, shots.map(([st, d]) => `file '${path.join(ST, st + ".jpg")}'\nduration ${d.toFixed(4)}`).join("\n") + `\nfile '${path.join(ST, shots.at(-1)[0] + ".jpg")}'\n`);
          execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", `fps=30,scale=1280:720,setsar=1${pre},${motion}${flash}`, "-t", String(s.dur), "-an", ...enc, out]);
        }
      }
    }
    if (s.kind === "wheel") cue.alive = snaps[s.game - 1].alive.length;
    cues.push(cue); t += s.dur;
    if (++n % 50 === 0) console.log(n, s.id, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  fs.writeFileSync(path.join(FS, "all.txt"), lines.join("\n"));
  fs.writeFileSync(path.join(FO, "cues.json"), JSON.stringify(cues));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(FS, "all.txt"), "-c", "copy", path.join(FO, "silent.mp4")]);
  console.log(`final: ${n} segments, ${t.toFixed(1)} s, ${missing} slots still cards (no clip yet), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
