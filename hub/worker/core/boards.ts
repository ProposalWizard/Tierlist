/** Whiteboards: notes, pictures, links, boxes and arrows you can move about. One row per thing, so two people can work at once. */
import { around, boardText, layOut, mergeWords, NOTE_COLOURS, noteHeight, noteWidth, numbered, type Found, type Names } from "../../shared/board";
import { SITE_NAMES } from "../../shared/link";
import type * as T from "../../shared/types";
import { action, has, newId, oops, query, readArgs, z, zId, zText, type Ctx } from "./kit";
import { findVideo, putAway } from "./videos";
import { each, urlOf } from "./views";

const board = (c: Ctx, id: string) => { const b = c.t.boards.get(id); if (!b) throw oops("gone", "That whiteboard is gone."); return b; };
const live = (c: Ctx, id: string) => c.t.boardItems.where("boardId=? AND goneAt IS NULL ORDER BY z", id);
const ofVideo = (c: Ctx, videoId: string) => c.t.boards.first("videoId=? AND archivedAt IS NULL ORDER BY at", videoId);
/** The whiteboard of a video, made when it has none. `who`: whose it is then, when that isn't who is asking. */
export function boardOf(c: Ctx, videoId: string, who?: T.EventBy): T.Board {
  const v = findVideo(c, videoId), b = ofVideo(c, v.id); if (b) return b; const by = who ?? c.who;
  c.touch("boards", "pages"); return c.t.boards.insert({ id: newId("b"), videoId: v.id, title: v.title, by: by.personId, via: by.via, label: by.label, at: c.now, changedAt: c.now, archivedAt: null });
}
const MOST = 3000, n = z.number().finite().min(-1e6).max(1e6), side = z.number().finite().min(0).max(1e5);
/** What each kind of thing carries (BoardData in shared/board.ts). Nonsense would lie on the whiteboard for everybody, so it is turned away here. null takes a field off. */
const words = z.string().max(60_000), colour = z.enum(NOTE_COLOURS), ratio = z.number().min(0).max(1000), end = z.tuple([n, n]), web = z.string().max(8000).refine((u) => /^https?:\/\/./i.test(u) && URL.canParse(u), '"url" should be a whole web address, with https:// in front.');
const CARRIES = {
  note: { text: words, colour, tall: n, hint: words }, text: { text: words, size: z.enum(["s", "m", "l"]), wrap: z.boolean() }, box: { text: words, colour },
  image: { fileId: zId, name: words, text: words, ratio }, link: { url: web, title: words, text: words }, video: { swipeId: zId, videoId: zId, fileId: zId, url: web, title: words, text: words, ratio },
  arrow: { from: end, to: end, fromId: zId, toId: zId, text: words, colour }, pen: { points: z.array(n).min(2).max(20_000), colour, size: z.number().min(0).max(2000) },
} satisfies Record<T.BoardItem["kind"], Record<string, z.ZodType>>;
type Data = Record<string, unknown>; type Kind = T.BoardItem["kind"];
const MAY = Object.fromEntries(Object.entries(CARRIES).map(([k, f]) => [k, z.strictObject(Object.fromEntries(Object.entries(f).map(([x, s]) => [x, s.nullable().optional()])))])) as unknown as Record<Kind, z.ZodType<Data>>;
const CALLED: Record<Kind, string> = { note: "A note", text: "Words", box: "A box", image: "A picture", link: "A link", video: "A video", arrow: "An arrow", pen: "A drawn line" };
/** What it can't do without. */
const LACKS: Partial<Record<Kind, (d: Data) => string | false>> = {
  image: (d) => !d.fileId && "its file (fileId)", link: (d) => !d.url && "its address (url)", pen: (d) => !d.points && "its points", arrow: (d) => !((d.from || d.fromId) && (d.to || d.toId)) && "two ends (from and to, or fromId and toId)",
  video: (d) => !(d.swipeId || d.videoId || d.fileId || d.url) && "a saved example (swipeId), one of our own videos (videoId), a file (fileId) or an address (url)",
};
function fits(kind: Kind, d: Data): Data { const odd = Object.keys(d).find((k) => !(k in CARRIES[kind])); if (odd) throw oops("bad", `${CALLED[kind]} can't have "${odd.slice(0, 40)}". What it can have: ${Object.keys(CARRIES[kind]).join(", ")}.`); return readArgs(MAY[kind], d); }
const whole = (kind: Kind, d: Data) => { const l = LACKS[kind]?.(d); if (l) throw oops("bad", `${CALLED[kind]} needs ${l}.`); return d; };
const zItem = z.object({ id: zId.optional(), kind: z.enum(["note", "text", "image", "link", "video", "box", "arrow", "pen"]).optional(), x: n.optional(), y: n.optional(), w: side.optional(), h: side.optional(), z: n.optional(), data: z.record(z.string().max(40), z.unknown()).optional(), /** The words this change started from. If someone else changed them since, both changes are kept. */ was: z.string().max(60_000).optional() }).strict();

