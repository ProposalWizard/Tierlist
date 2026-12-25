/** Choices, saved views, rulebook changes, people's names, partners, the list for Claude, the activity log and outgoing messages. */
import { EVENTS, FIRST_CHOICES, type ChoiceList } from "../../shared/lists";
import { cleanLink, linkKey, makerFromLink } from "../../shared/link";
import type * as T from "../../shared/types";
import { allCards } from "./cards";
import { action, newId, Oops, oops, query, z, zId, zMaybe, zText, zUrl, type Ctx } from "./kit";
import { findVideo, label, useChoice } from "./videos";

const zList = z.enum(Object.keys(FIRST_CHOICES) as [ChoiceList, ...ChoiceList[]]);
/** A to Z, unless someone put a list in their own order. A word added since then goes to the end. */
const OWN_ORDER = "ownOrder", ownOrder = (c: Ctx) => c.meta<ChoiceList[]>(OWN_ORDER) ?? [];
export const choicesOf = (c: Ctx) => {
  const o: Record<ChoiceList, string[]> = { hook: [], audience: [], series: [] }, own = ownOrder(c), last = 1e9, rows = c.db.all<{ kind: ChoiceList; value: string; sort: number }>("SELECT kind,value,sort FROM lists ORDER BY value COLLATE NOCASE");
  for (const k of Object.keys(o) as ChoiceList[]) { const mine = rows.filter((r) => r.kind === k); o[k] = (own.includes(k) ? mine.sort((a, b) => (a.sort || last) - (b.sort || last)) : mine).map((r) => r.value); }
  return o;
};
/** The same word in other capitals is the same word. */
const sameChoice = (c: Ctx, list: ChoiceList, value: string, not = "") => c.db.all<{ value: string }>("SELECT value FROM lists WHERE kind=? AND lower(value)=lower(?) AND value<>?", list, value, not)[0]?.value ?? null;

/** Our own changes to one rulebook. */
interface OwnRules { notes?: string[]; off?: string[]; times?: string[]; cadence?: string }

