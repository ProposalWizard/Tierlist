// The build menu's pictures, taken once from the real models, so a phone does not have to draw them.
//   node tools/club/page.mjs --tools=<esbuild folder> --out=<folder> --serve=3121 &
//   node tools/club/pictures.mjs --at=http://localhost:3121
//   add --new to take only the ones that are missing
// Run it again whenever a building's model changes. Writes public/club/menu/<building>.<look>.webp
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
const at = process.argv.find((a) => a.startsWith("--at="))?.slice(5) ?? "http://localhost:3121", out = path.join(new URL("../../", import.meta.url).pathname, "public/club/menu"); const fresh = process.argv.includes("--new"); if (!fresh) fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), page = await browser.newPage({ viewport: { width: 390, height: 664 } });
await page.goto(`${at}?test`); await page.waitForFunction(() => window.club?.get().up, null, { timeout: 90000 }); let bytes = 0;
const list = await page.evaluate(() => window.club.test.looks());
for (const { kind, level, look } of list) { if (fresh && fs.existsSync(path.join(out, `${kind}.${look}.webp`))) continue;
  const src = await page.evaluate(async ([k, l]) => { const s = await window.club.test.view.picture(k, l), i = new Image(); i.src = s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", 0.86); }, [kind, level]);
  const b = Buffer.from(src.split(",")[1], "base64"); bytes += b.length; fs.writeFileSync(path.join(out, `${kind}.${look}.webp`), b);
}
console.log(`${list.length} pictures, ${(bytes / 1024).toFixed(0)} KB`); await browser.close();