/** How the names look that this site gives to things itself. */
const OWN = /^[a-z0-9]{6,40}$/i;
function put(c: Ctx, boardId: string, items: z.output<typeof zItem>[]): T.BoardItem[] {
  const out: T.BoardItem[] = []; let top: number | null = null, made = 0; const known = knownOn(c, boardId), next = () => (top = (top ?? c.count("SELECT coalesce(max(z),0) n FROM boardItems WHERE boardId=?", boardId)) + 1);
  // Short names that a chat makes up ("a", "b") become real ones, and the arrows sent along follow them.
  const real = new Map<unknown, string>(); for (const { id } of items) if (id && !OWN.test(id) && !c.t.boardItems.get(id)) real.set(id, newId("i"));
  for (const { id: called, data: sent, was: began, ...rest } of items) {
    const id = real.get(called) ?? called; if (sent && JSON.stringify(sent).length > 60_000) throw oops("bad", "One thing on the whiteboard is too big.");
    // What a link turned out to be is only ever written by the hub itself (linkFound). Else a chat could give a link a false name, or lead it somewhere else.
    const { found: _, ...own } = sent ?? {}; for (const k of ["fromId", "toId"]) if (real.has(own[k])) own[k] = real.get(own[k]); const old = id ? c.t.boardItems.get(id) : null, now = { by: c.who.personId, changedAt: c.now, goneAt: null }, kind = old?.kind ?? rest.kind;
    if (old && old.boardId !== boardId) throw oops("bad", "That thing is on another whiteboard."); if (old && rest.kind && rest.kind !== old.kind) throw oops("bad", "One kind of thing can't become another kind.");
    if (!kind) throw oops("bad", "Say what kind of thing it is."); const data = sent && fits(kind, own); if (kind !== "arrow" && kind !== "pen") { if (rest.w !== undefined) rest.w = Math.max(40, rest.w); if (rest.h !== undefined) rest.h = Math.max(20, rest.h); }
    if (old) {
      const d = data && whole(kind, Object.fromEntries(Object.entries({ ...old.data, ...data }).filter(([, v]) => v !== null)));
      if (d && data.url !== undefined && data.url !== old.data.url) delete d.found;
      if (d && began !== undefined && typeof data?.text === "string" && typeof old.data.text === "string") d.text = mergeWords(began, old.data.text, data.text);
      if (d && JSON.stringify(d).length > 60_000) throw oops("bad", "One thing on the whiteboard is too big.");
      const t = c.t.boardItems.patch(old.id, { ...rest, ...(d ? { data: d } : {}), ...now }); out.push(old.goneAt || data?.url !== undefined ? look(c, t, known) : t); continue;
    }
    made++; const said = String(data?.text ?? ""), wide = rest.w ?? (kind === "note" ? noteWidth(said) : 220);
    out.push(look(c, c.t.boardItems.insert({ id: id ?? newId("i"), boardId, kind, x: rest.x ?? 0, y: rest.y ?? 0, w: wide, h: rest.h ?? (kind === "note" ? noteHeight(said, wide) : 140), z: rest.z ?? next(), data: whole(kind, Object.fromEntries(Object.entries(data ?? {}).filter(([, v]) => v !== null))), ...now }), known));
  }
  // An arrow with no points of its own has nothing to hold on to when what it joins is not here.
  for (const { data: d, kind } of out) if (kind === "arrow") for (const [k, own] of [["fromId", d.from], ["toId", d.to]] as const) { const t = own || !d[k] ? null : c.t.boardItems.get(String(d[k])); if (!own && (!t || t.goneAt || t.boardId !== boardId)) throw oops("bad", `An arrow can only join things on this whiteboard. "${String(d[k]).slice(0, 40)}" is not here.`); }
  if (made && c.count("SELECT count(*) n FROM boardItems WHERE boardId=? AND goneAt IS NULL", boardId) > MOST) throw oops("bad", "This whiteboard is full. Start another one.");
  mark(c, boardId, made > 0); return out;
}
/** A link that was not looked up yet: its name and picture follow in a moment. The same link on the same whiteboard is known already. */
function look(c: Ctx, t: T.BoardItem, known: (url: string) => unknown): T.BoardItem {
  if ((t.kind !== "link" && t.kind !== "video") || typeof t.data.url !== "string" || t.data.found) return t;
  const found = known(t.data.url); if (found) return c.t.boardItems.patch(t.id, { data: { ...t.data, found } }); c.job("board.look", t.id); return t;
}
/** What the links on a whiteboard turned out to be. Read once for everything that is put on it: read again for every link, 300 links on a full whiteboard would take a sixth of the day's free reading. */
function knownOn(c: Ctx, boardId: string): (url: string) => unknown {
  let m: Map<string, unknown> | null = null; const read = () => { const at = new Map<string, unknown>(); for (const r of c.db.all<{ url: string; found: string }>("SELECT json_extract(data,'$.url') url, json_extract(data,'$.found') found FROM boardItems WHERE boardId=? AND coalesce(json_extract(data,'$.found.title'), json_extract(data,'$.found.picId')) IS NOT NULL", boardId)) if (!at.has(r.url)) at.set(r.url, JSON.parse(r.found)); return at; };
  return (url) => (m ??= read()).get(url);
}
/** What a link turned out to be. It belongs to the thing itself: nobody's name goes on it, and undo does not see it as a change. */
export function linkFound(c: Ctx, id: string, url: string, found: Found): boolean { const t = c.t.boardItems.get(id); if (!t || t.goneAt || t.data.url !== url) return false; c.t.boardItems.patch(id, { data: { ...t.data, found }, changedAt: c.now }); c.touch("things"); return true; }
/** A picture or a film that a chat sent to a whiteboard goes under everything that is there, so it covers nothing. Once: asked again, it is there already. `says`: words under it. */
export function hang(c: Ctx, boardId: string, f: T.FileRow, says?: string) {
  if ((f.kind !== "image" && f.kind !== "video") || !c.t.boards.get(boardId)) return; const there = live(c, boardId); if (there.some((i) => i.data.fileId === f.id)) return;
  const all = around(there.filter((i) => i.kind !== "arrow")), film = f.kind === "video", w = f.width || (film ? 9 : 320), h = f.height || (film ? 16 : 240), k = Math.min(1, 320 / w, 420 / h), ratio = Math.round((w / h) * 1000) / 1000, text = says?.trim() ? { text: says.trim() } : {};
  // A film has the size that the site gives to one: wide or tall, and room for its name below.
  const wide = ratio > 1 ? 320 : 200, size = film ? { w: wide, h: Math.round(wide / ratio) + (wide < 260 ? 82 : 62) } : { w: Math.max(80, Math.round(w * k)), h: Math.max(40, Math.round(h * k)) };
  const [i] = put(c, boardId, [{ kind: film ? "video" : "image", x: all?.x ?? 0, y: all ? all.y + all.h + 40 : 0, ...size, data: film ? { fileId: f.id, title: f.name.replace(/\.\w+$/, ""), ratio, ...text } : { fileId: f.id, name: f.name, ratio, ...text } }]); c.t.boardItems.patch(i!.id, { by: f.by });
}
/** The files a thing shows: its own, and the picture of a link. */
const filesOf = (items: readonly T.BoardItem[]) => items.flatMap((i) => [i.data.fileId, (i.data.found as Found | undefined)?.picId]).filter((x): x is string => typeof x === "string");
/** Someone is busy on this whiteboard. Its own row (and with it every list of whiteboards) is only written once a minute: Cloudflare counts every written row, and people save here all the time. */
function mark(c: Ctx, boardId: string, now: boolean) { c.touch("things"); if (now || c.now - (c.t.boards.get(boardId)?.changedAt ?? 0) >= 60_000) { c.t.boards.patch(boardId, { changedAt: c.now }); c.touch("boards"); } }
/** What the examples and our own videos on it are called, for the plain text. */
function namesOf(c: Ctx, items: T.BoardItem[]): Names {
  const ids = (k: "swipeId" | "videoId") => [...new Set(items.map((i) => i.data[k]).filter((x): x is string => typeof x === "string"))], out: Record<string, string> = {};
  for (const s of each<Pick<T.Swipe, "id" | "title" | "author" | "platform">>(c, ids("swipeId"), (l) => `SELECT id,title,author,platform FROM swipes WHERE id IN (${l})`)) out[s.id] = `${s.title}${s.author ? ` by ${s.author}` : ""} (${SITE_NAMES[s.platform] ?? "Web"}, example ${s.id})`;
  for (const v of each<Pick<T.Video, "id" | "title" | "code">>(c, ids("videoId"), (l) => `SELECT id,title,code FROM videos WHERE id IN (${l})`)) out[v.id] = `${v.code} ${v.title} (video ${v.id})`;
  return out;
}
const zWhich = { boardId: zId.optional(), /** The whiteboard of this video. */ videoId: zId.optional() };

