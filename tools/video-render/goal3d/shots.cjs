// node shots.cjs OUT.jpg t1,t2,... [cols] [probe w,..]   contact sheet straight from the film page
const { chromium } = require("playwright"), fs = require("fs"), { execFileSync } = require("child_process"), D = "/home/user/Tierlist/.recordings/goal3d/";
(async () => { const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage();
  p.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && console.log("LOG", m.text().slice(0, 500))); p.on("pageerror", (e) => { console.log("PE", e.message); process.exit(1); });
  await p.goto("http://localhost:8791/?p=film"); await p.waitForFunction("window.ready||window.err", null, { timeout: 60000 }); const e = await p.evaluate("window.err"); if (e) { console.log(e); process.exit(1); }
  if (process.argv[5]) for (const w of process.argv[5].split(",")) console.log(w, JSON.stringify((await p.evaluate(`probe(${w})`)).slice(0, 2)));
  const ts = process.argv[3].split(",").filter(Boolean), t0 = Date.now(); for (let i = 0; i < ts.length; i++) fs.writeFileSync(`${D}s${i}.jpg`, Buffer.from((await p.evaluate(`frame(${ts[i]})`)).split(",")[1], "base64")); console.log("ms/frame", ((Date.now() - t0) / ts.length) | 0); await b.close();
  const c = +(process.argv[4] || 5); execFileSync("ffmpeg", ["-v", "error", "-y", "-start_number", "0", "-i", D + "s%d.jpg", "-frames:v", "1", "-vf", `trim=end_frame=${ts.length},scale=${Math.min(540, (2400 / c) | 0)}:-1,tile=${c}x${Math.ceil(ts.length / c)}`, process.argv[2]]); })();
