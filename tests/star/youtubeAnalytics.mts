// Marketing → YouTube (lib/publish/analytics.ts): the questions to Google, reading the answers, the biggest drop, the plain
// messages and the report for a chat. Every number, video and channel answer here is made up. Never the network.
//   npx tsx tests/star/youtubeAnalytics.mts
import assert from "node:assert/strict";
import {
  CHANNEL_URL, GoogleError, OUR_CHANNEL, addDays, biggestDrop, caution, clock, dayName, daysUrl, dropWords, googleError, isVideoId, lengthSeconds, openingSeconds, percent, plus, problemFor,
  readChannel, readVideo, reportUrl, retentionPoints, retentionUrl, short, sourcesFrom, sourcesUrl, statsFrom, table, videosUrl, wrongChannel, type Ask, type Point,
} from "../../lib/publish/analytics.ts";

let n = 0;
const ok = async (name: string, f: () => void | Promise<void>) => { await f(); n++; console.log("ok", name); };
const NOW = new Date("2026-12-25T10:00:00Z"), query = (url: string) => Object.fromEntries(new URL(url).searchParams);

/* ── The questions ── */
await ok("a question carries the channel, the days, the eight numbers and nothing else", () => {
  assert.deepEqual(query(reportUrl({ from: "2026-11-25", to: "2026-12-22" })), {
    ids: "channel==MINE", startDate: "2026-11-25", endDate: "2026-12-22",
    metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,likes,comments,shares",
  });
});
await ok("many videos in one question, one video for its line and its viewers", () => {
  const many = query(videosUrl(["aaaaaaaaaaa", "bbbbbbbbbbb"], "2026-10-01", "2026-12-22"));
  assert.equal(many.filters, "video==aaaaaaaaaaa,bbbbbbbbbbb"); assert.equal(many.dimensions, "video"); assert.equal(many.sort, "-views"); assert.equal(many.maxResults, "2");
  const line = query(retentionUrl("aaaaaaaaaaa", "2026-12-06", "2026-12-22"));
  assert.equal(line.filters, "video==aaaaaaaaaaa"); assert.equal(line.dimensions, "elapsedVideoTimeRatio"); assert.equal(line.metrics, "audienceWatchRatio,relativeRetentionPerformance");
  assert.equal(query(sourcesUrl("aaaaaaaaaaa", "2026-12-06", "2026-12-22")).dimensions, "insightTrafficSourceType");
  assert.equal(query(daysUrl(NOW)).startDate, "2026-11-15"); assert.equal(query(daysUrl(NOW)).endDate, "2026-12-25");
});
await ok("days count across months, years and the clock change", () => {
  assert.equal(addDays("2026-12-22", -27), "2026-11-25"); assert.equal(addDays("2027-01-01", -1), "2026-12-31"); assert.equal(addDays("2026-10-24", 2), "2026-10-26");
});
await ok("only a real video id gets through", () => {
  assert.equal(isVideoId("clzG5u1xcMA"), true);
  for (const bad of ["", "short", "aaaaaaaaaaa,bbbbbbbbbbb", "aaaaaaaaaa;", "aaaaaaaaaa\n", null, 7]) assert.equal(isVideoId(bad), false);
});

