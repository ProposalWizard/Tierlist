/** Videos: the plan. One row per video from idea to posted. */
import { sayChange, type Changed, type Facts } from "../../shared/changes";
import { FIRST_CHOICES, KINDS, KIND_NAMES, STAGES, STAGE_NAMES, stageIndex, type ChoiceList, type Kind, type Stage } from "../../shared/lists";
import { tidyEnd } from "../../shared/page";
import type * as T from "../../shared/types";
import { action, has, needle, newId, oops, query, z, zClock, zDay, zId, zMaybe, zText, zWords, type Ctx } from "./kit";
import { allCards, videoCards } from "./cards";
import { postViews, versionViews } from "./views";
import { refit } from "./words";
import { midWhen } from "../../shared/time";

export const zKind = z.enum(KINDS), zStage = z.enum(STAGES);
const pad = (n: number) => String(n).padStart(3, "0");

/** Finds a video by id, by code ("076"), or by "long 14". Says so when a code fits two. */
export function findVideo(c: Ctx, x: string): T.Video {
  const byId = c.t.videos.get(x.trim()); if (byId) return byId;
  const m = /^(short|long|static)?\s*#?0*(\d{1,5})$/i.exec(x.trim());
  if (m) {
    const all = m[1] ? c.t.videos.where("num=? AND kind=?", Number(m[2]), m[1].toLowerCase()) : c.t.videos.where("num=? AND kind IN ('short','long','static')", Number(m[2]));
    if (all.length === 1) return all[0]!;
    if (all.length > 1) throw oops("bad", `There are ${all.length} videos numbered ${pad(Number(m[2]))}: ${all.map((v) => `${KIND_NAMES[v.kind].toLowerCase()} "${v.title}"`).join(" and ")}. Say which, for example "${all[0]!.kind} ${Number(m[2])}".`);
  }
  const like = allCards(c).all.filter((v) => !v.archivedAt && needle(v.title) === needle(x)); if (like.length === 1) return c.t.videos.get(like[0]!.id)!;
  throw oops("gone", `There is no video called "${x}".`);
}
/** Is a video called that, or does its note or its series say so? `q` comes from `needle`. */
export const saysIt = (v: Pick<T.Video, "title" | "code" | "note" | "series">, q: string) => [v.title, v.code, v.note, v.series].some((x) => x?.toLowerCase().includes(q));
export const nextNum = (c: Ctx, kind: Kind) => c.count("SELECT coalesce(max(num),0)+1 n FROM videos WHERE kind=?", kind);

/** A new word in a list (a new series, a new hook) is added to the list, so it can be picked next time. `own`: somebody put it on the list by hand, so it stays there when nothing uses it. */
export function useChoice(c: Ctx, kind: ChoiceList, value: string | null | undefined, own = false): string | null {
  if (!value) return null;
  const was = c.db.all<{ value: string; auto: number }>("SELECT value, auto FROM lists WHERE kind=? AND lower(value)=lower(?)", kind, value)[0];
  if (was) { if (own && was.auto) c.db.run("UPDATE lists SET auto=0 WHERE kind=? AND value=?", kind, was.value); return was.value; }
  c.db.run("INSERT INTO lists (kind,value,sort,auto) VALUES (?,?,0,?)", kind, value, own ? 0 : 1); c.touch("settings");
  return value;
}
const LISTS = ["hook", "series", "audience"] as const;
/** A word that came in with a video or an example goes again with the last one that used it: a mistake shouldn't stay on the list, or in the results as something nobody ever tried. One that somebody put on the list stays. */
export function letGo(c: Ctx, kind: ChoiceList, value: string | null | undefined) {
  if (!value || !c.count("SELECT count(*) n FROM lists WHERE kind=? AND value=? AND auto=1", kind, value) || c.count(`SELECT count(*) n FROM videos WHERE ${kind}=? AND archivedAt IS NULL`, value)) return;
  if (kind === "hook" && c.count("SELECT count(*) n FROM swipes WHERE hook=? AND archivedAt IS NULL", value)) return; c.db.run("DELETE FROM lists WHERE kind=? AND value=?", kind, value); c.touch("settings");
}
/** The same for all three words of a video: what it had is let go, what it has now is on the lists. */
function lists(c: Ctx, was: T.Video) { const v = c.t.videos.get(was.id)!; for (const k of LISTS) { if (v.archivedAt || was[k] !== v[k]) letGo(c, k, was[k]); if (v.archivedAt) letGo(c, k, v[k]); else if (was.archivedAt) useChoice(c, k, v[k]); } }
export function setStage(c: Ctx, v: T.Video, stage: Stage, quiet = false) {
  if (v.stage === stage) return;
  c.t.videos.patch(v.id, { stage, stageAt: c.now, changedAt: c.now }); c.touch("videos");
  c.event("stage", { quiet, videoId: v.id, text: `${v.code} ${v.title}: ${STAGE_NAMES[v.stage]} to ${STAGE_NAMES[stage]}`, data: { from: v.stage, to: stage } });
}
/** Moves a video forward, never back. */
export const pushStage = (c: Ctx, v: T.Video, stage: Stage, quiet = false) => { if (stageIndex(stage) > stageIndex(v.stage)) setStage(c, v, stage, quiet); };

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

