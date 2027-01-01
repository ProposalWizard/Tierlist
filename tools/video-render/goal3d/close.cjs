// node close.cjs OUT "w;x,y,z;x,y,z;fov;black" ...  look closely at any moment from any spot
const { chromium } = require("playwright"), fs = require("fs"), { execFileSync } = require("child_process"), D = "/home/user/Tierlist/.recordings/goal3d/";
(async () => { const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage(); p.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && console.log("LOG", m.text().slice(0, 900)));
  await p.goto("http://localhost:8791/?p=film"); await p.waitForFunction("window.ready||window.err", null, { timeout: 60000 }); const e = await p.evaluate("window.err"); if (e) return console.log(e), process.exit(1);
  console.log("ok"); const a = process.argv.slice(3); for (let i = 0; i < a.length; i++) fs.writeFileSync(`${D}c${i}.jpg`, Buffer.from((await p.evaluate(`close(${JSON.stringify(a[i].split(";"))})`)).split(",")[1], "base64")); await b.close();
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", D + "c%d.jpg", "-frames:v", "1", "-vf", `trim=end_frame=${a.length},scale=600:-1,tile=${a.length}x1`, process.argv[2]]); })();
