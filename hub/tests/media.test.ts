/** Files coming in and going out, with the real door code and a bucket in memory. */
import { describe, expect, it } from "vitest";
import type * as T from "../shared/types";
import { attempt } from "../worker/lib/reply";
import { harry, mikey, world } from "./world";

interface Env { SITE: string; HUB_SECRET: string; MEDIA: ReturnType<typeof bucket>; SPACE: unknown }
type Door = (req: Request, env: Env, url: URL) => Promise<Response>;
/** Written for Cloudflare's own types, which the tests don't load. */
const { linkTo, openUpload, serveMedia, takeUpload } = (await import("../worker/media" as string)) as { linkTo: (env: Env, key: string, now: number) => string; openUpload: (env: Env, space: string, f: T.FileRow, one: boolean) => Promise<{ url: string; parts: number }>; serveMedia: Door; takeUpload: Door };

type Put = { onlyIf?: Headers; httpMetadata?: { contentType: string }; customMetadata?: { name: string } };
/** The part of Cloudflare's storage that media.ts uses. */
function bucket() {
  const all = new Map<string, { body: Buffer; o: Put }>(), open = new Map<string, Map<number, Buffer>>(), seen = (k: string) => { const f = all.get(k); return f ? { size: f.body.length, httpEtag: '"x"', uploaded: new Date(0), httpMetadata: f.o.httpMetadata, customMetadata: f.o.customMetadata, body: f.body } : null; };
  return { all, head: async (k: string) => seen(k), get: async (k: string) => seen(k), delete: async (k: string) => { all.delete(k); },
    put: async (k: string, body: ReadableStream, o: Put) => { const b = Buffer.from(await new Response(body).arrayBuffer()); if (o.onlyIf?.get("if-none-match") === "*" && all.has(k)) return null; all.set(k, { body: b, o }); return seen(k); },
    createMultipartUpload: async (k: string) => { open.set(k, new Map()); return { uploadId: "u1" }; },
    resumeMultipartUpload: (k: string) => ({ uploadPart: async (n: number, body: ReadableStream) => { open.get(k)!.set(n, Buffer.from(await new Response(body).arrayBuffer())); return { partNumber: n, etag: `e${n}` }; }, complete: async (ps: { partNumber: number }[]) => { const m = open.get(k); if (!m) throw new Error("no such upload"); open.delete(k); all.set(k, { body: Buffer.concat(ps.map((p) => m.get(p.partNumber)!)), o: {} }); return seen(k); } }) };
}
function setup() {
  const w = world(), b = bucket(), env: Env = { SITE: "https://hub.test", HUB_SECRET: "a-secret-only-for-the-tests-0123456789", MEDIA: b, SPACE: { idFromName: (x: string) => x, get: () => ({ run: async (who: never, name: never, args: never) => attempt(() => w.as(who, name, args)) }) } };
  const v = w.as(harry, "video.create", { kind: "short", title: "One" }), start = (bytes: number, one = true) => openUpload(env, "sp1", w.as(harry, "file.start", { name: "a.mp4", type: "video/mp4", bytes, what: { to: "version", videoId: v.id } }), one);
  const send = async (url: string, body: string, method = "PUT") => { const u = new URL(url), r = await takeUpload(new Request(u, { method, body, headers: { "content-length": String(Buffer.byteLength(body)) } }), env, u); return { status: r.status, ...((await r.json()) as { value?: { version?: unknown; etag?: string }; message?: string }) }; };
  return { w, b, env, v, start, send, versions: () => w.as(harry, "video.get", { id: v.id }).versions };
}

