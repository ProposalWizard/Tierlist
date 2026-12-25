/**
 * Uploads. They carry on while you move around the site, in small parts, so a bad connection only repeats a small piece.
 *   await uploadFiles(space.id, files, { to: "version", videoId }, { note })
 * The tray at the bottom of the screen shows them: how fast, how long still, stop, try again. If the page was closed half way,
 * picking the same file again goes on from where it was. While a video goes up, its poster and contact sheet are made from the
 * file on this device, and sent as soon as it is in. For one that has none, `useMissing` makes them from the hub's own copy.
 */
import { useEffect, useSyncExternalStore } from "react";
import type { FileUse, Version, VersionView } from "../../../shared/types";
import { toast } from "../kit/toast";
import { call, HubError } from "./api";
import { factsOf, NotNow, shotsOf, stillsSheet, type Facts, type Shots } from "./frames";
import { change, refresh } from "./hub";

export interface Uploading {
  id: number; space: string; name: string; /** The video it is a new version of. */ videoId: string | null; bytes: number; sent: number;
  state: "waiting" | "reading" | "sending" | "finishing" | "failed";
  /** The connection is gone. It carries on by itself. */ offline: boolean;
  /** Bytes a second, lately. */ speed: number | null; /** Seconds still to go. */ left: number | null;
  why: string | null; again: () => void; /** Stops it and takes it off the list. */ stop: () => void;
  /** Cut off when the page was closed. "Again" then asks for the same file. */ cut: string | null;
}
export interface Uploaded { says: string; name: string; fileId: string; version: Pick<Version, "id" | "n" | "videoId" | "note"> | null }
type Piece = Blob & { name?: string; lastModified?: number };

/* ------------------------------------------------ what the tray sees */
let list: Uploading[] = [], n = 0, told = 0; const ears = new Set<() => void>();
const tellNow = () => { clearTimeout(told); told = 0; list = [...list]; ears.forEach((f) => f()); }, tellSoon = () => { told ||= window.setTimeout(tellNow, 250); };
export const useUploads = () => useSyncExternalStore((f) => (ears.add(f), () => ears.delete(f)), () => list);
const live = () => list.some((u) => u.state !== "failed");
addEventListener("beforeunload", (e) => { if (live()) e.preventDefault(); });
/** A file dropped where nobody takes it would open in place of the hub. This listens last, when every part of the page has had its chance. */
const refuse = (e: DragEvent) => { if (e.defaultPrevented || !e.dataTransfer?.types.includes("Files")) return; e.preventDefault(); e.dataTransfer.dropEffect = "none"; };
for (const t of ["dragover", "drop"] as const) addEventListener(t, () => { removeEventListener(t, refuse); addEventListener(t, refuse); }, true);
/* A phone that goes to sleep stops sending, so the screen stays on while something is on its way. */
let awake: { release: () => Promise<void> } | null = null;
async function stayAwake() { try { if (live() && !awake && document.visibilityState === "visible") { const w = await navigator.wakeLock.request("screen"); awake = w; w.addEventListener("release", () => { awake = null; }); } else if (!live() && awake) await awake.release(); } catch { /* not on this device */ } }
document.addEventListener("visibilitychange", () => void stayAwake());

