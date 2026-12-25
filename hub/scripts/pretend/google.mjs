// Pretend Google: the sign-in page, YouTube (uploads, videos, covers, playlists, comments) and its numbers. Written from
// docs/providers-youtube-meta.md and Google's own pages as they were on 25 December 2026, and as strict as they are: what the
// real one refuses, this refuses, with the same kind of answer. It counts what goes public in `save.google.went`, so a test can
// see a double, and writes down clumsy things a real one would forgive in `save.google.oops`.
//
// Told to misbehave with POST /_/set {"google":{ … }}:
//   quota: true             the day's units are used up          uploads: "project" or "channel"   the day's uploads are used up
//   revoked: true           every login is gone                  testing: true                     a login ends after 7 days
//   untick: ["…scope…"]     the person unticks these boxes       processing: <ms>                  how long a video is worked on (12 s)
//   broken: "codec"         the next video fails in processing   rejected: "duplicate"             the next video is turned down
//   noCovers: true          the channel may not set covers       laggy: <ms>                       a timed video goes public this much later
//   seconds, width, height  what the next uploads look like      session: <ms>                     how long an upload address lives (1 week)
//   off: ["youtube"]        that API isn't turned on in Google Cloud (also "youtubeanalytics", "youtubereporting")
//   hides: <ms>             a new video doesn't show up in lists for this long
//   denies: <ms>            it is public, and for this long YouTube says that it is private; with wrong: "gone" that there is no such
//                           video, with "failed" that it is broken. again: "no" or "gone": what a second request to make it public gets
//   blank: true or an id    there is no such video, whatever is asked about it. True: about any that was uploaded with the hub
import { createHash, randomBytes } from "node:crypto";

const HOUR = 3_600_000, DAY = 24 * HOUR, KB256 = 262_144, SCOPE = "https://www.googleapis.com/auth/";
const KNOWN_SCOPES = ["youtube.force-ssl", "youtube.readonly", "youtube", "youtube.upload", "yt-analytics.readonly", "yt-analytics-monetary.readonly"].map((s) => SCOPE + s);
const WRITE = [SCOPE + "youtube.force-ssl", SCOPE + "youtube"], UPLOAD = [...WRITE, SCOPE + "youtube.upload"], READ = [...WRITE, SCOPE + "youtube.readonly"], NUMBERS = [SCOPE + "yt-analytics.readonly"];
const STATUS = { 400: "INVALID_ARGUMENT", 401: "UNAUTHENTICATED", 403: "PERMISSION_DENIED", 404: "NOT_FOUND", 409: "ABORTED", 413: "OUT_OF_RANGE", 429: "RESOURCE_EXHAUSTED", 500: "INTERNAL", 503: "UNAVAILABLE" };
const no = (code, reason, message, domain = "youtube.common") => Response.json({ error: { code, message, errors: [{ message, domain, reason }], status: STATUS[code] } }, { status: code });
const say = (v, status = 200, headers = {}) => Response.json(v, { status, headers });
const id = (n) => randomBytes(48).toString("base64url").replace(/[-_]/g, "x").slice(0, n);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const pacific = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
const iso = (ms) => new Date(ms).toISOString().replace(".000Z", "Z");
const num = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
class Refuse extends Error { constructor(answer) { super("refused"); this.answer = answer; } }
const stop = (...a) => { throw new Refuse(no(...a)); };

/* ---------- what is kept ---------- */
function world(ctx) {
  if (ctx.save.google) return ctx.save.google;
  const now = ctx.now(), g = ctx.save.google = { people: {}, codes: {}, refresh: {}, access: {}, granted: {}, channels: {}, videos: {}, sessions: {}, playlists: {}, threads: [], jobs: [], used: { day: pacific(now), units: 0, uploads: 0 }, went: [], deleted: [], oops: [] };
  const channel = (cid, title, handle, subs, more = {}) => { g.channels[cid] = { id: cid, title, handle, subs, uploads: `UU${cid.slice(2)}`, since: now - 400 * DAY, long: "allowed", ...more }; return cid; };
  const kib = channel("UCpretendKnowItBall00001", "KnowItBall", "@knowitball", 48_300), cuts = channel("UCpretendKibCuts00000002", "KnowItBall Cuts", "@knowitballcuts", 1_240, { long: "eligible" });
  g.playlists = { PLpretendShorts00000001: { channelId: kib, title: "All Shorts", items: [] } };
  g.people = { main: { name: "The KnowItBall account", channel: kib }, cuts: { name: "The Cuts account", channel: cuts }, empty: { name: "An account without a channel", channel: null } };
  const old = [["Why Arsenal can't stop scoring from corners", 41, 3, true], ["The slip that cost a title", 58, 9, true], ["Guess the club from three transfers", 35, 16, true], ["How PSG press, explained in 9 minutes", 544, 24, false], ["Every last-minute winner of the season", 612, 40, false], ["The keeper who scored five", 47, 55, true]];
  old.forEach(([title, seconds, days, short], i) => { const v = video(g, kib, { snippet: { title, description: `${title}. #football`, tags: ["football"], categoryId: "17" }, status: { privacyStatus: "public" } }, { at: now - days * DAY, seconds, width: short ? 1080 : 1920, height: short ? 1920 : 1080, id: `oldvideo00${i}` }); v.publicAt = v.uploadedAt; });
  video(g, kib, { snippet: { title: "Not out yet", description: "", tags: [], categoryId: "17" }, status: { privacyStatus: "private" } }, { at: now - 2 * DAY, seconds: 30, id: "oldprivate1" });
  [["oldvideo000", "Best explanation of a corner routine I have seen", 214, 2], ["oldvideo000", "Do Spurs next, please", 31, 1], ["oldvideo001", "Still hurts", 480, 7], ["oldvideo003", "What app do you use for the drawings?", 12, 5]].forEach(([vid, text, likes, days], i) => thread(g, vid, `Viewer ${i + 1}`, text, likes, now - days * DAY + i * HOUR));
  return g;
}
function video(g, channelId, body, o) {
  const s = body.status ?? {}, v = {
    id: o.id ?? id(11), channelId, snippet: { title: body.snippet.title, description: body.snippet.description ?? "", tags: body.snippet.tags ?? [], categoryId: body.snippet.categoryId ?? "22", defaultLanguage: body.snippet.defaultLanguage, publishedAt: o.at },
    status: { privacyStatus: s.privacyStatus ?? "public", publishAt: s.publishAt ? Date.parse(s.publishAt) : null, license: s.license ?? "youtube", embeddable: s.embeddable ?? true, publicStatsViewable: s.publicStatsViewable ?? true, selfDeclaredMadeForKids: s.selfDeclaredMadeForKids ?? null, containsSyntheticMedia: s.containsSyntheticMedia ?? null },
    paid: body.paidProductPlacementDetails?.hasPaidProductPlacement ?? null, uploadedAt: o.at, doneAt: o.doneAt ?? o.at, publicAt: null, seconds: o.seconds ?? 40, width: o.width ?? 1080, height: o.height ?? 1920, bytes: o.bytes ?? 0, sha: o.sha ?? null, notify: o.notify ?? null, broken: o.broken ?? null, rejected: o.rejected ?? null, cover: null, edits: 0,
  };
  g.videos[v.id] = v; return v;
}
function thread(g, videoId, author, text, likes, at) { g.threads.push({ id: `Ug${id(24)}`, videoId, channelId: g.videos[videoId].channelId, author, text, likes, at, replies: [] }); }
const went = (g, v, at, to, by) => g.went.push({ videoId: v.id, channelId: v.channelId, title: v.snippet.title, at, to, by });
/** Turns the clock on for what happens by itself: a timed video goes public when it is finished and its time has come. */
function live(ctx) {
  const g = world(ctx), now = ctx.now(), how = ctx.how.google ?? {}, today = pacific(now); if (g.used.day !== today) g.used = { day: today, units: 0, uploads: 0 };
  for (const v of Object.values(g.videos)) {
    const s = v.status, due = s.publishAt && s.publishAt + (how.laggy ?? 0);
    if (s.privacyStatus === "private" && due && due <= now && v.doneAt <= now && !v.broken && !v.rejected) { v.publicAt = Math.max(due, v.doneAt); v.snippet.publishedAt = v.publicAt; s.privacyStatus = "public"; s.publishAt = null; went(g, v, v.publicAt, "public", "timer"); }
  }
  return { g, now, how };
}
/** Somebody asked for it to be seen now. */
function show(g, v, now, by) { if (v.status.privacyStatus === "public" && !v.publicAt) { v.publicAt = now; v.snippet.publishedAt = now; } went(g, v, now, v.status.privacyStatus, by); }

