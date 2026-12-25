/** Files: signed links out, tickets in. Nobody gets a file or a place to put one without a signature that runs out. */
import { directory, spaceOf, type Env } from "./env";
import { HUB } from "./core/kit";
import { fileName, extOf } from "./core/views";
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
interface Up { k: string; f: string; sp: string; u?: string; /** The size of one part. */ ps?: number; b: number | null; y: string; n: string }
export const PART = 32 * 1024 ** 2, ONE_GO = 90 * 1024 ** 2;
export interface UploadPlan { fileId: string; url: string; partSize: number; parts: number; ends: number }
/**
 * Opens an upload for a file row that has been made. Big files go up in parts, so a bad connection only repeats one part.
 * `small`: small parts, and already from 12 MB up. The website asks for it, because a phone loses its connection often.
 */
export async function openUpload(env: Env, space: string, f: T.FileRow, one = false, small = false): Promise<UploadPlan> {
  const now = Date.now(), ends = now + 2 * DAY, big = !one && (f.bytes == null || f.bytes > (small ? 12 : 60) * 1024 ** 2), size = !small || f.bytes == null || f.bytes > 4 * 1024 ** 3 ? PART : f.bytes > 1024 ** 3 ? PART / 2 : PART / 4, parts = big ? Math.max(1, Math.ceil((f.bytes ?? size) / size)) : 1; let u: string | undefined;
  if (big) u = (await env.MEDIA.createMultipartUpload(f.key, { httpMetadata: { contentType: f.type }, customMetadata: { name: f.name.slice(0, 200) } })).uploadId;
  const t = ticket(env.HUB_SECRET, "upload", { k: f.key, f: f.id, sp: space, ...(u ? { u, ps: size } : {}), b: f.bytes, y: f.type, n: f.name.slice(0, 200) } satisfies Up, ends); return { fileId: f.id, url: `${env.SITE}/u/${t}`, partSize: big ? size : (f.bytes ?? ONE_GO), parts, ends };
}
/** What the sender may tell us about the file, and the most that makes sense. Nonsense is left out: a wrong hint must not lose an upload. */
const FACTS = { seconds: 1e6, width: 20_000, height: 20_000 };
/** One link, one file. Without this, whoever still has the link could swap the video after a person has said yes to it. */
const NEW = new Headers({ "if-none-match": "*" }), SIDE_MOST = 3 * 1024 ** 2;
export async function takeUpload(req: Request, env: Env, url: URL): Promise<Response> {
  const [, , t = "", what = ""] = url.pathname.split("/"), up = readTicket<Up>(env.HUB_SECRET, "upload", t, Date.now()); if (!up) return refuse("no", "This upload link isn't right or has run out. Start the upload again.");
  const len = Number(req.headers.get("content-length") ?? 0), facts = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(FACTS).map(([k, most]) => [k, k === "seconds" ? Number(o[k]) : Math.round(Number(o[k])), most] as const).filter(([, v, most]) => v > 0 && v <= most).map(([k, v]) => [k, v]));
  const ready = async (bytes: number, o: Record<string, unknown>) => {
    const r = got(await spaceOf(env, up.sp).run(HUB, "file.ready", { id: up.f, bytes, ...facts(o) })) as { file: T.FileRow; version: T.Version | null };
    const v = r.version ? (got(await spaceOf(env, up.sp).run(HUB, "video.get", { id: r.version.videoId })) as { video: T.VideoCard }).video : null;
    return json({ value: { fileId: r.file.id, version: r.version, says: r.version && v ? `Uploaded as version ${r.version.n} of ${v.code} "${v.title}". It is waiting for review.` : "Uploaded.", name: v && r.version ? fileName(v, r.version.n, extOf(r.file.name, r.file.type)) : r.file.name } });
  };
  /** For the command line: what this link wants, and how big a part is when it takes parts. */
  if (req.method === "GET" && !what) return json({ value: { name: up.n, type: up.y, bytes: up.b, partSize: up.u ? (up.ps ?? PART) : null } });
  if (req.method === "PUT" && !what) {
    if (!req.body || !len) return refuse("bad", "There was no file in that."); if (len > 100 * 1024 ** 2) return refuse("bad", "That is over 100 MB. Use the upload page or the command line tool, which send it in parts.");
    // A link that was made for parts takes a small file in one go too. The parts are let go first, so nobody can finish them over it.
    if (up.u) await env.MEDIA.resumeMultipartUpload(up.k, up.u).abort().catch(() => {});
    const o = (await env.MEDIA.put(up.k, req.body, { onlyIf: NEW, httpMetadata: { contentType: up.y }, customMetadata: { name: up.n } })) ?? (await env.MEDIA.head(up.k));
    // The same file sent again, because the answer got lost on the way, is fine: the first one stays.
    if (o?.size !== len) return refuse("clash", "A file has already come in on this link, so nothing was changed. Ask for a new link for another file."); return ready(o.size, Object.fromEntries(url.searchParams));
  }
  // A still and a sheet of frames that belong to the file, made by whoever sent it.
  if (req.method === "PUT" && (what === "poster" || what === "sheet")) {
    if (!req.body || !len) return refuse("bad", "There was no picture in that."); if (len > SIDE_MOST) return refuse("bad", "That picture is over 3 MB. Send a smaller one.");
    const b = new Uint8Array(await req.arrayBuffer()), type = pictureType(b); if (!type || type === "image/gif" || b.length > SIDE_MOST) return refuse("bad", "That is not a JPEG, PNG or WebP picture.");
    const f = got(await spaceOf(env, up.sp).run(HUB, "file.side", { id: up.f, side: what, bytes: b.length, type })) as T.FileRow | null; if (!f) return json({ value: { says: "It has one already, so nothing was changed." } });
    await env.MEDIA.put(f.key, b, { httpMetadata: { contentType: type }, customMetadata: { name: f.name } }); got(await spaceOf(env, up.sp).run(HUB, "file.ready", { id: f.id, bytes: b.length })); return json({ value: { says: "Saved." } });
  }
  if (!up.u) return refuse("bad", "Send the file with PUT to the link itself.");
  const multi = env.MEDIA.resumeMultipartUpload(up.k, up.u);
  if (req.method === "PUT" && /^\d{1,5}$/.test(what)) { if (!req.body || !len) return refuse("bad", "That part was empty."); try { const p = await multi.uploadPart(Number(what), req.body); return json({ value: { part: p.partNumber, etag: p.etag } }); } catch (e) { console.warn("part", what, String(e)); return refuse("clash", "That part did not arrive. Send it again."); } }
  if (req.method === "POST" && what === "done") {
    const text = await readBody(req, 2_000_000), b = (await new Response(text || "null").json().catch(() => null)) as { parts?: { part: number; etag: string }[] } & Record<string, unknown> | null; if (!Array.isArray(b?.parts) || !b.parts.length) return refuse("bad", "Say which parts were sent.");
    try { const o = await multi.complete([...b.parts].sort((x, y) => x.part - y.part).map((p) => ({ partNumber: p.part, etag: p.etag }))); /* The sender knows the real size; a chat may only have guessed it when it asked for the link. */ const want = Number(b.bytes) > 0 ? Number(b.bytes) : up.b; if (want && o.size !== want) { await env.MEDIA.delete(up.k); return refuse("clash", "Part of the file never arrived. Upload it again."); } return await ready(o.size, b); }
    catch (e) { const o = await env.MEDIA.head(up.k); if (o) return ready(o.size, b); console.warn("complete", String(e)); return refuse("clash", "The parts did not fit together. Upload it again."); }
  }
  if (req.method === "DELETE") { await multi.abort().catch(() => {}); return answer({ ok: true, value: null }); }
  return refuse("bad", "That is not how uploads work.");
}
export { directory };