/* ── The answers ── */
await ok("columns are read by name, in whatever order Google sends them", () => {
  const row = table({ columnHeaders: [{ name: "likes" }, { name: "video" }, { name: "views" }, { name: "averageViewPercentage" }], rows: [[12, "aaaaaaaaaaa", 340, 41.5]] })[0];
  assert.equal(row.video, "aaaaaaaaaaa");
  assert.deepEqual(statsFrom(row), { views: 340, minutes: null, avgSeconds: null, avgPercent: 41.5, subs: null, likes: 12, comments: null, shares: null });
  assert.deepEqual(table({ columnHeaders: [{ name: "views" }] }), []); assert.deepEqual(table(null), []); assert.equal(statsFrom(undefined), null);
});
await ok("lengths, times, dates and numbers read like a person writes them", () => {
  assert.deepEqual(["PT3M40S", "PT41S", "PT1H2M5S", "P1DT1S", "PT10M", "P0D", "rubbish", undefined].map(lengthSeconds), [220, 41, 3725, 86401, 600, 0, 0, 0]);
  assert.deepEqual([0, 9.99, 102.3, 144, 3725].map(clock), ["0:00", "0:09", "1:42", "2:24", "1:02:05"]);
  assert.equal(dayName("2026-12-07T17:00:00Z"), "7 Dec"); assert.equal(dayName("2026-12-07", true), "7 Dec 2026"); assert.equal(dayName(""), "no date");
  assert.deepEqual([null, 0, 950, 9999, 225784, 999600, 1540000].map(short), ["–", "0", "950", "9,999", "226K", "1M", "1.5M"]);
  assert.equal(percent(0.523), "52%"); assert.equal(percent(52.3, true), "52%"); assert.equal(percent(null), "–"); assert.equal(percent(0), "0%"); assert.equal(percent(0.004), "under 1%"); assert.equal(plus(1204), "+1,204"); assert.equal(plus(0), "0"); assert.equal(plus(null), "–");
});
await ok("where viewers came from is in plain words, biggest first, with an unknown name still readable", () => {
  const got = sourcesFrom({ columnHeaders: [{ name: "insightTrafficSourceType" }, { name: "views" }], rows: [["YT_SEARCH", 10], ["RELATED_VIDEO", 60], ["BRAND_NEW_PLACE", 30], ["NOTIFICATION", 0]] });
  assert.deepEqual(got, [{ name: "Suggested next to other videos", views: 60, share: 0.6 }, { name: "Brand new place", views: 30, share: 0.3 }, { name: "YouTube search", views: 10, share: 0.1 }]);
});

/* ── The retention line ── */
/** 100 points for a video of this length: `watch(i)` is the share still watching in the i-th hundredth. */
const answer = (watch: (i: number) => number, versus = 0.5) => ({
  columnHeaders: [{ name: "relativeRetentionPerformance" }, { name: "elapsedVideoTimeRatio" }, { name: "audienceWatchRatio" }],
  rows: Array.from({ length: 100 }, (_, i) => [versus, (i + 1) / 100, watch(i)]).reverse(),
});
const line = (seconds: number, watch: (i: number) => number): Point[] => retentionPoints(answer(watch), seconds);

