/** Videos: the plan. One row per video from idea to posted. */
import { FIRST_CHOICES, KINDS, KIND_NAMES, STAGES, STAGE_NAMES, stageIndex, type ChoiceList, type Kind, type Stage } from "../../shared/lists";
import type * as T from "../../shared/types";
import { action, has, needle, newId, oops, query, z, zClock, zDay, zId, zMaybe, zText, zWords, type Ctx } from "./kit";
import { postViews, versionViews, videoCards } from "./views";
import { refit } from "./words";

export const zKind = z.enum(KINDS), zStage = z.enum(STAGES);
const pad = (n: number) => String(n).padStart(3, "0");

/** Finds a video by id, by code ("076"), or by "long 14". Says so when a code fits two. */
export function findVideo(c: Ctx, x: string): T.Video {
  const byId = c.t.videos.get(x.trim()); if (byId) return byId;
  const m = /^(short|long|static)?\s*#?0*(\d{1,5})$/i.exec(x.trim());
  if (m) {
    const all = m[1] ? c.t.videos.where("num=? AND kind=?", Number(m[2]), m[1].toLowerCase()) : c.t.videos.where("num=?", Number(m[2]));
    if (all.length === 1) return all[0]!;
    if (all.length > 1) throw oops("bad", `There are ${all.length} videos numbered ${pad(Number(m[2]))}: ${all.map((v) => `${KIND_NAMES[v.kind].toLowerCase()} "${v.title}"`).join(" and ")}. Say which, for example "${all[0]!.kind} ${Number(m[2])}".`);
  }
  const like = c.t.videos.where("lower(title)=lower(?) AND archivedAt IS NULL", x.trim()); if (like.length === 1) return like[0]!;
  throw oops("gone", `There is no video called "${x}".`);
}
export const nextNum = (c: Ctx, kind: Kind) => c.count("SELECT coalesce(max(num),0)+1 n FROM videos WHERE kind=?", kind);

/** A new word in a list (a new series, a new hook) is added to the list, so it can be picked next time. */
export function useChoice(c: Ctx, kind: ChoiceList, value: string | null | undefined): string | null {
  if (!value) return null;
  const was = c.db.all<{ value: string }>("SELECT value FROM lists WHERE kind=? AND lower(value)=lower(?)", kind, value)[0];
  if (was) return was.value;
  c.db.run("INSERT INTO lists (kind,value,sort) VALUES (?,?,0)", kind, value); c.touch("settings");
  return value;
}
export function setStage(c: Ctx, v: T.Video, stage: Stage, quiet = false) {
  if (v.stage === stage) return;
  c.t.videos.patch(v.id, { stage, stageAt: c.now, changedAt: c.now }); c.touch("videos");
  if (!quiet) c.event("stage", { videoId: v.id, text: `${v.code} ${v.title}: ${STAGE_NAMES[v.stage]} to ${STAGE_NAMES[stage]}`, data: { from: v.stage, to: stage } });
}
/** Moves a video forward, never back. */
export const pushStage = (c: Ctx, v: T.Video, stage: Stage) => { if (stageIndex(stage) > stageIndex(v.stage)) setStage(c, v, stage); };

export const card = (c: Ctx, id: string) => videoCards(c, [c.t.videos.get(id)!])[0]!;
export const label = (v: Pick<T.Video, "code" | "title">) => `${v.code} ${v.title}`;

const fields = {
  title: zText(200).optional(), kind: zKind.optional(), stage: zStage.optional(), who: z.string().max(60).nullable().optional(),
  hook: zMaybe(60).optional(), series: zMaybe(80).optional(), audience: zMaybe(60).optional(), note: zMaybe(1000).optional(),
  planDate: zDay.nullable().optional(), planTime: zClock.nullable().optional(), planAccounts: z.array(zId).max(40).nullable().optional(), words: zWords.nullable().optional(),
};

