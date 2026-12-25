/* PUTS A FINISHED ADVERT INTO THE EDIT.   (run from anywhere)
 *   nice -n 10 node edit/take-in.mjs claude  <folder or zip> [height]     Claude's advert: from a helper, or from Harry's own Claude app
 *   nice -n 10 node edit/take-in.mjs chatgpt <folder or zip> [height]     ChatGPT's advert: the zip Harry puts in Drive
 *   nice -n 10 node edit/take-in.mjs kit                     [height]     the 5.5 seconds that show the shared kit (edit/kit-film.js)
 *   nice -n 10 node edit/take-in.mjs test    <folder> [height] <out dir>  tries this file out. Never touches the edit
 * It renders the film and its first try (first-film/) the same way for both, measures the five checks with one rule for both, and writes edit.json.
 * height: 540 for a preview, 1080 for the real thing (the default). A render that was stopped carries on where it was.
 * FILM=<file.mp4> in front: use the mp4 that the page's own "Make the mp4" button made on a faster computer. Do it for both adverts or for neither.
 * Then: python3 edit/build_edit.py look claude, LOOK at the pictures, type the idea and the three fixes into edit.json, and build.
 *
 * The rules, the same for both films:
 *   first face   the first moment the main player's face is turned to us (within 70 degrees), in the picture, and at least 1/20 of its height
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
const hash = (f) => (fs.existsSync(f) ? crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex") : null), find = (d) => (fs.existsSync(path.join(d, "START-HERE.html")) ? d : fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "first-film" && !e.name.startsWith("__")).map((e) => path.join(d, e.name)).find((q) => fs.existsSync(path.join(q, "START-HERE.html"))));
const unzip = (zip, dir) => { if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true }); fs.mkdirSync(dir, { recursive: true }); run("unzip", ["-q", zip, "-d", dir]); return find(dir); };

/** Films one folder. The finished film is kept by what is in the folder, so the same film is never made twice. */
function render(dir, name, h) {
  const files = (d) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.name !== "first-film").sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : [e.name + hash(path.join(d, e.name))])), key = crypto.createHash("sha256").update(files(dir).join()).digest("hex").slice(0, 10), parts = path.join(work, `${name}-${h}-${key}`), film = path.join(parts, "film.mp4");
  if (!fs.existsSync(film)) run("node", [TOOL, dir, "frames", parts, String(h)]);
  if (!fs.existsSync(film)) throw new Error("no film came out of " + dir); const to = path.join(out, name + ".mp4"); fs.copyFileSync(film, to); fs.utimesSync(to, fs.statSync(film).atime, fs.statSync(film).mtime);
  for (const f of fs.readdirSync(parts)) if (f !== "film.mp4") fs.rmSync(path.join(parts, f)); console.log("made", to); return to;
}

