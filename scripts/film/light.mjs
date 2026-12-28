#!/usr/bin/env node
/**
 * A LIGHT COPY OF THE CAREER GAME, for looking at screens (25 Dec 2026).
 *
 *   node scripts/film/light.mjs [port]        →  http://localhost:<port>/road-to-the-golden-ball
 *
 * `next dev` needs about 6 GB and a minute per compile; with two of them up this machine stops. This bundles the same
 * page with esbuild (the one tsx brings) in a few seconds and serves it with public/ and the game's own API routes.
 * It is the same game code: only next/link, next/image, next/dynamic and next/font are stand-ins (light/next-stub.tsx).
 * Test pages too: name them after the port (star-goals-gallery-dev star-life-dev), or "all" for every client page (the
 * pages under them come along: /star-3d-bench-dev/scene). ROOT=/path/to/another/copy serves that copy instead of this one.
 * Reload the page after `curl localhost:<port>/_rebuild`. For looks and flow; a release is still checked with `npm run build`.
 */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process"; import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT ?? process.cwd(), PORT = Number(process.argv[2] ?? 3170), HERE = path.join(ROOT, "scripts/film/light");
const WORK = path.join(os.tmpdir(), `kib-light-${PORT}`), OUT = path.join(WORK, "out"), API = path.join(WORK, "api");
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(API, { recursive: true });
const npx = path.join(os.homedir(), ".npm/_npx");
const found = [path.join(ROOT, "node_modules/esbuild"), ...fs.readdirSync(npx).map((d) => path.join(npx, d, "node_modules/esbuild"))].find((d) => fs.existsSync(d));
if (!found) throw new Error("no esbuild: run any `npx tsx` script once first");
const esbuild = createRequire(import.meta.url)(found);
const env = Object.fromEntries((fs.existsSync(path.join(ROOT, ".env.local")) ? fs.readFileSync(path.join(ROOT, ".env.local"), "utf8") : "").split("\n").filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^["']|["']$/g, "")]));
Object.assign(process.env, env); process.env.NODE_ENV = "development";
const STUB = path.join(HERE, "next-stub.tsx");
const stubs = { name: "next-stubs", setup(b) {
  const as = { "next/link": 'export { Link as default } from "S"', "next/image": 'export { Img as default } from "S"', "next/script": 'export { Script as default } from "S"', "next/dynamic": 'export { dynamic as default } from "S"', "next/navigation": 'export * from "S"', "next/font/google": 'export * from "S"', "next/font/local": 'export { font as default } from "S"' };
  b.onResolve({ filter: /^next\/(link|image|script|dynamic|navigation|font\/.*)$/ }, (a) => ({ path: a.path, namespace: "next-stub" }));
  b.onLoad({ filter: /.*/, namespace: "next-stub" }, (a) => ({ contents: as[a.path].replace('"S"', JSON.stringify(STUB)), resolveDir: ROOT, loader: "ts" }));
  b.onResolve({ filter: /^(@sentry\/|posthog-js)/ }, (a) => ({ path: a.path, namespace: "nothing" }));
  b.onLoad({ filter: /.*/, namespace: "nothing" }, () => ({ contents: "const n = new Proxy(function(){}, { get: (_, k) => k === 'then' ? undefined : n, apply: () => n }); module.exports = n;", loader: "js" }));
  b.onResolve({ filter: /^\// }, (a) => (a.kind === "url-token" ? { path: a.path, external: true } : undefined)); // url(/star/x.webp) in the CSS
} };
const asked = process.argv.slice(3), isClient = (d) => { try { return /^\s*["']use client["']/.test(fs.readFileSync(path.join(ROOT, "app", d, "page.tsx"), "utf8")); } catch { return false; } };
/** A page and the pages under it: star-3d-bench-dev, star-3d-bench-dev/scene, … */
const under = (d) => [d, ...fs.readdirSync(path.join(ROOT, "app", d), { withFileTypes: true }).filter((e) => e.isDirectory() && !/[[(]/.test(e.name)).flatMap((e) => under(`${d}/${e.name}`))];
const tests = (asked.includes("all") ? fs.readdirSync(path.join(ROOT, "app")).filter((d) => /-dev$/.test(d) && d !== "star-dev") : asked).flatMap(under).filter(isClient);
fs.writeFileSync(path.join(WORK, "entry.tsx"), `
import React from "react"; import { createRoot } from "react-dom/client";
import "${ROOT}/app/site-look.css"; import "${ROOT}/components/star/ui/kit.css";
const PAGES: Record<string, () => Promise<{ default: React.ComponentType<any> }>> = {${tests.map((d) => `"${d}": () => import("${ROOT}/app/${d}/page")`).join(", ")}};
const root = createRoot(document.getElementById("root")!), test = PAGES[location.pathname.replace(/^\\/|\\/$/g, "")];
if (test) void test().then((m) => root.render(<m.default />));
else void Promise.all([import("${ROOT}/app/star-dev/layout"), import("${ROOT}/app/star-dev/page")]).then(([L, P]) => root.render(<L.default><P.default /></L.default>));`);
async function build() {
  const t = Date.now(); fs.rmSync(OUT, { recursive: true, force: true });
  await esbuild.build({
    entryPoints: { main: path.join(WORK, "entry.tsx") }, bundle: true, splitting: true, format: "esm", outdir: OUT, platform: "browser", target: "es2022", jsx: "automatic",
    logLevel: "error", tsconfig: path.join(ROOT, "tsconfig.json"), nodePaths: [path.join(ROOT, "node_modules")], plugins: [stubs], publicPath: "/_l/",
    loader: { ".woff2": "file", ".webp": "file", ".png": "file", ".jpg": "file", ".svg": "file" },
    define: { "process.env.NODE_ENV": '"development"', "process.env.NEXT_PUBLIC_KIB_LATE_V": '"{}"', "process.env": JSON.stringify(Object.fromEntries(Object.entries(env).filter(([k]) => k.startsWith("NEXT_PUBLIC_")))), global: "globalThis" },
  });
  execFileSync("npx", ["tailwindcss", "-i", "app/globals.css", "-o", path.join(OUT, "tw.css")], { cwd: ROOT, stdio: "ignore" });
  fs.copyFileSync(path.join(HERE, "anton.woff2"), path.join(OUT, "anton.woff2")); // the display font (SIL Open Font License), which Next fetches from Google
  console.log(`built in ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
const routes = new Map();
/** The game's own API route, run in this process (signed out, public reads only). */
async function api(url, q, r) {
  const rel = url.pathname.slice(1), file = path.join(ROOT, "app", rel, "route.ts");
  if (q.method !== "GET" || !fs.existsSync(file)) { r.writeHead(q.method === "GET" ? 404 : 401, { "content-type": "application/json" }); return r.end("{}"); }
  // One build a route, and a file of this copy's own: two asks at once (or two copies) used to read a half-written file.
  if (!routes.has(rel)) routes.set(rel, (async () => {
    const out = path.join(ROOT, "node_modules/.cache/kib-light", `${PORT}_${rel.replace(/\W+/g, "_")}.mjs`);
    await esbuild.build({ entryPoints: [file], bundle: true, format: "esm", platform: "node", outfile: out, packages: "external", tsconfig: path.join(ROOT, "tsconfig.json"), logLevel: "error", plugins: [{ name: "js", setup(b) { b.onResolve({ filter: /^next\/(server|headers)$/ }, (a) => ({ path: a.path + ".js", external: true })); } }] });
    return import(pathToFileURL(out).href);
  })());
  try {
    const { NextRequest } = await import("next/server.js"), res = await (await routes.get(rel)).GET(new NextRequest(url), { params: {} });
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(Buffer.from(await res.arrayBuffer()));
  } catch (e) { r.writeHead(500, { "content-type": "application/json" }); r.end(JSON.stringify({ error: String(e?.message ?? e).slice(0, 200) })); }
}
const types = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".wasm": "application/wasm", ".hdr": "application/octet-stream" };
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Road to the Golden Ball (light copy)</title><link rel="stylesheet" href="/_l/tw.css"><link rel="stylesheet" href="/_l/main.css"><style>@font-face{font-family:Anton;src:url(/_l/anton.woff2) format("woff2")}:root,body{--font-pitch:Anton}.light-anton{font-family:Anton,sans-serif}</style></head><body><div id="root"></div><script type="module" src="/_l/main.js"></script></body></html>`;
await build();
http.createServer(async (q, r) => {
  const url = new URL(q.url, `http://localhost:${PORT}`), u = decodeURIComponent(url.pathname);
  if (u === "/_rebuild") { try { await build(); r.end("ok\n"); } catch (e) { r.writeHead(500); r.end(String(e.message).slice(0, 2000)); } return; }
  if (u.startsWith("/api/")) return api(url, q, r);
  const f = u.startsWith("/_l/") ? path.join(OUT, u.slice(4)) : path.join(ROOT, "public", u);
  if (!path.extname(u)) { r.writeHead(200, { "content-type": "text/html" }); return r.end(html); }
  if (!f.startsWith(OUT) && !f.startsWith(path.join(ROOT, "public"))) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": types[path.extname(f)] ?? "application/octet-stream", "cache-control": "no-store" }); r.end(b); });
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}/road-to-the-golden-ball`));
