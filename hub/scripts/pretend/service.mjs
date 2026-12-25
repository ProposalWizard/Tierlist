// A pretend posting service, as strict as its documentation (docs/providers-zernio.md): a wrong field, a missing key or a question asked
// too often is refused the way the real one says it refuses. It posts nothing anywhere. What went "live" is kept in ctx.save.service.live.
// Joining an account opens a small page where you pick one of a few made-up people.
//   POST /_/set {"service": {…}} changes how it behaves from now on (null puts it back):
//   refuse  "key" "payment" "billing" "balance" "tier" "busy" "down" "error" "reconnect" "disconnected" "parked" "restricted" "platform" "rights": making a post is refused like that
//   times   …only so many times      all: true …for every question, not only for making a post
//   cut     true: the post is made, but the answer gets lost
//   end     what becomes of new posts: "out" (usual), "failed", "unsure" (nobody knows), "trouble" (something went wrong on the way), "stuck", "held", "queued", "cancelled"
//   why     the words or the reason for that end   isLive: true with "unsure" or "trouble": it is on TikTok after all   wait: minutes a queued one waits
//   behind  minutes in which a new post isn't known yet to somebody who asks for it, by its number or by its name
//   pace    milliseconds per step (usual 700)   linkAfter: milliseconds until TikTok's link is there   lost: ["teamclips"]: accounts that lost their sign-in
//   off     ["acc_…"]: accounts whose numbers are switched off over there
import { createHash, createHmac, randomBytes } from "node:crypto";
import { allowed } from "./meta.mjs";

const DAY = 86_400_000, HOUR = 3_600_000;
export const PEOPLE = {
  tiktok: [{ user: "tt-1001", username: "teamclips", name: "Team Clips", followers: 1200 }, { user: "tt-1002", username: "blockyfootball", name: "Blocky Football", followers: 340 }, { user: "tt-1003", username: "samplayssport", name: "Sam Plays Sport", followers: 15400 }],
  twitter: [{ user: "x-2001", username: "teamclips", name: "Team Clips", followers: 480 }, { user: "x-2002", username: "samplayssport", name: "Sam Plays Sport", followers: 2100, premium: true }],
};
/** A test that moves the clock itself (`ctx.still`) gets no timers and no messages out of the blue. */
const still = (ctx) => !!ctx.still || ctx.how.now != null, now = (ctx) => (ctx.now ? ctx.now() : Date.now()), iso = (ms) => (ms == null ? null : new Date(ms).toISOString()), how = (ctx) => ctx.how.service ?? {};
export const stateOf = (ctx) => (ctx.save.service ??= { n: 1, profiles: [], connections: [], accounts: [], posts: [], webhooks: [], keys: {}, live: [], asked: [], balance: 500, sent: [] });
const id = (s, p) => `${p}_${String(s.n++).padStart(4, "0")}${randomBytes(3).toString("hex")}`;

/* ------------------------------------------------ saying no */
class No extends Error { constructor(status, code, message, o = {}) { super(message); Object.assign(this, { status, code, ...o }); } }
const TYPE = { 400: "invalid_request_error", 401: "authentication_error", 402: "billing_error", 403: "permission_error", 404: "not_found_error", 409: "conflict_error", 422: "invalid_request_error", 429: "rate_limit_error", 500: "api_error", 502: "platform_error", 503: "api_error" };
const REFUSALS = {
  key: () => new No(401, "invalid_credentials", "Invalid API key."), rights: () => new No(403, "insufficient_permissions", "This API key cannot write."),
  payment: () => new No(402, "payment_required", "Add a payment method to continue.", { details: { paymentReason: "twitter_passthrough" } }), billing: () => new No(402, "workspace_billing_required", "Set up billing for this workspace."),
  balance: () => new No(402, "insufficient_balance", "Your prepaid balance is too low.", { details: { fundingUrl: "https://zernio.com/dashboard/billing" } }), tier: () => new No(402, "free_tier_exceeded", "The free plan covers 2 accounts."),
  busy: () => new No(429, "rate_limited", "Too many requests.", { details: { scope: "minute", limit: 60, window: 60, retryAfterSeconds: 20 }, retry: 20, retryable: true }), down: () => new No(503, "temporarily_unavailable", "Try again shortly.", { retryable: true }), error: () => new No(500, "internal_error", "Something went wrong.", { retryable: true }),
  reconnect: () => new No(401, "reconnect_required", "Reconnect this account."), disconnected: () => new No(409, "account_disconnected", "This account is disconnected."), parked: () => new No(409, "account_parked", "This account is parked."), restricted: () => new No(422, "account_restricted", "TikTok restricted this account."), platform: () => new No(502, "platform_api_error", "TikTok refused the request."), later: () => new No(400, "platform_api_error", "Not right now.", { retryable: true }), twice: () => new No(502, "platform_api_error", "Status is a duplicate."),
};
/** Asked to refuse? Counts down `times`. */
function moody(ctx, making) { const h = how(ctx); if (!h.refuse || (!making && !h.all)) return; if (h.times != null) { if (h.times <= 0) return; h.times--; } throw REFUSALS[h.refuse](); }

