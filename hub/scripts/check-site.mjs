#!/usr/bin/env node
// Looks at the finished site, the way it goes to Cloudflare, for what the development site can't show: secrets left in the built files, the
// headers of every kind of answer, and the page source when somebody has typed script into every field.
//   node scripts/check-site.mjs [--port 5199]    builds it, runs it on this machine only, looks and stops again (half a minute)
//   --built                                      doesn't build it first, looks at the dist/ that is there
// Its people are made up, what it keeps is only in memory, and every call it makes to another service is refused.
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { carry } from "./carry.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), HUB = join(ROOT, "dist/hub"), at = process.argv.indexOf("--port"), port = at > 0 ? Number(process.argv[at + 1]) : 5199, site = `http://127.0.0.1:${port}`, t0 = Date.now();
let bad = 0, n = 0; const ok = (name, yes, more = "") => { n++; if (!yes) bad++; console.log(`${yes ? "ok  " : "FAIL"} ${name}${yes ? "" : `  ${String(more).slice(0, 300)}`}`); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The settings of a development site would get into the build.
for (const k of ["HUB_DEV_PORT", "HUB_DEV_DATA", "HUB_DEV_SETUP_KEY", "HUB_DEV_PASSWORD", "HUB_PRETEND"]) delete process.env[k];
if (!process.argv.includes("--built")) { const r = spawnSync(join(ROOT, "node_modules/.bin/vite"), ["build"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status !== 0) { console.log(`${r.stdout}${r.stderr}`.slice(-3000)); process.exit(1); } carry(ROOT); }

// what is inside the files
const SECRETS = {
  "a private key": /-----BEGIN [A-Z ]*PRIVATE KEY-----/, "a signed token": /eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/, "a key of the hub": /\bhub[crt]?_(?=[\w-]*\d)[A-Za-z0-9_-]{30,}/, "something of the development site": /local-development-|three-random-words/,
  "a key of another service": /\b(?:sk-(?:ant-)?[\w-]{24,}|[sr]k_(?:live|test)_\w{16,}|whsec_[\w+/=]{16,}|gh[pousr]_\w{30,}|github_pat_\w{30,}|xox[abprs]-[\w-]{12,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|GOCSPX-[\w-]{20,}|ya29\.[\w-]{20,}|EAA[A-Za-z0-9]{80,})/,
};
const files = readdirSync(join(ROOT, "dist"), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)), words = files.map((f) => [relative(ROOT, f), readFileSync(f, "latin1")]), conf = JSON.parse(readFileSync(join(HUB, "wrangler.json"), "utf8"));
for (const [what, shape] of Object.entries(SECRETS)) { const f = words.find(([, t]) => shape.test(t)); ok(`${what} is in none of the ${files.length} built files`, !f, f?.[0]); }
ok("our own code doesn't go along in a map", !files.some((f) => f.endsWith(".map")) && !words.some(([f, t]) => f.endsWith(".js") && /^\/\/# sourceMappingURL=/m.test(t))); ok("only the address and the plan go along as settings", Object.keys(conf.vars ?? {}).every((k) => k === "SITE" || k === "PLAN") && /^https:/.test(conf.vars?.SITE), Object.keys(conf.vars ?? {}));

// running it, with made-up people
const { Miniflare, convertV4MiniflareOptions } = createRequire(import.meta.url)("miniflare"), read = (type) => (f) => ({ type, path: join(HUB, f), contents: readFileSync(join(HUB, f), type === "Data" ? undefined : "utf8") });
const mf = new Miniflare(convertV4MiniflareOptions({ host: "127.0.0.1", port, cf: false, workers: [{
  name: "hub", modulesRoot: HUB, modules: [...["main.js", ...readdirSync(HUB).filter((f) => f.endsWith(".js") && f !== "main.js")].map(read("ESModule")), ...readdirSync(join(HUB, "site")).map((f) => read("Data")(`site/${f}`))], compatibilityDate: conf.compatibility_date, compatibilityFlags: conf.compatibility_flags,
  bindings: { SITE: site, PLAN: "free", HUB_SECRET: "made-up-for-this-check-and-nothing-else", HUB_SETUP_KEY: "local-development-setup-key-0000" }, durableObjects: { DIRECTORY: { className: "Directory", useSQLite: true }, SPACE: { className: "Space", useSQLite: true } }, r2Buckets: ["MEDIA"], outboundService: () => new Response("Nothing leaves this machine.", { status: 599 }),
}] })); await mf.ready;
try {
  const { call, fill, signIn } = await import("./sample.mjs"); await fill(site, { empty: true }); const H = { cookie: await signIn(site, "harry") }, L = { cookie: await signIn(site, "leo") }, ask = async (what, with_) => (await call(site, "/api/hub/ask", { do: what, with: with_ }, H)).value;
  const spaces = (await (await fetch(`${site}/api/me`, { headers: H })).json()).value.spaces, kib = spaces.find((s) => s.name === "Knowitball").id, run = async (what, with_) => (await call(site, `/api/s/${kib}/run`, { do: what, with: with_ }, H)).value;
  const get = async (path, o = {}) => { const r = await fetch(site + path, { redirect: "manual", signal: AbortSignal.timeout(20_000), ...o }), h = (k) => r.headers.get(k) ?? ""; return { status: r.status, h, html: /^text\/html/.test(h("content-type")), text: await r.text() }; };

  // headers
  for (const p of ["/", "/knowitball/plan", "/in/abcdefghijklmnop", "/save?url=https://x.test/a", "/nothing/here", "//evil.example/x", "/authorize", "/authorize?client_id=x&redirect_uri=https://evil.example", "/connect/pick", "/connect/youtube?code=1&state=2", "/connect/nothing"]) {
    const r = await get(p), csp = r.h("content-security-policy"); if (!r.html) { ok(`${p}: leads nowhere else`, !/^(https?:)?\/\//.test(r.h("location").replace(site, "")), r.h("location")); continue; }
    ok(`${p}: no other website can put it in a frame`, /frame-ancestors 'none'/.test(csp) && /^deny$/i.test(r.h("x-frame-options"))); ok(`${p}: only the scripts of the hub run`, /default-src|script-src/.test(csp) && !/unsafe-eval|script-src[^;]*('unsafe-inline'|\*|https?:)/.test(csp), csp || "no rule"); ok(`${p}: the browser goes by the type it is told`, r.h("x-content-type-options") === "nosniff");
  }
  for (const p of ["/api/ping", "/api/me", "/api/nothing", "/mcp", "/.well-known/oauth-protected-resource", "/hook/service", "/m/x", "/u/x", "/sw.js", "/hub.mjs"]) for (const method of ["GET", "OPTIONS"]) { const r = await get(p, { method, headers: { origin: "https://evil.example", "access-control-request-method": "POST" } }); ok(`${method} ${p}: other websites can't read it`, !r.h("access-control-allow-origin")); }
  for (const p of ["/api/me", "/knowitball/plan"]) ok(`${p}: stays in no browser and no server on the way`, /no-store/.test((await get(p, { headers: H })).h("cache-control")));
  for (const p of ["/_headers", "/.vite/manifest.json", "/wrangler.json", "/main.js", "/site/0.bin", "/.dev.vars", "/worker/index.ts", "/%2e%2e%2fmain.js"]) { const r = await get(p); ok(`${p}: nothing of the inside`, r.html || r.status >= 400, r.text.slice(0, 80)); }
  const js = readdirSync(join(ROOT, "dist/client/assets")).find((f) => /^index-.*\.js$/.test(f)), one = await get(`/assets/${js}`), old = await get("/assets/from-an-older-version.js"); ok("the program is kept by the browser", /javascript/.test(one.h("content-type")) && /immutable/.test(one.h("cache-control"))); ok("a file of an older version is gone, not a page", old.status === 404 && !old.html);

  // the page source, with script in every field
  const X = "</script><script>__hit(1)</script><img src=x onerror=__hit(1)><!--", T = X.slice(0, 40), v = await run("video.create", { kind: "short", title: X, series: T, hook: T, audience: T }), page = await run("doc.save", { kind: "page", title: X, body: X }), b = await run("board.create", { title: X });
  await run("video.update", { id: v.id, note: X }); await run("doc.save", { videoId: v.id, body: X }); const up = (await call(site, `/api/s/${kib}/upload`, { name: `${X}.mp4`, type: "video/mp4", bytes: 1000, what: { to: "version", videoId: v.id }, one: true }, H)).value; await fetch(up.url, { method: "PUT", body: Buffer.alloc(1000, 7), headers: { "content-type": "video/mp4" } });
  await run("note.add", { videoId: v.id, versionId: (await run("video.get", { id: v.id })).versions[0].id, text: X }); await run("board.put", { boardId: b.id, items: [{ kind: "note", x: 0, y: 0, w: 200, h: 100, data: { text: X } }] }); await run("swipe.save", { url: "https://example.com/a", title: X, note: X, tags: [T], author: T });
  await run("account.add", { platform: "other", name: X, handle: T, url: "https://example.com/", byHand: true }); await run("group.save", { name: T }); await run("partner.save", { name: X, idea: X }); await run("ask.create", { kind: "other", videoId: v.id, text: X }); await run("view.save", { name: T, screen: "plan", data: { q: T } }); await ask("keys.create", { space: kib, label: T, kind: "bot", job: "helper" });
  const box = (t) => /<script type="application\/json" id="start">([\s\S]*?)<\/script>/.exec(t), at = `/knowitball/video/${v.id}`; let seen = 0;
  for (const p of ["/knowitball/plan", at, `${at}?tab=board`, `${at}?tab=review`, `${at}?tab=post`, `/knowitball/page/${page.id}`, `/knowitball/board/${b.id}`, "/knowitball/swipe", "/knowitball/swipe?view=partners", "/knowitball/calendar", "/knowitball/library", "/knowitball/results", "/knowitball/accounts", "/knowitball/settings"]) {
    const { text } = await get(p, { headers: H }), m = box(text); let read = false; try { JSON.parse(m[1]); read = true; } catch { /* broken */ } if (m?.[1].includes("__hit")) seen++;
    ok(`${p.replace(v.id, "<video>").replace(page.id, "<page>").replace(b.id, "<board>")}: words can't end the box they stand in`, read && !m[1].includes("<") && !text.replace(m[0], "").includes("__hit") && text.match(/<script\b/g).length === 2, text.slice(0, 200));
  }
  ok("and those words really were in there", seen >= 5, seen);
  for (const [who, head] of [["a stranger", {}], ["a made-up cookie", { cookie: `${H.cookie.split("=")[0]}=${"a".repeat(43)}` }]]) ok(`${who}: the page holds nothing of the profile`, !(await get(at, { headers: head })).text.includes("__hit"));
  const own = await get("/harry/plan", { headers: L }); ok("somebody who isn't in a profile: the page says nothing about it", !own.text.includes('"said"') && !own.text.includes(spaces.find((s) => s.name === "Harry").id));
  for (const p of [`/knowitball/plan?tab=${encodeURIComponent(X)}`, `/${encodeURIComponent(X)}/plan`, `/knowitball/video/${encodeURIComponent(X)}`, "/knowitball/__proto__", "/knowitball/constructor?tab=constructor"]) { const { text } = await get(p, { headers: H }), m = box(text); ok(`${p.slice(0, 40)}: the address isn't written into the page`, !text.replace(m?.[0] ?? "", "").includes("__hit") && !(m?.[1] ?? "").includes("<") && text.length > 500); }

  // The development server doesn't pass the end of a line on, so this can only be seen here.
  const heard = [], ws = new WebSocket(`${site.replace("http", "ws")}/api/s/${kib}/live`, { headers: { ...L, origin: site } }), change = async (note) => { heard.length = 0; await run("video.update", { id: v.id, note }); await sleep(800); return heard.length; }; ws.onmessage = (m) => heard.push(m.data); await new Promise((r) => { ws.onopen = ws.onerror = r; });
  const before = await change("one"), leo = (await ask("people.list", { space: kib })).people.find((p) => p.name === "Leo"); await ask("people.remove", { space: kib, personId: leo.id }); await sleep(300); const after = await change("two"); ok("a page that is still open hears nothing more once its person is taken out", before > 0 && after === 0 && ws.readyState !== WebSocket.OPEN, `${before} before, ${after} after`);
} finally { await mf.dispose(); }
console.log(`\n${n - bad} of ${n} passed in ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
