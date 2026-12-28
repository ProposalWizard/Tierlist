/**
 * The words that go with a post, the way a chat gives them. One shape for save_video, prepare_post and change_post: a set for everybody, and under "for" only what differs
 * on a platform or an account. What people's Claudes write by themselves is understood too: a platform's name straight inside words, or a list of sets with accounts.
 */
import { oops, z } from "../../core/kit";
import { checkTarget } from "../../../shared/checks";
import { PLATFORM } from "../../../shared/lists";
import type * as T from "../../../shared/types";
import { cleanTags, limitsFor, readTags, type Words } from "../../../shared/words";
import { dots, line, list, places, quote, quoteLines, type Desk } from "./kit";
import { onPlatform, pickAccounts } from "./pick";
import { live } from "./show";

type Acc = Desk["accounts"][number];
/** What one account gets of its own. `wide`: only its platform was named, so nobody asked for exactly this one. `usual`: it goes back to the words everybody has. Its settings stay: nobody should find a video public that was unlisted before. */
export interface Own { a: Acc; words: Words | null; options: T.PostOptions | null; wide: boolean; usual?: boolean }
export interface Given { all: Words | null; own: Own[]; /** Accounts that were named and can't take this format. */ notes: string[] }

/** The input as a model sees it. It is read here and not by its schema, so whoever writes it another way hears what it takes. */
export const zWords = (says: string) => z.any().meta({ type: "object", description: says }).optional();
const TAKES = "words takes title, caption, hashtags (list), first_comment, link and tags (list, for YouTube's search). What differs somewhere goes under for: {caption: \"…\", for: {tiktok: {caption: \"…\"}}}.";
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
/** YouTube calls the caption a description, and so does everybody who writes one for it. */
const NAMES = new Map<string, keyof Words>([["title", "title"], ["caption", "caption"], ["description", "caption"], ["hashtags", "hashtags"], ["firstcomment", "firstComment"], ["link", "link"], ["tags", "tags"], ["searchtags", "tags"]]);
/** Another way to say "for everybody". */
const EVERYBODY = /^(all|all accounts|everyone|everybody|everywhere|default|general|usual|base|(the )?(rest|others))$/i;

