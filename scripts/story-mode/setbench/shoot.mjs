#!/usr/bin/env node
/**
 * THE LIGHT VIEWER: pictures of one 3D place without running the website (about 0.5 GB instead of 3, and no waiting for
 * pages to build).
 *
 *   flock -w 600 /home/user/wt/gl.lock nice -n 10 node scripts/story-mode/setbench/shoot.mjs --set=pub --out=/tmp/pub \
 *     [--mood=interior-warm] [--cast=you@chair.you,marv@bar] [--size=390x844,1440x900] [--tier=medium] [--opt=key:value]
 *     [--cam="x,y,z>x,y,z:lens; x,y,z>x,y,z:lens"]     (no --cam: the place's own wide shot)
 *     [--light=soft|hard]                                (soft is what the story mode uses; default soft)
 *     --cast="you@path*feathers,dad=family@touchline"   (clothes after *: feathers city lion casual suit tracksuit; role after =)
 *     --set=pub,office,tunnel                            (several places, one picture each per size)
 *     [--marks]                                          (print the place's marks and stop)
 *     [--dpr=1.5]                                        (pixels to a point: 1.5 is what a phone draws at Medium)
 *     [--shot=car,pitch]                                 (the outside places' extra shots by name, storyLocationsOut.ts STORY_OUT_SHOTS)
 *     --cast="marv@bench+sit"                            (sat on his mark: +sit, +idle, any clip)
 *     [--people=/file.ts]                                (who "*story" dresses: a file that sets window.__benchPeople(id, place) → a CastMember)
 *     [--count]                                          (draw calls and triangles of each picture with nobody in it, the biggest pieces, the ground's mirror)
 *     [--do="light=0;!rattle"]                           (the outside places: work a switch, or make something happen, before the pictures)
 *
 * One PNG per size and camera: <out>-<w>x<h>-<n>.png, and a sheet of all of them: <out>-sheet.png.
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const arg = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const req = createRequire(import.meta.url);

function findEsbuild() {
  for (const f of [process.env.ESBUILD, path.join(root, "node_modules/esbuild")].filter(Boolean)) if (fs.existsSync(path.join(f, "package.json"))) return req(f);
  const npx = path.join(os.homedir(), ".npm/_npx");
  for (const d of fs.existsSync(npx) ? fs.readdirSync(npx) : []) { const f = path.join(npx, d, "node_modules/esbuild"); if (fs.existsSync(path.join(f, "package.json"))) return req(f); }
  throw new Error("esbuild not found: run `npx tsx --version` once (it brings it), or set ESBUILD=<folder>");
}
const out = fs.mkdtempSync(path.join(os.tmpdir(), "setbench-"));
const t0 = Date.now();
await findEsbuild().build({
  entryPoints: { main: path.join(here, "main.ts"), ...(typeof arg.people === "string" ? { people: path.resolve(arg.people) } : null) }, bundle: true, splitting: true, format: "esm", outdir: out, sourcemap: false, logLevel: "error",
  tsconfig: path.join(root, "tsconfig.json"), nodePaths: [path.join(root, "node_modules")], target: "es2022", define: { "process.env.NODE_ENV": '"development"' }, loader: { ".mp3": "dataurl", ".png": "dataurl" },
});
const types = { ".js": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".hdr": "application/octet-stream" };
const page0 = `<!doctype html><meta charset="utf-8"><style>html,body,#stage{margin:0;width:100%;height:100%;background:#0b0d10;overflow:hidden}#stage{position:fixed;inset:0}</style><div id="stage"></div><script>window.process={env:{}}</script>${typeof arg.people === "string" ? '<script type="module" src="/__b/people.js"></script>' : ""}<script type="module" src="/__b/main.js"></script>`;
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (u === "/") { r.setHeader("content-type", "text/html"); return r.end(page0); }
  const f = u.startsWith("/__b/") ? path.join(out, u.slice(5)) : path.join(root, "public", u);
  if (!f.startsWith(out) && !f.startsWith(path.join(root, "public"))) { r.statusCode = 403; return r.end(); }
  fs.readFile(f, (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", types[path.extname(f)] ?? "application/octet-stream"); r.end(b); });
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}/`;

const { chromium } = req("playwright");
const exe = fs.existsSync("/opt/pw-browsers/chromium") && fs.statSync("/opt/pw-browsers/chromium").isFile() ? { executablePath: "/opt/pw-browsers/chromium" } : {};
const browser = await chromium.launch({ ...exe, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const num = (s) => s.split(",").map(Number);
const shots = typeof arg.cam === "string" ? arg.cam.split(";").map((c) => { const [a, b] = c.trim().split(">"); const [look, lens] = b.split(":"); return { pos: num(a), look: num(look), lens: Number(lens ?? 35) }; }) : [];
const cast = typeof arg.cast === "string" ? arg.cast.split(",").map((c) => { const [all, pose] = c.split("+"), [who, wear] = all.split("*"), [name, mark] = who.split("@"), [id, role] = name.split("="); return { id, role, wear, pose, mark: mark?.includes("/") ? mark.split("/").map(Number) : mark }; }) : [];
const opts = typeof arg.opt === "string" ? Object.fromEntries(arg.opt.split(",").map((o) => { const [k, v] = o.split(":"); return [k, v === "true" ? true : v === "false" ? false : isNaN(Number(v)) ? v : Number(v)]; })) : undefined;
const files = [];
let bad = 0;
const sets = String(arg.set).split(","), dpr = Number(arg.dpr ?? 1);
/** A clean page for every place: two big ones in one page can run a small machine out of memory. */
async function open(w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  page.on("pageerror", (e) => { bad++; console.log("page error:", e.message); });
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) { bad++; console.log("console:", m.text().slice(0, 600)); } });
  page.on("response", (r) => { if (r.status() === 404 && !/favicon/.test(r.url())) console.log("missing file:", new URL(r.url()).pathname); });
  await page.goto(base);
  await page.waitForFunction(() => window.__benchReady, null, { timeout: 60000 });
  return page;
}
if (arg.marks) { const page = await open(390, 844); console.log(JSON.stringify(await page.evaluate((s) => window.__bench.marks(s), arg.set), null, 1)); await page.close(); }
else for (const size of String(arg.size ?? "390x844").split(",")) {
  const [w, h] = size.split("x").map(Number);
  for (const set of sets) {
    // --set=pub:interior-cool gives one place its own mood
    const [id, mood] = set.split(":"), page = await open(w, h);
    const named = typeof arg.shot === "string" ? await page.evaluate(([id, n]) => window.__bench.shots(id, n), [id, arg.shot.split(",")]) : [];
    const made = await page.evaluate((o) => window.__bench.open(o), { set: id, mood: mood ?? (typeof arg.mood === "string" ? arg.mood : undefined), options: opts, cast, shots: [...named, ...shots], tier: arg.tier ?? "medium", light: arg.light });
    await page.waitForTimeout(Number(arg.settle ?? 1200));
    if (typeof arg.do === "string") for (const w of arg.do.split(";")) await page.evaluate((w) => window.__bench.work(w), w.trim());
    for (let i = 0; i < made.shots; i++) {
      if (arg.count) { const c = await page.evaluate((i) => window.__bench.count(i), i); if (c) console.log(`cost ${set} ${w}x${h} #${i + 1}: ${c.draws} draws, ${c.triangles} triangles (shadows: ${c.shadowDraws} draws, ${c.shadowTriangles} triangles; ${c.textures} textures)${c.mirror ? `; the mirror ${c.mirror.draws} draws, ${c.mirror.triangles} triangles, people included` : ""}`); if (c && arg.count === "list") console.log("  " + c.big.map(([n, k]) => `${n} ${k}`).join(" · ")); }
      await page.evaluate((i) => { window.__bench.draw(i); window.__bench.draw(i, 0.05); }, i);
      const f = `${arg.out ?? "/tmp/set"}${sets.length > 1 ? `-${set.replace(":", "-")}` : ""}-${w}x${h}-${i + 1}.png`;
      await page.screenshot({ path: f, timeout: 120000 });
      files.push(f);
      console.log("picture", f, `(built in ${(made.ms / 1000).toFixed(1)} s)`);
    }
    await page.close();
  }
}
if (files.length > 1) {
  const p = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await p.setContent(`<style>body{margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px;padding:6px}img{height:430px}</style>${files.map((f) => `<img src="data:image/png;base64,${fs.readFileSync(f).toString("base64")}">`).join("")}`);
  await p.screenshot({ path: `${arg.out ?? "/tmp/set"}-sheet.png`, fullPage: true });
  console.log("sheet", `${arg.out ?? "/tmp/set"}-sheet.png`);
}
await browser.close();
server.close();
fs.rmSync(out, { recursive: true, force: true });
console.log(`done in ${Math.round((Date.now() - t0) / 1000)} s${bad ? `, ${bad} errors` : ""}`);
process.exit(bad ? 1 : 0);
