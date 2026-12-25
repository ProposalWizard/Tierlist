/** Joined-up rows for the screens and the chats: a video with its picture, versions with links, posts with their accounts. */
import { checkTarget, type Problem } from "../../shared/checks";
import type * as T from "../../shared/types";
import { midWhen, niceDay } from "../../shared/time";
import { sentText } from "../../shared/words";
import type { Ctx } from "./kit";
import { markOf, printOf } from "./print";

const marks = (n: number) => Array(n).fill("?").join(",");
/** Runs a query over many ids, 80 at a time (the database takes 100 values at once). */
export function each<R>(c: Ctx, ids: string[], sql: (list: string) => string): R[] {
  const out: R[] = [];
  for (let i = 0; i < ids.length; i += 80) { const part = ids.slice(i, i + 80); out.push(...c.db.all<R>(sql(marks(part.length)), ...part)); }
  return out;
}
export const urlOf = (c: Ctx, f: T.FileRow | null | undefined, download = false): string | null => (f && f.state === "ready" ? c.out.link(f, { download }) : null);

/**
 * What people and chats say they are doing right now ("making the images, posting tonight"), the newest line for each video. A line like that goes stale fast:
 * it ends when a post of the video is made, gets its yes or goes out, when a new version comes in, and after a day in any case.
 */
export function doingNow(c: Ctx): Map<string, T.Doing> {
  const m = new Map<string, T.Doing>();
  for (const e of c.t.events.where("at>? AND kind IN ('working','version_added','post_draft','post_approved','post_out','hand_done') AND videoId IS NOT NULL ORDER BY id", c.now - 86_400_000)) {
    const text = e.kind === "working" ? e.data?.text : null; if (typeof text === "string" && text) m.set(e.videoId!, { text, by: e.by, via: e.via, label: e.label, at: e.at }); else m.delete(e.videoId!);
  }
  return m;
}
export function videoCards(c: Ctx, vs: T.Video[]): T.VideoCard[] {
  if (!vs.length) return [];
  const ids = vs.map((v) => v.id);
  const vers = new Map(each<T.Version & { files: unknown }>(c, vs.flatMap((v) => [v.latestVersionId, v.approvedVersionId]).filter((x): x is string => !!x).filter((x, i, a) => a.indexOf(x) === i), (l) => `SELECT * FROM versions WHERE id IN (${l})`).map((r) => [r.id, c.t.versions.read(r as never)]));
  const count = (sql: (l: string) => string) => new Map(each<{ k: string; n: number }>(c, ids, sql).map((r) => [r.k, r.n]));
  const nVer = count((l) => `SELECT videoId k, count(*) n FROM versions WHERE videoId IN (${l}) GROUP BY videoId`);
  const open = count((l) => `SELECT videoId k, count(*) n FROM notes WHERE videoId IN (${l}) AND doneAt IS NULL AND parentId IS NULL GROUP BY videoId`);
  const script = count((l) => `SELECT videoId k, count(*) n FROM docs WHERE videoId IN (${l}) AND kind='script' AND archivedAt IS NULL AND length(trim(body))>0 GROUP BY videoId`);
  const ex = count((l) => `SELECT videoId k, count(*) n FROM videoSwipes WHERE videoId IN (${l}) GROUP BY videoId`);
  // With no picture of its own, a video that is out shows the one its newest post has: the day in front puts the newest first.
  const pub = new Map(each<{ k: string; n: number; v: number | null; last: number; pic: string | null }>(c, ids, (l) => `SELECT videoId k, count(*) n, sum(views) v, max(at) last, substr(max(printf('%015d', at) || thumb), 16) pic FROM published WHERE videoId IN (${l}) AND goneAt IS NULL GROUP BY videoId`).map((r) => [r.k, r]));
  const posts = new Map<string, { id: string; state: T.Post["state"]; at: number | null }>();
  for (const p of each<{ id: string; videoId: string; state: T.Post["state"]; at: number | null }>(c, ids, (l) => `SELECT id, videoId, state, at FROM posts WHERE videoId IN (${l}) AND state<>'cancelled' ORDER BY coalesce(at, 0)`)) {
    const was = posts.get(p.videoId), live = (s: string) => s === "draft" || s === "approved" || s === "sending" || s === "failed" || s === "part";
    if (!was || !live(was.state) || (live(p.state) && (p.at ?? 0) < (was.at ?? Infinity))) posts.set(p.videoId, p);
  }
  const doing = doingNow(c), pics = c.t.files.many([...vs.map((v) => v.coverId), ...[...vers.values()].flatMap((v) => [v.posterId, v.files[0]])]);
  return vs.map((v) => {
    const l = v.latestVersionId ? vers.get(v.latestVersionId) : null, a = v.approvedVersionId ? vers.get(v.approvedVersionId) : null, p = posts.get(v.id), out = pub.get(v.id);
    return {
      ...v, poster: urlOf(c, pics.get(v.coverId ?? "")) ?? posterOf(c, l ?? null, pics) ?? out?.pic ?? null,
      latest: l ? { id: l.id, n: l.n, at: l.at, by: l.by, approved: !!l.approvedAt, seconds: l.seconds } : null, approved: a ? { id: a.id, n: a.n } : null,
      versions: nVer.get(v.id) ?? 0, openNotes: open.get(v.id) ?? 0, hasScript: (script.get(v.id) ?? 0) > 0, examples: ex.get(v.id) ?? 0,
      nextPostAt: p?.at ?? null, postState: p?.state ?? null, postId: p?.id ?? null, views: out?.v ?? null, out: out?.n ?? 0, outAt: out?.last ?? null, working: doing.get(v.id) ?? null,
    };
  });
}
export function posterOf(c: Ctx, v: T.Version | null | undefined, pics: Map<string, T.FileRow>): string | null {
  if (!v) return null;
  const p = pics.get(v.posterId ?? ""); if (p) return urlOf(c, p);
  const f = pics.get(v.files[0] ?? ""); return f?.kind === "image" ? urlOf(c, f) : null;
}

