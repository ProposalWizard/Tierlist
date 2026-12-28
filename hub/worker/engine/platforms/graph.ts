/**
 * Meta's Graph API, for the door (connect/meta.ts) and the engine (./instagram.ts, ./facebook.ts, ./meta-numbers.ts): what the hub asks
 * permission for, one way to ask Facebook and Instagram something, and what their errors mean in plain words.
 * The login goes in a header, never in an address. What Meta answered never gets into a sentence or the log, only its numbers for what was
 * wrong: Meta changes its words often, and it says itself not to rely on them.
 */
import { META_ASKS } from "../../../shared/asks";
import { clockOf, dayOf, niceDay } from "../../../shared/time";
import type * as T from "../../../shared/types";
import type { Env } from "../../env";
import type { Engine } from "../engine";
import { Lost, Plain } from "../platform";
import { jsonOf } from "./google";

const MIN = 60_000, HOUR = 60 * MIN;
/** The one place for it. v27.0 came out on 14 October 2026, and Meta keeps a version going for about two years. Read its changes before you raise it. */
export const VERSION = "v27.0";
export const DIALOG = `https://www.facebook.com/${VERSION}/dialog/oauth`, GRAPH = `https://graph.facebook.com/${VERSION}`, VIDEOS = `https://graph-video.facebook.com/${VERSION}`, UPLOADS = `https://rupload.facebook.com/video-upload/${VERSION}`;
/** What the hub asks for is in shared/asks.ts, once, because whoever makes the app has to switch exactly that on. Here are the words Facebook's own page uses for it. Everything is needed, except business_management: that one only shows Pages that belong to a business. */
type Asked = (typeof META_ASKS)[keyof typeof META_ASKS][number]; type Words = Partial<Record<Asked, string>>;
export const FOR_BOTH = { pages_show_list: "show a list of the Pages you manage", pages_read_engagement: "read content posted on the Page" } as const satisfies Words;
export const FOR_PAGE = { pages_manage_posts: "create and manage content on your Page", pages_read_user_content: "read user content on your Page", pages_manage_engagement: "create and manage comments on your Page", read_insights: "access your Page's insights" } as const satisfies Words;
export const FOR_INSTAGRAM = { instagram_basic: "access the profile and posts of the Instagram account", instagram_content_publish: "upload media and create posts for the Instagram account", instagram_manage_comments: "manage comments for the Instagram account", instagram_manage_insights: "access insights for the Instagram account" } as const satisfies Words;
export const SCOPES: readonly Asked[] = [...META_ASKS.page, ...META_ASKS.instagram];

/** The login of one Page. Its Instagram account is used with the same one. It has no end, unless Facebook takes it back. */
export interface Login { token: string; page: string; /** When a person signed in. */ since: number }
export type Json = Record<string, unknown>;
type Value = string | number | boolean | undefined;
export interface Ask { q?: Record<string, Value>; form?: Record<string, Value>; /** Made anew for every try, because a stream can only be sent once. */ body?: () => Promise<BodyInit> | BodyInit; headers?: Record<string, string>; seconds?: number }

/** Meta said no, and this is why. The sentence is for people, the numbers are Meta's own. */
export class Trouble extends Plain {
  /** What was asked for surely didn't happen. With their own kind of trouble nobody knows: Facebook can say "an unknown error occurred" and still have done it. */ readonly sure: boolean;
  constructor(message: string, readonly code: number, readonly sub: number, readonly status: number, retry = false, again?: number, passing = false, readonly data: unknown = null) { super(message, retry, again); this.name = "Trouble"; this.sure = SLOW.has(code) || (status >= 400 && status < 500 && status !== 408 && !passing && !VAGUE.has(code)); }
}
const VAGUE = new Set([0, 1, 2, -1, 6000, 6001]), SLOW = new Set([4, 17, 32, 341, 613, 80001, 80002]);
/** The login works, but it may not do this. */
export class NotAllowed extends Lost { constructor(message: string, readonly code: number) { super(message); this.name = "NotAllowed"; } }

