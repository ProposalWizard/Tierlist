/** Notes on a video at a moment, like Frame.io: a time, a place on the picture, a drawing, an answer, a tick when done. */
import { readDrawing } from "../../shared/notes";
import { clip } from "../../shared/time";
import type * as T from "../../shared/types";
import { action, newId, oops, query, z, zId, zText, type Ctx } from "./kit";
import { same } from "../lib/secret";
import { findVideo, label, pushStage, setStage } from "./videos";

const note = (c: Ctx, id: string) => { const n = c.t.notes.get(id); if (!n) throw oops("gone", "That note is gone."); return n; };
const at = z.number().min(0).max(1e6).nullable().optional(), place = z.number().min(0).max(1).nullable().optional(), page = z.number().int().min(0).max(34).nullable().optional();
/** A moment, or a part from A to B, that really is in this version. */
function moment(r: T.Version, still: boolean, a: { atS?: number | null; toS?: number | null }): { atS: number | null; toS: number | null } {
  if (still || a.atS == null) { if (!still && a.toS != null) throw oops("bad", "Say where the part starts as well."); return { atS: null, toS: null }; }
  if (r.seconds && a.atS > r.seconds + 1) throw oops("bad", `Version ${r.n} is only ${clip(r.seconds)} long.`);
  if (a.toS != null && a.toS <= a.atS) throw oops("bad", "The end of a part comes after its start.");
  return { atS: a.atS, toS: a.toS == null ? null : r.seconds ? Math.min(a.toS, Math.max(r.seconds, a.atS)) : a.toS };
}

/** With a note on its newest cut a finished video isn't finished: it goes back to Edits. The last word counts, so a yes after the note makes it ready again. */
const toFix = (c: Ctx, n: T.Note) => { const v = c.t.videos.get(n.videoId)!; if (v.stage === "ready" && n.versionId === v.latestVersionId && !n.parentId) setStage(c, v, "review", true); };
/** With nothing left to fix, a cut that had its yes already is finished again. */
const fixed = (c: Ctx, videoId: string) => { const v = c.t.videos.get(videoId)!; if (v.stage === "review" && v.latestVersionId && v.approvedVersionId === v.latestVersionId && !c.count("SELECT count(*) n FROM notes WHERE versionId=? AND parentId IS NULL AND doneAt IS NULL", v.latestVersionId)) pushStage(c, v, "ready", true); };

