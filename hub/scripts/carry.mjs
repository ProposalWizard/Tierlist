// Puts the site's own files inside the server, so one upload sends everything. Cloudflare's usual way needs a second, short-lived key for the
// files, and the cloud machines we deploy from can only ever send our one account key.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json", ".txt": "text/plain; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".zip": "application/zip", ".wasm": "application/wasm" };
const walk = (d, at = "") => readdirSync(join(d, at), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d, `${at}/${e.name}`) : [`${at}/${e.name}`]));
/** web/public/_headers: a path (with * for anything) and the lines under it. */
const headRules = (t) => { const out = []; for (const l of t.split("\n")) { if (/^\S/.test(l) && !l.startsWith("#")) out.push([new RegExp(`^${l.trim().replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`), {}]); else if (l.trim() && out.length) { const i = l.indexOf(":"); out.at(-1)[1][l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); } } return out; };

export function carry(root) {
  const from = join(root, "dist/client"), to = join(root, "dist/hub"), box = join(to, "site"); rmSync(box, { recursive: true, force: true }); mkdirSync(box, { recursive: true });
  const rules = headRules(readFileSync(join(from, "_headers"), "utf8")), files = walk(from).filter((f) => f !== "/_headers" && !/\/\./.test(f)).sort(), imports = [], table = [];
  files.forEach((f, i) => {
    const b = readFileSync(join(from, f)); writeFileSync(join(box, `${i}.bin`), b); imports.push(`import f${i} from "./site/${i}.bin";`);
    const h = { "content-type": TYPES[extname(f)] ?? "application/octet-stream", "cache-control": "public, max-age=0, must-revalidate", ...Object.assign({}, ...rules.filter(([re]) => re.test(f)).map(([, x]) => x)), etag: `"${createHash("sha256").update(b).digest("hex").slice(0, 20)}"` };
    table.push(`  ${JSON.stringify(f)}: [f${i}, ${JSON.stringify(h)}]`);
  });
  writeFileSync(join(to, "main.js"), `// Made by scripts/carry.mjs. The server, with the site's own files inside it.
import app from "./index.js"; export { Directory, Space } from "./index.js";
${imports.join("\n")}
const FILES = {
${table.join(",\n")}
};
function site(req) {
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("This address only shows pages.", { status: 405, headers: { allow: "GET, HEAD" } });
  let p = new URL(req.url).pathname; try { p = decodeURIComponent(p); } catch { /* shown as the front page */ }
  const f = Object.hasOwn(FILES, p) ? FILES[p] : p.startsWith("/assets/") ? null : FILES["/index.html"]; if (!f) return new Response("That file is from an older version. Reload the page.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  if (req.headers.get("if-none-match")?.replaceAll("W/", "").split(/\\s*,\\s*/).includes(f[1].etag)) return new Response(null, { status: 304, headers: f[1] });
  return new Response(req.method === "HEAD" ? null : f[0], { headers: f[1] });
}
export default { ...app, fetch: (req, env, ctx) => app.fetch(req, { ...env, ASSETS: { fetch: site } }, ctx) };
`);
  const c = join(to, "wrangler.json"), conf = JSON.parse(readFileSync(c, "utf8")); delete conf.assets; conf.main = "main.js"; conf.no_bundle = true; conf.rules = [{ type: "ESModule", globs: ["**/*.js", "**/*.mjs"] }, { type: "Data", globs: ["**/*.bin"] }]; writeFileSync(c, JSON.stringify(conf));
  return files.length;
}