/* ---------- signing in ---------- */
const page = (title, body, status = 200) => new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>${title}</title><style>body{font:17px/1.5 system-ui;max-width:30em;margin:8vh auto;padding:0 20px;color-scheme:light dark}label{display:block;padding:6px 0}button{font:inherit;padding:10px 22px;border-radius:99px;border:1px solid #8888;cursor:pointer;margin:14px 8px 0 0}button[value=yes]{background:#0b57d0;color:#fff;border-color:#0b57d0}small{opacity:.7}fieldset{border:1px solid #8885;border-radius:12px;margin:14px 0;padding:10px 16px}</style><body>${body}`, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
const blocked = (why) => page("Pretend Google", `<h1>Access blocked: this app's request is invalid</h1><p>${esc(why)}</p>`, 400);
const NAMES = { "youtube.force-ssl": "See, edit and permanently delete your YouTube videos, ratings, comments and captions", "youtube.readonly": "View your YouTube account", "yt-analytics.readonly": "View YouTube Analytics reports for your YouTube content", "youtube.upload": "Manage your YouTube videos", youtube: "Manage your YouTube account" };
const AUTH = ["client_id", "redirect_uri", "response_type", "scope", "access_type", "prompt", "include_granted_scopes", "state", "login_hint", "enable_granular_consent"];

async function accounts(req, url, ctx) {
  const { g, now, how } = live(ctx), q = url.searchParams;
  if (url.pathname === "/o/oauth2/v2/auth" && req.method === "GET") {
    for (const k of ["client_id", "redirect_uri", "response_type", "scope"]) if (!q.get(k)) return blocked(`Error 400: invalid_request. Required parameter is missing: ${k}`);
    if (!/\.apps\.googleusercontent\.com$/.test(q.get("client_id"))) return blocked("Error 401: invalid_client. The OAuth client was not found."); if (q.get("response_type") !== "code") return blocked("Error 400: unsupported_response_type");
    const to = new URL(q.get("redirect_uri")); if (to.hash || (to.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(to.hostname))) return blocked("Error 400: redirect_uri_mismatch");
    const bad = q.get("scope").split(" ").find((s) => !KNOWN_SCOPES.includes(s)); if (bad) return blocked(`Error 400: invalid_scope. ${bad}`); for (const k of q.keys()) if (!AUTH.includes(k)) return blocked(`Error 400: invalid_request. Unknown parameter: ${k}`);
    const people = Object.entries(g.people).map(([k, p], i) => `<label><input type=radio name=who value=${k} ${i ? "" : "checked"}> <b>${esc(p.name)}</b> <small>${p.channel ? esc(g.channels[p.channel].title) : "no channel"}</small></label>`).join("");
    const boxes = q.get("scope").split(" ").map((s) => `<label><input type=checkbox name=ok value="${esc(s)}" checked> ${esc(NAMES[s.slice(SCOPE.length)] ?? s)}</label>`).join("");
    return page("Pretend Google", `<h1>Sign in with (pretend) Google</h1><p><small>This is not Google. It runs on this machine, so nothing real is touched.</small></p><form action="${ctx.base}/accounts.google.com/allow">${[...q].map(([k, v]) => `<input type=hidden name="${esc(k)}" value="${esc(v)}">`).join("")}<input type=hidden name=boxes value=1><fieldset><legend>Which account?</legend>${people}</fieldset><fieldset><legend>The hub wants to</legend>${boxes}</fieldset><button name=answer value=yes>Allow</button><button name=answer value=no>Cancel</button></form>`);
  }
  if (url.pathname === "/allow") {
    const to = new URL(q.get("redirect_uri")), go = (o) => { for (const [k, v] of Object.entries(o)) to.searchParams.set(k, v); if (q.get("state")) to.searchParams.set("state", q.get("state")); return new Response(null, { status: 302, headers: { location: to.href } }); };
    if (q.get("answer") === "no") return go({ error: "access_denied" });
    const asked = q.get("scope").split(" "), ticked = (q.get("boxes") ? q.getAll("ok") : asked).filter((s) => asked.includes(s) && !(how.untick ?? []).includes(s.slice(SCOPE.length))), code = `4/0${id(40)}`; if (!ticked.length) return go({ error: "access_denied" });
    g.codes[code] = { client: q.get("client_id"), to: q.get("redirect_uri"), scope: ticked.join(" "), who: q.get("who") ?? "main", offline: q.get("access_type") === "offline", consent: (q.get("prompt") ?? "").split(" ").includes("consent"), at: now }; return go({ code, scope: ticked.join(" ") });
  }
  return new Response("Not found", { status: 404 });
}
async function token(req, url, ctx) {
  const { g, now, how } = live(ctx), bad = (code, error, why) => say({ error, error_description: why }, code); if (url.pathname !== "/token" || req.method !== "POST") return new Response("Not found", { status: 404 });
  if (!/^application\/x-www-form-urlencoded/.test(req.headers.get("content-type") ?? "")) return bad(400, "invalid_request", "Bad Request"); if ([...url.searchParams].length) return bad(400, "invalid_request", "Parameters must be in the body.");
  const f = new URLSearchParams(await req.text()); if (!/\.apps\.googleusercontent\.com$/.test(f.get("client_id") ?? "") || !f.get("client_secret") || f.get("client_secret") === "wrong") return bad(401, "invalid_client", "Unauthorized");
  const access = (r) => { const t = `ya29.${id(60)}`; g.access[t] = { refresh: r.key, scope: r.scope, who: r.who, endsAt: now + HOUR }; return t; };
  if (f.get("grant_type") === "authorization_code") {
    const c = g.codes[f.get("code")]; if (!c || c.used || now - c.at > 10 * 60_000 || c.client !== f.get("client_id")) return bad(400, "invalid_grant", "Malformed auth code."); if (c.to !== f.get("redirect_uri")) return bad(400, "redirect_uri_mismatch", "Bad Request");
    // A refresh token comes only when it was asked for, and after the first time only with prompt=consent.
    c.used = true; const key = `1//0${id(48)}`, first = !g.granted[`${c.client}/${c.who}`]; g.granted[`${c.client}/${c.who}`] = true; g.refresh[key] = { key, client: c.client, scope: c.scope, who: c.who, at: now, endsAt: how.testing ? now + 7 * DAY : null };
    return say({ access_token: access(g.refresh[key]), expires_in: 3599, ...(c.offline && (first || c.consent) ? { refresh_token: key, ...(how.testing ? { refresh_token_expires_in: 604_799 } : {}) } : {}), scope: c.scope, token_type: "Bearer" });
  }
  if (f.get("grant_type") === "refresh_token") {
    const r = g.refresh[f.get("refresh_token")]; if (!r || r.dead || how.revoked || r.client !== f.get("client_id") || (r.endsAt && r.endsAt <= now)) return bad(400, "invalid_grant", "Token has been expired or revoked."); return say({ access_token: access(r), expires_in: 3599, scope: r.scope, token_type: "Bearer" });
  }
  return bad(400, "unsupported_grant_type", `Invalid grant_type: ${f.get("grant_type")}`);
}

/* ---------- YouTube ---------- */
/** An API that isn't turned on in the project answers in Google's newer way: the reason is in `details`. */
const off = (c, api, name) => { if (!(c.how.off ?? []).includes(api)) return; const message = `${name} has not been used in project 123456789012 before or it is disabled. Enable it by visiting https://console.developers.google.com/apis/api/${api}.googleapis.com/overview?project=123456789012 then retry.`; throw new Refuse(say({ error: { code: 403, message, errors: [{ message, domain: "usageLimits", reason: "accessNotConfigured", extendedHelp: "https://console.developers.google.com" }], status: "PERMISSION_DENIED", details: [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: "SERVICE_DISABLED", domain: "googleapis.com", metadata: { service: `${api}.googleapis.com`, consumer: "projects/123456789012" } }] } }, 403)); };
/** Who is calling, and may they? Gives back their channel. */
function caller(c, req, scopes, channel = true) {
  const { g, now, how } = c, t = /^Bearer (\S+)$/.exec(req.headers.get("authorization") ?? "")?.[1], a = t && g.access[t]; if (!t) stop(401, "required", "Login Required.", "global");
  if (!a || how.revoked || a.endsAt <= now || g.refresh[a.refresh]?.dead) stop(401, "authError", "Request had invalid authentication credentials. Expected OAuth 2 access token, login cookie or other valid authentication credential.", "global");
  if (!a.scope.split(" ").some((s) => scopes.includes(s))) stop(403, "insufficientPermissions", "Request had insufficient authentication scopes.", "global");
  const ch = g.people[a.who].channel; if (!ch && channel) stop(401, "youtubeSignupRequired", "Unauthorized", "youtube.header"); return g.channels[ch] ?? null;
}
function pay(c, units) { const { g, how } = c; if (how.quota || g.used.units + units > 10_000) stop(403, "quotaExceeded", 'The request cannot be completed because you have exceeded your <a href="/youtube/v3/getting-started#quota">quota</a>.', "youtube.quota"); g.used.units += units; }
function only(url, allowed, needed = []) { for (const k of url.searchParams.keys()) if (!allowed.includes(k)) stop(400, "unexpectedParameter", `Unexpected parameter: ${k}`, "youtube.parameter"); for (const k of needed) if (!url.searchParams.get(k)) stop(400, "missingRequiredParameter", `Required parameter: ${k}`, "youtube.parameter"); }
function parts(url, allowed) { const l = (url.searchParams.get("part") ?? "").split(",").filter(Boolean); if (!l.length) stop(400, "missingRequiredParameter", "Required parameter: part", "youtube.parameter"); for (const p of l) if (!allowed.includes(p)) stop(400, "unknownPart", `'${p}'`, "youtube.part"); return l; }
const CATEGORIES = ["1", "2", "10", "15", "17", "19", "20", "22", "23", "24", "25", "26", "27", "28", "29"], VIDEO_PARTS = ["snippet", "status", "statistics", "contentDetails", "processingDetails", "player", "paidProductPlacementDetails", "localizations", "recordingDetails", "topicDetails", "liveStreamingDetails", "id"];
const FIELDS = { snippet: ["title", "description", "tags", "categoryId", "defaultLanguage", "defaultAudioLanguage"], status: ["privacyStatus", "publishAt", "license", "embeddable", "publicStatsViewable", "selfDeclaredMadeForKids", "containsSyntheticMedia"], paidProductPlacementDetails: ["hasPaidProductPlacement"] };
const letters = (s) => [...s].length, unknown = (name, at) => stop(400, "invalid", `Invalid JSON payload received. Unknown name "${name}" at '${at}': Cannot find field.`, "global");
/** The checks on a video's own details, for a new one (`old` null) and for a change. */
function details(b, want, now, old) {
  if (!b || typeof b !== "object") stop(400, "parseError", "Parse Error", "global"); const bad = (reason, what) => stop(400, reason, `The request metadata specifies an invalid ${what}.`, "youtube.video");
  for (const k of Object.keys(b)) { if (["id", "kind", "etag"].includes(k)) continue; if (!FIELDS[k]) unknown(k, "video"); if (!want.includes(k)) stop(400, "unexpectedPart", `The part names given do not match the resource: ${k}`, "youtube.part"); for (const f of Object.keys(b[k])) if (!FIELDS[k].includes(f)) unknown(f, `video.${k}`); }
  if (want.includes("snippet")) {
    const s = b.snippet ?? {}; if (typeof s.title !== "string" || !s.title.trim() || letters(s.title) > 100 || /[<>]/.test(s.title)) bad("invalidTitle", "or empty video title"); if (s.description !== undefined && (typeof s.description !== "string" || letters(s.description) > 5000 || /[<>]/.test(s.description))) bad("invalidDescription", "video description");
    if (s.tags !== undefined && (!Array.isArray(s.tags) || s.tags.some((t) => typeof t !== "string" || /[<>]/.test(t)) || s.tags.reduce((n, t) => n + letters(t) + (/\s/.test(t) ? 2 : 0), Math.max(0, s.tags.length - 1)) > 500)) bad("invalidTags", "video keywords"); if ((old && s.categoryId === undefined) || (s.categoryId !== undefined && !CATEGORIES.includes(String(s.categoryId)))) bad("invalidCategoryId", "category ID");
  }
  if (want.includes("status") && b.status) {
    const s = b.status; if (s.privacyStatus !== undefined && !["public", "private", "unlisted"].includes(s.privacyStatus)) stop(400, "invalidVideoMetadata", "The request metadata is invalid.", "youtube.video"); if (s.license !== undefined && !["youtube", "creativeCommon"].includes(s.license)) stop(403, "forbiddenLicenseSetting", "The request attempts to set an invalid license for the video.", "youtube.video");
    for (const k of ["embeddable", "publicStatsViewable", "selfDeclaredMadeForKids", "containsSyntheticMedia"]) if (s[k] !== undefined && typeof s[k] !== "boolean") stop(400, "invalid", `Invalid value at 'video.status.${k}' (TYPE_BOOL)`, "global");
    // A time is only for a video that is sent as private in the same request, and that was never public.
    if (s.publishAt !== undefined) { const t = Date.parse(s.publishAt); if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(s.publishAt) || Number.isNaN(t) || s.privacyStatus !== "private" || old?.publicAt || t > now + 730 * DAY) bad("invalidPublishAt", "scheduled publishing time"); }
  }
}
const upload = (v, now) => (v.doneAt > now ? "uploaded" : v.broken ? "failed" : v.rejected ? "rejected" : "processed"), pic = (ctx, v, name = "mqdefault") => `${ctx.base}/i.ytimg.com/vi/${v.id}/${name}.jpg`;
const seen = (v, now) => { if (!v.publicAt || v.publicAt > now) return { views: 0, likes: 0, comments: 0 }; const h = num(v.id), top = 1500 + (h % 60_000), age = (now - v.publicAt) / DAY, views = Math.round(top * (1 - Math.exp(-age / 3)) + age * (h % 40)); return { views, likes: Math.round(views * 0.045), comments: Math.round(views * 0.003) }; };
const length = (v) => { const s = Math.round(v.seconds), m = Math.floor(s / 60), h = Math.floor(m / 60); return `PT${h ? `${h}H` : ""}${m % 60 ? `${m % 60}M` : ""}${s % 60 ? `${s % 60}S` : ""}`; };
const blank = (c, v) => (c.how.blank === true ? !/^old/.test(v.id) : c.how.blank === v.id);
/** It is public, and YouTube doesn't say so yet. */
const denied = (ctx, v, now) => v.publicAt != null && now - v.publicAt < (ctx.how.google?.denies ?? 0);
function shape(ctx, g, v, list, mine, now, q) {
  if (denied(ctx, v, now)) v = { ...v, broken: ctx.how.google.wrong === "failed" ? "codec" : v.broken, publicAt: null, snippet: { ...v.snippet, publishedAt: v.uploadedAt }, status: { ...v.status, privacyStatus: "private", publishAt: null } };
  const s = seen(v, now), done = v.doneAt <= now, o = { kind: "youtube#video", etag: id(12), id: v.id }, thumb = (name, width, height) => ({ url: pic(ctx, v, name), width, height });
  if (list.includes("snippet")) o.snippet = { publishedAt: iso(v.snippet.publishedAt), channelId: v.channelId, title: v.snippet.title, description: v.snippet.description, thumbnails: { default: thumb("default", 120, 90), medium: thumb("mqdefault", 320, 180), high: thumb("hqdefault", 480, 360) }, channelTitle: g.channels[v.channelId].title, ...(v.snippet.tags.length ? { tags: v.snippet.tags } : {}), categoryId: v.snippet.categoryId, liveBroadcastContent: "none", ...(v.snippet.defaultLanguage ? { defaultLanguage: v.snippet.defaultLanguage } : {}), localized: { title: v.snippet.title, description: v.snippet.description } };
  // `containsSyntheticMedia` is only told back on a write, never when reading.
  if (list.includes("status")) o.status = { uploadStatus: upload(v, now), ...(v.broken && done ? { failureReason: v.broken } : {}), ...(v.rejected && done ? { rejectionReason: v.rejected } : {}), privacyStatus: v.status.privacyStatus, ...(v.status.publishAt ? { publishAt: iso(v.status.publishAt) } : {}), license: v.status.license, embeddable: v.status.embeddable, publicStatsViewable: v.status.publicStatsViewable, madeForKids: false, ...(v.status.selfDeclaredMadeForKids !== null && mine ? { selfDeclaredMadeForKids: v.status.selfDeclaredMadeForKids } : {}) };
  if (list.includes("statistics")) o.statistics = { viewCount: String(s.views), likeCount: String(s.likes), favoriteCount: "0", commentCount: String(g.threads.filter((t) => t.videoId === v.id).reduce((n, t) => n + 1 + t.replies.length, 0) + s.comments) };
  if (list.includes("contentDetails")) o.contentDetails = { duration: done && !v.broken ? length(v) : "P0D", dimension: "2d", definition: "hd", caption: "false", licensedContent: false, contentRating: {}, projection: "rectangular", hasCustomThumbnail: !!v.cover };
  if (list.includes("processingDetails")) o.processingDetails = { processingStatus: !done ? "processing" : v.broken ? "failed" : v.rejected ? "terminated" : "succeeded", fileDetailsAvailability: "available", processingIssuesAvailability: "available", tagSuggestionsAvailability: "inProgress", editorSuggestionsAvailability: "inProgress", thumbnailsAvailability: done ? "available" : "inProgress" };
  if (list.includes("player")) { const max = Number(q?.get("maxHeight") ?? 0); o.player = { embedHtml: "", ...(max && done ? { embedHeight: String(max), embedWidth: String(Math.round((max * v.width) / v.height)) } : {}) }; }
  if (list.includes("paidProductPlacementDetails")) o.paidProductPlacementDetails = { hasPaidProductPlacement: !!v.paid }; return o;
}
async function body(req) { if (!/^application\/json/.test(req.headers.get("content-type") ?? "")) stop(400, "parseError", "This API requires Content-Type: application/json.", "global"); try { return JSON.parse(await req.text()); } catch { return stop(400, "parseError", "Parse Error", "global"); } }
const list = (kind, items, more = {}) => say({ kind: `youtube#${kind}`, etag: id(12), pageInfo: { totalResults: items.length, resultsPerPage: items.length }, items, ...more });

