/**
 * Uploads. They carry on while you move around the site, in parts, so a bad connection only repeats a small piece.
 *   await uploadFiles(space.id, files, { to: "version", videoId }, { note })
 * The tray at the bottom of the screen shows them. When a video lands, its poster and contact sheet are made from the
 * file on this device and sent too.
 */
import { useSyncExternalStore } from "react";
import type { FileUse, Version } from "../../../shared/types";
import { toast } from "../kit/toast";
import { call, saying } from "./api";
import { factsOf, shotsOf, type Facts } from "./frames";
import { refresh } from "./hub";

export interface Uploading { id: number; name: string; /** The video it is a new version of. */ videoId: string | null; bytes: number; sent: number; state: "reading" | "sending" | "finishing" | "failed"; why: string | null; again: () => void }
export interface Uploaded { fileId: string; version: Version | null; says: string; name: string }

let list: Uploading[] = [], n = 0; const ears = new Set<() => void>(), tell = () => { list = [...list]; ears.forEach((f) => f()); };
export const useUploads = () => useSyncExternalStore((f) => (ears.add(f), () => ears.delete(f)), () => list);
export const forget = (id: number) => { list = list.filter((u) => u.id !== id); tell(); };
addEventListener("beforeunload", (e) => { if (list.some((u) => u.state !== "failed")) e.preventDefault(); });

const TYPES: Record<string, string> = { mp4: "video/mp4", mov: "video/quicktime", m4v: "video/x-m4v", webm: "video/webm", mkv: "video/x-matroska", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", pdf: "application/pdf", txt: "text/plain" };
export const typeOf = (f: { name: string; type: string }) => f.type || TYPES[f.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream";

const put = (url: string, body: Blob, type: string | null, onSent: (n: number) => void) => new Promise<unknown>((ok, no) => {
  const x = new XMLHttpRequest(); let quiet = 0; const listen = () => { clearTimeout(quiet); quiet = window.setTimeout(() => x.abort(), 45_000); };
  x.open("PUT", url); if (type) x.setRequestHeader("content-type", type); x.upload.onprogress = (e) => { listen(); onSent(e.loaded); };
  x.onload = () => { clearTimeout(quiet); let j: { value?: unknown; message?: string } = {}; try { j = JSON.parse(x.responseText) as typeof j; } catch { /* not ours */ } if (x.status < 300) ok(j.value); else no(Object.assign(new Error(j.message ?? "The upload stopped."), { stop: x.status === 403 || x.status === 400 })); };
  x.onerror = x.onabort = () => { clearTimeout(quiet); no(new Error("The connection dropped.")); }; listen(); x.send(body);
});
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function stubborn<V>(fn: () => Promise<V>, times = 6): Promise<V> { for (let i = 0; ; i++) { try { return await fn(); } catch (e) { if (i >= times - 1 || (e as { stop?: boolean }).stop) throw e; if (!navigator.onLine) await new Promise<void>((r) => { addEventListener("online", () => r(), { once: true }); setTimeout(r, 60_000); }); await pause(Math.min(15_000, 700 * 2 ** i)); } } }

interface Plan { fileId: string; url: string; partSize: number; parts: number }
async function send(space: string, blob: Blob, name: string, type: string, what: FileUse, facts: Facts, onSent: (n: number) => void, onEnd: () => void): Promise<Uploaded> {
  const { value: plan } = await call<Plan>(`/api/s/${space}/upload`, { name, type, bytes: blob.size, what }), path = new URL(plan.url).pathname;
  const q = new URLSearchParams(Object.entries(facts).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)]));
  if (plan.parts === 1 && plan.partSize >= blob.size) return (await stubborn(() => put(`${path}?${q}`, blob, type, onSent))) as Uploaded;
  const done: { part: number; etag: string }[] = [], moving = new Map<number, number>(); let next = 1, landed = 0; const show = () => onSent(landed + [...moving.values()].reduce((a, b) => a + b, 0));
  const worker = async () => { while (next <= plan.parts) { const i = next++, piece = blob.slice((i - 1) * plan.partSize, i * plan.partSize), r = (await stubborn(() => put(`${path}/${i}`, piece, null, (x) => { moving.set(i, x); show(); }))) as { part: number; etag: string }; moving.delete(i); landed += piece.size; show(); done.push(r); } };
  await Promise.all([worker(), worker(), worker()]); onEnd(); return (await stubborn(() => call<Uploaded>(`${path}/done`, { parts: done, ...facts }))).value;
}

/** Sends one file. Resolves when it is safely in the hub; null when it failed (the tray then offers "Try again"). */
export function uploadFile(space: string, file: Blob & { name?: string }, what: FileUse, o: { name?: string; /** No tray and no message: for posters and sheets. */ quiet?: boolean } = {}): Promise<Uploaded | null> {
  const name = o.name ?? file.name ?? "file", type = typeOf({ name, type: file.type });
  return new Promise((ok) => {
    const u: Uploading = { id: ++n, name, videoId: what.to === "version" ? what.videoId : null, bytes: file.size, sent: 0, state: "reading", why: null, again: () => void go() }; if (!o.quiet) { list.push(u); tell(); }
    const set = (p: Partial<Uploading>) => { Object.assign(u, p); if (!o.quiet) { list = list.map((x) => (x.id === u.id ? { ...u } : x)); tell(); } };
    async function go() {
      try {
        set({ state: "reading", why: null, sent: 0 }); const facts = o.quiet ? { seconds: null, width: null, height: null } : await factsOf(file, type); set({ state: "sending" });
        const r = await send(space, file, name, type, what, facts, (sent) => set({ sent: Math.min(sent, file.size) }), () => set({ state: "finishing" }));
        if (!o.quiet) { forget(u.id); if (r.version) toast(r.says); } refresh(space, ["files", "videos"]); ok(r);
        if (r.version && type.startsWith("video/")) void pictures(space, r.version.id, file);
      } catch (e) { if (o.quiet) { console.warn("upload", name, e); ok(null); } else set({ state: "failed", why: e instanceof Error && e.name !== "HubError" ? e.message : saying(e) }); }
    }
    void go();
  });
}
/** Several pictures for one static post go up as one version, in the order given. */
export async function uploadFiles(space: string, files: (Blob & { name?: string })[], what: FileUse, o: { note?: string } = {}): Promise<Uploaded[]> {
  const group = files.length > 1 ? crypto.randomUUID().slice(0, 12) : undefined, out: Uploaded[] = [];
  for (const [index, f] of files.entries()) { const r = await uploadFile(space, f, what.to === "version" ? { ...what, ...(o.note ? { note: o.note } : {}), ...(group ? { group, of: files.length, index } : {}) } : what); if (r) out.push(r); }
  return out;
}

const made = new Set<string>();
/** Makes and sends the poster and contact sheet of a version, once per visit. Safe to call for one that has them already. */
export async function pictures(space: string, versionId: string, src: Blob | string) {
  if (made.has(versionId)) return; made.add(versionId);
  try { const s = await shotsOf(src); await uploadFile(space, s.poster, { to: "poster", versionId }, { name: "poster.jpg", quiet: true }); await uploadFile(space, s.sheet, { to: "sheet", versionId }, { name: "sheet.jpg", quiet: true }); } catch (e) { console.warn("pictures", versionId, e); }
}
