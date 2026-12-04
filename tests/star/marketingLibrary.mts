// The pure parts of Marketing → Library and Results (lib/publish/library.ts).
//   npx tsx tests/star/marketingLibrary.mts
import assert from "node:assert/strict";
import { EMPTY_DETAILS, cleanDetails, coverKeyFor, fileLabel, fullCaption, hashtagCount, isCoverKey, isFilledIn, matchesSearch, needsAttention, tagState, titleFor, topPosts, viewsOf } from "../../lib/publish/library.ts";

let n = 0; const ok = (name: string, f: () => void) => { f(); n++; console.log("ok", name); };

ok("cleanDetails trims, caps and drops unknown keys", () => {
  const d = cleanDetails({ name: "  Top 20  ", why: "x".repeat(900), series: "S", len_label: "0:29", made_on: "2026-11-27",
    titles: { youtube: "y".repeat(150), facebook: "F", tiktok: "no" }, captions: { instagram: "ig", tiktok: "tt", bogus: "b" }, tags: { youtube: "#a" }, junk: 1 });
  assert.equal(d.name, "Top 20"); assert.equal(d.why.length, 600); assert.equal(d.titles.youtube!.length, 100);
  assert.deepEqual(Object.keys(d.titles).sort(), ["facebook", "youtube"]); assert.deepEqual(Object.keys(d.captions).sort(), ["instagram", "tiktok"]);
  assert.equal(d.made_on, "2026-11-27"); assert.equal(d.tags.youtube, "#a");
});
ok("cleanDetails survives rubbish", () => {
  assert.deepEqual(cleanDetails(null), EMPTY_DETAILS); assert.deepEqual(cleanDetails("x"), EMPTY_DETAILS);
  assert.equal(cleanDetails({ made_on: "yesterday" }).made_on, null); assert.equal(cleanDetails({ made_on: "2026-13-45" }).made_on, null);
});
ok("fullCaption joins caption and tags with a blank line", () => {
  const d = cleanDetails({ name: "a", captions: { instagram: "Hi", youtube: "Only caption" }, tags: { instagram: "#a #b" } });
  assert.equal(fullCaption(d, "instagram"), "Hi\n\n#a #b"); assert.equal(fullCaption(d, "youtube"), "Only caption"); assert.equal(fullCaption(d, "facebook"), ""); assert.equal(fullCaption(null, "instagram"), "");
});
ok("titleFor falls back across apps then the name", () => {
  assert.equal(titleFor(cleanDetails({ name: "N", titles: { facebook: "FB" } }), "youtube"), "FB");
  assert.equal(titleFor(cleanDetails({ name: "N" }), "youtube"), "N"); assert.equal(titleFor(null, "youtube"), "");
});
ok("isFilledIn needs a name and at least one caption", () => {
  assert.equal(isFilledIn(null), false); assert.equal(isFilledIn(cleanDetails({ name: "N" })), false);
  assert.equal(isFilledIn(cleanDetails({ name: "N", captions: { tiktok: "t" } })), true); assert.equal(isFilledIn(cleanDetails({ captions: { tiktok: "t" } })), false);
});
ok("matchesSearch needs every word, any case", () => {
  assert.equal(matchesSearch("", ["a"]), true); assert.equal(matchesSearch("ballon top", ["Ballon d'Or", "top 20"]), true);
  assert.equal(matchesSearch("ballon yamal", ["Ballon d'Or top 20"]), false); assert.equal(matchesSearch("x", [undefined]), false);
});
ok("fileLabel strips the storage stamp", () => {
  assert.equal(fileLabel("own:videos/football/20261127-135820-5b17-ex19-name.mp4"), "ex19-name.mp4"); assert.equal(fileLabel("plain.mp4"), "plain.mp4");
});
ok("viewsOf adds Instagram, YouTube and Facebook views (plays as a fallback)", () => {
  assert.equal(viewsOf(undefined), 0);
  assert.equal(viewsOf({ instagram: { stats: { views: 100 } }, youtube: { stats: { views: 20 } }, facebook: { stats: { plays: 7 } } }), 127);
  assert.equal(viewsOf({ facebook: { stats: { views: 3, plays: 9 } } }), 3); assert.equal(viewsOf({ instagram: {} }), 0);
});
ok("cover keys sit beside the video and are recognised", () => {
  assert.equal(coverKeyFor("own:videos/football/a.mp4"), "own:videos/football/a.mp4.cover.jpg");
  assert.equal(isCoverKey("videos/kib/a.mp4.cover.jpg"), true); assert.equal(isCoverKey("videos/kib/a.mp4"), false); assert.equal(isCoverKey("videos/kib/cover.jpg"), false);
});
ok("hashtagCount counts each hashtag once", () => {
  assert.equal(hashtagCount(undefined), 0); assert.equal(hashtagCount("no tags here"), 0);
  assert.equal(hashtagCount("#a #b #A c#notatag\n#c"), 3); assert.equal(hashtagCount("#ballondor2026 #mbappé"), 2);
});
ok("tagState follows each app's rule", () => {
  assert.equal(tagState("youtube", ""), "none"); assert.equal(tagState("youtube", "#shorts #a"), "low"); assert.equal(tagState("youtube", "#shorts #a #b"), "ok");
  assert.equal(tagState("youtube", "#a #b #c #d #e"), "high"); assert.equal(tagState("instagram", "#1 #2 #3 #4 #5 #6 #7 #8"), "ok"); assert.equal(tagState("tiktok", "#a #b #c #d #fyp"), "ok");
});
const post = (id: string, over: Record<string, unknown>) => ({ id, title: id, video_key: `videos/kib/${id}.mp4`, status: "done", scheduled_at: "2026-11-20T10:00:00Z", platforms: ["instagram", "youtube"] as ("instagram" | "youtube")[], results: {}, ...over });
ok("topPosts ranks by views and skips posts with none", () => {
  const a = post("a", { results: { instagram: { stage: "done", stats: { views: 100 } } } }), b = post("b", { results: { youtube: { stage: "done", stats: { views: 300 } } } }), c = post("c", { results: { youtube: { stage: "done", stats: { views: 0 } } } }), d = post("d", { status: "failed", results: { youtube: { stats: { views: 999 } } } });
  assert.deepEqual(topPosts([a, b, c, d], 5).map((x) => x.post.id), ["b", "a"]); assert.equal(topPosts([a, b], 1).length, 1);
});
ok("needsAttention names the reason, one per post", () => {
  const now = new Date("2026-11-29T12:00:00Z");
  const list = needsAttention([
    post("f", { status: "failed", results: { youtube: { stage: "failed", error: "token expired" } } }),
    post("p", { status: "partial", results: { instagram: { stage: "done" }, youtube: { stage: "failed", error: "quota" } } }),
    post("s", { status: "posting", scheduled_at: "2026-11-29T09:00:00Z" }),
    post("fresh", { status: "posting", scheduled_at: "2026-11-29T11:30:00Z" }),
    post("priv", { results: { youtube: { stage: "done", error: "Uploaded, but YouTube made it private (audit)", stats: { views: 5 } } } }),
    post("zero", { results: { instagram: { stage: "done", stats: { views: 0 } }, youtube: { stage: "done", stats: { views: 0 } } } }),
    post("good", { results: { instagram: { stage: "done", stats: { views: 12 } } } }),
    post("nostats", { results: { instagram: { stage: "done" } } }),
  ], now);
  assert.deepEqual(list.map((x) => x.id), ["f", "p", "s", "priv", "zero"]);
  assert.match(list[0].why, /token expired/); assert.match(list[3].why, /private/i); assert.match(list[4].why, /No views after a day/);
});
console.log(`${n} checks passed`);
