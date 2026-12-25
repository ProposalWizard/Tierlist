/** What the chats and bots need on top of what the screens use: a line about what somebody is making right now, and what a name, a link or an id belongs to. */
import { idFromLink, linkKey, siteOf } from "../../shared/link";
import type { Kind } from "../../shared/lists";
import type * as T from "../../shared/types";
import { action, has, needle, Oops, oops, query, z, zId, zText, zUrl, type Ctx } from "./kit";
import { knownSwipe } from "./swipes";
import { card, findVideo, label, pushStage } from "./videos";
import { doingNow, urlOf, videoCards } from "./views";

export interface Found { what: "version" | "note" | "answer" | "file" | "target" | "history"; id: string; videoId: string | null; /** The post, the note or the page it is part of. */ in: string | null; n: number | null }
export interface Look { id: string; name: string; type: string; kind: T.FileRow["kind"]; bytes: number | null; width: number | null; height: number | null; seconds: number | null; state: T.FileRow["state"]; url: string | null; download: string | null; /** What it is: "frames", "cover", "version", "example"… */ as: string; n: number | null; videoId: string | null; swipeId: string | null }

/** The video a file belongs to, and as what. */
function useOf(c: Ctx, f: T.FileRow): Pick<Look, "as" | "n" | "videoId" | "swipeId"> {
  const w = f.what, none = { n: null, videoId: null, swipeId: null }; if (!w) return { as: "file", ...none };
  if (w.to === "poster" || w.to === "sheet") { const r = c.t.versions.get(w.versionId); return { as: w.to === "sheet" ? "frames" : "still", ...none, n: r?.n ?? null, videoId: r?.videoId ?? null }; }
  if (w.to === "version") return { as: "version", ...none, n: c.t.versions.first("videoId=? AND instr(files, ?)>0", w.videoId, f.id)?.n ?? null, videoId: w.videoId };
  if (w.to === "cover") return { as: "cover", ...none, videoId: w.videoId };
  if (w.to === "swipe" || w.to === "swipe-thumb" || w.to === "swipe-sheet") {
    // Where a saved video has its frames, a saved picture has a small copy of itself.
    const frames = w.to === "swipe-sheet" && c.t.files.get(c.t.swipes.get(w.swipeId)?.fileId ?? "")?.kind !== "image"; return { as: w.to === "swipe" ? "example" : frames ? "frames" : "still", ...none, swipeId: w.swipeId };
  }
  return { as: w.to === "board" ? "whiteboard" : w.to === "doc" ? "page" : "file", ...none };
}