/** Made by whoever is asking: the same person, through the same chat or bot. */
export const mine = (c: Pick<Ctx, "who">, x: { by: string; via?: T.Via; label?: string | null }) => x.by === c.who.personId && (x.via ?? "site") === c.who.via && (x.label ?? null) === (c.who.label ?? null);
/** A line in the log for a page, a whiteboard or an example that was put away or came back. Videos say it with their other changes. Nobody gets a message about it. */
export const putAway = (c: Ctx, what: string, on: boolean, videoId?: string | null) => c.event("put_away", { videoId, text: `${on ? "Put away" : "Brought back"}: ${what}`, quiet: true });
/** Things that happen around a video without anybody working on it. A note is how the others ask a bot for a change. */
const ASIDE = "('video_made','note_added','notes_done','ask','ask_done','hit')";
/**
 * A bot without the word "videos" (shared/jobs.ts) can change an idea it brought itself, until somebody else has worked on it: from then on it is not
 * only the bot's idea any more. The answer says who that was, so whoever asked the bot knows whom to talk to.
 */
function ownIdea(c: Ctx, v: T.Video) {
  const only = c.who.only, me = c.who.label ?? "This key"; if (!only || only.includes("videos")) return; if (!mine(c, v)) throw oops("no", `${me} can only change an idea it brought itself. Leave a note on this one instead.`);
  const x = [v.id, c.who.personId, c.who.via, c.who.label ?? ""] as const, other = c.t.events.first(`videoId=? AND NOT (by=? AND via=? AND coalesce(label,'')=?) AND kind NOT IN ${ASIDE} ORDER BY id DESC`, ...x) ?? c.t.posts.first("videoId=? ORDER BY madeAt DESC", v.id)
    ?? c.db.all<T.EventBy & { by: string }>("SELECT by, via, label FROM videoWords WHERE videoId=? AND NOT (by=? AND via=? AND coalesce(label,'')=?) LIMIT 1", ...x)[0] ?? c.db.all<{ by: string; label: null }>("SELECT i.by, NULL label FROM boardItems i JOIN boards b ON b.id=i.boardId WHERE b.videoId=? AND i.by<>? AND i.goneAt IS NULL LIMIT 1", v.id, c.who.personId)[0];
  if (other) throw oops("no", `${other.label ?? c.name(other.by)} has worked on ${v.code} since, so ${me} can't change it any more. Leave a note on it instead.`);
}

export const card = (c: Ctx, id: string) => videoCards(c, [c.t.videos.get(id)!])[0]!;
/** A long video and what belongs to it: the long one first, then the others by number. Of a short with none: nothing. */
function familyOf(c: Ctx, v: T.Video): T.VideoCard[] {
  const top = v.kind === "long" ? v : v.partOf ? c.t.videos.get(v.partOf) : null; if (!top || (top.archivedAt && top.id !== v.id)) return [];
  return videoCards(c, [top, ...c.t.videos.where("partOf=? AND (archivedAt IS NULL OR id=?) ORDER BY kind DESC, num", top.id, v.id)]);
}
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
  planDate: zDay.nullable().optional(), planTime: zClock.nullable().optional(), planAccounts: z.array(zId).max(40).nullable().optional(), words: zWords.nullable().optional(), /** The long video it belongs to. */ partOf: z.string().max(60).nullable().optional(),
};
/** A short or a static can belong to a long video. One step only: a long one never belongs to another. */
function belongs(c: Ctx, kind: Kind, to: string | null | undefined): string | null | undefined {
  if (!to) return to === undefined ? undefined : null; if (kind === "long") throw oops("bad", "A long video can't belong to another one. A short can belong to it."); const v = findVideo(c, to);
  if (v.kind !== "long") throw oops("bad", `${label(v)} is a ${KIND_NAMES[v.kind].toLowerCase()}. Only a long video can have others that belong to it.`); return v.id;
}

