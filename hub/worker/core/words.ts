/**
 * The words before there is a post. They are written once with the video, fitted to each place by themselves, and one account
 * can have its own on top. A draft follows them. Once a person has said yes, the words live on the post.
 */
import { alike, cantSet, fullOptions } from "../../shared/post";
import type * as T from "../../shared/types";
import { clean, fitWords, type Words } from "../../shared/words";
import { action, oops, query, z, zId, zWords, type Ctx } from "./kit";
import { findVideo } from "./videos";

export const zOptions = z.object({
  visibility: z.enum(["public", "unlisted", "private"]).optional(), ai: z.boolean().optional(), notify: z.boolean().optional(), category: z.string().max(10).optional(), playlist: z.string().max(80).optional(),
  shareToFeed: z.boolean().optional(), coverAt: z.number().min(0).max(43200).optional(), trial: z.boolean().optional(), comments: z.boolean().optional(), duet: z.boolean().optional(), stitch: z.boolean().optional(),
}).strict();

/** One account's own words and settings for a video, kept before there is a post. Only what differs from the usual is stored. */
export interface OwnWords { words: Words | null; options: T.PostOptions | null; by: string; via: T.Via; label: string | null; at: number }
export function ownWords(c: Ctx, videoId: string): Map<string, OwnWords> {
  return new Map(c.db.all<{ accountId: string; words: string | null; options: string | null; by: string; via: T.Via; label: string | null; at: number }>("SELECT * FROM videoWords WHERE videoId=?", videoId).map((r) => [r.accountId, { words: r.words ? JSON.parse(r.words) as Words : null, options: r.options ? JSON.parse(r.options) as T.PostOptions : null, by: r.by, via: r.via, label: r.label, at: r.at }]));
}
export const baseWords = (v: T.Video): Words & { title: string } => ({ ...(v.words ?? {}), title: v.words?.title || v.title });
export const firstWords = (v: T.Video, a: T.Account): Words => fitWords(baseWords(v), a.platform, v.kind, a.words ?? {});
export const saveOwn = (c: Ctx, videoId: string, accountId: string, words: Words | null, options: T.PostOptions | null) => {
  if (!words && !options) c.db.run("DELETE FROM videoWords WHERE videoId=? AND accountId=?", videoId, accountId);
  else c.db.run("INSERT OR REPLACE INTO videoWords (videoId,accountId,words,options,by,via,label,at) VALUES (?,?,?,?,?,?,?,?)", videoId, accountId, words && JSON.stringify(words), options && JSON.stringify(options), c.who.personId, c.who.via, c.who.label, c.now);
};
/** What is left when everything that is the same as usual is taken out. Null when nothing is. */
export function onlyDifferent<O extends object>(o: O, usual: object | null): O | null { const u = (usual ?? {}) as Record<string, unknown>, left = Object.entries(o).filter(([k, v]) => v !== undefined && JSON.stringify(v) !== JSON.stringify(u[k] ?? (Array.isArray(v) ? [] : typeof v === "string" ? "" : undefined))); return left.length ? Object.fromEntries(left) as O : null; }
/** Drafts follow the video's words until somebody changes an account's words by hand. */
export function refit(c: Ctx, v: T.Video) {
  const own = ownWords(c, v.id);
  for (const p of c.t.posts.where("videoId=? AND state='draft'", v.id)) for (const t of c.t.targets.where("postId=? ORDER BY rowid", p.id)) if (!t.edited && (t.state === "waiting" || t.state === "preparing" || t.state === "ready")) {
    const a = c.t.accounts.get(t.accountId)!, words = wordsFor(v, a, own.get(a.id)); if (alike(words, clean(t.words))) continue;
    // One that is half made on a platform already is put right there, once it has a new yes.
    c.t.targets.patch(t.id, { words, state: t.state === "ready" ? "preparing" : t.state });
  }
}
/** An account's own usual words changed: the drafts that go there follow. */
export function refitAccount(c: Ctx, accountId: string) { for (const { id } of c.db.all<{ id: string }>("SELECT DISTINCT p.videoId id FROM posts p JOIN targets t ON t.postId=p.id WHERE p.state='draft' AND t.accountId=?", accountId)) refit(c, c.t.videos.get(id)!); }
/** The words an account would get right now: the usual ones, with its own on top. */
export const wordsFor = (v: T.Video, a: T.Account, own: OwnWords | undefined): Words => clean({ ...firstWords(v, a), ...own?.words });

export const wordRules = {
  /** The words for some accounts before a post exists: the video's own words fitted to each place, with anything saved for that account on top. */
  "words.first": query(["videos", "accounts"], z.object({ videoId: zId, accountIds: z.array(zId).max(40) }).strict(), (c, a) => { const v = findVideo(c, a.videoId), own = ownWords(c, v.id); return Object.fromEntries(a.accountIds.map((id) => { const acc = c.t.accounts.get(id); return [id, acc ? wordsFor(v, acc, own.get(id)) : {}]; })) as Record<string, Words>; }),
  /** What is saved with the video before there is a post: its words, and what single accounts have of their own. */
  "words.get": query(["videos"], z.object({ videoId: zId }).strict(), (c, a) => { const v = findVideo(c, a.videoId); return { words: v.words ?? {}, accounts: Object.fromEntries(ownWords(c, v.id)) as Record<string, OwnWords> }; }),
  /** Saves the words for a video (`words`, used everywhere) or for single accounts. Only what you give is changed, and an empty text clears it. `words: null` gives an account its usual words back. */
  "words.save": action(z.object({ videoId: zId, words: zWords.optional(), accounts: z.array(z.object({ accountId: zId, words: zWords.nullable().optional(), options: zOptions.nullable().optional() }).strict()).max(40).optional() }).strict(), {}, (c, a) => {
    let v = findVideo(c, a.videoId); const own = ownWords(c, v.id);
    if (a.words) { const w = clean({ ...v.words, ...a.words }); if (w.title === v.title) delete w.title; v = c.t.videos.patch(v.id, { words: w, changedAt: c.now }); }
    for (const x of a.accounts ?? []) {
      const acc = c.t.accounts.get(x.accountId), was = own.get(x.accountId); if (!acc || acc.archivedAt) throw oops("gone", "One of those accounts is gone."); const cant = cantSet(acc, v.kind, x.options); if (cant) throw oops("bad", cant);
      saveOwn(c, v.id, acc.id, x.words === undefined ? was?.words ?? null : x.words && onlyDifferent({ ...was?.words, ...x.words }, firstWords(v, acc)), x.options === undefined ? was?.options ?? null : x.options && onlyDifferent({ ...was?.options, ...x.options }, fullOptions(acc.platform, v.kind, acc.how, null)));
    }
    refit(c, v); c.touch("videos", "posts"); return { words: v.words ?? {}, accounts: Object.fromEntries(ownWords(c, v.id)) as Record<string, OwnWords> };
  }),
};
