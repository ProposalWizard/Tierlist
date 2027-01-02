// Knowitball Cup Run as a plain folder, with no Next.js: open it on a phone, or put it on any page.
//
//   node tools/cuprun/page.mjs --tools=<folder with esbuild> --out=<folder> [--serve=3151]
//
// Writes index.html, js/ and the game's own files to --out, every address relative. With --serve it also answers on that port.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = new URL("../../", import.meta.url).pathname, arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const esbuild = createRequire(path.join(path.resolve(arg("tools", ROOT)), "noop.js"))("esbuild"), out = path.resolve(arg("out", "/tmp/cup-run")), pub = path.join(ROOT, "public");
const modules = [path.join(ROOT, "node_modules"), path.join(ROOT, "../../../node_modules")].filter((d) => fs.existsSync(d));
fs.rmSync(path.join(out, "js"), { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const built = await esbuild.build({ entryPoints: { game: path.join(ROOT, "components/cuprun/standalone.tsx") }, bundle: true, format: "esm", splitting: true, minify: !process.argv.includes("--dev"), outdir: path.join(out, "js"), jsx: "automatic", target: "es2020", tsconfig: path.join(ROOT, "tsconfig.json"), define: { "process.env.NODE_ENV": '"production"' }, external: ["next/*"], metafile: true, logLevel: "warning", nodePaths: modules });
const NAME = /GAME_NAME = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "lib/cuprun/name.ts"), "utf8"))[1]; fs.writeFileSync(path.join(out, "index.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>${NAME}</title><link rel="icon" href="data:,"><link rel="stylesheet" href="js/game.css"><style>html,body{margin:0;height:100%;background:#06061a;overflow:hidden}</style></head><body><div id="root"></div><script>globalThis.__KIB_ASSETS="."</script><script type="module" src="js/game.js"></script></body></html>`);
const take = (from) => { const to = path.join(out, from); if (fs.existsSync(path.join(pub, from))) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(path.join(pub, from), to, { recursive: true }); } };
for (const f of ["ui-tap", "coin-in", "star-tick", "level-up", "crowd-cheer-small", "crowd-cheer-stadium", "achievement-pop", "kick-soft", "kick-hard", "match-pass", "goal-net", "keeper-save", "crowd-groan", "whistle-start", "whistle-full", "ui-confirm", "match-crowd"]) take(`sfx/${f}.mp3`);
take("cuprun"); // the cards, the people, the letters
// the 3D footballers are the site's own: from this checkout, or from --site=<a checkout that has them>
const site = path.join(path.resolve(arg("site", ROOT)), "public"); for (const f of ["people3d/anims.glb", "people3d/toon-p1.glb", "people3d/toon-p3.glb", "people3d/toon-p7.glb", "people3d/toon-h1.webp", "people3d/toon-h3.webp", "anims3d/mocap.glb", "late/nation-names.json", "late/nation-kits.json", "late/authored-scenarios.json"]) { const a = path.join(site, "star", f), b = path.join(out, "star", f); if (fs.existsSync(a)) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); } else console.log("missing (the men will stay in the tunnel):", f); }
const all = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()), js = Object.entries(built.metafile.outputs).filter(([f]) => f.endsWith("game.js")).reduce((s, [, o]) => s + o.bytes, 0);
console.log(`built ${out}: ${all.length} files, ${(all.reduce((n, e) => n + fs.statSync(path.join(e.parentPath ?? e.path, e.name)).size, 0) / 1e6).toFixed(2)} MB, of which script ${(js / 1024).toFixed(0)} KB`);
const port = arg("serve"); if (port) {
  const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".json": "application/json", ".wasm": "application/wasm" };
  http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(out, p === "/" ? "index.html" : p); if (f.startsWith(out) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { "content-type": type[path.extname(f)] ?? "application/octet-stream", "cache-control": "no-store" }); fs.createReadStream(f).pipe(r); } else { r.writeHead(404); r.end(); } }).listen(Number(port), () => console.log(`http://localhost:${port}`));
}
