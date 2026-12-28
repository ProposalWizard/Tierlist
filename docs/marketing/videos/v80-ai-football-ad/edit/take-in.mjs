/* PUTS A FINISHED ADVERT INTO THE EDIT.   (run from anywhere)
 *   nice -n 10 node edit/take-in.mjs claude  <folder or zip> [height]     Claude's advert: from a helper, or from Harry's own Claude app
 *   nice -n 10 node edit/take-in.mjs chatgpt <folder or zip> [height]     ChatGPT's advert: the zip Harry puts in Drive
 *   nice -n 10 node edit/take-in.mjs kit                     [height]     the 5.5 seconds that show the shared kit (edit/kit-film.js)
 *   nice -n 10 node edit/take-in.mjs test    <folder> [height] <out dir>  tries this file out. Never touches the edit
 * It renders the film and its first try (first-film/) the same way for both, measures the five checks with one rule for both, and writes edit.json.
 * height: 540 for a preview, 1080 for the real thing (the default). A render that was stopped carries on where it was.
 * FILM=<file.mp4> in front: use the mp4 that the page's own "Make the mp4" button made on a faster computer. Do it for both adverts or for neither.
 * Then: python3 edit/build_edit.py look claude, LOOK at the pictures, type the idea and the three fixes into edit.json, and build.
 * Pick the two moments for the opening ("hook") by eye: its first action and a later action. Never the first face and never the drop: those belong to the film.
 *
 * The rules, the same for both films:
 *   first face   the first moment you can see the main player's face: turned to us (within 70 degrees), in the picture, from brow to chin at least 1/30 of its height
 *                (he is about half as tall as the picture), and with light on it (30 of 255 or more). A black outline against the light is not a face
 *   the drop     the biggest jump in loudness (0.8 s after against 0.8 s before, at least 3 dB) that lands within 0.3 s of a big change in the picture
 *                (a cut, or a flash that ffmpeg sees). No such moment: null, and the video says "None found"
 *   shot length  the middle one of all the shots, from the film's own list, checked against the cuts seen in the picture
 *   comes back   the main player is in the picture during the last 5 seconds
 *   last line    the words on screen at the end
 */
import { chromium } from "playwright"; import { spawnSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import crypto from "node:crypto"; import { pathToFileURL, fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), VIDEO = path.dirname(HERE), REC = path.resolve(VIDEO, "../../../../.recordings/v80-ai-football-ad"), TOOL = path.resolve(VIDEO, "../../../../scripts/marketing/halfturn-starter/test.mjs"), ZIP = path.join(REC, "halfturn-starter.zip"), JSON_ = path.join(HERE, "edit.json");
const [who, from, ...rest] = process.argv.slice(2); if (!["claude", "chatgpt", "kit", "test"].includes(who)) { console.log("say claude, chatgpt, kit or test"); process.exit(1); }
const height = +(who === "kit" ? from : rest[0]) || 1080, out = who === "test" ? path.resolve(rest[1]) : REC, work = path.join(who === "test" ? out : REC, "renders"), run = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { stdio: "inherit", ...o }); if (r.status) throw new Error(`${cmd} stopped with ${r.status}`); return r; };
fs.mkdirSync(work, { recursive: true });
const hash = (f) => (fs.existsSync(f) ? crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex") : null), find = (d, deep = 3) => {          // the folder with the film in it, also when it was zipped inside another folder
  if (fs.existsSync(path.join(d, "START-HERE.html"))) return d; if (!deep) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && e.name !== "first-film" && !e.name.startsWith("__")) { const q = find(path.join(d, e.name), deep - 1); if (q) return q; }
};
const unzip = (zip, dir) => { if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true }); fs.mkdirSync(dir, { recursive: true }); run("unzip", ["-q", zip, "-d", dir]); return find(dir); };

/** Makes a new file and then moves it into place. Never write over a film: it can be one file under two names, and both would change. */
const place = (to, make) => { const t = to + ".new"; fs.rmSync(t, { force: true }); make(t); fs.renameSync(t, to); fs.rmSync(t, { force: true }); };          // moving a file onto itself leaves the new name behind, so that goes too