export const settingRules = {
  "choice.add": action(z.object({ list: zList, value: zText(60) }).strict(), {}, (c, a) => { useChoice(c, a.list, a.value, true); return choicesOf(c); }),
  /** A new spelling changes it everywhere. Renaming to one that exists joins the two. */
  "choice.rename": action(z.object({ list: zList, from: zText(60), to: zText(60) }).strict(), { site: true }, (c, a) => {
    const was = c.db.all<{ sort: number }>("SELECT sort FROM lists WHERE kind=? AND value=?", a.list, a.from)[0]; if (!was) throw oops("gone", `"${a.from}" isn't on the list any more. Someone may have just renamed it.`); if (a.from === a.to) return choicesOf(c);
    const to = sameChoice(c, a.list, a.to, a.from) ?? a.to; c.db.run("DELETE FROM lists WHERE kind=? AND value=?", a.list, a.from); c.db.run("INSERT OR IGNORE INTO lists (kind,value,sort) VALUES (?,?,?)", a.list, to, was.sort);
    c.db.run(`UPDATE videos SET ${a.list}=? WHERE ${a.list}=?`, to, a.from); if (a.list === "hook") c.db.run("UPDATE swipes SET hook=? WHERE hook=?", to, a.from);
    // A saved view that looked for the old word looks for the new one.
    for (const v of c.t.savedViews.where("1=1")) if (v.data[a.list] === a.from) c.t.savedViews.patch(v.id, { data: { ...v.data, [a.list]: to } });
    c.touch("settings", "videos", "swipes", "results"); return choicesOf(c);
  }),
  /** Your own order. `values` null puts the list back to A to Z. Words left out (someone just added one) go to the end. */
  "choice.order": action(z.object({ list: zList, values: z.array(z.string().max(60)).max(2000).nullable() }).strict(), { site: true }, (c, a) => {
    const own = ownOrder(c).filter((k) => k !== a.list); c.setMeta(OWN_ORDER, a.values ? [...own, a.list] : own); c.db.run("UPDATE lists SET sort=0 WHERE kind=?", a.list); a.values?.forEach((v, i) => c.db.run("UPDATE lists SET sort=? WHERE kind=? AND value=?", i + 1, a.list, v)); c.touch("settings"); return choicesOf(c);
  }),
  /** Every word on the three lists and how many videos and examples use it, for the page where they are looked after. */
  "choices.list": query(["settings", "videos", "swipes"], z.object({}).strict(), (c) => {
    const all = choicesOf(c), own = ownOrder(c), count = (xs: (string | null)[]) => { const m = new Map<string, number>(); for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1); return m; };
    const vs = allCards(c).all.filter((v) => !v.archivedAt), saved = count(c.db.all<{ hook: string }>("SELECT hook FROM swipes WHERE hook IS NOT NULL AND archivedAt IS NULL").map((r) => r.hook));
    const one = (list: ChoiceList) => { const u = count(vs.map((v) => v[list])); return { own: own.includes(list), rows: all[list].map((value) => ({ value, videos: u.get(value) ?? 0, examples: list === "hook" ? (saved.get(value) ?? 0) : 0 })) }; };
    return { hook: one("hook"), series: one("series"), audience: one("audience") } satisfies Record<ChoiceList, unknown>;
  }),
  "choice.remove": action(z.object({ list: zList, value: zText(60) }).strict(), { site: true }, (c, a) => { const n = c.count(`SELECT count(*) n FROM videos WHERE ${a.list}=? AND archivedAt IS NULL`, a.value), m = a.list === "hook" ? c.count("SELECT count(*) n FROM swipes WHERE hook=? AND archivedAt IS NULL", a.value) : 0; if (n + m) throw oops("no", `${[n && `${n} video${n === 1 ? "" : "s"}`, m && `${m} example${m === 1 ? "" : "s"}`].filter(Boolean).join(" and ")} use${n + m === 1 ? "s" : ""} "${a.value}". Rename it instead, or change those first.`); c.db.run("DELETE FROM lists WHERE kind=? AND value=?", a.list, a.value); c.touch("settings"); return choicesOf(c); }),

  "view.save": action(z.object({ id: zId.optional(), name: zText(60), screen: z.string().max(20), data: z.record(z.string(), z.unknown()) }).strict(), { site: true, may: "note" }, (c, a) => { c.touch("settings"); if (a.id && c.t.savedViews.get(a.id)) return c.t.savedViews.patch(a.id, { name: a.name, data: a.data }); return c.t.savedViews.insert({ id: newId("q"), name: a.name, screen: a.screen, data: a.data, by: c.who.personId, at: c.now }); }),
  "view.remove": action(z.object({ id: zId }).strict(), { site: true, may: "note" }, (c, a) => { c.t.savedViews.remove(a.id); c.touch("settings"); return { ok: true }; }),

  /** Our own changes to a platform's rulebook. null puts the original back. */
  "rule.save": action(z.object({ id: z.string().regex(/^[a-z_]+\/[a-z]+$/), data: z.object({ notes: z.array(z.string().trim().min(1).max(500)).max(40).optional(), off: z.array(z.string().max(500)).max(60).optional(), times: z.array(z.string().max(40)).max(12).optional(), cadence: z.string().max(200).optional() }).strict().nullable() }).strict(), {}, (c, a) => { if (a.data) c.db.run("INSERT INTO rules (id,data,by,at) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, by=excluded.by, at=excluded.at", a.id, JSON.stringify(a.data), c.who.personId, c.now); else c.db.run("DELETE FROM rules WHERE id=?", a.id); c.touch("settings"); return { ok: true }; }),

  /** One change to your own version of a rulebook at a time, so two people can work in the same one: a rule added or taken out, one of the book's own switched off or on, your own times or how often (null puts the book's back). */
  "rule.change": action(z.object({ id: z.string().regex(/^[a-z_]+\/[a-z]+$/), add: zText(500).optional(), take: z.string().max(500).optional(), off: z.string().max(500).optional(), on: z.string().max(500).optional(), times: z.array(z.string().trim().min(1).max(40)).max(12).nullable().optional(), cadence: z.string().trim().max(200).nullable().optional() }).strict(), {}, (c, a) => {
    const old = c.db.all<{ data: string }>("SELECT data FROM rules WHERE id=?", a.id)[0], d = (old ? JSON.parse(old.data) : {}) as OwnRules; let notes = d.notes ?? [], off = d.off ?? [];
    if (a.add) { if (notes.some((n) => n.toLowerCase() === a.add!.toLowerCase())) throw oops("clash", "That one is there already."); if (notes.length >= 40) throw oops("bad", "Forty rules of your own is the most. Take one out first."); notes = [...notes, a.add]; }
    if (a.take) notes = notes.filter((n) => n !== a.take); if (a.on) off = off.filter((x) => x !== a.on); if (a.off && !off.includes(a.off)) { if (off.length >= 60) throw oops("bad", "That is too many switched off. Use some again first."); off = [...off, a.off]; }
    const next = { notes, off, times: (a.times === undefined ? d.times : a.times) ?? [], cadence: (a.cadence === undefined ? d.cadence : a.cadence) ?? "" }, data = Object.fromEntries(Object.entries(next).filter(([, v]) => v.length)) as OwnRules;
    if (Object.keys(data).length) c.db.run("INSERT INTO rules (id,data,by,at) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, by=excluded.by, at=excluded.at", a.id, JSON.stringify(data), c.who.personId, c.now); else c.db.run("DELETE FROM rules WHERE id=?", a.id);
    c.touch("settings"); return data;
  }),

  /** People come from the hub's own list of who is in which profile. */
  "people.set": action(z.object({ space: z.object({ id: z.string(), handle: z.string(), name: z.string(), colour: z.string(), tz: z.string() }), people: z.array(z.object({ id: z.string(), name: z.string(), colour: z.string(), role: z.enum(["owner", "member", "viewer"]), canApprove: z.boolean() })).max(200) }).strict(), { hub: true }, (c, a) => {
    c.setMeta("space", a.space);
    for (const p of a.people) c.db.run("INSERT INTO people (id,name,colour,role,canApprove,goneAt) VALUES (?,?,?,?,?,NULL) ON CONFLICT(id) DO UPDATE SET name=excluded.name, colour=excluded.colour, role=excluded.role, canApprove=excluded.canApprove, goneAt=NULL", p.id, p.name, p.colour, p.role, p.canApprove ? 1 : 0);
    const ids = new Set(a.people.map((p) => p.id)); for (const p of c.t.people.where("goneAt IS NULL")) if (!ids.has(p.id)) c.db.run("UPDATE people SET goneAt=? WHERE id=?", c.now, p.id);
    c.touch("people", "settings"); return { ok: true };
  }),

  /** Everything the screens need to know about the profile itself. */
  basics: query(["people", "settings"], z.object({}).strict(), (c) => ({ space: c.space, people: c.t.people.where("1=1 ORDER BY name COLLATE NOCASE"), choices: choicesOf(c), views: c.t.savedViews.where("1=1 ORDER BY name COLLATE NOCASE"), rules: Object.fromEntries(c.db.all<{ id: string; data: string }>("SELECT id,data FROM rules").map((r) => [r.id, JSON.parse(r.data) as OwnRules])), today: c.today, now: c.now })),

  "events.list": query(["events"], z.object({ videoId: zId.optional(), before: z.number().int().optional(), kinds: z.array(z.string().max(40)).max(40).optional(), limit: z.number().int().min(1).max(200).optional() }).strict(), (c, a) => {
    const w = ["1=1"], v: (string | number)[] = []; if (a.videoId) { w.push("videoId=?"); v.push(a.videoId); } if (a.before) { w.push("id<?"); v.push(a.before); } if (a.kinds?.length) { w.push(`kind IN (${a.kinds.map(() => "?").join(",")})`); v.push(...a.kinds); }
    return c.t.events.where(`${w.join(" AND ")} ORDER BY id DESC LIMIT ${a.limit ?? 60}`, ...v);
  }),

  /* ---- messages out: Slack and anything else that takes a web address ---- */
  "hook.save": action(z.object({ id: zId.optional(), name: zText(60), url: zUrl.optional(), kinds: z.array(z.enum(Object.keys(EVENTS) as [string, ...string[]])).min(1).max(40), format: z.enum(["slack", "plain"]).default("plain"), isOn: z.boolean().default(true) }).strict(), { site: true, may: "own" }, (c, a) => {
    if (a.url && !/^https:/.test(a.url)) throw oops("bad", "The address has to start with https://"); c.touch("settings");
    if (a.id) { c.db.run("UPDATE hooks SET name=?, kinds=?, format=?, isOn=?, url=coalesce(?,url) WHERE id=?", a.name, JSON.stringify(a.kinds), a.format, a.isOn ? 1 : 0, a.url ?? null, a.id); return { id: a.id }; }
    if (!a.url) throw oops("bad", "Paste the address to send to."); const id = newId("k");
    c.db.run("INSERT INTO hooks (id,name,url,kinds,format,isOn,by,at) VALUES (?,?,?,?,?,?,?,?)", id, a.name, a.url, JSON.stringify(a.kinds), a.format, a.isOn ? 1 : 0, c.who.personId, c.now); return { id };
  }),
  "hook.remove": action(z.object({ id: zId }).strict(), { site: true, may: "own" }, (c, a) => { c.db.run("DELETE FROM hooks WHERE id=?", a.id); c.touch("settings"); return { ok: true }; }),
  "hook.test": action(z.object({ id: zId }).strict(), { site: true, may: "own" }, (c, a) => { c.job("hook.send", `${a.id}:0`); return { ok: true }; }),
  "hook.sent": action(z.object({ id: zId, state: z.string().max(200) }).strict(), { hub: true }, (c, a) => { c.db.run("UPDATE hooks SET lastAt=?, lastState=? WHERE id=?", c.now, a.state, a.id); c.touch("settings"); return { ok: true }; }),
  /** The address itself is a secret for some services, so only its site is shown. */
  "hooks.list": query(["settings"], z.object({}).strict(), (c) => c.db.all<{ id: string; name: string; url: string; kinds: string; format: "slack" | "plain"; isOn: number; lastAt: number | null; lastState: string | null }>("SELECT id,name,url,kinds,format,isOn,lastAt,lastState FROM hooks ORDER BY name COLLATE NOCASE").map((h) => ({ ...h, url: new URL(h.url).hostname, kinds: JSON.parse(h.kinds) as string[], isOn: !!h.isOn })), { site: true, may: "own" }),
};