const TYPES: Record<string, string> = { mp4: "video/mp4", mov: "video/quicktime", m4v: "video/x-m4v", webm: "video/webm", mkv: "video/x-matroska", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", pdf: "application/pdf", txt: "text/plain" };
export const typeOf = (f: { name: string; type: string }) => f.type || TYPES[f.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream";

/* ------------------------------------------------ sending one piece, and not giving up */
/** `refused`: the hub said no, so asking again won't help. Anything else is the connection. */
const refused = (e: unknown) => (e instanceof HubError ? !/^(net|slow)$/.test(e.code) : !!(e as { refused?: boolean }).refused), stopped = (s?: AbortSignal) => !!s?.aborted;
/** The place we were sending to is no longer there. */
const over = (e: unknown) => (e instanceof HubError ? /^(no|gone|clash)$/.test(e.code) : refused(e));
const put = (url: string, body: Blob, type: string | null, onSent: (n: number) => void, signal: AbortSignal) => new Promise<unknown>((ok, no) => {
  const x = new XMLHttpRequest(); let quiet = 0; const listen = () => { clearTimeout(quiet); quiet = window.setTimeout(() => x.abort(), 45_000); }, end = () => { clearTimeout(quiet); signal.removeEventListener("abort", cut); }, cut = () => x.abort();
  x.open("PUT", url); if (type) x.setRequestHeader("content-type", type); x.upload.onprogress = (e) => { listen(); onSent(e.loaded); };
  x.onload = () => { end(); let j: { value?: unknown; code?: string; message?: string } = {}; try { j = JSON.parse(x.responseText) as typeof j; } catch { /* not ours */ } if (x.status < 300 && j.value) ok(j.value); else no(Object.assign(new Error(j.message ?? "The upload stopped."), { refused: x.status >= 400 && x.status < 500 && j.code !== "clash" })); };
  x.onerror = x.onabort = () => { end(); no(new Error("The connection dropped.")); }; signal.addEventListener("abort", cut); listen(); x.send(body);
});
/** Everyone waiting for the connection. "Try again" and coming back online wake them. */
const nap = new Set<() => void>(), wake = () => { for (const f of [...nap]) f(); }; addEventListener("online", wake);
const rest = (ms: number, signal: AbortSignal) => new Promise<void>((ok) => { const end = () => { clearTimeout(t); nap.delete(end); signal.removeEventListener("abort", end); ok(); }, t = setTimeout(end, ms); nap.add(end); signal.addEventListener("abort", end); });
async function stubborn<V>(fn: () => Promise<V>, signal: AbortSignal, o: { times?: number; onTrouble?: () => void } = {}): Promise<V> { for (let i = 0; ; i++) { try { return await fn(); } catch (e) { if (refused(e) || stopped(signal) || i + 1 >= (o.times ?? Infinity)) throw e; o.onTrouble?.(); await rest(navigator.onLine ? Math.min(15_000, 700 * 2 ** i) : 60_000, signal); if (stopped(signal)) throw e; } } }
/** Never more than four pieces at the same moment, or the rest of the site has to wait its turn. */
let busy = 0; const turn: (() => void)[] = []; const LANES = 4;
async function inLane<V>(fn: () => Promise<V>): Promise<V> { if (busy >= LANES) await new Promise<void>((r) => turn.push(r)); busy++; try { return await fn(); } finally { busy--; turn.shift()?.(); } }

/* ------------------------------------------------ one file */
interface Plan { fileId: string; url: string; partSize: number; parts: number; ends: number }
interface Part { part: number; etag: string }
interface Kept { plan: Plan; parts: Part[]; space: string; file: string; bytes: number; /** What the tray calls it. */ name: string; what: FileUse }
/* Which pieces are already there, so the same file can go on after the page was closed. */
const KEPT = "hub-uploads", book = (): Record<string, Kept> => { try { return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(KEPT) ?? "{}") as Record<string, Kept>).filter(([, k]) => k.plan.ends > Date.now() + 60_000)); } catch { return {}; } };
/** While a page is sending something it holds this, so another page knows it isn't cut off. */
function busyWith(key: string): () => void { let end = () => {}, over = false; void navigator.locks?.request(`hub-upload ${key}`, { ifAvailable: true }, (l) => (l && !over ? new Promise<void>((r) => { end = r; }) : undefined)).catch(() => {}); return () => { over = true; end(); }; }
const remember = (key: string, k: Kept | null) => { try { const b = book(); if (k) b[key] = k; else delete b[key]; localStorage.setItem(KEPT, JSON.stringify(b)); } catch { /* private window */ } };
const print = (space: string, f: Piece, name: string, what: FileUse) => [space, name, f.size, f.lastModified ?? 0, what.to, what.to === "version" ? what.videoId : JSON.stringify(what)].join("|");

/** Throws away the pieces of an upload nobody wants to finish. */
const drop = (key: string, url: string) => { remember(key, null); void fetch(new URL(url, location.href).pathname, { method: "DELETE" }).catch(() => {}); };