/** Films one folder. The finished film is kept by what is in the folder, so the same film is never made twice. */
function render(dir, name, h) {
  const files = (d) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.name !== "first-film").sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : [e.name + hash(path.join(d, e.name))])), key = crypto.createHash("sha256").update(files(dir).join()).digest("hex").slice(0, 10), parts = path.join(work, `${name}-${h}-${key}`), film = path.join(parts, "film.mp4");
  if (!fs.existsSync(film)) run("node", [TOOL, dir, "frames", parts, String(h)]);
  if (!fs.existsSync(film)) throw new Error("no film came out of " + dir); const to = path.join(out, name + ".mp4");
  place(to, (t) => { try { fs.linkSync(film, t); } catch { fs.copyFileSync(film, t); fs.utimesSync(t, fs.statSync(film).atime, fs.statSync(film).mtime); } });          // one file under two names: a full-size film is about 150 MB
  for (const f of fs.readdirSync(parts)) if (f !== "film.mp4") fs.rmSync(path.join(parts, f)); console.log("made", to); return to;
}

/** An mp4 from the page's own button. It has to be this film: the same length, full size and with sound. */
function made(file, name, m) {
  const q = JSON.parse(spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,height:format=duration", "-of", "json", file], { encoding: "utf8" }).stdout || "{}"), h = q.streams?.find((x) => x.codec_type === "video")?.height, long = +(q.format?.duration ?? 0);
  if (!h || !q.streams.some((x) => x.codec_type === "audio") || Math.abs(long - m.seconds) > 0.15 || h !== m.size[1]) throw new Error(`that mp4 is not this film: ${long} s and ${h} high, the folder's film is ${m.seconds} s and ${m.size[1]} high`);
  const to = path.join(out, name + ".mp4"); place(to, (t) => fs.copyFileSync(file, t)); console.log("used the mp4 from the page's button:", to); return to;
}

async function measure(dir) {
  const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), page = await br.newPage({ viewport: { width: 960, height: 540 } }), asked = [], home = pathToFileURL(dir).href;
  await page.route(/^https?:/, (r) => { asked.push(r.request().url().slice(0, 120)); return r.abort(); }); page.on("request", (r) => { if (r.url().startsWith("file:") && !r.url().startsWith(home)) asked.push("a file outside its folder: " + r.url().slice(-80)); }); page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.goto(home + "/START-HERE.html?height=216", { waitUntil: "commit" }); await page.waitForFunction(() => ["READY", "BROKEN"].includes(document.title), null, { timeout: 900000 }); if ((await page.title()) === "BROKEN") throw new Error("the film does not run: " + (await page.textContent("#say")));
  const m = await page.evaluate(async () => {
    const F = KIB.film, V3 = THREE.Vector3, ids = Object.keys(KIB.players), cam = () => KIB.camera(), P = (v) => v.clone().project(cam()), on = (q) => Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1, r = { seconds: F.seconds, fps: F.fps ?? 30, size: F.size ?? [1920, 1080], cuts: F.shots.map((s) => +s.start.toFixed(3)), people: {}, words: [], sound: [] };
    // who is in the picture, and whose face can be seen
    const shotAt = (t) => F.shots.reduce((a, s) => (t >= s.start - 1e-9 ? s : a), F.shots[0]); KIB.checking = true;
    for (const id of ids) r.people[id] = { seen: 0, last: null, face: null, turned: [] };
    try {
      for (let i = 0; i < F.seconds * 20; i++) {
        const t = i / 20; KIB.draw(t); cam().updateMatrixWorld(true); cam().matrixWorldInverse.copy(cam().matrixWorld).invert(); const eye = new V3().setFromMatrixPosition(cam().matrixWorld);
        for (const id of ids) {
          if (!shotAt(t).players?.[id]) continue; const o = r.people[id], h = KIB.bone(id, "Head"), f = KIB.bone(id, "headfront").sub(h).normalize(), u = KIB.bone(id, "head_end").sub(h); u.addScaledVector(f, -u.dot(f)).normalize();
          if (["Head", "Hips", "LeftHand", "RightHand", "LeftFoot", "RightFoot"].some((b) => on(P(KIB.bone(id, b))))) { o.seen += 0.05; o.last = t; }
          const meta = KIB.players[id].p.meta, y0 = meta.joints.Head[1], at = (y) => h.clone().addScaledVector(u, y - y0).addScaledVector(f, 0.09), brow = P(at(meta.face.browY)), chin = P(at(meta.face.chinY)), turn = Math.acos(Math.max(-1, Math.min(1, f.dot(eye.clone().sub(h).normalize())))) * 57.3;
          if (on(brow) && on(chin) && turn < 70 && Math.hypot(brow.x - chin.x, brow.y - chin.y) / 2 > 1 / 30) o.turned.push([t, brow.x, brow.y, chin.x, chin.y]);
        }
      }
    } finally { KIB.checking = false; }
    // is there light on that face? The first moment with enough of it is the first time you can see him
    const main = r.people[ids.reduce((a, id) => (r.people[id].seen > r.people[a].seen ? id : a), ids[0])], C2 = document.getElementById("screen"), G2 = C2.getContext("2d"); r.dark = [];
    for (const [t, bx, by, cx, cy] of main.turned) {
      KIB.draw(t); const w = C2.width, h = C2.height, x = ((bx + cx) / 2 + 1) / 2 * w, y = (1 - (by + cy) / 2) / 2 * h, z = Math.max(2, Math.hypot((bx - cx) * w, (by - cy) * h) / 2 * 0.4), d = G2.getImageData(Math.round(x - z), Math.round(y - z), Math.ceil(2 * z), Math.ceil(2 * z)).data;
      let a = 0; for (let i = 0; i < d.length; i += 4) a += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; a = Math.round(a / (d.length / 4)); if (a >= 30) { main.face = t; main.light = a; break; } r.dark.push([t, a]);
    }
    for (const id of ids) delete r.people[id].turned;
    // the words on screen, read as they are drawn
    const C = CanvasRenderingContext2D.prototype, was = C.fillText; let now = null; C.fillText = function (s, ...a) { if (now && this.globalAlpha > 0.3 && String(s).trim()) now.add(String(s).trim()); return was.call(this, s, ...a); };
    for (let t = 0.25; t < F.seconds; t += 0.5) { now = new Set(); KIB.draw(t); r.words.push([t, [...now].join(" / ")]); } now = new Set(); KIB.draw(F.seconds - 0.1); r.words.push([F.seconds - 0.1, [...now].join(" / ")]); now = null; C.fillText = was;
    // how loud it is, every 0.05 s
    const b = await KIB.mixSound(), L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, n = Math.round(b.sampleRate / 20); for (let i = 0; i + n <= L.length; i += n) { let e = 0; for (let j = i; j < i + n; j++) e += L[j] * L[j] + R[j] * R[j]; r.sound.push(e / n / 2); }
    const bad = await KIB.check(0.1); r.check = bad.length ? bad : "passed"; return r;
  });
  await br.close(); return { ...m, asked };
}
function read(m, film) {
  const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], N = m.sound.length, mean = (a, b) => { const q = m.sound.slice(Math.max(0, a), Math.min(N, b)); return q.reduce((x, y) => x + y, 0) / (q.length || 1) + 1e-6; }, len = m.cuts.map((c, i) => +((m.cuts[i + 1] ?? m.seconds) - c).toFixed(3)), sorted = [...len].sort((a, b) => a - b), middle = sorted.length % 2 ? sorted[sorted.length >> 1] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const seen = (spawnSync("ffmpeg", ["-v", "info", "-i", film, "-vf", "select='gt(scene,0.25)',showinfo", "-f", "null", "-"], { encoding: "utf8" }).stderr.match(/pts_time:([\d.]+)/g) ?? []).map((s) => +s.slice(9)), changes = [...m.cuts.slice(1), ...seen];
  const near = (t) => changes.reduce((a, c) => (Math.abs(c - t) < Math.abs(a - t) ? c : a), Infinity), jumps = []; for (let i = 20; i < N - 8; i++) jumps.push({ at: i / 20, db: +(10 * Math.log10(mean(i, i + 16) / mean(i - 16, i))).toFixed(1), cut: +near(i / 20).toFixed(2) }); jumps.sort((a, b) => b.db - a.db);
  const drops = []; for (const d of jumps) { if (drops.every((q) => Math.abs(q.at - d.at) > 1)) drops.push(d); if (drops.length === 6) break; }
  const drop = jumps.find((d) => d.db >= 3 && Math.abs(d.cut - d.at) <= 0.3) ?? null, main = Object.entries(m.people).sort((a, b) => b[1].seen - a[1].seen)[0]?.[0], lastWords = [...m.words].reverse().find((w) => w[1])?.[1] ?? "", he = m.people[main] ?? {};
  return { main, he, len, middle: +middle.toFixed(1), drops, drop, seen, lastWords, back: he.last !== null && he.last >= m.seconds - 5 };
}