export const videoRules = {
  "video.create": action(z.object({ ...fields, title: zText(200), num: z.number().int().min(1).max(99999).optional(), swipeId: zId.optional(), script: z.string().max(100_000).optional() }).strict(), {}, (c, a) => {
    const kind = a.kind ?? "short", num = a.num ?? nextNum(c, kind);
    const taken = a.num ? c.t.videos.first("kind=? AND num=?", kind, num) : null;
    if (taken) throw oops("clash", `${pad(num)} is already "${taken.title}".`);
    const swipe = a.swipeId ? c.t.swipes.get(a.swipeId) : null;
    const v = c.t.videos.insert({
      id: newId("v"), kind, num, code: pad(num), title: a.title, stage: a.stage ?? (a.script?.trim() ? "script" : "idea"), who: a.who ? c.person(a.who) : a.who === null ? null : (c.t.people.get(c.who.personId)?.id ?? null),
      hook: useChoice(c, "hook", a.hook ?? swipe?.hook), series: useChoice(c, "series", a.series), audience: useChoice(c, "audience", a.audience), note: a.note ?? null,
      planDate: a.planDate ?? null, planTime: a.planTime ?? null, planAccounts: a.planAccounts ?? null, words: a.words ?? null, approvedVersionId: null, latestVersionId: null, coverId: null, swipeId: swipe?.id ?? null,
      by: c.who.personId, via: c.who.via, at: c.now, changedAt: c.now, stageAt: c.now, archivedAt: null,
    });
    if (swipe) c.db.run("INSERT OR IGNORE INTO videoSwipes (videoId,swipeId,at) VALUES (?,?,?)", v.id, swipe.id, c.now);
    if (a.script?.trim()) c.t.docs.insert({ id: newId("d"), videoId: v.id, kind: "script", title: "Script", body: a.script, rev: 1, by: c.who.personId, via: c.who.via, at: c.now, changedBy: c.who.personId, changedVia: c.who.via, changedAt: c.now, archivedAt: null });
    c.event("video_made", { videoId: v.id, text: label(v) }); c.touch("videos", "swipes");
    return card(c, v.id);
  }),

  "video.update": action(z.object({ id: zId, ...fields }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id), p: Partial<T.Video> = { changedAt: c.now };
    if (a.title !== undefined) p.title = a.title;
    if (a.kind !== undefined && a.kind !== v.kind) {
      if (c.count("SELECT count(*) n FROM published WHERE videoId=?", v.id)) throw oops("no", "This has already been posted, so its format can't change.");
      p.kind = a.kind; const clash = c.t.videos.first("kind=? AND num=?", a.kind, v.num); if (clash) { p.num = nextNum(c, a.kind); p.code = pad(p.num); }
    }
    if (a.who !== undefined) p.who = a.who ? c.person(a.who) : null;
    if (a.hook !== undefined) p.hook = useChoice(c, "hook", a.hook);
    if (a.series !== undefined) p.series = useChoice(c, "series", a.series);
    if (a.audience !== undefined) p.audience = useChoice(c, "audience", a.audience);
    if (a.note !== undefined) p.note = a.note;
    if (a.planDate !== undefined) p.planDate = a.planDate;
    if (a.planTime !== undefined) p.planTime = a.planTime;
    if (a.planAccounts !== undefined) p.planAccounts = a.planAccounts;
    if (a.words !== undefined) p.words = a.words;
    c.t.videos.patch(v.id, p); c.touch("videos", "posts");
    if (a.title !== undefined || a.words !== undefined) refit(c, c.t.videos.get(v.id)!);
    if (a.stage && a.stage !== v.stage) setStage(c, { ...v, ...p }, a.stage);
    return card(c, v.id);
  }),

  /** Change many at once: the table's ticked rows. */
  "video.many": action(z.object({ ids: z.array(zId).min(1).max(200), set: z.object({ stage: zStage.optional(), who: z.string().max(60).nullable().optional(), hook: zMaybe(60).optional(), series: zMaybe(80).optional(), audience: zMaybe(60).optional(), planDate: zDay.nullable().optional() }).strict() }).strict(), {}, (c, a) => {
    for (const id of a.ids) {
      const v = c.t.videos.get(id); if (!v) continue;
      const { stage, who, ...rest } = a.set;
      c.t.videos.patch(id, { ...rest, ...(rest.hook !== undefined ? { hook: useChoice(c, "hook", rest.hook) } : {}), ...(rest.series !== undefined ? { series: useChoice(c, "series", rest.series) } : {}), ...(who !== undefined ? { who: who ? c.person(who) : null } : {}), changedAt: c.now });
      if (stage) setStage(c, v, stage, a.ids.length > 3);
    }
    c.touch("videos"); return { changed: a.ids.length };
  }),

  "video.archive": action(z.object({ id: zId }).strict(), { site: true }, (c, a) => {
    const v = findVideo(c, a.id);
    if (c.count("SELECT count(*) n FROM posts WHERE videoId=? AND state IN ('approved','sending')", v.id)) throw oops("no", "This has a post on its way. Cancel the post first.");
    c.t.videos.patch(v.id, { archivedAt: c.now }); c.touch("videos"); return { ok: true };
  }),
  "video.restore": action(z.object({ id: zId }).strict(), {}, (c, a) => { const v = findVideo(c, a.id); c.t.videos.patch(v.id, { archivedAt: null }); c.touch("videos"); return card(c, v.id); }),

  "video.example": action(z.object({ id: zId, swipeId: zId, on: z.boolean() }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id); if (!c.t.swipes.get(a.swipeId)) throw oops("gone", "That example is gone.");
    if (a.on) c.db.run("INSERT OR IGNORE INTO videoSwipes (videoId,swipeId,at) VALUES (?,?,?)", v.id, a.swipeId, c.now); else c.db.run("DELETE FROM videoSwipes WHERE videoId=? AND swipeId=?", v.id, a.swipeId);
    c.touch("videos", "swipes"); return { ok: true };
  }),

  "videos.list": query(["videos", "files", "notes", "posts", "results"], z.object({ archived: z.boolean().optional(), kind: zKind.optional(), stage: zStage.optional(), who: z.string().max(60).optional(), q: z.string().max(200).optional(), from: zDay.optional(), to: zDay.optional(), limit: z.number().int().min(1).max(2000).optional() }).strict(), (c, a) => {
    const w: string[] = [a.archived ? "archivedAt IS NOT NULL" : "archivedAt IS NULL"], v: (string | number)[] = [];
    if (a.kind) { w.push("kind=?"); v.push(a.kind); }
    if (a.stage) { w.push("stage=?"); v.push(a.stage); }
    if (a.who) { w.push("who=?"); v.push(c.person(a.who)); }
    if (a.from) { w.push("planDate>=?"); v.push(a.from); }
    if (a.to) { w.push("planDate<=?"); v.push(a.to); }
    if (a.q?.trim()) { const q = needle(a.q); w.push(`(${has("title", "code", "note", "series")} OR id IN (SELECT videoId FROM docs WHERE ${has("body")} AND videoId IS NOT NULL))`); v.push(q, q, q, q, q); }
    return videoCards(c, c.t.videos.where(`${w.join(" AND ")} ORDER BY changedAt DESC LIMIT ${a.limit ?? 2000}`, ...v));
  }),

  "video.get": query(["videos", "files", "notes", "posts", "docs", "boards", "swipes", "results", "events"], z.object({ id: zId }).strict(), (c, a) => {
    const v = findVideo(c, a.id);
    return {
      video: card(c, v.id), versions: versionViews(c, c.t.versions.where("videoId=? ORDER BY n DESC", v.id)),
      docs: c.db.all<Pick<T.Doc, "id" | "kind" | "title" | "rev" | "changedAt" | "changedBy" | "changedVia">>("SELECT id,kind,title,rev,changedAt,changedBy,changedVia FROM docs WHERE videoId=? AND archivedAt IS NULL ORDER BY kind DESC, at", v.id),
      boards: c.t.boards.where("videoId=? AND archivedAt IS NULL ORDER BY at", v.id),
      examples: c.db.all<{ swipeId: string }>("SELECT swipeId FROM videoSwipes WHERE videoId=? ORDER BY at", v.id).map((r) => r.swipeId),
      posts: postViews(c, c.t.posts.where("videoId=? ORDER BY coalesce(at, madeAt) DESC", v.id)),
      published: c.t.published.where("videoId=? AND goneAt IS NULL ORDER BY at DESC", v.id),
      events: c.t.events.where("videoId=? ORDER BY id DESC LIMIT 40", v.id),
    };
  }),
};

export function firstLists(c: Ctx) { for (const k of Object.keys(FIRST_CHOICES) as ChoiceList[]) FIRST_CHOICES[k].forEach((v, i) => c.db.run("INSERT OR IGNORE INTO lists (kind,value,sort) VALUES (?,?,?)", k, v, i)); }
