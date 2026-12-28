import { afterEach, expect, test, vi } from "vitest";
import { harry, mikey, world, type World } from "../../../tests/world";
import { Engine, type After } from "../engine";
import { HANDLERS } from "../index";
import { entries } from "./youtube-open";

const HOUR = 3_600_000, DAY = 24 * HOUR, ID = "UCTpYXL3E7rcq9IHMwC9kF9A";
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
/** One entry the way YouTube writes it (a real one, shortened). */
const entry = (id: string, title: string, at: number, views: number | string, more = "") => `<entry>
  <id>yt:video:${id}</id>
  <yt:videoId>${id}</yt:videoId>
  <yt:channelId>${ID}</yt:channelId>
  <title>${title}</title>
  <link rel="alternate" href="https://www.youtube.com/shorts/${id}"/>
  <author><name>KNOWITBALL</name><uri>https://www.youtube.com/channel/${ID}</uri></author>
  <published>${new Date(at).toISOString().replace(".000Z", "+00:00")}</published>
  <media:group><media:title>${title}</media:title><media:thumbnail url="https://i2.ytimg.com/vi/${id}/hqdefault.jpg" width="480" height="360"/>
   <media:description>${more}</media:description>
   <media:community><media:starRating count="126" average="5.00" min="1" max="5"/><media:statistics views="${views}"/></media:community></media:group>
 </entry>`;