export function versionViews(c: Ctx, versions: T.Version[]): T.VersionView[] {
  const files = c.t.files.many(versions.flatMap((v) => [v.posterId, v.sheetId, ...v.files])), videos = c.t.videos.many(versions.map((v) => v.videoId));
  const as = (v: T.Version, f: T.FileRow) => { const x = videos.get(v.videoId); return x ? fileName(x, v.n, extOf(f.name, f.type), v.files.length > 1 ? v.files.indexOf(f.id) + 1 : undefined) : undefined; };
  const open = new Map(each<{ k: string; n: number }>(c, versions.map((v) => v.id), (l) => `SELECT versionId k, count(*) n FROM notes WHERE versionId IN (${l}) AND doneAt IS NULL AND parentId IS NULL GROUP BY versionId`).map((r) => [r.k, r.n]));
  return versions.map((v) => ({
    ...v, approved: !!v.approvedAt, openNotes: open.get(v.id) ?? 0, poster: posterOf(c, v, files), sheet: urlOf(c, files.get(v.sheetId ?? "")),
    urls: v.files.map((id) => files.get(id)).filter((f): f is T.FileRow => !!f && f.state === "ready").map((f) => ({ id: f.id, url: c.out.link(f), type: f.type, name: f.name, bytes: f.bytes, download: c.out.link(f, { download: true, as: as(v, f) }) })),
  }));
}

/** "076 - Spurs 2019 Where Are They Now - v3.mp4": the team's own naming rule. */
export function fileName(v: Pick<T.Video, "code" | "title">, n: number, ext: string, part?: number): string {
  const safe = v.title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "").replace(/\s+/g, " ").trim().slice(0, 90);
  return `${v.code} - ${safe} - v${n}${part ? ` (${part})` : ""}.${ext}`;
}
export const extOf = (name: string, type: string) => (/\.([a-z0-9]{2,5})$/i.exec(name)?.[1] ?? type.split("/")[1]?.replace("quicktime", "mov").replace("jpeg", "jpg") ?? "bin").toLowerCase();