const numbers = (v: Record<string, Value> | undefined) => Object.entries(v ?? {}).filter((x): x is [string, string | number | boolean] => x[1] !== undefined).map(([k, x]) => [k, String(x)] as [string, string]);
/** Meta's own ids are numbers, a post's are two. Anything else came from somewhere else and has no business in an address. */
export const isId = (s: string | null | undefined): s is string => !!s && /^\d{1,40}(_\d{1,40})?$/.test(s);
/** Our login and our files only ever go to Meta. */
const isMetas = (env: Env, url: string) => { const real = !env.PRETEND ? url : url.startsWith(`${env.PRETEND}/`) ? `https://${url.slice(env.PRETEND.length + 1)}` : ""; return /^https:\/\/([a-z0-9-]+\.)*facebook\.com\//.test(real); };

/** Facebook or Instagram, as one account sees it. */
export class Meta {
  readonly on: "Instagram" | "Facebook";
  /** How much of what Meta allows is used up, in percent. */ used = 0;
  constructor(readonly e: Engine, readonly a: T.Account, private login: Login) { this.on = a.platform === "instagram" ? "Instagram" : "Facebook"; }
  /** This account's own id. */
  get me() { if (!isId(this.a.externalId)) throw new Lost(`${this.a.name} isn't connected properly. Connect it again.`); return this.a.externalId; }
  /** One question or one order. `path` is what comes after the version, or a whole address of Meta's. */
  async call<V = Json>(method: "GET" | "POST" | "DELETE", path: string, o: Ask = {}): Promise<V> {
    const q = numbers(o.q), to = `${this.e.host(path.startsWith("https://") ? path : `${GRAPH}/${path}`)}${q.length ? `?${new URLSearchParams(q)}` : ""}`;
    if (!isMetas(this.e.env, to)) throw new Error("an address that isn't Meta's: nothing was sent");
    for (let again = false; ; again = true) {
      const token = this.login.token, r = await this.e.fetch(to, { method, redirect: "manual", headers: { authorization: `${/rupload/.test(path) ? "OAuth" : "Bearer"} ${token}`, ...o.headers }, ...(o.form ? { body: new URLSearchParams(numbers(o.form)) } : o.body ? { body: await o.body() } : {}) }, o.seconds ?? 60), b = await jsonOf(r);
      this.used = Math.max(this.used, share(r.headers.get("x-app-usage")), share(r.headers.get("x-business-use-case-usage"))); if (r.ok && !b.error) return b as V;
      const x = this.trouble(r.status, b, r.headers.get("x-business-use-case-usage"));
      // Somebody has just connected the account again, so there is a newer login than ours.
      const newer = x instanceof Lost && !again ? this.e.login<Login>(this.a) : null; if (newer && newer.token !== token) { this.login = newer; continue; } throw x;
    }
  }
  /** Up to fifty questions in one request. Each gets its own answer, and one that fails doesn't spoil the others. Meta counts every one of them for its own limits. */
  async many(asks: { path: string; q?: Record<string, Value> }[]): Promise<(Json | Error)[]> {
    if (!asks.length) return []; const batch = asks.map(({ path, q }) => ({ method: "GET", relative_url: `${VERSION}/${path}${q ? `?${new URLSearchParams(numbers(q))}` : ""}` }));
    const l = await this.call<unknown>("POST", "", { form: { batch: JSON.stringify(batch) }, seconds: 90 }); if (!Array.isArray(l) || l.length !== asks.length) throw new Trouble(`${this.on} had a problem of its own.`, 0, 0, 500, true);
    const out = l.map((x: { code?: number; body?: string; headers?: { name?: string; value?: string }[] } | null): Json | Error => {
      if (!x) return new Trouble(`${this.on} was too slow.`, 0, 0, 500, true); let b: Json = {}; try { b = JSON.parse(x.body ?? "") as Json; } catch { /* no answer, then */ }
      // How much is used up, and how long to wait, is only on the answers inside.
      const usage = x.headers?.find((h) => h.name?.toLowerCase() === "x-business-use-case-usage")?.value ?? null; this.used = Math.max(this.used, share(usage)); return (x.code ?? 0) < 300 && !b.error ? b : this.trouble(x.code ?? 500, b, usage);
    });
    // One of these would mean all of them: the login has ended.
    const lost = out.find((x) => x instanceof Lost && !(x instanceof NotAllowed)); if (lost) throw lost as Error; return out;
  }
  trouble(status: number, b: Json, usage?: string | null): Error {
    // The upload server has its own way of saying it.
    const own = b.debug_info as { retriable?: boolean; type?: string } | undefined; if (own && !b.error) return own.type === "NotAuthorizedError" ? says({ status: 401, code: 190, sub: 0, on: this.on, name: this.a.name, now: this.e.now, tz: this.e.space.tz }) : new Trouble(own.retriable ? `${this.on} couldn't get the file from the hub.` : `${this.on} couldn't take in the video file.`, 6000, 0, status, own.retriable !== false || status >= 500);
    const x = (b.error ?? {}) as { code?: number; error_subcode?: number; is_transient?: boolean; error_data?: unknown }, wait = minutes(usage ?? null);
    return says({ status, code: Number(x.code ?? 0), sub: Number(x.error_subcode ?? 0), passing: x.is_transient === true, data: x.error_data, on: this.on, name: this.a.name, now: this.e.now, tz: this.e.space.tz, again: wait ? this.e.now + wait * MIN : undefined });
  }
}
type Usage = { call_count?: number; total_time?: number; total_cputime?: number; estimated_time_to_regain_access?: number };
const used = (h: string | null): Usage[] => { try { const v = JSON.parse(h ?? "") as Usage | Record<string, Usage[]>; return "call_count" in v ? [v as Usage] : Object.values(v as Record<string, Usage[]>).flat().filter((x) => x && typeof x === "object"); } catch { return []; } };
const share = (h: string | null) => Math.max(0, ...used(h).flatMap((x) => [x.call_count, x.total_time, x.total_cputime]).map((n) => Number(n) || 0)), minutes = (h: string | null) => Math.max(0, ...used(h).map((x) => Number(x.estimated_time_to_regain_access) || 0));

/** How long to leave it after the nth time that Meta couldn't work with a file. It adds up to a good ten minutes, and it still leaves people time to do something. */
export const rest = (n: number, late: boolean) => Math.min([10_000, MIN, 3 * MIN, 8 * MIN, 10 * MIN][Math.min(Math.max(n, 1), 5) - 1]!, late ? 2 * MIN : Infinity);

/* ------------------------------------------------------------ what it means */
export interface No { status: number; code: number; sub: number; /** Meta says it goes away by itself. */ passing?: boolean; data?: unknown; on: "Instagram" | "Facebook"; name: string; now: number; tz: string; again?: number }
/** Meta's second number says more than the first. These are things a person has to change. */
const FIX: Record<number, string> = {
  2207057: "The moment picked for the cover is past the end of the video. Pick another moment.",
  2207023: "Instagram doesn't take this kind of post from the hub. Post it by hand.", 2207067: "Instagram doesn't take this kind of post from the hub. Post it by hand.",
  2207028: "Instagram takes 2 to 10 pictures in one post. Change how many there are.",
  2207040: "Instagram takes 20 @names at most. Take some out.",
  2207026: "Instagram can't use this video file. Export it again as an MP4 (H.264, with AAC sound) and upload it as a new version.",
  2207004: "A picture is over 8 MB, which is too big for Instagram. Upload a smaller one as a new version.",
  2207005: "Instagram only takes JPG pictures. Upload them as JPG, as a new version.",
  2207009: "A picture is too tall or too wide for Instagram. It has to be between 4:5 and 1.91:1. Upload it in another shape, as a new version.",
  2207010: "The caption is too long for Instagram. Keep it under 2,200 letters and 30 hashtags.",
  1363040: "Facebook only takes upright Reels (9:16). Upload it in that shape, as a new version.",
  1363127: "The video is too small for a Reel on Facebook. Export it at 1080 by 1920 and upload it as a new version.",
  1363128: "Facebook takes Reels of 3 to 90 seconds. Upload one that is that long, as a new version.",
  1363129: "Facebook takes Reels with 24 to 60 pictures a second. Export it again like that and upload it as a new version.",
  1366046: "Facebook can't use one of the pictures. Upload them as JPG, under 4 MB each, as a new version.",
};
/** Things that go away by themselves, or with the file sent once more. */
const PASSING: Record<number, string> = { 2207003: "Instagram couldn't get the file from the hub in time.", 2207052: "Instagram couldn't get the file from the hub.", 2207020: "Instagram forgot what the hub had sent.", 2207006: "Instagram forgot what the hub had sent.", 2207008: "Instagram can't put it out at this moment.", 2207027: "Instagram isn't done with it yet." };
const OUT = new Set([102, 104, 190]);
export function says(o: No): Error {
  const { status, code, sub, on, name, now } = o, no = (text: string, retry = false, again?: number) => new Trouble(text, code, sub, status, retry, Math.max(o.again ?? 0, again ?? 0) || undefined, o.passing, o.data ?? null);
  if (OUT.has(code)) return new Lost(
    sub === 458 ? `Somebody took the hub out of their Facebook settings, so it can't get into ${name}. Connect it again.`
    : sub === 459 || sub === 464 ? `Facebook wants the person who connected ${name} to sign in at facebook.com and do what it asks there. After that, connect it again.`
    : sub === 460 ? `Somebody changed their Facebook password, and that signed the hub out of ${name}. Connect it again.`
    : sub === 492 ? `The person who connected ${name} can't manage that Page any more. Let somebody who can connect it again.`
    : `Facebook signed the hub out of ${name}. Connect it again.`);
  if (sub === 2207050) return no(`Instagram has restricted ${name}. Open the Instagram app and do what it asks there, then try again.`);
  if (sub === 2207051) return no(`Instagram has stopped ${name} from posting for now, because it took this for spam. Wait a day, or post it by hand in the app.`);
  if (sub === 2207042 || code === 9) return no(`${name} has put out as many posts as Instagram lets other apps do in 24 hours. Pick a later time, or post it by hand in the app.`, true, now + 10 * MIN);
  if (code === 368) return no(`Facebook has stopped ${name} from posting for now, because it saw something against its rules. Look on the Page for its message, then try again.`);
  if (Object.hasOwn(FIX, sub)) return no(FIX[sub]!);
  if (Object.hasOwn(PASSING, sub)) return no(PASSING[sub]!, true);
  if (SLOW.has(code) || status === 429) return no(`${on} asks the hub to slow down.${o.again && o.again - now > 10 * MIN ? ` It can go on from ${o.again - now > 12 * HOUR ? `${niceDay(dayOf(o.again, o.tz))} at ` : ""}${clockOf(o.again, o.tz)}.` : ""}`, true, now + MIN);
  if (code === 10 || code === 283 || (code >= 200 && code < 300)) return new NotAllowed(`Facebook doesn't let the hub do this with ${name}. Connect it again, leave everything switched on there, and make sure you can manage the Page.`, code);
  if (code === 101) return no("Facebook doesn't know the hub's app any more. Look at the App ID and the secret on Settings, App keys.", true);
  if (code === 2635) return no(`The hub talks to ${on} in a way it doesn't take any more. The hub needs an update.`);
  if (code === 506) return no("Facebook says this very post is on the Page already. Look there. If it isn't, change the words a little and try again.");
  if (code === 324) return no("Facebook can't read one of the pictures. Upload them as JPG, as a new version.");
  if (code === 352 || code === 382) return no(`${on} can't use this video file. Export it again as an MP4 (H.264, with AAC sound) and upload it as a new version.`);
  if (code === 389 || code === 9004 || code === -2) return no(`${on} couldn't get the file from the hub.`, true);
  if (code === 6000 || code === 6001) return no(`${on} couldn't take in the video file.`, true);
  if (o.passing || code === 1 || code === 2 || code === -1 || status >= 500 || status === 408 || (!code && status !== 404)) return no(`${on} had a problem of its own.`, true);
  if ((code === 100 && sub === 33) || code === 803 || status === 404) return no(`${on} can't find this any more. Look ${on === "Facebook" ? "on the Page" : "in the Instagram app"}.`);
  return no(`${on} said no (number ${code}${sub ? `/${sub}` : ""}). Look ${on === "Facebook" ? "on the Page" : "in the Instagram app"} for a message about ${name}, or post it by hand.`);
}
