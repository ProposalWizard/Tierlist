/**
 * TikTok and X, through the posting service. What it does is written up in docs/providers-zernio.md. Nothing here has met a real
 * account yet, and ASSUMED marks each place where that document doesn't say it in so many words.
 *
 * Why a post can't go out twice, and can't get lost:
 *  1. The post is made there at its time and not before ("publish now"). Nothing of ours ever waits there on a timer, so what was
 *     cancelled or moved in the hub can't go out by itself.
 *  2. Before that request, its exact words and our own name for it (`ref`) are written down. The name is also the request's
 *     Idempotency-Key, so asking again is answered with the same post, not with a second one.
 *  3. When an answer got lost, we look for our name there, never for words that look like ours. Until it is found, only the very same
 *     request may go again. "Not there" counts as a no only a quarter of an hour after the last time it was asked for.
 *  4. A new go, with a new name, never starts by itself once something was asked for, only when a person says so. Unless there was a clear
 *     no, the sentence they read says where to look first, and the hub looks once more itself before it sends.
 *  5. What has to be stopped (a held post, a day's limit used up) is taken back there before the hub calls it failed.
 * One step makes 4 calls at the most, and one reading of the numbers 8 (Cloudflare's free plan, see ../engine.ts).
 */
import { settle, yesStands } from "../../core/posts";
import { newId } from "../../core/kit";
import { addDays, clockOf, dayOf } from "../../../shared/time";
import { idFromLink, siteOf } from "../../../shared/link";
import { PLATFORM, type Kind, type Platform, type TargetState } from "../../../shared/lists";
import { TOO_LATE } from "../../../shared/post";
import type * as T from "../../../shared/types";
import type { Engine } from "../engine";
import { Lost, Plain, type Adapter, type Going, type Next, type Step, type Syncing, type Undone } from "../platform";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, BASE = "https://api.zernio.com/v2";
/** What was asked for counts as out for this long, unless somebody clearly refused it: the service and the platforms can be minutes behind. Until then "not there" and "something went wrong" are no answer. */
const SETTLED = 15 * MIN;
/** The service remembers a request's name for 24 hours. After that the same name could make a second post. */
const NAME_LIVES = 23 * HOUR;
/** The service's word for each place. */
export const THERE: Partial<Record<Platform, string>> = { tiktok: "tiktok", x: "twitter" };

/* ------------------------------------------------ talking to it */
type J = Record<string, unknown>;
export interface No { ok: false; status: number; code: string; message: string; details: J; /** Milliseconds it asks us to wait. */ wait: number | null; /** It says that the same request may work later. */ retry?: boolean }
export type Said<V> = { ok: true; status: number; v: V; at: string | null } | No;
export interface Line { key: string; host(real: string): string; fetch(url: string, init?: RequestInit, seconds?: number): Promise<Response> }
export interface Leg { platform?: string; accountId?: string; status?: string; publishedAt?: string | null; platformPostId?: string | null; platformPostUrl?: string | null; error?: { message?: string; category?: string; source?: string } | null; hold?: { reason?: string } | null; deferral?: { reason?: string; estimatedPublishAt?: string } | null; removedFromPlatformAt?: string | null; platformOptions?: { draft?: boolean; privacyLevel?: string } | null }
export interface There { id: string; status: string; externalId?: string | null; content?: string | null; mediaItems?: { type?: string }[]; platforms?: Leg[] }
export interface AccountThere { id: string; platform: string; profileId: string; platformUserId?: string | null; username?: string | null; displayName?: string | null; profilePicture?: string | null; profileUrl?: string | null; status: string; needsReconnection?: boolean; followersCount?: number | null; xCapabilities?: { analytics?: boolean } | null }
export interface Page<R> { data?: R[]; pagination?: { nextCursor?: string | null; hasMore?: boolean }; meta?: { analyticsOff?: string[] } }

/** One question. Never throws: no answer at all has status 0. */
export async function ask<V = J>(l: Line, method: "GET" | "POST" | "DELETE", path: string, o: { q?: Record<string, string | number | undefined>; body?: J; key?: string } = {}): Promise<Said<V>> {
  const q = new URLSearchParams(Object.entries(o.q ?? {}).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])), url = `${l.host(BASE + path)}${q.size ? `?${q}` : ""}`, none: No = { ok: false, status: 0, code: "no_answer", message: "", details: {}, wait: null };
  let r: Response, text: string; try { r = await l.fetch(url, { method, redirect: "manual", headers: { authorization: `Bearer ${l.key}`, accept: "application/json", ...(o.body ? { "content-type": "application/json" } : {}), ...(o.key ? { "idempotency-key": o.key } : {}) }, ...(o.body ? { body: JSON.stringify(o.body) } : {}) }, 45); text = await r.text(); }
  catch (x) { console.warn("posting service", method, path.split("/")[1], x instanceof Error ? x.name : "no answer"); return none; }
  let j: J | null = null; try { const v = JSON.parse(text) as unknown; if (v && typeof v === "object") j = v as J; } catch { /* not JSON: an error page on the way */ }
  if (r.ok && j) return { ok: true, status: r.status, v: j as V, at: r.headers.get("location") };
  // A good answer that can't be read, or being sent somewhere else, is as good as no answer: it may have done its work.
  if (r.status < 400) return none;
  const e = (j?.error ?? {}) as { code?: unknown; message?: unknown; details?: unknown; retryable?: unknown }, d = (e.details && typeof e.details === "object" ? e.details : {}) as J, secs = Number(r.headers.get("retry-after") ?? d.retryAfterSeconds);
  return { ok: false, status: r.status, code: typeof e.code === "string" ? e.code : `http_${r.status}`, message: typeof e.message === "string" ? e.message : "", details: d, wait: Number.isFinite(secs) && secs > 0 ? Math.min(secs, 3600) * SEC : null, retry: e.retryable === true };
}
/** Nobody can tell from this answer whether the request did its work. */
const unclear = (r: No) => r.status === 0 || r.status === 408 || r.status >= 500;
export const rowsOf = <R>(p: Page<R>): R[] => (Array.isArray(p.data) ? p.data : []);
const nextOf = (p: Page<unknown>) => (p.pagination?.hasMore === false ? undefined : (p.pagination?.nextCursor ?? undefined));
async function line(e: Engine): Promise<Line | null> { const k = await e.app<{ key: string }>("service"); return k?.key ? { key: k.key, host: (r) => e.host(r), fetch: (u, i, s) => e.fetch(u, i, s) } : null; }

