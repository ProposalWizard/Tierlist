// Football Chess as a plain folder, with no Next.js: open it on a phone, or put it on any page.
//
//   node tools/footballchess/page.mjs --tools=<folder with esbuild> --out=<folder> [--serve=3171]
//
// Writes index.html, js/ and the game's own files to --out, every address relative. With --serve it also answers on that port.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

// the name is written in one place: lib/footballchess/name.ts
const NAME = /NAME = "([^"]+)"/.exec(fs.readFileSync(new URL("../../lib/footballchess/name.ts", import.meta.url), "utf8"))[1];
const ROOT = new URL("../../", import.meta.url).pathname, arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const esbuild = createRequire(path.join(path.resolve(arg("tools", ROOT)), "noop.js"))("esbuild"), out = path.resolve(arg("out", "/tmp/football-chess")), pub = path.join(ROOT, "public");
const modules = [path.join(ROOT, "node_modules"), path.join(ROOT, "../../../node_modules")].filter((d) => fs.existsSync(d));
fs.rmSync(path.join(out, "js"), { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const built = await esbuild.build({ entryPoints: { game: path.join(ROOT, "components/footballchess/standalone.tsx"), think: path.join(ROOT, "lib/footballchess/worker.ts") }, bundle: true, format: "iife", minify: !process.argv.includes("--dev"), outdir: path.join(out, "js"), jsx: "automatic", target: "es2020", tsconfig: path.join(ROOT, "tsconfig.json"), define: { "process.env.NODE_ENV": '"production"' }, external: ["next/*"], metafile: true, logLevel: "warning", nodePaths: modules });
// Claude's pages hand out a 3D file as a download, which some phones never deliver to the page. Here it travels as plain text and is turned back on arrival.
const TEXT = `(()=>{const F=globalThis.fetch.bind(globalThis);globalThis.fetch=(q,o)=>{const u=String(q&&q.url||q);return/\\.glb$/.test(u)?F(u+".txt",o&&o.signal?{signal:o.signal}:undefined).then(r=>{if(!r.ok)throw new Error("not found");return r.text()}).then(t=>{const s=atob(t.trim()),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return new Response(b.buffer)}):F(q,o)}})()`;
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>${NAME}</title><link rel="icon" href="data:,"><link rel="stylesheet" href="js/game.css"><style>html,body{margin:0;height:100%;background:#0c1d20;overflow:hidden}</style></head><body><div id="root"></div><script>globalThis.__KIB_ASSETS="."</script><script>${TEXT}</script><script src="js/game.js"></script></body></html>`);
const take = (from) => { const to = path.join(out, from); if (fs.existsSync(path.join(pub, from))) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(path.join(pub, from), to, { recursive: true }); } };
for (const f of ["goal-net", "crowd-cheer-stadium", "crowd-groan", "whistle-start", "whistle-full"]) take(`sfx/${f}.mp3`);
take("footballchess"); for (const g of ["men", "table", ...fs.readdirSync(path.join(pub, "footballchess/who")).filter((f) => f.endsWith(".glb")).map((f) => `who/${f.slice(0, -4)}`)]) { const f = path.join(out, `footballchess/${g}.glb`); fs.writeFileSync(`${f}.txt`, fs.readFileSync(f).toString("base64")); fs.rmSync(f); } // the picture
const all = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()), js = Object.entries(built.metafile.outputs).filter(([f]) => f.endsWith(".js")).reduce((s, [, o]) => s + o.bytes, 0);
console.log(`built ${out}: ${all.length} files, ${(all.reduce((n, e) => n + fs.statSync(path.join(e.parentPath ?? e.path, e.name)).size, 0) / 1e6).toFixed(2)} MB, of which script ${(js / 1024).toFixed(0)} KB`);
const port = arg("serve"); if (port) {
  const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".json": "application/json", ".wasm": "application/wasm" };
  http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(out, p === "/" ? "index.html" : p); if (f.startsWith(out) && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { "content-type": type[path.extname(f)] ?? "application/octet-stream", "cache-control": "no-store" }); fs.createReadStream(f).pipe(r); } else { r.writeHead(404); r.end(); } }).listen(Number(port), () => console.log(`http://localhost:${port}`));
}