/** The words round what was looked for, on one line. */
const near = (w: string, q: string) => { const s = w.replace(/\s+/g, " ").trim(), at = Math.max(0, s.toLowerCase().indexOf(q)), from = at > 40 ? Math.min(at, s.indexOf(" ", at - 40) + 1 || at) : 0, to = from + 140; return (from ? "… " : "") + (to < s.length ? `${s.slice(from, to).replace(/\s\S*$/, "")} …` : s.slice(from)); };
/** For the search box of the whole site: whiteboards with this in their name or in the words on them. `thing` is the highest one that says it, `words` what it says. One or two letters are in nearly every note, so those look at names only. */
export function boardsWith(c: Ctx, q: string): { id: string; title: string; videoId: string | null; code: string | null; thing: string | null; words: string | null }[] {
  const on = ["text", "title", "found.title"].map((k) => `json_extract(i.data,'$.${k}')`), deep = q.length > 2;
  return c.db.all<{ id: string; title: string; videoId: string | null; code: string | null; y: number | null; thing: string | null; data: string | null }>(`SELECT b.id, coalesce(v.title, b.title) title, b.videoId, v.code, ${deep ? "min(i.y) y, i.id thing, i.data" : "NULL y, NULL thing, NULL data"} FROM boards b LEFT JOIN videos v ON v.id=b.videoId ${deep ? `LEFT JOIN boardItems i ON i.boardId=b.id AND i.goneAt IS NULL AND ${has(...on)}` : ""}
    WHERE b.archivedAt IS NULL AND v.archivedAt IS NULL AND ((b.videoId IS NULL AND ${has("b.title")})${deep ? " OR i.id IS NOT NULL" : ""}) GROUP BY b.id ORDER BY b.changedAt DESC LIMIT 8`, ...(deep ? on.map(() => q) : []), q).map(({ data, y: _, ...b }) => {
    const d = data ? JSON.parse(data) as { text?: string; title?: string; found?: Found } : null; return { ...b, words: d ? near([d.text, d.title, d.found?.title].find((x) => x?.toLowerCase().includes(q)) ?? "", q) : null };
  });
}