interface Watch { /** What the tray calls it. */ title: string; signal: AbortSignal; times?: number; onSent: (n: number) => void; onEnd: () => void; onTrouble: () => void; /** What clears away the pieces, once there are any. */ onPlan: (tidy: (() => void) | null) => void }
async function send(space: string, blob: Piece, name: string, type: string, what: FileUse, facts: Facts, w: Watch): Promise<Uploaded> {
  const key = print(space, blob, name, what), free = busyWith(key); if (list.some((u) => u.cut === key)) { list = list.filter((u) => u.cut !== key); tellNow(); }
  try { return await sendAs(key, space, blob, name, type, what, facts, w); } finally { free(); }
}
async function sendAs(key: string, space: string, blob: Piece, name: string, type: string, what: FileUse, facts: Facts, w: Watch): Promise<Uploaded> {
  const mine = { space, file: name, bytes: blob.size, name: w.title, what }, known = Object.fromEntries(Object.entries(facts).filter(([, v]) => v != null)), hold = { times: w.times, onTrouble: w.onTrouble };
  for (let kept: Kept | null = book()[key] ?? null; ; ) {
    const plan = kept?.plan ?? (await stubborn(() => call<Plan>(`/api/s/${space}/upload`, { name, type, bytes: blob.size, what, small: true }), w.signal, hold)).value, path = new URL(plan.url).pathname, run = new AbortController(), cut = () => run.abort(); w.signal.addEventListener("abort", cut);
    try {
      if (plan.parts === 1 && plan.partSize >= blob.size) { w.onPlan(null); return (await stubborn(() => inLane(() => put(`${path}?${new URLSearchParams(Object.entries(known).map(([k, v]) => [k, String(v)]))}`, blob, type, w.onSent, run.signal)), run.signal, hold)) as Uploaded; }
      w.onPlan(() => drop(key, plan.url)); const size = (i: number) => Math.min(plan.partSize, blob.size - (i - 1) * plan.partSize), done = new Map((kept?.parts ?? []).map((p) => [p.part, p.etag])), todo = Array.from({ length: plan.parts }, (_, i) => i + 1).filter((i) => !done.has(i)), moving = new Map<number, number>(), parts = () => [...done].map(([part, etag]) => ({ part, etag }));
      const show = () => w.onSent([...done.keys()].reduce((a, i) => a + size(i), 0) + [...moving.values()].reduce((a, b) => a + b, 0)); show(); remember(key, { ...mine, plan, parts: parts() });
      const t0 = performance.now(), had = done.size; let working = 0;
      // Two pieces at a time, and more only on a fast line: whatever is half way when the line drops has to be sent again.
      await new Promise<void>((ok, no) => {
        const hire = () => { working++; void worker().then(() => { if (!--working) ok(); }, no); };
        const worker = async () => {
          for (let i = todo.shift(); i && !run.signal.aborted; i = todo.shift()) {
            const at = i, r = (await stubborn(() => { moving.set(at, 0); return inLane(() => put(`${path}/${at}`, blob.slice((at - 1) * plan.partSize, at * plan.partSize), null, (x) => { moving.set(at, Math.min(x, size(at))); show(); }, run.signal)); }, run.signal, hold)) as Part;
            moving.delete(at); done.set(at, r.etag); remember(key, { ...mine, plan, parts: parts() }); show(); if (todo.length && working < LANES && ((done.size - had) * plan.partSize) / (performance.now() - t0) > 3000) hire();
          }
        };
        hire(); if (todo.length) hire();
      });
      w.onEnd(); const r = (await stubborn(() => call<Uploaded>(`${path}/done`, { parts: parts(), ...known }), run.signal, hold)).value; remember(key, null); return r;
    } catch (e) {
      run.abort(); if (stopped(w.signal)) throw e;
      // What we remembered no longer fits (it ran out, or was cleaned away): start this file from the beginning, once.
      if (over(e)) remember(key, null); if (kept && over(e)) { kept = null; w.onSent(0); continue; } throw e;
    } finally { w.signal.removeEventListener("abort", cut); }
  }
}
/** Puts uploads that a closed page cut off back in the tray. A page can't open a file by itself, so a person chooses it again. */
export async function cutOff(space: string) {
  const held = new Set((await navigator.locks?.query().catch(() => null))?.held?.map((l) => l.name));
  for (const [key, k] of Object.entries(book())) {
    if (k.space !== space || held.has(`hub-upload ${key}`) || list.some((u) => u.cut === key)) continue; if (k.what.to !== "version" || k.what.group) { remember(key, null); continue; }
    const { what } = k, sent = Math.min(k.bytes, k.parts.length * k.plan.partSize), off = () => { list = list.filter((x) => x.cut !== key); tellNow(); }, why = (words: string) => { list = list.map((x) => (x.cut === key ? { ...x, why: words } : x)); tellNow(); };
    const again = async () => {
      const [f] = await pickFiles({ many: false }); if (!f) return; if (f.size !== k.bytes) return why(`That is another file. Choose "${k.file}".`);
      // The same file, only saved again since: pieces of two files must never end up in one, so it starts from the beginning.
      off(); if (print(space, f, f.name, what) !== key) drop(key, k.plan.url); void start(space, [{ blob: f, name: f.name, type: typeOf(f), what }], k.name);
    };
    list = [...list, { id: ++n, space, name: k.name, videoId: what.videoId, bytes: k.bytes, sent, state: "failed", offline: false, speed: null, left: null, cut: key, why: `It stopped at ${Math.floor((sent / k.bytes) * 100)}% when the page was closed. Choose "${k.file}" again and it carries on.`, again: () => void again(), stop: () => { off(); drop(key, k.plan.url); } }]; tellNow();
  }
}
/** Asks for files from this device. An empty list when the person changes their mind. */
export const pickFiles = (o: { accept?: string; many?: boolean } = {}) => new Promise<File[]>((ok) => { const i = document.createElement("input"); i.type = "file"; i.multiple = o.many !== false; i.accept = o.accept ?? "video/*,image/*,.mkv,.mov,.mp4"; i.onchange = () => ok([...(i.files ?? [])]); i.oncancel = () => ok([]); i.click(); });

