/** Reads what people really say: "tomorrow", "9pm", "all the main accounts", "the Raphinha video", a link into the hub. It never guesses between two things: it asks. */
import type { ArgsOf } from "../../core/areas";
import { PLATFORM, type Kind, type Platform } from "../../../shared/lists";
import { takes } from "../../../shared/post";
import { addDays, clockOf, dayOf, daysBetween, isDay, momentOf, monthStart, weekday, weekStart } from "../../../shared/time";
import type * as T from "../../../shared/types";
import { called, either, line, list, oops, part, place, quote, tidy, videoLine, type Desk } from "./kit";

/* ---------------------------------------------------------------- days and times */
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const two = (k: number | string) => String(k).padStart(2, "0");
/**
 * "today", "tomorrow", "friday", "31 dec", "2026-12-31" as a day. `back`: for something that has been, so "friday" is the last one.
 * A date without a year is the next one, unless it has only just been: in December "1 July" is next year's, and "20 December" said on the 28th is over.
 */
export function readDay(d: Desk, s: string, back = false): string {
  const x = tidy(s).toLowerCase().replace(back ? /^(on|this|last) / : /^(on|this) /, ""), t = d.today; if (/^(today|tonight|now)$/.test(x)) return t; if (x === "tomorrow") return addDays(t, 1); if (x === "yesterday") return addDays(t, -1);
  if (isDay(x)) return x; const iso = /^(\d{4}-\d{2}-\d{2})[t ]/.exec(x)?.[1]; if (isDay(iso)) return iso;
  const w = /^(mon|tue|wed|thu|fri|sat|sun)(day|s|sday|nesday|rs|rsday|urday)?$/.exec(x)?.[1];
  if (w && back) return addDays(t, -((weekday(t) - DAYS.indexOf(w) + 7) % 7));
  if (w) { const gap = (DAYS.indexOf(w) - weekday(t) + 7) % 7; if (!gap) throw oops("bad", `Today is ${LONG[weekday(t)]}. Say today, or give the date, like ${addDays(t, 7)}.`); return addDays(t, gap); }
  const a = /^(\d{1,2})(?:st|nd|rd|th)?(?:\s+of)?[\s/.-]+(\d{1,2}|[a-z]{3,9})\.?(?:[\s/.,-]+(\d{4}))?$/.exec(x), b = a ? null : /^([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:[\s,]+(\d{4}))?$/.exec(x);
  const dd = a?.[1] ?? b?.[2], mm = a?.[2] ?? b?.[1], yy = a?.[3] ?? b?.[3], m = !mm ? 0 : /^\d+$/.test(mm) ? Number(mm) : MONTHS.indexOf(mm.slice(0, 3)) + 1;
  if (dd && m >= 1 && m <= 12) { const y = Number(t.slice(0, 4)), all = (yy ? [Number(yy)] : [y - 1, y, y + 1]).map((k) => `${k}-${two(m)}-${two(dd)}`).filter(isDay), far = (x: string) => { const k = daysBetween(t, x); return Math.abs(k) * ((back ? k > 0 : k < 0) ? 3 : 1); }; all.sort((p, q) => far(p) - far(q)); if (all[0]) return all[0]; }
  throw oops("bad", `${quote(s, 40)} is not a day the hub can read. Use today, tomorrow, friday, or a date like ${addDays(t, 3)}.`);
}
/** "18:00", "9pm", "9.30 pm", "noon" as a clock time, or "now". A bare "9" could be morning or evening, so it asks. */
export function readTime(s: string): string {
  const x = tidy(s).toLowerCase().replace(/^(at|by) /, "").replace(/ ?(uk|london)( time)?$/, ""); if (/^(now|right now|straight away|asap|immediately)$/.test(x)) return "now"; if (/^(noon|midday)$/.test(x)) return "12:00"; if (x === "midnight") return "00:00";
  const m = /^(\d{1,2})(?:[:.h](\d{2}))?(?::\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?$/.exec(x), h = Number(m?.[1]), min = m?.[2] ?? "00", half = m?.[3]?.[0];
  if (m && Number(min) < 60) {
    if (half && h >= 1 && h <= 12) return `${two((h % 12) + (half === "p" ? 12 : 0))}:${min}`;
    if (!half && h <= 23 && (m[2] || h > 12 || h === 0)) return `${two(h)}:${min}`;
    if (!half && h >= 1 && h <= 12) throw oops("bad", `${h} could be ${two(h % 12)}:00 or ${two((h % 12) + 12)}:00. Ask which one, then use a time like ${two((h % 12) + 12)}:00.`);
  }
  throw oops("bad", `${quote(s, 40)} is not a time the hub can read. Use a time like 18:00 or 9pm.`);
}
const MANY = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/**
 * Some days in a row, the way people say them: "next week", "last 7 days", "the next two weeks", "this weekend", "this month". A week starts on a Monday, and the last or the next 7 days
 * have today in them. Null: that is not what it says, so it is one day.
 */
export function readDays(d: Desk, s: string): { from: string; to: string } | null {
  const x = tidy(s).toLowerCase().replace(/^((in|over|for|on) )?(the )?/, ""), t = d.today, m = /^(?:(this|last|next|coming) )?(week|weekend|month)$/.exec(x), k = /^(last|past|next|coming) (\d{1,3}|[a-z]{3,5}) (day|week)s?$/.exec(x), move = m?.[1] === "last" ? -1 : m?.[1] === "next" ? 1 : 0;
  if (k) { const word = MANY.indexOf(k[2]!), many = (word >= 0 ? word : Number(k[2])) * (k[3] === "week" ? 7 : 1); return !many ? null : k[1] === "last" || k[1] === "past" ? { from: addDays(t, 1 - many), to: t } : { from: t, to: addDays(t, many - 1) }; }
  if (m?.[2] === "month") { const first = monthStart(addDays(`${t.slice(0, 7)}-15`, move * 30)); return { from: first, to: addDays(monthStart(addDays(first, 32)), -1) }; } if (!m) return null; const mon = addDays(weekStart(t), move * 7); return { from: m[2] === "week" ? mon : addDays(mon, 5), to: addDays(mon, 6) };
}
/** The same for days that have been, up to today: "last week", "this month", "monday", "2026-12-01". */
export function readSpan(d: Desk, s: string): { from: string; to: string } {
  const x = readDays(d, s); if (!x) { const day = readDay(d, s, true); return { from: day, to: day }; } if (x.from > d.today) throw oops("bad", `${quote(s, 40)} hasn't happened yet.`); return { from: x.from, to: x.to > d.today ? d.today : x.to };
}
export type When = Pick<ArgsOf<"post.move">, "at" | "day" | "time" | "now">;
/** The day and the time something has already: a post's own, else what its video is planned for. */
export interface Own { day: string | null; time: string | null }
export const ownTime = (d: Desk, v: Pick<T.Video, "planDate" | "planTime">, p?: { at: number | null }): Own => (p?.at != null ? { day: dayOf(p.at, d.space.tz), time: clockOf(p.at, d.space.tz) } : { day: v.planDate, time: v.planTime });
/**
 * When something should go out. Nothing said: undefined. "now": the moment somebody says yes.
 * A time alone keeps the day it has already, and a day alone keeps its time: "yes, but at 23:45" about a post for February means 23:45 in February, never tonight. Only a day that has gone by becomes today.
 */
export function readWhen(d: Desk, a: { day?: string; time?: string }, own: Own): { when: When; now: boolean } | undefined {
  const day = a.day?.trim() ? a.day : undefined, time = a.time?.trim() ? readTime(a.time) : undefined; if (!day && !time) return undefined; if (time === "now" || (!time && /^now$/i.test(day!.trim()))) return { when: { at: null }, now: true };
  const on = day ? readDay(d, day) : own.day && own.day >= d.today ? own.day : d.today, at = time ?? own.time; if (!at) throw oops("bad", `What time on ${d.day(on)}? Give the day and the time together, like 18:00.`);
  if (momentOf(on, at, d.space.tz) < d.now - 60_000) throw oops("bad", `${d.day(on)} ${at} has already gone by. It is ${d.when(d.now)} in London now.${day ? (time ? "" : " Say which time.") : " Say which day."}`); return { when: { day: on, time: at }, now: false };
}
/** A moment that has been, for something posted by hand. A time alone is the last time the clock said that. */
export function readPast(d: Desk, a: { day?: string; time?: string }): number | undefined {
  if (!a.day?.trim() && !a.time?.trim()) return undefined; const time = a.time?.trim() ? readTime(a.time) : null; if (time === "now" || (!time && a.day && readDay(d, a.day, true) === d.today)) return undefined;
  const said = a.day?.trim() ? readDay(d, a.day, true) : null, early = !said && momentOf(d.today, time ?? "12:00", d.space.tz) > d.now + 60_000, day = said ?? (early ? addDays(d.today, -1) : d.today), at = momentOf(day, time ?? "12:00", d.space.tz); if (at > d.now + 60_000) throw oops("bad", `${d.day(day)} ${time ?? "12:00"} hasn't happened yet.`); return at;
}

/* ---------------------------------------------------------------- accounts */
/** What people call a platform, the longest first so "facebook profile" wins over "facebook". */
const SITES: [string, Platform[]][] = [["facebook profile", ["facebook_profile"]], ["youtube shorts", ["youtube"]], ["instagram reels", ["instagram"]], ["facebook page", ["facebook_page"]], ["instagram", ["instagram"]], ["facebook", ["facebook_page", "facebook_profile"]], ["youtube", ["youtube"]], ["twitter", ["x"]], ["tiktok", ["tiktok"]], ["insta", ["instagram"]], ["reels", ["instagram"]], ["yt", ["youtube"]], ["ig", ["instagram"]], ["tt", ["tiktok"]], ["fb", ["facebook_page", "facebook_profile"]], ["x", ["x"]], ["practice", ["practice"]], ["pretend", ["practice"]]];
const FILLER = /\b(all|every|the|our|my|of|on|to|accounts?|groups?|channels?|ones?|platforms?|just|only)\b/g;
type Acc = Desk["accounts"][number];
/** Every account on a platform that takes this format, when only the platform was named: "tiktok", "all instagram accounts". Null when something else was said. For words that is what people mean; a post goes to the main ones (below). */
export function onPlatform(d: Desk, said: string, kind: Kind): Acc[] | null {
  const w = tidy(said).toLowerCase().replace(FILLER, " ").replace(/\s+/g, " ").trim(), site = SITES.find(([k]) => w === k || w === `${k}s`), on = site && !d.accounts.some((a) => tidy(a.name).toLowerCase() === w) ? d.accounts.filter((a) => site[1].includes(a.platform) && takes(a, kind)) : []; return on.length ? on : null;
}
export interface Picked { accounts: Acc[]; /** What was left out or could also have been meant, in words. */ notes: string[] }
/** Accounts by name, platform, group ("main"), a mix ("main tiktok", "Harry's Facebook") or "all". A platform or a group leaves out what can't take this format, and says so. */
export function pickAccounts(d: Desk, said: string[], kind?: Kind): Picked {
  const got = new Map<string, Acc>(), notes: string[] = [], all = d.accounts, real = all.filter((a) => a.platform !== "practice"), first = d.groups[0]; const low = (s: string | null | undefined) => tidy(s ?? "").toLowerCase().replace(/^@/, "");
  const take = (as: Acc[]) => { for (const a of as) got.set(a.id, a); }, many = (as: Acc[]) => { const can = kind ? as.filter((a) => takes(a, kind)) : as, not = as.filter((a) => !can.includes(a)); if (not.length) notes.push(`${list(not.map(place))} can't take a ${kind}, so ${not.length === 1 ? "it is" : "they are"} left out`); take(can); };
  /** An id, or a name exactly as the hub writes it. */
  const exact = (raw: string) => all.filter((a) => a.id === raw || tidy(a.name) === raw || low(place(a)) === low(raw)), group = (w: string) => d.groups.find((g) => low(g.name) === w) ?? (/^(main|usual)$/.test(w) ? first : undefined);
  const one = (raw: string) => {
    const w = low(raw).replace(/[()]/g, " ").replace(FILLER, " ").replace(/\s+/g, " ").trim(); if (!w || /^(everywhere|everything)$/.test(w)) return many(real);
    const g = d.groups.find((x) => low(x.name) === low(raw)) ?? group(w); if (g) return many(real.filter((a) => a.groupId === g.id)); const named = all.filter((a) => low(a.name) === low(raw) || (a.handle && low(a.handle) === low(raw))); if (named.length) return take(named);
    const site = SITES.find(([k]) => new RegExp(`\\b${k}s?\\b`).test(w)), rest = site ? w.replace(new RegExp(`\\b${site[0]}s?\\b`), " ").replace(/['\u2019]s\b/g, "").replace(/\s+/g, " ").trim() : "", there = site ? all.filter((a) => site[1].includes(a.platform)) : [];
    if (site && !there.length) throw oops("bad", `There is no ${line(raw, 40)} account in ${line(d.space.name, 40)}. There is: ${list([...new Set(real.map(place))])}.`);
    if (site && !rest) { const home = there.filter((a) => a.groupId === first?.id), use = home.length ? home : there, not = there.filter((a) => !use.includes(a)); many(use); if (not.length) notes.push(`also on ${line(raw, 40)}, not picked: ${not.map(place).join(", ")}`); return; }
    if (site) { const by = group(rest), hit = by ? there.filter((a) => a.groupId === by.id) : there.filter((a) => low(a.name) === rest || low(a.handle) === rest), near = hit.length ? hit : there.filter((a) => low(a.name).includes(rest)); if (near.length) return many(near); }
    const part = all.filter((a) => low(a.name).includes(w)); if (part.length === 1) return take(part);
    throw oops("bad", part.length ? `${quote(raw, 40)} could be ${either(part.map(place))}. Say which.` : `There is no account, group or platform called ${quote(raw, 40)}. There is: ${list([...new Set([...d.groups.map((x) => line(x.name, 40)), ...real.map(place)])])}.`);
  };
  // A name can hold an "and" or a comma itself, so the whole of it is tried first.
  const parts = new Set<string>(); for (const s of new Set(said.map(tidy).filter(Boolean))) { const whole = exact(s); if (whole.length) take(whole); else for (const raw of s.split(/ ?[,;&+] ?| and /)) if (raw) parts.add(raw); }
  if (parts.size > 60) throw oops("bad", "That is a lot of accounts. Name 60 at most, or a group like main."); for (const raw of parts) { const as = exact(raw); if (as.length) take(as); else one(raw); }
  return { accounts: [...got.values()], notes };
}

/* ---------------------------------------------------------------- the lists */
/**
 * A kind of hook or an audience, as it stands on the list: "a question hook" is Question and "kids" is Kids and Roblox. What isn't there is asked about: somebody's
 * Claude once put the opening line of a video here, and the results went on naming it as a kind of hook nobody had tried yet. `sure`: the person wants a new one.
 */
export function theWord(d: Desk, kind: "hook" | "audience", said: string, own: string, sure = false): string {
  const x = tidy(said), low = x.toLowerCase(), bare = (s: string) => tidy(s).toLowerCase().replace(/^an? /, "").replace(/ hooks?$/, "").replace(/s$/, ""), all = d.basics.choices[kind], same = all.find((v) => v.toLowerCase() === low); if (same || sure) return same ?? x;
  const like = all.filter((v) => bare(v) === bare(x)), start = like.length || bare(x).length < 3 ? like : all.filter((v) => bare(v).startsWith(bare(x))); if (start.length === 1) return start[0]!;
  const there = all.slice(0, 30).map((v) => line(v, 40)), what = kind === "hook" ? "a kind of hook" : "an audience on the list"; if (!all.length) throw oops("bad", `${line(d.space.name, 40)} has no ${kind === "hook" ? "kinds of hook" : "audiences"} yet. If the person wants ${quote(x, 60)} as the first, send it again with new_kind: true.`);
  throw oops("bad", `${quote(x, 100)} is not ${what}. There is: ${there.join(", ")}${all.length > there.length ? ` and ${all.length - there.length} more` : ""}.${kind === "hook" ? ` An opening line goes in ${own}.` : ""} Nothing was saved. If the person wants a new one, send it again with new_kind: true.`);
}

/* ---------------------------------------------------------------- videos and links */
export interface Spot { what: "video" | "page" | "board" | "swipe" | "screen"; id: string; tab: string | null }
/** One of the hub's own addresses, or null. A link into another profile is refused, so two profiles never mix. */
export function readLink(d: Desk, s: string): Spot | null {
  let u: URL; try { u = new URL(s.trim()); } catch { return null; } if (u.origin !== new URL(d.site).origin) return null;
  const [, handle = "", what = "", id = ""] = u.pathname.split("/"); if (handle && handle !== d.space.handle) throw oops("no", `That link is in another profile (${line(handle, 40)}). This is ${line(d.space.name, 40)}.`);
  if ((what === "video" || what === "page" || what === "board") && id) return { what, id: decodeURIComponent(id), tab: u.searchParams.get("tab") }; const open = u.searchParams.get("open"); return what === "swipe" && open ? { what: "swipe", id: open, tab: null } : { what: "screen", id: what, tab: null };
}
/**
 * The video somebody means. `sure`: only an exact number, id, link or title counts, for things that can't be taken back.
 * Otherwise a few words of the title are enough when only one video fits. `back`: it is about bringing one back, so the ones that were put away count too.
 */
export function theVideo(d: Desk, said: string, sure = false, back = false): T.VideoCard {
  const at = readLink(d, said); if (at && at.what !== "video") throw oops("bad", "That link is not a video's page."); const q = at?.id ?? tidy(said).replace(/^(the )?(video|number|no\.?) (?=\S*\d)/i, "").replace(/^v0*(\d{1,5})$/i, "$1"); if (!q) throw oops("bad", "Say which video.");
  const r = d.ask("video.find", { q: q.slice(0, 300) }); if (r.video) return r.video; if (r.close.length === 1 && !sure && !back) return r.close[0]!;
  // Somebody who asks for one that was put away should hear that, not that it never was.
  const words = tidy(q).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !/^(the|video|short|long|static|one|about|and|of)$/.test(w)), away = words.length && (back || !r.close.length) ? d.ask("videos.list", { archived: true }).filter((v) => words.every((w) => v.title.toLowerCase().includes(w))).slice(0, 6) : [];
  if (away.length === 1 && back) return away[0]!; if (away.length === 1) throw oops("gone", `${called(away[0]!)} was put away.${d.may("video.archive") ? ` To bring it back: save_video with video "${away[0]!.kind} ${away[0]!.code}" and away false.` : ""}`);
  if (away.length) throw oops("gone", part(`${r.why} These were put away. Say which, by its number:`, away.map((v) => videoLine(d, v)))!);
  const near = r.close.length ? [] : nearest(q, d.ask("videos.list", {}), (v) => v.title); throw oops("gone", r.close.length ? `${r.why} It could be ${either(r.close.map((v) => called(v, 60)))}. Use its number.` : near.length ? `${r.why} The nearest: ${either(near.map((v) => called(v, 60)))}. Use its number.` : `${r.why} Use find to look for it.`);
}
/** The words that say something about a title. Nobody is looking for "the". */
const wordsOf = (s: string): string[] => [...new Set(tidy(s).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => (w.length > 2 || /\d/.test(w)) && !/^(the|and|for|with|from|that|this|was|were|are|who|what|how|why|when|our|one|about|video|short|long|static)$/.test(w)))];
/** How many letters have to change to make one word the other. */
function lettersOff(a: string, b: string): number { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]!; }
const alike = (a: string, b: string): number => (a === b ? 1 : a.length < 4 || b.length < 4 ? 0 : a.startsWith(b) || b.startsWith(a) ? 0.9 : Math.abs(a.length - b.length) <= 2 && lettersOff(a, b) <= (Math.min(a.length, b.length) > 5 ? 2 : 1) ? 0.8 : 0);
/** What comes closest to a few words, for when nothing has them all: by the words they share, also with a letter wrong. A word that stands in half the titles counts for little. */
export function nearest<X>(said: string, all: readonly X[], text: (x: X) => string, most = 3): X[] {
  const words = wordsOf(said.slice(0, 200)).slice(0, 12), rows = words.length ? all.map((x) => ({ x, has: wordsOf(text(x)) })) : [], hits = words.map((w) => rows.map((r) => Math.max(0, ...r.has.map((y) => alike(w, y))))), rare = hits.map((h) => 1 / Math.log2(2 + h.filter(Boolean).length));
  const got = rows.map((r, i) => ({ x: r.x, n: hits.reduce((sum, h, k) => sum + h[i]! * rare[k]!, 0) })).filter((r) => r.n > 0).sort((x, y) => y.n - x.n); return got.filter((r) => r.n >= got[0]!.n / 2).slice(0, most).map((r) => r.x);
}
/** One of a video's versions: "3", "v3", "version 3", "latest", "approved", or its id. */
export function theVersion(v: T.VideoCard, versions: readonly T.VersionView[], said: string | undefined): T.VersionView | null {
  const x = tidy(said ?? "").toLowerCase(); if (!x || x === "latest" || x === "newest") return versions[0] ?? null; if (x === "approved") { const a = versions.find((r) => r.id === v.approvedVersionId); if (!a) throw oops("bad", `No version of ${called(v)} has been approved yet.`); return a; }
  const k = /^(?:v|version)? ?(\d{1,3})$/.exec(x)?.[1], hit = versions.find((r) => r.id === said!.trim() || (k && r.n === Number(k))); if (!hit) throw oops("bad", versions.length ? `${called(v)} has no version ${line(said, 20)}. It has ${list(versions.map((r) => String(r.n)).reverse())}.` : `${called(v)} has no finished version yet.`); return hit;
}
