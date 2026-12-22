// node stills.mjs data.json OUT_DIR t1 t2 ...   (check frames before a render)
import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright"); import fs from "node:fs"; import path from "node:path";
const [dataPath, out, ...ts] = process.argv.slice(2); const D = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const br = await chromium.launch({ args: ["--allow-file-access-from-files"] }); const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
p.on("pageerror", e => console.log("ERR", e.message)); await p.goto("file://" + path.resolve(path.dirname(new URL(import.meta.url).pathname), "ranking.html")); await p.evaluate(d => window.setup(d), D);
for (const t of ts) { const b = await p.evaluate(t => { window.draw(t); return document.getElementById("c").toDataURL("image/jpeg", 0.92).split(",")[1]; }, +t); fs.writeFileSync(`${out}/s_${t.padStart(5, "0")}.jpg`, Buffer.from(b, "base64")); }
await br.close();
