/** Whiteboards: notes, pictures, links, boxes and arrows you can move about. One row per thing, so two people can work at once. */
import type * as T from "../../shared/types";
import { action, newId, oops, query, z, zId, zText, type Ctx } from "./kit";
import { findVideo } from "./videos";
import { urlOf } from "./views";

const board = (c: Ctx, id: string) => { const b = c.t.boards.get(id); if (!b) throw oops("gone", "That whiteboard is gone."); return b; };
const n = z.number().finite().min(-1e6).max(1e6);
const zItem = z.object({ id: zId.optional(), kind: z.enum(["note", "text", "image", "link", "video", "box", "arrow", "pen"]).optional(), x: n.optional(), y: n.optional(), w: n.optional(), h: n.optional(), z: n.optional(), data: z.record(z.string().max(40), z.unknown()).optional() }).strict();

export const boardRules = {
  /** Opens a video's whiteboard, making it the first time. */
  "board.open": action(z.object({ videoId: zId }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.videoId), b = c.t.boards.first("videoId=? AND archivedAt IS NULL ORDER BY at", v.id); if (b) return b;
    c.touch("boards"); return c.t.boards.insert({ id: newId("b"), videoId: v.id, title: v.title, by: c.who.personId, at: c.now, changedAt: c.now, archivedAt: null });
  }),
  "board.create": action(z.object({ title: zText(120) }).strict(), {}, (c, a) => { c.touch("boards"); return c.t.boards.insert({ id: newId("b"), videoId: null, title: a.title, by: c.who.personId, at: c.now, changedAt: c.now, archivedAt: null }); }),
  "board.rename": action(z.object({ id: zId, title: zText(120) }).strict(), {}, (c, a) => { board(c, a.id); c.touch("boards"); return c.t.boards.patch(a.id, { title: a.title, changedAt: c.now }); }),
  "board.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), { site: true }, (c, a) => { board(c, a.id); c.db.run("UPDATE boards SET archivedAt=? WHERE id=?", a.on ? c.now : null, a.id); c.touch("boards"); return { ok: true }; }),
  /** Adds things and changes things. A thing with an id that exists is changed, everything else is new. */
  "board.put": action(z.object({ boardId: zId, items: z.array(zItem).min(1).max(300) }).strict(), {}, (c, a) => {
    board(c, a.boardId); const out: T.BoardItem[] = [];
    let top = c.count("SELECT coalesce(max(z),0) n FROM boardItems WHERE boardId=?", a.boardId);
    for (const i of a.items) {
      if (i.data && JSON.stringify(i.data).length > 60_000) throw oops("bad", "One thing on the whiteboard is too big.");
      const was = i.id ? c.t.boardItems.get(i.id) : null;
      if (was && was.boardId !== a.boardId) throw oops("bad", "That thing is on another whiteboard.");
      if (was) { const { id: _id, data, ...rest } = i; out.push(c.t.boardItems.patch(was.id, { ...rest, ...(data ? { data: { ...was.data, ...data } } : {}), by: c.who.personId, changedAt: c.now })); if (was.goneAt) c.db.run("UPDATE boardItems SET goneAt=NULL WHERE id=?", was.id); continue; }
      if (!i.kind) throw oops("bad", "Say what kind of thing it is.");
      out.push(c.t.boardItems.insert({ id: i.id && /^[a-z0-9]{6,40}$/i.test(i.id) ? i.id : newId("i"), boardId: a.boardId, kind: i.kind, x: i.x ?? 0, y: i.y ?? 0, w: i.w ?? 220, h: i.h ?? 140, z: i.z ?? ++top, data: i.data ?? {}, by: c.who.personId, changedAt: c.now, goneAt: null }));
    }
    if (c.count("SELECT count(*) n FROM boardItems WHERE boardId=? AND goneAt IS NULL", a.boardId) > 3000) throw oops("bad", "This whiteboard is full. Start another one.");
    c.t.boards.patch(a.boardId, { changedAt: c.now }); c.touch("boards"); return out;
  }),
  /** Takes things off. They can come back with undo. */
  "board.take": action(z.object({ boardId: zId, ids: z.array(zId).min(1).max(500), back: z.boolean().optional() }).strict(), {}, (c, a) => {
    board(c, a.boardId); for (const id of a.ids) c.db.run("UPDATE boardItems SET goneAt=?, changedAt=?, by=? WHERE id=? AND boardId=?", a.back ? null : c.now, c.now, c.who.personId, id, a.boardId);
    c.t.boards.patch(a.boardId, { changedAt: c.now }); c.touch("boards"); return { ok: true };
  }),
  "boards.list": query(["boards"], z.object({ all: z.boolean().optional() }).strict(), (c, a) => c.db.all<T.Board & { items: number; code: string | null; videoTitle: string | null }>(`SELECT b.*, (SELECT count(*) FROM boardItems i WHERE i.boardId=b.id AND i.goneAt IS NULL) items, v.code code, v.title videoTitle FROM boards b LEFT JOIN videos v ON v.id=b.videoId WHERE b.archivedAt IS NULL ${a.all ? "" : "AND b.videoId IS NULL"} ORDER BY b.changedAt DESC LIMIT 300`)),
  "board.get": query(["boards"], z.object({ id: zId }).strict(), (c, a) => {
    const b = board(c, a.id), items = c.t.boardItems.where("boardId=? AND goneAt IS NULL ORDER BY z", b.id), files = c.t.files.many(items.map((i) => (typeof i.data.fileId === "string" ? i.data.fileId : null)));
    return { board: b, items, links: Object.fromEntries([...files].map(([id, f]) => [id, urlOf(c, f)])) as Record<string, string | null> };
  }),
};
