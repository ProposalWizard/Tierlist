/** Videos: the plan. One row per video from idea to posted. */
import { sayChange, type Changed, type Facts } from "../../shared/changes";
import { FIRST_CHOICES, KINDS, KIND_NAMES, STAGES, STAGE_NAMES, stageIndex, type ChoiceList, type Kind, type Stage } from "../../shared/lists";
import { tidyEnd } from "../../shared/page";
import type * as T from "../../shared/types";
import { action, has, needle, newId, oops, query, z, zClock, zDay, zId, zMaybe, zText, zWords, type Ctx } from "./kit";
import { postViews, versionViews, videoCards } from "./views";
import { refit } from "./words";
import { midWhen } from "../../shared/time";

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

/** A new word in a list (a new series, a new hook) is added to the list, so it can be picked next time. `own`: somebody put it on the list by hand, so it stays there when nothing uses it. */
export function useChoice(c: Ctx, kind: ChoiceList, value: string | null | undefined, own = false): string | null {
  if (!value) return null;
  const was = c.db.all<{ value: string; auto: number }>("SELECT value, auto FROM lists WHERE kind=? AND lower(value)=lower(?)", kind, value)[0];
  if (was) { if (own && was.auto) c.db.run("UPDATE lists SET auto=0 WHERE kind=? AND value=?", kind, was.value); return was.value; }
  c.db.run("INSERT INTO lists (kind,value,sort,auto) VALUES (?,?,0,?)", kind, value, own ? 0 : 1); c.touch("settings");
  return value;
}
export function setStage(c: Ctx, v: T.Video, stage: Stage, quiet = false) {
  if (v.stage === stage) return;
  c.t.videos.patch(v.id, { stage, stageAt: c.now, changedAt: c.now }); c.touch("videos");
  c.event("stage", { quiet, videoId: v.id, text: `${v.code} ${v.title}: ${STAGE_NAMES[v.stage]} to ${STAGE_NAMES[stage]}`, data: { from: v.stage, to: stage } });
}
/** Moves a video forward, never back. */
export const pushStage = (c: Ctx, v: T.Video, stage: Stage) => { if (stageIndex(stage) > stageIndex(v.stage)) setStage(c, v, stage); };

const factsOf = (v: T.Video): Required<Facts> => ({ title: v.title, who: v.who, planDate: v.planDate, planTime: v.planTime, kind: v.kind, code: v.code, hook: v.hook, series: v.series, audience: v.audience, away: !!v.archivedAt });
/**
 * Writes down who gave a video another title, day, person or format. Changes close together by the same hand are one line: what it
 * was before the first and what it is after the last. Something that was put right again leaves no line at all.
 */
function noteChange(c: Ctx, was: T.Video, quiet = false) {
  const now = factsOf(c.t.videos.get(was.id)!), w = c.who, last = c.t.events.first("videoId=? ORDER BY id DESC", was.id), same = last?.kind === "changed" && last.by === w.personId && last.via === w.via && last.label === w.label && last.at > c.now - 10 * 60_000 ? last : null;
  const from = { ...factsOf(was), ...(same?.data as unknown as Changed | undefined)?.was }, keys = new Set((Object.keys(now) as (keyof Facts)[]).filter((k) => from[k] !== now[k])); if (keys.has("planDate") || keys.has("planTime")) keys.add("planDate").add("planTime");
  const only = (f: Facts) => Object.fromEntries([...keys].map((k) => [k, f[k]])), data = { was: only(from), now: only(now) }, says = () => { const s = sayChange(data, (id) => c.name(id)); return `${label({ code: now.code, title: now.title })}: ${s.says}${s.more ? `. ${s.more.replaceAll("\n", ". ")}` : ""}`; };
  if (!same) { if (keys.size) c.event("changed", { quiet, videoId: was.id, text: says(), data }); return; }
  if (keys.size) c.db.run("UPDATE events SET at=?, text=?, data=? WHERE id=?", c.now, says(), JSON.stringify(data), same.id); else c.db.run("DELETE FROM events WHERE id=?", same.id); c.touch("events");
}

/**
 * Once a post with a time is waiting for a yes, booked or going out, the day belongs to that post. Changing only the plan
 * would look like a move while the post still goes out at its old time, so it is refused and the reason names the post.
 */
