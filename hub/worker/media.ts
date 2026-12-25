/** Files: signed links out, tickets in. Nobody gets a file or a place to put one without a signature that runs out. */
import { directory, spaceOf, type Env } from "./env";
import { HUB } from "./core/kit";
import { readBody } from "./connector/signin";
import { readTicket, same, sign, ticket } from "./lib/secret";
import { answer, got, json, refuse } from "./lib/reply";
import { pictureType } from "../shared/picture";
import type * as T from "../shared/types";

const DAY = 86_400_000;
const seal = (secret: string, key: string, e: number | string, d: string, as: string) => sign(secret, "media", `${key}\n${e}\n${d}${as ? `\n${as}` : ""}`).slice(0, 32);
/** A link to a file. It lasts between two and three days, and is the same all day so a browser can keep the file. `as`: the name a download gets. */
export function linkTo(env: Pick<Env, "SITE" | "HUB_SECRET">, key: string, now: number, o: { download?: boolean; as?: string; days?: number } = {}): string {
  const e = Math.floor(now / DAY) * 86_400 + ((o.days ?? 2) + 1) * 86_400, d = o.download ? "1" : "", as = d ? (o.as ?? "") : "", s = seal(env.HUB_SECRET, key, e, d, as);
  return `${env.SITE}/m/${key.split("/").map(encodeURIComponent).join("/")}?e=${e}${d ? "&d=1" : ""}${as ? `&as=${encodeURIComponent(as)}` : ""}&s=${s}`;
}
const INLINE = /^(video\/(mp4|quicktime|webm|x-matroska|x-m4v)|image\/(jpeg|png|webp|gif|avif)|audio\/[a-z0-9.+-]+|application\/pdf|text\/plain)$/;
const range = (h: string | null, size: number): { offset: number; length: number } | null | "bad" => {
  const m = h && /^bytes=(\d*)-(\d*)$/.exec(h.trim()); if (!m || (!m[1] && !m[2])) return null;
  const from = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), to = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1; return from >= size || from > to ? "bad" : { offset: from, length: to - from + 1 };
};
export async function serveMedia(req: Request, env: Env, url: URL): Promise<Response> {
  if (req.method !== "GET" && req.method !== "HEAD") return refuse("bad", "That address only gives files.");
  const key = url.pathname.slice(3).split("/").map((x) => { try { return decodeURIComponent(x); } catch { return ""; } }).join("/"), e = url.searchParams.get("e") ?? "", d = url.searchParams.get("d") === "1" ? "1" : "", as = d ? (url.searchParams.get("as") ?? "") : "";
  if (!same(url.searchParams.get("s") ?? "", seal(env.HUB_SECRET, key, e, d, as)) || !key) return refuse("no", "That link isn't right.");
  if (!(Number(e) * 1000 > Date.now())) return refuse("gone", "That link has run out. Open the hub to get a new one.");
  const head = await env.MEDIA.head(key); if (!head) return refuse("gone", "That file is gone.");
  const type = head.httpMetadata?.contentType ?? "application/octet-stream", show = !d && INLINE.test(type), name = as || head.customMetadata?.name || key.split("/").pop()!, h = new Headers({ "content-type": show || d ? type : "application/octet-stream", "accept-ranges": "bytes", etag: head.httpEtag, "last-modified": head.uploaded.toUTCString(), "cache-control": "private, max-age=172800, immutable", "x-content-type-options": "nosniff", "content-security-policy": "sandbox; default-src 'none'; media-src 'self'; img-src 'self'; style-src 'unsafe-inline'", "x-robots-tag": "noindex", "cross-origin-resource-policy": "cross-origin" });
  if (!show) h.set("content-disposition", `attachment; filename="${name.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`);
  if (req.headers.get("if-none-match") === head.httpEtag) return new Response(null, { status: 304, headers: h });
  const r = range(req.headers.get("range"), head.size); if (r === "bad") return new Response(null, { status: 416, headers: { "content-range": `bytes */${head.size}` } });
  h.set("content-length", String(r ? r.length : head.size)); if (r) h.set("content-range", `bytes ${r.offset}-${r.offset + r.length - 1}/${head.size}`);
  if (req.method === "HEAD") return new Response(null, { status: r ? 206 : 200, headers: h });
  const body = await env.MEDIA.get(key, r ? { range: r } : undefined); return body ? new Response(body.body, { status: r ? 206 : 200, headers: h }) : refuse("gone", "That file is gone.");
}