const PARTNER = z.enum(["idea", "asked", "talking", "yes", "no"]);
/** "YouTube", "yt" and "youtube" are one platform. Anything else ("Podcast") stays as it was written. */
const platformOf = (s: string | null) => { const k = (s ?? "").toLowerCase().replace(/[^a-z]/g, ""), at: Record<string, string> = { youtube: "youtube", yt: "youtube", tiktok: "tiktok", instagram: "instagram", insta: "instagram", ig: "instagram", facebook: "facebook_page", facebookpage: "facebook_page", fb: "facebook_page", x: "x", twitter: "x" }; return at[k] ?? s; };
export const partnerRules = {
  /** Adds a creator or changes one. A link to their page is enough: it says the platform and the name. */
  "partner.save": action(z.object({ id: zId.optional(), name: zText(120).optional(), platform: zMaybe(30).optional(), link: zUrl.nullable().optional(), /** How to reach them: an email address, a handle, somebody's name. */ contact: zMaybe(300).optional(), followers: z.number().int().min(0).max(1e10).nullable().optional(), idea: zMaybe(3000).optional(), state: PARTNER.optional(), who: z.string().max(60).nullable().optional() }).strict(), {}, (c, a) => {
    const who = a.who === undefined ? undefined : a.who ? c.person(a.who) : null, link = a.link ? cleanLink(a.link) : a.link, at = link ? makerFromLink(link) : null, platform = a.platform === undefined ? undefined : platformOf(a.platform), was = a.id ? c.t.partners.get(a.id) : null; if (a.id && !was) throw oops("gone", "That partner is gone.");
    const name = a.name ?? (a.id ? undefined : at?.name); if (!a.id && !name) throw oops("bad", "Give the partner a name.");
    const same = c.t.partners.where("archivedAt IS NULL AND id<>?", a.id ?? "").find((p) => (name && p.name.toLowerCase() === name.toLowerCase()) || (link && p.link && linkKey(p.link) === linkKey(link))); if (same) throw oops("clash", `${same.name} is already on the list.`); c.touch("partners");
    if (was) return c.t.partners.patch(was.id, { name, platform, link, contact: a.contact, followers: a.followers, idea: a.idea, state: a.state, who, changedAt: c.now });
    const p = c.t.partners.insert({ id: newId("m"), name: name!, platform: platform ?? at?.platform ?? null, link: link ?? null, contact: a.contact ?? null, followers: a.followers ?? null, idea: a.idea ?? null, state: a.state ?? "idea", who: who ?? null, by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, changedAt: c.now, archivedAt: null }); c.event("partner_added", { text: p.name }); return p;
  }),
  "partner.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), { site: true }, (c, a) => { c.db.run("UPDATE partners SET archivedAt=? WHERE id=?", a.on ? c.now : null, a.id); c.touch("partners"); return { ok: true }; }),
  "partners.list": query(["partners"], z.object({ archived: z.boolean().optional() }).strict(), (c, a) => c.t.partners.where(`archivedAt IS ${a.archived ? "NOT " : ""}NULL ORDER BY name COLLATE NOCASE LIMIT 500`)),
};