interface Raw { names: string[] | null; words: Words | null; options: T.PostOptions | null; usual?: boolean }
function read(x: unknown, names: string[] | null = null): Raw[] {
  if (names && (x == null || typeof x === "string")) { if (x == null || /^(the )?(usual|same|default)( ones| words)?$/i.test(x.trim())) return [{ names, words: null, options: null, usual: true }]; throw oops("bad", `For ${line(names.join(", "), 60)}, say which words: {caption: "…"}. "usual" gives it the same words as everybody.`); }
  if (typeof x === "string") { try { x = JSON.parse(x); } catch { /* Then it is only text, and that is said below. */ } } if (Array.isArray(x)) return x.flatMap((s) => read(s, names)); if (!isObj(x)) throw oops("bad", TAKES);
  const w: Record<string, unknown> = {}, more: Raw[] = []; let options: T.PostOptions | null = null;
  for (const [k, v] of Object.entries(x)) {
    if (v == null) continue; const key = k.toLowerCase().replace(/[^a-z]/g, ""), to = NAMES.get(key);
    if (key === "accounts" || key === "account") { names = (Array.isArray(v) ? v : [v]).map(String); continue; }
    if (key === "for") { if (Array.isArray(v)) more.push(...v.flatMap((s) => read(s))); else if (isObj(v)) more.push(...Object.entries(v).flatMap(([n, s]) => read(s, [n]))); else throw oops("bad", TAKES); continue; }
    if (key === "settings") { if (!isObj(v)) throw oops("bad", "settings are names with values, like {visibility: \"unlisted\"}."); if (Object.keys(v).length) options = v as T.PostOptions; continue; }
    if (!to) { if (isObj(v)) { more.push(...read(v, [k])); continue; } throw oops("bad", `words has no ${quote(k, 40)}. ${TAKES}`); }
    if (to in w) throw oops("bad", to === "caption" ? "caption and description are the same thing here. Give one." : `The ${to} is in words twice. Give it once.`);
    if (to === "hashtags" || to === "tags") { const l = (Array.isArray(v) ? v : typeof v === "string" && to === "tags" ? v.split(",") : [v]).filter((s) => typeof s === "string" || typeof s === "number").map(String); w[to] = to === "hashtags" ? cleanTags(l.flatMap(readTags)) : l.map((s) => s.trim()).filter(Boolean); }
    else if (typeof v === "string" || typeof v === "number") w[to] = String(v); else throw oops("bad", `${k} in words has to be text.`);
  }
  if (!names) { if (options) throw oops("bad", "Say which accounts those settings are for."); return [...(Object.keys(w).length ? [{ names, words: w as Words, options }] : []), ...more]; }
  if (!Object.keys(w).length && !options && !more.length) throw oops("bad", `Say which words are different on ${line(names.join(", "), 60)}. ${TAKES}`); return [{ names, words: Object.keys(w).length ? (w as Words) : null, options }, ...more];
}
/** Which words are for everybody and which for whom. Nothing given is null. A platform's name means every account there, an account's own name wins over it. */
export function givenWords(d: Desk, v: { kind: T.Video["kind"] }, x: unknown): Given | null {
  if (x == null || (Array.isArray(x) && !x.length) || (isObj(x) && !Object.keys(x).length)) return null; let all: Words | null = null; const own = new Map<string, Own>(), notes: string[] = [], put = (as: Acc[], r: Raw, wide: boolean) => {
    for (const a of as) { const was = own.get(a.id); own.set(a.id, r.usual ? { a, words: null, options: null, wide, usual: true } : { a, words: r.words ? { ...was?.words, ...r.words } : (was?.words ?? null), options: r.options ? { ...was?.options, ...r.options } : (was?.options ?? null), wide: wide && (was?.wide ?? true) }); }
  };
  const named: { r: Raw; names: string[] }[] = [];
  for (const r of read(x)) {
    const everybody = !r.names?.length || r.names.every((s) => EVERYBODY.test(s.trim())); if (everybody && r.words) all = Object.assign(all ?? {}, r.words); if (!r.names?.length) continue; if (everybody) { if (r.options) named.push({ r: { ...r, words: null }, names: ["all"] }); continue; } const rest: string[] = []; for (const s of r.names.map((n) => n.replace(/_/g, " "))) { const on = onPlatform(d, s, v.kind); if (on) put(on, r, true); else rest.push(s); } if (rest.length) named.push({ r, names: rest });
  }
  for (const { r, names } of named) { const p = pickAccounts(d, names, v.kind); notes.push(...p.notes); put(p.accounts, r, false); }
  return { all, own: [...own.values()], notes };
}
/** Keeps them with the video, so every post of it starts with them. */
export function keepWords(d: Desk, videoId: string, g: Given | null, options = true): void {
  if (!g || (!g.all && !g.own.length)) return; const own = g.own.map((o) => ({ accountId: o.a.id, ...(o.usual ? { words: null } : { ...(o.words ? { words: o.words } : {}), ...(options && o.options ? { options: o.options } : {}) }) }));
  d.ask("words.save", { videoId, ...(g.all ? { words: g.all } : {}), ...(own.length ? { accounts: own } : {}) });
}

