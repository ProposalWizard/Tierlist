/** Scripts and pages. Text is Markdown. Every change keeps the one before it, so nothing written is ever lost. */
import type * as T from "../../shared/types";
import { tidyEnd } from "../../shared/page";
import { ago } from "../../shared/time";
import { action, has, needle, newId, oops, query, z, zId, zMaybe, type Ctx } from "./kit";
import { findVideo, label, mine, pushStage, putAway, saysIt } from "./videos";
import { allCards } from "./cards";
import { boardsWith } from "./boards";

const doc = (c: Ctx, id: string) => { const d = c.t.docs.get(id); if (!d) throw oops("gone", "That page is gone."); return d; };
const KEEP_EVERY = 10 * 60_000, BIG_CUT = 200;
/** Was the page last changed by somebody (or some chat) other than whoever is asking? */
const notMine = (c: Ctx, d: T.Doc) => d.changedBy !== c.who.personId || d.changedVia !== c.who.via || (d.changedLabel ?? null) !== c.who.label;
/** "Mikey", "Mikey's Claude", "The hub". */
const whoWrote = (c: Ctx, d: T.Doc) => d.changedLabel ?? (d.changedVia === "claude" ? `${c.name(d.changedBy)}'s Claude` : c.name(d.changedBy));

/** A script saves itself every few seconds, and an open Plan reads every video again when "videos" is said. So only when its card changes: there is a script now, or none any more. */
/** Why this chat may not write this text, in words, or null. `d`: the text that is there, or null for a new one (`script`: the script of a video). */
export function notYours(who: Ctx["who"], d: Pick<T.Doc, "kind" | "videoId" | "by" | "via" | "label"> | null, script = false): string | null {
  if (!who.only || who.only.includes("script")) return null; const me = who.label ?? "This key";
  return (d ? d.kind === "script" : script) ? `${me} can write pages, not a video's script. Leave a note on the video instead.` : d?.videoId && !mine({ who }, d) ? `${me} can only change a video's page when it wrote that page itself.` : null;
}
/** A page that is being typed saves itself every few seconds. The lists of videos and pages only hear of it when there is something new for them: it was made, named, begun or emptied. */
const wake = (c: Ctx, d: T.Doc, was: T.Doc | null) => { const other = !!d.body.trim() !== !!was?.body.trim(); if (d.kind === "script" && other) c.touch("videos"); if (other || d.title !== was?.title) c.touch("pages"); c.touch("docs"); };
/** Somebody's own typing is one version for ten minutes. Everything else keeps what it replaces: another person's words, a big cut, a page that is emptied, a version brought back, or when asked to. */
function write(c: Ctx, d: T.Doc, set: { title?: string; body?: string }, keep = false) {
  const body = tidyEnd(set.body ?? d.body), text = body !== tidyEnd(d.body);
  if (text && d.body.trim()) {
    const last = c.db.all<{ at: number; body: string }>("SELECT at,body FROM docRevs WHERE docId=? ORDER BY rev DESC LIMIT 1", d.id)[0];
    if (last?.body !== d.body && (keep || !body || notMine(c, d) || d.body.length - body.length > BIG_CUT || c.now - Math.max(last?.at ?? 0, d.at) > KEEP_EVERY)) c.t.docRevs.insert({ id: newId("h"), docId: d.id, rev: d.rev, body: d.body, by: d.changedBy, via: d.changedVia, label: d.changedLabel ?? null, at: d.changedAt });
  }
  if (!text && (set.title === undefined || set.title === d.title)) return d;
  c.db.run("UPDATE docs SET changedLabel=? WHERE id=?", c.who.label, d.id);
  const n = c.t.docs.patch(d.id, { ...(set.title !== undefined ? { title: set.title } : {}), ...(text ? { body, rev: d.rev + 1 } : {}), changedBy: c.who.personId, changedVia: c.who.via, changedAt: c.now });
  wake(c, n, d); return n;
}

