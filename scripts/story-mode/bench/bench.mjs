/**
 * THE STORY BENCH: the real story mode, 3D places, words and all, without running the website (about 0.5 GB instead of
 * 3, ready in seconds). film.mjs and stills.mjs use it; `node scripts/story-mode/bench/bench.mjs [port]` just keeps it
 * open to look at in a browser. The same idea as scripts/talk/bench (which it borrows its browser and stand-ins from).
 * BORROW=/home/user/wt/story-match: with the files another workspace has changed and nobody has merged yet (only read).
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
export { openBrowser } from "../../talk/bench/bench.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, "../../..");
const req = createRequire(import.meta.url);

function esbuild() {
  for (const f of [process.env.ESBUILD, path.join(root, "node_modules/esbuild")].filter(Boolean)) if (fs.existsSync(path.join(f, "package.json"))) return req(f);
  const npx = path.join(os.homedir(), ".npm/_npx");
  for (const d of fs.existsSync(npx) ? fs.readdirSync(npx) : []) { const f = path.join(npx, d, "node_modules/esbuild"); if (fs.existsSync(path.join(f, "package.json"))) return req(f); }
  throw new Error("esbuild not found: run `npx tsx --version` once (it brings it), or set ESBUILD=<folder>");
}

const CSS_FROM = ["components/star/storyMode", "components/star/talk", "components/admin", "app/star-story-mode-dev", "app/globals.css", "tailwind.config.ts"];
function newest(p) {
  const f = path.join(root, p), s = fs.statSync(f, { throwIfNoEntry: false });
  if (!s) return 0;
  if (!s.isDirectory()) return s.mtimeMs;
  return fs.readdirSync(f, { withFileTypes: true }).reduce((m, e) => Math.max(m, e.isDirectory() ? newest(path.join(p, e.name)) : /\.(tsx?|css)$/.test(e.name) ? fs.statSync(path.join(f, e.name)).mtimeMs : 0), 0);
}
function tailwind() {
  const out = path.join(os.tmpdir(), `storybench-tw-${Buffer.from(root).toString("hex").slice(-12)}.css`);
  const made = fs.statSync(out, { throwIfNoEntry: false })?.mtimeMs ?? 0;
  if (made < Math.max(...CSS_FROM.map(newest))) {
    execFileSync(process.execPath, [path.join(root, "node_modules/tailwindcss/lib/cli.js"), "-c", "tailwind.config.ts", "-i", "app/globals.css", "-o", out, "--content", "./components/star/*.tsx,./components/star/storyMode/**/*.tsx,./components/star/talk/**/*.tsx,./components/admin/**/*.tsx,./app/star-story-mode-dev/**/*.tsx"], { cwd: root, stdio: "ignore" });
  }
  return out;
}

const TYPES = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".glb": "model/gltf-binary", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".woff2": "font/woff2" };
const ANTON = path.join(root, "scripts/film/light/anton.woff2");