/* ------------------------------------------------ the queue: two at a time, and versions of one video in the order you gave them */
interface Item { blob: Piece; name: string; type: string; what: FileUse }
interface Job { u: Uploading; space: string; items: Item[]; stop: AbortController; tidy: (() => void) | null; at: [number, number][]; ok: (r: Uploaded[]) => void; out: Uploaded[]; sent: number[]; /** Its poster and contact sheet, made on the way. */ shots?: Promise<Made> }
const jobs: Job[] = [], MOST = 2;
const set = (j: Job, p: Partial<Uploading>, soon = false) => { Object.assign(j.u, p); list = list.map((x) => (x.id === j.u.id ? { ...j.u } : x)); if (soon) tellSoon(); else tellNow(); };
const next = () => { for (const [i, j] of jobs.entries()) { if (jobs.filter((x) => /^(reading|sending|finishing)$/.test(x.u.state)).length >= MOST) return; if (j.u.state === "waiting" && !jobs.slice(0, i).some((x) => x.u.videoId && x.u.videoId === j.u.videoId && x.u.state !== "failed")) void go(j); } void stayAwake(); };
function gone(j: Job) { const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); list = list.filter((x) => x.id !== j.u.id); tellNow(); next(); }
function moved(j: Job, sent: number) {
  const now = performance.now(); if (sent < (j.at.at(-1)?.[1] ?? 0)) j.at = []; j.at.push([now, sent]); while (j.at.length > 2 && now - j.at[0]![0] > 9000) j.at.shift();
  const [t0, s0] = j.at[0]!, long = (now - t0) / 1000, speed = long > 1 && sent > s0 ? (sent - s0) / long : j.u.speed; set(j, { sent, offline: false, speed, left: speed ? Math.max(1, Math.round((j.u.bytes - sent) / speed)) : null }, true);
}
/** What just landed. Several close together are said in one message. */
const landed: string[] = []; let soon = 0;
const say = (words: string) => { landed.push(words); clearTimeout(soon); soon = window.setTimeout(() => { toast(landed.length > 1 ? `${landed.length} uploads are in. They are waiting for review.` : landed[0]!); landed.length = 0; }, jobs.length ? 1500 : 0); };
async function go(j: Job) {
  const { space, items } = j; set(j, { state: "reading", why: null, offline: false, speed: null, left: null }); j.at = [];
  try {
    for (let i = j.out.length; i < items.length; i++) {
      const it = items[i]!, facts = await factsOf(it.blob, it.type); if (j.stop.signal.aborted) return; set(j, { state: "sending" });
      if (it.what.to === "version" && !j.shots) { j.shots = inTurn(() => { if (j.stop.signal.aborted) throw new Error("stopped"); return it.type.startsWith("video/") ? shotsOf(it.blob) : sheetOnly(items.map((x) => x.blob)); }); j.shots.catch(() => {}); }
      j.out.push(await send(space, it.blob, it.name, it.type, it.what, facts, { title: j.u.name, signal: j.stop.signal, onSent: (x) => { j.sent[i] = Math.min(x, it.blob.size); moved(j, j.sent.reduce((a, b) => a + b, 0)); }, onEnd: () => { if (i === items.length - 1) set(j, { state: "finishing" }); }, onTrouble: () => { j.at = []; set(j, { offline: true, speed: null, left: null }); }, onPlan: (t) => { j.tidy = t; } })); j.sent[i] = it.blob.size;
    }
    const last = j.out[j.out.length - 1]!, w = items[0]!.what, note = w.to === "version" ? w.note?.trim() : undefined; refresh(space, ["files", "videos"]);
    // Its pictures belong to it. Whoever leaves as soon as it says "uploaded" would otherwise take them along.
    if (last.version && j.shots) { set(j, { state: "finishing" }); await Promise.race([pictures(space, last.version.id, () => j.shots!, true), pause(5000)]); }
    gone(j); if (last.version) say(last.says); j.ok(j.out);
    // Picked up again with other words about what changed: the new words win.
    if (last.version && note && note !== last.version.note) void change(space, "version.note", { id: last.version.id, note });
  } catch (e) { if (j.stop.signal.aborted) return; set(j, { state: "failed", offline: false, speed: null, left: null, why: e instanceof Error ? e.message : "The upload stopped." }); next(); }
}
function start(space: string, items: Item[], name: string, had: Uploaded[] = []): Promise<Uploaded[]> {
  return new Promise((ok) => {
    const j: Job = { space, items, stop: new AbortController(), tidy: null, at: [], ok, out: [...had], sent: had.map((_, i) => items[i]!.blob.size), u: { id: ++n, space, name, videoId: items[0]!.what.to === "version" ? items[0]!.what.videoId : null, bytes: items.reduce((a, x) => a + x.blob.size, 0), sent: 0, state: "waiting", offline: false, speed: null, left: null, why: null, cut: null, again: () => { if (j.u.state === "failed") { set(j, { state: "waiting", why: null }); next(); } else wake(); }, stop: () => {
      if (j.stop.signal.aborted) return; const left = j.u.state === "failed"; j.stop.abort(); gone(j); ok([]); if (left) return void j.tidy?.();
      // A slip of the finger on a big file: the pieces stay for a moment, so it can go on from where it was.
      const t = setTimeout(() => j.tidy?.(), 9000); toast(`Stopped "${name}".`, { label: "Carry on", go: () => { clearTimeout(t); void start(space, items, name, j.out); } });
    } } };
    jobs.push(j); list = [...list, j.u]; tellNow(); next();
  });
}