await ok("a point sits at the start of its hundredth, in order", () => {
  const p = line(220, (i) => 1 - i / 200);
  assert.equal(p.length, 100); assert.equal(p[0].seconds, 0); assert.ok(Math.abs(p[50].seconds - 110) < 1e-6); assert.ok(Math.abs(p[99].seconds - 217.8) < 1e-6); assert.equal(p[0].versus, 0.5);
});
await ok("the start is the first 30 seconds, less on a short", () => { assert.deepEqual([600, 220, 200, 41, 12].map(openingSeconds), [30, 30, 30, 6, 3]); });
await ok("the biggest drop is found and timed to the moment the line falls", () => {
  // 3:40 long. Everybody leaves at the start (left out), then a fall from 60% to 51% between 1:41 and 1:43.
  const drop = biggestDrop(line(220, (i) => (i < 13 ? 1 - i * 0.03 : i <= 46 ? 0.6 : 0.51)), 220)!;
  assert.equal(clock(drop.from), "1:41"); assert.equal(clock(drop.to), "1:43"); assert.equal(dropWords(drop), "60% to 51% in 2 s");
});
await ok("the first seconds and the last ones never win, however steep", () => {
  assert.equal(biggestDrop(line(220, (i) => (i < 8 ? 1 : i < 98 ? 0.5 : 0.1)), 220), null);
});
await ok("a long video still coming down from its start after 30 seconds: that is the start, not a drop", () => {
  const tail = (i: number) => (i < 5 ? 1 - i * 0.1 : 0.5 - i * 0.001); // 21 minutes: 13 seconds a step, falling until 1:03
  assert.equal(biggestDrop(line(1265, tail), 1265), null);
  assert.equal(clock(biggestDrop(line(1265, (i) => tail(i) - (i > 40 ? 0.06 : 0)), 1265)!.from), "8:26");
  // People stay to 0:30 and then leave at once: that is a drop, even right after the start.
  assert.equal(clock(biggestDrop(line(220, (i) => (i < 15 ? 0.9 : 0.6)), 220)!.from), "0:30");
});
await ok("a line with no moment that stands out says so: steady leaving on a short, a gentle slope, too few points", () => {
  const steady = (i: number) => 1 - i * 0.004 + Math.sin(i * 1.7) * 0.003;
  assert.equal(biggestDrop(line(41, steady), 41), null); assert.equal(biggestDrop(line(220, (i) => 0.7 - i * 0.002), 220), null);
  assert.equal(biggestDrop([], 220), null); assert.equal(biggestDrop(line(220, () => 0.5), 0), null);
  const near = biggestDrop(line(41, (i) => steady(i) - (i >= 85 ? 0.15 : 0)), 41)!; assert.equal(clock(near.from), "0:34"); assert.ok(near.before - near.after > 0.14 && near.before - near.after < 0.17);
});
await ok("few counted views come with a warning", () => {
  const with_ = (views: number | null) => caution({ id: "", title: "", posted: "", seconds: 60, live: { views: 9999, likes: null, comments: null }, total: views == null ? null : statsFrom({ views }), last28: null });
  assert.equal(with_(204), "Only 204 views are counted so far, so a few people can make a drop."); assert.equal(with_(500), ""); assert.match(with_(null), /^Only 0 views/);
});
await ok("a drop spread over a few seconds is given whole", () => {
  const drop = biggestDrop(line(60, (i) => (i < 40 ? 0.8 : i < 47 ? 0.8 - (i - 39) * 0.02 : 0.64)), 60)!; // 8 steps of 2 points
  assert.equal(clock(drop.from), "0:23"); assert.equal(dropWords(drop), "80% to 64% in 5 s");
});
await ok("two equal drops: the first one", () => {
  assert.equal(clock(biggestDrop(line(220, (i) => (i < 30 ? 0.8 : i < 60 ? 0.7 : 0.6)), 220)!.from), "1:03");
});
await ok("coming down from a moment people rewatch is not a drop, a fall below where it was is", () => {
  const hill = (i: number) => (i >= 40 && i < 45 ? 1.3 : 0.5);
  assert.equal(biggestDrop(line(220, hill), 220), null);
  const drop = biggestDrop(line(220, (i) => (i < 45 ? hill(i) : 0.42)), 220)!;
  assert.equal(dropWords(drop), "50% to 42% in 2 s"); assert.equal(clock(drop.from), "1:36");
});
await ok("a 41-second short and a 20-minute video both work", () => {
  assert.equal(clock(biggestDrop(line(41, (i) => (i < 50 ? 0.9 : 0.6)), 41)!.from), "0:20"); assert.equal(clock(biggestDrop(line(1200, (i) => (i < 50 ? 0.5 : 0.4)), 1200)!.from), "9:48");
});

