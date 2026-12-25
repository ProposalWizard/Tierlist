// Pretend platforms for a developer's machine, so posting, joining accounts and reading numbers can be tried without touching
// a real account. The hub calls http://127.0.0.1:<port>/<the real host name>/<the real path> (see Engine.host).
// Each file beside this one that exports `hosts` adds some: export const hosts = { "graph.facebook.com": async (req, url, ctx) => Response };
// `url` has the real path and query, `ctx.base` is this server's own address, `ctx.save` is an object kept while it runs.
// GET /_/log shows every request so far, POST /_/set {…} changes how they behave (for example {"google":{"quota":true}}).
// `ctx.now()` is the time they live in: the real one, or {"now": <ms>} when a test moves the clock.
// One-off trouble for any of them: {"next":[{"match":"^POST graph.facebook.com/.*/media_publish","do":"cut-after"}]}. `do` is "cut-before" (it never
// arrives), "cut-after" (it is done, but the answer is lost) or an answer of its own {"status":500,"body":{…}}. `skip`: let that many pass first. `times`: 1 unless said.
import { createServer } from "node:http";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));

/** What should go wrong with this request, if anything. */
function trouble(how, line) {
  const l = Array.isArray(how.next) ? how.next : [], i = l.findIndex((t) => new RegExp(t.match).test(line)); if (i < 0) return null;
  const t = l[i]; if (t.skip > 0) { t.skip--; return null; } t.times = (t.times ?? 1) - 1; if (t.times <= 0) l.splice(i, 1); return t.do;
}
export const startPretend = async (port) => (await pretend(port)).base;
/** The same, with a handle for tests: what is kept, how it behaves, and a way to stop it. */
export async function pretend(port) {
  const hosts = {}, ctx = { base: "", save: {}, how: {}, log: [], now: () => Number(ctx.how.now ?? Date.now()) }; let base = `http://127.0.0.1:${port}`; ctx.base = base;
  for (const f of readdirSync(here)) if (f.endsWith(".mjs") && f !== "index.mjs" && existsSync(join(here, f))) Object.assign(hosts, (await import(pathToFileURL(join(here, f)).href)).hosts ?? {});
  const server = createServer(async (q, s) => {
    const chunks = []; for await (const c of q) chunks.push(c); const body = Buffer.concat(chunks), at = new URL(q.url, base), [, host, ...rest] = at.pathname.split("/");
    const send = async (r) => { s.statusCode = r.status; r.headers.forEach((v, k) => s.setHeader(k, v)); s.end(Buffer.from(await r.arrayBuffer())); };
    try {
      if (host === "_") { if (rest[0] === "log") return void (await send(Response.json(ctx.log))); if (rest[0] === "set") { Object.assign(ctx.how, JSON.parse(body.toString() || "{}")); return void (await send(Response.json(ctx.how))); } if (rest[0] === "save") return void (await send(Response.json(ctx.save))); }
      const go = hosts[host]; ctx.log.push({ at: Date.now(), method: q.method, host, path: `/${rest.join("/")}`, query: Object.fromEntries(at.searchParams), type: q.headers["content-type"] ?? null, bytes: body.length, body: body.length < 20000 && !/video|image|octet/.test(q.headers["content-type"] ?? "") ? body.toString() : null }); if (ctx.log.length > 2000) ctx.log.splice(0, 500);
      if (!go) return void (await send(Response.json({ error: `no pretend ${host}` }, { status: 501 })));
      const bad = trouble(ctx.how, `${q.method} ${host}/${rest.join("/")}`); if (bad === "cut-before") return void s.destroy(); if (bad?.status) return void (await send(Response.json(bad.body ?? {}, { status: bad.status, headers: bad.headers ?? {} })));
      const url = new URL(`https://${host}/${rest.join("/")}${at.search}`), req = new Request(url, { method: q.method, headers: q.headers, ...(["GET", "HEAD"].includes(q.method) ? {} : { body }) });
      const r = await go(req, url, ctx); if (bad === "cut-after") return void s.destroy(); await send(r);
    } catch (e) { console.warn("pretend", host, e); await send(Response.json({ error: String(e) }, { status: 500 })); }
  });
  server.keepAliveTimeout = 600_000; // On a busy machine the usual five seconds close a line just as somebody uses it again.
  await new Promise((ok, no) => { server.once("error", no); server.listen(port, "127.0.0.1", ok); }); if (!port) ctx.base = base = `http://127.0.0.1:${server.address().port}`;
  if (port) console.log(`Pretend platforms: ${base} (${Object.keys(hosts).join(", ") || "none yet"})`); return { base, ctx, stop: () => new Promise((ok) => { server.closeAllConnections(); server.close(() => ok()); }) };
}