const YOUTUBE = {
  /* a new upload: first the details, then the pieces to the address we give back */
  async "POST /upload/youtube/v3/videos"({ req, url, q, c, ctx }) {
    const { g, now, how } = c; only(url, ["uploadType", "part", "notifySubscribers", "autoLevels", "stabilize"], ["uploadType"]); if (q.get("uploadType") !== "resumable") stop(501, "notImplemented", "Only resumable uploads are pretended.");
    const ch = caller(c, req, UPLOAD), want = parts(url, VIDEO_PARTS), b = await body(req), total = Number(req.headers.get("x-upload-content-length")), type = req.headers.get("x-upload-content-type") ?? "";
    if (!Number.isInteger(total) || total <= 0) stop(400, "badRequest", "Invalid X-Upload-Content-Length.", "global"); if (!/^video\/[\w.+*-]+$|^application\/octet-stream$/.test(type)) stop(400, "badRequest", `Media type '${type}' is not supported. Valid media types: [video/*, application/octet-stream]`, "global"); if (total > 256 * 1024 ** 3) stop(413, "uploadTooLarge", "The uploaded video exceeds the maximum size.");
    details(b, want, now, null); if (how.uploads === "project" || g.used.uploads >= 100) stop(403, "quotaExceeded", "The request cannot be completed because you have exceeded your quota for video uploads.", "youtube.quota"); if (how.uploads === "channel") stop(400, "uploadLimitExceeded", "The user has exceeded the number of videos they may upload.", "youtube.video");
    if (b.status?.privacyStatus === undefined) g.oops.push("an upload without privacyStatus: it would be public at once"); g.used.uploads++; const key = id(60); g.sessions[key] = { key, channelId: ch.id, body: b, want, total, type, notify: q.get("notifySubscribers") !== "false", got: 0, pieces: [], at: now, videoId: null };
    return new Response(null, { status: 200, headers: { location: `${ctx.base}/www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=${key}&part=${encodeURIComponent(want.join(","))}`, "x-guploader-uploadid": key } });
  },
  async "PUT /upload/youtube/v3/videos"({ req, q, c, ctx }) {
    const { g, now, how } = c, s = g.sessions[q.get("upload_id") ?? ""]; if (!s || now - s.at > (how.session ?? 7 * DAY)) return new Response("Not Found", { status: 404 }); const ch = caller(c, req, UPLOAD); if (ch.id !== s.channelId) stop(403, "forbidden", "Forbidden");
    const range = req.headers.get("content-range") ?? "", b = Buffer.from(await req.arrayBuffer()), more = () => new Response(null, { status: 308, headers: s.got ? { range: `bytes=0-${s.got - 1}` } : {} }), made = () => say(shape(ctx, g, g.videos[s.videoId] ?? s.last, s.want, true, now), 201), bad = (why) => stop(400, "badRequest", why, "global");
    const question = /^bytes \*\/(\d+)$/.exec(range), piece = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(range); if (question) { if (b.length) bad("A question about an upload has no body."); if (Number(question[1]) !== s.total) bad("Wrong total."); return s.videoId ? made() : more(); }
    if (s.videoId) return made(); if (!piece && range) bad("Failed to parse Content-Range header."); const [from, to, total] = piece ? piece.slice(1).map(Number) : [0, s.total - 1, s.total];
    if (total !== s.total || to - from + 1 !== b.length || to >= total) bad("Invalid request. There were not exactly the announced number of bytes in the request."); if (to !== total - 1 && b.length % KB256) bad("Invalid request. Every piece but the last must be a multiple of 256 KB.");
    // Overlapping or skipping: none of it is kept. The real one says so too, a careful sender never gets here.
    if (from !== s.got) { g.oops.push(`a piece from ${from} when ${s.got} was next`); return more(); }
    // {"piece": n}: only the first n bytes arrive, then the line drops.
    if (how.piece) { const n = Math.min(how.piece, b.length - 1); how.piece = 0; s.pieces.push(b.subarray(0, n)); s.got += n; return no(503, "backendError", "Backend Error", "global"); }
    s.pieces.push(b); s.got = to + 1; if (s.got < s.total) return more(); const sha = createHash("sha256"); for (const x of s.pieces) sha.update(x); s.pieces = [];
    const v = s.last = video(g, ch.id, s.body, { at: now, doneAt: now + (how.processing ?? 12_000), bytes: s.total, sha: sha.digest("hex"), notify: s.notify, seconds: how.seconds, width: how.width, height: how.height, broken: how.broken ?? null, rejected: how.rejected ?? null }); how.broken = how.rejected = null;
    s.videoId = v.id; if (v.status.publishAt && v.status.publishAt <= now) { v.status.privacyStatus = "public"; v.status.publishAt = null; } if (v.status.privacyStatus !== "private") show(g, v, now, "upload"); return made();
  },
  async "POST /upload/youtube/v3/thumbnails/set"({ req, url, q, c, ctx, mine }) {
    const { now, how } = c; only(url, ["videoId", "uploadType"], ["videoId"]); const ch = caller(c, req, UPLOAD); pay(c, 50); const v = mine(q.get("videoId"), ch), type = req.headers.get("content-type") ?? "", b = Buffer.from(await req.arrayBuffer()); if (!/^(image\/(jpeg|png)|application\/octet-stream)$/.test(type)) stop(400, "badRequest", `Media type '${type}' is not supported.`, "global");
    if (b.length > 50 * 1024 ** 2) stop(413, "uploadTooLarge", "The uploaded thumbnail image is too large.", "youtube.thumbnail"); if (b.length < 4 || !((b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50))) stop(400, "invalidImage", "The provided image content is invalid.", "youtube.thumbnail");
    if (how.noCovers) stop(403, "forbidden", "The authenticated user doesn't have permissions to upload and set custom video thumbnails.", "youtube.thumbnail"); if (v.height >= v.width && v.seconds <= 180 && v.doneAt > now) stop(403, "forbidden", "The thumbnail can't be set for the specified video.", "youtube.thumbnail");
    v.cover = { bytes: b.length, sha: createHash("sha256").update(b).digest("hex"), at: now }; return say({ kind: "youtube#thumbnailSetResponse", etag: id(12), items: [{ default: { url: pic(ctx, v, "default") }, medium: { url: pic(ctx, v) }, high: { url: pic(ctx, v, "hqdefault") } }] });
  },
  async "GET /youtube/v3/videos"({ req, url, q, c, ctx }) {
    const { g, now } = c; only(url, ["part", "id", "maxHeight", "maxWidth", "hl"], ["id"]); const ch = caller(c, req, READ), want = parts(url, VIDEO_PARTS), ids = q.get("id").split(","); pay(c, 1); if (ids.length > 50) stop(400, "invalidFilters", "The request specifies too many ids.", "youtube.parameter");
    return list("videoListResponse", ids.map((i) => g.videos[i]).filter((v) => v && !blank(c, v) && now >= v.uploadedAt + (c.how.hides ?? 0) && !(c.how.wrong === "gone" && denied(ctx, v, now)) && (v.channelId === ch.id || v.status.privacyStatus !== "private")).map((v) => { if (v.channelId !== ch.id && want.includes("processingDetails")) stop(403, "forbidden", "The request is not properly authorized to access video file or processing information."); return shape(ctx, g, v, want, v.channelId === ch.id, now, q); }));
  },
  async "PUT /youtube/v3/videos"({ req, url, c, ctx, mine }) {
    const { g, now } = c; only(url, ["part"]); const ch = caller(c, req, WRITE), want = parts(url, VIDEO_PARTS), b = await body(req); pay(c, 50); if (!b.id) stop(400, "missingRequiredParameter", "Missing video id", "youtube.parameter"); const v = mine(b.id, ch); if (c.how.again && v.publicAt && b.status?.privacyStatus === "public") { v.again = (v.again ?? 0) + 1; if (c.how.again === "gone") stop(404, "videoNotFound", "The video that you are trying to update cannot be found.", "youtube.video"); stop(403, "forbidden", "The video is public already."); } details(b, want, now, v); v.edits++;
    // What is left out of a part that was named is cleared, or goes back to what YouTube starts with.
    if (want.includes("snippet")) { const s = b.snippet; v.snippet = { ...v.snippet, title: s.title, description: s.description ?? "", tags: s.tags ?? [], categoryId: String(s.categoryId), defaultLanguage: s.defaultLanguage ?? v.snippet.defaultLanguage }; } if (want.includes("paidProductPlacementDetails")) v.paid = b.paidProductPlacementDetails?.hasPaidProductPlacement ?? false;
    if (want.includes("status")) {
      const s = b.status ?? {}, was = v.status.privacyStatus, at = s.publishAt ? Date.parse(s.publishAt) : null; if (s.embeddable === undefined || s.publicStatsViewable === undefined) g.oops.push("a change that left out embeddable or publicStatsViewable: they were turned off");
      v.status = { ...v.status, privacyStatus: s.privacyStatus ?? was, publishAt: s.privacyStatus ? at : v.status.publishAt, license: s.license ?? "youtube", embeddable: s.embeddable ?? false, publicStatsViewable: s.publicStatsViewable ?? false, selfDeclaredMadeForKids: s.selfDeclaredMadeForKids ?? v.status.selfDeclaredMadeForKids, containsSyntheticMedia: s.containsSyntheticMedia ?? v.status.containsSyntheticMedia };
      if (at && at <= now) { v.status.privacyStatus = "public"; v.status.publishAt = null; } if (v.status.privacyStatus !== was) { if (v.status.privacyStatus === "private") went(g, v, now, "private", "change"); else show(g, v, now, "change"); }
    }
    const back = shape(ctx, g, v, want, true, now); if (back.status && v.status.containsSyntheticMedia !== null) back.status.containsSyntheticMedia = v.status.containsSyntheticMedia; return say(back);
  },
  async "DELETE /youtube/v3/videos"({ req, url, q, c, mine }) { const { g } = c; only(url, ["id"], ["id"]); const ch = caller(c, req, WRITE); pay(c, 50); const v = mine(q.get("id"), ch); delete g.videos[v.id]; g.deleted.push({ id: v.id, was: v.status.privacyStatus }); return new Response(null, { status: 204 }); },
  async "GET /youtube/v3/channels"({ req, url, q, c, ctx }) {
    const { g, now } = c; only(url, ["part", "mine", "id", "maxResults"]); const ch = caller(c, req, READ, false), want = parts(url, ["snippet", "statistics", "contentDetails", "status", "brandingSettings", "id"]); pay(c, 1); if (q.get("mine") !== "true" && !q.get("id")) stop(400, "missingRequiredParameter", "No filter selected.", "youtube.parameter");
    const all = q.get("id") ? q.get("id").split(",").map((i) => g.channels[i]).filter(Boolean) : ch ? [ch] : [], vids = (x) => Object.values(g.videos).filter((v) => v.channelId === x.id), face = (x, n) => ({ url: `${ctx.base}/yt3.ggpht.com/${x.id}/${n}`, width: n, height: n });
    const items = all.map((x) => ({ kind: "youtube#channel", etag: id(12), id: x.id, ...(want.includes("snippet") ? { snippet: { title: x.title, description: "", customUrl: x.handle, publishedAt: iso(x.since), thumbnails: { default: face(x, 88), medium: face(x, 240) } } } : {}), ...(want.includes("contentDetails") ? { contentDetails: { relatedPlaylists: { likes: "LL", uploads: x.uploads } } } : {}), ...(want.includes("statistics") ? { statistics: { viewCount: String(vids(x).reduce((n, v) => n + seen(v, now).views, 0)), subscriberCount: String(Number(x.subs.toPrecision(3))), hiddenSubscriberCount: false, videoCount: String(vids(x).filter((v) => v.status.privacyStatus === "public").length) } } : {}), ...(want.includes("status") ? { status: { privacyStatus: "public", isLinked: true, longUploadsStatus: x.long, madeForKids: false } } : {}) }));
    return say({ kind: "youtube#channelListResponse", etag: id(12), pageInfo: { totalResults: items.length, resultsPerPage: 5 }, ...(items.length ? { items } : {}) });
  },
  async "GET /youtube/v3/playlistItems"({ req, url, q, c, ctx }) {
    const { g } = c; only(url, ["part", "playlistId", "maxResults", "pageToken", "videoId"], ["playlistId"]); const ch = caller(c, req, READ), want = parts(url, ["snippet", "contentDetails", "status", "id"]), max = Number(q.get("maxResults") ?? 5); pay(c, 1); if (!(max >= 0 && max <= 50)) stop(400, "invalidValue", `Invalid value '${max}'. Values must be within the range: [0, 50]`, "youtube.parameter");
    const own = g.playlists[q.get("playlistId")]; if (own) { const items = own.items.filter((i) => !q.get("videoId") || i.videoId === q.get("videoId")).slice(0, max); return list("playlistItemListResponse", items.map((i) => ({ kind: "youtube#playlistItem", etag: id(12), id: i.id, ...(want.includes("snippet") ? { snippet: { playlistId: q.get("playlistId"), resourceId: { kind: "youtube#video", videoId: i.videoId } } } : {}) }))); }
    const owner = Object.values(g.channels).find((x) => x.uploads === q.get("playlistId")), from = q.get("pageToken") ? Number(Buffer.from(q.get("pageToken"), "base64url").toString()) : 0; if (Number.isNaN(from)) stop(400, "invalidPageToken", "Invalid page token.", "youtube.parameter"); if (!owner) stop(404, "playlistNotFound", "The playlist identified with the request's playlistId parameter cannot be found.", "youtube.playlistItem");
    const all = Object.values(g.videos).filter((v) => v.channelId === owner.id && (owner.id === ch.id || v.status.privacyStatus === "public") && (!q.get("videoId") || v.id === q.get("videoId"))).sort((a, b) => b.uploadedAt - a.uploadedAt);
    const items = all.slice(from, from + max).map((v, i) => ({ kind: "youtube#playlistItem", etag: id(12), id: `${owner.uploads}.${v.id}`, ...(want.includes("snippet") ? { snippet: { publishedAt: iso(v.uploadedAt), channelId: v.channelId, title: v.snippet.title, description: v.snippet.description, thumbnails: { medium: { url: pic(ctx, v), width: 320, height: 180 } }, channelTitle: owner.title, playlistId: owner.uploads, position: from + i, resourceId: { kind: "youtube#video", videoId: v.id } } } : {}), ...(want.includes("contentDetails") ? { contentDetails: { videoId: v.id, ...(v.publicAt ? { videoPublishedAt: iso(v.publicAt) } : {}) } } : {}), ...(want.includes("status") ? { status: { privacyStatus: v.status.privacyStatus } } : {}) }));
    return list("playlistItemListResponse", items, { pageInfo: { totalResults: all.length, resultsPerPage: max }, ...(max && from + max < all.length ? { nextPageToken: Buffer.from(String(from + max)).toString("base64url") } : {}) });
  },
  async "POST /youtube/v3/playlistItems"({ req, url, c, mine }) {
    const { g } = c; only(url, ["part"]); const ch = caller(c, req, WRITE), want = parts(url, ["snippet", "contentDetails", "status", "id"]), b = await body(req); pay(c, 50); const l = g.playlists[b.snippet?.playlistId], vid = b.snippet?.resourceId?.videoId; if (!want.includes("snippet") || b.snippet?.resourceId?.kind !== "youtube#video") stop(400, "resourceIdRequired", "The request must specify a resource.", "youtube.playlistItem");
    if (!l) stop(404, "playlistNotFound", "The playlist identified with the request's playlistId property cannot be found.", "youtube.playlistItem"); if (l.channelId !== ch.id) stop(403, "playlistItemsNotAccessible", "Forbidden", "youtube.playlistItem"); mine(vid, ch); if (l.items.some((i) => i.videoId === vid)) g.oops.push("a video put in the same playlist twice"); const i = { id: id(40), videoId: vid }; l.items.push(i); return say({ kind: "youtube#playlistItem", id: i.id, snippet: { playlistId: b.snippet.playlistId, resourceId: b.snippet.resourceId } });
  },
  async "GET /youtube/v3/commentThreads"({ req, url, q, c }) {
    const { g } = c; only(url, ["part", "videoId", "allThreadsRelatedToChannelId", "id", "order", "maxResults", "pageToken", "textFormat"]); const ch = caller(c, req, WRITE), want = parts(url, ["snippet", "replies", "id"]), max = Number(q.get("maxResults") ?? 20), by = ["videoId", "allThreadsRelatedToChannelId", "id"].filter((k) => q.get(k)); pay(c, 1);
    if (by.length !== 1) stop(400, by.length ? "incompatibleParameters" : "missingRequiredParameter", "Pick one filter.", "youtube.parameter"); if (!(max >= 1 && max <= 100)) stop(400, "invalidValue", "Values must be within the range: [1, 100]", "youtube.parameter"); if (q.get("order") && !["time", "relevance"].includes(q.get("order"))) stop(400, "invalidValue", "order", "youtube.parameter");
    if (q.get("videoId")) { const v = g.videos[q.get("videoId")]; if (!v) stop(404, "videoNotFound", "The video identified by the videoId parameter could not be found.", "youtube.commentThread"); if (v.noComments) stop(403, "commentsDisabled", "The video identified by the videoId parameter has disabled comments.", "youtube.commentThread"); }
    const text = (t, x) => ({ kind: "youtube#comment", id: x, snippet: { channelId: ch.id, videoId: t.videoId, textDisplay: t.text, textOriginal: t.text, authorDisplayName: t.author, authorProfileImageUrl: "", authorChannelId: { value: t.own ? ch.id : `UC${id(22)}` }, canRate: true, viewerRating: "none", likeCount: t.likes ?? 0, publishedAt: iso(t.at), updatedAt: iso(t.at) } });
    const all = g.threads.filter((t) => (by[0] === "videoId" ? t.videoId === q.get("videoId") : by[0] === "id" ? q.get("id").split(",").includes(t.id) : t.channelId === q.get("allThreadsRelatedToChannelId"))).sort((a, b) => (q.get("order") === "relevance" ? b.likes - a.likes : b.at - a.at)).slice(0, max);
    return list("commentThreadListResponse", all.map((t) => ({ kind: "youtube#commentThread", etag: id(12), id: t.id, ...(want.includes("snippet") ? { snippet: { channelId: ch.id, videoId: t.videoId, topLevelComment: text(t, t.id), canReply: true, totalReplyCount: t.replies.length, isPublic: true } } : {}), ...(want.includes("replies") && t.replies.length ? { replies: { comments: t.replies.map((r, i) => text({ ...r, videoId: t.videoId }, `${t.id}.${i}`)) } } : {}) })));
  },
  async "GET /youtube/v3/videoCategories"({ req, url, c }) { only(url, ["part", "regionCode", "id", "hl"]); caller(c, req, READ); pay(c, 1); return list("videoCategoryListResponse", CATEGORIES.map((k) => ({ kind: "youtube#videoCategory", id: k, snippet: { title: { 17: "Sports", 24: "Entertainment", 20: "Gaming", 22: "People & Blogs" }[k] ?? `Category ${k}`, assignable: true } }))); },
};
async function youtube(req, url, ctx) {
  const c = live(ctx); off(c, "youtube", "YouTube Data API v3"); const line = `${req.method} ${url.pathname}`, mine = (vid, ch) => { const v = c.g.videos[vid]; if (!v || blank(c, v)) stop(404, "videoNotFound", "The video cannot be found. Check the value of the id.", "youtube.video"); if (v.channelId !== ch.id) stop(403, "forbidden", "Forbidden"); return v; };
  return Object.hasOwn(YOUTUBE, line) ? YOUTUBE[line]({ req, url, q: url.searchParams, c, ctx, mine }) : no(404, "notFound", `Not found: ${line}`, "global");
}

