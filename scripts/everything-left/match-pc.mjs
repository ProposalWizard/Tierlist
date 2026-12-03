// One computer-size picture of /star-pc-match-dev (the side-by-side layout) for docs/everything-left (L3).
import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pg = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
await pg.goto("http://localhost:3000/star-pc-match-dev", { waitUntil: "domcontentloaded", timeout: 300000 });
await pg.waitForTimeout(14000);
const g = pg.getByRole("button", { name: "GOT IT" }); if (await g.count()) await g.first().click().catch(() => {});
const c = pg.getByRole("button", { name: "No thanks" }); if (await c.count()) await c.first().click().catch(() => {});
await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(800);
await pg.screenshot({ path: process.argv[2], type: "jpeg", quality: 80 });
await b.close();
