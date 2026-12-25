/** Scripts and pages. Text is Markdown. Every change keeps the one before it, so nothing written is ever lost. */
import type * as T from "../../shared/types";
import { ago } from "../../shared/time";
import { action, has, needle, newId, oops, query, z, zId, zMaybe, type Ctx } from "./kit";
import { findVideo, label, pushStage } from "./videos";
import { videoCards } from "./views";

const doc = (c: Ctx, id: string) => { const d = c.t.docs.get(id); if (!d) throw oops("gone", "That page is gone."); return d; };
const KEEP_EVERY = 10 * 60_000;

function write(c: Ctx, d: T.Doc, set: { title?: string; body?: string }) {
  const text = set.body !== undefined && set.body !== d.body;
  if (text) {
    const last = c.db.all<{ at: number }>("SELECT at FROM docRevs WHERE docId=? ORDER BY rev DESC LIMIT 1", d.id)[0]?.at ?? 0;
    if (d.body.trim() && (d.changedBy !== c.who.personId || d.changedVia !== c.who.via || c.now - Math.max(last, d.at) > KEEP_EVERY)) c.t.docRevs.insert({ id: newId("h"), docId: d.id, rev: d.rev, body: d.body, by: d.changedBy, via: d.changedVia, at: d.changedAt });
  }
  if (!text && (set.title === undefined || set.title === d.title)) return d;
  const n = c.t.docs.patch(d.id, { ...(set.title !== undefined ? { title: set.title } : {}), ...(text ? { body: set.body, rev: d.rev + 1 } : {}), changedBy: c.who.personId, changedVia: c.who.via, changedAt: c.now });
  c.touch("docs"); return n;
}

export const docRules = {
  /** Saves a script or a page. For a video's script, leave the id out: there is one script per video. */
  "doc.save": action(z.object({ id: zId.optional(), videoId: zId.nullable().optional(), kind: z.enum(["script", "page"]).optional(), title: z.string().trim().max(200).optional(), body: z.string().max(300_000).optional(), rev: z.number().int().min(0).optional() }).strict(), {}, (c, a) => {
    const v = a.videoId ? findVideo(c, a.videoId) : null, kind = a.kind ?? (v ? "script" : "page");
    let d = a.id ? doc(c, a.id) : v && kind === "script" ? c.t.docs.first("videoId=? AND kind='script' AND archivedAt IS NULL ORDER BY at", v.id) : null;
    if (c.who.only && !c.who.only.includes("script") && (v || d?.videoId)) throw oops("no", `${c.who.label ?? "This key"} can write pages, not a video's script. Leave a note on the video instead.`);
    if (d) {
      if (a.rev !== undefined && a.rev !== d.rev && a.body !== undefined && a.body !== d.body) throw oops("clash", `${c.name(d.changedBy)} changed this ${ago(d.changedAt, c.now)}. Open it again to see the new version, then put your change in.`);
      if (a.rev === undefined && a.body !== undefined && c.who.via !== "site" && (d.changedBy !== c.who.personId || d.changedVia !== c.who.via) && d.changedAt > c.now - 5 * 60_000 && d.body.trim()) throw oops("clash", `${c.name(d.changedBy)} changed this ${ago(d.changedAt, c.now)}. Read it again, then save with its "rev" number.`);
      d = write(c, d, a);
    } else {
      d = c.t.docs.insert({ id: newId("d"), videoId: v?.id ?? null, kind, title: a.title || (kind === "script" ? "Script" : "Untitled page"), body: a.body ?? "", rev: 1, by: c.who.personId, via: c.who.via, at: c.now, changedBy: c.who.personId, changedVia: c.who.via, changedAt: c.now, archivedAt: null }); c.touch("docs");
    }
    const vid = d.videoId ? c.t.videos.get(d.videoId) : null;
    if (vid && d.kind === "script" && d.body.trim() && a.body !== undefined) {
      pushStage(c, vid, "script"); c.touch("videos");
      if (!c.count("SELECT count(*) n FROM events WHERE kind='script_saved' AND videoId=? AND by=? AND via=? AND at>?", vid.id, c.who.personId, c.who.via, c.now - 30 * 60_000)) c.event("script_saved", { videoId: vid.id, text: label(vid) });
    }
    return d;
  }),
  "doc.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), { site: true }, (c, a) => { doc(c, a.id); c.db.run("UPDATE docs SET archivedAt=? WHERE id=?", a.on ? c.now : null, a.id); c.touch("docs", "videos"); return { ok: true }; }),
  "doc.restore": action(z.object({ id: zId, revId: zId }).strict(), {}, (c, a) => { const d = doc(c, a.id), r = c.t.docRevs.get(a.revId); if (!r || r.docId !== d.id) throw oops("gone", "That older version is gone."); return write(c, d, { body: r.body }); }),

  "doc.get": query(["docs"], z.object({ id: zId.optional(), videoId: zId.optional() }).strict(), (c, a) => {
    if (a.id) return doc(c, a.id);
    if (!a.videoId) throw oops("bad", "Say which page or which video.");
    return c.t.docs.first("videoId=? AND kind='script' AND archivedAt IS NULL ORDER BY at", findVideo(c, a.videoId).id);
  }),
  "doc.history": query(["docs"], z.object({ id: zId }).strict(), (c, a) => { doc(c, a.id); return c.t.docRevs.where("docId=? ORDER BY rev DESC LIMIT 60", a.id); }),
  /** Pages that belong to no video: plans, notes, lists. */
  "docs.list": query(["docs"], z.object({ q: zMaybe(200).optional(), archived: z.boolean().optional() }).strict(), (c, a) => {
    const q = a.q ? needle(a.q) : null;
    return c.t.docs.where(`videoId IS NULL AND archivedAt IS ${a.archived ? "NOT " : ""}NULL${q ? ` AND ${has("title", "body")}` : ""} ORDER BY changedAt DESC LIMIT 300`, ...(q ? [q, q] : [])).map(({ body, ...d }) => ({ ...d, start: body.replace(/[#*_>`\[\]!-]/g, "").replace(/\s+/g, " ").trim().slice(0, 160) }));
  }),
};

/** One box that finds anything. */
export const findRules = {
  find: query(["videos", "swipes", "docs", "partners"], z.object({ q: z.string().trim().min(1).max(200) }).strict(), (c, a) => {
    const q = needle(a.q);
    return {
      videos: videoCards(c, c.t.videos.where(`archivedAt IS NULL AND ${has("title", "code", "note", "series")} ORDER BY changedAt DESC LIMIT 12`, q, q, q, q)),
      swipes: c.db.all<Pick<T.Swipe, "id" | "title" | "platform" | "author">>(`SELECT id,title,platform,author FROM swipes WHERE archivedAt IS NULL AND ${has("title", "author", "note", "tags", "read")} ORDER BY at DESC LIMIT 10`, q, q, q, q, q),
      pages: c.db.all<Pick<T.Doc, "id" | "title" | "videoId" | "kind">>(`SELECT id,title,videoId,kind FROM docs WHERE archivedAt IS NULL AND ${has("title", "body")} ORDER BY changedAt DESC LIMIT 10`, q, q),
      partners: c.db.all<Pick<T.Partner, "id" | "name" | "platform">>(`SELECT id,name,platform FROM partners WHERE archivedAt IS NULL AND ${has("name", "idea")} ORDER BY name LIMIT 8`, q, q),
    };
  }),
};