/** An mp4 from the page's own button. It has to be this film: the same length, full size and with sound. */
function made(file, name, m) {
  const q = JSON.parse(spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,height:format=duration", "-of", "json", file], { encoding: "utf8" }).stdout || "{}"), h = q.streams?.find((x) => x.codec_type === "video")?.height, long = +(q.format?.duration ?? 0);
  if (!h || !q.streams.some((x) => x.codec_type === "audio") || Math.abs(long - m.seconds) > 0.15 || h !== m.size[1]) throw new Error(`that mp4 is not this film: ${long} s and ${h} high, the folder's film is ${m.seconds} s and ${m.size[1]} high`);
  const to = path.join(out, name + ".mp4"); fs.copyFileSync(file, to); console.log("used the mp4 from the page's button:", to); return to;
}

async function measure(dir) {
  const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), page = await br.newPage({ viewport: { width: 960, height: 540 } }), asked = [], home = pathToFileURL(dir).href;
  await page.route(/^https?:/, (r) => { asked.push(r.request().url().slice(0, 120)); return r.abort(); }); page.on("request", (r) => { if (r.url().startsWith("file:") && !r.url().startsWith(home)) asked.push("a file outside its folder: " + r.url().slice(-80)); }); page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await page.goto(home + "/START-HERE.html?height=216", { waitUntil: "commit" }); await page.waitForFunction(() => ["READY", "BROKEN"].includes(document.title), null, { timeout: 900000 }); if ((await page.title()) === "BROKEN") throw new Error("the film does not run: " + (await page.textContent("#say")));
  const m = await page.evaluate(async () => {
    const F = KIB.film, V3 = THREE.Vector3, ids = Object.keys(KIB.players), cam = () => KIB.camera(), P = (v) => v.clone().project(cam()), on = (q) => Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1, r = { seconds: F.seconds, fps: F.fps ?? 30, size: F.size ?? [1920, 1080], cuts: F.shots.map((s) => +s.start.toFixed(3)), people: {}, words: [], sound: [] };
    // who is in the picture, and whose face can be seen
    const shotAt = (t) => F.shots.reduce((a, s) => (t >= s.start - 1e-9 ? s : a), F.shots[0]); KIB.checking = true;
    for (const id of ids) r.people[id] = { seen: 0, last: null, face: null };
    try {
      for (let i = 0; i < F.seconds * 20; i++) {
        const t = i / 20; KIB.draw(t); cam().updateMatrixWorld(true); cam().matrixWorldInverse.copy(cam().matrixWorld).invert(); const eye = new V3().setFromMatrixPosition(cam().matrixWorld);
        for (const id of ids) {
          if (!shotAt(t).players?.[id]) continue; const o = r.people[id], h = KIB.bone(id, "Head"), f = KIB.bone(id, "headfront").sub(h).normalize(), u = KIB.bone(id, "head_end").sub(h); u.addScaledVector(f, -u.dot(f)).normalize();
          if (["Head", "Hips", "LeftHand", "RightHand", "LeftFoot", "RightFoot"].some((b) => on(P(KIB.bone(id, b))))) { o.seen += 0.05; o.last = t; }
          const meta = KIB.players[id].p.meta, y0 = meta.joints.Head[1], at = (y) => h.clone().addScaledVector(u, y - y0).addScaledVector(f, 0.09), brow = P(at(meta.face.browY)), chin = P(at(meta.face.chinY)), turn = Math.acos(Math.max(-1, Math.min(1, f.dot(eye.clone().sub(h).normalize())))) * 57.3;
          if (o.face === null && on(brow) && on(chin) && turn < 70 && Math.hypot(brow.x - chin.x, brow.y - chin.y) / 2 > 1 / 20) o.face = t;
        }
      }
    } finally { KIB.checking = false; }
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
  const m = await measure(dir), film = process.env.FILM ? made(process.env.FILM, who + "-advert", m) : render(dir, who + "-advert", height); if (first) render(first, who + "-first", Math.min(height, 540)); const r = read(m, film); fs.rmSync(path.join(work, "clean-kit"), { recursive: true });
  console.log(`\nlength ${m.seconds} s, ${m.size.join(" x ")}, ${m.fps} a second | bodies check: ${Array.isArray(m.check) ? m.check.join(" · ") : m.check} | asked the internet for: ${m.asked.join(", ") || "nothing"}`);
  console.log(`main player: ${r.main} (${Object.entries(m.people).map(([k, v]) => `${k} seen ${v.seen.toFixed(1)} s, face ${v.face ?? "never"}, last ${v.last}`).join("; ")})`);
  console.log(`shots: ${r.len.length}, lengths ${r.len.join(" ")}, middle ${r.middle} s | cuts seen in the picture: ${r.seen.length} (${r.seen.map((x) => x.toFixed(2)).join(" ")})`);
  console.log(`biggest jumps in sound: ${r.drops.map((d) => `${d.at} s ${d.db > 0 ? "+" : ""}${d.db} dB (nearest change in the picture ${d.cut})`).join("; ")} | THE DROP: ${r.drop ? `${r.drop.cut} s, ${r.drop.db} dB louder` : "none found"}`); let was = null; console.log("words on screen:"); for (const [t, s] of m.words) if (s !== was) { console.log(`  ${t.toFixed(2)}  ${s || "-"}`); was = s; }
  const new_ = { face: r.he.face, drop: r.drop?.cut ?? null, cuts: m.cuts, shots: r.len.length, middle_shot: r.middle, comes_back: r.back, last_seen: r.he.last, last_words_drawn: r.lastWords, changed_in_kit: changed, bodies_check: m.check, length: m.seconds, made_at_height: process.env.FILM ? m.size[1] : height };
  if (who === "test") fs.writeFileSync(path.join(out, "numbers.json"), JSON.stringify(new_, null, 2));
  else { const j = JSON.parse(fs.readFileSync(JSON_, "utf8")), old = j[who]; j[who] = { ...old, ...new_, last_line: old.last_line || r.lastWords, hook: old.hook?.[0] != null ? old.hook : [r.drop ? +(r.drop.cut + 0.1).toFixed(2) : null, r.he.last !== null ? +Math.max(0, r.he.last - 2).toFixed(2) : null], looked_at: false }; fs.writeFileSync(JSON_, JSON.stringify(j, null, 2) + "\n"); console.log("\nwritten to edit.json. These are measured, not looked at: run  python3 edit/build_edit.py look " + who); }
}
