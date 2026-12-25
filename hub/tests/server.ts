/** The hub on a real port, in memory: the real connector, the real file door and the routes for keys. For everything that talks to it from outside, like the command line. */
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { readFileSync } from "node:fs";
import type * as T from "../shared/types";
import type { Plan } from "../worker/connector/tools/kit";
import { mcp } from "../worker/connector/protocol";
import { answer, attempt, json, refuse } from "../worker/lib/reply";
import { door } from "./door";

interface Env { SITE: string; HUB_SECRET: string; MEDIA: ReturnType<typeof pail>; SPACE: unknown }
type Door = (req: Request, env: Env, url: URL) => Promise<Response>;
/** Written for Cloudflare's own types, which these tests don't load. */
const { linkTo, openUpload, serveMedia, takeUpload } = (await import("../worker/media" as string)) as { linkTo: (env: Env, key: string, now: number, o?: object) => string; openUpload: (env: Env, space: string, f: T.FileRow, one?: boolean, small?: boolean, keep?: (up: object) => void) => Promise<Plan>; serveMedia: Door; takeUpload: Door };
const { Engine } = (await import("../worker/engine/engine" as string)) as { Engine: new (...a: unknown[]) => object }, { nextJobAt, tick } = (await import("../worker/engine/index" as string)) as { nextJobAt: (db: unknown) => number | null; tick: (e: object) => Promise<number> };

type Put = { onlyIf?: Headers; httpMetadata?: { contentType: string }; customMetadata?: { name: string } };
/** The part of Cloudflare's storage that the hub uses, in memory. */
export function pail() {
  const all = new Map<string, { body: Buffer; o: Put }>(), open = new Map<string, { key: string; parts: Map<number, Buffer>; o: Put }>(); let n = 0; const bytes = async (b: unknown) => Buffer.from(await new Response(b as BodyInit).arrayBuffer());
  const seen = (k: string, r?: { offset: number; length: number }) => { const f = all.get(k); if (!f) return null; const body = r ? f.body.subarray(r.offset, r.offset + r.length) : f.body; return { size: f.body.length, httpEtag: `"${f.body.length}"`, uploaded: new Date(0), httpMetadata: f.o.httpMetadata, customMetadata: f.o.customMetadata, body, arrayBuffer: async () => new Uint8Array(body).buffer }; };
  return {
    all, open, head: async (k: string) => seen(k), get: async (k: string, o?: { range?: { offset: number; length: number } }) => seen(k, o?.range), delete: async (k: string) => { all.delete(k); },
    put: async (k: string, body: unknown, o: Put = {}) => { const b = await bytes(body); if (o.onlyIf?.get("if-none-match") === "*" && all.has(k)) return null; all.set(k, { body: b, o }); return seen(k); },
    createMultipartUpload: async (key: string, o: Put) => { const uploadId = `up${++n}`; open.set(uploadId, { key, parts: new Map(), o }); return { uploadId }; },
    resumeMultipartUpload: (key: string, id: string) => { const m = () => { const x = open.get(id); if (!x || x.key !== key) throw new Error("no such upload"); return x; }; return {
      uploadPart: async (part: number, body: unknown) => { const b = await bytes(body); m().parts.set(part, b); return { partNumber: part, etag: `e${part}` }; }, abort: async () => { m(); open.delete(id); },
      complete: async (ps: { partNumber: number }[]) => { const x = m(); open.delete(id); all.set(key, { body: Buffer.concat(ps.map((p) => x.parts.get(p.partNumber)!)), o: x.o }); return seen(key); } }; },
  };
}
const read = async (r: IncomingMessage) => { const all: Buffer[] = []; for await (const c of r) all.push(c as Buffer); return Buffer.concat(all); };