describe("files coming in", () => {
  it("one link takes one file, so nobody can swap a video after the yes", async () => {
    const { b, start, send, versions } = setup(), up = await start(4); expect((await send(up.url, "good")).value?.version).toBeTruthy();
    const again = await send(up.url, "something else"); expect(again.status).toBe(409); expect(again.message).toMatch(/new link/); expect([...b.all.values()][0]!.body.toString()).toBe("good");
    expect((await send(up.url, "evil")).status).toBe(200); expect([...b.all.values()][0]!.body.toString()).toBe("good"); expect(versions()).toHaveLength(1);
  });
  it("a file with a part missing is not taken for a finished video", async () => {
    const { b, start, send, versions } = setup(), up = await start(70 * 1024 ** 2, false); expect(up.parts).toBe(3); const p = [await send(`${up.url}/1`, "aa"), await send(`${up.url}/3`, "cc")];
    const r = await send(`${up.url}/done`, JSON.stringify({ parts: p.map((x, i) => ({ part: i ? 3 : 1, etag: x.value!.etag })) }), "POST"); expect(r.status).toBe(409); expect(r.message).toMatch(/never arrived/); expect(b.all.size).toBe(0); expect(versions()).toHaveLength(0);
  });
  it("the letter that says an upload is finished is read up to a limit, and a list that is no list is turned away", async () => {
    const { env, start, send } = setup(), up = await start(70 * 1024 ** 2, false), url = new URL(`${up.url}/done`); let sent = 0;
    const endless = () => new ReadableStream<Uint8Array>({ pull(c) { sent += 1_000_000; if (sent > 30_000_000) c.close(); else c.enqueue(new Uint8Array(1_000_000).fill(32)); } }), finish = (u: URL) => { sent = 0; return takeUpload(new Request(u, { method: "POST", body: endless(), duplex: "half" } as RequestInit), env, u); };
    expect((await finish(url)).status).toBe(400); expect(sent).toBeLessThan(5_000_000);
    // The same when the file is there already, and somebody only says again that it is finished.
    const small = await start(4); await send(small.url, "good"); expect((await finish(new URL(`${small.url}/done`))).status).toBe(200); expect(sent).toBeLessThan(5_000_000);
    for (const parts of ["abc", { length: 3 }, [null], [{ part: "x" }], 7, null]) expect((await send(url.href, JSON.stringify({ parts }), "POST")).status, JSON.stringify(parts)).toBeGreaterThanOrEqual(400);
  });
  it("a wrong hint about the length doesn't lose the upload", async () => { const { start, send, versions } = setup(), up = await start(4); expect((await send(`${up.url}?seconds=1e9&width=0.2&height=90000`, "good")).status).toBe(200); expect(versions()[0]).toMatchObject({ seconds: null, width: null, height: null }); });
  it("a type that makes no sense never breaks a file: its name decides then", async () => {
    const w = world(), start = (name: string, type: string) => w.as(harry, "file.start", { name, type, what: { to: "loose" } }).type;
    expect([start("a.mp4", "video/mp4\nx: y"), start("a.mov", "nonsense"), start("a.jpg", ""), start("a.strange", "<b>"), start("a.mp4", "Video/MP4; codecs=x")]).toEqual(["video/mp4", "video/quicktime", "image/jpeg", "application/octet-stream", "video/mp4"]);
  });
  it("a link asked for by someone who has been taken out since brings nothing in any more", async () => {
    const { w, env, v, send, versions } = setup(), ask = (to: "version" | "cover", name: string, type: string) => openUpload(env, "sp1", w.as(mikey, "file.start", { name, type, bytes: 4, what: { to, videoId: v.id } }), true), film = await ask("version", "a.mp4", "video/mp4"), cover = await ask("cover", "c.png", "image/png"), before = await ask("version", "b.mp4", "video/mp4");
    expect((await send(before.url, "good")).status).toBe(200); const people = w.hub("basics", {}).people; w.hub("people.set", { space: w.hub("basics", {}).space, people: people.filter((p) => p.id !== mikey.personId).map((p) => ({ id: p.id, name: p.name, colour: p.colour, role: p.role, canApprove: p.canApprove })) });
    for (const url of [film.url, cover.url, `${before.url}/poster`]) await expect(send(url, "RIFF....WEBP late")).rejects.toThrow("isn't in this profile any more"); expect(versions()).toHaveLength(1); expect(w.db.all("SELECT id FROM files WHERE key LIKE '%poster%'")).toEqual([]); expect(w.as(harry, "video.get", { id: v.id }).video.coverId ?? null).toBeNull();
  });
  it("a changed link opens nothing", async () => {
    const { env, start, send, b } = setup(), up = await start(4), t = up.url.split("/u/")[1]!, [data, mark] = t.split("."); await send(up.url, "good"); const other = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(data!, "base64url").toString()), sp: "sp2" })).toString("base64url");
    for (const x of [`${other}.${mark}`, `${data}.`, data!]) expect((await send(`https://hub.test/u/${x}`, "evil")).status).toBe(403);
    const key = [...b.all.keys()][0]!, link = linkTo(env, key, Date.now()), get = async (u: string) => (await serveMedia(new Request(u), env, new URL(u))).status; expect(await get(link)).toBe(200); for (const x of [link.replace(/e=(\d+)/, (_m, e) => `e=${Number(e) + 86400}`), link.replace("/sp1/", "/sp2/"), `${link}&d=1`, link.split("&s=")[0]!]) expect(await get(x)).toBe(403);
  });
});
