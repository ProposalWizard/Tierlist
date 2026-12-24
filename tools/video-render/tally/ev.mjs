// node ev.mjs data.json events.json : dumps season events from cl.html for cl_sfx.py
import { chromium } from "/opt/node-tools/node_modules/playwright/index.mjs"; import fs from "node:fs"; import path from "node:path";
const [dp, out] = process.argv.slice(2); const D = JSON.parse(fs.readFileSync(dp, "utf8"));
const br = await chromium.launch({ args: ["--allow-file-access-from-files"] }); const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto("file://" + path.resolve(path.dirname(new URL(import.meta.url).pathname), process.env.HTML || "cl.html")); await p.evaluate(async d => window.setup(d), D);
const E = await p.evaluate(() => { const n = D.seasons.length; return { dur: window.DUR(), end: STARTS[n], eat: typeof LAND == "undefined" ? .6 : LAND, fly: typeof HOLD == "undefined" ? .2 : HOLD, s: D.seasons.map((s, i) => { const a = TOP[i], b = TOP[i + 1], w = s.w; const oi = a.indexOf(w), ni = b.indexOf(w); return { t: STARTS[i], len: STARTS[i + 1] - STARTS[i], sc: SC[i], kind: EV[i].kind, moved: EV[i].moved, out: EV[i].out, w, n: TOT[i + 1][w], ups: oi >= 0 && ni >= 0 ? Math.max(0, oi - ni) : 0, downs: oi >= 0 && ni >= 0 ? Math.max(0, oi - ni) : 0 } }) } });
fs.writeFileSync(out, JSON.stringify(E)); await br.close();