const ownsDay = (c: Ctx, videoId: string) => c.t.posts.first("videoId=? AND state IN ('draft','approved','sending') AND at IS NOT NULL ORDER BY at", videoId);
const movesDay = (c: Ctx, p: T.Post, a: { planDate?: string | null; planTime?: string | null }) => (a.planDate !== undefined && a.planDate !== c.day(p.at!)) || (a.planTime !== undefined && a.planTime !== c.clock(p.at!));
function keepDay(c: Ctx, v: T.Video, a: { planDate?: string | null; planTime?: string | null }) {
  const p = a.planDate === undefined && a.planTime === undefined ? null : ownsDay(c, v.id); if (!p || !movesDay(c, p, a)) return;
  throw oops("no", `${label(v)} has a post ${p.state === "draft" ? "waiting for a yes" : "booked"} for ${midWhen(p.at!, c.tz, c.now)}. Move that post instead.`);
}

export const card = (c: Ctx, id: string) => videoCards(c, [c.t.videos.get(id)!])[0]!;
export const label = (v: Pick<T.Video, "code" | "title">) => `${v.code} ${v.title}`;

/** A video by name, for telling a person which ones were left alone. */
interface Named { id: string; code: string; title: string }
const named = (v: T.Video): Named => ({ id: v.id, code: v.code, title: v.title });
/** The first words of a page, line after line, without the marks for headings, ticks and links. */
const firstWords = (body: string) => body.slice(0, 900).replace(/!?\[([^\]\n]*)\]\([^)\n]*\)/g, "$1").split("\n").map((l) => l.replace(/^\s*(#{1,6}|>|[-*+]( \[[ xX]\])?|\d+[.)])\s+/, "").replace(/[*_~`|]+/g, "").replace(/\s+/g, " ").trim()).filter((l) => /[\p{L}\p{N}]/u.test(l)).join(" · ").slice(0, 180);

/** One line of the notebook: a page, a script or a whiteboard. */
export interface NotebookRow {
  id: string; type: "page" | "script" | "board"; title: string; /** Its first words. */ start: string; /** How many things are on a whiteboard. */ things: number;
  video: Named | null; by: string; via: T.Via; /** Whose chat or bot wrote it: "Mikey's Claude". */ label: string | null; at: number;
}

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
      by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, changedAt: c.now, stageAt: c.now, archivedAt: null,
    });
    if (swipe) c.db.run("INSERT OR IGNORE INTO videoSwipes (videoId,swipeId,at) VALUES (?,?,?)", v.id, swipe.id, c.now);
    if (a.script?.trim()) c.t.docs.insert({ id: newId("d"), videoId: v.id, kind: "script", title: "Script", body: tidyEnd(a.script), rev: 1, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, changedBy: c.who.personId, changedVia: c.who.via, changedLabel: c.who.label, changedAt: c.now, archivedAt: null });
    c.event("video_made", { videoId: v.id, text: label(v) }); c.touch("videos", "swipes");
    return card(c, v.id);
  }),

  "video.update": action(z.object({ id: zId, ...fields, /** Only with `kind`: the number it gets in that format. Takes back a change that gave it another one. */ num: z.number().int().min(1).max(99999).optional() }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id), p: Partial<T.Video> = { changedAt: c.now }; keepDay(c, v, a); if (a.num !== undefined && !a.kind) throw oops("bad", "A video keeps its number. It can only change together with the format.");
    if (a.title !== undefined) p.title = a.title;
    if (a.kind !== undefined && a.kind !== v.kind) {
      if (c.count("SELECT count(*) n FROM published WHERE videoId=?", v.id)) throw oops("no", "This has already been posted, so its format can't change.");
      p.kind = a.kind; const want = a.num ?? v.num, clash = c.t.videos.first("kind=? AND num=?", a.kind, want), num = clash ? nextNum(c, a.kind) : want; if (num !== v.num) { p.num = num; p.code = pad(num); }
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
    c.t.videos.patch(v.id, p); c.touch("videos", "posts"); noteChange(c, v);
    if (a.title !== undefined || a.words !== undefined) refit(c, c.t.videos.get(v.id)!);
    if (a.stage && a.stage !== v.stage) setStage(c, { ...v, ...p }, a.stage);
    return card(c, v.id);
  }),

  /** Change many at once: the table's ticked rows. A video whose day belongs to a post keeps that day, and is named in `kept`. */
  "video.many": action(z.object({ ids: z.array(zId).min(1).max(200), set: z.object({ stage: zStage.optional(), who: z.string().max(60).nullable().optional(), hook: zMaybe(60).optional(), series: zMaybe(80).optional(), audience: zMaybe(60).optional(), planDate: zDay.nullable().optional(), planTime: zClock.nullable().optional() }).strict() }).strict(), {}, (c, a) => {
    const { stage, planDate, planTime, ...x } = a.set, kept: Named[] = []; let changed = 0;
    const p: Partial<T.Video> = { ...(x.who !== undefined ? { who: x.who ? c.person(x.who) : null } : {}), ...(x.hook !== undefined ? { hook: useChoice(c, "hook", x.hook) } : {}), ...(x.series !== undefined ? { series: useChoice(c, "series", x.series) } : {}), ...(x.audience !== undefined ? { audience: useChoice(c, "audience", x.audience) } : {}) };
    for (const id of new Set(a.ids)) {
      const v = c.t.videos.get(id); if (!v) continue;
      const post = planDate !== undefined || planTime !== undefined ? ownsDay(c, id) : null, stays = !!post && movesDay(c, post, a.set); if (stays) kept.push(named(v));
      if (stays && !stage && !Object.keys(p).length) continue;
      c.t.videos.patch(id, { ...p, ...(stays ? {} : { planDate, planTime }), changedAt: c.now }); changed++; noteChange(c, v, a.ids.length > 3);
      if (stage) setStage(c, v, stage, a.ids.length > 3);
    }
    c.touch("videos", "posts"); return { changed, kept };
  }),

  "video.archive": action(z.object({ id: zId }).strict(), { site: true }, (c, a) => {
    const v = findVideo(c, a.id);
    if (c.count("SELECT count(*) n FROM posts WHERE videoId=? AND state IN ('approved','sending')", v.id)) throw oops("no", "This has a post on its way. Cancel the post first.");
    c.t.videos.patch(v.id, { archivedAt: c.now }); noteChange(c, v); c.touch("videos"); return { ok: true };
  }),
  /** Puts many away, or brings them back. One with a post on its way stays where it is, and is named in `kept`. */
  "video.archiveMany": action(z.object({ ids: z.array(zId).min(1).max(200), on: z.boolean().default(true) }).strict(), { site: true }, (c, a) => {
    const changed: string[] = [], kept: Named[] = [];
    for (const id of new Set(a.ids)) {
      const v = c.t.videos.get(id); if (!v || !!v.archivedAt === a.on) continue;
      if (a.on && c.count("SELECT count(*) n FROM posts WHERE videoId=? AND state IN ('approved','sending')", id)) { kept.push(named(v)); continue; }
      c.t.videos.patch(id, { archivedAt: a.on ? c.now : null }); noteChange(c, v, a.ids.length > 3); changed.push(id);
    }
    c.touch("videos"); return { changed, kept };
  }),
  "video.restore": action(z.object({ id: zId }).strict(), {}, (c, a) => { const v = findVideo(c, a.id); c.t.videos.patch(v.id, { archivedAt: null }); noteChange(c, v); c.touch("videos"); return card(c, v.id); }),

  "video.example": action(z.object({ id: zId, swipeId: zId, on: z.boolean() }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id); if (!c.t.swipes.get(a.swipeId)) throw oops("gone", "That example is gone.");
    if (a.on) c.db.run("INSERT OR IGNORE INTO videoSwipes (videoId,swipeId,at) VALUES (?,?,?)", v.id, a.swipeId, c.now); else c.db.run("DELETE FROM videoSwipes WHERE videoId=? AND swipeId=?", v.id, a.swipeId);
    c.touch("videos", "swipes"); return { ok: true };
  }),

  "videos.list": query(["videos", "files", "notes", "posts", "results", "numbers"], z.object({ archived: z.boolean().optional(), kind: zKind.optional(), stage: zStage.optional(), who: z.string().max(60).optional(), q: z.string().max(200).optional(), from: zDay.optional(), to: zDay.optional(), limit: z.number().int().min(1).max(2000).optional() }).strict(), (c, a) => {
    const w: string[] = [a.archived ? "archivedAt IS NOT NULL" : "archivedAt IS NULL"], v: (string | number)[] = [];
    if (a.kind) { w.push("kind=?"); v.push(a.kind); }
    if (a.stage) { w.push("stage=?"); v.push(a.stage); }
    if (a.who) { w.push("who=?"); v.push(c.person(a.who)); }
    if (a.from) { w.push("planDate>=?"); v.push(a.from); }
    if (a.to) { w.push("planDate<=?"); v.push(a.to); }
    if (a.q?.trim()) { const q = needle(a.q); w.push(`(${has("title", "code", "note", "series")} OR id IN (SELECT videoId FROM docs WHERE ${has("body")} AND videoId IS NOT NULL))`); v.push(q, q, q, q, q); }
    return videoCards(c, c.t.videos.where(`${w.join(" AND ")} ORDER BY changedAt DESC LIMIT ${a.limit ?? 2000}`, ...v));
  }),

  /** Which videos have these words in their script or pages. The plan finds titles by itself, as you type; this adds the rest. */
  "scripts.find": query(["docs"], z.object({ q: z.string().trim().min(1).max(200) }).strict(), (c, a) => c.db.all<{ videoId: string }>(`SELECT DISTINCT videoId FROM docs WHERE videoId IS NOT NULL AND archivedAt IS NULL AND ${has("body")}`, needle(a.q)).map((r) => r.videoId)),

  /** Pages and whiteboards in one list, last changed first. `inside`: also the ones that belong to a video. */
  /**
   * The notebook: pages and whiteboards that belong to no video, the last changed first. `inside` adds the ones that do, `archived` shows what was put away instead.
   * `inside` and `gone` in the answer say how many more there are to look at that way.
   */
  "notebook.list": query(["docs", "boards", "videos"], z.object({ q: zMaybe(200).optional(), inside: z.boolean().optional(), archived: z.boolean().optional() }).strict(), (c, a) => {
    const q = a.q ? needle(a.q) : null, not = a.archived ? "NOT " : "", kept = "(t.kind='page' OR length(trim(t.body))>0)";
    const own = `t.archivedAt IS ${not}NULL AND ${a.inside ? "(t.videoId IS NULL OR v.archivedAt IS NULL)" : "t.videoId IS NULL"}`;
    type Raw = { id: string; title: string; at: number; by: string; label: string | null; videoId: string | null; code: string | null; vtitle: string | null };
    const row = (r: Raw, x: Pick<NotebookRow, "type" | "start" | "things" | "via">): NotebookRow => ({ id: r.id, title: r.title, ...x, video: r.videoId ? { id: r.videoId, code: r.code ?? "", title: r.vtitle ?? "" } : null, by: r.by, label: r.label, at: r.at });
    const docs = c.db.all<Raw & { kind: "page" | "script"; body: string; via: T.Via }>(`SELECT t.id, t.kind, t.title, substr(t.body,1,900) body, t.changedBy "by", t.changedVia via, t.changedLabel label, t.changedAt at, t.videoId, v.code, v.title vtitle FROM docs t LEFT JOIN videos v ON v.id=t.videoId WHERE ${own} AND ${kept}${q ? ` AND ${has("t.title", "t.body", "v.title")}` : ""} ORDER BY t.changedAt DESC LIMIT 400`, ...(q ? [q, q, q] : [])).map((r) => row(r, { type: r.kind, start: firstWords(r.body), things: 0, via: r.via }));
    // Every thing on these whiteboards is read once: how many there are, their words in reading order, and who changed one last.
    const things = `SELECT boardId, sum(gone IS NULL) things, max(changedAt) last, "by", group_concat(w, ' · ') words FROM (SELECT i.boardId, i.goneAt gone, i.changedAt, i.by, CASE WHEN i.goneAt IS NULL AND i.kind<>'arrow' THEN substr(coalesce(nullif(trim(json_extract(i.data,'$.text')),''), nullif(trim(json_extract(i.data,'$.title')),'')),1,400) END w FROM boardItems i JOIN boards t ON t.id=i.boardId LEFT JOIN videos v ON v.id=t.videoId WHERE ${own} ORDER BY i.boardId, round(i.y/120), i.x) GROUP BY boardId`;
    const boards = c.db.all<Raw & { things: number; words: string | null }>(`SELECT t.id, t.title, t.changedAt at, coalesce(n."by", t.by) "by", NULL label, t.videoId, v.code, v.title vtitle, coalesce(n.things,0) things, n.words FROM boards t LEFT JOIN videos v ON v.id=t.videoId LEFT JOIN (${things}) n ON n.boardId=t.id WHERE ${own}${q ? ` AND ${has("t.title", "n.words", "v.title")}` : ""} ORDER BY t.changedAt DESC LIMIT 400`, ...(q ? [q, q, q] : [])).map((r) => row(r, { type: "board", start: (r.words ?? "").replace(/\s+/g, " ").trim().slice(0, 180), things: r.things, via: "site" }));
    const both = (d: string, b: string) => c.count(`SELECT (SELECT count(*) FROM docs t LEFT JOIN videos v ON v.id=t.videoId WHERE ${d}) + (SELECT count(*) FROM boards t LEFT JOIN videos v ON v.id=t.videoId WHERE ${b}) n`), used = "t.archivedAt IS NULL AND t.videoId IS NOT NULL AND v.archivedAt IS NULL", gone = "t.archivedAt IS NOT NULL AND t.videoId IS NULL";
    return { rows: [...docs, ...boards].sort((x, y) => y.at - x.at), inside: both(`${used} AND ${kept}`, used), gone: both(gone, gone) };
  }),

  "video.get": query(["videos", "files", "notes", "posts", "docs", "boards", "swipes", "results", "numbers", "events"], z.object({ id: zId }).strict(), (c, a) => {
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
