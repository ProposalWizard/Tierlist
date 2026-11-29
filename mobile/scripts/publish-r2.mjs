/**
 * mobile/scripts/publish-r2.mjs — put the packed game (mobile/www) on the test link.
 *
 *   CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node mobile/scripts/publish-r2.mjs [--bucket kib-packed-test] [--dry]
 *
 * Why this exists (Harry, 28 Nov 2026): the test link on a phone must always
 * show the CURRENT game, not a copy from the day someone uploaded it. The
 * .github/workflows/publish-test-link.yml workflow runs this after every push
 * to main. It is also how new game files will reach the phone app later
 * (live updates read the same bucket).
 *
 * Only changed files are sent: a manifest (manifest.json in the bucket) keeps
 * a hash per file. Files that no longer exist are deleted. Writes version.json
 * (commit, time) so the page, a phone and the team can see which build is live.
 * Uses Cloudflare's REST API with an API token, no other tools needed.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const MOBILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WWW = path.join(MOBILE, "www");
const argv = process.argv.slice(2);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const BUCKET = val("--bucket", "kib-packed-test");
const DRY = argv.includes("--dry");
// TOKEN "proxy-injected" = a cloud session whose network adds the real key itself (no header sent).
const TOKEN = process.env.CLOUDFLARE_API_TOKEN, ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!TOKEN || !ACCOUNT) { console.error("Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID."); process.exit(1); }
if (!fs.existsSync(path.join(WWW, "index.html"))) { console.error("No mobile/www: run the pack and `node mobile/scripts/build-www.mjs` first."); process.exit(1); }

const API = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/r2/buckets/${BUCKET}/objects/`;
const CT = { ".wasm": "application/wasm", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".webp": "image/webp", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".woff2": "font/woff2", ".hdr": "application/octet-stream", ".mp3": "audio/mpeg", ".css": "text/css", ".html": "text/html; charset=utf-8", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".wav": "audio/wav", ".mp4": "video/mp4", ".bin": "application/octet-stream" };
const typeOf = (k) => CT[path.extname(k).toLowerCase()] ?? "application/octet-stream";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const enc = (k) => k.split("/").map(encodeURIComponent).join("/");

async function api(method, key, body, headers = {}) {
  for (let t = 0; t < 8; t++) {
    const r = await fetch(API + enc(key), { method, headers: { ...(TOKEN === "proxy-injected" ? {} : { Authorization: `Bearer ${TOKEN}` }), ...headers }, body });
    if (r.status === 429 || r.status >= 500) { await sleep(2000 + t * 4000); continue; }
    return r;
  }
  throw new Error(`${method} ${key}: kept failing`);
}

// What is on the phone link now (the manifest left by the last publish).
let remote = {};
{
  const r = await api("GET", "manifest.json");
  if (r.ok) { try { remote = await r.json(); } catch { remote = {}; } }
}

// What we have now.
const local = {};
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else { const k = path.relative(WWW, f).split(path.sep).join("/"); if (k === "_headers") continue; local[k] = crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex"); } } };
walk(WWW);
local["robots.txt"] = "robots-v1"; // keeps search engines away

// --seed: the bucket already holds exactly these files (a first upload made by hand): only write the manifest.
const changed = argv.includes("--seed") ? [] : Object.keys(local).filter((k) => remote[k] !== local[k]);
const gone = Object.keys(remote).filter((k) => !(k in local) && k !== "manifest.json" && k !== "version.json");
console.log(`files ${Object.keys(local).length} · to send ${changed.length} · to delete ${gone.length}${DRY ? " (dry run)" : ""}`);
if (DRY) process.exit(0);

let done = 0, failed = [];
const queue = [...changed];
async function worker() {
  while (queue.length) {
    const k = queue.pop();
    try {
      const body = k === "robots.txt" ? "User-agent: *\nDisallow: /\n" : fs.readFileSync(path.join(WWW, k));
      const r = await api("PUT", k, body, { "Content-Type": k === "robots.txt" ? "text/plain" : typeOf(k) });
      if (!r.ok) throw new Error(String(r.status));
    } catch (e) { failed.push(`${k} (${e.message})`); }
    if (++done % 500 === 0) console.log(`sent ${done}/${changed.length}`);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
for (const k of gone) { try { await api("DELETE", k); } catch { /* an old file left behind is harmless */ } }
if (failed.length) { console.error(`FAILED ${failed.length}:\n` + failed.slice(0, 20).join("\n")); process.exit(1); }

const version = { commit: process.env.GITHUB_SHA ?? process.env.COMMIT ?? "local", at: new Date().toISOString(), files: Object.keys(local).length };
const must = async (key, obj) => {
  const r = await api("PUT", key, JSON.stringify(obj), { "Content-Type": "application/json" });
  if (!r.ok) { console.error(`could not write ${key}: ${r.status} ${(await r.text()).slice(0, 200)}`); process.exit(1); }
};
await must("version.json", version);
await must("manifest.json", local); // last: a run that stopped early leaves the old manifest, so the next run sends what is missing
console.log(`published: ${version.files} files, build ${String(version.commit).slice(0, 7)} at ${version.at}`);
