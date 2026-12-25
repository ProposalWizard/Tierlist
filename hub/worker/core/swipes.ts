/** The swipe file: videos from anywhere that are worth learning from, with Claude's write-up of why they work. */
import { cleanLink, idFromLink, linkIn, siteOf } from "../../shared/link";
import { KINDS } from "../../shared/lists";
import type * as T from "../../shared/types";
import { action, has, needle, newId, oops, query, z, zId, zMaybe, type Ctx } from "./kit";
import { useChoice } from "./videos";
import { each, urlOf } from "./views";

const swipe = (c: Ctx, id: string) => { const s = c.t.swipes.get(id); if (!s) throw oops("gone", "That example is gone."); return s; };
const zTags = z.array(z.string().trim().min(1).max(40)).max(20);
const tidyTags = (t: string[]) => [...new Set(t.map((x) => x.toLowerCase().replace(/^#/, "").trim()).filter(Boolean))].sort();

export function swipeViews(c: Ctx, ss: T.Swipe[]): T.SwipeView[] {
  const files = c.t.files.many(ss.flatMap((s) => [s.thumbId, s.fileId, s.sheetId]));
  const used = each<{ swipeId: string; id: string; code: string; title: string }>(c, ss.map((s) => s.id), (l) => `SELECT x.swipeId, v.id, v.code, v.title FROM videoSwipes x JOIN videos v ON v.id=x.videoId WHERE x.swipeId IN (${l}) AND v.archivedAt IS NULL`);
  return ss.map((s) => { const f = files.get(s.fileId ?? ""); return { ...s, thumb: urlOf(c, files.get(s.thumbId ?? "")) ?? (f?.kind === "image" ? urlOf(c, f) : null), sheet: urlOf(c, files.get(s.sheetId ?? "")), file: f?.state === "ready" ? { url: c.out.link(f), type: f.type, name: f.name, download: c.out.link(f, { download: true }) } : null, usedIn: used.filter((u) => u.swipeId === s.id).map(({ id, code, title }) => ({ id, code, title })) }; });
}
const one = (c: Ctx, id: string) => swipeViews(c, [swipe(c, id)])[0]!;

export const swipeRules = {
  /** Saves a link. The same link twice gives the same card back. */
  "swipe.save": action(z.object({ url: z.string().trim().max(4000).optional(), title: z.string().trim().max(500).optional(), note: zMaybe(2000).optional(), tags: zTags.optional(), kind: z.enum(KINDS).nullable().optional(), hook: zMaybe(60).optional(), author: zMaybe(200).optional(), authorUrl: zMaybe(500).optional(), thumbUrl: zMaybe(2000).optional(), seconds: z.number().min(0).max(1e6).nullable().optional(), views: z.number().int().min(0).nullable().optional() }).strict(), {}, (c, a) => {
    const link = a.url ? linkIn(a.url) : null; if (a.url && !link) throw oops("bad", "That is not a web link. It should start with https://");
    if (!link && !a.title) throw oops("bad", "Give a link, or a name for it.");
    let url: string | null = null; if (link) { try { url = cleanLink(link); } catch { throw oops("bad", "That link can't be read."); } }
    const was = url ? c.t.swipes.first("url=? ORDER BY archivedAt IS NULL DESC, at DESC", url) : null;
    if (was) {
      const extra = a.note && !(was.note ?? "").includes(a.note) ? { note: [was.note, a.note].filter(Boolean).join("\n") } : {};
      c.t.swipes.patch(was.id, { ...extra, ...(a.tags ? { tags: tidyTags([...(was.tags ?? []), ...a.tags]) } : {}) }); if (was.archivedAt) c.db.run("UPDATE swipes SET archivedAt=NULL WHERE id=?", was.id);
      c.touch("swipes"); return { ...one(c, was.id), already: true };
    }
    const s = c.t.swipes.insert({ id: newId("w"), url, platform: url ? siteOf(url) : "web", title: a.title || (url ? new URL(url).hostname.replace(/^www\./, "") : "Example"), author: a.author ?? null, authorUrl: a.authorUrl ?? null, externalId: url ? idFromLink(url) : null, thumbId: null, thumbUrl: a.thumbUrl ?? null, fileId: null, sheetId: null, note: a.note ?? null, tags: a.tags ? tidyTags(a.tags) : null, kind: a.kind ?? null, hook: useChoice(c, "hook", a.hook), seconds: a.seconds ?? null, views: a.views ?? null, state: "new", stateNote: null, read: null, readBy: null, readAt: null, by: c.who.personId, via: c.who.via, at: c.now, archivedAt: null });
    if (url) c.job("swipe.look", s.id, c.now, { keepTitle: !!a.title });
    c.event("swipe_saved", { text: s.title, data: { swipeId: s.id, url } }); c.touch("swipes"); return { ...one(c, s.id), already: false };
  }),
  "swipe.update": action(z.object({ id: zId, title: z.string().trim().min(1).max(500).optional(), note: zMaybe(2000).optional(), tags: zTags.optional(), kind: z.enum(KINDS).nullable().optional(), hook: zMaybe(60).optional(), author: zMaybe(200).optional() }).strict(), {}, (c, a) => {
    swipe(c, a.id); const { id, tags, hook, ...rest } = a;
    c.db.tx(() => { for (const [k, v] of Object.entries({ ...rest, ...(tags ? { tags: JSON.stringify(tidyTags(tags)) } : {}), ...(hook !== undefined ? { hook: useChoice(c, "hook", hook) } : {}) })) if (v !== undefined) c.db.run(`UPDATE swipes SET ${k}=? WHERE id=?`, v as string | null, id); });
    c.touch("swipes"); return one(c, id);
  }),
  /** Claude's write-up: what the hook is, the beats with times, why it works, what to copy. */
  "swipe.write": action(z.object({ id: zId, read: z.object({ hook: z.string().trim().min(1).max(1000), beats: z.array(z.string().trim().min(1).max(500)).max(40), why: z.string().trim().min(1).max(3000), copy: z.string().trim().min(1).max(3000), sound: z.string().trim().max(1000).optional(), words: z.string().trim().max(20_000).optional() }).strict(), hook: zMaybe(60).optional(), kind: z.enum(KINDS).optional(), tags: zTags.optional() }).strict(), {}, (c, a) => {
    const s = swipe(c, a.id);
    c.t.swipes.patch(s.id, { read: a.read, state: "read", readBy: c.who.label ?? c.who.name, readAt: c.now, ...(a.hook ? { hook: useChoice(c, "hook", a.hook) } : {}), ...(a.kind ? { kind: a.kind } : {}), ...(a.tags ? { tags: tidyTags([...(s.tags ?? []), ...a.tags]) } : {}) });
    c.db.run("UPDATE asks SET state='done', doneAt=? WHERE swipeId=? AND kind='swipe' AND state IN ('waiting','taken')", c.now, s.id);
    c.event("swipe_read", { text: s.title, data: { swipeId: s.id } }); c.touch("swipes", "asks"); return one(c, s.id);
  }),
  "swipe.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), { site: true }, (c, a) => { swipe(c, a.id); c.db.run("UPDATE swipes SET archivedAt=? WHERE id=?", a.on ? c.now : null, a.id); c.touch("swipes"); return { ok: true }; }),
  /** What the hub found when it looked at the link. */
  "swipe.found": action(z.object({ id: zId, url: z.string().max(4000).optional(), title: z.string().max(500).optional(), author: z.string().max(200).nullable().optional(), authorUrl: z.string().max(500).nullable().optional(), thumbUrl: z.string().max(2000).nullable().optional(), thumbId: zId.optional(), kind: z.enum(KINDS).optional(), seconds: z.number().nullable().optional(), note: z.string().max(300).optional(), failed: z.boolean().optional(), keepTitle: z.boolean().optional() }).strict(), { hub: true }, (c, a) => {
    const s = c.t.swipes.get(a.id); if (!s) return { ok: true }; let url = s.url;
    if (a.url && a.url !== s.url) {
      url = a.url; const twin = c.t.swipes.first("url=? AND id<>? AND archivedAt IS NULL", url, s.id);
      if (twin) { c.t.swipes.patch(twin.id, { note: [twin.note, s.note].filter(Boolean).join("\n") || undefined, tags: tidyTags([...(twin.tags ?? []), ...(s.tags ?? [])]) }); c.db.run("UPDATE OR IGNORE videoSwipes SET swipeId=? WHERE swipeId=?", twin.id, s.id); c.t.swipes.patch(s.id, { archivedAt: c.now }); c.touch("swipes"); return { ok: true }; }
    }
    c.t.swipes.patch(s.id, { ...(url && url !== s.url ? { url, platform: siteOf(url), externalId: idFromLink(url) } : {}), ...(a.title && !a.keepTitle ? { title: a.title } : {}), ...(a.author && !s.author ? { author: a.author } : {}), ...(a.authorUrl && !s.authorUrl ? { authorUrl: a.authorUrl } : {}), ...(a.thumbUrl ? { thumbUrl: a.thumbUrl } : {}), ...(a.thumbId ? { thumbId: a.thumbId } : {}), ...(a.kind && !s.kind ? { kind: a.kind } : {}), ...(a.seconds && !s.seconds ? { seconds: a.seconds } : {}), ...(a.note ? { stateNote: a.note } : {}) });
    c.touch("swipes"); return { ok: true };
  }),
  "swipes.list": query(["swipes", "files"], z.object({ q: zMaybe(200).optional(), platform: z.string().max(30).optional(), tag: z.string().max(40).optional(), kind: z.enum(KINDS).optional(), unread: z.boolean().optional(), archived: z.boolean().optional(), limit: z.number().int().min(1).max(1000).optional() }).strict(), (c, a) => {
    const w = [`archivedAt IS ${a.archived ? "NOT " : ""}NULL`], v: (string | number)[] = [];
    if (a.platform) { w.push("platform=?"); v.push(a.platform); } if (a.kind) { w.push("kind=?"); v.push(a.kind); } if (a.unread) w.push("state<>'read'"); if (a.tag) { w.push(has("tags")); v.push(`"${needle(a.tag).replace(/"/g, "")}"`); }
    if (a.q) { const q = needle(a.q); w.push(has("title", "author", "note", "tags", "hook", "read")); v.push(q, q, q, q, q, q); }
    return swipeViews(c, c.t.swipes.where(`${w.join(" AND ")} ORDER BY at DESC LIMIT ${a.limit ?? 500}`, ...v));
  }),
  "swipe.get": query(["swipes", "files"], z.object({ id: zId }).strict(), (c, a) => one(c, a.id)),
  "swipe.many": query(["swipes", "files"], z.object({ ids: z.array(zId).max(60) }).strict(), (c, a) => { const m = c.t.swipes.many(a.ids); return swipeViews(c, a.ids.map((i) => m.get(i)).filter((s): s is T.Swipe => !!s)); }),
};