export const docRules = {
  /**
   * Saves a script or a page. For a video's script, leave the id out: there is one script per video.
   * `rev` is the number the text had when it was read (0: there was none yet). If somebody changed it since, nothing is saved and the answer is "clash".
   * `keep` puts the text this replaces in the page's history, even if it was typed a minute ago.
   */
  "doc.save": action(z.object({ id: zId.optional(), videoId: zId.nullable().optional(), kind: z.enum(["script", "page"]).optional(), title: z.string().trim().max(200).optional(), body: z.string().max(300_000).optional(), rev: z.number().int().min(0).optional(), keep: z.boolean().optional() }).strict(), {}, (c, a) => {
    const v = a.videoId ? findVideo(c, a.videoId) : null, kind = a.kind ?? (v ? "script" : "page");
    let d = a.id ? doc(c, a.id) : v && kind === "script" ? c.t.docs.first("videoId=? AND kind='script' AND archivedAt IS NULL ORDER BY at", v.id) : null;
    const no = notYours(c.who, d, !!v && kind === "script"); if (no) throw oops("no", no);
    const was = tidyEnd(d?.body ?? ""), other = a.body !== undefined && tidyEnd(a.body) !== was;
    if (d) {
      if (a.rev !== undefined && a.rev !== d.rev && other) throw oops("clash", `${whoWrote(c, d)} changed this ${ago(d.changedAt, c.now)}. ${c.who.via === "site" ? "Open it again to see the new version, then put your change in." : 'Read it again, then save with its "rev" number.'}`);
      if (a.rev === undefined && other && c.who.via !== "site" && notMine(c, d) && d.changedAt > c.now - 5 * 60_000 && d.body.trim()) throw oops("clash", `${whoWrote(c, d)} changed this ${ago(d.changedAt, c.now)}. Read it again, then save with its "rev" number.`);
      d = write(c, d, a, a.keep);
    } else {
      d = c.t.docs.insert({ id: newId("d"), videoId: v?.id ?? null, kind, title: a.title || (kind === "script" ? "Script" : "Untitled page"), body: tidyEnd(a.body ?? ""), rev: 1, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, changedBy: c.who.personId, changedVia: c.who.via, changedLabel: c.who.label, changedAt: c.now, archivedAt: null }); wake(c, d, null);
    }
    const vid = d.videoId ? c.t.videos.get(d.videoId) : null;
    if (vid && d.kind === "script" && d.body.trim() && other) {
      pushStage(c, vid, "script");
      if (!c.count("SELECT count(*) n FROM events WHERE kind='script_saved' AND videoId=? AND by=? AND via=? AND at>?", vid.id, c.who.personId, c.who.via, c.now - 30 * 60_000)) c.event("script_saved", { videoId: vid.id, text: label(vid) });
    }
    return d;
  }),
  /** Puts a page away, or brings it back (`on: false`). A bot that can't write scripts can only do that with a page it wrote itself. */
  "doc.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), {}, (c, a) => { const d = doc(c, a.id); if (c.who.only && !c.who.only.includes("script") && !mine(c, d)) throw oops("no", `${c.who.label ?? "This key"} can only put away a page it wrote itself.`); if (!!d.archivedAt === a.on) return { ok: true };
    c.db.run("UPDATE docs SET archivedAt=? WHERE id=?", a.on ? c.now : null, d.id); putAway(c, `page "${d.title}"`, a.on, d.videoId); c.touch("docs", "pages", "videos"); return { ok: true }; }),
  /** Brings an older version back. The text it replaces goes in the history, so this can always be undone. */
  "doc.restore": action(z.object({ id: zId, revId: zId }).strict(), {}, (c, a) => { const d = doc(c, a.id), r = c.t.docRevs.get(a.revId); if (!r || r.docId !== d.id) throw oops("gone", "That older version is gone."); return write(c, d, { body: r.body }, true); }),
  /** Takes the older versions of a page or a script out for good: for words that should never have stood there. The page stays as it is now. */
  "doc.forget": action(z.object({ id: zId }).strict(), { site: true, may: "own" }, (c, a) => { const d = doc(c, a.id), gone = c.count("SELECT count(*) n FROM docRevs WHERE docId=?", d.id); if (gone) { c.db.run("DELETE FROM docRevs WHERE docId=?", d.id); c.touch("docs"); } return { gone }; }),
  /** Two people changed the same words and the one asking gives way: their text goes in the history, and the page stays as it is. */
  "doc.aside": action(z.object({ id: zId, body: z.string().max(300_000) }).strict(), { site: true }, (c, a) => { const d = doc(c, a.id); return a.body === d.body || !a.body.trim() ? d : write(c, write(c, d, { body: a.body }, true), { body: d.body }, true); }),
  /** Gives a page to a video, or takes it back to the notebook. A video's own script stays with its video. */
  "doc.belong": action(z.object({ id: zId, videoId: zId.nullable() }).strict(), {}, (c, a) => {
    const d = doc(c, a.id); if (d.kind === "script") throw oops("no", "This is a video's script, so it stays with its video.");
    const v = a.videoId ? findVideo(c, a.videoId) : null; if ((v?.id ?? null) === d.videoId) return d;
    c.db.run("UPDATE docs SET videoId=? WHERE id=?", v?.id ?? null, d.id); c.touch("docs", "pages", "videos"); return doc(c, d.id);
  }),

  "doc.get": query(["docs"], z.object({ id: zId.optional(), videoId: zId.optional() }).strict(), (c, a) => {
    if (a.id) return doc(c, a.id);
    if (!a.videoId) throw oops("bad", "Say which page or which video.");
    return c.t.docs.first("videoId=? AND kind='script' AND archivedAt IS NULL ORDER BY at", findVideo(c, a.videoId).id);
  }),
  /** Who changed a page and when, newest first, without the text itself. */
  "doc.history": query(["docs"], z.object({ id: zId }).strict(), (c, a) => {
    doc(c, a.id);
    return c.db.all<Omit<T.DocRev, "body" | "docId"> & { letters: number }>("SELECT id,rev,by,via,label,at,length(body) letters FROM docRevs WHERE docId=? ORDER BY rev DESC LIMIT 200", a.id);
  }),
  /** One version of a page and the one before it, to show what that change did. Without `revId`: the page as it is now. */
  "doc.version": query(["docs"], z.object({ id: zId, revId: zId.optional() }).strict(), (c, a) => {
    const d = doc(c, a.id), r = a.revId ? c.t.docRevs.get(a.revId) : null; if (a.revId && r?.docId !== d.id) throw oops("gone", "That older version is gone.");
    const before = c.t.docRevs.first("docId=? AND rev<? ORDER BY rev DESC", d.id, r?.rev ?? d.rev);
    return { rev: r?.rev ?? d.rev, body: r?.body ?? d.body, before: before?.body ?? null, by: r?.by ?? d.changedBy, via: r?.via ?? d.changedVia, label: (r ? r.label : d.changedLabel) ?? null, at: r?.at ?? d.changedAt };
  }),
  /** Pages that belong to no video: plans, notes, lists. */
  "docs.list": query(["docs"], z.object({ q: zMaybe(200).optional(), archived: z.boolean().optional() }).strict(), (c, a) => {
    const q = a.q ? needle(a.q) : null;
    return c.t.docs.where(`videoId IS NULL AND archivedAt IS ${a.archived ? "NOT " : ""}NULL${q ? ` AND ${has("title", "body")}` : ""} ORDER BY changedAt DESC LIMIT 300`, ...(q ? [q, q] : [])).map(({ body, ...d }) => ({ ...d, start: body.replace(/[#*_>`\[\]!-]/g, "").replace(/\s+/g, " ").trim().slice(0, 160) }));
  }),
};

/** One box that finds anything. */
export const findRules = {
  find: query(["videos", "swipes", "docs", "partners", "boards"], z.object({ q: z.string().trim().min(1).max(200) }).strict(), (c, a) => {
    const q = needle(a.q);
    return {
      videos: allCards(c)((v) => !v.archivedAt && saysIt(v, q), 12),
      swipes: c.db.all<Pick<T.Swipe, "id" | "title" | "platform" | "author">>(`SELECT id,title,platform,author FROM swipes WHERE archivedAt IS NULL AND ${has("title", "author", "note", "tags", "read")} ORDER BY at DESC LIMIT 10`, q, q, q, q, q),
      pages: c.db.all<Pick<T.Doc, "id" | "title" | "videoId" | "kind">>(`SELECT id,title,videoId,kind FROM docs WHERE archivedAt IS NULL AND ${has("title", "body")} ORDER BY changedAt DESC LIMIT 10`, q, q),
      boards: boardsWith(c, q),
      partners: c.db.all<Pick<T.Partner, "id" | "name" | "platform">>(`SELECT id,name,platform FROM partners WHERE archivedAt IS NULL AND ${has("name", "idea")} ORDER BY name LIMIT 8`, q, q),
    };
  }),
};
