import { chromium } from "/home/user/Tierlist/node_modules/playwright/index.mjs"; import fs from "node:fs"; import path from "node:path";
const [dataPath, out] = process.argv.slice(2); const D = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const br = await chromium.launch({ args: ["--allow-file-access-from-files"] }); const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto("file://" + path.resolve(path.dirname(new URL(import.meta.url).pathname), process.env.HTML || "players.html")); await p.evaluate(async (d) => window.setup(d), D);
fs.writeFileSync(out, JSON.stringify(await p.evaluate(() => window.EVENTS()))); await br.close(); console.log("events written");