/* ---------- numbers ---------- */
const noon = (s) => Date.parse(`${s}T12:00:00Z`), METRICS = ["views", "engagedViews", "estimatedMinutesWatched", "averageViewDuration", "averageViewPercentage", "likes", "comments", "shares", "subscribersGained", "subscribersLost", "audienceWatchRatio", "relativeRetentionPerformance", "viewerPercentage"], ASK = ["ids", "startDate", "endDate", "metrics", "dimensions", "filters", "sort", "maxResults", "startIndex"];
async function analytics(req, url, ctx) {
  const c = live(ctx), { g, now } = c, q = url.searchParams, bad = (why = "The query is not supported.") => stop(400, "badRequest", why, "global"); if (`${req.method} ${url.pathname}` !== "GET /v2/reports") return no(404, "notFound", "Not found", "global");
  off(c, "youtubeanalytics", "YouTube Analytics API");
  // Both scopes are needed: the numbers one and the plain reading one.
  const ch = caller(c, req, NUMBERS); caller(c, req, [SCOPE + "youtube.readonly"]); if (c.how.quota) stop(429, "rateLimitExceeded", "Quota exceeded for quota metric 'Queries' and limit 'Queries per day'.", "global"); for (const k of q.keys()) if (!ASK.includes(k)) bad(`Unknown parameter ${k}`); for (const k of ASK.slice(0, 4)) if (!q.get(k)) bad(`Required parameter: ${k}`);
  if (!["channel==MINE", `channel==${ch.id}`].includes(q.get("ids"))) stop(403, "forbidden", "Forbidden", "global"); for (const k of ["startDate", "endDate"]) if (!/^\d{4}-\d\d-\d\d$/.test(q.get(k))) bad(`Invalid value for parameter ${k}`); if (q.get("startDate") > q.get("endDate")) bad("startDate must not be after endDate");
  const metrics = q.get("metrics").split(","), dims = (q.get("dimensions") ?? "").split(",").filter(Boolean), filters = Object.fromEntries((q.get("filters") ?? "").split(";").filter(Boolean).map((f) => f.split("=="))), sort = q.get("sort"), max = Number(q.get("maxResults") ?? 0), ids = filters.video?.split(",") ?? null, key = dims.join(","), wrong = metrics.find((m) => !METRICS.includes(m)); if (wrong) bad(`Unknown identifier (${wrong}) given in field parameters.metrics.`); if (sort && ![...metrics, ...dims].includes(sort.replace("-", ""))) bad(); if (Object.keys(filters).some((k) => !["video", "creatorContentType", "audienceType"].includes(k))) bad();
  const last = pacific(now - 2 * DAY), start = q.get("startDate"), end = q.get("endDate") < last ? q.get("endDate") : last, vids = Object.values(g.videos).filter((v) => v.channelId === ch.id && v.publicAt && (!ids || ids.includes(v.id))), one = vids.length === 1 ? vids[0] : null, shift = (d, n) => new Date(noon(d) + n * DAY).toISOString().slice(0, 10);
  // Views up to the end of one day, so a sum over days is a real total.
  const upTo = (v, d) => (noon(d) + DAY / 2 < v.publicAt ? 0 : seen(v, Math.min(now, noon(d) + DAY / 2)).views), between = (v, a, b) => (a > b ? 0 : upTo(v, b) - upTo(v, shift(a, -1))), sum = (a, b) => vids.reduce((n, v) => n + between(v, a, b), 0), pct = (v) => 45 + (num(v?.id ?? "x") % 50), long = (v) => v?.seconds ?? 60;
  const row = (views, v) => metrics.map((m) => ({ views, engagedViews: Math.round(views * 0.7), estimatedMinutesWatched: Math.round((views * long(v) * pct(v)) / 6000), averageViewDuration: Math.round((long(v) * pct(v)) / 100), averageViewPercentage: pct(v), likes: Math.round(views * 0.045), comments: Math.round(views * 0.003), shares: Math.round(views * 0.006), subscribersGained: Math.round(views * 0.002), subscribersLost: Math.round(views * 0.0002) })[m] ?? bad());
  const cols = [...dims.map((name) => ({ name, columnType: "DIMENSION", dataType: name === "elapsedVideoTimeRatio" ? "FLOAT" : "STRING" })), ...metrics.map((name) => ({ name, columnType: "METRIC", dataType: /average|Ratio|Percentage/.test(name) ? "FLOAT" : "INTEGER" }))], share = (l) => l.map(([n, p]) => [n, ...row(Math.round(sum(start, end) * p), one)]).filter((r) => sum(start, end) > 0); let rows = [];
  if (key === "") { const v = sum(start, end); if (v) rows = [row(v, one)]; }
  else if (key === "day") for (let d = start; d <= end; d = shift(d, 1)) { const v = sum(d, d); if (v) rows.push([d, ...row(v, one)]); }
  else if (key === "video" || key === "video,creatorContentType") { if (!sort || !(max >= 1 && max <= 200) || (ids && ids.length > 500)) bad(); rows = vids.filter((v) => between(v, start, end) > 0).map((v) => [v.id, ...(dims.length > 1 ? [v.height >= v.width && v.seconds <= 180 ? "SHORTS" : "VIDEO_ON_DEMAND"] : []), ...row(between(v, start, end), v)]).slice(0, max); }
  else if (key === "elapsedVideoTimeRatio") { if (!ids || ids.length !== 1 || metrics.some((m) => !["audienceWatchRatio", "relativeRetentionPerformance"].includes(m))) bad(); if (one && upTo(one, end) > 50) rows = Array.from({ length: 100 }, (_, i) => [(i + 1) / 100, ...metrics.map((m) => (m === "audienceWatchRatio" ? Number((1.12 * Math.exp((-i / 100) * (1.3 - pct(one) / 120))).toFixed(4)) : 0.5))]); }
  else if (key === "insightTrafficSourceType") rows = share([["SHORTS", 0.71], ["YT_SEARCH", 0.11], ["SUBSCRIBER", 0.08], ["YT_CHANNEL", 0.06], ["EXT_URL", 0.04]]);
  else if (key === "country") { if (!sort) bad(); rows = share([["GB", 0.41], ["US", 0.17], ["NG", 0.09], ["IN", 0.08]]); }
  else if (key === "ageGroup,gender") { if (metrics.join() !== "viewerPercentage") bad(); rows = [["age18-24", "male", 38.1], ["age25-34", "male", 31.4], ["age18-24", "female", 6.2], ["age35-44", "male", 24.3]]; }
  else if (key === "creatorContentType") rows = share([["SHORTS", 0.8], ["VIDEO_ON_DEMAND", 0.2]]); else bad();
  if (sort) { const at = cols.findIndex((x) => x.name === sort.replace("-", "")), down = sort.startsWith("-") ? -1 : 1; rows.sort((a, b) => (a[at] < b[at] ? -1 : a[at] > b[at] ? 1 : 0) * down); }
  return say({ kind: "youtubeAnalytics#resultTable", columnHeaders: cols, ...(rows.length ? { rows } : {}) });
}
async function reporting(req, url, ctx) {
  const c = live(ctx); off(c, "youtubereporting", "YouTube Reporting API"); const { g, now } = c, ch = caller(c, req, NUMBERS), at = `${req.method} ${url.pathname}`, mine = g.jobs.filter((j) => j.channelId === ch.id), bare = ({ channelId: _c, ...j }) => j, gone = () => stop(404, "notFound", "Requested entity was not found.", "global");
  if (at === "GET /v1/jobs") return say(mine.length ? { jobs: mine.map(bare) } : {});
  if (at === "POST /v1/jobs") { const b = await body(req); if (!["channel_reach_basic_a1", "channel_reach_combined_a1"].includes(b.reportTypeId) || !b.name) stop(400, "badRequest", "Invalid report type.", "global"); if (mine.some((j) => j.reportTypeId === b.reportTypeId)) stop(409, "alreadyExists", "Requested entity already exists", "global"); const j = { id: id(36), reportTypeId: b.reportTypeId, name: b.name, createTime: iso(now), channelId: ch.id }; g.jobs.push(j); return say(bare(j)); }
  const files = /^GET \/v1\/jobs\/([^/]+)\/reports$/.exec(at), get = /^GET \/v1\/media\/CHANNEL\/([^/]+)\/jobs\/([^/]+)\/reports\/(\d+)$/.exec(at);
  if (files) {
    const j = mine.find((x) => x.id === files[1]) ?? gone(), made = Date.parse(j.createTime), after = Date.parse(url.searchParams.get("createdAfter") ?? "1970-01-01T00:00:00Z"), reports = []; if (Number.isNaN(after)) stop(400, "badRequest", "Invalid createdAfter.", "global");
    // One file for each day in California, the first ones for the 30 days before the job was made.
    for (let d = Math.floor((now - 2 * DAY) / DAY); d * DAY > Math.max(made - 31 * DAY, now - 60 * DAY); d--) { const start = d * DAY + 8 * HOUR, created = Math.max(made + 6 * HOUR, start + 2 * DAY); if (created <= now && created > after) reports.push({ id: String(d), jobId: j.id, startTime: iso(start), endTime: iso(start + DAY), createTime: iso(created), downloadUrl: `${ctx.base}/youtubereporting.googleapis.com/v1/media/CHANNEL/${ch.id}/jobs/${j.id}/reports/${d}?alt=media` }); }
    return say(reports.length ? { reports } : {});
  }
  if (get) {
    if (get[1] !== ch.id) stop(403, "forbidden", "Forbidden", "global"); if (!mine.some((j) => j.id === get[2])) gone(); const n = Number(get[3]), d = new Date(n * DAY).toISOString().slice(0, 10).replaceAll("-", ""), out = Object.values(g.videos).filter((v) => v.channelId === ch.id && v.publicAt && v.publicAt < (n + 1) * DAY + 8 * HOUR);
    return new Response(["date,channel_id,video_id,video_thumbnail_impressions,video_thumbnail_impressions_ctr", ...out.map((v) => `${d},${ch.id},${v.id},${400 + (num(v.id + d) % 900)},${(0.02 + (num(v.id) % 60) / 1000).toFixed(4)}`)].join("\n"), { headers: { "content-type": "text/csv" } });
  }
  return gone();
}
/** Little pictures, so a list of videos doesn't look broken. */
const picture = async (_req, url) => { const h = num(url.pathname.split("/")[1] === "vi" ? url.pathname.split("/")[2] : url.pathname.split("/")[1]) % 360; return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="hsl(${h} 45% 32%)"/><circle cx="160" cy="90" r="34" fill="hsl(${h} 60% 72%)"/></svg>`, { headers: { "content-type": "image/svg+xml", "cache-control": "max-age=600" } }); };
const safe = (fn) => async (req, url, ctx) => { try { return await fn(req, url, ctx); } catch (e) { if (e instanceof Refuse) return e.answer; throw e; } };
/** What anybody can see without signing in: the newest 15 shorts (UUSH…) or long videos (UULF…) of one of these channels, as YouTube's list for feed readers says it. Null for any other channel. */
export function publicList(ctx, list) {
  const cid = `UC${list.slice(4)}`, { g, now } = live(ctx); if (!g.channels[cid]) return null; const short = list.startsWith("UUSH"), upright = (v) => v.height >= v.width && v.seconds <= 180;
  const l = Object.values(g.videos).filter((v) => v.channelId === cid && v.status.privacyStatus === "public" && !denied(ctx, v, now) && upright(v) === short).sort((a, b) => b.publicAt - a.publicAt).slice(0, 15);
  return l.map((v) => ({ id: v.id, title: v.snippet.title, words: v.snippet.description, at: v.publicAt, views: Math.round((num(v.id) % 40_000) * Math.min(1, (now - v.publicAt) / (6 * DAY))) }));
}
export const hosts = { "accounts.google.com": safe(accounts), "oauth2.googleapis.com": safe(token), "www.googleapis.com": safe(youtube), "youtubeanalytics.googleapis.com": safe(analytics), "youtubereporting.googleapis.com": safe(reporting), "i.ytimg.com": picture, "yt3.ggpht.com": picture };
