/** Files and versions: who uploaded what, and which cut is approved. */
import { onEdits } from "../../shared/stand";
import { same, token } from "../lib/secret";
import { saySeconds, sayTime } from "../../shared/page";
import { addDays, clip, midWhen, niceDay } from "../../shared/time";
import type * as T from "../../shared/types";
import { action, has, needle, newId, oops, query, z, zDay, zId, zMaybe, type Ctx } from "./kit";
import { allCards } from "./cards";
import { findVideo, label, pushStage, setStage, zStage } from "./videos";
import { extOf, fileName, urlOf, versionViews } from "./views";
import { coverChanged, followVersion, holdsVersion, yesOf } from "./posts";
import { boardOf, hang } from "./boards";

export const MAX_BYTES = 20 * 1024 ** 3;
const kindOf = (type: string): T.FileRow["kind"] => (/^video\//.test(type) ? "video" : /^image\//.test(type) ? "image" : /^audio\//.test(type) ? "audio" : /pdf|text|document|sheet|json/.test(type) ? "doc" : "other");
const TYPES: Record<string, string> = { mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", m4v: "video/mp4", mkv: "video/x-matroska", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", pdf: "application/pdf", srt: "text/plain", txt: "text/plain" };
/** Files a browser could run as a page are stored, but only ever handed back as a download. A type that isn't one would break every download, so then the name decides. */
export const typeFor = (name: string, type: string) => { const t = (type || "").toLowerCase().split(";")[0]!.trim(); return /^[\w.+-]+\/[\w.+-]+$/.test(t) && t !== "application/octet-stream" ? t : (TYPES[/\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? ""] ?? "application/octet-stream"); };

const zUse = z.discriminatedUnion("to", [
  z.object({ to: z.literal("version"), videoId: zId, note: z.string().max(1000).optional(), group: z.string().max(40).optional(), of: z.number().int().min(1).max(35).optional(), index: z.number().int().min(0).max(34).optional(), n: z.number().int().min(1).max(99).optional(), ready: z.boolean().optional() }).strict(),
  z.object({ to: z.literal("poster"), versionId: zId }).strict(), z.object({ to: z.literal("cover"), videoId: zId }).strict(), z.object({ to: z.literal("swipe"), swipeId: zId }).strict(), z.object({ to: z.literal("swipe-thumb"), swipeId: zId }).strict(),
  z.object({ to: z.literal("sheet"), versionId: zId }).strict(), z.object({ to: z.literal("swipe-sheet"), swipeId: zId }).strict(),
  z.object({ to: z.literal("board"), boardId: zId }).strict(), z.object({ to: z.literal("clip"), videoId: zId, note: z.string().max(1000).optional() }).strict(), z.object({ to: z.literal("doc"), docId: zId }).strict(), z.object({ to: z.literal("account"), accountId: zId }).strict(), z.object({ to: z.literal("loose") }).strict(),
]);
const facts = { seconds: z.number().min(0).max(1e6).nullable().optional(), width: z.number().int().min(1).max(20000).nullable().optional(), height: z.number().int().min(1).max(20000).nullable().optional() };

export function addVersion(c: Ctx, v: T.Video, files: T.FileRow[], o: { note?: string | null; posterId?: string | null; /** The number its name says. */ n?: number; /** Finished: it needs no look first. */ ready?: boolean; by: string; via: T.Via; label: string | null }): T.Version {
  if (!files.length) throw oops("bad", "There is no file to add.");
  const f = files[0]!, want = v.kind === "static" ? "image" : "video";
  if (files.some((x) => x.state !== "ready")) throw oops("clash", "The upload isn't finished yet.");
  if (v.kind === "static" ? files.some((x) => x.kind !== "image") : f.kind !== "video") throw oops("bad", want === "image" ? "This is a static, so it needs a picture." : "This needs a video file.");
  const n = Math.max(o.n ?? 0, c.count("SELECT coalesce(max(n),0)+1 n FROM versions WHERE videoId=?", v.id));
  const row = c.t.versions.insert({ id: newId("r"), videoId: v.id, n, files: files.map((x) => x.id), posterId: o.posterId ?? null, sheetId: null, note: o.note?.trim() || null, seconds: f.seconds, width: f.width, height: f.height, by: o.by, via: o.via, label: o.label, at: c.now, approvedBy: null, approvedAt: null, approvedVia: null });
  c.t.videos.patch(v.id, { latestVersionId: row.id, changedAt: c.now });
  c.event("version_added", { videoId: v.id, text: `${label(v)}, version ${n}`, data: { versionId: row.id, n }, who: { personId: o.by, via: o.via, label: o.label } });
  // A cut is looked at first (Edits). A finished one waits to go out (Ready to upload): when whoever sent it says so, or when the video was called finished before its film was here.
  const now = { ...v, latestVersionId: row.id }, done = o.ready || (v.stage === "ready" && !v.latestVersionId);
  if (v.stage === "ready" && !done) setStage(c, now, "review"); else pushStage(c, now, done ? "ready" : "review");
  c.touch("videos", "files"); return row;
}

/** A link to upload with lasts two days. It ends when its person leaves: a new cover alone would take the yes away from a waiting post. */
function stillHere(c: Ctx, f: T.FileRow) { const by = c.t.people.get(f.by); if (by?.goneAt) throw oops("gone", `${by.name} isn't in this profile any more, so that file was not kept.`); }
/** A person puts a picture on a whiteboard with their own hand; for a chat the hub does it. */
const fromChat = (f: T.FileRow) => f.via === "claude" || f.via === "bot";
/** An upload has landed: put the file where it was meant to go. */
function place(c: Ctx, f: T.FileRow) {
  const w = f.what; if (!w) return null;
  const who = { by: f.by, via: f.via, label: f.label };
  if (w.to === "version") {
    const v = c.t.videos.get(w.videoId); if (!v) return null;
    if ((w.of ?? 1) > 1) {
      const all = c.t.files.where("state='ready' AND instr(what, ?)>0 ORDER BY at", `"group":${JSON.stringify(w.group ?? "")}`).filter((x) => x.what?.to === "version" && x.what.videoId === v.id && x.what.group === w.group);
      if (all.length < w.of!) return null;
      const idx = (x: T.FileRow) => (x.what?.to === "version" ? (x.what.index ?? 0) : 0);
      return addVersion(c, v, all.sort((a, b) => idx(a) - idx(b)), { ...who, note: w.note, n: w.n, ready: w.ready });
    }
    return addVersion(c, v, [f], { ...who, note: w.note, n: w.n, ready: w.ready });
  }
  if (w.to === "poster") { if (c.t.versions.get(w.versionId)) c.t.versions.patch(w.versionId, { posterId: f.id }); c.touch("videos"); }
  if (w.to === "sheet") { if (c.t.versions.get(w.versionId)) c.t.versions.patch(w.versionId, { sheetId: f.id }); c.touch("videos"); }
  if (w.to === "swipe-sheet") { if (c.t.swipes.get(w.swipeId)) c.t.swipes.patch(w.swipeId, { sheetId: f.id }); c.touch("swipes"); }
  if (w.to === "cover") { if (c.t.videos.get(w.videoId)) { c.t.videos.patch(w.videoId, { coverId: f.id, changedAt: c.now }); coverChanged(c, w.videoId, { personId: f.by, via: f.via, label: f.label }); } c.touch("videos"); }
  if (w.to === "swipe") {
    // Another file for the same example: the old one's frames go, and without a link its picture and length too. The new ones follow the file.
    const s = c.t.swipes.get(w.swipeId), other = !!s?.fileId && s.fileId !== f.id;
    if (s) c.t.swipes.patch(s.id, { fileId: f.id, ...(other ? { sheetId: null, ...(s.url ? {} : { thumbId: null, seconds: f.seconds }) } : {}) }); c.touch("swipes");
  }
  if (w.to === "swipe-thumb") { if (c.t.swipes.get(w.swipeId)) c.t.swipes.patch(w.swipeId, { thumbId: f.id }); c.touch("swipes"); }
  if (w.to === "account") { if (c.t.accounts.get(w.accountId)) c.t.accounts.patch(w.accountId, { pictureId: f.id }); c.touch("accounts"); }
  if (w.to === "board") { c.touch("boards"); if (fromChat(f) && f.width) hang(c, w.boardId, f); }
  if (w.to === "clip" && f.width) hangClip(c, f);
  return null;
}
/** A clip lands on the whiteboard of its video. It is something to cut from, not a version: nobody has to review it, and no post can send it. */
function hangClip(c: Ctx, f: T.FileRow) { if (f.what?.to === "clip" && c.t.videos.get(f.what.videoId)) hang(c, boardOf(c, f.what.videoId, { personId: f.by, via: f.via, label: f.label }).id, f, f.what.note); }
export function syncApproved(c: Ctx, videoId: string) {
  const a = c.t.versions.first("videoId=? AND approvedAt IS NOT NULL ORDER BY n DESC", videoId), l = c.t.versions.first("videoId=? ORDER BY n DESC", videoId);
  c.db.run("UPDATE videos SET approvedVersionId=?, latestVersionId=?, changedAt=? WHERE id=?", a?.id ?? null, l?.id ?? null, c.now, videoId); followVersion(c, videoId); c.touch("files");
}
/** `by`: the person whose yes it is. A chat or a bot can only pass one on. */
export function approveVersion(c: Ctx, r: T.Version, how: string, by = c.who.personId, quiet = false) {
  if (r.approvedAt) return;
  c.t.versions.patch(r.id, { approvedBy: by, approvedAt: c.now, approvedVia: how }); syncApproved(c, r.videoId);
  const v = c.t.videos.get(r.videoId)!; if (!quiet) c.event("version_approved", { videoId: v.id, text: `${label(v)}, version ${r.n}`, data: { versionId: r.id, n: r.n, ...(c.who.via === "site" ? {} : { how }) }, who: { personId: by, via: c.who.via, label: c.who.label } }); c.touch("videos", "posts");
}

/** After a yes to its newest cut a video is finished: it moves on from Edits to Ready to upload. */
const finished = (c: Ctx, videoId: string, quiet = false) => { const v = c.t.videos.get(videoId)!; if (v.approvedVersionId && v.approvedVersionId === v.latestVersionId) pushStage(c, v, "ready", quiet); };

/**
 * What whoever sent a file hears back: one plain sentence, and the one thing that is easy to miss. A post that is booked goes on sending the
 * version it was made with, so a new version alone changes nothing about tonight. One that waits for a yes moves to a new version once that VERSION is approved;
 * a yes to the post itself is always a yes to the version in it.
 */
function landed(c: Ctx, f: T.FileRow, r: T.Version | null): { file: T.FileRow; version: T.Version | null; says: string; /** How long it is, and how long its script takes to say. For a chat, which would look that up next. */ long: string | null; name: string } {
  const w = f.what, v = r && c.t.videos.get(r.videoId);
  if (r && v) {
    const old = c.t.posts.where("videoId=? AND versionId<>? AND state IN ('draft','approved') ORDER BY coalesce(at,0)", v.id, r.id).flatMap((p) => { const n = c.t.versions.get(p.versionId)?.n ?? r.n; return n < r.n ? [{ p, n }] : []; }), when = (p: T.Post) => (p.at == null ? "" : ` ${midWhen(p.at, c.tz, c.now)}`), one = old[0], free = (p: T.Post) => p.state === "draft" && !p.pinned;
    const still = !one ? "" : old.length > 1 ? ` ${old.length} posts still send an older one: ${old.slice(0, 3).map((x) => `version ${x.n}${when(x.p)}`).join(", ")}${old.length > 3 ? " and more" : ""}.${old.some((x) => free(x.p)) ? " To send this one in the ones that wait for a yes, approve this version first." : ""}` : one.p.state === "approved" ? ` Version ${one.n} is booked for${when(one.p)}, with ${one.p.approvedBy ? `${c.name(one.p.approvedBy)}'s` : "a"} yes; this one is not in it.` : ` The post${when(one.p) && ` for${when(one.p)}`} still waits, and a yes to it sends version ${one.n}. To send this one, put it in that post first${free(one.p) ? ", or approve this version" : ""}.`;
    const body = v.kind === "static" ? "" : (c.t.docs.first("videoId=? AND kind='script' AND archivedAt IS NULL", v.id)?.body ?? ""), say = body.trim() ? saySeconds(body) : 0, is = [f.seconds && `it is ${clip(f.seconds)} long`, say > 0 && `its script takes about ${sayTime(say)} to say`].filter(Boolean).join(", and ");
    return { file: f, version: r, name: fileName(v, r.n, extOf(f.name, f.type)), long: is ? `I${is.slice(1)}.` : null, says: `Uploaded as version ${r.n} of ${v.code} "${v.title}". ${v.stage === "ready" ? "It is on Ready to upload." : `It waits on Edits for somebody to look at it.${fromChat(f) && v.stage === "review" ? " If it is finished and checked, save_video with stage ready puts it on Ready to upload." : ""}`}${still}` };
  }
  const says = !w ? "It is in." : w.to === "version" ? `Picture ${(w.index ?? 0) + 1} of ${w.of ?? 1} is in.` : w.to === "cover" ? "It is the cover now." : w.to === "swipe" ? "It is the file of that example now." : w.to === "board" ? "It is in, and on the whiteboard in a moment." : w.to === "clip" ? `It is in, and on the whiteboard of ${c.t.videos.get(w.videoId)?.code ?? "its video"} in a moment.` : "It is in.";
  return { file: f, version: null, says, long: null, name: f.name };
}

export const fileRules = {
  "file.start": action(z.object({ name: z.string().trim().min(1).max(300), type: z.string().max(120).default(""), bytes: z.number().int().min(1).nullable().optional(), what: zUse, ...facts }).strict(), {}, (c, a) => {
    if (a.bytes && a.bytes > MAX_BYTES) throw oops("bad", "That file is over 20 GB. Export a smaller one.");
    const w = a.what, only = c.who.only, clips = !!only?.includes("clip"); if (only && !only.includes("upload") && !w.to.startsWith("swipe") && !(clips && (w.to === "clip" || w.to === "board" || w.to === "doc"))) throw oops("no", clips ? `${c.who.label ?? "This key"} can hand over a clip or add a file to a page, a whiteboard or an example, but it can't send a version or a cover.` : `${c.who.label ?? "This key"} can only add files to the swipe file.`);
    if (w.to === "version" || w.to === "cover" || w.to === "clip") w.videoId = findVideo(c, w.videoId).id;
    if (w.to === "clip" && !["video", "image"].includes(kindOf(typeFor(a.name, a.type)))) throw oops("bad", "A clip is a film or a picture. Put another kind of file on a page.");
    if ((w.to === "poster" || w.to === "sheet") && !c.t.versions.get(w.versionId)) throw oops("gone", "That version is gone.");
    if ((w.to === "swipe" || w.to === "swipe-thumb" || w.to === "swipe-sheet") && !c.t.swipes.get(w.swipeId)) throw oops("gone", "That example is gone.");
    if (w.to === "board" && !c.t.boards.get(w.boardId)) throw oops("gone", "That whiteboard is gone.");
    if (w.to === "doc" && !c.t.docs.get(w.docId)) throw oops("gone", "That page is gone.");
    const type = typeFor(a.name, a.type), id = newId("f"), ext = extOf(a.name, type), stem = a.name.replace(/\.[a-z0-9]{2,5}$/i, "").normalize("NFKD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";
    return c.t.files.insert({ id, key: `${c.space.id}/${id}/${stem}.${ext}`, name: a.name, type, bytes: a.bytes ?? null, kind: kindOf(type), width: a.width ?? null, height: a.height ?? null, seconds: a.seconds ?? null, state: "uploading", what: w, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, readyAt: null });
  }),
  "file.ready": action(z.object({ id: zId, bytes: z.number().int().min(0), ...facts }).strict(), { hub: true }, (c, a) => {
    const f = c.t.files.get(a.id); if (!f) throw oops("gone", "That upload is gone."); stillHere(c, f);
    // Asked twice, because the first answer got lost on the way: say the same again.
    if (f.state === "ready") return landed(c, f, f.what?.to === "version" ? c.t.versions.first("videoId=? AND instr(files, ?)>0", f.what.videoId, f.id) : null);
    const g = c.t.files.patch(f.id, { state: "ready", bytes: a.bytes, readyAt: c.now, ...(a.seconds ? { seconds: a.seconds } : {}), ...(a.width ? { width: a.width } : {}), ...(a.height ? { height: a.height } : {}) });
    // Sent with nothing but a link: the hub reads the length and the size from the file itself, in a moment.
    if ((g.kind === "video" && !(g.seconds && g.width)) || (g.kind === "image" && !g.width)) if (g.what?.to === "version" || g.what?.to === "swipe" || g.what?.to === "clip" || (g.what?.to === "board" && fromChat(g))) c.job("file.facts", g.id);
    c.touch("files"); return landed(c, g, place(c, g));
  }),
  /** What a short upload link stands for. Only the file door asks, after it has checked the link's own mark. */
  "file.way": query([], z.object({ id: zId }).strict(), (c, a) => { const f = c.t.files.get(a.id); if (!f || f.state === "gone") throw oops("gone", "That upload is gone. Start it again."); return { key: f.key, name: f.name, type: f.type, up: f.up ?? null, /** A still and a sheet of frames are welcome after it. */ look: f.what?.to === "version" || f.what?.to === "swipe" }; }, { hub: true, fresh: true }),
  /** The length and size the hub read from a file that came without them. Nothing found: a picture for a whiteboard is put there all the same. */
  "file.facts": action(z.object({ id: zId, ...facts }).strict(), { hub: true }, (c, a) => {
    const was = c.t.files.get(a.id), w = was?.what; if (!was || was.state !== "ready") return { ok: true };
    const got = { ...(a.seconds && !was.seconds ? { seconds: a.seconds } : {}), ...(a.width && a.height && !was.width ? { width: a.width, height: a.height } : {}) }, some = Object.keys(got).length > 0, f = some ? c.t.files.patch(was.id, got) : was; if (some) c.touch("files");
    if (w?.to === "board" && fromChat(was)) hang(c, w.boardId, f); if (w?.to === "clip") hangClip(c, f); if (!some) return { ok: true };
    if (w?.to === "version") { const r = c.t.versions.first("videoId=? AND instr(files, ?)>0", w.videoId, f.id); if (r && r.files[0] === f.id && !(r.seconds && r.width)) { c.t.versions.patch(r.id, { seconds: f.seconds, width: f.width, height: f.height }); c.touch("videos", "posts"); } }
    if (w?.to === "swipe" && f.seconds) { const s = c.t.swipes.get(w.swipeId); if (s && s.seconds == null) { c.t.swipes.patch(s.id, { seconds: f.seconds }); c.touch("swipes"); } }
    return { ok: true };
  }),
  /** A still or a sheet of frames that comes after a file on the same link. Only the first of each counts, so nobody can swap one later. */
  "file.side": action(z.object({ id: zId, side: z.enum(["poster", "sheet"]), bytes: z.number().int().min(1), type: z.enum(["image/jpeg", "image/png", "image/webp"]) }).strict(), { hub: true }, (c, a) => {
    const f = c.t.files.get(a.id), w = f?.what; if (!f || f.state === "gone") throw oops("gone", "That upload is gone."); stillHere(c, f); if (f.state !== "ready") throw oops("clash", "Send the file itself first."); let what: T.FileUse | null = null;
    if (w?.to === "version") { const r = c.t.versions.first("videoId=? AND instr(files, ?)>0", w.videoId, f.id); if (!r) throw oops("clash", "Send all the pictures first."); if (a.side === "poster" ? r.posterId : r.sheetId) return null; what = { to: a.side, versionId: r.id }; }
    else if (w?.to === "swipe") { const s = c.t.swipes.get(w.swipeId); if (!s) throw oops("gone", "That example is gone."); if (a.side === "poster" ? s.thumbId : s.sheetId) return null; what = { to: a.side === "poster" ? "swipe-thumb" : "swipe-sheet", swipeId: s.id }; }
    else throw oops("bad", "Only a video, a static or an example has those.");
    const id = newId("f"), ext = a.type.split("/")[1]!.replace("jpeg", "jpg"); return c.t.files.insert({ id, key: `${c.space.id}/${id}/${a.side}.${ext}`, name: `${a.side}.${ext}`, type: a.type, bytes: a.bytes, kind: "image", width: null, height: null, seconds: null, state: "uploading", what, by: f.by, via: f.via, label: f.label, at: c.now, readyAt: null });
  }),
  /** Length and size, read by a browser that has the video open. */
  "version.facts": action(z.object({ id: zId, seconds: z.number().min(0).max(1e6), width: z.number().int().min(1).max(20000), height: z.number().int().min(1).max(20000) }).strict(), { may: "look" }, (c, a) => {
    const r = c.t.versions.get(a.id); if (!r || (r.seconds && r.width)) return { ok: true };
    c.t.versions.patch(a.id, { seconds: a.seconds, width: a.width, height: a.height }); if (r.files[0]) c.t.files.patch(r.files[0], { seconds: a.seconds, width: a.width, height: a.height });
    c.touch("videos", "files"); return { ok: true };
  }),
  /**
   * Asked by a browser that is about to make the poster and contact sheet. One device gets the link, so two people with the library open don't both
   * do the same one; the other hears how long to `wait`. Its turn ends after four minutes, or one when it has the film itself (`soon`), or when it `failed`.
   */
  "version.shoot": action(z.object({ id: zId, soon: z.boolean().optional(), failed: z.boolean().optional() }).strict(), { site: true }, (c, a) => {
    const held = Object.fromEntries(Object.entries(c.meta<Record<string, number>>("shoot") ?? {}).filter(([id, until]) => until > c.now && !(a.failed && id === a.id)));
    if (a.failed) { c.setMeta("shoot", held); return null; }
    const r = c.t.versions.get(a.id), fs = r ? r.files.flatMap((id) => c.t.files.get(id) ?? []).filter((f) => f.state === "ready") : [], film = fs[0]?.kind === "video", poster = film && !r!.posterId;
    if (!r || !fs.length || (!film && fs[0]!.kind !== "image") || (!poster && r.sheetId)) return null; if (held[r.id]) return { wait: held[r.id]! - c.now };
    c.setMeta("shoot", { ...held, [r.id]: c.now + (a.soon ? 60_000 : 4 * 60_000) }); return { urls: fs.map((f) => c.out.link(f)), film, poster, sheet: !r.sheetId, facts: film && (!r.seconds || !r.width) };
  }),
  "version.approve": action(z.object({ id: zId, said: z.string().max(500).optional(), /** Whose yes it is, from a bot that works for everybody. */ from: z.string().max(60).optional() }).strict(), { may: "approve" }, (c, a) => {
    const r = c.t.versions.get(a.id); if (!r) throw oops("gone", "That version is gone.");
    if (c.who.via !== "site" && !a.said?.trim()) throw oops("bad", "Pass on the person's own words, so the yes is on record.");
    approveVersion(c, r, c.who.via === "site" ? "on the site" : `passed on by ${c.who.label}: "${a.said!.trim()}"`, yesOf(c, a.from)); finished(c, r.videoId);
    return versionViews(c, [c.t.versions.get(a.id)!])[0]!;
  }),
  /**
   * Says yes to many in one go: to exactly the versions a person had in front of them. One that got a newer version since, or is gone,
   * stays as it is and is named in `kept`. More than three make one line in the activity list, or a chat app would get sixty messages.
   */
  "version.approveMany": action(z.object({ ids: z.array(zId).min(1).max(500) }).strict(), { may: "approve", site: true }, (c, a) => {
    const changed: string[] = [], names: string[] = [], kept: { id: string; name: string; why: string }[] = [], ids = [...new Set(a.ids)];
    for (const id of ids) {
      const r = c.t.versions.get(id), v = r && c.t.videos.get(r.videoId); if (!r || !v || v.archivedAt) { kept.push({ id, name: v ? label(v) : "One of them", why: "is gone" }); continue; }
      if (r.approvedAt) continue; if (v.latestVersionId !== r.id) { kept.push({ id, name: label(v), why: "just got a newer version" }); continue; }
      approveVersion(c, r, "on the site, with others", undefined, ids.length > 3); finished(c, v.id, ids.length > 3); changed.push(id); names.push(label(v));
    }
    if (ids.length > 3 && changed.length) c.event("version_approved", { text: `${changed.length} videos: ${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}`, data: { versionIds: changed } });
    return { changed, kept };
  }),
  "version.unapprove": action(z.object({ id: zId }).strict(), { may: "approve", site: true }, (c, a) => {
    const r = c.t.versions.get(a.id); if (!r) throw oops("gone", "That version is gone.");
    if (c.count("SELECT count(*) n FROM posts WHERE versionId=? AND state IN ('approved','sending')", r.id)) throw oops("no", "A post with this version is on its way. Cancel the post first.");
    c.db.run("UPDATE versions SET approvedBy=NULL, approvedAt=NULL, approvedVia=NULL WHERE id=?", r.id); syncApproved(c, r.videoId);
    const v = c.t.videos.get(r.videoId)!; if (v.stage === "ready" && !v.approvedVersionId) setStage(c, v, "review", true); c.event("version_unapproved", { videoId: v.id, text: `${label(v)}, version ${r.n}` }); c.touch("videos", "posts"); return { ok: true };
  }),
  /** A link anyone can open to watch and download this version. `talk`: a second one that also takes comments. Only a person on the site makes or ends one. */
  "version.share": action(z.object({ id: zId, on: z.boolean(), talk: z.boolean().optional() }).strict(), { site: true }, (c, a) => {
    const r = c.t.versions.get(a.id); if (!r) throw oops("gone", "That version is gone.");
    const k = a.talk ? "talk" : "share", code = a.on ? (r[k] ?? token(16)) : null; if (code !== (r[k] ?? null)) { c.t.versions.patch(r.id, { [k]: code }); c.touch("videos"); } return { code };
  }),
  /** What a share link's page may know. Only the hub's own server asks, for whoever holds the link. Comments go to the comment link only, and never our own notes. */
  "share.look": query(["videos", "files", "notes"], z.object({ id: zId, share: z.string().min(16).max(64) }).strict(), (c, a) => {
    const r = c.t.versions.get(a.id), v = r && c.t.videos.get(r.videoId), talk = !!r?.talk && same(r.talk, a.share); if (!r || !v || v.archivedAt || !(talk || (!!r.share && same(r.share, a.share)))) return null;
    const ready = (id: string | null) => { const f = id ? c.t.files.get(id) : null; return f && f.state === "ready" ? f : null; };
    const all = talk ? c.t.notes.where("versionId=? ORDER BY at", r.id) : [], said = all.filter((n) => !n.parentId && n.by === "guest" && !n.hiddenAt);
    const name = (n: T.Note) => (n.by === "guest" ? (n.label ?? "Someone") : (c.t.people.get(n.by)?.name ?? "The team"));
    return { title: v.title, n: r.n, talk, poster: ready(r.posterId)?.key ?? null, files: r.files.flatMap((id) => ready(id) ?? []).map((f) => ({ key: f.key, kind: f.kind, name: f.name })),
      comments: said.map((n) => ({ who: name(n), atS: n.atS, text: n.text, answers: all.filter((x) => x.parentId === n.id && !x.hiddenAt).map((x) => ({ who: name(x), text: x.text })) })) };
  }, { hub: true, fresh: true }),
  "version.note": action(z.object({ id: zId, note: zMaybe(1000) }).strict(), {}, (c, a) => { if (!c.t.versions.get(a.id)) throw oops("gone", "That version is gone."); c.t.versions.patch(a.id, { note: a.note ?? "" }); c.touch("videos", "files"); return { ok: true }; }),
  "version.remove": action(z.object({ id: zId }).strict(), { site: true }, (c, a) => {
    const r = c.t.versions.get(a.id); if (!r) throw oops("gone", "That version is already gone.");
    if (holdsVersion(c, r)) throw oops("no", "This version is used in a post, so it stays.");
    for (const id of [...r.files, r.posterId, r.sheetId]) if (id) { c.t.files.patch(id, { state: "gone" }); c.job("file.remove", id); }
    c.db.run("DELETE FROM notes WHERE videoId=? AND versionId=?", r.videoId, r.id); c.t.versions.remove(r.id); syncApproved(c, r.videoId); c.touch("videos", "files", "notes"); return { ok: true };
  }),
  /** Every finished file, newest first: who uploaded it, from where, which version. For more than one go: `before` is the id of the last one you have. */
  "library.list": query(["videos", "files", "notes"], z.object({ q: z.string().max(200).optional(), kind: z.enum(["short", "long", "static"]).optional(), by: z.string().max(60).optional(), approved: z.boolean().optional(), /** The newest version of its video, and nobody has said yes to it. */ waiting: z.boolean().optional(), /** Only of videos that stand there. */ stage: zStage.optional(), /** Only the newest version of each video. */ newest: z.boolean().optional(), /** What stands on Edits: newest cuts to look at or to fix (onEdits in shared/stand.ts). */ edits: z.boolean().optional(), /** Only videos that are booked or out (true), or only those that are neither (false). */ up: z.boolean().optional(), from: zDay.optional(), to: zDay.optional(), before: zId.optional(), limit: z.number().int().min(1).max(500).optional() }).strict(), (c, a) => {
    const w = ["v.archivedAt IS NULL"], v: (string | number)[] = [];
    if (a.kind) { w.push("v.kind=?"); v.push(a.kind); } if (a.stage) { w.push("v.stage=?"); v.push(a.stage); }
    if (a.by) { w.push("r.by=?"); v.push(c.person(a.by)); }
    if (a.approved) w.push("r.approvedAt IS NOT NULL");
    if (a.newest || a.waiting || a.edits) w.push("r.id=v.latestVersionId"); if (a.waiting) w.push("r.approvedAt IS NULL");
    if (a.edits) w.push("(v.stage='review' OR (r.approvedAt IS NULL AND v.stage='scheduled'))");
    // The same as upOf in shared/stand.ts: a post that failed has not gone anywhere.
    if (a.up !== undefined) w.push(`${a.up ? "" : "NOT "}(v.stage='posted' OR EXISTS (SELECT 1 FROM posts p WHERE p.videoId=v.id AND p.state IN ('approved','sending','part','done')) OR (v.stage='scheduled' AND NOT EXISTS (SELECT 1 FROM posts p WHERE p.videoId=v.id AND p.state='failed')))`);
    if (a.from) { w.push("r.at>=?"); v.push(c.moment(a.from, "00:00")); } if (a.to) { w.push("r.at<?"); v.push(c.moment(addDays(a.to, 1), "00:00")); }
    if (a.before) { const b = c.t.versions.get(a.before); if (b) { w.push("(r.at<? OR (r.at=? AND r.id<?))"); v.push(b.at, b.at, b.id); } }
    if (a.q?.trim()) { const q = needle(a.q); w.push(has("v.title", "v.code", "r.note")); v.push(q, q, q); }
    const rows = c.db.all(`SELECT r.* FROM versions r JOIN videos v ON v.id=r.videoId WHERE ${w.join(" AND ")} ORDER BY r.at DESC, r.id DESC LIMIT ${a.limit ?? 300}`, ...v).map((r) => c.t.versions.read(r));
    const vids = new Map(allCards(c).all.map((v) => [v.id, v]));
    return versionViews(c, a.edits ? rows.filter((r) => onEdits(vids.get(r.videoId)!)) : rows, vids).map((r) => { const x = vids.get(r.videoId)!; return { ...r, video: { id: x.id, code: x.code, title: x.title, kind: x.kind, stage: x.stage, who: x.who, isLatest: x.latestVersionId === r.id, isApproved: x.approvedVersionId === r.id, planDate: x.planDate, planTime: x.planTime, nextPostAt: x.nextPostAt, postState: x.postState } }; });
  }),
  "file.links": query(["files"], z.object({ ids: z.array(zId).max(200) }).strict(), (c, a) => { const m = c.t.files.many(a.ids); return Object.fromEntries(a.ids.map((id) => [id, urlOf(c, m.get(id))])) as Record<string, string | null>; }),
};
