// The game as a plain web page, with no Next.js: proves it can run anywhere, and is the quickest way to look at it.
//
//   node tools/toss/page.mjs --tools=<folder with esbuild> --out=<folder> [--serve=3111] [--assets=<address>]
//
// Writes index.html and the scripts to --out. With --serve it also answers on that port, files from public/ included.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = new URL("../../", import.meta.url).pathname, arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const esbuild = createRequire(path.join(path.resolve(arg("tools", ROOT)), "noop.js"))("esbuild"), out = path.resolve(arg("out", "/tmp/mind-the-window")), entry = path.resolve(arg("entry", path.join(ROOT, "components/toss/standalone.tsx")));
fs.rmSync(path.join(out, "js"), { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const built = await esbuild.build({ entryPoints: { game: entry }, bundle: true, format: "esm", splitting: true, minify: !process.argv.includes("--dev"), outdir: path.join(out, "js"), jsx: "automatic", target: "es2020", tsconfig: path.join(ROOT, "tsconfig.json"), define: { "process.env.NODE_ENV": '"production"' }, loader: { ".woff2": "file" }, external: ["next/*"], metafile: true, logLevel: "warning", nodePaths: [path.join(ROOT, "node_modules")] });
const css = Object.keys(built.metafile.outputs).some((f) => f.endsWith("game.css"));
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>Mind the Window</title><link rel="icon" href="data:,">${css ? '<link rel="stylesheet" href="js/game.css">' : ""}<style>html,body{margin:0;height:100%;background:#1b140c;overflow:hidden}</style></head><body><div id="root"></div><script>globalThis.__KIB_ASSETS=${JSON.stringify(arg("assets", ""))}</script><script type="module" src="js/game.js"></script></body></html>`);
const js = Object.entries(built.metafile.outputs).filter(([f]) => f.endsWith(".js")).reduce((s, [, o]) => s + o.bytes, 0); console.log(`built ${out}  scripts ${(js / 1024).toFixed(0)} KB before squeezing`);
const port = arg("serve"); if (port) {
  const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".json": "application/json", ".wasm": "application/wasm" };
  http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname); for (const base of [out, path.join(ROOT, "public")]) { const f = path.join(base, p === "/" ? "index.html" : p); if (f.startsWith(base) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { "content-type": type[path.extname(f)] ?? "application/octet-stream", "cache-control": "no-store" }); fs.createReadStream(f).pipe(r); return; } } r.writeHead(404); r.end(); }).listen(Number(port), () => console.log(`http://localhost:${port}`));
}