/** Whom a job is for, or who added something: "Mikey" and "Mikey's Claude" are the same, his chats see it first. A bot is known by its name once it has done something here: in the newest 20,000 lines, or a name nobody knows would read the history of years. */
export function askedOf(c: Ctx, x: string): Pick<T.Ask, "forId" | "forLabel"> {
  const name = x.trim(), own = /^(.+?)(?:['\u2019]s?)?\s+(?:claude|chat|ai|assistant)$/i.exec(name)?.[1], who = [name, own, own?.replace(/s$/i, "")].find((q) => q && c.t.people.first("lower(name)=lower(?) AND goneAt IS NULL", q)); if (who) return { forId: c.person(who), forLabel: null };
  const bot = c.who.label?.toLowerCase() === name.toLowerCase() ? c.who.label : c.t.events.first("id>(SELECT max(id) FROM events)-20000 AND label IS NOT NULL AND lower(label)=lower(?) ORDER BY id DESC", name)?.label; if (bot) return { forId: null, forLabel: bot };
  try { return { forId: c.person(name), forLabel: null }; } catch (e) { const bots = c.db.all<{ label: string }>("SELECT DISTINCT label FROM events WHERE id>(SELECT max(id) FROM events)-20000 AND label IS NOT NULL AND via='bot' ORDER BY label LIMIT 12").map((r) => r.label); throw e instanceof Oops && bots.length ? oops(e.code, `${e.message} Bots: ${bots.join(", ")}.`) : e; }
}
export const askRules = {
  /** Leaves a job for whichever Claude looks next, or for the Claude of one person (`for`). The same job left twice is one job. */
  "ask.create": action(z.object({ kind: z.enum(["script", "words", "cover", "swipe", "notes", "read", "other"]), videoId: zId.optional(), swipeId: zId.optional(), text: z.string().trim().max(3000).default(""), for: z.string().trim().min(1).max(60).optional() }).strict(), {}, (c, a) => {
    const to = a.for ? askedOf(c, a.for) : null, v = a.videoId ? findVideo(c, a.videoId) : null, s = a.swipeId ? c.t.swipes.get(a.swipeId) : null; if (a.swipeId && !s) throw oops("gone", "That example is gone.");
    if (a.kind === "other" && !a.text) throw oops("bad", "Say what you want done.");
    const was = c.t.asks.first("kind=? AND coalesce(videoId,'')=? AND coalesce(swipeId,'')=? AND text=? AND state IN ('waiting','taken')", a.kind, v?.id ?? "", s?.id ?? "", a.text); if (was) { if (!to) return was; c.db.run("UPDATE asks SET forId=?, forLabel=? WHERE id=?", to.forId, to.forLabel, was.id); c.touch("asks"); return c.t.asks.get(was.id)!; }
    const q = c.t.asks.insert({ id: newId("j"), kind: a.kind, videoId: v?.id ?? null, swipeId: s?.id ?? null, forId: to?.forId ?? null, forLabel: to?.forLabel ?? null, text: a.text, state: "waiting", by: c.who.personId, via: c.who.via, label: c.who.label, at: c.now, takenBy: null, takenAt: null, doneAt: null, answer: null });
    c.event("ask", { videoId: v?.id, text: a.text || `${ASK_NAMES[a.kind]}${v ? `: ${label(v)}` : s ? `: ${s.title}` : ""}` }); c.touch("asks"); return q;
  }),
  "ask.take": action(z.object({ id: zId }).strict(), {}, (c, a) => { const q = c.t.asks.get(a.id); if (!q) throw oops("gone", "There is no job like that."); if (q.state === "done" || q.state === "dropped") throw oops("gone", "That job is already finished."); if (q.state === "taken" && q.takenBy !== (c.who.label ?? c.who.name) && c.now - q.takenAt! < 30 * 60_000) throw oops("clash", `${q.takenBy} is already on that.`); c.touch("asks"); return c.t.asks.patch(q.id, { state: "taken", takenBy: c.who.label ?? c.who.name, takenAt: c.now }); }),
  "ask.done": action(z.object({ id: zId, answer: z.string().trim().max(4000).default("") }).strict(), {}, (c, a) => { const q = c.t.asks.get(a.id); if (!q) throw oops("gone", "That job is gone."); const r = c.t.asks.patch(q.id, { state: "done", doneAt: c.now, answer: a.answer, takenBy: c.who.label ?? c.who.name }); c.event("ask_done", { videoId: q.videoId, text: a.answer || ASK_NAMES[q.kind] }); c.touch("asks"); return r; }),
  /** A finished one, or one that was taken off the list, waits again for the same Claude. `text`: what is still missing. The answer it had stays, so whoever takes it sees what came back last time. */
  "ask.open": action(z.object({ id: zId, text: z.string().trim().max(1000).optional() }).strict(), {}, (c, a) => {
    const q = c.t.asks.get(a.id); if (!q) throw oops("gone", "That job is gone."); if (q.state === "waiting" || q.state === "taken") throw oops("bad", "That job is open already.");
    // What somebody else adds is one line with their name in front, or it would read like the words of whoever left the job.
    const own = q.by === c.who.personId && q.label === c.who.label, more = a.text && (own ? a.text : `${c.who.label ?? c.who.name}: ${a.text.replace(/\s+/g, " ")}`);
    const text = more ? `${(q.text || ASK_NAMES[q.kind]).replace(/([^.!?:])$/, "$1.")}\n${more}` : q.text; if (more && text.length > 3000) throw oops("bad", "There is no room for more words in that job. Leave a new one.");
    const r = c.t.asks.patch(q.id, { state: "waiting", takenBy: null, takenAt: null, doneAt: null, text });
    // Taking one off the list told nobody, so putting it straight back doesn't either.
    if (q.state === "done" || a.text) c.event("ask", { videoId: q.videoId, text: r.text || ASK_NAMES[q.kind] }); c.touch("asks"); return r;
  }),
  "ask.drop": action(z.object({ id: zId }).strict(), {}, (c, a) => { if (!c.t.asks.get(a.id)) throw oops("gone", "That job is gone."); c.touch("asks"); return c.t.asks.patch(a.id, { state: "dropped", doneAt: c.now }); }),
  "asks.list": query(["asks", "videos", "swipes"], z.object({ open: z.boolean().optional(), videoId: zId.optional(), /** Left for this person's Claude, or this bot. */ for: z.string().trim().min(1).max(60).optional(), limit: z.number().int().min(1).max(200).optional() }).strict(), (c, a) => {
    const w = ["1=1"], v: string[] = []; if (a.open) w.push("state IN ('waiting','taken')"); if (a.videoId) { w.push("videoId=?"); v.push(a.videoId); } if (a.for) { const to = askedOf(c, a.for); w.push(to.forId ? "forId=?" : "forLabel=?"); v.push((to.forId ?? to.forLabel)!); }
    const qs = c.t.asks.where(`${w.join(" AND ")} ORDER BY state IN ('waiting','taken') DESC, at DESC LIMIT ${a.limit ?? 60}`, ...v), vs = c.t.videos.many(qs.map((q) => q.videoId)), ss = c.t.swipes.many(qs.map((q) => q.swipeId));
    return qs.map((q) => ({ ...q, video: q.videoId && vs.get(q.videoId) ? { id: q.videoId, kind: vs.get(q.videoId)!.kind, code: vs.get(q.videoId)!.code, title: vs.get(q.videoId)!.title } : null, swipe: q.swipeId && ss.get(q.swipeId) ? { id: q.swipeId, title: ss.get(q.swipeId)!.title } : null }));
  }),
};
export const ASK_NAMES: Record<T.Ask["kind"], string> = { script: "Write the script", words: "Write the words for each account", cover: "Make the cover", swipe: "Write up this example", notes: "Work through the notes", read: "Read the results", other: "Something else" };