/* ------------------------------------------------ uploads */
interface Up { k: string; f: string; sp: string; u?: string; /** The size of one part. */ ps?: number; b: number | null; y: string; n: string; /** Only known for a short link: whether a still and a sheet may come after the file. */ look?: boolean }
export const PART = 32 * 1024 ** 2, ONE_GO = 90 * 1024 ** 2, MOST_AT_ONCE = 100 * 1024 ** 2;
/**
 * A chat reads its link and writes it back letter by letter, and pays for every letter, so it gets a short one: the profile, the file, the end and a mark.
 * What else a link needs to know, the file's own row keeps. Links for the website and the command line carry it all themselves, which saves a question for every part.
 */
const SHORT = /^([a-z0-9]{2,24})\.(f[a-z0-9]{5,16})\.([a-z0-9]{5,8})\.([\w-]{22})$/, markOf = (secret: string, what: string) => sign(secret, "upload-short", what).slice(0, 22);
async function readLink(env: Env, t: string, now: number): Promise<Up | null> {
  const [, sp, f, e, mark] = SHORT.exec(t) ?? []; if (!sp || !f || !e || !mark) return readTicket<Up>(env.HUB_SECRET, "upload", t, now); if (!same(mark, markOf(env.HUB_SECRET, `${sp}.${f}.${e}`)) || !(parseInt(e, 36) * 1000 > now)) return null;
  const w = got(await spaceOf(env, sp).run(HUB, "file.way", { id: f })) as { key: string; name: string; type: string; up: { u: string; ps: number } | null; look: boolean }; /* The size in the row is what a chat said, and it may only have guessed: a wrong guess must not lose a file. */ return { k: w.key, f, sp, ...(w.up ?? {}), b: null, y: w.type, n: w.name.slice(0, 200), look: w.look };
}
export interface UploadPlan { fileId: string; url: string; partSize: number; parts: number; ends: number }
/**
 * Opens an upload for a file row that has been made. Big files go up in parts, so a bad connection only repeats one part.
 * `small`: small parts, and already from 12 MB up. The website asks for it, because a phone loses its connection often.
 * `keep`: makes the link a short one, and is given what the file's row has to remember for it.
 */
