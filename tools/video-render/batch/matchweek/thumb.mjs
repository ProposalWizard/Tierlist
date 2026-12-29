// node thumb.mjs data.json out.jpg
import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs"; import fs from "node:fs"; import path from "node:path";
const [d, o] = process.argv.slice(2), h = path.dirname(new URL(import.meta.url).pathname); const b = await chromium.launch({ args: ["--allow-file-access-from-files"] }), p = await b.newPage();
await p.goto("file://" + path.resolve(h, "../../tally/mwsim.html")); await p.evaluate(async x => window.setup(x), JSON.parse(fs.readFileSync(d, "utf8")));
fs.writeFileSync(o, Buffer.from(await p.evaluate(() => { window.thumb(); return document.getElementById("c").toDataURL("image/jpeg", .93).split(",")[1] }), "base64")); await b.close();
