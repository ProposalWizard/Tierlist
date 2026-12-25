/** The swipe file: videos from anywhere that are worth learning from, with Claude's write-up of why they work. */
import { cleanLink, idFromLink, linkIn, linkKey, nameFor, ourOwn, shutNote, siteOf } from "../../shared/link";
import { KINDS } from "../../shared/lists";
import type * as T from "../../shared/types";
import { tidyTags } from "../../shared/words";
import { action, has, needle, newId, oops, query, z, zId, zMaybe, type Ctx } from "./kit";
import { letGo, mine, putAway, useChoice } from "./videos";
import { each, urlOf } from "./views";

/** One example. A joined one leads to the example it became, so an old link or a card on a whiteboard still works. */
const swipe = (c: Ctx, id: string): T.Swipe => { let s = c.t.swipes.get(id); for (let i = 0; s?.joinedTo && i < 6; i++) s = c.t.swipes.get(s.joinedTo); if (!s) throw oops("gone", "That example is gone."); return s; };
/** An address that came along with it. Anything that isn't a proper web address is dropped: it would end up in a link on the page. */
const zAddress = (max: number) => z.string().trim().max(max).nullable().transform((l) => (l && /^https:\/\/\S+$/i.test(l) ? l : null));
const zTags = z.array(z.string().trim().min(1).max(40)).max(20);
/** A link out of whatever was sent, in its one clean spelling. A page of the hub itself is not an example. */
const readLink = (c: Ctx, text: string) => { const l = linkIn(text); if (!l) throw oops("bad", "That is not a web link. It should start with https://"); if (ourOwn(l, c.out.site)) throw oops("bad", "That is a page of this hub. Save the video's own link."); try { return cleanLink(l); } catch { throw oops("bad", "That link can't be read."); } };

/* ---- one post, one card: links are remembered, so any spelling of a link finds the card it belongs to ---- */
export function knownSwipe(c: Ctx, url: string): T.Swipe | null {
  const at = c.db.all<{ swipeId: string }>("SELECT swipeId FROM swipeLinks WHERE link=?", linkKey(url))[0]?.swipeId, ext = idFromLink(url);
  const s = c.t.swipes.get(at) ?? c.t.swipes.first(`(url=?${ext ? " OR (platform=? AND externalId=?)" : ""}) ORDER BY joinedTo IS NULL DESC, archivedAt IS NULL DESC, at DESC`, url, ...(ext ? [siteOf(url), ext] : [])); return s ? swipe(c, s.id) : null;
}
const remember = (c: Ctx, url: string, id: string) => c.db.run("INSERT INTO swipeLinks (link,swipeId) VALUES (?,?) ON CONFLICT(link) DO UPDATE SET swipeId=excluded.swipeId", linkKey(url), id);
const back = (c: Ctx, s: T.Swipe) => { if (s.archivedAt) c.db.run("UPDATE swipes SET archivedAt=NULL WHERE id=?", s.id); };
/** Two cards turned out to be the same post. Everything on `from` moves to `to`, files that are still on their way too. */
function join(c: Ctx, from: T.Swipe, to: T.Swipe) {
  const note = [to.note, from.note && !(to.note ?? "").includes(from.note) ? from.note : null].filter(Boolean).join("\n"), tags = tidyTags([...(to.tags ?? []), ...(from.tags ?? [])]), gap = Object.fromEntries((["author", "authorUrl", "thumbId", "thumbUrl", "fileId", "sheetId", "kind", "hook", "seconds", "views"] as const).filter((k) => to[k] == null && from[k] != null).map((k) => [k, from[k]])) as Partial<T.Swipe>;
  c.t.swipes.patch(to.id, { ...gap, ...(note ? { note } : {}), ...(tags.length ? { tags } : {}), ...(to.titleGuess && !from.titleGuess ? { title: from.title, titleGuess: null } : {}), ...(!to.read && from.read ? { read: from.read, state: "read", readBy: from.readBy, readAt: from.readAt } : {}) }); back(c, to);
  c.db.run("INSERT OR IGNORE INTO videoSwipes (videoId,swipeId,at) SELECT videoId,?,at FROM videoSwipes WHERE swipeId=?", to.id, from.id); c.db.run("DELETE FROM videoSwipes WHERE swipeId=?", from.id);
  c.db.run("UPDATE videos SET swipeId=? WHERE swipeId=?", to.id, from.id); c.db.run("UPDATE asks SET swipeId=? WHERE swipeId=?", to.id, from.id); c.db.run("UPDATE swipeLinks SET swipeId=? WHERE swipeId=?", to.id, from.id);
  c.db.run("UPDATE files SET what=json_set(what,'$.swipeId',?) WHERE state='uploading' AND json_extract(what,'$.swipeId')=?", to.id, from.id);
  c.t.swipes.patch(from.id, { joinedTo: to.id, archivedAt: c.now, lookAt: null }); c.touch("swipes", "asks", "videos");
}
/** Puts an example in the line of links to look up. One job takes them a few at a time (worker/engine/look.ts), however many there are. */
export function lookSoon(c: Ctx, id: string) { c.db.run("UPDATE swipes SET lookAt=?, lookTries=0, stateNote=NULL, state=CASE state WHEN 'failed' THEN 'new' ELSE state END WHERE id=?", c.now, id); c.job("swipe.look", "all"); }