/** Sends one file. Resolves when it is safely in the hub; null when it was stopped (or, for a quiet one, when it failed). */
export async function uploadFile(space: string, file: Piece, what: FileUse, o: { name?: string; /** No tray and no message: for posters and sheets. */ quiet?: boolean } = {}): Promise<Uploaded | null> {
  const name = o.name ?? file.name ?? "file", type = typeOf({ name, type: file.type }); if (!o.quiet) return (await start(space, [{ blob: file, name, type, what }], name))[0] ?? null;
  try { const r = await send(space, file, name, type, what, { seconds: null, width: null, height: null }, { title: name, signal: new AbortController().signal, times: 5, onSent: () => {}, onEnd: () => {}, onTrouble: () => {}, onPlan: () => {} }); refresh(space, ["files", "videos"]); return r; } catch (e) { console.warn("upload", name, e); return null; }
}
/** Several pictures for one static go up as one version, in the order given. Several films for one video become one version each, in that order. */
export async function uploadFiles(space: string, files: Piece[], what: FileUse, o: { note?: string; /** What the tray calls them together. */ name?: string } = {}): Promise<Uploaded[]> {
  const items = files.map((blob): Item => { const name = blob.name ?? "file"; return { blob, name, type: typeOf({ name, type: blob.type }), what: what.to === "version" && o.note ? { ...what, note: o.note } : what }; });
  if (what.to === "version" && items.length > 1 && items.every((x) => x.type.startsWith("image/"))) { const group = crypto.randomUUID().slice(0, 12); return start(space, items.map((x, index) => ({ ...x, what: { ...x.what, group, of: items.length, index } as FileUse })), o.name ?? `${items.length} pictures`); }
  return (await Promise.all(items.map((x) => start(space, [x], items.length === 1 ? (o.name ?? x.name) : x.name)))).flat();
}

