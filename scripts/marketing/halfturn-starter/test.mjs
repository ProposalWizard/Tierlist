/* node test.mjs <starter folder> still <t> <out.png> | sheet <n> <out.png> [from to] | check | film <out.mp4> [height] | clips <out.json> */
import { chromium } from "playwright"; import path from "node:path"; import fs from "node:fs"; import { pathToFileURL } from "node:url";
const [dir, job, a, b, from, to] = process.argv.slice(2), url = pathToFileURL(path.resolve(dir, "START-HERE.html")).href;
const br = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), page = await br.newPage({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true });
page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log("PAGE", m.text().slice(0, 400)); }); page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
const open = async (s) => { const t0 = Date.now(); await page.goto(url + s, { waitUntil: "commit" }); await page.waitForFunction(() => ["READY", "BROKEN"].includes(document.title), null, { timeout: 900000 }); console.log(await page.title(), "in", (Date.now() - t0) / 1000, "s"); };
if (job === "still") { await open("?t=" + a); await page.screenshot({ path: b }); }
if (job === "sheet") { await open(`?sheet&height=${process.env.H || 540}&n=${a}` + (from ? `&from=${from}&to=${to}` : "")); fs.writeFileSync(b, Buffer.from((await page.evaluate(() => document.getElementById("sheet").toDataURL("image/jpeg", 0.9))).split(",")[1], "base64")); }
if (job === "check") { await open("?check"); console.log(await page.textContent("#say")); }
if (job === "clips") { await open(""); fs.writeFileSync(a, JSON.stringify(await page.evaluate(() => { const w = Object.keys(KIB.players)[0]; return Object.keys(KIB.players[w].p.actions).map((n) => [n, KIB.info(w, n)]); }))); }
if (job === "film") { await open(b ? "?height=" + b : ""); const d = page.waitForEvent("download", { timeout: 7200000 }); await page.click("#save"); const say = setInterval(async () => console.log(await page.textContent("#say").catch(() => "")), 60000); await (await d).saveAs(a); clearInterval(say); console.log(await page.textContent("#say")); }
// a computer with no graphics card is slow: this makes the film in 2-second parts and carries on where it stopped. frames <folder> <height> [mb]
if (job === "frames") {
  const { spawn } = await import("node:child_process"); fs.mkdirSync(a, { recursive: true }); await open("?height=" + (b || 720)); const { seconds, fps } = await page.evaluate(() => ({ seconds: KIB.film.seconds, fps: KIB.film.fps ?? 30 })), n = Math.round(seconds * fps), P = fps * 2;
  if (!fs.existsSync(a + "/sound.wav")) { const [l, r] = await page.evaluate(async () => { const m = await KIB.mixSound(), pack = (f) => { const u = new Uint8Array(Int16Array.from(f, (x) => Math.max(-1, Math.min(1, x)) * 32767).buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }; return [pack(m.getChannelData(0)), pack(m.getChannelData(1))]; });
    const L = Buffer.from(l, "base64"), R = Buffer.from(r, "base64"), d = Buffer.alloc(L.length * 2), h = Buffer.alloc(44); for (let i = 0; i < L.length; i += 2) { L.copy(d, i * 2, i, i + 2); R.copy(d, i * 2 + 2, i, i + 2); }
    h.write("RIFF"); h.writeUInt32LE(36 + d.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(a + "/sound.wav", Buffer.concat([h, d])); }
  const t0 = Date.now(); let made = 0; const list = [];
  for (let p = 0; p * P < n; p++) { const f = `${a}/part-${String(p).padStart(2, "0")}.mp4`; list.push(`file '${path.resolve(f)}'`); if (fs.existsSync(f)) continue;
    const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-", "-c:v", "libx264", "-threads", "1", "-crf", "17", "-pix_fmt", "yuv420p", "-f", "mp4", f + ".tmp"]);
    for (let i = p * P; i < Math.min(n, p * P + P); i++) { const u = await page.evaluate((t) => { KIB.draw(t); return document.getElementById("screen").toDataURL("image/jpeg", 0.95); }, i / fps); ff.stdin.write(Buffer.from(u.split(",")[1], "base64")); made++; }
    ff.stdin.end(); await new Promise((r) => ff.on("close", r)); fs.renameSync(f + ".tmp", f); console.log("part", p + 1, "of", Math.ceil(n / P), ((Date.now() - t0) / made / 1000).toFixed(2), "s a frame"); }
  fs.writeFileSync(a + "/list.txt", list.join("\n")); await new Promise((r) => spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", a + "/list.txt", "-i", a + "/sound.wav", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", a + "/film.mp4"], { stdio: "inherit" }).on("close", r)); console.log("FILM MADE");
}
await br.close();
