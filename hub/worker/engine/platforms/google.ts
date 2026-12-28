/**
 * Google, for the door (connect/google.ts) and the engine (./youtube.ts, ./youtube-numbers.ts): what the hub asks permission for, the
 * sign-in that keeps itself alive, one way to ask YouTube something, and what its errors mean in plain words.
 * Tokens go in a header or a body, never in an address. What Google answered never gets into a sentence or the log, only its short code for
 * what was wrong.
 */
import { addDays, clockOf, dayOf, momentOf, niceDay } from "../../../shared/time";
import type * as T from "../../../shared/types";
import { hostOf, type Env } from "../../env";
import type { Engine } from "../engine";
import { Lost, Plain } from "../platform";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth", TOKEN = "https://oauth2.googleapis.com/token";
export const API = "https://www.googleapis.com/youtube/v3", UPLOAD = "https://www.googleapis.com/upload/youtube/v3", REPORTS = "https://youtubeanalytics.googleapis.com/v2/reports";
/** All three are needed: posting and comments, plain reading (the numbers ask for it as well), and the numbers. */
export const SCOPES = ["youtube.force-ssl", "youtube.readonly", "yt-analytics.readonly"].map((s) => `https://www.googleapis.com/auth/${s}`);
export const allTicked = (scope: string | undefined) => SCOPES.every((s) => (scope ?? "").split(" ").includes(s));

export interface Login {
  access: string; /** When `access` stops working. A new one is fetched before that. */ endsAt: number;
  refresh: string; scope: string; /** When a person signed in. */ since: number;
  /** When the whole sign-in ends by itself. Only a Google app that is still in Testing does that, after a week. */ stops?: number | null;
}

/* ------------------------------------------------------------ the sign-in */
/** What came back is never read further than this, and never thrown on: bad JSON is an empty answer. */
export async function jsonOf(r: Response): Promise<Record<string, unknown>> { try { const v = JSON.parse(await r.text()) as unknown; return v && typeof v === "object" ? (v as Record<string, unknown>) : {}; } catch { return {}; } }
/** The code or the lasting login isn't good any more. */
export class Ended extends Error { constructor(readonly newApp = false) { super("ended"); this.name = "Ended"; } }
export interface Tokens { access_token: string; expires_in?: number; refresh_token?: string; refresh_token_expires_in?: number; scope?: string }
/** Asks Google for a login: with the code a person came back with, or with the lasting login from before. */
export async function tokens(env: Env, app: Record<string, string>, form: Record<string, string>, send: (url: string, init: RequestInit) => Promise<Response>): Promise<Tokens> {
  const r = await send(hostOf(env, TOKEN), { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: app.clientId ?? "", client_secret: app.clientSecret ?? "", ...form }).toString() }), b = await jsonOf(r);
  if (r.ok && typeof b.access_token === "string") return b as unknown as Tokens;
  if (b.error === "invalid_grant") throw new Ended(); if (b.error === "unauthorized_client") throw new Ended(true);
  if (b.error === "invalid_client") throw new Plain("Google doesn't know the hub's own key. Put the right client ID and secret in on Settings, App keys.", true);
  if (b.error === "redirect_uri_mismatch") throw new Plain("Google doesn't know the hub's address. Add it to the app's redirect addresses in Google Cloud.");
  throw new Plain("Google's sign-in didn't answer. Try again in a minute.", true);
}
/** Why Google ended a sign-in, as well as we can tell. */
export function signedOut(name: string, l: Pick<Login, "since" | "stops">, now: number, newApp = false): Lost {
  const age = now - l.since, week = age > 6.9 * DAY && age < 7.6 * DAY && (l.stops == null || Math.abs(l.stops - l.since - 7 * DAY) < DAY / 2);
  return new Lost(newApp ? `The hub has a new Google key, so ${name} has to be connected once more.` : `Google signed the hub out of ${name}${week ? " after a week, because the hub's Google app is still set to Testing. Set it to In production in Google Cloud, then connect it again." : ". Connect it again."}`);
}
/** A login that still works in a few minutes. A new one is kept right away. `force`: Google just refused the one we had. */
export async function fresh(e: Engine, a: T.Account, l: Login, force = false): Promise<Login> {
  const good = (x: Login) => x.endsAt - e.now > 5 * MIN; if (!force && good(l)) return l;
  // Another job may have done it a moment ago, or a person has just joined the account again.
  const kept = e.login<Login>(a) ?? l; if (kept.access !== l.access && good(kept)) return kept;
  const app = await e.app("google"); if (!app) throw new Plain("The hub doesn't have its Google key any more. Put it in on Settings, App keys.", true);
  let t: Tokens; try { t = await tokens(e.env, app, { grant_type: "refresh_token", refresh_token: kept.refresh }, (u, i) => e.fetch(u, i, 30)); }
  catch (x) { if (!(x instanceof Ended)) throw x; const newer = e.login<Login>(a); if (newer && newer.refresh !== kept.refresh) return newer; throw signedOut(a.name, kept, e.now, x.newApp); }
  const next: Login = { ...kept, access: t.access_token, endsAt: e.now + (t.expires_in ?? 3600) * SEC, scope: t.scope ?? kept.scope, refresh: t.refresh_token ?? kept.refresh }, now = e.login<Login>(a);
  // Joined again while we were asking: theirs is newer than ours.
  if (now && now.refresh !== kept.refresh) return now; if (now) e.saveLogin(a, next, next.stops ?? null); return next;
}