export async function server() {
  const http = createServer(), media = pail(), asked: string[] = []; http.keepAliveTimeout = 600_000; await new Promise<void>((ok) => http.listen(0, "127.0.0.1", ok)); const site = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  const env: Env = { SITE: site, HUB_SECRET: "a-secret-only-for-the-tests-0123456789", MEDIA: media, SPACE: { idFromName: (x: string) => x, get: (id: string) => ({ run: async (who: never, name: never, args: never) => attempt(() => d.rooms.get(id)!.answers.run(who, name, args).result) }) } };
  // The same as in worker/space.ts: a chat's link is short and takes any size.
  const d = door({ site, upload: (space, f) => openUpload(env, space, f.kind === "image" ? f : { ...f, bytes: null }, f.kind === "image", false, (up) => d.rooms.get(space)!.db.run("UPDATE files SET up=? WHERE id=?", JSON.stringify(up), f.id)), link: (key, download) => linkTo(env, key, Date.now(), { download }) });
  const s = { ...d, /** Where it is. */ url: site, media, asked, /** Makes a request go wrong: "drop" cuts the line, a number answers with that status. */ trouble: ((_: string) => null) as (what: string) => "drop" | number | null, close: () => new Promise<void>((ok) => { http.closeAllConnections(); http.close(() => ok()); }),
    /** Does the work that waits in the background, the way the profile does by itself. */
    work: async () => { for (const r of d.rooms.values()) { const e = new Engine({ HUB_SECRET: "x".repeat(32), SITE: site }, r.db, r.out, () => r.answers.forget(), media); for (let i = 0; i < 20 && (nextJobAt(r.db) ?? Infinity) <= d.clock.now; i++) await tick(e); } } };
  const key = async (req: Request, verb: string): Promise<Response> => {
    const e = d.book.enterKey(req.headers.get("x-hub-key") ?? /^Bearer (\S+)$/.exec(req.headers.get("authorization") ?? "")?.[1] ?? ""); if (!e) return refuse("login", "That key doesn't work. It may have been switched off.");
    const b = (await req.json()) as Record<string, unknown>, run = (name: string, args: unknown) => attempt(() => d.rooms.get(e.space.id)!.answers.run(e.actor, name, args).result), a = e.actor;
    if (verb === "who") return json({ value: { space: e.space, name: a.name, via: a.via, label: a.label, role: a.role, canApprove: a.canApprove } }); if (verb === "run") return answer(run(String(b.do), b.with ?? {}));
    if (verb === "upload") { const { one, small: _, ...args } = b, r = run("file.start", args); return r.ok ? json({ value: await openUpload(env, e.space.id, r.value as T.FileRow, one === true) }) : answer(r); } return refuse("bad", "There is nothing at that address.");
  };
  http.on("request", (q, a) => void (async () => {
    const what = `${q.method} ${q.url!.replace(/^\/u\/[^/?]+/, "/u/LINK").replace(/\?.*$/, "")}`, wrong = s.trouble(what); asked.push(what); if (wrong === "drop") { q.socket.destroy(); return; } const body = await read(q);
    const u = new URL(q.url!, site), req = new Request(u, { method: q.method!, headers: Object.entries(q.headers).flatMap(([k, v]) => (v === undefined || /^(host|connection|transfer-encoding|expect)$/.test(k) ? [] : [[k, String(v)] as [string, string]])), ...(body.length ? { body: new Uint8Array(body) } : {}) }), p = u.pathname; let r: Response;
    try { r = typeof wrong === "number" ? new Response("<html>Sorry</html>", { status: wrong }) : p === "/mcp" ? await mcp(req, d.hub) : p.startsWith("/u/") ? await takeUpload(req, env, u) : p.startsWith("/m/") ? await serveMedia(req, env, u) : p.startsWith("/api/s/key/") ? await key(req, p.split("/")[4]!) : p === "/hub.mjs" ? new Response(readFileSync(new URL("../cli/hub.mjs", import.meta.url))) : refuse("bad", "There is nothing at that address."); }
    catch (e) { r = answer(attempt(() => { throw e; })); } a.writeHead(r.status, Object.fromEntries(r.headers)); a.end(Buffer.from(await r.arrayBuffer()));
  })().catch((e) => { console.error(e); q.socket.destroy(); }));
  return s;
}
export type Server = Awaited<ReturnType<typeof server>>;