/* ------------------------------------------------ reading what was sent, strictly */
const is = { str: (max) => (v) => typeof v === "string" && v.length <= max, bool: (v) => typeof v === "boolean", int: (v) => Number.isInteger(v) && v >= 0, url: (v) => typeof v === "string" && /^https:\/\/|^http:\/\/127\.0\.0\.1:/.test(v), one: (...a) => (v) => a.includes(v), any: () => true, list: Array.isArray };
function read(o, shape, where = "") {
  if (!o || typeof o !== "object" || Array.isArray(o)) throw new No(400, "invalid_json_body", "Send a JSON object.");
  for (const [k, v] of Object.entries(o)) { if (!Object.hasOwn(shape, k)) throw new No(400, "unknown_field", `Unknown field ${where}${k}.`, { param: `${where}${k}` }); if (!shape[k](v)) throw new No(400, "invalid_field_value", `${where}${k} is not valid.`, { param: `${where}${k}` }); }
  return o;
}
const need = (o, k, where = "") => { if (o[k] === undefined || o[k] === "") throw new No(400, "missing_required_field", `${where}${k} is required.`, { param: `${where}${k}` }); return o[k]; };
const S = is.str, POST = { content: S(30_000), title: S(300), mediaItems: is.list, platforms: is.list, publishNow: is.bool, scheduledFor: S(60), timezone: S(60), isDraft: is.bool, requiresApproval: is.bool, visibility: S(20), tags: is.list, hashtags: is.list, mentions: is.list, metadata: is.any, recycling: is.any, queuedFromProfile: S(60), queueId: S(60), profileId: S(60), externalId: S(255) };
const MEDIA = { type: is.one("image", "video", "gif", "document"), url: is.url, thumbnail: is.any, title: S(300), altText: S(1000), subtitles: is.list }, LEG = { platform: is.one("tiktok", "twitter"), accountId: S(80), customContent: S(30_000), customMedia: is.list, scheduledFor: S(60), platformOptions: is.any };
const OPTIONS = {
  tiktok: { privacyLevel: is.one("PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "FOLLOWER_OF_CREATOR", "SELF_ONLY"), allowComment: is.bool, allowDuet: is.bool, allowStitch: is.bool, videoCoverTimestampMs: is.int, thumbnailUrl: is.url, videoMadeWithAi: is.bool, commercialContentType: is.one("none", "brand_organic", "brand_content"), isBrandOrganicPost: is.bool, brandPartnerPromote: is.bool, draft: is.bool, contentPreviewConfirmed: is.bool, expressConsentGiven: is.bool, description: S(4000), photoCoverIndex: is.int, autoAddMusic: is.bool, musicSoundInfo: is.any, videoOriginalSoundVolume: is.int, locationId: S(80), locationName: S(200), isAdsOnly: is.bool },
  twitter: { threadItems: is.list, replyToTweetId: S(40), quoteTweetId: S(40), replySettings: is.one("following", "mentionedUsers", "subscribers", "verified"), poll: is.any, longVideo: is.bool, communityId: S(40), mediaTaggedUsers: is.list, geoRestriction: is.any, paidPartnership: is.bool, madeWithAi: is.bool, sensitiveMedia: is.any, article: is.any },
};
/** X counts a web link as 23 letters and an emoji, whatever it is made of, as 2. */
const xLength = (t) => { let n = (t.match(/https?:\/\/\S+/g) ?? []).length * 23; for (const { segment: g } of new Intl.Segmenter("en").segment(t.replace(/https?:\/\/\S+/g, ""))) n += /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) ? 2 : [...g].reduce((m, c) => m + (c.codePointAt(0) > 0x10ff && !/[\u2010-\u201f\u2032-\u2037]/.test(c) ? 2 : 1), 0); return n; };
const bad = (param, message) => new No(400, "invalid_field_value", message, { param });
function readPost(b) {
  read(b, POST); need(b, "platforms"); if (!b.platforms.length) throw new No(400, "missing_required_field", "platforms is required.", { param: "platforms" }); const media = b.mediaItems ?? [];
  media.forEach((m, i) => { read(m, MEDIA, `mediaItems[${i}].`); need(m, "type", `mediaItems[${i}].`); need(m, "url", `mediaItems[${i}].`); });
  const videos = media.filter((m) => m.type === "video").length, pictures = media.length - videos; if (videos && pictures) throw bad("mediaItems", "Photos and videos can't be mixed.");
  b.platforms.forEach((p, i) => {
    const at = `platforms[${i}].`, o = p.platformOptions ?? {}, text = p.customContent ?? b.content ?? ""; read(p, LEG, at); need(p, "platform", at); need(p, "accountId", at); read(o, OPTIONS[p.platform], `${at}platformOptions.`);
    if (p.platform === "tiktok") {
      if (!media.length) throw bad("mediaItems", "TikTok needs a video or photos."); if (videos > 1 || pictures > 35) throw bad("mediaItems", "TikTok takes 1 video or up to 35 photos."); if (videos && [...text].length > 2200) throw bad("content", "TikTok captions take 2,200 characters.");
      if (videos && !o.draft && o.privacyLevel && o.privacyLevel !== "PUBLIC_TO_EVERYONE") throw bad(`${at}platformOptions.privacyLevel`, "Business app accounts publish videos as public only.");
      if (pictures && o.videoMadeWithAi) throw bad(`${at}platformOptions.videoMadeWithAi`, "The AI label is not available on direct photo posts."); if (pictures) for (const k of ["allowDuet", "allowStitch", "videoCoverTimestampMs"]) if (o[k] !== undefined) throw bad(`${at}platformOptions.${k}`, `${k} is for videos only.`);
      if (videos) for (const k of ["description", "photoCoverIndex", "autoAddMusic"]) if (o[k] !== undefined) throw bad(`${at}platformOptions.${k}`, `${k} is for photos only.`);
    } else { if (!media.length && !text.trim()) throw new No(400, "missing_required_field", "content is required.", { param: "content" }); if (videos > 1 || pictures > 20) throw bad("mediaItems", "X takes 1 video or up to 20 images."); }
  }); return b;
}

/* ------------------------------------------------ posts, moving on with the clock */
const legFor = (p) => p.platforms[0];
/** What a post looks like at this moment. It goes live once, and only then is it added to `live`. */
function ripen(ctx, p) {
  const s = stateOf(ctx), leg = legFor(p), t = now(ctx) - p.madeMs, step = p.plan.pace; if (p.deleted || ["published", "failed", "cancelled"].includes(leg.status)) { if (leg.status === "published" && !leg.platformPostUrl && t >= 3 * step + p.plan.linkAfter) { leg.platformPostUrl = p.url; tell(ctx, "post.tiktok.url_resolved", p); } return p; }
  if (p.plan.end === "held") { leg.hold = { reason: p.plan.why ?? "account_inactive" }; return p; }
  if (p.plan.end === "queued" && t < p.plan.wait) { leg.deferral = { reason: p.plan.why ?? "tiktok_daily_cap", estimatedPublishAt: iso(p.madeMs + p.plan.wait), queuePosition: 1 }; return p; } delete leg.deferral;
  const u = t - (p.plan.end === "queued" ? p.plan.wait : 0); leg.status = u < step ? "pending" : u < 2 * step ? "processing" : "uploading"; p.status = u < step ? "scheduled" : "publishing"; if (u < 3 * step || p.plan.end === "stuck") return p; const at = p.madeMs + (t - u) + 3 * step;
  if (p.plan.end === "cancelled") { leg.status = p.status = "cancelled"; return p; }
  if (p.badMedia || ["failed", "unsure", "trouble"].includes(p.plan.end)) {
    leg.status = p.status = "failed"; leg.publishAttempts = 1; const [category, message] = p.badMedia ? ["user_content", `We could not download the media file (${p.badMedia}).`] : p.plan.end === "unsure" ? ["platform_error", "TikTok did not confirm whether the post was published. Check the account before retrying."] : p.plan.end === "trouble" ? ["platform_error", "Something went wrong."] : p.plan.why && !Array.isArray(p.plan.why) ? [p.plan.why, `Refused: ${p.plan.why}`] : (p.plan.why ?? ["platform_rejected", "TikTok flagged this post as potentially risky."]);
    leg.error = { message, category, source: "platform" }; leg.platformError = { code: "x", message }; if ((p.plan.end === "unsure" || p.plan.end === "trouble") && p.plan.isLive) goLive(s, p, at); tell(ctx, "post.platform.failed", p); return p;
  }
  leg.status = p.status = "published"; leg.publishedAt = iso(at); leg.publishAttempts = 1; goLive(s, p, at); leg.platformPostId = p.liveId; if (leg.platform === "twitter" || t >= 3 * step + p.plan.linkAfter) leg.platformPostUrl = p.url; tell(ctx, "post.platform.published", p); return p;
}
function goLive(s, p, at) {
  const leg = legFor(p), a = s.accounts.find((x) => x.id === leg.accountId), n = String(7_400_000_000_000_000_000n + BigInt(s.n++)); p.liveId = n; p.url = leg.platform === "tiktok" ? `https://www.tiktok.com/@${a.username}/${p.mediaItems[0]?.type === "video" ? "video" : "photo"}/${n}` : `https://x.com/${a.username}/status/${n}`;
  s.live.push({ platform: leg.platform, user: a.platformUserId, accountId: a.id, id: n, url: p.url, text: p.content, at, postId: p.id, ref: p.externalId, media: p.mediaItems.map((m) => m.url), options: leg.platformOptions });
}
/** Everything that is or will be live, for a test to count. */
export const liveAfter = (ctx) => { const s = stateOf(ctx); for (const p of s.posts) ripen(ctx, p); return s.live; };
const shown = (p) => { const { madeMs: _m, plan: _p, deleted: _d, liveId: _l, url: _u, badMedia: _b, ...rest } = p; return structuredClone(rest); };

/* ------------------------------------------------ webhooks */
const signed = (secret, body, at, mid) => { const key = secret.startsWith("whsec_") ? Buffer.from(secret.slice(6), "base64") : Buffer.from(secret, "utf8"); return `v1,${createHmac("sha256", key).update(`${mid}.${at}.${body}`).digest("base64")}`; };
/** A message as the real service would send it: { url, headers, body }. */
export function message(ctx, hook, type, object, o = {}) {
  const at = Math.floor((o.at ?? now(ctx)) / 1000), mid = o.id ?? `msg_${randomBytes(6).toString("hex")}`, body = JSON.stringify({ id: `evt_${mid.slice(4)}`, type, apiVersion: 2, createdAt: iso(at * 1000), data: { object } });
  return { url: hook.url, body, headers: { "content-type": "application/json", "webhook-id": mid, "webhook-timestamp": String(at), "webhook-signature": signed(o.secret ?? hook.secret, body, at, mid) } };
}
function tell(ctx, type, object) { const s = stateOf(ctx); for (const w of s.webhooks) if (w.isActive && w.events.includes(type)) { const m = message(ctx, w, type, object.platforms ? shown(object) : object); const kept = { type, url: m.url, answer: null }; s.sent.push(kept); if (!still(ctx)) void fetch(m.url, { method: "POST", headers: m.headers, body: m.body }).then((r) => { kept.answer = r.status; return r.arrayBuffer(); }).catch(() => { kept.answer = 0; }); } }

/* ------------------------------------------------ the questions it answers */
const page = (list, q, most = 100) => { const limit = Math.min(Number(q.get("limit") ?? 50), most), from = Number(q.get("cursor") ?? 0), data = list.slice(from, from + limit), more = from + limit < list.length; return { data, pagination: { nextCursor: more ? String(from + limit) : null, hasMore: more } }; };
const only = (q, ...names) => { for (const k of q.keys()) if (!names.includes(k)) throw new No(400, "unknown_field", `Unknown parameter ${k}.`, { param: k }); };
const days = (q) => ({ from: q.get("fromDate") ? Date.parse(q.get("fromDate")) : null, to: q.get("toDate") ? Date.parse(q.get("toDate")) + DAY : null });
const seen = (ctx, a) => { const lost = (how(ctx).lost ?? []).includes(a.username); return { ...a, status: a.parked ? "parked" : lost ? "disconnected" : a.status, needsReconnection: lost, platformStatus: lost ? "expired" : "active" }; };
const mustHave = (ctx, accountId) => { const a = stateOf(ctx).accounts.find((x) => x.id === accountId); if (!a) throw new No(404, "account_not_found", "Account not found."); return seen(ctx, a); };
const jobOf = (p) => ({ id: `job_post_${p.id}`, status: { published: "succeeded", failed: "failed", cancelled: "failed" }[legFor(p).status] ?? "running", type: "post_publish", progress: { done: 0, total: 1 }, result: { postId: p.id }, errors: [], heldUntil: [] });

async function makePost(ctx, b) {
  const s = stateOf(ctx), h = how(ctx); readPost(b); const [leg, ...rest] = b.platforms; if (rest.length) throw bad("platforms", "The pretend service takes one account per post, because the hub sends one."); const a = mustHave(ctx, leg.accountId); if (a.platform !== leg.platform) throw bad("platforms[0].platform", "That account is on another platform.");
  if (a.status === "parked") throw REFUSALS.parked(); if (a.status !== "connected") throw REFUSALS.disconnected();
  const content = leg.customContent ?? b.content ?? "", media = b.mediaItems ?? [], video = media[0]?.type === "video", same = (m) => m.map((x) => x.url.split("?")[0]).join(" ");
  if (leg.platform === "twitter") { const who = PEOPLE.twitter.find((x) => x.user === a.platformUserId); if (xLength(content) > 280 && !who?.premium) throw bad("content", "Posts take 280 characters on this account."); if (leg.platformOptions?.longVideo && !who?.premium) throw bad("platforms[0].platformOptions.longVideo", "Long videos need a paid X account."); }
  const twin = s.posts.find((p) => !p.deleted && legFor(p).accountId === a.id && now(ctx) - p.madeMs < DAY && !["failed", "cancelled"].includes(ripen(ctx, p).status) && p.content === content && same(p.mediaItems) === same(media)); if (twin) throw new No(409, "duplicate_content", "The same content went to this account in the last 24 hours.", { details: { existingPostId: twin.id } });
  if (leg.platform === "twitter") { const cost = /https?:\/\//.test(content) ? 20 : 1.5; if (s.balance < cost) throw REFUSALS.balance(); s.balance -= cost; }
  if (!b.publishNow && !b.scheduledFor) throw bad("publishNow", "The hub never leaves drafts: this pretend service expects publishNow.");
  const count = s.posts.filter((p) => legFor(p).accountId === a.id && now(ctx) - p.madeMs < DAY && !p.deleted && (p.mediaItems[0]?.type === "video") === video && legFor(p).status === "published").length, full = leg.platform === "tiktok" && count >= 15;
  const p = { id: id(s, "post"), status: "scheduled", content, title: b.title ?? null, profileId: a.profileId, externalId: b.externalId ?? null, scheduledFor: iso(now(ctx)), timezone: "UTC", mediaItems: media, platforms: [{ id: id(s, "leg"), platform: leg.platform, accountId: a.id, username: a.username, status: "pending", scheduledFor: iso(now(ctx)), publishedAt: null, platformPostId: null, platformPostUrl: null, error: null, platformError: null, publishAttempts: 0, platformOptions: leg.platformOptions ?? {} }], metadata: {}, createdAt: iso(now(ctx)), updatedAt: iso(now(ctx)), warnings: [], madeMs: now(ctx), plan: { end: full ? "queued" : (h.end ?? "out"), why: h.why, isLive: h.isLive, pace: h.pace ?? 700, linkAfter: h.linkAfter ?? (leg.platform === "tiktok" ? 1500 : 0), wait: (h.wait ?? 600) * 60_000, behind: (h.behind ?? 0) * 60_000 } };
  s.posts.push(p); if (h.cut) h.cut = typeof h.cut === "number" && h.cut > 1 ? h.cut - 1 : false; if (!still(ctx)) for (const ms of [3 * p.plan.pace + 20, 3 * p.plan.pace + p.plan.linkAfter + 40]) setTimeout(() => ripen(ctx, p), ms).unref?.();
  // The real one fetches the file itself, so the pretend one does too: a link that doesn't work has to fail here first.
  const cover = leg.platformOptions?.thumbnailUrl; for (const m of [...media, ...(cover ? [{ type: "image", url: cover }] : [])]) {
    // Nobody knows whether the real one asks robots.txt before it fetches a file, as Facebook does. So this one does.
    const at = new URL(m.url), rules = await (ctx.fetch ?? fetch)(new URL("/robots.txt", at).href, {}).then((r) => (r.ok ? r.text() : ""), () => ""); if (!allowed(rules, at.pathname, "the posting service")) { p.badMedia = "robots.txt keeps it out"; continue; }
    const r = await (ctx.fetch ?? fetch)(m.url, { headers: { range: "bytes=0-99" }, redirect: "manual" }).catch((e) => ({ ok: false, status: String(e), headers: new Headers(), arrayBuffer: async () => null })); await r.arrayBuffer(); const type = r.headers.get("content-type") ?? ""; if (!r.ok) p.badMedia = `answer ${r.status}`; else if (!type.startsWith(m.type === "video" ? "video/" : "image/")) p.badMedia = `it is ${type || "nothing"}`; }
  return { status: 202, json: shown(ripen(ctx, p)), head: { location: `/v2/jobs/job_post_${p.id}` } };
}
/** Live, but the service itself doesn't know: it finds such a post on the account only after someone asked for a fresh look, and that look is done. */
const unconfirmed = (ctx, s, x) => !!s.syncs?.some((j) => j.accountId === x.accountId && j.asked >= x.at && j.done <= now(ctx)) && legFor(s.posts.find((p) => p.id === x.postId)).status === "failed";
const numbersOf = (ctx, x) => { let h = 7; for (const c of x.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const age = Math.max(0, now(ctx) - x.at) / DAY, v = Math.round((300 + (h % 9000)) * (1 - Math.exp(-age / 2))); return { v, age }; };
/** Posts that were on the account before the service knew it. */
const older = (ctx, a) => [3, 9, 30].map((d, i) => { const n = `73${String(a.platformUserId).replace(/\D/g, "").padStart(8, "0")}${String(i).padStart(9, "0")}`, at = a.since - d * DAY; return { platform: a.platform, user: a.platformUserId, accountId: a.id, id: n, url: a.platform === "tiktok" ? `https://www.tiktok.com/@${a.username}/video/${n}` : `https://x.com/${a.username}/status/${n}`, text: ["Every keeper who scored #football", "Guess the club from the badge", "Who wore number 10 best?"][i], at, postId: null }; });
/** The link of one of its own posts is known only when TikTok has given it, in every list. */
const linkOf = (s, x) => (x.postId ? (s.posts.find((p) => p.id === x.postId)?.platforms[0].platformPostUrl ?? null) : x.url);
const allOf = (ctx, a) => [...stateOf(ctx).live.filter((x) => x.accountId === a.id), ...older(ctx, a)].sort((x, y) => y.at - x.at);

async function answer(req, url, ctx) {
  const s = stateOf(ctx), q = url.searchParams, path = url.pathname.replace(/^\/v2/, ""), m = req.method, key = req.headers.get("idempotency-key"), t = now(ctx); for (const p of s.posts) ripen(ctx, p);
  if (!url.pathname.startsWith("/v2/")) throw new No(404, "not_found", "Use /v2."); if (!/^Bearer (sk|zrk)_\S{12,}$/.test(req.headers.get("authorization") ?? "") || how(ctx).refuse === "key") throw REFUSALS.key();
  const most = s.accounts.filter((a) => a.status === "connected").length < 3 ? 60 : 600; s.asked = s.asked.filter((x) => t - x < 60_000); if (s.asked.length >= most) throw new No(429, "rate_limited", "Too many requests.", { details: { scope: "minute", limit: most, window: 60, retryAfterSeconds: Math.ceil((60_000 - (t - s.asked[0])) / 1000) }, retry: Math.ceil((60_000 - (t - s.asked[0])) / 1000), retryable: true }); s.asked.push(t);
  let b = {}; if (m === "POST" || m === "PATCH") { if (!/^application\/json/.test(req.headers.get("content-type") ?? "")) throw new No(400, "invalid_json_body", "Send JSON."); try { b = JSON.parse(await req.text()); } catch { throw new No(400, "invalid_json_body", "That is not JSON."); } }
  const making = m === "POST" && path === "/posts"; moody(ctx, making); const seg = path.split("/").slice(1);

  if (path === "/profiles" && m === "GET") { only(q, "limit", "cursor"); return { json: page(s.profiles, q) }; }
  if (path === "/profiles" && m === "POST") return once(ctx, key, req, b, () => { read(b, { name: S(100), timezone: S(60), externalId: S(255), contentRetention: is.any, description: S(500), color: S(20) }); need(b, "name"); const p = { id: id(s, "prof"), name: b.name, timezone: b.timezone ?? "UTC", externalId: b.externalId ?? null, createdAt: iso(t) }; s.profiles.push(p); return { status: 201, json: p }; });
  if (path === "/connections" && m === "POST") {
    read(b, { platform: is.one("tiktok", "twitter"), profileId: S(60), redirectUrl: is.url, reconnectAccountId: S(60), welcome: is.any, brandName: S(60), logoUrl: is.url, primaryColor: S(20), welcomeTheme: S(20), scopes: is.list, expectedUsername: S(80), expectedPlatformUserId: S(80), phoneHandoff: is.bool }); need(b, "platform"); if (!s.profiles.find((p) => p.id === b.profileId)) throw new No(404, "profile_not_found", "Profile not found.");
    if (b.reconnectAccountId) mustHave(ctx, b.reconnectAccountId); else if (!how(ctx).card && s.accounts.filter((a) => a.status === "connected").length >= 2) throw REFUSALS.tier();
    const c = { id: id(s, "conn"), platform: b.platform, profileId: b.profileId, status: "awaiting_authorization", accountIds: [], createdAt: iso(t), expiresAt: iso(t + 3 * HOUR), redirectUrl: b.redirectUrl, reconnect: b.reconnectAccountId ?? null }; s.connections.push(c); const { redirectUrl: _r, reconnect: _c, ...open } = c; return { status: 201, json: { ...open, authUrl: `${ctx.base}/zernio.com/connect/${c.id}` } };
  }
  if (seg[0] === "connections" && seg[1] && m === "GET") { const c = s.connections.find((x) => x.id === seg[1]); if (!c) throw new No(404, "connection_not_found", "Connection not found."); const { redirectUrl: _r, reconnect: _c, ...open } = c; return { json: { ...open, status: open.status === "awaiting_authorization" && t > Date.parse(c.expiresAt) ? "expired" : open.status } }; }
  if (path === "/accounts" && m === "GET") { only(q, "profileId", "platform", "status", "limit", "cursor", "include"); const want = q.get("platform")?.split(","); return { json: page(s.accounts.map((a) => seen(ctx, a)).filter((a) => (!q.get("profileId") || a.profileId === q.get("profileId")) && (!want || want.includes(a.platform)) && (!q.get("status") || a.status === q.get("status"))).map(({ since: _s, parked: _p, ...a }) => a), q) }; }
  if (seg[0] === "accounts" && seg[2] === "external-posts" && seg[3] === "syncs" && m === "POST") { mustHave(ctx, seg[1]); return once(ctx, key, req, b, () => { read(b, { url: is.url, postId: S(80) }); const j = { id: id(s, "job"), accountId: seg[1], asked: t, done: t + 20_000 }; (s.syncs ??= []).push(j); return { status: 202, json: { id: j.id, status: "queued", type: "external_sync", progress: { done: 0, total: 1 }, result: null, errors: [] } }; }); }
  if (seg[0] === "accounts" && seg.length === 2 && m === "DELETE") { only(q, "purge"); mustHave(ctx, seg[1]); s.accounts = s.accounts.filter((a) => a.id !== seg[1]); return { status: 202, json: { id: id(s, "job"), status: "queued", type: "account_disconnect", progress: { done: 0, total: 1 }, result: { gracePeriodEndsAt: iso(t + HOUR) }, errors: [] } }; }
  if (making) return once(ctx, key, req, b, () => makePost(ctx, b));
  if (path === "/posts" && m === "GET") { only(q, "status", "platform", "accountId", "profileId", "fromDate", "toDate", "externalId", "updatedSince", "sort", "limit", "cursor", "include", "fields"); return { json: page(s.posts.filter((p) => !p.deleted && t - p.madeMs >= p.plan.behind && (!q.get("externalId") || p.externalId === q.get("externalId")) && (!q.get("accountId") || legFor(p).accountId === q.get("accountId")) && (!q.get("status") || q.get("status").split(",").includes(p.status)) && (!q.get("fromDate") || p.madeMs >= Date.parse(q.get("fromDate")))).reverse().map(shown), q) }; }
  if (seg[0] === "posts" && seg[1]) {
    const p = s.posts.find((x) => x.id === seg[1] && !x.deleted && (m !== "GET" || t - x.madeMs >= x.plan.behind)); if (!p) throw new No(404, "post_not_found", "Post not found.");
    if (!seg[2] && m === "GET") return { json: shown(p) }; if (!seg[2] && m === "DELETE") { if (["published", "processing", "uploading"].includes(legFor(p).status)) throw new No(409, "post_not_cancellable", "This post is already being published."); p.deleted = true; tell(ctx, "post.cancelled", p); return { json: { id: p.id, deleted: true } }; }
  }
  if (seg[0] === "jobs" && m === "GET") { const j = s.syncs?.find((x) => x.id === seg[1]); if (j) return { json: { id: j.id, status: t >= j.done ? "succeeded" : "running", type: "external_sync", progress: { done: t >= j.done ? 1 : 0, total: 1 }, result: null, errors: [] } }; const p = s.posts.find((x) => `job_post_${x.id}` === seg[1]); if (!p) throw new No(404, "job_not_found", "Job not found."); return { json: jobOf(p) }; }
  if (path === "/webhooks" && m === "GET") { only(q, "limit", "cursor"); return { json: page(s.webhooks.map(({ secret: _s, ...w }) => w), q) }; }
  if (path === "/webhooks" && m === "POST") return once(ctx, key, req, b, () => { read(b, { name: S(50), url: is.url, events: is.list, secret: S(200), isActive: is.bool, customHeaders: is.any, disabledResourceGroups: is.list, profileIds: is.list, accountIds: is.list }); for (const k of ["name", "url", "events"]) need(b, k); const w = { id: id(s, "wh"), name: b.name, url: b.url, events: b.events, isActive: b.isActive ?? true, hasSecret: true, payloadVersion: 2, secret: b.secret ?? `whsec_${randomBytes(24).toString("base64")}` }; s.webhooks.push(w); return { status: 201, json: w }; });
  if (path === "/metrics/posts" && m === "GET") {
    only(q, "postId", "platformPostId", "accountId", "profileId", "origin", "metrics", "sort", "include", "granularity", "limit", "cursor", "changedSince", "fromDate", "toDate"); const a = mustHave(ctx, q.get("accountId")), d = days(q), off = (a.platform === "twitter" && !a.xCapabilities?.analytics) || !!how(ctx).off?.includes(a.id);
    const rows = allOf(ctx, a).filter((x) => (d.from == null || x.at >= d.from) && (d.to == null || x.at < d.to)).map((x) => { const { v, age } = numbersOf(ctx, x), fresh = age < 1.5; return { postId: x.postId, externalPostId: x.postId ? null : `ext_${x.id}`, accountId: a.id, platform: a.platform, platformPostId: x.id, platformPostUrl: linkOf(s, x), publishedAt: iso(x.at), lastSyncedAt: iso(t), syncStatus: off ? "unavailable" : "synced", metrics: off ? {} : a.platform === "tiktok" ? { views: v, likes: Math.round(v * 0.06), comments: Math.round(v * 0.004), shares: Math.round(v * 0.01), reach: fresh ? 0 : Math.round(v * 0.9), saves: fresh ? 0 : Math.round(v * 0.008), averageWatchTime: fresh ? 0 : 14_200, totalWatchTime: fresh ? 0 : v * 14_200, completionRate: fresh ? 0 : 0.31, follows: fresh ? 0 : Math.round(v * 0.002) } : { impressions: v, views: Math.round(v * 0.4), likes: Math.round(v * 0.02), comments: Math.round(v * 0.002), shares: Math.round(v * 0.004), saves: Math.round(v * 0.003), clicks: Math.round(v * 0.001), engagementRate: 0.03 } }; });
    return { json: { ...page(rows, q), meta: { stale: false, analyticsOff: off ? [a.id] : [], syncRequestedAccountIds: [] } } };
  }
  if (path === "/metrics/accounts" && m === "GET") { only(q, "accountId", "metrics", "granularity", "fromDate", "toDate", "limit", "cursor"); const a = mustHave(ctx, q.get("accountId")), out = []; for (let i = 20; i >= 0; i--) out.push({ date: iso(t - i * DAY).slice(0, 10), accountId: a.id, platform: a.platform, profileId: a.profileId, username: a.username, metrics: { followers: a.followersCount - i * 3 } }); return { json: { data: out, pagination: { nextCursor: null, hasMore: false } } }; }
  if (path === "/external-posts" && m === "GET") { only(q, "accountId", "platform", "fromDate", "toDate", "timezone", "includeZernioPosts", "limit", "cursor"); const a = mustHave(ctx, q.get("accountId")), d = days(q); return { json: page(allOf(ctx, a).filter((x) => (q.get("includeZernioPosts") === "true" || !x.postId || unconfirmed(ctx, s, x)) && (d.from == null || x.at >= d.from) && (d.to == null || x.at < d.to)).map((x) => ({ id: `ext_${x.id}`, accountId: a.id, platform: a.platform, platformPostId: x.id, platformPostUrl: x.url, content: x.text, publishedAt: iso(x.at), mediaType: "video", thumbnailUrl: null })), q) }; }
  throw new No(404, "not_found", `There is no ${m} ${path}.`);
}
/** The Idempotency-Key rules: needed, kept a day, the same question gets the same answer, another question with the same key is refused. */
async function once(ctx, key, req, b, fn) {
  const s = stateOf(ctx), t = now(ctx); if (!key) throw new No(400, "missing_required_field", "Idempotency-Key is required.", { param: "Idempotency-Key" }); if (key.length > 255) throw bad("Idempotency-Key", "The key is too long.");
  const print = createHash("sha256").update(`${req.method} ${new URL(req.url).pathname} ${JSON.stringify(b)}`).digest("hex"), was = s.keys[key]; if (was && t - was.at < DAY) { if (was.print !== print) throw new No(422, "idempotency_key_reused", "This key was used for another request."); if (was.busyTill > t) throw new No(409, "idempotency_conflict", "The first request is still running.", { retry: Math.min(60, Math.ceil((was.busyTill - t) / 1000)) }); return { ...was.r, head: { ...was.r.head, "idempotent-replayed": "true" } }; }
  const cut = !!how(ctx).cut && new URL(req.url).pathname === "/v2/posts", mark = (s.keys[key] = { at: t, print, busyTill: Infinity }); let r; try { r = await fn(); } catch (e) { if (s.keys[key] === mark) delete s.keys[key]; throw e; } s.keys[key] = { at: t, print, r, busyTill: t + (how(ctx).busyFor ?? 0) }; if (cut) throw new No(504, "gateway_timeout", "The answer got lost."); return r;
}

export const hosts = {
  "api.zernio.com": async (req, url, ctx) => {
    const s = stateOf(ctx), most = 60;
    try { const r = await answer(req, url, ctx); return Response.json(r.json, { status: r.status ?? 200, headers: { "ratelimit-limit": String(most), "ratelimit-remaining": String(Math.max(0, most - s.asked.length)), ...(r.head ?? {}) } }); }
    catch (e) {
      if (!(e instanceof No)) throw e; if (e.status === 504) return new Response("<html><body>504 Gateway Time-out</body></html>", { status: 504, headers: { "content-type": "text/html" } });
      return Response.json({ error: { code: e.code, type: TYPE[e.status] ?? "api_error", message: e.message, param: e.param ?? null, issues: [], details: e.details ?? {}, requestId: `req_${randomBytes(5).toString("hex")}`, retryable: !!e.retryable, docUrl: "https://docs.zernio.com/v2/errors" } }, { status: e.status, headers: e.retry ? { "retry-after": String(e.retry) } : {} });
    }
  },
  /** The page where a person signs in to TikTok or X. Real one: their own. */
  "zernio.com": async (_req, url, ctx) => {
    const s = stateOf(ctx), [, area, cid, go] = url.pathname.split("/"), c = s.connections.find((x) => x.id === cid); if (area !== "connect" || !c) return new Response("Not here", { status: 404 });
    const back = (q) => { const to = new URL(c.redirectUrl); for (const [k, v] of Object.entries(q)) to.searchParams.set(k, v); return new Response(null, { status: 302, headers: { location: to.toString() } }); }, name = c.platform === "tiktok" ? "TikTok" : "X";
    if (go === "no") { c.status = "failed"; c.error = { code: "oauth_denied", message: "The person said no." }; return back({ connectionId: c.id, error: url.searchParams.get("why") ?? "oauth_denied", platform: c.platform }); }
    if (go === "as") {
      const who = PEOPLE[c.platform].find((p) => p.username === url.searchParams.get("who")); if (!who) return new Response("Nobody", { status: 400 }); let a = s.accounts.find((x) => x.platform === c.platform && x.platformUserId === who.user && x.profileId === c.profileId); const elsewhere = s.accounts.find((x) => x.platform === c.platform && x.platformUserId === who.user && x.profileId !== c.profileId);
      if (c.reconnect && a?.id !== c.reconnect) { c.status = "failed"; return back({ connectionId: c.id, error: "reconnect_account_mismatch", platform: c.platform }); } const was = !!a || !!elsewhere;
      if (!a) { a = { id: id(s, "acc"), platform: c.platform, profileId: c.profileId, platformUserId: who.user, username: who.username, displayName: who.name, profilePicture: null, profileUrl: c.platform === "tiktok" ? `https://www.tiktok.com/@${who.username}` : `https://x.com/${who.username}`, status: "connected", isActive: true, isEnabled: true, tokenExpiresAt: iso(now(ctx) - HOUR), followersCount: who.followers, followersLastUpdated: iso(now(ctx)), ...(c.platform === "twitter" ? { xCapabilities: { analytics: false } } : {}), since: now(ctx) }; s.accounts.push(a); }
      const h = how(ctx); if (h.lost) h.lost = h.lost.filter((x) => x !== who.username); c.status = "connected"; c.accountIds = [a.id];
      return back({ connectionId: c.id, connected: c.platform, profileId: c.profileId, accountId: a.id, username: who.username, stage: "done", ...(was ? { accountNotice: "already_connected" } : {}) });
    }
    const here = `${ctx.base}/zernio.com/connect/${c.id}`, link = (to, text, quiet) => `<a href="${to}" style="display:block;padding:14px 16px;margin:10px 0;border-radius:12px;text-decoration:none;${quiet ? "color:#777" : "background:#8882;color:inherit"}">${text}</a>`;
    return new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Pretend ${name}</title><body style="font:17px/1.4 system-ui;max-width:24em;margin:12vh auto;padding:0 20px;color-scheme:light dark"><p style="color:#777">Pretend ${name}. Nothing real happens here.</p><h1 style="font-size:24px">Let the hub post to which account?</h1>${PEOPLE[c.platform].map((p) => link(`${here}/as?who=${p.username}`, `<b>${p.name}</b><br><span style="color:#777">@${p.username}</span>`)).join("")}${link(`${here}/no`, "Cancel", true)}${link(`${here}/no?why=missing_${c.platform}_permissions`, "Say yes, but untick everything", true)}`, { headers: { "content-type": "text/html; charset=utf-8" } });
  },
};