/* ------------------------------------------------ sentences */
export const NO_KEY = "The hub doesn't have its posting service key. Add it on Settings, App keys.";
const BAD_KEY = "The posting service doesn't take the hub's key. Put in a new one on Settings, App keys.";
const PAY = "The posting service needs a payment method. Harry can add one on its website.";
const BALANCE = "The money for X at the posting service is used up. Harry can add some on its website.";
const QUIET = "The posting service didn't answer.", BUSY = "The posting service was too busy.";
/** Words from outside, short enough to show and without the service's name. They are shown as text, never as a page. */
export const theirs = (s: unknown) => (typeof s === "string" ? s : "").replace(/[\u0000-\u001f\u007f<>]+/g, " ").replace(/https?:\/\/\S+/g, "").replace(/\bzernio('s)?\b/gi, (_m, own?: string) => `the posting service${own ?? ""}`).replace(/\s+/g, " ").trim().slice(0, 240);
const signedOut = (at: string, name: string) => `${at} signed the hub out of ${name}. Connect it again on Accounts.`, parked = (name: string) => `The posting service has parked ${name}. Harry can switch it on again on its website.`;
const ifThere = (at: string) => `If it is on ${at}, press "I posted it myself" and paste its link.`, unseen = "Until then the hub can't see whether this is out.", NOT_SENT = ", so this has not gone out", NOT_OUT = `The posting service didn't answer${NOT_SENT}.`;
/**
 * For everything that was asked for and that nobody clearly refused: it may be about this very post, so looking comes before any other advice. While
 * a step may be live the engine adds "look on …" itself. The hub also searches for those words: with them a new post of the same video warns people.
 */
const lookFirst = (at: string, then: string) => `Look on ${at} first: if it is there, press "I posted it myself" and paste its link. If not, ${then}`;
/** They have it already. Somebody tries again by themselves on the way there, and the first try may have worked. */
const HAS_IT = /duplicate/i;
interface Bad { fail: string; lost?: boolean }
/** What a clear no means for a person. Money and keys wait for one: they are never tried again by themselves. */
export function refusal(r: No, a: { platform: Platform; name: string }): Bad {
  const at = PLATFORM[a.platform].name, said = theirs(r.message).replace(/[.\s]+$/, ""), change = "Change it, or post it by hand.";
  switch (r.code) {
    case "account_not_found": return { fail: `${a.name} isn't at the posting service any more. Connect it again on Accounts.`, lost: true };
    case "reconnect_required": case "account_disconnected": return { fail: signedOut(at, a.name), lost: true };
    case "account_parked": return { fail: parked(a.name) };
    case "account_restricted": return { fail: `${at} has put a limit on ${a.name}. Open ${at} to see why.` };
    case "insufficient_balance": return { fail: BALANCE };
    case "free_tier_exceeded": return { fail: "The posting service has 2 accounts for free. For one more it needs a payment method. Harry can add one on its website." };
    case "insufficient_permissions": case "account_read_only": return { fail: "The hub's key isn't allowed to do this at the posting service. Make a key with all rights on its website, and put it in on Settings, App keys." };
    case "platform_api_error": return { fail: `${at} refused it${said ? `: ${said}` : ""}. ${HAS_IT.test(said) ? lookFirst(at, "change the words a little.") : change}` };
  }
  if (r.status === 401) return { fail: BAD_KEY }; if (r.status === 402 || r.code === "payment_required" || r.code === "usage_limit_reached" || r.code === "workspace_billing_required") return { fail: PAY };
  if (r.status === 429) return { fail: BUSY }; if (unclear(r)) return { fail: QUIET };
  return { fail: said ? `The posting service refused it: ${said}. ${change}` : `The posting service refused it. ${change}` };
}
/** The same, before anything was sent. No answer, or "come back later", is worth another try by itself. */
const refused = (g: Going, r: No): Bad & { retry?: boolean; again?: number } => (unclear(r) || r.status === 429 ? { fail: r.status === 429 ? `The posting service was too busy${NOT_SENT}.` : NOT_OUT, retry: true, ...(r.wait ? { again: g.e.now + r.wait } : {}) } : refusal(r, g.account));

/* ------------------------------------------------ one post */
interface Way {
  /** Which go this is. */ n?: number;
  /** Our own name for this go, and exactly what was sent under it, so that sending it again is the very same request. */ ref?: string; body?: J;
  /** How its words start, as sent. A photo post has two: the short title and the words under it. */ say?: string[];
  /** When it was first sent. From here on it may be live, until the service says otherwise. */ asked?: number;
  /** When it was last sent, how often, and the last time that nobody answered. Whoever presses Try again starts a new round (`from`) of the same request. */ last?: number; sent?: number; open?: number; from?: number;
  /** A later try of the same go got a clear no, but an earlier one may still have come in. This is what the person reads then. `clear`: there was no earlier one that nobody answered. */ no?: Bad & { clear?: boolean };
  /** The service knows this name, but doesn't show the post: never send it again. */ stuck?: boolean;
  /** Looked for, long enough after the last try: it never came in. */ gone?: boolean; /** …but nobody ever said no to it. So whatever goes wrong next, the sentence says where to look. */ doubt?: boolean;
  /** The service's own number for the post. */ id?: string;
  /** Since when it is out, but without its link. */ out?: number;
  /** It is being taken back there. Then this is what the person reads. */ back?: Bad;
  /** This go is over and nothing went out. What the person reads, and since when. */ over?: Bad & { at: number };
  /** …but nobody can really tell, so it may be live. */ unsure?: boolean;
  /** The fresh look at the account that was asked for, before another go. */ look?: { at: number; job: string | null };
  /** A post with the same words that the person was already asked about. */ shown?: string;
}
const nameOf = (g: Pick<Going, "account">) => PLATFORM[g.account.platform].name;
const without = (s: Way, ...ks: (keyof Way)[]): Step => Object.fromEntries(Object.entries(s).filter(([k, v]) => v !== undefined && !ks.includes(k as keyof Way)));
/** Something was asked for, and the service hasn't said that it failed or never came in. */
const mayBeLive = (s: Way) => !!s.asked && !s.gone && (!s.over || !!s.unsure);
/** The yes, asked again: only that lets a request go a second time. */
const wanted = (g: Going) => g.e.within((c) => { const q = c.t.posts.get(c.t.targets.get(g.target.id)?.postId ?? ""); return !!q && q.approvedPrint === g.post.approvedPrint && yesStands(c, q); });
/** How soon to look again. Often at first, then less: the service allows 60 questions a minute for everything together. */
const soon = (since: number) => (since < MIN ? 6 * SEC : since < 5 * MIN ? 15 * SEC : since < 20 * MIN ? MIN : since < 2 * HOUR ? 5 * MIN : 20 * MIN);
/** How long to wait after a request that got no answer. */
const pause = (sent: number) => [5 * SEC, 15 * SEC, 30 * SEC, MIN, 2 * MIN, 5 * MIN][Math.min(Math.max(sent, 1), 6) - 1]!;
const TAKES: Record<string, RegExp> = { tiktok: /^video\/(mp4|quicktime|webm|x-m4v)$|^image\/(jpeg|png|webp)$/, x: /^video\/(mp4|quicktime|x-m4v)$|^image\/(jpeg|png|webp|gif)$/ };

/** Why this can't go out as it is, or null. Choices the service would quietly ignore are a reason to stop, not to guess. */
export function cannot(g: Pick<Going, "account" | "options" | "files" | "post" | "version">): string | null {
  const p = g.account.platform, o = g.options, at = nameOf(g); if (!THERE[p]) return "This account can't post by itself. Post it by hand."; if (!g.files.length || g.files.length < g.version.files.length) return "The video file is missing. Upload it again.";
  if (o.visibility && o.visibility !== "public") return `${at} posts from the hub are always public. Set this one to public, or post it by hand.`;
  if (p === "tiktok" && g.post.kind === "static" && o.ai) return "TikTok doesn't take the AI label on photo posts from the hub. Take the label off, or post it by hand.";
  if (g.files.length > 1 && g.files.some((f) => f.type === "image/gif")) return `${at} takes a GIF only by itself. Take the other pictures out, or change the GIF into a PNG.`;
  const odd = g.files.find((f) => !TAKES[p]!.test(f.type)); return odd ? `${at} doesn't take this kind of file (${(/\.([a-z0-9]+)$/i.exec(odd.name)?.[1] ?? odd.type).toUpperCase()}). Export it as ${odd.kind === "image" ? "a JPG or PNG" : "an MP4"}.` : null;
}
/** The cover picture that was part of the yes, if TikTok can take it. */
function coverOf(g: Going): string | null { const f = g.video.coverId ? g.e.t.files.get(g.video.coverId) : null; return f?.state === "ready" && /^image\/(jpeg|png|webp)$/.test(f.type) && (f.bytes ?? 0) <= 20 * 1024 ** 2 ? g.e.link(f) : null; }
/** The exact request. Every choice is spelled out, so a changed default over there can't change our posts. */
export function bodyOf(g: Going, ref: string): J {
  const tt = g.account.platform === "tiktok", o = g.options, photo = g.post.kind === "static", login = g.login as { accountId: string };
  const media = g.files.slice(0, photo ? 35 : 1).map((f) => ({ type: f.type === "image/gif" ? "gif" : f.type.startsWith("image/") ? "image" : "video", url: g.e.link(f) })), film = media[0]?.type === "video", cover = tt && film ? coverOf(g) : null;
  const choices: J = tt
    ? { privacyLevel: "PUBLIC_TO_EVERYONE", allowComment: o.comments !== false, commercialContentType: "none", contentPreviewConfirmed: true, expressConsentGiven: true,
        ...(film ? { allowDuet: o.duet !== false, allowStitch: o.stitch !== false, videoMadeWithAi: !!o.ai, ...(cover ? { thumbnailUrl: cover } : o.coverAt != null ? { videoCoverTimestampMs: Math.round(o.coverAt * 1000) } : {}) } : { description: g.text.text, photoCoverIndex: 0, autoAddMusic: true }) }
    : { madeWithAi: !!o.ai, ...(film && (g.version.seconds ?? 0) > 140 ? { longVideo: true } : {}) };
  // ASSUMED: for a TikTok photo post, `content` is its short title and `platformOptions.description` the words under it.
  const words = tt && !film ? g.text.title : g.text.text;
  return { ...(words ? { content: words } : {}), mediaItems: media, publishNow: true, externalId: ref, platforms: [{ platform: THERE[g.account.platform], accountId: login.accountId, platformOptions: choices }] };
}
/** The start of the words, in a shape that survives how a platform shows them. */
const start60 = (t: unknown) => String(t ?? "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").slice(0, 60);
/** Would it still be the same post? The links to the files get a new signature every day, so those don't count. */
const same = (a: J | undefined, b: J) => { const plain = (x: J) => JSON.stringify(x, (k, v) => (/url$/i.test(k) && typeof v === "string" ? v.split("?")[0] : (v as unknown))); return !!a && plain(a) === plain(b); };
/** The post's id, wherever the answer keeps it. ASSUMED: "due now" is answered with the post itself; a job is understood too. */
function idIn(r: Extract<Said<J>, { ok: true }>): string | null {
  const v = r.v as { id?: unknown; post?: { id?: unknown }; result?: { postId?: unknown } }, of = (x: unknown) => (typeof x === "string" && x ? x.replace(/^job_post_/, "") : null);
  return of(v.post?.id) ?? of(v.result?.postId) ?? of(v.id) ?? of(/\/(?:posts|jobs)\/([^/?]+)$/.exec(r.at ?? "")?.[1]);
}

/** Our account, as the service sees it now. In this profile's own folder and nowhere else, so two profiles can never mix. */
async function accountThere(l: Line, platform: Platform, login: { accountId?: string; profileId?: string }): Promise<Said<AccountThere | null>> {
  const r = await ask<Page<AccountThere>>(l, "GET", "/accounts", { q: { profileId: login.profileId, platform: THERE[platform], limit: 100 } }); return r.ok ? { ...r, v: rowsOf(r.v).find((x) => x.id === login.accountId && x.profileId === login.profileId) ?? null } : r;
}
function broken(x: AccountThere | null, a: { platform: Platform; name: string }): { fail: string; lost?: boolean } | null {
  const no = (code: string): No => ({ ok: false, status: 409, code, message: "", details: {}, wait: null });
  return !x ? refusal(no("account_not_found"), a) : x.status === "parked" ? refusal(no("account_parked"), a) : x.needsReconnection || x.status !== "connected" ? refusal(no("account_disconnected"), a) : null;
}

/** Nothing can be live. Before its time: is the account still fine? At its time: once more, then send. */
async function start(g: Going, l: Line, s: Way): Promise<Next> {
  const why = cannot(g); if (why) return { fail: why };
  const r = await accountThere(l, g.account.platform, g.login), now = g.e.now; if (!r.ok) return refused(g, r);
  const bad = broken(r.v, g.account); if (bad) return bad; if (g.account.state === "lost") g.e.do("account.back", { id: g.account.id });
  if (now < g.at) { g.save(without(s), "ready"); return { wait: g.at }; }
  // It was asked for before. Did it turn up after all? One more look, by its old name, before anything is sent.
  const old = s.gone && s.ref ? await thePost(l, s) : null; if (old && !old.ok) return refused(g, old);
  if (old?.v && !DEAD.test(legOf(old.v, g).status ?? old.v.status)) { g.save({ ...without(s, "body", "open", "gone", "doubt"), id: old.v.id }, "checking"); return { wait: g.e.now, state: "checking" }; }
  // Still the same post as the last time it was tried: the very same request under the same name. Anything else gets a new one, and so does one that failed over there: its name is used up.
  if (old && !old.v && now - s.asked! < NAME_LIVES && same(s.body, bodyOf(g, s.ref!))) return send(g, l, { ...s, sent: 0, from: now });
  const n = (s.n ?? 0) + 1, ref = `hub-${g.e.space.id}-${g.target.id}-${n}-${newId("g")}`; return send(g, l, { n, ref, body: bodyOf(g, ref), say: [...new Set([start60(g.text.text), start60(g.text.title)])].filter(Boolean) });
}
async function send(g: Going, l: Line, was: Way): Promise<Next> {
  const t = g.e.now, s: Way = { ...was, gone: undefined, no: undefined, asked: was.asked ?? t, last: t, open: t, sent: (was.sent ?? 0) + 1 }; g.save(without(s), "sending");
  const r = await ask(l, "POST", "/posts", { key: s.ref, body: s.body }), now = g.e.now;
  if (r.ok) { const id = idIn(r); if (!id) return { wait: now + pause(1) }; g.save({ ...without(s, "body", "open", "doubt"), id }, "checking"); return { wait: now + 5 * SEC, state: "checking" }; }
  if (r.code === "idempotency_conflict") return { wait: now + (r.wait ?? 10 * SEC) };
  if (r.code === "duplicate_content") return twin(g, l, s, was.open, r); if (r.code === "idempotency_key_reused") { g.save(without({ ...s, stuck: true })); return { wait: now + pause(1) }; }
  // TikTok or X itself said no, through the service. How far it had come by then nobody says, so we look before we believe it.
  if (r.code === "platform_api_error" && !(r.retry && unclear(r))) return clearNo(g, s, t, { ...refusal(r, g.account), clear: was.open == null && !was.doubt });
  // Nobody said anything: it may have come in all the same. The next step looks first.
  if (unclear(r)) return { wait: now + Math.max(r.wait ?? 0, pause(s.sent!)), ...(now - s.asked! > 2 * MIN ? { note: "The posting service isn't answering. The hub keeps trying." } : {}) };
  return clearNo(g, s, was.open, refused(g, r));
}
/** This try got a clear no, so it made nothing. But an earlier try of the same go (`before`) that nobody answered may still have worked: then we look first. */
function clearNo(g: Going, s: Way, before: number | undefined, no: Bad & { retry?: boolean; again?: number; clear?: boolean }): Next {
  if (before == null) { g.save(without({ ...s, open: undefined, gone: true }), "ready"); return no; }
  g.save(without({ ...s, open: before, ...(no.retry ? {} : { no: { fail: no.fail, lost: no.lost, clear: no.clear } }) })); return { wait: Math.max(no.again ?? 0, g.e.now + pause(s.sent!)) };
}
/** An earlier try of this go was never answered and never found. Whatever stops it now, somebody looks before it is tried again. The account's own note stays about the account. */
function doubtful<B extends Bad>(g: Going, b: B): B {
  if (/look on /i.test(b.fail)) return b; if (b.lost) g.e.do("account.lost", { id: g.account.id, why: b.fail });
  return { ...b, lost: undefined, fail: `${b.fail.replace(NOT_SENT, "")} An earlier try got no answer, so look on ${nameOf(g)} before you try again.` };
}
/** The service has seen these words and this video on this account in the last day. Is that ours? */
async function twin(g: Going, l: Line, s: Way, before: number | undefined, no: No): Promise<Next> {
  const id = typeof no.details.existingPostId === "string" ? no.details.existingPostId : null, r = id ? await ask<There>(l, "GET", `/posts/${encodeURIComponent(id)}`) : null, now = g.e.now;
  if (r && !r.ok && r.status !== 404) return { wait: now + (r.wait ?? 30 * SEC) };
  if (r?.ok && r.v.externalId?.startsWith(`hub-${g.e.space.id}-${g.target.id}-`) && !DEAD.test(legOf(r.v, g).status ?? r.v.status)) { g.save({ ...without(s, "body", "open", "doubt"), id: id!, ref: r.v.externalId }, "checking"); return { wait: now, state: "checking" }; }
  // Of a photo post on TikTok they compare the title, because that is what we send as its words (bodyOf).
  const still = g.post.kind === "static", what = still && g.account.platform === "tiktok" ? "title" : "words";
  return clearNo(g, s, r?.ok ? before : s.open, { fail: `The same ${still ? "pictures" : "video"} with the same ${what} went to ${g.account.name} in the last 24 hours, and the posting service takes that only once a day. ${lookFirst(nameOf(g), `change the ${what} a little, or wait a day.`)}` });
}

/** These never go out any more by themselves. */
const DEAD = /^(failed|cancelled|partial)$/;
/** The post as it is there now, by its number, or by our own name for it. Null: it isn't there. */
async function thePost(l: Line, s: Way): Promise<Said<There | null>> {
  if (s.id) { const r = await ask<There>(l, "GET", `/posts/${encodeURIComponent(s.id)}`); return !r.ok && r.status === 404 ? { ok: true, status: 404, v: null, at: null } : r; }
  const r = await ask<Page<There>>(l, "GET", "/posts", { q: { externalId: s.ref, limit: 20 } }); return r.ok ? { ...r, v: rowsOf(r.v).find((x) => !!x.id && x.externalId === s.ref) ?? null } : r;
}
/** We asked and got no useful answer. If it may be live it is never called "not sent": the hub goes on looking, and in the end a person looks. */
function silent(g: Going, s: Way, r: No): Next {
  if (!mayBeLive(s)) return refused(g, r); const now = g.e.now, again = r.wait ? now + r.wait : undefined, none = unclear(r) || r.status === 429; if (none && now - (s.last ?? 0) < 2 * MIN) return { wait: again ?? now + 15 * SEC };
  return { fail: none ? "The posting service didn't answer, so the hub can't see whether this is out." : `${refusal(r, g.account).fail} ${unseen}`, retry: true, again };
}

/** The answer got lost. Is our post there? */
async function find(g: Going, l: Line, s: Way): Promise<Next> {
  const r = await thePost(l, s), now = g.e.now; if (!r.ok) return silent(g, s, r); if (r.v) { g.save({ ...without(s, "body", "open", "no", "stuck", "doubt"), id: r.v.id }, "checking"); return { wait: now, state: "checking" }; }
  // Not there yet. Until that is certain only the very same request may go again, and only while the yes for it stands: its name makes sure of one post a day.
  const sent = s.sent ?? 1, last = s.last ?? s.asked!, age = now - s.asked!, enough = g.late || age > NAME_LIVES || (now - (s.from ?? s.asked!) > 40 * MIN && sent >= 6);
  if (!enough && !s.no && !s.stuck && same(s.body, bodyOf(g, s.ref!)) && wanted(g)) return now - last >= pause(sent) ? send(g, l, s) : { wait: last + pause(sent) };
  const sure = (s.open ?? last) + SETTLED; if (now < sure) return { wait: Math.min(sure, now + 2 * MIN), ...(age > 2 * MIN && wanted(g) ? { note: "The hub makes sure that nothing went out." } : {}) };
  if (s.stuck) return ask1st(g, s, `The posting service knows this post, but doesn't show what became of it. ${ifThere(nameOf(g))}`);
  // Looked for long enough. The hub still doesn't put another one in its place by itself, not even with new words: a person looks first.
  const { no } = s; g.save(without({ ...s, open: undefined, no: undefined, gone: true, doubt: !no?.clear || undefined }), "ready"); if (no) return no.clear ? { fail: no.fail, lost: no.lost } : doubtful(g, { fail: no.fail, lost: no.lost });
  return { fail: `The posting service didn't answer, and it doesn't have this post. ${lookFirst(nameOf(g), g.late ? "pick a new time." : "press Try again.")}` };
}
/** Nobody can tell. The hub never guesses here: a person looks first (the engine adds that to the sentence, because this step stays "maybe live"). */
function ask1st(g: Going, s: Way, why: string): Next { return over(g, { ...s, unsure: true }, { fail: why }, "checking"); }
/** This go is over, and nothing went out. A person can try again, and that is a new go. */
const end = (g: Going, s: Way, b: Bad): Next => over(g, s, b, "preparing");
function over(g: Going, s: Way, b: Bad, state: TargetState): Next { g.save({ ...without(s, "back", "body", "open"), over: { fail: b.fail, ...(b.lost ? { lost: true } : {}), at: g.e.now } }, state); return b; }
/** Has anyone asked for another go since? If the hub stopped before it could say how this one ended, nobody has: then the sentence comes first. Both times are taken together, so anything later than a moment is a press. */
const pressed = (g: Going, s: Way) => g.target.changedAt > s.over!.at + 100 || (g.post.approvedAt ?? 0) >= s.over!.at;

const legOf = (p: There, g: Pick<Going, "login">): Leg => p.platforms?.find((x) => x.accountId === g.login.accountId) ?? p.platforms?.[0] ?? {};
const linkOf = (l: string | null | undefined, p: Platform): string | null => (l && /^https:\/\//.test(l) && siteOf(l) === p ? l.slice(0, 500) : null);
/** What the hub keeps of a post that is out. */
function outAs(s: Way, leg: Leg, platform: Platform, now: number) {
  const link = linkOf(leg.platformPostUrl, platform), when = Date.parse(leg.publishedAt ?? ""); return { externalId: leg.platformPostId || (link && idFromLink(link)) || `service:${s.id}`, link, at: when > (s.asked ?? 0) - HOUR && when < now + 5 * MIN ? when : now };
}
/** It is there. What became of it? */
async function look(g: Going, l: Line, s: Way): Promise<Next> {
  const r = await thePost(l, s), at = nameOf(g), now = g.e.now, since = now - (s.asked ?? now); if (!r.ok) return silent(g, s, r);
  if (!r.v) {
    // Either we took it out ourselves, or the service is a moment behind. After that nobody can say what became of it.
    if (s.back) return end(g, s, s.back); if (now - (s.last ?? 0) < SETTLED) return { wait: now + soon(since), state: "checking" };
    return ask1st(g, s, `Someone took this out at the posting service, so the hub can't tell whether it went out. ${ifThere(at)}`);
  }
  const p = r.v, leg = legOf(p, g), st = leg.status ?? p.status;
  if (st === "published") {
    // The link can take a few minutes on TikTok. If it takes longer, the reading of the numbers brings it.
    const o = outAs(s, leg, g.account.platform, now); if (o.link || (s.out && now - s.out > 10 * MIN)) return { done: o };
    if (!s.out) g.save({ ...without(s, "back"), out: now }, "checking"); return { wait: now + (now - (s.out ?? now) < MIN ? 8 * SEC : 30 * SEC), state: "checking", note: `It is out. ${at} takes a few minutes to give the link.` };
  }
  if (st === "failed" || p.status === "failed") return failed(g, s, leg);
  if (st === "cancelled" || p.status === "cancelled") return end(g, s, s.back ?? { fail: "Someone cancelled this at the posting service, so it did not go out. Press Try again to send it after all." });
  if (since > 48 * HOUR) return ask1st(g, s, `${at} has not finished with this in two days. ${ifThere(at)}`);
  const idle = st !== "processing" && st !== "uploading"; if (s.back && idle) return takeBack(g, l, s, s.back);
  const held = leg.hold?.reason ?? "", est = Date.parse(leg.deferral?.estimatedPublishAt ?? "");
  if (idle && held) {
    if (/balance|fund/i.test(held)) return takeBack(g, l, s, { fail: BALANCE }); if (/payment|billing|invoice/i.test(held)) return takeBack(g, l, s, { fail: PAY });
    if (/parked/i.test(held)) return takeBack(g, l, s, { fail: parked(g.account.name) }); if (/inactive|disconnect|reconnect|expired/i.test(held)) return takeBack(g, l, s, { fail: signedOut(at, g.account.name), lost: true });
  }
  if (idle && est > g.at + TOO_LATE) return takeBack(g, l, s, { fail: `${at} has had as many posts from ${g.account.name} as it takes in a day. Pick another time.` });
  if (idle && g.late && since > 20 * MIN) return takeBack(g, l, s, { fail: "It was more than 3 hours late, so it was taken back. Pick a new time." });
  return { wait: idle && est > now ? Math.min(est + 5 * SEC, now + 10 * MIN) : now + soon(since), state: "checking", ...(idle && (leg.deferral || held) ? { note: `${leg.deferral ? `${at} wants` : "The posting service makes"} a short break between posts. It goes out by itself after that.` } : since > 20 * MIN ? { note: `${at} is still working on it. That can take a while.` } : {}) };
}
async function takeBack(g: Going, l: Line, was: Way, back: Bad): Promise<Next> {
  const s: Way = { ...was, back }; g.save(without(s), "checking"); const r = await ask<{ deleted?: boolean }>(l, "DELETE", `/posts/${encodeURIComponent(s.id!)}`);
  // "It is going out right now" is an answer too: the next look says how that ended.
  if (r.ok ? r.v.deleted !== false : r.status === 404) return end(g, s, back); return !r.ok && r.status !== 409 && !unclear(r) && r.status !== 429 ? silent(g, s, r) : { wait: g.e.now + ((!r.ok && r.wait) || soon(g.e.now - (s.asked ?? g.e.now)) + 9 * SEC), state: "checking" };
}
/** The platform said no. The service has already tried again by itself where that makes sense, so now a person decides. */
function failed(g: Going, s: Way, leg: Leg): Next {
  const at = nameOf(g), said = theirs(leg.error?.message), kind = leg.error?.category ?? "", words = said ? `: ${said.replace(/[.\s]+$/, "")}.` : ".";
  if (/(did|does|could|can)( ?n[o']t|not) confirm|unconfirmed|may (already )?(be|have been) (live|published|posted)/i.test(said)) {
    return ask1st(g, s, `${at} didn't say whether this went out. ${ifThere(at)}`);
  }
  if (HAS_IT.test(said)) return ask1st(g, s, `${at} says that it has this already${words} ${ifThere(at)} If not, change the words a little.`);
  if (kind === "auth_expired") return end(g, s, { fail: signedOut(at, g.account.name), lost: true });
  if (kind === "platform_rate_limit" || kind === "quota_exhausted") return end(g, s, { fail: `${at} didn't take more posts from ${g.account.name}${words} Try it at another time.` });
  if (/^(user_content|user_abuse|account_issue|platform_rejected)$/.test(kind)) return end(g, s, { fail: `${at} refused it${words} Change it, or post it by hand.` });
  // Something broke on the way. That is no clear no: it may be out all the same.
  return ask1st(g, s, `${kind === "system_error" || leg.error?.source === "system" ? "The posting service" : at} had a problem with it${words} ${ifThere(at)}`);
}
/** Someone wants another go after one that is over. Did it go out after all, or did someone start it again over there? */
async function again(g: Going, l: Line, s: Way): Promise<Next> {
  if (!pressed(g, s)) return { fail: s.over!.fail, lost: s.over!.lost };
  const r = await thePost(l, s), now = g.e.now; if (!r.ok) return silent(g, s, r); const leg = r.v && legOf(r.v, g), st = leg?.status ?? r.v?.status ?? "";
  if (r.v && leg && st === "published") return { done: outAs({ ...s, id: r.v.id }, leg, g.account.platform, now) };
  if (r.v && !DEAD.test(st)) { if (now < g.at && !s.unsure) return { wait: Math.min(g.at, now + 5 * MIN) }; g.save({ ...without(s, "over", "unsure", "shown", "look"), id: r.v.id }, "checking"); return { wait: now + 5 * SEC, state: "checking" }; }
  // Nobody refused it, and it isn't long ago: what is still on its way over there must be able to show up first.
  const sure = (s.last ?? s.asked!) + SETTLED; if (s.unsure && now < sure) return { wait: Math.min(sure, now + 2 * MIN), note: `The hub makes sure first that it isn't on ${nameOf(g)}.` };
  // Only for TikTok: there reading is free, and there it happens that nobody can say. On X every post that is read costs money, so a person looks.
  if (s.unsure && g.account.platform === "tiktok") { const n = await onTikTok(g, l, s); if (n) return n; }
  g.save(without({ n: s.n }), "preparing"); return { wait: g.e.now };
}
/**
 * The hub looks through the account itself before it sends again. Matching words are never proof that a post is ours, but they are a reason to ask
 * once more. So it takes a match rather too often than too seldom: a post of ours without words is like any new one. Null: nothing like it there.
 */
async function onTikTok(g: Going, l: Line, s: Way): Promise<Next | null> {
  const id = String(g.login.accountId), note = "The hub looks on TikTok first."; let now = g.e.now;
  if (!s.look) {
    // The service's own list can be an hour and a half old, so it has to go and look now.
    const r = await ask<{ id?: unknown }>(l, "POST", `/accounts/${encodeURIComponent(id)}/external-posts/syncs`, { key: `${s.ref}-look-${s.over!.at}`, body: {} }); now = g.e.now; if (!r.ok && (unclear(r) || r.status === 429 || r.status === 409)) return silent(g, s, r);
    g.save({ ...without(s), look: { at: now, job: r.ok && typeof r.v.id === "string" ? r.v.id : null } }); return { wait: now + 15 * SEC, note };
  }
  const age = now - s.look.at, j = s.look.job ? await ask<{ status?: string }>(l, "GET", `/jobs/${encodeURIComponent(s.look.job)}`) : null; if (j && !j.ok && unclear(j)) return silent(g, s, j);
  // ASSUMED: this job can be asked about like the one of a post. If it can't, the hub gives it a minute and a half.
  if (j?.ok ? /^(queued|running)$/.test(j.v.status ?? "") && age < 10 * MIN : age < 90 * SEC) return { wait: g.e.now + 15 * SEC, note };
  const x = await ask<Page<Outside>>(l, "GET", "/external-posts", { q: { accountId: id, fromDate: dayOf(s.asked! - 24 * HOUR, "UTC"), limit: 100 } }); if (!x.ok) return silent(g, s, x);
  const other = (ext: string) => g.e.t.published.first("accountId=? AND externalId=? AND targetId IS NOT NULL AND targetId<>?", g.account.id, ext, g.target.id), says = s.say ?? [], like = (t: string) => !says.length || !t || says.some((w) => w === t || (t.length > 11 && (w.startsWith(t) || t.startsWith(w))));
  const hit = rowsOf(x.v).find((v) => v.platformPostId && v.platformPostId !== s.shown && Date.parse(v.publishedAt ?? "") > s.asked! - 5 * MIN && like(start60(v.content)) && !other(v.platformPostId)); if (!hit) return null;
  return ask1st(g, { ...s, look: undefined, shown: hit.platformPostId! }, `TikTok has a post ${says.length && start60(hit.content) ? "with these words" : "that the hub doesn't know"} since ${clockOf(Date.parse(hit.publishedAt!), g.e.space.tz)}. If that is this one, press "I posted it myself" and paste its link.`);
}
/** Nobody wants it any more. What hasn't gone out is taken back. What is out stays: the hub can't delete from TikTok, and says so. */
async function tidy(e: Engine, a: T.Account, login: Record<string, unknown>, step: Step): Promise<Undone | void> {
  const s = step as Way; if (!s.asked || (s.over && !s.unsure)) return; const l = await line(e); if (!l) throw new Plain(NO_KEY, true);
  const r = await thePost(l, s); if (!r.ok) throw speak(r, a);
  // "Not there" is an answer only when it was looked for long enough. And what the service had taken, and then doesn't know any more, may be out: then the engine keeps at it, and in the end says so.
  if (!r.v) { if (s.gone || s.unsure || (!s.id && e.now - (s.last ?? s.asked) >= SETTLED)) return; throw new Plain(QUIET, true); }
  const leg = legOf(r.v, { login }), st = leg.status ?? r.v.status; if (st === "published") return { live: outAs({ ...s, id: r.v.id }, leg, a.platform, e.now) }; if (DEAD.test(st)) return;
  const d = await ask(l, "DELETE", `/posts/${encodeURIComponent(r.v.id)}`); if (d.ok || d.status === 404) return;
  // The answer got lost: gone is gone.
  if (unclear(d)) { const x = await thePost(l, { id: r.v.id }); if (x.ok && !x.v) return; } throw d.status === 409 ? new Plain("It is going out right now.", true) : speak(d, a);
}

/* ------------------------------------------------ numbers */
interface Row { postId?: string | null; platformPostId?: string | null; platformPostUrl?: string | null; publishedAt?: string | null; syncStatus?: string; metrics?: J | null }
interface Outside { platformPostId?: string | null; platformPostUrl?: string | null; content?: string | null; publishedAt?: string | null; mediaType?: string | null; thumbnailUrl?: string | null }
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
/** What the service calls each number, in the hub's words. What isn't there stays empty. */
export function numbersOf(p: Platform, m: J, seconds: number | null): Partial<T.Numbers> {
  // What X shows as "views" is what its interface calls impressions; its `views` only counts plays of the video.
  if (p === "x") return { views: num(m.impressions) ?? num(m.views), impressions: num(m.impressions), likes: num(m.likes), comments: num(m.comments), shares: num(m.shares), saves: num(m.saves) };
  // These arrive a day or two after the post. Until then they read 0, which isn't a number yet.
  const views = num(m.views), later = (v: unknown) => (views && !num(v) ? null : num(v)), watch = later(m.averageWatchTime), total = later(m.totalWatchTime);
  // ASSUMED: watch time is in milliseconds. A TikTok lasts 600 seconds at most, so anything under 600 can only be seconds.
  const avg = watch == null ? null : watch >= 600 ? watch / 1000 : watch;
  return { views, likes: num(m.likes), comments: num(m.comments), shares: num(m.shares), saves: later(m.saves), reach: later(m.reach), follows: later(m.follows), avgSeconds: avg, avgPct: avg != null && seconds ? Math.min(avg / seconds, 1) : null, minutes: total == null ? null : total / 60_000 };
}
const speak = (r: No, a: T.Account): Error => { const n = refusal(r, a); return n.lost ? new Lost(n.fail) : new Plain(n.fail, unclear(r) || r.status === 429); };
/**
 * Each reading takes the newest 30 days and two pages of older days, so a whole year comes round every few hours. The first reading, and one
 * that somebody asked for, goes on until it has the whole year.
 */
const NEW = 30, SPAN = 60, YEAR = 365;
interface Spot { from: string; to: string; cursor?: string }
/** Where the older days are: `m` the numbers, `x` the posts made outside the hub. Null: read to the end. `off` is what only the first part sees and the last one says: the numbers are switched off over there. */
interface Place { m: Spot | null; x: Spot | null; off?: true }
const begin = (today: string): Place => { const s = { from: addDays(today, -NEW - SPAN), to: addDays(today, -NEW) }; return { m: s, x: s }; };
async function older<R>(l: Line, path: string, accountId: string, s: Spot, today: string): Promise<Said<{ rows: R[]; next: Spot | null }>> {
  const r = await ask<Page<R>>(l, "GET", path, { q: { accountId, fromDate: s.from, toDate: s.to, limit: 100, cursor: s.cursor } });
  if (!r.ok) return s.cursor && (r.status === 400 || r.status === 422) ? { ok: true, status: 200, at: null, v: { rows: [], next: { from: s.from, to: s.to } } } : r;
  const cursor = nextOf(r.v), back = addDays(s.from, -SPAN); return { ...r, v: { rows: rowsOf(r.v), next: cursor ? { ...s, cursor } : s.from > addDays(today, -YEAR) ? { from: back, to: s.from } : null } };
}
interface Found { externalId: string; link: string | null; otherIds: string[]; kind?: Kind; title?: string; caption?: string; thumb?: string | null; at?: number; numbers?: Partial<T.Numbers> }

async function read({ e, account: a, login, posts, asked, place }: Syncing): Promise<void | { place: Step }> {
  const l = await line(e); if (!l) throw new Plain(NO_KEY); const id = String(login.accountId), today = dayOf(e.now, "UTC"), ok = <V>(r: Said<V>): V => { if (!r.ok) throw speak(r, a); return r.v; };
  const rows: Row[] = [], elsewhere: Outside[] = [], made: There[] = []; let me: AccountThere | null = null, off = false, fol: Said<Page<{ date?: string; metrics?: { followers?: number } }>> | null = null, next = place as unknown as Place | null;
  const more = async (p: Place, pages: number): Promise<Place | null> => {
    const q = { ...p }; for (let i = 0; i < pages && (q.m || q.x); i++) if (q.m && (i % 2 === 0 || !q.x)) { const o = ok(await older<Row>(l, "/metrics/posts", id, q.m, today)); rows.push(...o.rows); q.m = o.next; } else { const o = ok(await older<Outside>(l, "/external-posts", id, q.x!, today)); elsewhere.push(...o.rows); q.x = o.next; }
    return q.m || q.x ? q : null;
  };
  if (next) { off = !!next.off; next = await more(next, 6); }
  else {
    me = ok(await accountThere(l, a.platform, login)); const bad = broken(me, a); if (bad) throw bad.lost ? new Lost(bad.fail) : new Plain(bad.fail); if (a.state === "lost") e.do("account.back", { id: a.id });
    // X charges for every post that is read, so its numbers stay off unless a person switches them on over there. The hub never does.
    const paid = a.platform === "x" && !me!.xCapabilities?.analytics, q = { accountId: id, fromDate: addDays(today, -NEW), limit: 100 }; off = paid;
    made.push(...rowsOf(ok(await ask<Page<There>>(l, "GET", "/posts", { q: { ...q, status: "published" } }))));
    fol = await ask(l, "GET", "/metrics/accounts", { q: { accountId: id, metrics: "followers", granularity: "day" } });
    if (!paid) {
      const one = ok(await ask<Page<Row>>(l, "GET", "/metrics/posts", { q })), cursor = nextOf(one); rows.push(...rowsOf(one)); off = !!one.meta?.analyticsOff?.includes(id);
      if (cursor) rows.push(...rowsOf(ok(await ask<Page<Row>>(l, "GET", "/metrics/posts", { q: { ...q, cursor } })))); elsewhere.push(...rowsOf(ok(await ask<Page<Outside>>(l, "GET", "/external-posts", { q }))));
      if (asked || !a.syncedAt) next = { ...begin(today), ...(off ? { off: true } : {}) }; else { const key = `service.older:${a.id}`, spot = await more(e.within((c) => c.meta<Place>(key)) ?? begin(today), 2); e.within((c) => c.setMeta(key, spot ?? begin(today))); }
    }
  }

  /* put together what belongs to one post */
  const found = new Map<string, Found>(), gone: string[] = [], mine = `hub-${e.space.id}-`, wait = new Set<string>();
  const known = (o: { externalId: string; otherIds: string[] }) => posts.find((p) => p.externalId && (p.externalId === o.externalId || o.otherIds.includes(p.externalId))) ?? e.t.published.first("accountId=? AND externalId=?", a.id, o.externalId);
  const add = (ext: string | null | undefined, url: string | null | undefined, at: string | null | undefined, serviceId?: string | null): Found | null => {
    const link = linkOf(url, a.platform), k = ext || (link && idFromLink(link)); if (!k || (serviceId && wait.has(serviceId))) return null; const o = found.get(k) ?? { externalId: k, link: null, otherIds: [] }, when = Date.parse(at ?? "");
    o.link ??= link; if (serviceId && !o.otherIds.includes(`service:${serviceId}`)) o.otherIds.push(`service:${serviceId}`); if (when > 0) o.at ??= when; found.set(k, o); return o;
  };
  const words = (o: Found, text: string | null | undefined) => { const t = (text ?? "").slice(0, 10_000); o.title = t.split("\n")[0]!.slice(0, 200) || undefined; o.caption = t || undefined; };
  // Only what is out for everybody is a post. A draft in TikTok's inbox counts as "published" over there, and has no link until somebody posts it. If the hub took one of those for a post that somebody made by hand, it would stop its own.
  const passed = (at: string | null | undefined) => Date.parse(at ?? "") <= e.now + 5 * MIN, open = (g: Leg) => { const o = g.platformOptions; return !!linkOf(g.platformPostUrl, a.platform) && passed(g.publishedAt) && !o?.draft && (o?.privacyLevel ?? "PUBLIC_TO_EVERYONE") === "PUBLIC_TO_EVERYONE"; };
  for (const p of made) {
    const leg = p.platforms?.find((x) => x.accountId === id); if (!leg) continue; const t = p.externalId?.startsWith(mine) ? e.t.targets.get(p.externalId.slice(mine.length).split("-")[0] ?? "") : null, ours = known({ externalId: leg.platformPostId ?? "", otherIds: [`service:${p.id}`] });
    // One of our own that the hub hasn't finished yet belongs to its post, not in the list of found ones. One that nobody wanted any more does belong there: it is up.
    if (!ours && t && t.state !== "cancelled" && t.state !== "done") { wait.add(p.id); afterAll(e, t.id, p); continue; }
    if (!ours && !t && !open(leg)) continue;
    const o = add(leg.platformPostId, leg.platformPostUrl, leg.publishedAt, p.id); if (!o) continue; if (leg.removedFromPlatformAt) gone.push(o.externalId); if (!ours) { words(o, p.content); o.kind = p.mediaItems?.[0]?.type === "video" ? "short" : "static"; }
  }
  for (const x of elsewhere) { if (!passed(x.publishedAt)) continue; const o = add(x.platformPostId, x.platformPostUrl, x.publishedAt); if (!o) continue; words(o, x.content); o.kind = /photo|image|carousel|text/i.test(x.mediaType ?? "") || /\/photo\//.test(o.link ?? "") ? "static" : "short"; o.thumb = x.thumbnailUrl && /^https:\/\//.test(x.thumbnailUrl) ? x.thumbnailUrl.slice(0, 2000) : null; }
  for (const r of rows) { const o = add(r.platformPostId, r.platformPostUrl, r.publishedAt, r.postId); if (!o || !r.metrics || r.syncStatus === "unavailable") continue; const n = numbersOf(a.platform, r.metrics, known(o)?.seconds ?? null); if (r.syncStatus !== "pending" || n.views) o.numbers = n; }
  // Numbers of a post the hub has never heard of say nothing. Its words come with another page.
  const list = [...found.values()].filter((o) => o.kind || known(o)).map(({ otherIds, ...o }) => ({ ...o, otherIds: otherIds.slice(0, 6) }));

  const days = new Map<string, number>(), from = asked || !a.syncedAt ? "2000-01-01" : addDays(today, -4);
  if (fol?.ok) for (const d of rowsOf(fol.v)) { const day = (d.date ?? "").slice(0, 10), n = num(d.metrics?.followers); if (/^\d{4}-\d\d-\d\d$/.test(day) && day >= from && n != null) days.set(day, Math.round(n)); } if (me && num(me.followersCount) != null) days.set(dayOf(e.now, e.space.tz), Math.round(me.followersCount!));
  const profile = me && { ...(me.username ? { handle: `@${me.username}`.slice(0, 200) } : {}), ...(linkOf(me.profileUrl, a.platform) ? { url: me.profileUrl!.slice(0, 500) } : {}), ...(me.profilePicture && /^https:\/\//.test(me.profilePicture) ? { pictureUrl: me.profilePicture.slice(0, 2000) } : {}) };
  // Only the very last save of the very last part is the end of a reading: that one sets the time, and says or clears the note.
  for (let i = 0; i === 0 || i < list.length; i += 400) { const last = i + 400 >= list.length; e.do("sync.save", { accountId: a.id, posts: list.slice(i, i + 400), done: last && !next, ...(last && me ? { days: [...days].slice(-800).map(([day, followers]) => ({ day, followers })), profile: profile! } : {}), ...(last ? { gone: gone.slice(0, 200), note: !off ? null : a.platform === "x" ? "X charges for reading numbers, so they are off. Harry can switch them on at the posting service's website." : "The numbers for this account are switched off at the posting service. Harry can switch them on at its website." } : {}) }); }
  if (next) return { place: next as unknown as Step };
}
/** The hub gave up on this post ("nobody can tell"), and now the service says it is out. Look at it once more: that marks it as posted. */
function afterAll(e: Engine, targetId: string, p: There) {
  const t = e.t.targets.get(targetId), s = (t?.step ?? {}) as Way; if (t?.state !== "failed" || (s.ref !== p.externalId && s.id !== p.id)) return;
  e.within((c) => { c.t.targets.patch(t.id, { state: "checking", step: { ...without(s, "over", "unsure", "shown", "look", "gone", "no", "stuck", "back", "body", "open"), id: p.id }, changedAt: c.now }); c.db.run("UPDATE targets SET error=NULL WHERE id=?", t.id); c.job("post.step", t.id); settle(c, t.postId); });
}

export const service: Adapter = {
  async advance(g) {
    const s = g.step as Way, l = await line(g.e); if (!l) return { fail: mayBeLive(s) ? `${NO_KEY} ${unseen}` : NO_KEY, retry: true };
    if (s.over) return again(g, l, s); if (s.id) return look(g, l, s); if (s.asked && !s.gone) return find(g, l, s);
    const n = await start(g, l, s); return s.doubt && "fail" in n ? doubtful(g, n) : n;
  },
  maybeLive: (step) => mayBeLive(step as Way), tidy,
  /** The real sign-in is kept over there, and every account there counts on its bill. The service waits an hour before it really forgets it. */
  async bye(e, a, login) { const l = await line(e), id = typeof login.accountId === "string" ? login.accountId : ""; if (!l) throw new Plain(NO_KEY); if (!id) return; const r = await ask(l, "DELETE", `/accounts/${encodeURIComponent(id)}`); if (!r.ok && r.status !== 404) throw speak(r, a); },
  /** 8 calls at the most. All of them are free. */
  numbers: read,
};
