/** What the chats and bots need on top of what the screens use: a line about what somebody is making right now, and what a name, a link or an id belongs to. */
import { idFromLink, linkKey, siteOf } from "../../shared/link";
import type { Kind } from "../../shared/lists";
import type * as T from "../../shared/types";
import { action, has, needle, Oops, oops, query, z, zId, zText, zUrl, type Ctx } from "./kit";
import { knownSwipe } from "./swipes";
import { card, findVideo, label, pushStage } from "./videos";
import { allCards } from "./cards";
import { askedOf } from "./settings";
import { each, urlOf } from "./views";

export interface Found { what: "version" | "note" | "answer" | "file" | "target" | "history"; id: string; videoId: string | null; /** The post, the note or the page it is part of. */ in: string | null; n: number | null }
export interface Look { id: string; name: string; type: string; kind: T.FileRow["kind"]; bytes: number | null; width: number | null; height: number | null; seconds: number | null; state: T.FileRow["state"]; url: string | null; download: string | null; /** What it is: "frames", "cover", "version", "example"… */ as: string; n: number | null; videoId: string | null; swipeId: string | null }

/** A note that somebody still has to do something about: open, on a video that is neither out nor put away. */
const WAITS = "n.doneAt IS NULL AND n.parentId IS NULL AND v.archivedAt IS NULL AND v.stage<>'posted'";
/** One thing somebody put into the hub. What came of it is told by its videos: the one it belongs to, or the ones an example was used for. */
export interface Added { what: "video" | "version" | "clip" | "example" | "page" | "script" | "whiteboard" | "partner"; id: string; title: string; /** Which version. */ n: number | null; at: number; /** Put away since. */ gone: boolean; videoIds: string[]; by: string; via: T.Via; label: string | null }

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
   * shown to everyone who asks what is in progress, and Slack can be told; `DOING` in ./cards.ts says when it ends. A video that was only an
   * idea or a script moves on to Making, unless whoever says it has just named the stage (`stay`). Without a text nobody is on it any more: that ends the line, and nobody gets a message about it.
   */
  "video.working": action(z.object({ id: zId, text: zText(300).nullable(), stay: z.boolean().optional() }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id); if (a.text === null) { const is = card(c, v.id); if (!is.working) return is; c.event("working", { videoId: v.id, text: `${label(v)}: not any more`, quiet: true }); c.touch("videos"); return card(c, v.id); } if (v.archivedAt) throw oops("no", `${label(v)} was put away. Bring it back first.`);
    if (!v.who && c.who.via !== "bot" && c.t.people.get(c.who.personId)) c.t.videos.patch(v.id, { who: c.who.personId, changedAt: c.now });
    if (!a.stay) pushStage(c, v, "making"); c.event("working", { videoId: v.id, text: `${label(v)}: ${a.text}`, data: { text: a.text } }); c.touch("videos"); return card(c, v.id);
  }),

  /** A note on a video that has no version yet. There is nothing to put it on, so it becomes one line in the video's own note, with the name of whoever says it in front. */
  "video.jot": action(z.object({ id: zId, text: zText(1000) }).strict(), { may: "note" }, (c, a) => {
    const v = findVideo(c, a.id), line = `${c.who.label ?? c.who.name}: ${a.text.replace(/\s+/g, " ")}`, was = v.note?.trim() ?? ""; if (was.split("\n").includes(line)) return { ok: true };
    const note = was ? `${was}\n${line}` : line; if (note.length > 4000) throw oops("bad", `The note of ${label(v)} is full. Write a page for it instead.`);
    c.t.videos.patch(v.id, { note, changedAt: c.now }); c.event("note_added", { videoId: v.id, text: `${label(v)}: ${a.text.slice(0, 140)}`, data: { jot: true } }); c.touch("videos"); return { ok: true };
  }),

  /** The video somebody means: by id, number, "long 14", title, or a few words of the title, all together first. `close`: what it could be instead. */
  "video.find": query(["videos", "files", "notes", "posts", "results", "numbers"], z.object({ q: z.string().trim().min(1).max(300) }).strict(), (c, a) => {
    let why: string; try { return { video: card(c, findVideo(c, a.q).id), close: [] as T.VideoCard[], why: null }; } catch (e) { if (!(e instanceof Oops)) throw e; if (e.code !== "gone") throw e; why = e.message; }
    const words = [...new Set(needle(a.q).split(/[^\p{L}\p{N}]+/u).filter((w) => (w.length > 1 || /\d/.test(w)) && !["the", "video", "short", "long", "static", "one", "about", "and", "of"].includes(w)))].slice(0, 6);
    const pick = allCards(c), like = (xs: string[]) => (xs.length ? pick((v) => !v.archivedAt && xs.every((w) => v.title.toLowerCase().includes(w)), 6) : []), whole = like([needle(a.q)]);
    return { video: null, close: whole.length ? whole : like(words), why };
  }),

  /** The videos somebody says they are working on right now, the newest line first. */
  "videos.doing": query(["videos", "files", "notes", "posts", "results", "numbers"], z.object({}).strict(), (c) => allCards(c)((v) => !v.archivedAt && !!v.said).filter((v) => v.working).sort((x, y) => y.working!.at - x.working!.at)),

  /** Open notes on the videos one person makes, the newest first: how many, and the last one. And how many there are on all videos that are still being made. */
  "notes.for": query(["notes", "videos"], z.object({ who: zId.nullable() }).strict(), (c, a) => ({
    mine: a.who === null ? [] : c.db.all<{ id: string; kind: Kind; code: string; title: string; n: number; text: string; by: string; via: T.Via; label: string | null; last: number }>(
      `SELECT v.id, v.kind, v.code, v.title, count(*) n, max(n.at) last, n.text, n.by, n.via, n.label FROM notes n JOIN videos v ON v.id=n.videoId WHERE ${WAITS} AND v.who=? GROUP BY v.id ORDER BY last DESC LIMIT 20`, a.who),
    all: c.db.all<{ notes: number; videos: number }>(`SELECT count(*) notes, count(DISTINCT v.id) videos FROM notes n JOIN videos v ON v.id=n.videoId WHERE ${WAITS}`)[0]!,
  })),
  /** Every open note on the videos that are still being made, the one something happened on last first. `out`: how many more stand on videos that went out already. */
  "notes.open": query(["notes", "videos", "files", "posts", "results", "numbers"], z.object({}).strict(), (c) => {
    const ids = c.db.all<{ id: string; last: number }>(`SELECT n.id, max(n.at, coalesce((SELECT max(x.at) FROM notes x WHERE x.videoId=n.videoId AND x.parentId=n.id), 0)) last FROM notes n JOIN videos v ON v.id=n.videoId WHERE ${WAITS} ORDER BY last DESC, n.rowid DESC LIMIT 200`).map((r) => r.id);
    const notes = c.t.notes.many(ids), answers = each<{ id: string }>(c, ids, (l) => `SELECT id FROM notes WHERE parentId IN (${l}) ORDER BY at`).map((r) => r.id), said = c.t.notes.many(answers), rows = ids.map((id) => notes.get(id)!), vs = c.t.versions.many(rows.map((n) => n.versionId)), on = new Set(rows.map((n) => n.videoId));
    return {
      notes: rows.map((n) => ({ ...n, version: vs.get(n.versionId)?.n ?? 0, answers: answers.map((id) => said.get(id)!).filter((x) => x.parentId === n.id) })) as (T.Note & { version: number; answers: T.Note[] })[], videos: allCards(c)((v) => on.has(v.id)),
      out: c.count("SELECT count(*) n FROM notes n JOIN videos v ON v.id=n.videoId WHERE n.doneAt IS NULL AND n.parentId IS NULL AND v.archivedAt IS NULL AND v.stage='posted'"),
    };
  }),

  /** Posts that are out and tied to no video, by words of their title or caption. That is how somebody names them: they have no number. */
  "out.find": query(["results", "numbers"], z.object({ q: z.string().trim().min(1).max(300) }).strict(), (c, a) => c.t.published.where(`videoId IS NULL AND goneAt IS NULL AND ${has("title", "caption")} ORDER BY at DESC LIMIT 12`, needle(a.q), needle(a.q))),

  /**
   * "What did we send, and was anything made from it?" Everything somebody added, the newest first, with the videos it is about. `by`: people, and chats or bots by their
   * names, all of them together; left out: anybody. What a bot does belongs to the bot, not to the person who made its key, so `bots` says which ones have a list of their own.
   */
  "added.list": query(["videos", "files", "notes", "posts", "results", "numbers", "swipes", "pages", "docs", "boards", "partners", "people"], z.object({ by: z.array(z.string().trim().min(1).max(60)).min(1).max(5).optional(), limit: z.number().int().min(1).max(500).optional() }).strict(), (c, a) => {
    // A chat that only ever wrote a page stands in no history, but on its page.
    const label = (x: string) => { for (const t of ["docs", "boards", "swipes", "partners", "files", "versions", "videos"]) { const r = c.db.all<{ label: string }>(`SELECT label FROM ${t} WHERE label=? COLLATE NOCASE LIMIT 1`, x)[0]; if (r) return r.label; } return null; };
    const who = (a.by ?? []).map((x): ReturnType<typeof askedOf> => { try { return askedOf(c, x); } catch (e) { const l = label(x); if (!l) throw e; return { forId: null, forLabel: l }; } }), ids = who.flatMap((w) => w.forId ?? []), names = who.flatMap((w) => w.forLabel?.toLowerCase() ?? []), marks = (l: string[]) => l.map(() => "?").join(","), vals = [...ids, ...names], all = allCards(c), others = new Set<string>();
    const theirs = !a.by ? "1" : `(${[ids.length && `"by" IN (${marks(ids)})`, names.length && `label COLLATE NOCASE IN (${marks(names)})`].filter(Boolean).join(" OR ")})`;
    type By = { id: string; at: number; by: string; via?: T.Via; label?: string | null }; const its = (r: By) => { if (!a.by || (!!r.label && names.includes(r.label.toLowerCase()))) return true; if (!ids.includes(r.by)) return false; if (r.via === "bot" && r.label) others.add(r.label); return r.via !== "bot"; };
    const rows = <R extends By>(sql: string) => c.db.all<R>(`${sql} ORDER BY at DESC LIMIT 1000`, ...vals).filter(its), put = (r: By, x: Pick<Added, "what" | "title"> & Partial<Added>): Added => ({ id: r.id, at: r.at, by: r.by, via: r.via ?? "site", label: r.label ?? null, n: null, gone: false, videoIds: [], ...x });
    const swipes = rows<T.Swipe>(`SELECT id,title,archivedAt,at,"by",via,label FROM swipes WHERE joinedTo IS NULL AND ${theirs}`), used = each<{ swipeId: string; videoId: string }>(c, swipes.map((s) => s.id), (l) => `SELECT swipeId, videoId FROM videoSwipes WHERE swipeId IN (${l}) ORDER BY at`);
    const out = [
      ...all(its).map((v) => put(v, { what: "video", title: v.title, gone: !!v.archivedAt, videoIds: [v.id] })),
      ...rows<T.Version>(`SELECT id,videoId,n,note,at,"by",via,label FROM versions WHERE ${theirs}`).map((r) => put(r, { what: "version", title: r.note ?? "", n: r.n, videoIds: [r.videoId] })),
      ...rows<Omit<T.FileRow, "what"> & { videoId: string }>(`SELECT id,name,json_extract(what,'$.videoId') videoId,at,"by",via,label FROM files WHERE state='ready' AND json_extract(what,'$.to')='clip' AND ${theirs}`).map((f) => put(f, { what: "clip", title: f.name, videoIds: [f.videoId] })),
      ...swipes.map((s) => put(s, { what: "example", title: s.title, gone: !!s.archivedAt, videoIds: used.filter((u) => u.swipeId === s.id).map((u) => u.videoId) })),
      ...rows<T.Doc>(`SELECT id,kind,title,videoId,archivedAt,at,"by",via,label FROM docs WHERE (kind='page' OR length(trim(body))>0) AND ${theirs}`).map((x) => put(x, { what: x.kind, title: x.title, gone: !!x.archivedAt, videoIds: x.videoId ? [x.videoId] : [] })),
      ...rows<T.Board>(`SELECT id,title,archivedAt,at,"by",via,label FROM boards WHERE videoId IS NULL AND ${theirs}`).map((b) => put(b, { what: "whiteboard", title: b.title, gone: !!b.archivedAt })),
      ...rows<T.Partner>(`SELECT id,name,archivedAt,at,"by",via,label FROM partners WHERE ${theirs}`).map((p) => put(p, { what: "partner", title: p.name, gone: !!p.archivedAt })),
    ].sort((x, y) => y.at - x.at).slice(0, a.limit ?? 300), about = new Set(out.flatMap((r) => r.videoIds));
    return { rows: out, videos: all((v) => about.has(v.id)), names: who.map((w) => w.forLabel ?? c.name(w.forId)), bots: [...others].sort() };
  }),

  /** What a web link is to us: a saved example, a post of ours, or one of our accounts. */
  "link.find": query(["swipes", "results", "accounts"], z.object({ url: zUrl }).strict(), (c, a) => {
    const s = knownSwipe(c, a.url), ext = idFromLink(a.url), site = siteOf(a.url), key = linkKey(a.url), fits = (p: string) => p === site || (site === "facebook_page" && p === "facebook_profile");
    const mine = c.t.accounts.where("archivedAt IS NULL");
    const there = ext ? mine.filter((x) => fits(x.platform)).map((x) => c.t.published.first("accountId=? AND externalId=? AND goneAt IS NULL", x.id, ext)).find((p) => p) : null, post = there ?? c.t.published.first("link=? AND goneAt IS NULL", a.url);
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