/** A cancelled post can outlive its version. Then it is still a post that people can look at. */
const REMOVED = { n: 0, files: [] as string[], posterId: null, sheetId: null, seconds: null, width: null, height: null, approvedAt: null } as unknown as T.Version;
/** For lists of what is waiting: a post whose video was put away waits for nobody, until the video is brought back. */
export const SHOWN = "NOT EXISTS (SELECT 1 FROM videos WHERE videos.id=posts.videoId AND videos.archivedAt IS NOT NULL)";
/** Not out, and it could still send another version. */
const waits = (p: Pick<T.Post, "state">) => p.state === "draft" || p.state === "approved" || p.state === "failed";
export function postViews(c: Ctx, posts: T.Post[]): T.PostView[] {
  if (!posts.length) return [];
  const ids = posts.map((p) => p.id);
  const targets = each<T.Target>(c, ids, (l) => `SELECT * FROM targets WHERE postId IN (${l}) ORDER BY rowid`).map((r) => c.t.targets.read(r as never));
  const videos = c.t.videos.many(posts.map((p) => p.videoId)), used = new Set(posts.map((p) => p.versionId)), versions = c.t.versions.many([...used, ...posts.map((p) => (waits(p) ? videos.get(p.videoId)!.latestVersionId : null))]), accounts = c.t.accounts.many(targets.map((t) => t.accountId));
  const files = c.t.files.many([...[...versions.values()].filter((v) => used.has(v.id)).flatMap((v) => [v.posterId, ...v.files]), ...[...videos.values()].map((v) => v.coverId)]);
  return posts.map((p) => {
    const v = videos.get(p.videoId)!, ver = versions.get(p.versionId) ?? { ...REMOVED, id: p.versionId, videoId: p.videoId }, vf = ver.files.map((id) => files.get(id)).filter((f): f is T.FileRow => !!f && f.state === "ready");
    const facts = vf.map((f) => ({ bytes: f.bytes, seconds: f.seconds ?? ver.seconds, width: f.width ?? ver.width, height: f.height ?? ver.height, type: f.type }));
    const live = p.state === "draft" || p.state === "approved" || p.state === "failed" || p.state === "part";
    const tv: T.TargetView[] = targets.filter((t) => t.postId === p.id).map((t) => {
      const a = accounts.get(t.accountId)!;
      return { ...t, step: null, account: { id: a.id, name: a.name, platform: a.platform, how: a.how, handle: a.handle, state: a.state, url: a.url }, text: sentText(a.platform, p.kind, t.words),
        problems: !live || t.state === "done" || t.state === "cancelled" ? [] : a.archivedAt ? [{ level: "stop" as const, where: "account" as const, text: `${a.name} was put away. Bring it back on Accounts, or take it out.`, accountId: a.id }] : checkTarget({ platform: a.platform, name: a.name, kind: p.kind, how: a.how, connected: a.state === "ok" || a.how === "hand" || a.how === "practice", words: t.words, files: facts }).map((x) => ({ ...x, accountId: a.id })) };
    });
    const missed = p.state === "draft" && p.at != null && p.at < c.now, last = waits(p) && !tv.some((t) => t.state === "done") ? versions.get(v.latestVersionId ?? "") : undefined, newer: T.NewerVersion | null = last && last.n > ver.n ? { id: last.id, n: last.n, approved: !!last.approvedAt, takes: p.state === "draft" && !p.pinned, by: last.by, via: last.via, label: last.label, at: last.at, note: last.note } : null;
    const print = printOf(p, targets.filter((t) => t.postId === p.id), v.coverId);
    return { ...p, approvedPrint: null, again: null, print: markOf(print), yesGone: !!p.approvedPrint && p.approvedPrint !== print, targets: tv, missed, problems: postProblems(c, p, v, ver, vf, tv, missed),
      video: { id: v.id, code: v.code, title: v.title, kind: v.kind, poster: urlOf(c, files.get(v.coverId ?? "")) ?? posterOf(c, ver, files), coverId: v.coverId, who: v.who }, version: { id: ver.id, n: ver.n, approved: !!ver.approvedAt }, newer,
      files: vf.map((f, i) => { const name = fileName(v, ver.n, extOf(f.name, f.type), vf.length > 1 ? i + 1 : undefined); return { name, type: f.type, url: c.out.link(f), download: c.out.link(f, { download: true, as: name }) }; }) };
  });
}
/** Where a post's video is out. A handful of rows, so it is asked once for the post and not once for each of its accounts: left to choose, SQLite goes through everything the account ever posted. */
const outOf = (c: Ctx, p: T.Post) => c.t.published.where("videoId=? AND goneAt IS NULL ORDER BY at DESC", p.videoId);
type Other = Pick<T.Target, "postId" | "accountId" | "state" | "error"> & { /** Something of it was on the platform when the hub last looked. */ left: number; post: T.Post["state"]; at: number };
/** On its way to that account. Also when its yes went away the second it was sent: then it may be there already. */
export const goingThere = (x: Other) => x.state === "sending" || x.state === "checking" || ((x.post === "approved" || x.post === "sending") && !["done", "failed", "cancelled"].includes(x.state));
/** Nobody knows whether it is there: the last try never got an answer, or it could not be taken back. Every sentence about that, from the engine, a platform file or ./copies.ts, says to look on the account. */
export const maybeThere = (x: Other) => /ook on /i.test(x.error ?? "") && (x.state === "failed" || (x.state !== "done" && x.left > 0));
/** So many other posts are remembered for one account, the newest. About one that is left out the hub asks again, or it stops there and says so: that is the safe side. */
export const MOST = 20;
/**
 * What somebody was asked about when they said "post it again", by account. For a post that got its yes before this was written down (null) that is what was
 * there by then, and the other posts that had their yes by then or were a second time themselves. What came later nobody was asked about, so that does stop it.
 */