/* ------------------------------------------------ posters and contact sheets */
/** One film at a time: each needs the device's whole attention for a few seconds. */
let line: Promise<unknown> = Promise.resolve();
const inTurn = <V>(fn: () => Promise<V>): Promise<V> => { const p = line.then(fn); line = p.catch(() => {}); return p; };
/** A static is its own poster. */
type Made = Partial<Shots> & Pick<Shots, "sheet">;
const sheetOnly = async (pics: (Blob | string)[]): Promise<Made> => ({ sheet: await stillsSheet(pics) });
/** Tried in this visit, with or without luck. */
const tried = new Set<string>(), quiet = { failed: () => {} };
/** Sends the poster and contact sheet of a version. When it isn't up to us (they are there, or another device is making them): how long to leave it. */
async function pictures(space: string, id: string, make: (urls: string[], film: boolean) => Promise<Made>, soon = false): Promise<number> {
  const ours = await change(space, "version.shoot", { id, soon }, quiet); if (!ours) return 60_000; if (ours.wait !== undefined) return ours.wait; tried.add(id);
  try {
    const s = await make(ours.urls, ours.film), put = async (to: "poster" | "sheet") => { if (ours[to] && s[to] && !(await uploadFile(space, s[to], { to, versionId: id }, { name: `${to}.jpg`, quiet: true }))) throw new Error("it could not be sent"); };
    await put("poster"); await put("sheet"); const { seconds, width, height } = s.facts ?? {}; if (ours.facts && seconds && width && height) await change(space, "version.facts", { id, seconds, width, height }, quiet); return 0;
  } catch (e) { void change(space, "version.shoot", { id, failed: true }, quiet); if (e instanceof NotNow) { tried.delete(id); return 5 * 60_000; } console.info("No pictures for", id, String(e)); return 0; }
}

/* Versions without pictures: sent in by a chat, or the page was closed too soon. A screen that shows them makes them, when nothing else goes on. */
type Bare = Pick<VersionView, "id" | "at" | "via" | "poster" | "sheet">;
let bare: { space: string; ids: string[]; most: boolean } | null = null, looking = false, few = 5;
/** Not before this moment. */
const from = new Map<string, number>();
const pause = (ms: number) => new Promise<void>((ok) => { setTimeout(ok, ms); });
/** A pause that ends early when there is something new to look at. */
let nudge = () => {}; const doze = (ms: number) => new Promise<void>((ok) => { const t = setTimeout(ok, ms); nudge = () => { clearTimeout(t); ok(); }; });
const calm = () => document.visibilityState === "visible" && navigator.onLine && !live() && ![...document.querySelectorAll("video")].some((v) => !v.paused && !v.ended);
/** Stands aside while something plays or goes up. Gives up when that takes long, and before the hub lets another device try. */
function polite() { const t0 = performance.now(); return async () => { for (let i = 0; !calm(); i++) { if (i > 30) throw new NotNow(); await pause(1500); } if (performance.now() - t0 > 210_000) throw new NotNow(); }; }
async function fillIn() {
  if (looking) return nudge(); looking = true;
  try {
    // The screen itself first.
    for (await pause(2500); bare && (few > 0 || !bare.most); ) {
      const { space, ids, most } = bare, now = Date.now(), left = ids.filter((id) => !tried.has(id)), id = left.find((x) => (from.get(x) ?? 0) <= now); if (!left.length) return;
      if (!id) await doze(Math.min(...left.map((x) => from.get(x) ?? 0)) - now + 50); else if (!calm()) await doze(1500);
      else { from.set(id, Date.now() + (await inTurn(() => pictures(space, id, (urls, film) => (film ? shotsOf(urls[0]!, polite()) : sheetOnly(urls)))))); if (most && tried.has(id)) few--; }
    }
  } finally { looking = false; }
}
/**
 * Give it the versions on the screen, newest first. Those without a poster or contact sheet get them quietly: one at a time, never while something
 * plays or uploads, and not for someone who asked their browser to save data. `most`: five in one visit are enough.
 */
export function useMissing(space: string, versions: readonly Bare[], o: { on?: boolean; most?: boolean } = {}) {
  const on = o.on !== false && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData, ids = on ? versions.filter((v) => !v.poster || !v.sheet).map((v) => v.id).join() : "", most = !!o.most;
  // Someone's own browser makes them from the file it has, so a version that just came in from a person waits a little.
  for (const v of versions) if (!from.has(v.id)) from.set(v.id, v.via === "site" && Date.now() - v.at < 25_000 ? Date.now() + 25_000 : 0);
  useEffect(() => { if (!ids) return; const mine = { space, ids: ids.split(","), most }; bare = mine; void fillIn(); return () => { if (bare === mine) { bare = null; nudge(); } }; }, [space, ids, most]);
}
