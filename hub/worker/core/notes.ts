/** Notes on a video at a moment, like Frame.io: a time, a place on the picture, a drawing, an answer, a tick when done. */
import { clip } from "../../shared/time";
import type * as T from "../../shared/types";
import { action, newId, oops, query, z, zId, zText, type Ctx } from "./kit";
import { findVideo, label } from "./videos";

const note = (c: Ctx, id: string) => { const n = c.t.notes.get(id); if (!n) throw oops("gone", "That note is gone."); return n; };
const at = z.number().min(0).max(1e6).nullable().optional(), place = z.number().min(0).max(1).nullable().optional();

export const noteRules = {
  "note.add": action(z.object({ videoId: zId, versionId: zId.optional(), atS: at, toS: at, x: place, y: place, drawing: z.unknown().optional(), text: zText(4000), parentId: zId.optional() }).strict(), { may: "note" }, (c, a) => {
    const v = findVideo(c, a.videoId), parent = a.parentId ? note(c, a.parentId) : null;
    const r = c.t.versions.get(parent?.versionId ?? a.versionId ?? v.latestVersionId); if (!r || r.videoId !== v.id) throw oops("bad", "There is no version of this video to put a note on yet.");
    if (a.drawing != null && JSON.stringify(a.drawing).length > 40_000) throw oops("bad", "That drawing is too big. Clear it and draw a simpler one.");
    if (a.atS != null && r.seconds && a.atS > r.seconds + 1) throw oops("bad", `Version ${r.n} is only ${clip(r.seconds)} long.`);
    const n = c.t.notes.insert({ id: newId("n"), videoId: v.id, versionId: r.id, atS: parent ? null : (a.atS ?? null), toS: parent ? null : (a.toS ?? null), x: a.x ?? null, y: a.y ?? null, drawing: a.drawing ?? null, text: a.text, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, doneBy: null, doneAt: null, parentId: parent ? (parent.parentId ?? parent.id) : null });
    if (parent?.doneAt && c.who.via === "site") c.db.run("UPDATE notes SET doneAt=NULL, doneBy=NULL WHERE id=?", n.parentId);
    c.event("note_added", { videoId: v.id, text: `${label(v)}, version ${r.n}${n.atS != null ? ` at ${clip(n.atS)}` : ""}: ${a.text.slice(0, 140)}`, data: { noteId: n.id, versionId: r.id } }); c.touch("notes", "videos"); return n;
  }),
  "note.edit": action(z.object({ id: zId, text: zText(4000) }).strict(), { may: "note" }, (c, a) => { const n = note(c, a.id); if (n.by !== c.who.personId || (n.via !== c.who.via)) throw oops("no", "Only the person who wrote a note can change it."); c.touch("notes"); return c.t.notes.patch(n.id, { text: a.text }); }),
  "note.done": action(z.object({ ids: z.array(zId).min(1).max(200), done: z.boolean().default(true) }).strict(), {}, (c, a) => {
    const seen = new Map<string, number>();
    for (const id of a.ids) { const n = note(c, id); c.db.run("UPDATE notes SET doneAt=?, doneBy=? WHERE id=?", a.done ? c.now : null, a.done ? c.who.personId : null, n.id); seen.set(n.videoId, (seen.get(n.videoId) ?? 0) + 1); }
    if (a.done) for (const [vid, k] of seen) { const v = c.t.videos.get(vid)!; c.event("notes_done", { videoId: vid, text: `${label(v)}: ${k} note${k === 1 ? "" : "s"}` }); }
    c.touch("notes", "videos"); return { ok: true };
  }),
  "note.remove": action(z.object({ id: zId }).strict(), { may: "note", site: true }, (c, a) => { const n = note(c, a.id); if (n.by !== c.who.personId && c.who.role !== "owner") throw oops("no", "Only the person who wrote a note can take it away."); c.db.run("DELETE FROM notes WHERE id=? OR parentId=?", n.id, n.id); c.touch("notes", "videos"); return { ok: true }; }),
  "notes.list": query(["notes"], z.object({ videoId: zId, versionId: zId.optional(), open: z.boolean().optional() }).strict(), (c, a) => {
    const v = findVideo(c, a.videoId), all = c.t.notes.where("videoId=? ORDER BY at", v.id), ns = new Map(c.t.versions.where("videoId=?", v.id).map((r) => [r.id, r.n]));
    return all.filter((n) => !n.parentId && (!a.versionId || n.versionId === a.versionId) && (!a.open || !n.doneAt)).sort((x, y) => (ns.get(y.versionId) ?? 0) - (ns.get(x.versionId) ?? 0) || (x.atS ?? -1) - (y.atS ?? -1) || x.at - y.at).map((n) => ({ ...n, version: ns.get(n.versionId) ?? 0, answers: all.filter((r) => r.parentId === n.id) })) as (T.Note & { version: number; answers: T.Note[] })[];
  }),
};