export const chatRules = {
  /**
   * "Making the images, posting tonight." What somebody is doing on a video right now, in their own words. The newest line for each video is
   * shown to everyone who asks what is in progress, and Slack can be told; `doingNow` in ./views.ts says when it ends. A video that was only an
   * idea or a script moves on to Making, unless whoever says it has just named the stage (`stay`).
   */
  "video.working": action(z.object({ id: zId, text: zText(300), stay: z.boolean().optional() }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id); if (v.archivedAt) throw oops("no", `${label(v)} was put away. Bring it back first.`);
    if (!v.who && c.who.via !== "bot" && c.t.people.get(c.who.personId)) c.t.videos.patch(v.id, { who: c.who.personId, changedAt: c.now });
    if (!a.stay) pushStage(c, v, "making"); c.event("working", { videoId: v.id, text: `${label(v)}: ${a.text}`, data: { text: a.text } }); c.touch("videos"); return card(c, v.id);
  }),

  /** A note on a video that has no version yet. There is nothing to put it on, so it becomes a line in the video's own note, with the name of whoever says it. */
  "video.jot": action(z.object({ id: zId, text: zText(1000) }).strict(), { may: "note" }, (c, a) => {
    const v = findVideo(c, a.id), line = `${c.who.label ?? c.who.name}: ${a.text}`, was = v.note?.trim() ?? ""; if (was.split("\n").includes(line)) return { ok: true };
    const note = was ? `${was}\n${line}` : line; if (note.length > 4000) throw oops("bad", `The note of ${label(v)} is full. Write a page for it instead.`);
    c.t.videos.patch(v.id, { note, changedAt: c.now }); c.event("note_added", { videoId: v.id, text: `${label(v)}: ${a.text.slice(0, 140)}`, data: { jot: true } }); c.touch("videos"); return { ok: true };
  }),

  /** The video somebody means: by id, number, "long 14", title, or a few words of the title, all together first. `close`: what it could be instead. */
  "video.find": query(["videos", "files", "notes", "posts", "results", "numbers"], z.object({ q: z.string().trim().min(1).max(300) }).strict(), (c, a) => {
    let why: string; try { return { video: card(c, findVideo(c, a.q).id), close: [] as T.VideoCard[], why: null }; } catch (e) { if (!(e instanceof Oops)) throw e; if (e.code !== "gone") throw e; why = e.message; }
    const words = [...new Set(needle(a.q).split(/[^\p{L}\p{N}]+/u).filter((w) => (w.length > 1 || /\d/.test(w)) && !["the", "video", "short", "long", "static", "one", "about", "and", "of"].includes(w)))].slice(0, 6);
    const like = (xs: string[]) => (xs.length ? c.t.videos.where(`archivedAt IS NULL AND ${xs.map(() => has("title")).join(" AND ")} ORDER BY changedAt DESC LIMIT 6`, ...xs) : []), whole = like([needle(a.q)]), hits = whole.length ? whole : like(words);
    return { video: null, close: videoCards(c, hits), why };
  }),

  /** The videos somebody says they are working on right now, the newest line first. */
  "videos.doing": query(["videos", "files", "notes", "posts", "results", "numbers"], z.object({}).strict(), (c) => { const at = doingNow(c), vs = [...c.t.videos.many([...at.keys()]).values()].filter((v) => !v.archivedAt); return videoCards(c, vs).sort((x, y) => (y.working?.at ?? 0) - (x.working?.at ?? 0)); }),

  /** Open notes on the videos one person makes, the newest first: how many, and the last one. */
  "notes.for": query(["notes", "videos"], z.object({ who: zId }).strict(), (c, a) => c.db.all<{ id: string; kind: Kind; code: string; title: string; n: number; text: string; by: string; via: T.Via; label: string | null; last: number }>(
    "SELECT v.id, v.kind, v.code, v.title, count(*) n, max(n.at) last, n.text, n.by, n.via, n.label FROM notes n JOIN videos v ON v.id=n.videoId WHERE n.doneAt IS NULL AND n.parentId IS NULL AND v.who=? AND v.archivedAt IS NULL AND v.stage<>'posted' GROUP BY v.id ORDER BY last DESC LIMIT 20", a.who)),

  /** Posts that are out and tied to no video, by words of their title or caption. That is how somebody names them: they have no number. */
  "out.find": query(["results", "numbers"], z.object({ q: z.string().trim().min(1).max(300) }).strict(), (c, a) => c.t.published.where(`videoId IS NULL AND goneAt IS NULL AND ${has("title", "caption")} ORDER BY at DESC LIMIT 12`, needle(a.q), needle(a.q))),

  /** What a web link is to us: a saved example, a post of ours, or one of our accounts. */
  "link.find": query(["swipes", "results", "accounts"], z.object({ url: zUrl }).strict(), (c, a) => {
    const s = knownSwipe(c, a.url), ext = idFromLink(a.url), site = siteOf(a.url), key = linkKey(a.url), fits = (p: string) => p === site || (site === "facebook_page" && p === "facebook_profile");
    const mine = c.t.accounts.where("archivedAt IS NULL"), of = new Map(mine.map((x) => [x.id, x]));
    const post = (ext ? c.t.published.where("externalId=? AND goneAt IS NULL LIMIT 5", ext).find((p) => { const x = of.get(p.accountId); return !!x && fits(x.platform); }) : null) ?? c.t.published.first("link=? AND goneAt IS NULL", a.url);
    const account = ext ? null : (mine.find((x) => x.url && linkKey(x.url) === key) ?? null);
    return { swipeId: s?.id ?? null, post: post ? { id: post.id, title: post.title, videoId: post.videoId, accountId: post.accountId } : null, account: account ? { id: account.id, name: account.name } : null };
  }),

  /** What a small id is part of, so a chat can open anything it was given. */
  "id.find": query(["videos", "notes", "files", "posts", "docs"], z.object({ id: zId }).strict(), (c, a): Found | null => {
    const id = a.id;
    switch (id[0]) {
      case "r": { const r = c.t.versions.get(id); return r && { what: "version", id, videoId: r.videoId, in: null, n: r.n }; }
      case "n": { const n = c.t.notes.get(id); return n && { what: n.parentId ? "answer" : "note", id, videoId: n.videoId, in: n.parentId, n: null }; }
      case "f": { const f = c.t.files.get(id); return f && { what: "file", id, videoId: useOf(c, f).videoId, in: null, n: null }; }
      case "t": { const t = c.t.targets.get(id), p = t && c.t.posts.get(t.postId); return p ? { what: "target", id, videoId: p.videoId, in: p.id, n: null } : null; }
      case "h": { const h = c.t.docRevs.get(id), d = h && c.t.docs.get(h.docId); return d ? { what: "history", id, videoId: d.videoId, in: d.id, n: h!.rev } : null; }
      default: return null;
    }
  }),

  /** One file and what it is for, with links to look at it and to fetch it. */
  "file.look": query(["files"], z.object({ id: zId }).strict(), (c, a): Look => {
    const f = c.t.files.get(a.id); if (!f || f.state === "gone") throw oops("gone", "That file is gone.");
    return { id: f.id, name: f.name, type: f.type, kind: f.kind, bytes: f.bytes, width: f.width, height: f.height, seconds: f.seconds, state: f.state, url: urlOf(c, f), download: urlOf(c, f, true), ...useOf(c, f) };
  }),
};