export const boardRules = {
  /** Opens a video's whiteboard, making it the first time. */
  "board.open": action(z.object({ videoId: zId }).strict(), {}, (c, a) => boardOf(c, a.videoId)),
  "board.create": action(z.object({ title: zText(120) }).strict(), {}, (c, a) => { c.touch("boards", "pages"); return c.t.boards.insert({ id: newId("b"), videoId: null, title: a.title, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, changedAt: c.now, archivedAt: null }); }),
  "board.rename": action(z.object({ id: zId, title: zText(120) }).strict(), {}, (c, a) => { board(c, a.id); c.touch("boards", "pages"); return c.t.boards.patch(a.id, { title: a.title, changedAt: c.now }); }),
  /** Puts a whiteboard away, or brings it back (`on: false`). */
  "board.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), {}, (c, a) => { const b = board(c, a.id); if (!!b.archivedAt === a.on) return { ok: true }; c.db.run("UPDATE boards SET archivedAt=? WHERE id=?", a.on ? c.now : null, b.id); putAway(c, `whiteboard "${b.title}"`, a.on, b.videoId); c.touch("boards", "pages"); return { ok: true }; }),
  /** Adds things and changes things. A thing with an id that exists is changed (and comes back if it was taken off), everything else is new. A key in `data` sent as null is cleared. */
  "board.put": action(z.object({ boardId: zId, items: z.array(zItem).min(1).max(300) }).strict(), {}, (c, a) => { board(c, a.boardId); return put(c, a.boardId, a.items); }),
  /** Writes words on a whiteboard without having to see it: every line becomes a note in a free place. `under` puts a line below, or inside, something: its number in board.read, or its words. */
  "board.write": action(z.object({ ...zWhich, lines: z.array(z.object({ text: zText(4000), colour: z.enum(NOTE_COLOURS).optional(), under: z.string().trim().min(1).max(4000).optional() }).strict()).min(1).max(100) }).strict(), {}, (c, a) => {
    if (!a.boardId && !a.videoId) throw oops("bad", "Say which whiteboard, or which video."); const b = a.boardId ? board(c, a.boardId) : boardOf(c, a.videoId!);
    let made: ReturnType<typeof layOut>; try { made = layOut(live(c, b.id), a.lines, () => newId("i")); } catch (e) { throw oops("bad", e instanceof Error ? e.message : "Those lines could not be placed."); }
    const added = put(c, b.id, [...made.grow, ...made.add.map((p) => ({ ...p, data: { ...p.data } }))]).filter((i) => i.kind === "note" && !made.grow.some((g) => g.id === i.id)), now = live(c, b.id);
    return { boardId: b.id, added: added.length, text: boardText(now, namesOf(c, now)) };
  }),
  /** Takes things off, and the arrows tied to them. They can come back with undo. */
  "board.take": action(z.object({ boardId: zId, ids: z.array(zId).min(1).max(500), back: z.boolean().optional() }).strict(), {}, (c, a) => {
    board(c, a.boardId); const all = new Set(a.ids), went = a.back ? new Set([...c.t.boardItems.many(a.ids).values()].map((i) => i.goneAt)) : null;
    for (const w of c.t.boardItems.where(`boardId=? AND kind='arrow' AND goneAt IS ${went ? "NOT " : ""}NULL`, a.boardId)) if ((!went || went.has(w.goneAt)) && [w.data.fromId, w.data.toId].some((x) => typeof x === "string" && all.has(x))) all.add(w.id);
    for (const id of all) c.db.run("UPDATE boardItems SET goneAt=?, changedAt=?, by=? WHERE id=? AND boardId=?", a.back ? null : c.now, c.now, c.who.personId, id, a.boardId);
    mark(c, a.boardId, true); return { ok: true, at: c.now };
  }),
  "boards.list": query(["boards", "pages", "videos"], z.object({ all: z.boolean().optional() }).strict(), (c, a) => c.db.all<T.Board & { items: number; code: string | null; videoTitle: string | null; /** Who changed it last. */ changedBy: string }>(`SELECT b.*, (SELECT count(*) FROM boardItems i WHERE i.boardId=b.id AND i.goneAt IS NULL) items, coalesce((SELECT i.by FROM boardItems i WHERE i.boardId=b.id ORDER BY i.changedAt DESC LIMIT 1), b.by) changedBy, v.code code, v.title videoTitle FROM boards b LEFT JOIN videos v ON v.id=b.videoId WHERE b.archivedAt IS NULL ${a.all ? "" : "AND b.videoId IS NULL"} ORDER BY b.changedAt DESC LIMIT 300`)),
  /** The whole whiteboard, or with `since` (the `at` of an earlier answer) only what changed after that, and what went. */
  "board.get": query(["boards", "things"], z.object({ id: zId, since: z.number().int().min(0).optional() }).strict(), (c, a) => {
    const b = board(c, a.id), rows = a.since === undefined ? live(c, b.id) : c.t.boardItems.where("boardId=? AND changedAt>=? ORDER BY z", b.id, a.since), items = rows.filter((i) => !i.goneAt), files = c.t.files.many(filesOf(items));
    return { board: b, items, gone: rows.filter((i) => i.goneAt).map((i) => i.id), at: c.now, links: Object.fromEntries([...files].map(([id, f]) => [id, urlOf(c, f)])) as Record<string, string | null> };
  }),
  /** For the chats: the whiteboard as words in reading order, and the pictures on it with links to look at. */
  "board.read": query(["boards", "things"], z.object(zWhich).strict(), (c, a) => {
    if (!a.boardId && !a.videoId) throw oops("bad", "Say which whiteboard, or which video.");
    const v = a.videoId ? findVideo(c, a.videoId) : null, b = a.boardId ? board(c, a.boardId) : ofVideo(c, v!.id), items = b ? live(c, b.id) : [], files = c.t.files.many(items.map((i) => (i.kind === "image" && typeof i.data.fileId === "string" ? i.data.fileId : null)));
    const pictures = numbered(items).flatMap(({ n: no, item: i }) => { const f = i.kind === "image" ? files.get(String(i.data.fileId)) : null, url = urlOf(c, f); return f && url ? [{ n: no, id: f.id, name: f.name, url }] : []; });
    return { boardId: b?.id ?? null, videoId: b?.videoId ?? v?.id ?? null, title: b?.title ?? v?.title ?? "", /** It was put away. */ away: !!b?.archivedAt, changedAt: b ? items.reduce((t, i) => Math.max(t, i.changedAt), b.changedAt) : null, text: boardText(items, namesOf(c, items)), pictures };
  }),
};
