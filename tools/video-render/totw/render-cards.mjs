// node render-cards.mjs player.json outdir  (Mikey, 1 Dec 2026): one still per card design
import { chromium } from "/home/user/Tierlist/node_modules/playwright/index.mjs"; import fs from "node:fs"; import path from "node:path";
const [pj, out] = process.argv.slice(2); const P = JSON.parse(fs.readFileSync(pj, "utf8")); fs.mkdirSync(out, { recursive: true });
const br = await chromium.launch({ args: ["--allow-file-access-from-files"] }); const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto("file://" + path.resolve(path.dirname(new URL(import.meta.url).pathname), "styles/card-designs.html")); await p.evaluate((d) => window.setup(d), P);
for (let n = 1; n <= 5; n++) { await p.evaluate((k) => window.drawDesign(k), n); const b = await p.evaluate(() => document.getElementById("c").toDataURL("image/png").split(",")[1]); fs.writeFileSync(path.join(out, `card-design-${n}.png`), Buffer.from(b, "base64")); }
await br.close(); console.log("done");