export function swipeViews(c: Ctx, ss: T.Swipe[]): T.SwipeView[] {
  const files = c.t.files.many(ss.flatMap((s) => [s.thumbId, s.fileId, s.sheetId])), ids = ss.map((s) => s.id);
  const used = each<{ swipeId: string; id: string; code: string; title: string }>(c, ids, (l) => `SELECT x.swipeId, v.id, v.code, v.title FROM videoSwipes x JOIN videos v ON v.id=x.videoId WHERE x.swipeId IN (${l}) AND v.archivedAt IS NULL ORDER BY v.num DESC`);
  return ss.map((s) => { const f = files.get(s.fileId ?? ""); return { ...s, stateNote: (s.sheetId || s.fileId) && s.stateNote === shutNote(s.platform) ? null : s.stateNote, looking: s.lookAt != null && !s.lookTries, /* A saved picture has a small copy of itself as its sheet. */ thumb: urlOf(c, files.get(s.thumbId ?? "")) ?? (f?.kind === "image" ? urlOf(c, files.get(s.sheetId ?? "")) ?? urlOf(c, f) : null), sheet: urlOf(c, files.get(s.sheetId ?? "")), file: f?.state === "ready" ? { url: c.out.link(f), type: f.type, name: f.name, download: c.out.link(f, { download: true }) } : null, usedIn: used.filter((u) => u.swipeId === s.id).map(({ id, code, title }) => ({ id, code, title })) }; });
}
const one = (c: Ctx, id: string) => swipeViews(c, [swipe(c, id)])[0]!;