export function askedAbout(c: Ctx, p: T.Post): NonNullable<T.Post["again"]> {
  const at = p.approvedAt; if (p.again || !p.repeatOk || at == null) return p.again ?? {};
  const posts = c.db.all<{ id: string }>("SELECT id FROM posts WHERE videoId=? AND id<>? AND (approvedAt<=? OR repeatOk=1) ORDER BY madeAt DESC LIMIT ?", p.videoId, p.id, at, MOST).map((x) => x.id);
  return Object.fromEntries(c.t.targets.where("postId=?", p.id).map((t) => [t.accountId, { at, posts }]));
}
/** The same, with what the video's other posts are doing on every account. */
export const elsewhere = (c: Ctx, p: T.Post) => ({ asked: askedAbout(c, p), out: outOf(c, p), others: c.db.all<Other>("SELECT t.postId, t.accountId, t.state, t.error, t.step IS NOT NULL \"left\", p.state post, p.at FROM posts p CROSS JOIN targets t ON t.postId=p.id WHERE p.videoId=? AND p.id<>?", p.videoId, p.id) });
/** Is this video on that account already, without this post, and was nobody asked about that? As a sentence. */
export function outThere(c: Ctx, p: T.Post, t: Pick<T.Target, "id" | "accountId">, name: string, e: { out: T.Published[]; asked: ReturnType<typeof askedAbout> } = { out: outOf(c, p), asked: askedAbout(c, p) }): string | null {
  const ok = e.asked[t.accountId], fine = (x: T.Published) => !!ok && (x.at <= ok.at || ok.posts.includes(c.t.targets.get(x.targetId ?? "")?.postId ?? "")), was = e.out.find((x) => x.accountId === t.accountId && x.targetId !== t.id && !fine(x)); return was ? `This video already went to ${name} on ${niceDay(c.day(was.at), c.today)}.` : null;
}
/** The same, or on its way there with another post, or nobody knows. */
export function there(c: Ctx, p: T.Post, t: Pick<T.Target, "id" | "accountId">, name: string, e: ReturnType<typeof elsewhere>): string | null {
  const was = outThere(c, p, t, name, e); if (was) return was; const there = e.others.filter((x) => x.accountId === t.accountId && !e.asked[t.accountId]?.posts.includes(x.postId));
  if (there.some(maybeThere)) return `The last try to put this on ${name} may have gone out anyway, so look there first.`;
  const next = there.find(goingThere);
  return next ? `This video is already set to go to ${name}, ${midWhen(next.at, c.tz, c.now)}.` : null;
}
function postProblems(c: Ctx, p: T.Post, v: T.Video, ver: T.Version, files: T.FileRow[], ts: T.TargetView[], missed: boolean): Problem[] {
  if (p.state !== "draft" && p.state !== "approved") return [];
  const out: Problem[] = [];
  if (v.archivedAt) out.push({ level: "stop", where: "video", text: "This video was put away. Bring it back first." });
  if (!files.length) out.push({ level: "stop", where: "video", text: "The file for this version is missing. Upload it again." });
  if (!ver.approvedAt) out.push({ level: "warn", where: "yes", text: `Version ${ver.n} hasn't been approved yet. Saying yes to this post approves it too.` });
  if (missed) out.push({ level: "stop", where: "time", text: "The time has gone by. Pick a new one." });
  if (!ts.some((t) => t.state !== "cancelled")) out.push({ level: "stop", where: "account", text: "Pick at least one account." });
  // A chat can ask for "post it again" too, so whoever says yes still sees that it is a second time. After the yes only what nobody was asked about is left.
  const said = p.repeatOk && p.state === "draft", level = said ? "warn" as const : "stop" as const, end = said ? "This puts it there once more." : 'Tick "post it again" if you mean to.';
  const left = ts.filter((t) => t.state !== "done" && t.state !== "cancelled"), e = left.length ? elsewhere(c, p) : null; if (e) for (const t of left) {
    const why = there(c, p, t, t.account.name, e); if (why) out.push({ level, where: "account", accountId: t.accountId, text: `${why} ${end}` });
  }
  return out;
}