export async function openUpload(env: Env, space: string, f: T.FileRow, one = false, small = false, keep?: (up: { u: string; ps: number }) => void): Promise<UploadPlan> {
  const now = Date.now(), ends = now + 2 * DAY, big = !one && (f.bytes == null || f.bytes > (small ? 12 : 60) * 1024 ** 2), size = !small || f.bytes == null || f.bytes > 4 * 1024 ** 3 ? PART : f.bytes > 1024 ** 3 ? PART / 2 : PART / 4, parts = big ? Math.max(1, Math.ceil((f.bytes ?? size) / size)) : 1; let u: string | undefined;
  if (big) u = (await env.MEDIA.createMultipartUpload(f.key, { httpMetadata: { contentType: f.type }, customMetadata: { name: f.name.slice(0, 200) } })).uploadId;
  if (keep && u) keep({ u, ps: size }); const e = Math.round(ends / 1000).toString(36), to = `${space}.${f.id}.${e}`;
  const t = keep ? `${to}.${markOf(env.HUB_SECRET, to)}` : ticket(env.HUB_SECRET, "upload", { k: f.key, f: f.id, sp: space, ...(u ? { u, ps: size } : {}), b: f.bytes, y: f.type, n: f.name.slice(0, 200) } satisfies Up, ends); return { fileId: f.id, url: `${env.SITE}/u/${t}`, partSize: big ? size : (f.bytes ?? ONE_GO), parts, ends };
}
/** What the sender may tell us about the file, and the most that makes sense. Nonsense is left out: a wrong hint must not lose an upload. */
const FACTS = { seconds: 1e6, width: 20_000, height: 20_000 };
/** One link, one file. Without this, whoever still has the link could swap the video after a person has said yes to it. */
const NEW = new Headers({ "if-none-match": "*" }), SIDE_MOST = 3 * 1024 ** 2;
/** How to send a file with nothing but its link. Every refusal ends with this: whoever reads it may have no other way to find out. */
const inParts = (up: Up) => `Send it in parts of exactly ${up.ps ?? PART} bytes, the last one smaller: PUT the first to this link with /1 at the end, the next with /2, and so on. Then POST to this link with /done at the end: {"parts":[FIRST,SECOND],"bytes":SIZE}, with the whole answer of every part in place of FIRST, SECOND, and the file's size in place of SIZE.`;
const howTo = (up: Up) => `Send the whole file with one PUT to this link (curl -T FILE LINK), up to 100 MB.${up.u ? ` A bigger file goes in parts. ${inParts(up)}` : ""}`;
/** The parts somebody says they sent: each part's own answer, or just what was in it. */
type Sent = { part: number; etag: string };
const sentParts = (l: unknown): (Sent | null)[] => (Array.isArray(l) ? l.map((x: unknown) => { const o = x as { value?: unknown } | null, p = (o && typeof o === "object" && o.value ? o.value : o) as Partial<Sent> | null; return p && Number(p.part) > 0 && typeof p.etag === "string" ? { part: Number(p.part), etag: p.etag } : null; }) : []);
export async function takeUpload(req: Request, env: Env, url: URL): Promise<Response> {
  const [, , t = "", what = ""] = url.pathname.split("/"), up = await readLink(env, t, Date.now()); if (!up) return refuse("no", "This upload link isn't right or has run out. Start the upload again.");
  const len = Number(req.headers.get("content-length") ?? 0), facts = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(FACTS).map(([k, most]) => [k, k === "seconds" ? Number(o[k]) : Math.round(Number(o[k])), most] as const).filter(([, v, most]) => v > 0 && v <= most).map(([k, v]) => [k, v]));
  const ready = async (bytes: number, o: Record<string, unknown>) => {
    const r = got(await spaceOf(env, up.sp).run(HUB, "file.ready", { id: up.f, bytes, ...facts(o) })) as { file: T.FileRow; version: T.Version | null; says: string; long: string | null; name: string }, k = r.version;
    // The sentence comes first: a chat that sent the file with curl reads this as it is.
    return json({ value: { says: r.says, ...(r.long ? { long: r.long } : {}), name: r.name, fileId: r.file.id, version: k && { id: k.id, n: k.n, videoId: k.videoId, note: k.note } } });
  };
  const TAKEN = "A file has already come in on this link, so nothing was changed. Ask for a new link for another file.";
  /** For the command line: what this link wants, how big a part is when it takes parts, and how big the file is that came in on it already. */
  if (req.method === "GET" && !what) return json({ value: { name: up.n, type: up.y, bytes: up.b, partSize: up.u ? (up.ps ?? PART) : null, look: up.look, in: (await env.MEDIA.head(up.k))?.size ?? null } });
  if (req.method === "PUT" && !what) {
    if (!req.body || !len) return refuse("bad", `There was no file in that, or its size was not said. ${howTo(up)}`); if (len > MOST_AT_ONCE) return refuse("bad", up.u ? `That is over 100 MB, so it can't go in one piece. ${inParts(up)}` : "That is over 100 MB, and this link was made for a small file. Ask for a new link with the file's real size.");
    // A link that was made for parts takes a small file in one go too. The parts are let go first, so nobody can finish them over it.
    if (up.u) await env.MEDIA.resumeMultipartUpload(up.k, up.u).abort().catch(() => {});
    const o = (await env.MEDIA.put(up.k, req.body, { onlyIf: NEW, httpMetadata: { contentType: up.y }, customMetadata: { name: up.n } })) ?? (await env.MEDIA.head(up.k));
    // The same file sent again, because the answer got lost on the way, is fine: the first one stays.
    if (o?.size !== len) return refuse("clash", TAKEN); return ready(o.size, Object.fromEntries(url.searchParams));
  }
  // A still and a sheet of frames that belong to the file, made by whoever sent it.
  if (req.method === "PUT" && (what === "poster" || what === "sheet")) {
    if (!req.body || !len) return refuse("bad", "There was no picture in that."); if (len > SIDE_MOST) return refuse("bad", "That picture is over 3 MB. Send a smaller one.");
    const b = new Uint8Array(await req.arrayBuffer()), type = pictureType(b); if (!type || type === "image/gif" || b.length > SIDE_MOST) return refuse("bad", "That is not a JPEG, PNG or WebP picture.");
    const f = got(await spaceOf(env, up.sp).run(HUB, "file.side", { id: up.f, side: what, bytes: b.length, type })) as T.FileRow | null; if (!f) return json({ value: { says: "It has one already, so nothing was changed." } });
    await env.MEDIA.put(f.key, b, { httpMetadata: { contentType: type }, customMetadata: { name: f.name } }); got(await spaceOf(env, up.sp).run(HUB, "file.ready", { id: f.id, bytes: b.length })); return json({ value: { says: "Saved." } });
  }
  /** The letter that says it is finished, read up to a limit: whoever has a link could send one without end. */
  const text = req.method === "POST" && what === "done" ? await readBody(req, 2_000_000) : null, b = (await new Response(text || "null").json().catch(() => null)) as Record<string, unknown> | null;
  /** Finished before, and the answer got lost, or the same command was run twice: it says the same again. */
  if (req.method === "POST" && what === "done") { const o = await env.MEDIA.head(up.k), n = Number(b?.bytes); if (o) return n > 0 && n !== o.size ? refuse("clash", TAKEN) : await ready(o.size, b ?? {}); }
  if (!up.u) return refuse("bad", howTo(up));
  const multi = env.MEDIA.resumeMultipartUpload(up.k, up.u);
  if (req.method === "PUT" && /^\d{1,5}$/.test(what)) { if (!req.body || !len) return refuse("bad", `That part was empty. ${inParts(up)}`); try { const p = await multi.uploadPart(Number(what), req.body); return json({ value: { part: p.partNumber, etag: p.etag } }); } catch (e) { console.warn("part", what, String(e)); return refuse("clash", (await env.MEDIA.head(up.k)) ? TAKEN : "That part did not arrive. Send it again."); } }
  if (req.method === "POST" && what === "done") {
    const all = sentParts(b?.parts), lost = all.indexOf(null); if (!b || !all.length) return refuse("bad", `Say which parts were sent. ${inParts(up)}`);
    if (lost >= 0) return refuse("bad", `The answer in place ${lost + 1} is not one of a part that arrived. Send that part again, then finish with the answers of all the parts.`);
    try { const o = await multi.complete((all as Sent[]).sort((x, y) => x.part - y.part).map((p) => ({ partNumber: p.part, etag: p.etag }))); /* The sender knows the real size; a chat may only have guessed it when it asked for the link. */ const want = Number(b.bytes) > 0 ? Number(b.bytes) : up.b; if (want && o.size !== want) { await env.MEDIA.delete(up.k); return refuse("clash", "Part of the file never arrived, so nothing was kept. Ask for a new link and send it again."); } return await ready(o.size, b); }
    catch (e) { const o = await env.MEDIA.head(up.k); if (o) return ready(o.size, b); console.warn("complete", String(e)); return refuse("clash", `The parts did not fit together. ${inParts(up)}`); }
  }
  if (req.method === "DELETE") { await multi.abort().catch(() => {}); return answer({ ok: true, value: null }); }
  return refuse("bad", howTo(up));
}
export { directory };