/** The words themselves, short: enough to see that the right ones are there. `given`: what was just said, so what only stayed is marked. */
export function wordsShort(w: Words, o: { given?: Words | null; own?: boolean; most?: number } = {}): string[] {
  const most = o.most ?? 200, stay = (k: keyof Words) => (o.given && !(k in o.given) ? " (as before)" : ""), tags = cleanTags(w.hashtags), text = (k: "caption" | "firstComment" | "title", name: string, l = most) => w[k] && `${name}: ${quoteLines(w[k], l)}${stay(k)}`;
  return [w.title ? text("title", "title", 600) : !o.own && "title: the video's own", w.caption ? text("caption", "caption") : !o.own && "caption: none yet", tags.length ? `hashtags: ${tags.map((t) => `#${t}`).join(" ")}${stay("hashtags")}` : !o.own && "hashtags: none yet", text("firstComment", "first comment"), w.link && `link: ${line(w.link, 300)}${stay("link")}`, w.tags?.length && `search tags (YouTube): ${line(w.tags.join(", "), 300)}${stay("tags")}`].filter((s): s is string => !!s);
}
/** The accounts that have words of their own for a video. Those with the same ones stand together. */
export function ownWords(d: Desk, videoId: string): { as: Acc[]; words: Words }[] {
  const got = new Map<string, { as: Acc[]; words: Words }>(); for (const [id, o] of Object.entries(d.ask("words.get", { videoId }).accounts)) { const a = d.accounts.find((x) => x.id === id), k = JSON.stringify(o.words); if (!a || !o.words) continue; const was = got.get(k); if (was) was.as.push(a); else got.set(k, { as: [a], words: o.words }); }
  const at = (a: Acc) => d.accounts.indexOf(a), all = [...got.values()]; for (const o of all) o.as.sort((x, y) => at(x) - at(y)); return all.sort((x, y) => at(x.as[0]!) - at(y.as[0]!));
}
/** What a platform would refuse or leave out of the words somebody just gave it. Better now than when the post is made ready. The words for everybody are fitted to each place by themselves. */
function wontFit(d: Desk, v: T.VideoCard, own: Own[]): string[] {
  const mine = own.filter((o) => o.words); if (!mine.length) return []; const all = d.ask("words.first", { videoId: v.id, accountIds: mine.map((o) => o.a.id) }), silent = [...new Set(mine.filter((o) => o.words!.title && !limitsFor(o.a.platform, v.kind).hasTitle).map((o) => PLATFORM[o.a.platform].name))];
  return [...new Set([...mine.flatMap((o) => checkTarget({ platform: o.a.platform, name: places([o.a]), kind: v.kind, how: o.a.how, connected: true, words: all[o.a.id] ?? {}, files: [] }).filter((p) => p.level === "stop" || p.where === "hashtags").map((p) => p.text)), ...(silent.length ? [`${list(silent)} ${silent.length > 1 ? "show" : "shows"} no title on a ${v.kind}. What should be read there goes in the caption.`] : [])])];
}
/** What is kept with a video now, after somebody changed it, and what that does to posts that are there already. */
export function wordsKept(d: Desk, v: T.VideoCard, g: Given): string {
  const own = ownWords(d, v.id), posts = d.ask("posts.list", { videoId: v.id, states: ["draft", "approved", "sending"], limit: 20 }), at = (p: T.PostView) => (p.at ? ` (${d.mid(p.at)})` : ""), drafts = posts.filter((p) => p.state === "draft"), booked = posts.filter((p) => p.state !== "draft"), hand = drafts[0] ? live(drafts[0]).filter((t) => t.edited).map((t) => t.account) : [];
  return ["Words to post with, kept with the video now:", ...wordsShort(v.words ?? {}, { given: g.all ?? {} }), ...own.slice(0, 8).map((o) => `Only on ${places(o.as)}: ${dots(...wordsShort(o.words, { own: true }))}`), own.length > 8 && `and ${own.length - 8} more with words of their own`,
    ...g.notes.map((x) => `${x[0]!.toUpperCase()}${x.slice(1)}.`), ...wontFit(d, v, g.own),
    drafts.length > 0 && `The post that waits for a yes${at(drafts[0]!)} takes them over${hand.length ? `, but not on ${places(hand)}: a person typed the words there by hand` : ""}. Show it again before the yes.`, booked.length > 0 && `The booked post${at(booked[0]!)} keeps the words it has.${d.may("post.words") ? " change_post changes those, and then it needs a new yes." : ""}`].filter(Boolean).join("\n");
}