const feed = (...es: string[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015"><title>Shorts</title><published>2015-01-01T00:00:00+00:00</published>${es.join("")}</feed>`;

const open = (w: World) => new Engine({ HUB_SECRET: "x".repeat(32), SITE: "https://hub.example" } as never, w.db, w.out, () => undefined, {} as never);
const card = (w: World) => { w.hub("load", { by: "Harry", accounts: [{ group: "Main", platform: "youtube", name: "Knowitball YouTube", handle: "@Knowitball", externalId: ID }] }); return w.as(harry, "accounts.list", {}).accounts[0]!; };
const read = (w: World, id: string, data: Record<string, unknown> | null = null) => HANDLERS["account.sync"]!(open(w), { id: `account.sync:${id}`, kind: "account.sync", key: id, runAt: w.clock.now, tries: 0, data }) as Promise<After>;
const says = (lists: Record<string, string | number>) => { const asked: string[] = []; vi.stubGlobal("fetch", async (url: string) => { asked.push(String(url)); const l = lists[/playlist_id=(UU[SL][HF])/.exec(String(url))![1]!] ?? 404; return typeof l === "number" ? new Response("no", { status: l, ...(l > 299 && l < 400 ? { headers: { location: "https://www.google.com/sorry/index" } } : {}) }) : new Response(l); }); return asked; };

test("reads YouTube's own list: the words as people wrote them, and nothing it can't be sure of", () => {
  const at = Date.UTC(2026, 11, 24, 15, 58, 1), [a, ...rest] = entries(feed(entry("ebwG3ufeSLo", "Where Are Real Madrid&#39;s 2018 Winners &amp; Losers Now? 🏆", at, 35740, "First line\nSecond &lt;line&gt;\n\n#realmadrid"), entry("", "No number", at, 5), entry("abcdefghijk", "No views yet", at, "")), "short");
  expect(a).toEqual({ externalId: "ebwG3ufeSLo", link: "https://www.youtube.com/shorts/ebwG3ufeSLo", kind: "short", title: "Where Are Real Madrid's 2018 Winners & Losers Now? 🏆", caption: "First line\nSecond <line>\n\n#realmadrid", thumb: "https://i.ytimg.com/vi/ebwG3ufeSLo/frame0.jpg", at, numbers: { views: 35740, likes: 126 } });
  expect(rest.map((x) => [x.externalId, x.numbers.views])).toEqual([["abcdefghijk", null]]); expect(entries("<html>Before you continue to YouTube</html>", "short")).toEqual([]); expect(entries(feed(entry("abcdefghijk", "Long", at, 1)), "long")[0]!.link).toBe("https://www.youtube.com/watch?v=abcdefghijk");
});
test("a channel nobody has connected yet has its views from the first minute, and its videos find their place", async () => {
  const w = world(), a = card(w), v = w.as(mikey, "video.create", { title: "Real Madrid 2018 Where Are They Now", kind: "short" }), now = w.clock.now; expect(a.state).toBe("off"); expect(w.jobs().map((j) => j.id)).toContain(`account.sync:${a.id}`);
  const asked = says({ UUSH: feed(entry("short000001", "Real Madrid 2018: Where Are They Now? #realmadrid", now - 5 * HOUR, 900), entry("short000002", "Something else", now - 9 * DAY, 2500)), UULF: feed(entry("long0000001", "A long one", now - 20 * DAY, 237695)) });
  expect(await read(w, a.id)).toEqual({ again: now + 2 * HOUR, data: null }); expect(asked).toEqual([`https://www.youtube.com/feeds/videos.xml?playlist_id=UUSH${ID.slice(2)}`, `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${ID.slice(2)}`]);
  const rows = w.as(harry, "results.data", {}).rows; expect(rows.map((r) => [r.views, r.kind, r.videoId === v.id]).sort()).toEqual([[237695, "long", false], [2500, "short", false], [900, "short", true]]); expect(w.as(harry, "video.get", { id: v.id }).video.stage).toBe("posted");
  const after = w.as(harry, "accounts.list", {}).accounts[0]!; expect(after.state).toBe("off"); expect(after.syncedAt).toBe(now); expect(after.syncNote).toBe(null);
  // Connected later, the very same posts go on: no second ones.
  w.hub("account.joined", { id: a.id, platform: "youtube", how: "own", externalId: ID, name: "KNOWITBALL", personId: harry.personId, sealed: "x" }); w.hub("sync.save", { accountId: a.id, posts: [{ externalId: "short000002", kind: "short", numbers: { views: 2600, comments: 4 } }] }); expect(w.as(harry, "results.data", {}).rows.length).toBe(3);
  // Once everything is a few days old, it looks less often.
  const old = world(), b = card(old); says({ UUSH: feed(entry("short000002", "Something else", old.clock.now - 9 * DAY, 2500)) }); expect(await read(old, b.id)).toEqual({ again: old.clock.now + 6 * HOUR, data: null });
});
test("when YouTube says no, that is all that is said: nothing counts as gone, and it is tried again", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined); const w = world(), a = card(w), acc = () => w.as(harry, "accounts.list", {}).accounts[0]!; says({ UUSH: feed(entry("short000001", "One", w.clock.now - DAY, 900)) }); await read(w, a.id); expect(acc().syncNote).toBe(null);
  for (const [lists, note] of [[{ UUSH: 302 }, /didn't answer/], [{ UUSH: 429 }, /didn't answer/], [{ UUSH: 500, UULF: 500 }, /didn't answer/], [{}, /shows nothing for Knowitball YouTube/]] as const) { says(lists); expect(await read(w, a.id)).toEqual({ again: w.clock.now + 3 * HOUR, data: null }); expect(acc().syncNote).toMatch(note); }
  vi.stubGlobal("fetch", async () => { throw new TypeError("fetch failed"); }); expect(await read(w, a.id)).toEqual({ again: w.clock.now + 3 * HOUR, data: null }); expect(w.as(harry, "results.data", {}).rows.map((r) => r.views)).toEqual([900]);
  says({ UULF: feed() }); await read(w, a.id); expect(acc().syncNote).toBe(null);
});
test("only a channel we know, and only while nobody posts there by hand", async () => {
  const w = world(), a = card(w), asked = says({ UUSH: feed(), UULF: feed() }), jobs = () => w.jobs().filter((j) => j.kind === "account.sync").map((j) => j.key), none = () => w.db.run("DELETE FROM jobs");
  const g = a.groupId, other = w.as(harry, "account.add", { groupId: g, platform: "youtube", name: "Another" }), tiktok = w.as(harry, "account.add", { groupId: g, platform: "tiktok", name: "TikTok" }); for (const x of [other, tiktok]) expect(await read(w, x.id)).toBeUndefined(); expect(asked).toEqual([]);
  none(); w.as(harry, "account.sync", {}); expect(jobs()).toEqual([a.id]); none(); w.as(harry, "account.update", { id: a.id, byHand: true }); expect(await read(w, a.id)).toBeUndefined(); w.as(harry, "account.update", { id: a.id, byHand: false }); expect(jobs()).toEqual([a.id]);
  w.as(harry, "account.archive", { id: a.id }); expect(jobs()).toEqual([]); expect(await read(w, a.id)).toBeUndefined(); expect(asked).toEqual([]); w.as(harry, "account.archive", { id: a.id, on: false }); expect(jobs()).toEqual([a.id]); await read(w, a.id); expect(asked.length).toBe(2);
});
test("a sign-in that ended doesn't stop the views", async () => {
  const w = world(), a = card(w); w.hub("account.joined", { id: a.id, platform: "youtube", how: "own", externalId: ID, name: "KNOWITBALL", personId: harry.personId, sealed: "x" }); vi.spyOn(console, "warn").mockImplementation(() => undefined);
  // The login can't be opened: the account needs connecting again, and the public list takes over a minute later.
  says({ UUSH: feed(entry("short000001", "One", w.clock.now - DAY, 900)) }); expect(await read(w, a.id)).toEqual({ again: w.clock.now + 60_000, data: null }); expect(w.as(harry, "accounts.list", {}).accounts[0]!.state).toBe("lost");
  await read(w, a.id); expect(w.as(harry, "results.data", {}).rows.map((r) => r.views)).toEqual([900]); expect(w.as(harry, "accounts.list", {}).accounts[0]!.state).toBe("lost");
});
test("the hub read the channel before it was told which video a post is: the post finds its video all the same", async () => {
  const w = world(), a = card(w), now = w.clock.now; says({ UUSH: feed(entry("short000001", "PRIME KLOPP LIVERPOOL, WHERE ARE THEY NOW?", now - 5 * HOUR, 900)), UULF: feed() }); await read(w, a.id);
  const row = () => w.as(harry, "results.data", {}).rows[0]!; expect(row().videoId).toBe(null); const all = { by: "Harry", videos: [{ kind: "short" as const, key: "lfc19", title: "Liverpool 2019 Where Are They Now", stage: "posted" as const, series: "Where Are They Now" }, { kind: "short" as const, key: "other", title: "Something else", stage: "posted" as const }], published: [{ account: "Knowitball YouTube", link: "https://www.youtube.com/shorts/short000001", title: "PRIME KLOPP LIVERPOOL, WHERE ARE THEY NOW?", kind: "short" as const, at: now - 5 * HOUR, video: "key lfc19", views: 850 }] };
  w.hub("load", all); expect(row()).toMatchObject({ code: "001", series: "Where Are They Now", views: 900 }); expect(w.as(harry, "results.data", {}).rows).toHaveLength(1);
  // Somebody says it is another one: loading again doesn't take that away.
  const other = w.as(harry, "videos.list", {}).find((v) => v.title === "Something else")!; w.as(harry, "published.match", { id: row().id, videoId: other.id }); w.hub("load", all); expect(row().videoId).toBe(other.id);
});
test("what was out before the hub comes in with its link, its day and its views, once", async () => {
  const w = world(), at = w.clock.now - 11 * DAY, all = { by: "Harry", accounts: [{ group: "Main", platform: "youtube" as const, name: "Knowitball YouTube", externalId: ID }], videos: [{ kind: "short" as const, num: 11, title: "Relegation", stage: "posted" as const, at }, { kind: "short" as const, key: "yt:nocode00001", title: "It never had a code", stage: "posted" as const, series: "Races", at }],
    published: [{ account: "Knowitball YouTube", link: "https://www.youtube.com/shorts/withcode001", title: "Will they go down??", kind: "short" as const, at, views: 145707, video: "short 011" }, { account: "Knowitball YouTube", link: "https://www.youtube.com/shorts/nocode00001", title: "Trophies", kind: "short" as const, at, views: 3800, video: "key yt:nocode00001" }, { account: "Knowitball YouTube", link: "https://www.youtube.com/watch?v=older000001", title: "Older", kind: "long" as const, at }] };
  expect(w.hub("load", all)).toMatchObject({ videos: 2, published: 3 }); expect(w.hub("load", all)).toMatchObject({ videos: 0, published: 0, accounts: 0 });
  const rows = () => w.as(harry, "results.data", {}).rows, vs = w.as(harry, "videos.list", {}); expect(rows().map((r) => [r.views, vs.find((v) => v.id === r.videoId)?.code ?? null, r.series]).sort()).toEqual([[145707, "011", null], [3800, "012", "Races"], [null, null, null]].sort());
  // No file here yet, so the cards show what YouTube shows: a short's upright still, and none for the ones that aren't out.
  expect(vs.map((v) => v.poster).sort()).toEqual(["https://i.ytimg.com/vi/nocode00001/frame0.jpg", "https://i.ytimg.com/vi/withcode001/frame0.jpg"]); expect(rows().find((r) => r.kind === "long")!.thumb).toBe("https://i.ytimg.com/vi/older000001/mqdefault.jpg"); expect(w.as(mikey, "video.create", { title: "Not out", kind: "short" }).poster).toBe(null);
  // The public list then knows them by their number: the same posts, newer views.
  const a = w.as(harry, "accounts.list", {}).accounts[0]!; says({ UUSH: feed(entry("withcode001", "Will they go down??", at + 31_000, 146000)) }); await read(w, a.id); expect(rows().length).toBe(3); expect(rows().map((r) => r.views)).toContain(146000);
});