/* ------------------------------------------------------------ asking */
/** YouTube said no, and this is why. The sentence is for people, `reason` is YouTube's own short word for it. */
export class Trouble extends Plain { constructor(message: string, readonly reason: string, readonly status: number, retry = false, again?: number) { super(message, retry, again); this.name = "Trouble"; } }
export interface Ask { q?: Record<string, string | number | undefined>; json?: unknown; /** Made anew for every try, because a stream can only be sent once. */ body?: () => Promise<BodyInit> | BodyInit; headers?: Record<string, string>; seconds?: number }
/** Our login and our files only ever go to Google, also when an answer tells us where to go next. */
export const isGoogles = (env: Env, url: string) => { const real = !env.PRETEND ? url : url.startsWith(`${env.PRETEND}/`) ? `https://${url.slice(env.PRETEND.length + 1)}` : ""; return /^https:\/\/([a-z0-9-]+\.)*googleapis\.com\//.test(real); };

/** Google as one account sees it. */
export class Google {
  constructor(readonly e: Engine, readonly a: T.Account, private login: Login) {}
  /** One request, with whatever answer comes. Signed in again once when Google says so. An address YouTube gave us is used as it is. */
  async raw(method: string, url: string, o: Ask = {}): Promise<Response> {
    const q = Object.entries(o.q ?? {}).filter((x): x is [string, string | number] => x[1] != null).map(([k, v]) => [k, String(v)]), to = isGoogles(this.e.env, url) && !q.length ? url : `${this.e.host(url)}${q.length ? `?${new URLSearchParams(q)}` : ""}`;
    if (!isGoogles(this.e.env, to)) throw new Plain("YouTube sent the hub to an address that isn't its own, so nothing was sent.", true);
    for (let again = false; ; again = true) {
      this.login = await fresh(this.e, this.a, this.login, again);
      const r = await this.e.fetch(to, { method, redirect: "manual", headers: { authorization: `Bearer ${this.login.access}`, ...(o.json !== undefined ? { "content-type": "application/json; charset=UTF-8" } : {}), ...o.headers }, ...(o.json !== undefined ? { body: JSON.stringify(o.json) } : o.body ? { body: await o.body() } : {}) }, o.seconds ?? 60);
      if (r.status !== 401 || again) return r;
    }
  }
  /** The answer, or the reason there is none. */
  async call<V = Record<string, unknown>>(method: string, url: string, o: Ask = {}): Promise<V> { const r = await this.raw(method, url, o); if (r.ok) return (await jsonOf(r)) as V; throw await this.trouble(r, url); }
  async trouble(r: Response, url = API): Promise<Error> {
    const after = Number(r.headers.get("retry-after")), again = after > 0 ? this.e.now + Math.min(after * SEC, HOUR) : undefined;
    return says({ status: r.status, reason: reasonOf(await jsonOf(r)), url, name: this.a.name, now: this.e.now, tz: this.e.space.tz, again });
  }
}

/* ------------------------------------------------------------ what it means */
/** Google's own short word for what is wrong, or nothing. Only a word: whatever else it said stays unread. */
export function reasonOf(b: Record<string, unknown>): string {
  const e = b.error as { errors?: unknown; details?: unknown } | undefined, words = (l: unknown) => (Array.isArray(l) ? l.map((x) => (x as { reason?: unknown } | null)?.reason).filter((x): x is string => typeof x === "string" && /^\w{1,80}$/.test(x)) : []);
  const all = [...words(e?.errors), ...words(e?.details)]; return all.includes("SERVICE_DISABLED") ? "accessNotConfigured" : (all[0] ?? "");
}
/** Google counts its days in California. */
export const nextDay = (now: number) => momentOf(addDays(dayOf(now, "America/Los_Angeles"), 1), "00:00", "America/Los_Angeles");
const FIX: Record<string, string> = {
  invalidTitle: "YouTube doesn't accept this title. Keep it under 100 letters, without the signs < and >.",
  invalidDescription: "YouTube doesn't accept this text. Keep it under 5,000 letters, without the signs < and >.",
  invalidTags: "YouTube doesn't accept these search tags. Keep them under 500 letters together, without the signs < and >.",
  invalidCategoryId: "YouTube doesn't take this category. Pick another one.",
  invalidPublishAt: "YouTube doesn't accept this time. Pick another one.",
  invalidVideoMetadata: "YouTube doesn't accept the words or the settings of this video. Check its title, its text and its search tags.",
  UPDATE_TITLE_NOT_ALLOWED_DURING_TEST_AND_COMPARE: "YouTube is trying out two titles for this video, so its title can't change now. Stop that test in YouTube Studio, then try again.",
  invalidImage: "YouTube can't read the cover. Use a JPG or a PNG.", mediaBodyRequired: "YouTube can't read the cover. Use a JPG or a PNG.",
  forbiddenLicenseSetting: "YouTube doesn't let this channel use that licence. Look at the video in YouTube Studio.",
  uploadTooLarge: "The file is too big for YouTube. Make it smaller.",
};
const GONE = new Set(["authenticatedUserAccountClosed", "authenticatedUserAccountSuspended", "channelClosed", "channelSuspended"]), WAIT = new Set(["rateLimitExceeded", "userRateLimitExceeded", "uploadRateLimitExceeded"]);
export function says(o: { status: number; reason: string; url: string; name: string; now: number; tz: string; again?: number }): Error {
  const { status, reason, name, now } = o, no = (text: string, retry = false, again?: number) => new Trouble(text, reason, status, retry, Math.max(o.again ?? 0, again ?? 0) || undefined);
  if (reason === "quotaExceeded" || reason === "dailyLimitExceeded") { const back = nextDay(now); return no(`The hub has used up what YouTube allows it in one day. It can go on from ${niceDay(dayOf(back, o.tz))} at ${clockOf(back, o.tz)}.`, true, back + 2 * MIN); }
  if (reason === "uploadLimitExceeded") return no(`${name} has put up as many videos as YouTube allows it in one day. Try again tomorrow. A channel that is verified at youtube.com/verify may do more.`, true, now + HOUR);
  if (reason === "accessNotConfigured") { const what = /analytics/.test(o.url) ? "YouTube Analytics API" : /reporting/.test(o.url) ? "YouTube Reporting API" : "YouTube Data API v3"; return no(`The hub's Google app doesn't have "${what}" turned on. Turn it on in Google Cloud, under APIs and services.`, true, now + 5 * MIN); }
  if (reason === "youtubeSignupRequired") return new Lost(`The Google account behind ${name} has no YouTube channel any more. Connect it again with the account that has the channel.`);
  if (GONE.has(reason)) return new Lost(`YouTube has closed or suspended ${name}. Look in YouTube Studio for its message, and connect it again when that is sorted.`);
  if (reason === "insufficientPermissions" || reason === "ACCESS_TOKEN_SCOPE_INSUFFICIENT") return new Lost(`Google didn't give the hub every permission for ${name}. Connect it again and leave all the boxes ticked.`);
  if (status === 401) return new Lost(`Google signed the hub out of ${name}. Connect it again.`);
  if (reason === "forbiddenPrivacySetting") return no(`YouTube doesn't let ${name} make videos public right now. Look in YouTube Studio for a message about the channel.`);
  if (reason === "unsupportedSupervisedAccount") return no(`${name} belongs to a supervised Google account, and YouTube doesn't let those post through other apps. Post it by hand.`);
  if (Object.hasOwn(FIX, reason)) return no(FIX[reason]!);
  if (WAIT.has(reason) || status === 429) return no("YouTube asks the hub to slow down.", true, now + MIN);
  if (status >= 500 || status === 408 || status === 409) return no("YouTube had a problem of its own.", true);
  if (status === 404) return no("YouTube can't find this video any more. Look in YouTube Studio.");
  return no(`YouTube said no (${reason || `error ${status}`}). Look in YouTube Studio for a message about ${name}.`);
}