export const swipeRules = {
  /** Saves a link, or a name for a file that follows. The same post twice gives the same card back, however its link was written. */
  "swipe.save": action(z.object({ url: z.string().trim().max(4000).optional(), title: z.string().trim().max(500).optional(), /** The title came from the page, not from a person: a better one may replace it. */ guess: z.boolean().optional(), note: zMaybe(2000).optional(), tags: zTags.optional(), kind: z.enum(KINDS).nullable().optional(), hook: zMaybe(60).optional(), author: zMaybe(200).optional(), authorUrl: zAddress(500).optional(), thumbUrl: zAddress(2000).optional(), seconds: z.number().min(0).max(1e6).nullable().optional(), views: z.number().int().min(0).nullable().optional() }).strict(), {}, (c, a) => {
    const url = a.url ? readLink(c, a.url) : null; if (!url && !a.title) throw oops("bad", "Give a link, or a name for it.");
    const was = url ? knownSwipe(c, url) : null, typed = !!a.title && !a.guess;
    if (was) {
      const gap = Object.fromEntries((["kind", "author", "authorUrl", "thumbUrl", "seconds", "views"] as const).filter((k) => was[k] == null && a[k] != null).map((k) => [k, a[k]])) as Partial<T.Swipe>;
      c.t.swipes.patch(was.id, { ...gap, ...(a.hook && !was.hook ? { hook: useChoice(c, "hook", a.hook) } : {}), ...(typed && was.titleGuess ? { title: a.title!, titleGuess: null } : {}), ...(a.note && !(was.note ?? "").includes(a.note) ? { note: [was.note, a.note].filter(Boolean).join("\n") } : {}), ...(a.tags?.length ? { tags: tidyTags([...(was.tags ?? []), ...a.tags]) } : {}) });
      remember(c, url!, was.id); back(c, was); if (was.url && (was.state === "failed" || (!was.thumbId && was.lookedAt && was.lookedAt < c.now - 3_600_000))) lookSoon(c, was.id); c.touch("swipes"); return { ...one(c, was.id), already: true, wasAway: !!was.archivedAt };
    }
    const id = newId("w"), title = a.title || nameFor(url!); c.event("swipe_saved", { text: title, data: { swipeId: id, url } }); const line = c.events.at(-1)!.id;
    c.t.swipes.insert({ id, url, platform: url ? siteOf(url) : "web", title, author: a.author ?? null, authorUrl: a.authorUrl ?? null, externalId: url ? idFromLink(url) : null, thumbId: null, thumbUrl: a.thumbUrl ?? null, fileId: null, sheetId: null, note: a.note ?? null, tags: a.tags?.length ? tidyTags(a.tags) : null, kind: a.kind ?? null, hook: useChoice(c, "hook", a.hook), seconds: a.seconds ?? null, views: a.views ?? null, state: "new", stateNote: null, read: null, readBy: null, readAt: null, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, archivedAt: null, titleGuess: typed ? null : line });
    if (url) { remember(c, url, id); lookSoon(c, id); } c.touch("swipes"); return { ...one(c, id), already: false, wasAway: false };
  }),
  /** Changes what we wrote about it. `url` gives a link to an example that was saved as a file. */
  "swipe.update": action(z.object({ id: zId, title: z.string().trim().min(1).max(500).optional(), note: zMaybe(2000).optional(), tags: zTags.optional(), kind: z.enum(KINDS).nullable().optional(), hook: zMaybe(60).optional(), author: zMaybe(200).optional(), url: z.string().trim().min(1).max(4000).optional() }).strict(), {}, (c, a) => {
    const s = swipe(c, a.id), p: Partial<T.Swipe> = {}; let id = s.id;
    if (a.title !== undefined) { p.title = a.title; p.titleGuess = null; } if (a.note !== undefined) p.note = a.note; if (a.tags !== undefined) p.tags = a.tags.length ? tidyTags(a.tags) : null; if (a.kind !== undefined) p.kind = a.kind; if (a.hook !== undefined) p.hook = useChoice(c, "hook", a.hook); if (a.author !== undefined) p.author = a.author; c.t.swipes.patch(s.id, p); if (a.hook !== undefined && a.hook !== s.hook) letGo(c, "hook", s.hook);
    if (a.url !== undefined) {
      const url = readLink(c, a.url), was = knownSwipe(c, url); if (s.url && linkKey(s.url) !== linkKey(url)) throw oops("no", "This example already has a link. Save the other one as a new example.");
      if (was && was.id !== s.id) { join(c, swipe(c, s.id), was); id = was.id; } else if (!s.url) { c.t.swipes.patch(s.id, { url, platform: siteOf(url), externalId: idFromLink(url) }); remember(c, url, s.id); lookSoon(c, s.id); }
    }
    c.touch("swipes"); return one(c, id);
  }),
  /** Goes and gets the title, the maker and the picture once more. */
  "swipe.look": action(z.object({ id: zId }).strict(), {}, (c, a) => { const s = swipe(c, a.id); if (!s.url) throw oops("bad", "This one has no link to look at."); lookSoon(c, s.id); c.touch("swipes"); return one(c, s.id); }),
  /** Claude's write-up: what the hook is, the beats with times, why it works, what to copy. */
  "swipe.write": action(z.object({ id: zId, read: z.object({ hook: z.string().trim().min(1).max(1000), beats: z.array(z.string().trim().min(1).max(500)).max(40), why: z.string().trim().min(1).max(3000), copy: z.string().trim().min(1).max(3000), sound: z.string().trim().max(1000).optional(), words: z.string().trim().max(20_000).optional() }).strict(), hook: zMaybe(60).optional(), kind: z.enum(KINDS).optional(), tags: zTags.optional() }).strict(), {}, (c, a) => {
    const s = swipe(c, a.id);
    c.t.swipes.patch(s.id, { read: a.read, state: "read", readBy: c.who.label ?? c.who.name, readAt: c.now, ...(a.hook ? { hook: useChoice(c, "hook", a.hook) } : {}), ...(a.kind ? { kind: a.kind } : {}), ...(a.tags?.length ? { tags: tidyTags([...(s.tags ?? []), ...a.tags]) } : {}) }); if (a.hook && a.hook !== s.hook) letGo(c, "hook", s.hook);
    c.db.run("UPDATE asks SET state='done', doneAt=? WHERE swipeId=? AND kind='swipe' AND state IN ('waiting','taken')", c.now, s.id);
    c.event("swipe_read", { text: s.title, data: { swipeId: s.id } }); c.touch("swipes", "asks"); return one(c, s.id);
  }),
  /** Puts an example away, or brings it back (`on: false`). A bot that can't change examples can only do that with one it saved itself. */
  "swipe.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), {}, (c, a) => {
    const s = swipe(c, a.id), only = c.who.only; if (only && !only.includes("swipe.update") && !mine(c, s)) throw oops("no", `${c.who.label ?? "This key"} can only put away an example it saved itself.`);
    if (!!s.archivedAt === a.on) return { ok: true }; c.db.run("UPDATE swipes SET archivedAt=? WHERE id=?", a.on ? c.now : null, s.id); putAway(c, `example "${s.title}"`, a.on); if (a.on) letGo(c, "hook", s.hook); else useChoice(c, "hook", s.hook); c.touch("swipes"); return { ok: true };
  }),
  /**
   * What the hub learnt from the link. Never writes over words a person chose. Gives back the example to go on with: a joined one is another.
   * `again` means it didn't answer this time: the hub looks once more then.
   */
  "swipe.found": action(z.object({ id: zId, url: z.string().max(4000).optional(), title: z.string().max(500).optional(), author: z.string().max(200).nullable().optional(), authorUrl: z.string().max(500).nullable().optional(), thumbUrl: z.string().max(2000).nullable().optional(), kind: z.enum(KINDS).optional(), seconds: z.number().nullable().optional(), views: z.number().int().min(0).nullable().optional(), note: z.string().max(300).optional(), failed: z.boolean().optional(), again: z.number().int().optional() }).strict(), { hub: true }, (c, a) => {
    const first = c.t.swipes.get(a.id); if (!first) return { ok: true, id: null, picture: false }; let s = swipe(c, first.id); c.touch("swipes");
    if (a.again) { c.t.swipes.patch(s.id, { lookAt: a.again, lookTries: (s.lookTries ?? 0) + 1 }); return { ok: true, id: s.id, picture: false }; }
    if (a.url && a.url !== s.url) { const twin = knownSwipe(c, a.url); if (twin && twin.id !== s.id) { join(c, s, twin); s = swipe(c, twin.id); } else { if (s.url) remember(c, s.url, s.id); c.t.swipes.patch(s.id, { url: a.url, platform: siteOf(a.url), externalId: idFromLink(a.url) }); remember(c, a.url, s.id); } }
    const title = a.title && s.titleGuess ? a.title : null; if (title && title !== s.title) c.db.run("UPDATE events SET text=? WHERE id=? AND kind='swipe_saved'", title, s.titleGuess!);
    c.t.swipes.patch(s.id, { ...(title ? { title } : {}), ...(a.author && !s.author ? { author: a.author } : {}), ...(a.authorUrl && !s.authorUrl ? { authorUrl: a.authorUrl } : {}), ...(a.thumbUrl !== undefined ? { thumbUrl: a.thumbUrl } : {}), ...(a.kind && !s.kind ? { kind: a.kind } : {}), ...(a.seconds && !s.seconds ? { seconds: a.seconds } : {}), ...(a.views && s.views == null ? { views: a.views } : {}), lookAt: null, lookTries: 0, lookedAt: c.now, stateNote: a.note ?? null, ...(s.state !== "read" ? { state: a.failed ? "failed" : "new" } : {}) });
    return { ok: true, id: s.id, picture: !s.thumbId };
  }),
  "swipes.list": query(["swipes", "files", "videos"], z.object({ q: zMaybe(200).optional(), platform: z.string().max(30).optional(), tag: z.string().max(40).optional(), kind: z.enum(KINDS).optional(), unread: z.boolean().optional(), archived: z.boolean().optional(), limit: z.number().int().min(1).max(1000).optional() }).strict(), (c, a) => {
    // A pasted link asks "do we have this one?"
    const l = a.q ? linkIn(a.q) : null; if (l) { const s = knownSwipe(c, cleanLink(l)); return s && !!s.archivedAt === !!a.archived ? swipeViews(c, [s]) : []; }
    const w = [a.archived ? "archivedAt IS NOT NULL AND joinedTo IS NULL" : "archivedAt IS NULL"], v: (string | number)[] = [];
    if (a.platform) { w.push("platform=?"); v.push(a.platform); } if (a.kind) { w.push("kind=?"); v.push(a.kind); } if (a.unread) w.push("state<>'read'"); if (a.tag) { w.push(has("tags")); v.push(`"${needle(a.tag).replace(/"/g, "")}"`); }
    if (a.q) { const q = needle(a.q); w.push(has("title", "author", "note", "tags", "hook", "read")); v.push(q, q, q, q, q, q); }
    return swipeViews(c, c.t.swipes.where(`${w.join(" AND ")} ORDER BY at DESC, rowid LIMIT ${a.limit ?? 500}`, ...v));
  }),
  "swipe.get": query(["swipes", "files", "videos"], z.object({ id: zId }).strict(), (c, a) => one(c, a.id)),
  /** For places that hold examples by id. A joined one answers under the id that was asked for. */
  "swipe.many": query(["swipes", "files", "videos"], z.object({ ids: z.array(zId).max(60) }).strict(), (c, a) => { const ids = a.ids.filter((id) => c.t.swipes.get(id)); return swipeViews(c, ids.map((id) => swipe(c, id))).map((s, i) => ({ ...s, id: ids[i]! })); }),
};