/** Another workspace's changed files, copied as they are now, as { path here → the copy }. */
function borrowed(out) {
  const from = process.env.BORROW, map = new Map();
  if (!from) return map;
  const git = (...a) => execFileSync("git", ["-C", from, ...a], { encoding: "utf8" }).split("\n").filter(Boolean);
  const base = git("merge-base", "Harry", "HEAD")[0];
  for (const f of new Set([...git("diff", "--name-only", base), ...git("ls-files", "-o", "--exclude-standard")]))
    if (/^(lib|components|app)\//.test(f) && fs.existsSync(path.join(from, f))) { const c = path.join(out, "theirs", f); fs.mkdirSync(path.dirname(c), { recursive: true }); fs.copyFileSync(path.join(from, f), c); map.set(path.join(root, f), c); }
  console.log(`borrowed from ${from}: ${map.size} files`);
  return map;
}
const EXT = ["", ".ts", ".tsx", ".json", "/index.ts"];

/** Build it and serve it. Returns its address and a close(). */
export async function openBench(port = 0) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "storybench-"));
  const shim = path.join(here, "shims.tsx"), theirs = borrowed(out);
  await esbuild().build({
    entryPoints: [path.join(here, "main.tsx")], bundle: true, splitting: true, format: "esm", outdir: out, logLevel: "error", jsx: "automatic", target: "es2022",
    tsconfig: path.join(root, "tsconfig.json"), nodePaths: [path.join(root, "node_modules")], define: { "process.env.NODE_ENV": '"development"' },
    loader: { ".mp3": "dataurl", ".png": "dataurl", ".webp": "dataurl", ".woff2": "dataurl", ".svg": "dataurl" },
    plugins: [{ name: "borrow", setup(b) {
      if (!theirs.size) return;
      b.onResolve({ filter: /^(\.|@\/)/ }, (a) => {
        const want = a.path.startsWith("@/") ? path.join(root, a.path.slice(2)) : path.resolve(a.resolveDir, a.path);
        for (const e of EXT) if (theirs.has(want + e)) return { path: want + e };
        return undefined;
      });
      b.onLoad({ filter: /\.(tsx?|json|css)$/ }, (a) => (theirs.has(a.path) ? { contents: fs.readFileSync(theirs.get(a.path)), loader: path.extname(a.path).slice(1), resolveDir: path.dirname(a.path) } : undefined));
    } }, { name: "no-next", setup(b) {
      // a picture named in a stylesheet comes from /public when the page asks for it
      b.onResolve({ filter: /^\// }, (a) => (a.kind === "url-token" ? { path: a.path, external: true } : undefined));
      b.onResolve({ filter: /^next\/(dynamic|font\/google|font\/local|navigation|link|image)$/ }, (a) => ({ path: a.path, namespace: "no-next" }));
      b.onLoad({ filter: /.*/, namespace: "no-next" }, (a) => ({ loader: "js", resolveDir: here, contents:
        a.path === "next/link" ? `export { Link as default } from ${JSON.stringify(shim)};` : a.path === "next/image" ? `export { Image as default } from ${JSON.stringify(shim)};`
        : a.path === "next/font/local" ? `export { Anton as default } from ${JSON.stringify(shim)};` : `export * from ${JSON.stringify(shim)}; export { default } from ${JSON.stringify(shim)};` }));
    } }],
  });
  const css = tailwind();
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>@font-face{font-family:Anton;src:url(/__b/anton.woff2) format("woff2")}:root{--font-pitch:Anton}</style><link rel="stylesheet" href="/__b/tw.css"><link rel="stylesheet" href="/__b/main.css"><body class="font-sans bg-gray-950 text-gray-100" style="margin:0;min-height:100vh"><div id="root"></div><script>window.process={env:{}}</script><script type="module" src="/__b/main.js"></script></body></html>`;
  const server = http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (/^\/(?:star-story-mode-dev\/?)?$/.test(u)) { r.setHeader("content-type", "text/html"); return r.end(html); }
    const f = u === "/__b/tw.css" ? css : u === "/__b/anton.woff2" ? ANTON : u.startsWith("/__b/") ? path.join(out, u.slice(5)) : path.join(root, "public", u);
    if (f !== css && f !== ANTON && !f.startsWith(out) && !f.startsWith(path.join(root, "public"))) { r.statusCode = 403; return r.end(); }
    fs.readFile(f, (e, b) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", TYPES[path.extname(f)] ?? "application/octet-stream"); r.end(b); });
  });
  await new Promise((ok, no) => { server.on("error", no); server.listen(port, "127.0.0.1", ok); });
  return { base: `http://127.0.0.1:${server.address().port}`, close() { server.close(); server.closeAllConnections?.(); fs.rmSync(out, { recursive: true, force: true }); } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const b = await openBench(Number(process.argv[2] ?? 3125));
  console.log(`the story bench is open: ${b.base}/star-story-mode-dev`);
}