/* ── When something is wrong ── */
const no = (status: number, reason: string, message = "No.") => googleError(status, { error: { code: status, message, errors: [{ reason }], status: "X" } });
await ok("every refusal turns into the right message and button", () => {
  const code = (e: unknown) => { const p = problemFor(e, "kib"); return [p.code, p.fix]; };
  assert.deepEqual(code(new Error("Youtube is not connected in the kib space. Connect it on Marketing → Publish.")), ["not-connected", "connect"]);
  assert.deepEqual(code(new Error("Google: Token has been expired or revoked.")), ["reconnect", "reconnect"]);
  assert.deepEqual(code(new Error("YouTube needs connecting again (no refresh token).")), ["reconnect", "reconnect"]);
  assert.deepEqual(code(no(401, "authError")), ["reconnect", "reconnect"]);
  assert.deepEqual(code(no(403, "insufficientPermissions")), ["no-permission", "reconnect"]);
  assert.deepEqual(code(googleError(403, { error: { message: "Request had insufficient authentication scopes.", status: "PERMISSION_DENIED", details: [{ reason: "ACCESS_TOKEN_SCOPE_INSUFFICIENT" }] } })), ["no-permission", "reconnect"]);
  assert.deepEqual(code(no(403, "accessNotConfigured")), ["api-off", null]); assert.deepEqual(code(no(403, "quotaExceeded")), ["busy", null]); assert.deepEqual(code(no(429, "rateLimitExceeded")), ["busy", null]);
  assert.deepEqual(code(new Error("This Google login has no YouTube channel.")), ["wrong-channel", "reconnect"]); assert.deepEqual(code(new TypeError("fetch failed")), ["other", null]);
  assert.deepEqual(code(new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set in Vercel.")), ["setup", null]);
  assert.match(problemFor(no(500, "backendError", "Try again later."), "kib").text, /Try again later/);
});
await ok("Google's own words are cut short and lose their web code", () => {
  const e = googleError(400, { error: { message: `<b>Bad</b> ${"x".repeat(900)}` } }); assert.ok(e.message.startsWith("Bad x")); assert.equal(e.message.length, 240);
  assert.equal(googleError(502, null).message, "error 502");
});
await ok("KnowItBall is not KNOWITBALL: the capitals count", () => {
  const ours = OUR_CHANNEL.kib!;
  assert.equal(wrongChannel("kib", ours), null); assert.equal(wrongChannel("kib", { id: "UCsomethingnew", name: "KNOWITBALL" }), null);
  const wrong = wrongChannel("kib", { id: "UCsomebodyelse", name: "KnowItBall" })!;
  assert.equal(wrong.code, "wrong-channel"); assert.equal(wrong.fix, "reconnect"); assert.match(wrong.title, /"KnowItBall", not KNOWITBALL/);
  assert.equal(wrongChannel("football", { id: "UCsomebodyelse", name: "KnowItBall" }), null, "only the team's set has a channel to check against");
});

/* ── The whole read, against a made-up Google ── */
const A = "aaaaaaaaaaa", OLD = "bbbbbbbbbbb", NEW = "ccccccccccc", HIDDEN = "ddddddddddd", OTHERS = "eeeeeeeeeee";
const NAMES = ["video", "views", "estimatedMinutesWatched", "averageViewDuration", "averageViewPercentage", "subscribersGained", "likes", "comments", "shares"];
const rows = (...r: (string | number)[][]) => ({ columnHeaders: NAMES.map((name) => ({ name })), rows: r });
const vid = (id: string, title: string, publishedAt: string, duration: string, views: string, privacyStatus = "public", channelId = OUR_CHANNEL.kib!.id) =>
  ({ id, snippet: { title, publishedAt, channelId, channelTitle: "Some channel" }, contentDetails: { duration }, statistics: { viewCount: views, likeCount: "90", commentCount: "8" }, status: { privacyStatus } });
const VIDEOS = [vid(OLD, "The old quiz", "2026-10-01T17:00:00Z", "PT10M5S", "5200"), vid(HIDDEN, "Not out yet", "2026-12-24T09:00:00Z", "PT1M", "0", "private"),
  vid(NEW, "Out yesterday", "2026-12-24T17:00:00Z", "PT41S", "310"), vid(A, "The slip", "2026-12-07T17:00:00Z", "PT3M40S", "225784"), vid(OTHERS, "Not ours", "2026-12-01T17:00:00Z", "PT1M", "5", "public", "UCsomebodyelse")];

function google(over: { channel?: object; days?: string[]; refuse?: (url: string) => GoogleError | null; line?: (i: number) => number } = {}) {
  const asked: string[] = [];
  const ask: Ask = async (url) => {
    asked.push(url); const no = over.refuse?.(url); if (no) throw no;
    const q = new URL(url).searchParams, dim = q.get("dimensions"), old = q.get("startDate")! < "2026-11-01";
    if (url === CHANNEL_URL) return { items: [over.channel ?? { id: OUR_CHANNEL.kib!.id, snippet: { title: "KNOWITBALL", customUrl: "@knowitball" }, statistics: { subscriberCount: "4770" }, contentDetails: { relatedPlaylists: { uploads: "UUx" } } }] };
    if (url.includes("/playlistItems")) return { items: [HIDDEN, NEW, A, OLD].map((videoId) => ({ contentDetails: { videoId } })) };
    if (url.includes("/videos?")) return { items: VIDEOS.filter((v) => q.get("id")!.split(",").includes(v.id)) };
    if (dim === "day") return { columnHeaders: [{ name: "day" }, { name: "views" }], rows: (over.days ?? ["2026-12-20", "2026-12-22", "2026-12-21"]).map((d) => [d, 5]) };
    if (dim === "elapsedVideoTimeRatio") return answer(over.line ?? ((i) => (i < 13 ? 1 - i * 0.025 : i <= 46 ? 0.6 : 0.51)), 0.62);
    if (dim === "insightTrafficSourceType") return { columnHeaders: [{ name: "insightTrafficSourceType" }, { name: "views" }], rows: [["SUBSCRIBER", 25], ["RELATED_VIDEO", 75]] };
    if (dim === "video") return rows([A, 220000, 370000, 101, 45.9, 1204, 9000, 700, 1500], old ? [OLD, 5100, 20000, 235, 38.8, 30, 80, 7, 11] : [OLD, 100, 380, 230, 38.0, 1, 2, 0, 0]);
    return { columnHeaders: NAMES.slice(1).map((name) => ({ name })), rows: [[221000, 371000, 100, 45.5, 1210, 9010, 702, 1502]] };
  };
  return { ask, asked };
}

await ok("the channel: newest first, private left out, live counters and Google's slower numbers side by side", async () => {
  const g = google(), r = await readChannel(g.ask, "kib", NOW);
  assert.deepEqual(r.videos.map((v) => v.id), [NEW, A, OLD]); assert.deepEqual(r.problems, []);
  assert.deepEqual(r.channel, { id: OUR_CHANNEL.kib!.id, name: "KNOWITBALL", handle: "@knowitball", subscribers: 4770 });
  assert.equal(r.dataTo, "2026-12-22"); assert.equal(r.from28, "2026-11-25"); assert.equal(r.last28!.views, 221000);
  assert.equal(r.videos[0].total, null); assert.equal(r.videos[0].live.views, 310); assert.equal(r.videos[1].total!.subs, 1204); assert.equal(r.videos[1].live.views, 225784);
  assert.equal(r.videos[2].total!.views, 5100); assert.equal(r.videos[2].last28!.views, 100);
  // Since posted starts one day before the oldest video in the list went up; the 28 days are the channel's.
  const from = g.asked.filter((u) => query(u).dimensions === "video").map((u) => query(u).startDate); assert.deepEqual(from.sort(), ["2026-09-30", "2026-11-25"]);
  assert.equal(g.asked.length, 7);
});
await ok("the report for a chat is short, plain and complete", async () => {
  const { text } = await readChannel(google().ask, "kib", NOW);
  assert.ok(text.startsWith("KNOWITBALL on YouTube, 4,770 subscribers. Read 25 Dec 2026 at 10:00 UTC.\n"), text);
  assert.match(text, /WHOLE CHANNEL, 28 days \(25 Nov to 22 Dec\): 221,000 views, 46% watched on average \(1:40\), \+1,210 subscribers, 371,000 minutes watched, 9,010 likes, 702 comments, 1,502 shares\./);
  assert.match(text, /1\. "Out yesterday" \(24 Dec 2026, 0:41 long, id ccccccccccc\): 310 views, no detailed numbers yet\./);
  assert.match(text, /2\. "The slip" \(7 Dec 2026, 3:40 long, id aaaaaaaaaaa\): 225,784 views, 46% watched on average \(1:41\), \+1,204 subscribers, 370,000 minutes watched, 90 likes, 8 comments, 1,500 shares\.\n/);
  assert.match(text, /3\. "The old quiz".*In the 28 days: 100 views, \+1 subscribers\./);
  assert.match(text, /click rate are not in these numbers/); assert.ok(text.length < 1600, String(text.length));
});
await ok("one video: the line, the start, the drop, the rank and where viewers came from", async () => {
  const g = google(), r = await readVideo(g.ask, "kib", A, NOW);
  assert.equal(r.points.length, 100); assert.deepEqual(r.opening, { seconds: 30, watch: 0.6 }); assert.equal(clock(r.drop!.from), "1:41"); assert.ok(Math.abs(r.versus! - 0.62) < 1e-9);
  assert.deepEqual(r.sources.map((s) => [s.name, s.share]), [["Suggested next to other videos", 0.75], ["YouTube home page and subscriptions", 0.25]]);
  assert.ok(g.asked.filter((u) => u.includes("elapsedVideoTimeRatio")).every((u) => query(u).startDate === "2026-12-06"));
  assert.match(r.text, /SINCE POSTED: 225,784 views/); assert.match(r.text, /At 0:30, 60% were still watching\./); assert.doesNotMatch(r.text, /a few people can make a drop/); assert.match(r.text, /Biggest drop after the start: at 1:41, 60% to 51% in 2 s\./);
  assert.match(r.text, /better than 62 in 100/); assert.match(r.text, /Suggested next to other videos 75% \(75\)/); assert.match(r.text, /0:00 100%, 0:04 95%/); assert.doesNotMatch(r.text, /LAST 28 DAYS/);
  const loops = (await readVideo(google({ line: (i) => 1.2 - i * 0.004 }).ask, "kib", A, NOW)).text; assert.match(loops, /At 0:30 it is at 115%, because people watch that part again\./); assert.match(loops, /No single big drop after the start\./);
  assert.match((await readVideo(google().ask, "kib", OLD, NOW)).text, /LAST 28 DAYS \(25 Nov to 22 Dec\): 100 views/);
});
await ok("if Google will not take a list of videos, its top-videos table gives the same numbers", async () => {
  const g = google({ refuse: (u) => (query(u).filters?.includes(",") ? no(400, "badRequest", "The query is not supported.") : null) }), r = await readChannel(g.ask, "kib", NOW);
  assert.equal(r.videos[1].total!.subs, 1204); assert.deepEqual(r.problems, []); assert.ok(g.asked.some((u) => !query(u).filters && query(u).maxResults === "200"));
});
await ok("connected without the numbers permission: the list and its live counters still show, with what to press", async () => {
  const locked = google({ refuse: (u) => (u.includes("youtubeanalytics") ? no(403, "insufficientPermissions", "Insufficient Permission") : null) });
  const r = await readChannel(locked.ask, "kib", NOW);
  assert.deepEqual(r.problems.map((p) => p.code), ["no-permission"]); assert.equal(r.videos.length, 3); assert.equal(r.videos[1].live.views, 225784); assert.equal(r.last28, null);
  assert.match(r.text, /PROBLEM: Connected, but not allowed to read the numbers/); assert.match(r.text, /225,784 views, no detailed numbers yet/);
  assert.deepEqual((await readVideo(locked.ask, "kib", A, NOW)).problems.map((p) => p.code), ["no-permission"]);
});
await ok("the wrong channel, no numbers yet and a video of somebody else are said plainly", async () => {
  const wrong = await readChannel(google({ channel: { id: "UCsomebodyelse", snippet: { title: "KnowItBall" }, statistics: {}, contentDetails: {} } }).ask, "kib", NOW);
  assert.deepEqual(wrong.problems.map((p) => p.code), ["wrong-channel", "no-videos"]); assert.equal(wrong.channel!.name, "KnowItBall");
  const fresh = await readChannel(google({ days: [] }).ask, "kib", NOW); assert.deepEqual(fresh.problems.map((p) => p.code), ["no-data"]); assert.equal(fresh.videos.length, 3);
  const theirs = await readVideo(google().ask, "kib", OTHERS, NOW); assert.equal(theirs.video, null); assert.match(theirs.problems[0].title, /not on the connected channel/);
});

/* ── The login never leaves the request header ── */
await ok("the login goes to Google in the header only: not in an address, an answer or an error", async () => {
  const { askGoogle } = await import("../../lib/publish/analyticsLive.ts"), secret = "made-up-login-0123456789", real = globalThis.fetch, seen: [string, RequestInit][] = [];
  let status = 200;
  globalThis.fetch = (async (url: string, init: RequestInit) => { seen.push([String(url), init]); return new Response(JSON.stringify(status === 200 ? await google().ask(String(url)) : { error: { message: "Insufficient Permission", errors: [{ reason: "insufficientPermissions" }] } }), { status }); }) as typeof fetch;
  try {
    const r = await readVideo(askGoogle(secret), "kib", A, NOW); assert.equal(r.points.length, 100); assert.ok(!JSON.stringify(r).includes(secret));
    assert.ok(seen.length >= 6 && seen.every(([url, init]) => !url.includes(secret) && (init.headers as Record<string, string>).Authorization === `Bearer ${secret}` && !init.method));
    status = 403; const e = await askGoogle(secret)(CHANNEL_URL).catch((x) => x); assert.ok(e instanceof GoogleError); assert.ok(!JSON.stringify([e.message, e.reasons, e.stack]).includes(secret)); assert.equal(problemFor(e, "kib").code, "no-permission");
  } finally { globalThis.fetch = real; }
});

console.log(`${n} checks passed`);