/** Two moments of 1.7 s for the opening: the first shot, and the last cut that is over before his face shows. */
const opening = (cuts, face) => [0, cuts.filter((c) => c >= 1.7 && c + 1.7 <= face).at(-1) ?? 2];

// ── go ──
if (who === "kit") {
  const dir = unzip(ZIP, path.join(work, "kit-folder")); fs.copyFileSync(path.join(HERE, "kit-film.js"), path.join(dir, "my-film.js")); render(dir, "kit-shots", height); fs.rmSync(path.join(work, "kit-folder"), { recursive: true });
} else {
  const src = path.resolve(from), dir = src.endsWith(".zip") ? unzip(src, path.join(out, who + "-from-zip")) : find(src); if (!dir) throw new Error("no START-HERE.html in " + src);
  // what did it change besides my-film.js? The kit allows it, but we say so
  const clean = unzip(ZIP, path.join(work, "clean-kit")), changed = ["START-HERE.html", "README.md", ...fs.readdirSync(path.join(clean, "engine")).map((f) => "engine/" + f)].filter((f) => hash(path.join(dir, f)) !== hash(path.join(clean, f))), extra = fs.readdirSync(dir).filter((f) => !fs.existsSync(path.join(clean, f))); console.log("changed besides my-film.js:", changed.join(", ") || "nothing", "| new in the folder:", extra.join(", ") || "nothing");
  // its first try: a whole copy, or only the film file laid over the final folder
  let first = path.join(dir, "first-film"); if (!fs.existsSync(first)) { console.log("NO first-film FOLDER. The before and after part has nothing to show for this one."); first = null; }
  else if (!find(first)) { const t = path.join(work, who + "-first-folder"); fs.rmSync(t, { recursive: true, force: true }); fs.cpSync(dir, t, { recursive: true, filter: (f) => !f.startsWith(first) }); fs.cpSync(first, t, { recursive: true }); first = t; } else first = find(first);
  const m = await measure(dir), film = process.env.FILM ? made(process.env.FILM, who + "-advert", m) : render(dir, who + "-advert", height); if (first) render(first, who + "-first", height); const r = read(m, film); fs.rmSync(path.join(work, "clean-kit"), { recursive: true });
  console.log(`\nlength ${m.seconds} s, ${m.size.join(" x ")}, ${m.fps} a second | bodies check: ${Array.isArray(m.check) ? m.check.join(" · ") : m.check} | asked the internet for: ${m.asked.join(", ") || "nothing"}`);
  if (m.dark.length) console.log(`his face is turned to us but too dark to see from ${m.dark[0][0]} to ${m.dark.at(-1)[0]} s (light ${Math.min(...m.dark.map((q) => q[1]))} to ${Math.max(...m.dark.map((q) => q[1]))} of 255). First seen with light ${r.he.light ?? "never"}`);
  console.log(`main player: ${r.main} (${Object.entries(m.people).map(([k, v]) => `${k} seen ${v.seen.toFixed(1)} s, face ${v.face ?? "never"}, last ${v.last}`).join("; ")})`);
  console.log(`shots: ${r.len.length}, lengths ${r.len.join(" ")}, middle ${r.middle} s | cuts seen in the picture: ${r.seen.length} (${r.seen.map((x) => x.toFixed(2)).join(" ")})`);
  console.log(`biggest jumps in sound: ${r.drops.map((d) => `${d.at} s ${d.db > 0 ? "+" : ""}${d.db} dB (nearest change in the picture ${d.cut})`).join("; ")} | THE DROP: ${r.drop ? `${r.drop.cut} s, ${r.drop.db} dB louder` : "none found"}`); let was = null; console.log("words on screen:"); for (const [t, s] of m.words) if (s !== was) { console.log(`  ${t.toFixed(2)}  ${s || "-"}`); was = s; }
  const new_ = { face: r.he.face, drop: r.drop?.cut ?? null, cuts: m.cuts, shots: r.len.length, middle_shot: r.middle, comes_back: r.back, last_seen: r.he.last, last_words_drawn: r.lastWords, changed_in_kit: changed, bodies_check: m.check, length: m.seconds, made_at_height: process.env.FILM ? m.size[1] : height };
  if (who === "test") fs.writeFileSync(path.join(out, "numbers.json"), JSON.stringify(new_, null, 2));
  else { const j = JSON.parse(fs.readFileSync(JSON_, "utf8")), old = j[who]; j[who] = { ...old, ...new_, last_line: old.last_line || r.lastWords, hook: old.hook?.[0] != null ? old.hook : opening(m.cuts, r.he.face ?? m.seconds), looked_at: false }; fs.writeFileSync(JSON_, JSON.stringify(j, null, 2) + "\n"); console.log("\nwritten to edit.json. These are measured, not looked at: run  python3 edit/build_edit.py look " + who); }
}