export const videoRules = {
  "video.create": action(z.object({ ...fields, title: zText(200), num: z.number().int().min(1).max(99999).optional(), swipeId: zId.optional(), script: z.string().max(100_000).optional() }).strict(), {}, (c, a) => {
    const kind = a.kind ?? "short", num = a.num ?? nextNum(c, kind);
    const taken = a.num ? c.t.videos.first("kind=? AND num=?", kind, num) : null;
    if (taken) throw oops("clash", `${pad(num)} is already "${taken.title}". The next free number is ${pad(nextNum(c, kind))}.`);
    const swipe = a.swipeId ? c.t.swipes.get(a.swipeId) : null;
    const v = c.t.videos.insert({
      id: newId("v"), kind, num, code: pad(num), title: a.title, stage: a.stage ?? (a.script?.trim() ? "script" : "idea"), who: a.who ? c.person(a.who) : a.who === null || c.who.via === "bot" ? null : (c.t.people.get(c.who.personId)?.id ?? null),
      hook: useChoice(c, "hook", a.hook ?? swipe?.hook), series: useChoice(c, "series", a.series), audience: useChoice(c, "audience", a.audience), note: a.note ?? null,
      planDate: a.planDate ?? null, planTime: a.planTime ?? null, planAccounts: a.planAccounts ?? null, words: a.words ?? null, approvedVersionId: null, latestVersionId: null, coverId: null, swipeId: swipe?.id ?? null, partOf: belongs(c, kind, a.partOf) ?? null,
      by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, changedAt: c.now, stageAt: c.now, archivedAt: null,
    });
    if (swipe) c.db.run("INSERT OR IGNORE INTO videoSwipes (videoId,swipeId,at) VALUES (?,?,?)", v.id, swipe.id, c.now);
    if (a.script?.trim()) { c.t.docs.insert({ id: newId("d"), videoId: v.id, kind: "script", title: "Script", body: tidyEnd(a.script), rev: 1, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, changedBy: c.who.personId, changedVia: c.who.via, changedLabel: c.who.label, changedAt: c.now, archivedAt: null }); c.touch("docs", "pages"); }
    c.event("video_made", { videoId: v.id, text: label(v) }); c.touch("videos", "swipes");
    return card(c, v.id);
  }),

  "video.update": action(z.object({ id: zId, ...fields, /** Only with `kind`: the number it gets in that format. Takes back a change that gave it another one. */ num: z.number().int().min(1).max(99999).optional() }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id), p: Partial<T.Video> = { changedAt: c.now }; ownIdea(c, v); keepDay(c, v, a); if (a.num !== undefined && !a.kind) throw oops("bad", "A video keeps its number. It can only change together with the format.");
    if (a.title !== undefined) p.title = a.title;
    if (a.kind !== undefined && a.kind !== v.kind) {
      if (c.count("SELECT count(*) n FROM published WHERE videoId=?", v.id)) throw oops("no", "This has already been posted, so its format can't change.");
      p.kind = a.kind; const want = a.num ?? v.num, clash = c.t.videos.first("kind=? AND num=?", a.kind, want), num = clash ? nextNum(c, a.kind) : want; if (num !== v.num) { p.num = num; p.code = pad(num); }
      if (a.kind === "long") p.partOf = null; if (v.kind === "long") c.db.run("UPDATE videos SET partOf=NULL WHERE partOf=?", v.id);
    }
    if (a.partOf !== undefined) p.partOf = belongs(c, a.kind ?? v.kind, a.partOf);
    if (a.who !== undefined) p.who = a.who ? c.person(a.who) : null;
    if (a.hook !== undefined) p.hook = useChoice(c, "hook", a.hook);
    if (a.series !== undefined) p.series = useChoice(c, "series", a.series);
    if (a.audience !== undefined) p.audience = useChoice(c, "audience", a.audience);
    if (a.note !== undefined) p.note = a.note;
    if (a.planDate !== undefined) p.planDate = a.planDate;
    if (a.planTime !== undefined) p.planTime = a.planTime;
    if (a.planAccounts !== undefined) p.planAccounts = a.planAccounts;
    if (a.words !== undefined) p.words = a.words;
    c.t.videos.patch(v.id, p); c.touch("videos", "posts"); noteChange(c, v); lists(c, v);
    if (a.title !== undefined || a.words !== undefined) refit(c, c.t.videos.get(v.id)!);
    if (a.stage && a.stage !== v.stage) setStage(c, { ...v, ...p }, a.stage);
    return card(c, v.id);
  }),

  /** Takes a video's old names, dates and other changes to its card out of its history for good: for words that should never have stood there. What happened to its versions and posts stays. */
  "video.forget": action(z.object({ id: zId }).strict(), { site: true, may: "own" }, (c, a) => {
    const v = findVideo(c, a.id), rows = c.db.all<{ data: string | null }>("SELECT data FROM events WHERE videoId=? AND kind='changed'", v.id); if (!rows.length) return { gone: 0 };
    const said = rows.flatMap((r) => { const d = JSON.parse(r.data ?? "{}") as Partial<Changed>; return [d.was?.title, d.now?.title]; }), old = new Set(said.filter((t): t is string => !!t && t !== v.title));
    // The other lines call the video by its number and the name it had then. Only that changes, and the longest name goes first: an old one can be the start of the new one, or a single letter.
    c.db.run("DELETE FROM events WHERE videoId=? AND kind='changed'", v.id); const names = [v.title, ...old].sort((x, y) => y.length - x.length).map((t) => t.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")).join("|");
    const fix = (num: string, where: string, ...more: string[]) => { const was = new RegExp(`(${num}) (?:${names})`, "g"); for (const e of c.db.all<{ id: number; text: string | null }>(`SELECT id,text FROM events WHERE ${where}`, ...more)) { const text = e.text?.replace(was, (_, n: string) => `${n} ${v.title}`); if (text && text !== e.text) c.db.run("UPDATE events SET text=? WHERE id=?", text, e.id); } };
    fix("^\\S+", "videoId=?", v.id); fix(v.code, "kind='version_approved' AND videoId IS NULL");
    c.touch("events"); return { gone: rows.length };
  }),

  /** Change many at once: the table's ticked rows. A video whose day belongs to a post keeps that day, and is named in `kept`. */
  "video.many": action(z.object({ ids: z.array(zId).min(1).max(200), set: z.object({ stage: zStage.optional(), who: z.string().max(60).nullable().optional(), hook: zMaybe(60).optional(), series: zMaybe(80).optional(), audience: zMaybe(60).optional(), planDate: zDay.nullable().optional(), planTime: zClock.nullable().optional() }).strict() }).strict(), {}, (c, a) => {
    const { stage, planDate, planTime, ...x } = a.set, kept: Named[] = []; let changed = 0;
    const p: Partial<T.Video> = { ...(x.who !== undefined ? { who: x.who ? c.person(x.who) : null } : {}), ...(x.hook !== undefined ? { hook: useChoice(c, "hook", x.hook) } : {}), ...(x.series !== undefined ? { series: useChoice(c, "series", x.series) } : {}), ...(x.audience !== undefined ? { audience: useChoice(c, "audience", x.audience) } : {}) };
    for (const id of new Set(a.ids)) {
      const v = c.t.videos.get(id); if (!v) continue;
      const post = planDate !== undefined || planTime !== undefined ? ownsDay(c, id) : null, stays = !!post && movesDay(c, post, a.set); if (stays) kept.push(named(v));
      if (stays && !stage && !Object.keys(p).length) continue;
      c.t.videos.patch(id, { ...p, ...(stays ? {} : { planDate, planTime }), changedAt: c.now }); changed++; noteChange(c, v, a.ids.length > 3); lists(c, v);
      if (stage) setStage(c, v, stage, a.ids.length > 3);
    }
    c.touch("videos", "posts"); return { changed, kept };
  }),

  /** Puts a video away, or brings it back (`on: false`). Nothing of it is lost. With a post on its way it stays, because that post would still go out. */
  "video.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id), p = a.on ? c.t.posts.first("videoId=? AND state IN ('approved','sending') ORDER BY at", v.id) : null; ownIdea(c, v); if (!!v.archivedAt === a.on) return { ok: true };
    if (p) throw oops("no", `${label(v)} has a post on its way${p.at ? `, ${midWhen(p.at, c.tz, c.now)}` : ""}. Cancel that post first.`);
    c.t.videos.patch(v.id, { archivedAt: a.on ? c.now : null }); noteChange(c, v); lists(c, v); c.touch("videos", "posts"); return { ok: true };
  }),
  /** Puts many away, or brings them back. One with a post on its way stays where it is, and is named in `kept`. */
  "video.archiveMany": action(z.object({ ids: z.array(zId).min(1).max(200), on: z.boolean().default(true) }).strict(), { site: true }, (c, a) => {
    const changed: string[] = [], kept: Named[] = [];
    for (const id of new Set(a.ids)) {
      const v = c.t.videos.get(id); if (!v || !!v.archivedAt === a.on) continue;
      if (a.on && c.count("SELECT count(*) n FROM posts WHERE videoId=? AND state IN ('approved','sending')", id)) { kept.push(named(v)); continue; }
      c.t.videos.patch(id, { archivedAt: a.on ? c.now : null }); noteChange(c, v, a.ids.length > 3); lists(c, v); changed.push(id);
    }
    c.touch("videos", "posts"); return { changed, kept };
  }),
  "video.restore": action(z.object({ id: zId }).strict(), {}, (c, a) => { const v = findVideo(c, a.id); ownIdea(c, v); c.t.videos.patch(v.id, { archivedAt: null }); noteChange(c, v); lists(c, v); c.touch("videos", "posts"); return card(c, v.id); }),

  "video.example": action(z.object({ id: zId, swipeId: zId, on: z.boolean() }).strict(), {}, (c, a) => {
    const v = findVideo(c, a.id); if (!c.t.swipes.get(a.swipeId)) throw oops("gone", "That example is gone.");
    if (a.on) c.db.run("INSERT OR IGNORE INTO videoSwipes (videoId,swipeId,at) VALUES (?,?,?)", v.id, a.swipeId, c.now); else c.db.run("DELETE FROM videoSwipes WHERE videoId=? AND swipeId=?", v.id, a.swipeId);
    c.touch("videos", "swipes"); return { ok: true };
  }),

  "videos.list": query(["videos", "files", "notes", "posts", "results", "numbers"], z.object({ archived: z.boolean().optional(), kind: zKind.optional(), stage: zStage.optional(), who: z.string().max(60).optional(), q: z.string().max(200).optional(), from: zDay.optional(), to: zDay.optional(), limit: z.number().int().min(1).max(2000).optional() }).strict(), (c, a) => {
    const who = a.who && c.person(a.who), q = a.q?.trim() ? needle(a.q) : null, said = q && new Set(c.db.all<{ id: string }>(`SELECT videoId id FROM docs WHERE ${has("body")} AND videoId IS NOT NULL`, q).map((r) => r.id));
    return allCards(c)((v) => !!v.archivedAt === !!a.archived && (!a.kind || v.kind === a.kind) && (!a.stage || v.stage === a.stage) && (!who || v.who === who) && (!a.from || (v.planDate ?? "") >= a.from) && (!a.to || (!!v.planDate && v.planDate <= a.to)) && (!q || !said || saysIt(v, q) || said.has(v.id)), a.limit ?? 2000);
  }),

  /** Which videos have these words in their script or pages. The plan finds titles by itself, as you type; this adds the rest. */
  "scripts.find": query(["docs"], z.object({ q: z.string().trim().min(1).max(200) }).strict(), (c, a) => c.db.all<{ videoId: string }>(`SELECT DISTINCT videoId FROM docs WHERE videoId IS NOT NULL AND archivedAt IS NULL AND ${has("body")}`, needle(a.q)).map((r) => r.videoId)),

  /** Pages and whiteboards in one list, last changed first. `inside`: also the ones that belong to a video. */
  /**
   * The notebook: pages and whiteboards that belong to no video, the last changed first. `inside` adds the ones that do, `archived` shows what was put away instead.
   * `inside` and `gone` in the answer say how many more there are to look at that way.
   */
  "notebook.list": query(["pages", "docs", "boards", "videos"], z.object({ q: zMaybe(200).optional(), inside: z.boolean().optional(), archived: z.boolean().optional() }).strict(), (c, a) => {
    // Every page and every whiteboard is looked at once, and sorted and counted here: the database counts a row again for each of those.
    const q = a.q ? needle(a.q) : null, says = (...x: (string | null | undefined)[]) => !q || x.some((t) => t?.toLowerCase().includes(q)), vids = new Map(allCards(c).all.map((v) => [v.id, v])), more = { inside: 0, gone: 0 };
    type Raw = { id: string; title: string; by: string; label: string | null; at: number; videoId: string | null; archivedAt: number | null }; const last = <R extends Raw>(l: R[]) => l.sort((x, y) => y.at - x.at).slice(0, 400);
    const row = (r: Raw, x: Pick<NotebookRow, "type" | "start" | "things" | "via">): NotebookRow => { const v = vids.get(r.videoId ?? ""); return { id: r.id, title: r.title, ...x, video: r.videoId ? { id: r.videoId, code: v?.code ?? "", title: v?.title ?? "" } : null, by: r.by, label: r.label, at: r.at }; };
    const here = (r: Raw) => { const away = !!r.archivedAt, used = !!r.videoId && !vids.get(r.videoId)?.archivedAt; if (!away && used) more.inside++; if (away && !r.videoId) more.gone++; return away === !!a.archived && (!r.videoId || (!!a.inside && used)); };
    const docs: (Raw & { kind: "page" | "script"; body: string; via: T.Via })[] = []; c.db.each<(typeof docs)[number] & { hit: number }>(`SELECT id,kind,title,substr(body,1,900) body,changedBy "by",changedVia via,changedLabel label,changedAt at,videoId,archivedAt,${q ? has("title", "body") : "1"} hit FROM docs WHERE kind='page' OR length(trim(body))>0`, ({ hit, ...r }) => { if (here(r) && (hit || says(vids.get(r.videoId ?? "")?.title))) docs.push(r); }, ...(q ? [q, q] : []));
    const all = c.db.all<Raw>(`SELECT id,title,"by",NULL label,changedAt at,videoId,archivedAt FROM boards`).filter(here), boards = q ? all : last(all), on = new Map(boards.map((b) => [b.id, { n: 0, last: 0, by: b.by, hit: says(b.title, vids.get(b.videoId ?? "")?.title), words: [] as { row: number; x: number; w: string }[] }]));
    // How many things are on them, their first words in reading order, and who changed one last.
    const first = (l: { row: number; x: number; w: string }[]) => l.sort((x, y) => x.row - y.row || x.x - y.x).slice(0, 60);
    for (let i = 0, ids = [...on.keys()]; i < ids.length; i += 80) c.db.each<{ boardId: string; gone: number; at: number; by: string; row: number; x: number; w: string | null }>(`SELECT boardId, goneAt IS NOT NULL gone, changedAt at, "by", round(y/120) row, x, CASE WHEN goneAt IS NULL AND kind<>'arrow' THEN substr(coalesce(nullif(trim(json_extract(data,'$.text')),''), nullif(trim(json_extract(data,'$.title')),'')),1,400) END w FROM boardItems WHERE boardId IN (${ids.slice(i, i + 80).map(() => "?").join(",")})`, (r) => {
      const b = on.get(r.boardId)!; if (!r.gone) b.n++; if (r.at >= b.last) { b.last = r.at; b.by = r.by; } if (!r.w) return; b.hit ||= says(r.w); b.words.push({ row: r.row, x: r.x, w: r.w.slice(0, 180) }); if (b.words.length > 600) b.words = first(b.words);
    }, ...ids.slice(i, i + 80));
    const found = last(boards.filter((b) => on.get(b.id)!.hit)).map((b) => { const o = on.get(b.id)!; return row({ ...b, by: o.by }, { type: "board", start: first(o.words).map((x) => x.w).join(" · ").replace(/\s+/g, " ").trim().slice(0, 180), things: o.n, via: "site" }); });
    return { rows: [...last(docs).map((r) => row(r, { type: r.kind, start: firstWords(r.body), things: 0, via: r.via })), ...found].sort((x, y) => y.at - x.at), ...more };
  }),

  "video.get": query(["videos", "files", "notes", "posts", "docs", "boards", "swipes", "results", "numbers", "events"], z.object({ id: zId }).strict(), (c, a) => {
    const v = findVideo(c, a.id);
    return {
      video: card(c, v.id), family: familyOf(c, v), versions: versionViews(c, c.t.versions.where("videoId=? ORDER BY n DESC", v.id)),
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