export const noteRules = {
  /** `drawing` is { shapes: [{ k: "pen" | "box" | "arrow", c: "red" | "yellow" | "blue" | "white", p: [[x, y], …] }] }, with x and y from 0 to 1 across and down the picture. */
  "note.add": action(z.object({ videoId: zId, versionId: zId.optional(), atS: at, toS: at, x: place, y: place, page, drawing: z.unknown().optional(), text: zText(4000), parentId: zId.optional() }).strict(), { may: "note" }, (c, a) => {
    const v = findVideo(c, a.videoId), parent = a.parentId ? note(c, a.parentId) : null, still = v.kind === "static";
    const r = c.t.versions.get(parent?.versionId ?? a.versionId ?? v.latestVersionId); if (!r || r.videoId !== v.id) throw oops("bad", "There is no version of this video to put a note on yet.");
    if (a.drawing != null && JSON.stringify(a.drawing).length > 40_000) throw oops("bad", "That drawing is too big. Clear it and draw a simpler one.");
    const drawing = readDrawing(a.drawing); if (a.drawing != null && !drawing) throw oops("bad", "There is nothing in that drawing.");
    if ((a.x == null) !== (a.y == null)) throw oops("bad", "A point on the picture needs both x and y.");
    if (a.page != null && a.page >= r.files.length) throw oops("bad", `Version ${r.n} has only ${r.files.length} picture${r.files.length === 1 ? "" : "s"}.`);
    const when = parent ? { atS: null, toS: null } : moment(r, still, a);
    const n = c.t.notes.insert({ id: newId("n"), videoId: v.id, versionId: r.id, ...when, x: parent ? null : (a.x ?? null), y: parent ? null : (a.y ?? null), drawing: parent ? null : drawing, page: parent || !still || r.files.length < 2 ? null : (a.page ?? null), text: a.text, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, doneBy: null, doneAt: null, parentId: parent ? (parent.parentId ?? parent.id) : null });
    if (parent && c.who.via === "site") c.db.run("UPDATE notes SET doneAt=NULL, doneBy=NULL WHERE id=? AND doneAt IS NOT NULL", n.parentId); toFix(c, n);
    c.event("note_added", { videoId: v.id, text: `${label(v)}, version ${r.n}${n.atS != null ? ` at ${clip(n.atS)}` : n.page != null ? `, picture ${n.page + 1}` : ""}: ${a.text.slice(0, 140)}`, data: { noteId: n.id, versionId: r.id } }); c.touch("notes", "videos"); return n;
  }),
  /** A comment from somebody with the comment link. They have no account, so it carries the name they typed. */
  "share.comment": action(z.object({ id: zId, share: z.string().min(16).max(64), name: zText(40), text: zText(1000), atS: at }).strict(), { hub: true }, (c, a) => {
    const r = c.t.versions.get(a.id), v = r && c.t.videos.get(r.videoId); if (!r?.talk || !same(r.talk, a.share) || !v || v.archivedAt) throw oops("gone", "This link doesn't take comments any more.");
    const count = (since: number) => c.count("SELECT count(*) n FROM notes WHERE versionId=? AND by='guest' AND at>?", r.id, since);
    if (count(0) >= 300 || count(c.now - 60_000) >= 10) throw oops("slow", "That is a lot of comments at once. Try again in a minute.");
    const atS = v.kind === "static" || a.atS == null ? null : Math.min(a.atS, r.seconds ?? a.atS), who = `${a.name.replace(/\s+/g, " ")} (share link)`;
    const n = c.t.notes.insert({ id: newId("n"), videoId: v.id, versionId: r.id, atS, toS: null, x: null, y: null, drawing: null, page: null, text: a.text, by: "guest", via: "system", label: who, at: c.now, doneBy: null, doneAt: null, parentId: null });
    c.event("note_added", { videoId: v.id, text: `${label(v)}, version ${r.n}: ${a.text.slice(0, 140)}`, data: { noteId: n.id, versionId: r.id }, who: { personId: "guest", via: "system", label: who } }); c.touch("notes", "videos"); return { ok: true };
  }),
  /** Out of sight: off the comment link, and ticked off here. */
  "note.hide": action(z.object({ id: zId, hidden: z.boolean() }).strict(), {}, (c, a) => {
    const n = note(c, a.id); c.db.run("UPDATE notes SET hiddenAt=?, doneAt=?, doneBy=? WHERE id=?", a.hidden ? c.now : null, a.hidden ? c.now : null, a.hidden ? c.who.personId : null, n.id);
    if (a.hidden) fixed(c, n.videoId); c.touch("notes", "videos"); return { ok: true };
  }),
  /** Your own words, the moment they are about, and what is marked on the picture. */
  "note.edit": action(z.object({ id: zId, text: zText(4000).optional(), atS: at, toS: at, x: place, y: place, drawing: z.unknown().optional() }).strict(), { may: "note" }, (c, a) => {
    const n = note(c, a.id); if ((n.by !== c.who.personId || n.via !== c.who.via) && !(n.by === "guest" && c.who.role !== "viewer")) throw oops("no", "Only the person who wrote a note can change it.");
    if (a.text !== undefined) c.t.notes.patch(n.id, { text: a.text });
    if (a.atS !== undefined && !n.parentId) { const r = c.t.versions.get(n.versionId)!, m = moment(r, c.t.videos.get(n.videoId)!.kind === "static", a); c.db.run("UPDATE notes SET atS=?, toS=? WHERE id=?", m.atS, m.toS, n.id); }
    if (a.x !== undefined && !n.parentId) { if ((a.x == null) !== (a.y == null)) throw oops("bad", "A point on the picture needs both x and y."); c.db.run("UPDATE notes SET x=?, y=? WHERE id=?", a.x ?? null, a.y ?? null, n.id); }
    if (a.drawing !== undefined && !n.parentId) {
      if (a.drawing != null && JSON.stringify(a.drawing).length > 40_000) throw oops("bad", "That drawing is too big. Clear it and draw a simpler one.");
      const d = readDrawing(a.drawing); if (a.drawing != null && !d) throw oops("bad", "There is nothing in that drawing."); c.t.notes.patch(n.id, { drawing: d });
    }
    c.touch("notes"); return note(c, n.id);
  }),
  /** Ticks notes off, or opens them again. When two people tick the same one, the first stays on it. */
  "note.done": action(z.object({ ids: z.array(zId).min(1).max(200), done: z.boolean().default(true) }).strict(), {}, (c, a) => {
    const seen = new Map<string, number>();
    for (const id of new Set(a.ids)) { const n = note(c, id); if (!!n.doneAt === a.done) continue; c.db.run("UPDATE notes SET doneAt=?, doneBy=? WHERE id=?", a.done ? c.now : null, a.done ? c.who.personId : null, n.id); seen.set(n.videoId, (seen.get(n.videoId) ?? 0) + 1); if (!a.done) toFix(c, n); }
    if (a.done) for (const [vid, k] of seen) { const v = c.t.videos.get(vid)!; c.event("notes_done", { videoId: vid, text: `${label(v)}: ${k} note${k === 1 ? "" : "s"}` }); fixed(c, vid); }
    c.touch("notes", "videos"); return { ok: true };
  }),
  "note.remove": action(z.object({ id: zId }).strict(), { may: "note", site: true }, (c, a) => { const n = note(c, a.id); if (n.by !== c.who.personId && c.who.role !== "owner" && !(n.by === "guest" && c.who.role !== "viewer")) throw oops("no", "Only the person who wrote a note can take it away."); c.db.run("DELETE FROM notes WHERE id=? OR parentId=?", n.id, n.id); fixed(c, n.videoId); c.touch("notes", "videos"); return { ok: true }; }),
  "notes.list": query(["notes"], z.object({ videoId: zId, versionId: zId.optional(), open: z.boolean().optional() }).strict(), (c, a) => {
    const v = findVideo(c, a.videoId), all = c.t.notes.where("videoId=? ORDER BY at", v.id), ns = new Map(c.t.versions.where("videoId=?", v.id).map((r) => [r.id, r.n]));
    return all.filter((n) => !n.parentId && (!a.versionId || n.versionId === a.versionId) && (!a.open || !n.doneAt)).sort((x, y) => (ns.get(y.versionId) ?? 0) - (ns.get(x.versionId) ?? 0) || (x.atS ?? -1) - (y.atS ?? -1) || x.at - y.at).map((n) => ({ ...n, version: ns.get(n.versionId) ?? 0, answers: all.filter((r) => r.parentId === n.id) })) as (T.Note & { version: number; answers: T.Note[] })[];
  }),
};
