/** YouTube from end to end: signing in, putting videos up, everything that can go wrong on the way, and the numbers. Against the pretend Google. */
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { google } from "../worker/connect/google";
import { Oops } from "../worker/core/kit";
import { coverChanged } from "../worker/core/posts";
import { PIECE } from "../worker/engine/platforms/youtube";
import { sentText } from "../shared/words";
import type * as T from "../shared/types";
import { harry, helper } from "./world";
import { AT, CALLS, closeStage, DAY, film, HOUR, MIN, most, said, SEC, shaOf, stage, STEP_CALLS, type Stage, type Trouble } from "./stage";

let s: Stage; afterAll(closeStage);
afterEach(() => { expect(s.leaks()).toEqual([]); expect(s.strayed()).toEqual([]); expect(s.google?.oops ?? []).toEqual([]); expect(most.step, most.where).toBeLessThanOrEqual(STEP_CALLS); expect(said.filter((x) => /too many calls/.test(x))).toEqual([]); });
const KIB = "UCpretendKnowItBall00001", CUTS = "UCpretendKibCuts00000002";
const begin = async () => { s = await stage(); return s.join(google); };
/** The videos the hub made, not the ones the channel had before. */
const mine = () => Object.values(s.google.videos as Record<string, Record<string, any>>).filter((v) => !v.id.startsWith("old")); // eslint-disable-line @typescript-eslint/no-explicit-any
const publicly = () => s.went.map((x) => [x.at, x.to, x.by]);

describe("joining a channel", () => {
  it("gives the channel, its handle, picture and followers, and a login that lasts", async () => {
    s = await stage(); const [f] = await s.signIn(google); expect(f).toMatchObject({ platform: "youtube", externalId: KIB, name: "KnowItBall", handle: "@knowitball", url: "https://www.youtube.com/@knowitball", followers: 48_300, can: { post: true, numbers: true, comments: true, over15minutes: true }, endsAt: null });
    expect(f!.stop).toBeFalsy(); expect(f!.login).toMatchObject({ refresh: expect.stringMatching(/^1\/\//), access: expect.stringMatching(/^ya29\./), scope: expect.stringContaining("yt-analytics.readonly") }); expect(JSON.stringify({ ...f, login: null })).not.toMatch(/ya29|1\/\//);
  });
  it("asks for exactly what it needs, and always for a lasting login", async () => {
    s = await stage(); const u = new URL(await google.start(s.joining(google))); expect(u.pathname).toMatch(/accounts\.google\.com\/o\/oauth2\/v2\/auth$/); expect(Object.fromEntries(u.searchParams)).toEqual({ client_id: expect.any(String), redirect_uri: expect.stringMatching(/\/connect\/google\/back$/), response_type: "code", access_type: "offline", prompt: "select_account consent", state: "signed.state-1", scope: "https://www.googleapis.com/auth/youtube.force-ssl https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly" });
  });
  it("the second channel is its own sign-in", async () => { s = await stage(); const [f] = await s.signIn(google, { who: "cuts" }); expect(f).toMatchObject({ externalId: CUTS, name: "KnowItBall Cuts", can: { over15minutes: false } }); });
  it("an app that is still in Testing: the hub knows when the login ends", async () => { s = await stage(); s.how.google = { testing: true }; const [f] = await s.signIn(google); expect(Math.round((f!.endsAt! - s.w.clock.now) / DAY)).toBe(7); });
  const wrong: [string, () => Promise<unknown>, RegExp][] = [
    ["a box that was unticked", () => { s.how.google = { untick: ["yt-analytics.readonly"] }; return s.signIn(google); }, /leave all the boxes ticked/],
    ["an account without a channel", () => s.signIn(google, { who: "empty" }), /has no YouTube channel/],
    ["a wrong app key", () => s.signIn(google, {}, { app: { clientId: "1234-knowitball.apps.googleusercontent.com", clientSecret: "wrong" } }), /doesn't know the hub's own key/],
    ["half an app key", () => s.signIn(google, {}, { app: { clientId: "1234-knowitball.apps.googleusercontent.com" } }), /only half there/],
    ["the YouTube API not turned on", () => { s.how.google = { off: ["youtube"] }; return s.signIn(google); }, /"YouTube Data API v3" turned on/],
    ["the day's limit used up", () => { s.how.google = { quota: true }; return s.signIn(google); }, /used up what YouTube allows it in one day\. It can go on from .* at 08:00/],
  ];
  for (const [what, act, says] of wrong) it(`${what}: a sentence, and nothing joined`, async () => { s = await stage(); await expect(act()).rejects.toThrow(says); });
  it("a code that was used already, or that is too old", async () => {
    s = await stage(); const { j, q } = await s.visit(google); await google.back(j, q); await expect(google.back(j, q)).rejects.toThrow(/used already, or took too long/); const again = await s.visit(google); s.w.clock.now += 11 * MIN; await expect(google.back(again.j, again.q)).rejects.toThrow(/took too long/);
  });
  it("saying no there", async () => { s = await stage(); const { q } = await s.visit(google, { answer: "no" }); expect(google.sorry!(q.get("error")!, q)).toBe("You said no at Google, so nothing was connected."); });
});

describe("a post that goes out", () => {
  it("a Short: up hours before, private, with everything on it, and public exactly at its time", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - 2 * HOUR); const [v] = mine(); expect(mine().length).toBe(1); expect(s.went).toEqual([]);
    expect(v).toMatchObject({ channelId: KIB, snippet: { title: "Why Arsenal can't defend corners", description: "Watch the near post.\n\n#football #arsenal", tags: ["arsenal", "corner kicks"], categoryId: "17" }, status: { privacyStatus: "private", publishAt: AT, embeddable: true, publicStatsViewable: true, selfDeclaredMadeForKids: false, containsSyntheticMedia: false, license: "youtube" }, paid: false, notify: true, sha: shaOf(film(300_000, p.ver.files[0]!)) });
    expect(v!.cover.sha).toBe(p.cover!.sha); expect(p.t()).toMatchObject({ state: "ready", error: null }); expect(p.get().state).toBe("approved");
    await s.to(AT - 1); expect(s.went).toEqual([]); await s.to(AT + 2 * MIN); expect(publicly()).toEqual([[AT, "public", "timer"]]); expect(p.t()).toMatchObject({ state: "done", externalId: v!.id, link: `https://www.youtube.com/shorts/${v!.id}`, doneAt: AT, error: null, step: null }); expect(p.get().state).toBe("done"); expect(s.told()).toEqual([]);
  });
  it("ten Shorts a day for three days on one channel, all with their yes on the first morning: each at its own minute, once, with its own film, words and cover", async () => {
    const a = await begin(), times = ["11:30", "12:30", "13:30", "15:00", "16:00", "17:00", "18:00", "19:00", "20:15", "21:30"], days = ["2026-12-28", "2026-12-29", "2026-12-30"], start = s.w.clock.now; most.run = 0;
    const all = days.flatMap((day) => times.map((time) => ({ day, time }))).map((when, i) => ({ when, title: `Short number ${i + 1}`, p: s.post({ accounts: [a], title: `Short number ${i + 1}`, caption: `Words ${i + 1}`, when, cover: true }) })), at = (x: (typeof all)[number]) => Date.parse(`${x.when.day}T${x.when.time}:00Z`);
    // Nothing goes to YouTube more than three hours before its time, so a change of mind the evening before touches nothing there.
    await s.to(start + 5 * MIN); expect(mine().map((v) => v.snippet.title).sort()).toEqual(all.filter((x) => at(x) <= start + 5 * MIN + 3 * HOUR).map((x) => x.title).sort());
    await s.to(at(all[29]!) + 10 * MIN); expect(s.went.map((x) => [x.title, x.at, x.to, x.by])).toEqual(all.map((x) => [x.title, at(x), "public", "timer"])); expect(mine().length).toBe(30);
    for (const x of all) { const v = mine().find((y) => y.snippet.title === x.title)!; expect([v.sha, v.cover.sha, v.snippet.description.split("\n")[0]], x.title).toEqual([shaOf(film(300_000, x.p.ver.files[0]!)), x.p.cover!.sha, x.p.v.words!.caption]); expect(x.p.t(), x.title).toMatchObject({ state: "done", externalId: v.id, error: null }); }
    expect(s.told()).toEqual([]); expect(most.run).toBeLessThanOrEqual(CALLS); expect(s.calls(/POST www\.googleapis\.com\/upload\/youtube\/v3\/videos/).length).toBe(30);
  });
  it("a long video gets the other kind of link, and its cover right away", async () => {
    const a = await begin(); s.how.google = { seconds: 540, width: 1920, height: 1080, processing: 20 * MIN }; const p = s.post({ accounts: [a], kind: "long", options: { ai: true, notify: false, category: "20" } }); await s.to(AT - 3 * HOUR + 2 * MIN); const [v] = mine(); expect(v!.cover.sha).toBe(p.cover!.sha); expect(v).toMatchObject({ status: { containsSyntheticMedia: true, publishAt: AT }, notify: false, snippet: { categoryId: "20" } });
    await s.to(AT + 2 * MIN); expect(publicly()).toEqual([[AT, "public", "timer"]]); expect(p.t().link).toBe(`https://www.youtube.com/watch?v=${v!.id}`);
  });
  it("right now: up, worked on, and then public", async () => { const a = await begin(), p = s.post({ accounts: [a], when: { now: true } }), from = s.w.clock.now; await s.to(from + 3 * MIN); expect(s.went.length).toBe(1); expect(s.went[0]).toMatchObject({ to: "public", by: "change" }); expect(s.went[0]!.at - from).toBeLessThan(MIN); expect(p.t()).toMatchObject({ state: "done", doneAt: s.went[0]!.at }); expect(mine()[0]!.cover).toBeTruthy(); });
  it("only for people with the link, or private: at its time, by the hub", async () => {
    const a = await begin(), p = s.post({ accounts: [a], options: { visibility: "unlisted" } }); await s.to(AT - 1); expect(mine()[0]!.status).toMatchObject({ privacyStatus: "private", publishAt: null }); expect(s.went).toEqual([]); await s.to(AT + MIN); expect(publicly()).toEqual([[AT, "unlisted", "change"]]); expect(p.t()).toMatchObject({ state: "done", doneAt: AT });
    const q = s.post({ accounts: [a], title: "Another one", options: { visibility: "private" }, when: { day: "2026-12-28", time: "20:00" } }); await s.to(AT + 2 * HOUR + MIN); expect(s.went.length).toBe(1); expect(q.t()).toMatchObject({ state: "done", doneAt: AT + 2 * HOUR });
  });
  describe("the yes is gone, and YouTube says something odd", () => {
    const sam = (p: ReturnType<Stage["post"]>) => s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } });
    it("changed a second after it went out, while YouTube still says that it is private, broken or not there: it stays out, and the hub knows in the end", async () => {
      for (const wrong of ["private", "gone", "failed"]) for (const denies of [2 * MIN, 14 * MIN]) {
        const what = `${wrong} for ${denies / MIN} minutes`, a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - MIN); s.how.google = { denies, wrong }; await s.to(AT + SEC); sam(p); expect(p.get().state, what).toBe("draft"); await s.to(AT + denies + 2 * MIN);
        expect(publicly(), what).toEqual([[AT, "public", "timer"]]); expect(mine()[0]!.status.privacyStatus, what).toBe("public"); expect(p.t(), what).toMatchObject({ state: "done", doneAt: AT, step: null }); expect(s.told(), what).toEqual([]); expect(s.told("post_out").at(-1)!.text, what).toMatch(/ on KnowItBall\. It was out already, the way it was before the last change here\.$/);
      }
    });
    it("from the first look after its time nobody can change it, also when YouTube says that there is no such video", async () => { for (const wrong of ["private", "gone"]) { const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - MIN); s.how.google = { denies: 5 * MIN, wrong }; await s.to(AT + 25 * SEC); expect(() => sam(p), wrong).toThrow("going out right now"); await s.to(AT + 10 * MIN); once(AT)(p, wrong); } });
    it("YouTube is late, and its time is still on it when the yes goes: it comes off at once", async () => { const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - MIN); s.how.google = { laggy: 3 * MIN }; await s.to(AT + SEC); sam(p); await s.to(AT + HOUR); expect(publicly()).toEqual([]); expect(mine()[0]!.status).toMatchObject({ privacyStatus: "private", publishAt: null }); expect(p.get().state).toBe("draft"); expect(s.told()).toEqual([]); });
    it("for five minutes there is no such video, whatever the hub asks: it isn't forgotten, and the time comes off as soon as it is there again", async () => {
      for (const act of ["words", "cancel"]) for (const before of [HOUR, 12 * MIN]) {
        const what = `${act} ${before / MIN} minutes before`, a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - before); s.how.google = { blank: true }; if (act === "words") sam(p); else s.w.as(helper, "post.cancel", { id: p.id }); await s.to(AT - before + 5 * MIN); s.how.google = {}; await s.to(AT + HOUR);
        expect(publicly(), what).toEqual([]); if (act === "words") expect(mine()[0]!.status, what).toMatchObject({ privacyStatus: "private", publishAt: null }); else expect(mine(), what).toEqual([]);
        // Far from its time nobody is bothered with it. Close to it they hear it, and also that it is all right.
        if (before === HOUR) expect(s.told(), what).toEqual([]); else expect(s.told().map((e) => e.text), what).toEqual([expect.stringMatching(/still has it set for 18:00 and the hub can't change that \(YouTube doesn't show it\)/), expect.stringMatching(/YouTube answered\. .*nothing went out\.$/)]);
      }
    });
    it("somebody did delete it there: after a quarter of an hour the hub lets go of it, without a word, and a new yes puts it up again", async () => {
      const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - 2 * HOUR); delete s.google.videos[mine()[0]!.id]; sam(p); await s.to(AT - 2 * HOUR + 14 * MIN); expect(p.t().step).toHaveProperty("id"); await s.to(AT - 2 * HOUR + 17 * MIN); expect(p.t().step?.id).toBeUndefined(); expect(s.told()).toEqual([]);
      s.w.as(harry, "post.approve", { id: p.id }); await s.to(AT + 10 * MIN); expect(publicly()).toEqual([[AT, "public", "timer"]]); expect(p.t().state).toBe("done");
      const b = await begin(), q = s.post({ accounts: [b] }); await s.to(AT - 2 * HOUR); delete s.google.videos[mine()[0]!.id]; s.w.as(helper, "post.cancel", { id: q.id }); await s.to(AT + HOUR); expect(s.told()).toEqual([]); expect(q.t().step).toBe(null);
      // It keeps an eye on it for one more day, quietly. That doesn't stop anybody from taking the account away.
      expect(s.w.jobs().filter((j) => j.kind === "post.tidy").length).toBe(1); s.w.as(harry, "account.archive", { id: b.id }); await s.to(AT + 26 * HOUR); expect(s.w.jobs().filter((j) => j.kind === "post.tidy")).toEqual([]); expect(s.told()).toEqual([]);
    });
  });
  const nextDay = (p: ReturnType<Stage["post"]>) => { s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-29", time: "18:00" }); s.w.as(harry, "post.approve", { id: p.id }); };
  it("for sixteen minutes or three hours there is no such video, and then it is there after all: the hub had an eye on it, so it never stays out without a yes", async () => {
    const acts: Record<string, (p: ReturnType<Stage["post"]>) => void> = { "Sam's words": (p) => { s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }); }, "cancelled": (p) => { s.w.as(helper, "post.cancel", { id: p.id }); }, "a new yes for the next day": nextDay };
    for (const [name, act] of Object.entries(acts)) for (const before of [100 * MIN, 17 * MIN]) for (const lasts of [16 * MIN, 3 * HOUR]) {
      const what = `${name}, ${before / MIN} minutes before, for ${lasts / MIN} minutes`, a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - before); const old = mine()[0]!.id, had = s.google.used.units as number; s.how.google = { blank: old }; act(p);
      await s.to(AT - before + lasts); s.how.google = {}; await s.to(AT + 23 * HOUR); const told = s.told().map((e) => e.text), through = lasts > before; expect(s.google.used.units - had, what).toBeLessThan(1200);
      // Only when YouTube denied it right through its time did it go out. Then it is private again within the hour, and people hear that.
      expect(publicly(), what).toEqual(through ? [[AT, "public", "timer"]] : []); if (through) { expect(s.google.videos[old].status.privacyStatus, what).toBe("private"); expect(told.at(-1), what).toMatch(/had gone public on YouTube before it could be taken back\. The hub made it private again\.$/); } else expect(s.google.videos[old], what).toBeUndefined();
      // Far from its time nobody is bothered with it. Close to it they hear that YouTube doesn't show it, and in the end that they had better look.
      const loud = through ? told.slice(0, -1) : told; expect(loud, what).toEqual(before > HOUR ? [] : [expect.stringMatching(/still has it set for 18:00 and the hub can't change that \(YouTube doesn't show it\)/), expect.stringMatching(/YouTube still doesn't show it\. Most likely somebody deleted it there\. Have a look, to be sure\.$/)]);
      await s.to(AT + 3 * DAY); if (name === "a new yes for the next day") { expect(publicly().slice(through ? 1 : 0), what).toEqual([[AT + DAY, "public", "timer"]]); expect(mine().filter((v) => v.status.privacyStatus === "public").map((v) => v.id), what).toEqual([p.t().externalId]); } else expect(publicly().length, what).toBe(through ? 1 : 0); expect(s.w.jobs().filter((j) => /^post\./.test(j.kind)), what).toEqual([]);
    }
  });
  it("changed a second after it went out, and YouTube knows nothing of it for longer than the hub waits: people hear where to look, and the hub finds it itself later", async () => {
    for (const [name, act] of Object.entries({ "Sam's words": (p: ReturnType<Stage["post"]>) => s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }), "a new yes for the next day": nextDay })) {
      const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - MIN); s.how.google = { denies: 20 * MIN, wrong: "gone" }; await s.to(AT + SEC); act(p); await s.to(AT + 19 * MIN); const id = mine()[0]!.id;
      expect(s.told().map((e) => e.text), name).toEqual([expect.stringMatching(/YouTube doesn't show this video any more\. .* look on KnowItBall /)]); expect(p.t(), name).toMatchObject({ state: "failed", step: { id } });
      await s.to(AT + 25 * MIN); s.w.as(harry, "account.sync", { id: a.id }); await s.to(AT + 35 * MIN, true); expect(p.t(), name).toMatchObject({ state: "done", externalId: id, doneAt: AT, step: null }); await s.to(AT + 2 * DAY); expect(publicly(), name).toEqual([[AT, "public", "timer"]]); expect(mine()[0]!.status.privacyStatus, name).toBe("public");
    }
  });
  it("other words and a new yes for the next day a second after it went out, while YouTube still denies that: it stays out, once", async () => {
    for (const wrong of ["private", "gone", "failed"]) for (const denies of [MIN, 14 * MIN]) {
      const what = `${wrong} for ${denies / MIN} minutes`, a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - MIN); s.how.google = { denies, wrong }; await s.to(AT + SEC); nextDay(p); await s.to(AT + 2 * DAY);
      expect(publicly(), what).toEqual([[AT, "public", "timer"]]); expect(mine().map((v) => v.status.privacyStatus), what).toEqual(["public"]); expect(p.t(), what).toMatchObject({ state: "done", doneAt: AT, step: null }); expect(s.told(), what).toEqual([]); expect(s.google.deleted, what).toEqual([]);
    }
  });
  it("something changes a second before its time, and one request takes so long that YouTube puts it out in between: people hear that, or it stays out and the hub knows", async () => {
    const acts: Record<string, (p: ReturnType<Stage["post"]>) => void> = {
      "Sam's words": (p) => { s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }); }, "cancelled": (p) => { s.w.as(helper, "post.cancel", { id: p.id }); },
      "moved": (p) => { s.w.as(harry, "post.move", { id: p.id, day: "2026-12-28", time: "20:00" }); }, "another version": (p) => { p.ver = s.version(p.v.id, { size: 90_000 }); s.w.as(harry, "post.version", { id: p.id, versionId: p.ver.id }); },
    }; let between = 0;
    for (const [name, act] of Object.entries(acts)) for (let k = 1; k <= 6; k++) {
      const what = `${name}, request ${k}`, a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - SEC); const old = mine()[0]!.id; act(p); s.trouble({ at: k, how: "slow" }); await s.to(AT + 3 * HOUR); const out = s.went.filter((x) => x.videoId === old && x.at === AT).length, told = s.told().map((e) => e.text); between += out;
      if (!out) { expect(told, what).toEqual([]); continue; } const left = s.google.videos[old]?.status.privacyStatus; if (left === "public" && p.t().doneAt === AT) { expect(p.t(), what).toMatchObject({ state: "done", externalId: old }); continue; }
      expect(told, what).toEqual([expect.stringMatching(/The hub made it private again\.$/)]); expect(s.google.deleted.map((d: { id: string }) => d.id), what).toEqual(name === "another version" ? [old] : []);
      if (name === "moved") expect(s.went.map((x) => [x.videoId, x.at]), what).toEqual([[old, AT], [old, AT + 2 * HOUR]]); else if (name === "another version") expect(s.went.map((x) => x.videoId === old), what).toEqual([true, false]); else expect(left, what).toBe("private");
    }
    expect(between).toBeGreaterThan(4);
  });
  it("into a playlist, once", async () => { const a = await begin(), p = s.post({ accounts: [a], options: { playlist: "PLpretendShorts00000001" } }); await s.to(AT + MIN); expect(s.google.playlists.PLpretendShorts00000001.items.map((i: { videoId: string }) => i.videoId)).toEqual([p.t().externalId]); });
});

/* ------------------------------------------------------------ everything that can break */
const HOWS: Trouble["how"][] = ["dies before", "dies after", "cut before", "cut after", "500"];
interface Scene { name: string; /** Gets it going, up to the moment the trouble may start. */ set(a: Awaited<ReturnType<typeof begin>>): Promise<ReturnType<Stage["post"]>>; until: number; check(p: ReturnType<Stage["post"]>, how: string): void }
const once = (at: number, late = 0) => (p: ReturnType<Stage["post"]>, how: string) => {
  const [x, ...more] = s.went; expect(more, how).toEqual([]); expect(x, how).toBeTruthy(); expect(x!.to).toBe("public"); expect(x!.at, how).toBeGreaterThanOrEqual(at); expect(x!.at - at, how).toBeLessThanOrEqual(late);
  expect(p.t(), how).toMatchObject({ state: "done", externalId: x!.videoId, error: null, step: null }); expect(mine().map((v) => v.id), how).toEqual([x!.videoId]); expect(s.told(), how).toEqual([]);
};
const SCENES: Scene[] = [
  { name: "a Short at its time", set: async (a) => s.post({ accounts: [a] }), until: AT + 10 * MIN, check: (p, how) => { once(AT)(p, how); expect(mine()[0]!.cover.sha).toBe(p.cover!.sha); } },
  { name: "a Short right now", set: async (a) => s.post({ accounts: [a], when: { now: true } }), until: AT, check: (p, how) => { once(s.w.clock.now > 0 ? mine()[0]!.uploadedAt : 0, 5 * MIN)(p, how); expect(mine()[0]!.cover.sha).toBe(p.cover!.sha); } },
  { name: "a big file in small pieces", set: async (a) => { PIECE.size = 262_144; return s.post({ accounts: [a], file: { size: 1_300_000 }, cover: false }); }, until: AT + 10 * MIN, check: (p, how) => { once(AT)(p, how); expect(mine()[0]!.sha, how).toBe(shaOf(film(1_300_000, p.ver.files[0]!))); } },
  { name: "moved to a later time", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-28", time: "19:00" }); return p; }, until: AT + 2 * HOUR, check: once(AT + HOUR) },
  { name: "moved to an earlier time", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-28", time: "17:15" }); return p; }, until: AT + 2 * HOUR, check: once(AT - 45 * MIN) },
  { name: "moved to in one minute", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-28", time: "17:01" }); return p; }, until: AT + 2 * HOUR, check: once(AT - 59 * MIN, 3 * MIN) },
  { name: "moved to another day", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-31", time: "12:00" }); return p; }, until: AT + 4 * DAY, check: once(Date.parse("2026-12-31T12:00:00Z")) },
  { name: "other words", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.w.as(harry, "post.words", { targetId: p.t().id, words: { title: "The corner nobody can stop", caption: "New words." } }); return p; }, until: AT + 10 * MIN, check: (p, how) => { once(AT)(p, how); expect(mine()[0]!.snippet, how).toMatchObject({ title: "The corner nobody can stop", description: expect.stringContaining("New words."), categoryId: "17" }); expect(mine()[0]!.status, how).toMatchObject({ embeddable: true, publicStatsViewable: true }); } },
  { name: "another version", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); const ver = s.version(p.v.id, { size: 200_000 }); s.w.as(harry, "post.version", { id: p.id, versionId: ver.id }); p.ver = ver; return p; }, until: AT + 20 * MIN, check: (p, how) => { once(AT, 0)(p, how); expect(mine()[0]!.sha, how).toBe(shaOf(film(200_000, p.ver.files[0]!))); } },
  { name: "another cover", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); p.cover = s.picture(p.v.id); return p; }, until: AT + 10 * MIN, check: (p, how) => { once(AT)(p, how); expect(mine()[0]!.cover.sha, how).toBe(p.cover!.sha); } },
  { name: "cancelled", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.w.as(helper, "post.cancel", { id: p.id }); return p; }, until: AT + DAY, check: (p, how) => { expect(s.went, how).toEqual([]); expect(mine(), how).toEqual([]); expect(p.t(), how).toMatchObject({ state: "cancelled", step: null }); } },
  { name: "cancelled while it goes up", set: async (a) => { PIECE.size = 262_144; const p = s.post({ accounts: [a], file: { size: 1_300_000 } }); await s.to(AT - 3 * HOUR + SEC); expect(p.t().step).toMatchObject({ up: { sent: 524_288 } }); s.w.as(helper, "post.cancel", { id: p.id }); return p; }, until: AT + DAY, check: (p, how) => { expect(s.went, how).toEqual([]); expect(mine(), how).toEqual([]); expect(p.t(), how).toMatchObject({ state: "cancelled", step: null }); } },
  { name: "the yes taken back, and never given again", set: async (a) => { const p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }); return p; }, until: AT + DAY, check: (p, how) => { expect(s.went, how).toEqual([]); expect(mine().length, how).toBe(1); expect(mine()[0]!.status, how).toMatchObject({ privacyStatus: "private", publishAt: null }); expect(p.get().state, how).toBe("draft"); } },
];
/** SWEEP=full tries every kind of trouble at every request (two minutes). Otherwise every request gets one, and each scene starts with another kind. */
const FULL = process.env.SWEEP === "full";
describe("the hub dies, the line drops or YouTube hiccups at any request, and it still goes out once", () => {
  SCENES.forEach((x, nth) => it(x.name, async () => {
    const size = PIECE.size; try {
      let p = await x.set(await begin()), from = s.sent; await s.to(x.until); const n = s.sent - from; x.check(p, "without trouble"); expect(n).toBeGreaterThan(0);
      for (const how of HOWS) for (let k = 1; k <= n; k++) { if (!FULL && (k + nth) % HOWS.length !== HOWS.indexOf(how)) continue; p = await x.set(await begin()); s.trouble({ at: k, how }); await s.to(x.until); const what = `${how} request ${k} of ${n}`; expect(s.struck, what).toBe(true); x.check(p, what); expect(s.leaks(), what).toEqual([]); expect(s.google.oops, what).toEqual([]); }
    } finally { PIECE.size = size; }
  }, 300_000));
  it("cancelled when the last piece had arrived, but nobody knew", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); s.trouble({ at: 4, how: "cut after" }); await s.to(AT - 3 * HOUR + 5 * SEC); expect(s.struck).toBe(true); expect(mine().length).toBe(1); expect(p.t().step).toHaveProperty("up"); s.w.as(helper, "post.cancel", { id: p.id }); await s.to(AT + HOUR); expect(mine()).toEqual([]); expect(s.went).toEqual([]);
  });
});

describe("when it isn't that easy", () => {
  const account = () => s.w.in((c) => c.t.accounts.first("platform='youtube'"))!, down = () => { s.how.next = [{ match: "googleapis", do: { status: 503 }, times: 1e9 }]; }, up = () => { s.how.next = []; };
  it("a login that Google stops taking in the middle: a new one, and on it goes", async () => {
    const a = await begin(); PIECE.size = 262_144; try { const p = s.post({ accounts: [a], file: { size: 1_300_000 } }); await s.to(AT - 3 * HOUR + SEC); s.google.access = {}; await s.to(AT + MIN); once(AT)(p, "a 401"); expect(s.calls(/POST oauth2/).length).toBeGreaterThan(1); } finally { PIECE.size = 48 * 1024 ** 2; }
  });
  it("the sign-in is dead: people hear it once, and after connecting again it still goes out on time", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { revoked: true }; await s.to(AT - 2 * HOUR); expect(account()).toMatchObject({ state: "lost", stateNote: "Google signed the hub out of KnowItBall. Connect it again." }); expect(p.t()).toMatchObject({ state: "waiting", error: "Google signed the hub out of KnowItBall. Connect it again." }); expect(s.told("account_lost").length).toBe(1);
    s.how.google = {}; await s.join(google); await s.to(AT + MIN); once(AT)(p, "connected again"); expect(account().state).toBe("ok");
  });
  it("the sign-in dies when YouTube has the video already, and its public list doesn't answer either: it goes out by itself, and the hub finds it later", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.how.google = { revoked: true }; s.how.links = { fail: "youtube" }; await s.to(AT + HOUR); expect(publicly()).toEqual([[AT, "public", "timer"]]); expect(p.t()).toMatchObject({ state: "ready", error: "Google signed the hub out of KnowItBall. Connect it again. YouTube has it already, so it may still go out by itself." });
    s.how.google = {}; await s.join(google); await s.to(AT + 2 * HOUR); once(AT)(p, "found later"); expect(p.t().doneAt).toBe(AT);
  });
  it("the sign-in dies when YouTube has the video already, and nobody connects it again: the hub sees on YouTube's public list that it is out", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - HOUR); const id = mine()[0]!.id; s.how.google = { revoked: true }; await s.to(AT + 15 * MIN); once(AT)(p, "on the public list"); expect(p.t().doneAt).toBe(AT);
    const rows = () => s.w.in((c) => c.t.published.where("externalId=?", id)); expect(rows()).toMatchObject([{ targetId: p.t().id, source: "hub", videoId: p.v.id, at: AT }]); expect(s.told("post_out").length).toBe(1);
    // Its views come from there too. Connected again a day later, the same row goes on.
    s.w.as(harry, "account.sync", { id: a.id }); await s.to(AT + 6 * HOUR, true); expect(account().state).toBe("lost"); expect(rows().length).toBe(1); expect(rows()[0]!.views).toBeGreaterThan(0); s.how.google = {}; await s.join(google); await s.to(AT + DAY, true); expect(rows().length).toBe(1); expect(s.went.length).toBe(1);
  });
  it("the sign-in dies at the moment the hub puts it out itself, and the answer is lost: the public list says that it is out, also when it only says so after a while", async () => {
    for (const wait of [0, 40 * MIN]) {
      const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - 3 * HOUR + MIN); expect(mine()[0]!.status.publishAt).toBe(AT); s.w.db.run("UPDATE targets SET step=json_set(step,'$.own',json('true')) WHERE id=?", p.t().id); s.w.in((c) => c.job("post.step", p.t().id)); await s.to(AT - 1); s.how.next = [{ match: "^PUT www.googleapis.com/youtube/v3/videos", do: "cut-after" }]; if (wait) s.how.links = { fail: "youtube" };
      await s.to(AT + SEC); expect(s.how.next).toEqual([]); expect(publicly()).toEqual([[AT, "public", "change"]]); s.how.google = { revoked: true }; await s.to(AT + 5 * MIN); if (wait) expect(p.t()).toMatchObject({ state: "sending", error: expect.stringMatching(/Connect it again/) }); s.how.links = {}; await s.to(AT + 5 * MIN + wait); once(AT)(p, `${wait}`); expect(p.t().doneAt).toBe(AT);
    }
  });
  it("moved after the sign-in died: it goes out at its old time and people hear it. The public list never takes that one for a post that is done, or for one that somebody made by hand", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - HOUR); const id = mine()[0]!.id; s.how.google = { revoked: true }; await s.to(AT - 30 * MIN); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-31", time: "12:00" }); await s.to(AT + HOUR); s.w.as(harry, "account.sync", { id: a.id }); await s.to(AT + 5 * HOUR, true);
    expect(publicly()).toEqual([[AT, "public", "timer"]]); expect(s.told("post_failed").map((e) => e.text).join("\n")).toMatch(/take the time off on YouTube yourself|should not have gone out/); expect(p.t()).toMatchObject({ doneAt: null, step: { id } }); expect(p.t().state).not.toBe("failed"); expect(s.w.in((c) => c.t.published.where("externalId=?", id))).toEqual([]);
    // The rest of the channel is read all the same.
    expect(s.w.in((c) => c.t.published.where("accountId=? AND source='found'", a.id)).length).toBeGreaterThan(3);
  });
  it("the hub was away: an hour late it still goes out, four hours late it asks, and what YouTube had already is on time", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); s.w.clock.now = AT + HOUR; await s.to(AT + HOUR + 5 * MIN); once(AT + HOUR, 3 * MIN)(p, "an hour late");
    const b = await begin(), q = s.post({ accounts: [b] }); s.w.clock.now = AT + 4 * HOUR; await s.to(AT + 6 * HOUR); expect(s.went).toEqual([]); expect(mine()).toEqual([]); expect(q.t()).toMatchObject({ state: "failed", error: "It was more than 3 hours late, so it was not sent. Pick a new time." });
    s.w.as(harry, "post.retry", { targetId: q.t().id, day: "2026-12-29", time: "09:00" }); await s.to(AT + DAY); expect(publicly()).toEqual([[Date.parse("2026-12-29T09:00:00Z"), "public", "timer"]]);
    const c = await begin(), r = s.post({ accounts: [c] }); await s.to(AT - HOUR); s.w.clock.now = AT + 5 * HOUR; await s.to(AT + 6 * HOUR); once(AT)(r, "it had the time already"); expect(r.t().doneAt).toBe(AT);
  });
  it("half up when the hub went away for four hours: nothing goes out late", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { processing: 30 * HOUR }; await s.to(AT - 3 * HOUR + 5 * SEC); expect(mine().length).toBe(1); s.google.videos[mine()[0]!.id].status.publishAt = null; s.w.db.run("UPDATE targets SET step=? WHERE id=?", JSON.stringify({ file: p.ver.files[0], id: mine()[0]!.id, made: s.w.clock.now }), p.t().id);
    s.w.clock.now = AT + 4 * HOUR; await s.to(AT + 9 * HOUR); expect(s.went).toEqual([]); expect(p.t()).toMatchObject({ state: "failed", error: expect.stringMatching(/more than 3 hours late/) });
  });
  it("the day's limit used up: people hear it hours before, with the time it comes back", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { quota: true }; await s.to(AT - 2 * HOUR); expect(p.t()).toMatchObject({ state: "failed", error: "The hub has used up what YouTube allows it in one day. It can go on from Tue 29 Dec at 08:00." }); expect(s.told().length).toBe(1);
    s.how.google = {}; s.w.as(harry, "post.retry", { targetId: p.t().id, day: "2026-12-29", time: "09:00" }); await s.to(AT + DAY); expect(publicly().length).toBe(1); expect(p.t().state).toBe("done");
  });
  it("too many videos on one channel in a day", async () => { const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { uploads: "channel" }; await s.to(AT + DAY); expect(s.went).toEqual([]); expect(p.t()).toMatchObject({ state: "failed", error: "KnowItBall has put up as many videos as YouTube allows it in one day. Try again tomorrow. A channel that is verified at youtube.com/verify may do more." }); expect(s.google.used.units).toBeLessThan(100); });
  it("a file YouTube can't read: a sentence, the broken one is cleared away, and a new version goes out", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { broken: "codec" }; await s.to(AT - 2 * HOUR); expect(p.t()).toMatchObject({ state: "failed", step: null, error: "YouTube can't read this video file. Export it again as an MP4 (H.264) and upload it as a new version." }); expect(mine()).toEqual([]);
    s.how.google = {}; const ver = s.version(p.v.id, { size: 90_000 }); s.w.as(harry, "post.version", { id: p.id, versionId: ver.id }); if (p.t().state === "failed") s.w.as(harry, "post.retry", { targetId: p.t().id, seen: p.get().print }); await s.to(AT + MIN); expect(publicly()).toEqual([[AT, "public", "timer"]]); expect(mine().length).toBe(1); expect(p.t()).toMatchObject({ state: "done", externalId: mine()[0]!.id }); expect(mine()[0]!.sha).toBe(shaOf(film(90_000, ver.files[0]!)));
  });
  it("a video YouTube refuses stays there to be looked at, and trying again puts it up afresh", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { rejected: "duplicate", processing: MIN }; await s.to(AT - 2 * HOUR); expect(p.t()).toMatchObject({ state: "failed", error: "YouTube refused this video, because the same one is on the channel already. Look in YouTube Studio for the other one." }); expect(mine()[0]!.status).toMatchObject({ privacyStatus: "private", publishAt: null });
    s.how.google = {}; s.w.as(harry, "post.retry", { targetId: p.t().id }); await s.to(AT + MIN); expect(publicly()).toEqual([[AT, "public", "timer"]]); expect(mine().length).toBe(2); expect(p.t().state).toBe("done");
  });
  it("somebody deleted it there: a sentence, and trying again puts it up once more", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - HOUR); delete s.google.videos[mine()[0]!.id]; await s.to(AT - 11 * MIN); expect(p.t()).toMatchObject({ state: "ready", error: "YouTube doesn't show this video at the moment. The hub keeps looking." }); await s.to(AT - 9 * MIN); expect(p.t()).toMatchObject({ state: "failed", error: "This video isn't on YouTube any more. Somebody may have deleted it there. Look on KnowItBall first, then try again to put it up once more." });
    s.w.as(harry, "post.retry", { targetId: p.t().id }); await s.to(AT + 5 * MIN); expect(s.went.length).toBe(1); expect(s.went[0]!.at - AT).toBeLessThan(3 * MIN); expect(p.t()).toMatchObject({ state: "done", externalId: mine()[0]!.id }); expect(mine().length).toBe(1);
  });
  // Its list can be wrong for a while, or everything about the video. Meanwhile its own timer runs, and trying again would put a second one out.
  for (const [what, from, till] of [["just before its time", AT - 12 * MIN, AT - 5 * MIN], ["over its time", AT - MIN, AT + 9 * MIN], ["right after its time", AT + SEC, AT + 14 * MIN]] as const) for (const lists of [true, false]) it(`YouTube says that a video isn't there, ${lists ? "in its list" : "whatever the hub asks"}, ${what}: the hub waits, and it is out once`, async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - 2 * HOUR); const e = s.e, real = e.fetch.bind(e); let lies = 0;
    e.fetch = async (url, init, sec) => { const now = s.w.clock.now, ask = init?.method ?? "GET"; if (now < from || now >= till || !/(?<!\/upload)\/youtube\/v3\/videos$/.test(new URL(url).pathname) || (ask !== "GET" && lists)) return real(url, init, sec); lies++; e.calls++; return ask === "GET" ? Response.json({ items: [] }) : Response.json({ error: { code: 404, errors: [{ domain: "youtube.video", reason: "videoNotFound" }] } }, { status: 404 }); };
    await s.to(AT + HOUR); expect(lies).toBeGreaterThan(0); once(AT)(p, what);
  });
  it("YouTube is still working on it long after its time: it goes out after half an hour, and the cover follows. When that takes far too long, people hear what to do", async () => {
    for (const [work, cover] of [[65 * MIN, true], [3 * HOUR, false]] as const) {
      const a = await begin(); s.how.google = { processing: work }; s.w.clock.now = AT - 2 * MIN; const p = s.post({ accounts: [a] }); await s.to(AT + 50 * MIN); expect(s.went.length).toBe(1); expect(s.went[0]!.at).toBeLessThan(AT + 32 * MIN);
      expect(p.t()).toMatchObject({ state: "checking", error: "It is out. Its cover follows as soon as YouTube is done with the video." }); await s.to(AT + 2 * HOUR); expect(p.t().state).toBe("done"); expect(s.went.length).toBe(1); expect(mine()[0]!.cover?.sha).toBe(cover ? p.cover!.sha : undefined);
      expect(s.told()).toEqual([]); const out = s.told("post_out"); expect(out.length).toBe(1); if (cover) expect(out[0]!.text).not.toMatch(/cover/); else expect(out[0]!.text).toMatch(/It has no cover yet, because YouTube is still working on it\. Set the cover in YouTube Studio\.$/);
    }
  });
  it("YouTube is slow in every way: not in lists yet, slow to finish, slow to put it out", async () => { const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { hides: 5 * MIN, processing: 25 * MIN, laggy: 4 * MIN }; await s.to(AT + 10 * MIN); once(AT, 4 * MIN)(p, "slow"); expect(mine()[0]!.cover).toBeTruthy(); });
  it("YouTube never puts it out: the hub does it itself after five minutes, once", async () => { const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { laggy: 3 * HOUR }; await s.to(AT + 4 * HOUR); once(AT + 5 * MIN, MIN)(p, "never"); expect(s.went[0]!.by).toBe("change"); });
  it("a channel that may not set covers: it goes out without, and says so", async () => { const a = await begin(), p = s.post({ accounts: [a] }); s.how.google = { noCovers: true }; await s.to(AT + MIN); once(AT)(p, "no covers"); expect(s.told("post_out")[0]!.text).toMatch(/YouTube didn't take the cover: this channel may not set its own yet/); });
  it("the cover is taken off again: YouTube can't do that, so it goes up afresh without one", async () => { const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - HOUR); const had = mine()[0]!.id; s.w.in((c) => { c.t.videos.patch(p.v.id, { coverId: null }); coverChanged(c, p.v.id, { personId: harry.personId, via: "site", label: null }); }); if (p.get().state === "draft") s.w.as(harry, "post.approve", { id: p.id }); await s.to(AT + MIN); once(AT)(p, "no cover"); expect(mine()[0]!.id).not.toBe(had); expect(mine()[0]!.cover).toBe(null); });
  it("only for people with the link after all: the time comes off, and the hub does it at its time", async () => {
    const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - HOUR); s.w.as(harry, "post.words", { targetId: p.t().id, options: { visibility: "unlisted" } }); if (p.get().state === "draft") s.w.as(harry, "post.approve", { id: p.id }); await s.to(AT - 1); expect(mine()[0]!.status).toMatchObject({ privacyStatus: "private", publishAt: null }); await s.to(AT + MIN); expect(publicly()).toEqual([[AT, "unlisted", "change"]]); expect(p.t().state).toBe("done");
  });
  it("a week ahead: it goes up hours before, never sooner", async () => { const a = await begin(), p = s.post({ accounts: [a], when: { day: "2027-01-04", time: "18:00" } }), at = Date.parse("2027-01-04T18:00:00Z"); await s.to(at - 4 * HOUR); expect(mine()).toEqual([]); await s.to(at + MIN); once(at)(p, "a week"); });

  describe("changes people make in YouTube Studio", () => {
    const uploaded = async () => { const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - HOUR); return { p, v: s.google.videos[mine()[0]!.id] }; };
    it("another time there: the hub leaves it alone and says so", async () => { const { p, v } = await uploaded(); v.status.publishAt = AT + 90 * MIN; await s.to(AT + HOUR); expect(s.went).toEqual([]); expect(p.t()).toMatchObject({ state: "ready", error: "Somebody gave it another time in YouTube Studio: Mon 28 Dec at 19:30. The hub leaves that as it is." }); await s.to(AT + 2 * HOUR); once(AT + 90 * MIN)(p, "their time"); expect(p.t().doneAt).toBe(AT + 90 * MIN); });
    it("the time taken off there: it stays private, and people hear it", async () => { const { p, v } = await uploaded(); v.status.publishAt = null; await s.to(AT + HOUR); expect(s.went).toEqual([]); expect(p.t()).toMatchObject({ state: "failed", error: "Somebody took the time off in YouTube Studio, so it stays private. Give it a new time here, or put it out there." }); });
    it("put out there, early: the hub finds it and doesn't touch it", async () => { const { p, v } = await uploaded(), now = s.w.clock.now; Object.assign(v.status, { privacyStatus: "public", publishAt: null }); v.publicAt = v.snippet.publishedAt = now + 10 * MIN; await s.to(AT + HOUR); expect(p.t()).toMatchObject({ state: "done", externalId: v.id, doneAt: now + 10 * MIN }); expect(v.status.privacyStatus).toBe("public"); });
    it("other words there: they stay, and so does everything else", async () => { const { p, v } = await uploaded(); v.snippet.title = "Their own title"; v.status.license = "creativeCommon"; v.status.embeddable = false; await s.to(AT - 30 * MIN); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-28", time: "19:00" }); await s.to(AT + 2 * HOUR); once(AT + HOUR)(p, "their words"); expect(mine()[0]).toMatchObject({ snippet: { title: "Their own title" }, status: { license: "creativeCommon", embeddable: false } }); });
  });

  describe("the time has to come off, and YouTube doesn't answer", () => {
    const uploaded = async () => { const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT - HOUR); down(); return p; };
    it("it answers again before the time: nothing goes out, and people know both", async () => { const p = await uploaded(); s.w.as(helper, "post.cancel", { id: p.id }); await s.to(AT - 20 * MIN); expect(s.told().map((e) => e.text)).toEqual([expect.stringMatching(/this should not go out any more, but YouTube still has it set for 18:00 and the hub can't change that \(YouTube doesn't answer\)\. The hub keeps trying\. To be safe, take the time off on YouTube yourself\./)]); expect(JSON.parse(s.told()[0]!.data!).link).toMatch(/^https:\/\/studio\.youtube\.com\/video\//); up(); await s.to(AT + DAY); expect(s.went).toEqual([]); expect(mine()).toEqual([]); expect(s.told().at(-1)!.text).toMatch(/YouTube answered\. It is gone from there, and nothing went out\./); });
    it("it doesn't answer until after the time: it is made private again at the first chance, loudly", async () => { const p = await uploaded(); s.w.as(helper, "post.words", { targetId: p.t().id, words: { caption: "Sam's words." } }); await s.to(AT + 10 * MIN); expect(publicly()).toEqual([[AT, "public", "timer"]]); up(); await s.to(AT + HOUR); expect(mine()[0]!.status.privacyStatus).toBe("private"); expect(s.told().at(-1)!.text).toMatch(/it went public on YouTube by itself at its old time, when it should not any more\. The hub made it private again\./); expect(p.get().state).toBe("draft"); });
    it("the last try is half a minute before", async () => { const p = await uploaded(); s.w.as(helper, "post.cancel", { id: p.id }); await s.to(AT - 31 * SEC); up(); await s.to(AT + HOUR); expect(s.went).toEqual([]); expect(mine()).toEqual([]); });
    it("a new version with its own yes: the old file is taken back even when it went out, and the new one follows", async () => { const p = await uploaded(), old = mine()[0]!.id, ver = s.version(p.v.id, { size: 90_000 }); s.w.as(harry, "post.version", { id: p.id, versionId: ver.id }); await s.to(AT + 10 * MIN); expect(s.went.map((x) => x.videoId)).toEqual([old]); up(); await s.to(AT + HOUR); expect(p.t().state).toBe("done"); const now = mine().filter((v) => v.status.privacyStatus === "public"); expect(now.map((v) => v.sha)).toEqual([shaOf(film(90_000, ver.files[0]!))]); expect(s.google.videos[old]?.status.privacyStatus ?? "gone").not.toBe("public"); expect(s.told().length).toBeGreaterThan(0); });
    it("moved to later: it doesn't stay public at the old time", async () => { const p = await uploaded(); s.w.as(harry, "post.move", { id: p.id, day: "2026-12-28", time: "21:00" }); await s.to(AT + 10 * MIN); expect(publicly().length).toBe(1); up(); await s.to(AT + HOUR); expect(mine()[0]!.status.privacyStatus).toBe("private"); await s.to(AT + 4 * HOUR); expect(publicly()).toEqual([[AT, "public", "timer"], [expect.any(Number), "public", "change"]]); expect(s.went[1]!.at - (AT + 3 * HOUR)).toBeLessThan(MIN); expect(p.t()).toMatchObject({ state: "done" }); });
  });
});

/** Many days in the life of a post, each one different: people change their minds, requests go wrong, YouTube is slow. SWEEP=full does five hundred of them, DAYS=2000 that many, FROM=1000 the ones after the first thousand. */
describe("anything at any moment: never without a yes, never early, never twice", () => {
  const days = FULL ? Number(process.env.DAYS ?? 500) : 36, first = FULL ? Number(process.env.FROM ?? 0) : 0, each = FULL ? 50 : 18; for (let d = first; d < first + days; d += each) it(`days ${d + 1} to ${Math.min(d + each, first + days)}`, async () => {
    const size = PIECE.size; PIECE.size = 262_144; try { for (let seed = d + 1; seed <= Math.min(d + each, first + days); seed++) await life(seed); } finally { PIECE.size = size; }
  }, 300_000);
  async function life(seed: number) {
    let x = seed * 2654435761 % 2 ** 32; const rnd = () => { x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((x ^ (x >>> 13)) >>> 0) / 2 ** 32; }, one = <V>(...l: V[]) => l[Math.floor(rnd() * l.length)]!, upTo = (n: number) => Math.floor(rnd() * n), what: string[] = [`seed ${seed}`], note = () => what.join("\n");
    const a = await begin(); s.how.google = { processing: one(12 * SEC, 12 * SEC, 5 * MIN, 40 * MIN), hides: one(0, 0, MIN), laggy: one(0, 0, MIN, 2 * MIN), noCovers: rnd() < 0.1 };
    // Every third day YouTube denies for up to 14 minutes what is out: "private", "no such video" or "it is broken". Asked once more it says no.
    const denies = seed % 3 === 0, of = <V>(l: V[], n: number) => l[Math.floor(seed / n) % l.length]!; if (denies) Object.assign(s.how.google, { denies: of([2, 5, 9, 14], 3) * MIN, wrong: of([undefined, "gone", "failed"], 12), again: of([undefined, "no", "gone"], 36) });
    // Every fourth day each request takes its time, so YouTube's clock can be quicker than the hub.
    if (seed % 4 === 1) { s.slowly(of([400, 2000, 5000], 4)); what.push("every request is slow"); }
    const p = s.post({ accounts: [a], file: { size: one(90_000, 700_000, 1_300_000) }, options: one<T.PostOptions>({}, {}, { ai: true }, { notify: false }, { playlist: "PLpretendShorts00000001" }) }); what.push(JSON.stringify(s.how.google));
    /** Which time had a yes, from when on. */ const yes: { from: number; at: number | null }[] = [], keep = () => { const q = p.get(); yes.push({ from: s.w.clock.now, at: q.state === "approved" || q.state === "sending" ? q.at : null }); what.push(`${new Date(s.w.clock.now).toISOString()} ${q.state} ${q.at && new Date(q.at).toISOString()}`); }; keep();
    /** When another version was picked last. */ let other = -Infinity;
    const clock = (ms: number) => { const d = new Date(Math.ceil(ms / MIN) * MIN).toISOString(); return { day: d.slice(0, 10), time: d.slice(11, 16) }; };
    for (let i = 0, n = 2 + upTo(6); i < n; i++) {
      const q = p.get(); if (q.state === "done" || q.state === "cancelled") break; const now = s.w.clock.now; if (rnd() < 0.6) { const t = { at: 1 + upTo(9), how: one(...HOWS) }; s.trouble(t); what.push(`trouble ${t.how} ${t.at}`); }
      const until = q.at != null && q.at > now ? now + (rnd() < 0.5 ? upTo(q.at - now + 5 * MIN) : upTo(HOUR)) : now + upTo(HOUR); await s.to(until); const r = p.get(), t = r.targets[0]!; if (r.state === "done") break;
      const act = one("move", "move", "words", "sam", "version", "cover", "cancel", "yes", "yes", "soon"), at = s.w.clock.now, may = (f: () => unknown) => { try { f(); return true; } catch (e) { if (!(e instanceof Oops)) throw e; what.push(`no: ${e.message}`); return false; } }; what.push(act);
      if (act === "move") may(() => s.w.as(harry, "post.move", { id: p.id, ...clock(at + 4 * MIN + upTo(30 * HOUR)) })); else if (act === "soon") may(() => s.w.as(harry, "post.move", { id: p.id, ...clock(at + upTo(4 * MIN)) }));
      else if (act === "words") may(() => s.w.as(harry, "post.words", { targetId: t.id, words: { caption: `Words ${i}.` } })); else if (act === "sam") may(() => s.w.as(helper, "post.words", { targetId: t.id, words: { caption: `Sam ${i}.` } }));
      else if (act === "version") may(() => { const ver = s.version(p.v.id, { size: 80_000 + i }); s.w.as(harry, "post.version", { id: p.id, versionId: ver.id }); p.ver = ver; other = at; }); else if (act === "cover") may(() => { p.cover = s.picture(p.v.id, `cover${i}.jpg`); });
      else if (act === "cancel") may(() => s.w.as(helper, "post.cancel", { id: p.id })); else if (r.state === "draft") may(() => s.w.as(harry, "post.approve", { id: p.id, ...(r.at == null || r.at < at ? clock(at + 5 * MIN + upTo(5 * HOUR)) : {}) })); else if (t.state === "failed") may(() => s.w.as(harry, "post.retry", { targetId: t.id, seen: r.print, ...clock(at + 5 * MIN) }));
      keep();
    }
    await s.to(Math.max(s.w.clock.now, p.get().at ?? 0) + DAY); const q = p.get(), t = p.t(), out = s.went; what.push(`end: ${q.state} ${t.state} ${t.error}`, JSON.stringify(out), ...s.told().map((e) => e.text));
    // Its time came while the hub was taking it off: it is private again, and people hear that. A time had to come off just before it, and YouTube didn't answer: people hear that at once, and also how it ended.
    const heard = s.told().map((e) => e.text), undone = heard.filter((x) => /The hub made it private again\.$/.test(x)), alarm = heard.filter((x) => / still has it set for | this should not have gone out at /.test(x)), told = heard.filter((x) => !alarm.includes(x) && !undone.includes(x) && !/YouTube answered\. .*nothing went out\.$/.test(x)), fine = heard.length - told.length - alarm.length - undone.length;
    expect(fine, note()).toBeLessThanOrEqual(alarm.length); expect(fine + undone.length, note()).toBeGreaterThanOrEqual(alarm.length); if (heard.length > told.length && !denies) expect(what.some((x) => /^trouble|is slow$/.test(x)), note()).toBe(true);
    expect(undone.length, note()).toBeLessThanOrEqual(out.length); expect(out.length - undone.length, note()).toBeLessThanOrEqual(1); let quick = 0; for (const w of out) { const had = [...yes].reverse().find((y) => y.from <= w.at)!; if (had.at != null && w.at >= had.at) continue; quick++; expect(w.by, note()).toBe("timer"); expect(w.at - had.from, note()).toBeLessThan(MIN); }
    // Or the hub died in the minute before it, with the change in its hands: then it stays out, and people hear that it is the way it was before.
    expect(quick, note()).toBeLessThanOrEqual(undone.length + (/It was out already, the way it was before/.test(s.told("post_out").at(-1)?.text ?? "") && what.some((x) => /^trouble dies|is slow$/.test(x)) ? 1 : 0)); const left = out.length > undone.length ? out.at(-1)! : null;
    // Whatever it denied, and whatever people pressed meanwhile: what is out stays, and the hub knows it in the end. Only what was cancelled is made private again. People hear that, and otherwise only that they should look.
    if (denies) {
      const back = q.state === "cancelled", gone = new Set(s.google.deleted.map((d: { id: string }) => d.id)); expect(out.filter((w) => gone.has(w.videoId)).length, note()).toBeLessThanOrEqual(back ? 0 : undone.length); for (const w of out) { if (back) expect(s.google.videos[w.videoId].status.privacyStatus, note()).toBe("private"); } for (const x of told) expect(x, note()).toMatch(/ so look on /);
      // Nobody has to press anything: it also finds it when it reads the channel.
      s.trouble(null); s.w.as(harry, "account.sync", { id: a.id }); await s.to(s.w.clock.now + 5 * MIN, true); if (left && !back) { expect(p.t(), note()).toMatchObject({ state: "done", externalId: left.videoId, error: null, step: null }); expect(s.w.in((c) => c.t.published.first("externalId=?", left.videoId)), note()).toMatchObject({ goneAt: null }); } if (q.state !== "draft" && !back) expect(left, note()).toBeTruthy();
      expect(s.leaks(), note()).toEqual([]); expect(s.google.oops, note()).toEqual([]); return;
    }
    if (q.state === "cancelled") { expect(left, note()).toBe(null); expect(mine().map((v) => v.status.privacyStatus), note()).toEqual(undone.length ? ["private"] : []); } else if (q.state === "draft") { expect(left, note()).toBe(null); for (const v of mine()) expect(v.status, note()).toMatchObject({ privacyStatus: "private", publishAt: null }); }
    else { expect(q.state, note()).toBe("done"); expect(left, note()).toBeTruthy(); expect(mine().length, note()).toBe(1); const v = mine()[0]!; expect(q.versionId, note()).toBe(p.ver.id);
      // The hub died with another version in its hands, and YouTube was quicker: it is out the way it was before, and people hear that.
      if (left!.at >= other && left!.at - other < 3 * MIN && /It was out already, the way it was before/.test(s.told("post_out").at(-1)!.text) && what.some((x) => /^trouble dies|is slow$/.test(x))) return;
      expect(v.sha, note()).toBe(shaOf(s.bucket.kept.get(s.w.in((c) => c.t.files.get(p.ver.files[0]!)!.key))!.bytes)); expect(v.snippet.description, note()).toBe(sentText("youtube", "short", t.words).text); expect(t, note()).toMatchObject({ externalId: v.id, step: null }); if (!s.how.google.noCovers) expect(v.cover?.sha, note()).toBe(p.cover!.sha); }
    expect(told, note()).toEqual([]); expect(s.leaks(), note()).toEqual([]); expect(s.google.oops, note()).toEqual([]);
  }
});

describe("the numbers", () => {
  const posts = () => s.w.db.all<Record<string, any>>("SELECT * FROM published ORDER BY at DESC"), account = () => s.w.in((c) => c.t.accounts.first("platform='youtube'"))!, units = () => s.google.used.units as number; // eslint-disable-line @typescript-eslint/no-explicit-any
  it("the first reading finds what is on the channel already, with its numbers, comments, a year of days and where viewers came from", async () => {
    await begin(); await s.to(s.w.clock.now + 5 * MIN, true); expect(said).toEqual([]); const p = posts(); expect(p.map((x) => x.externalId)).toEqual(["oldvideo000", "oldvideo001", "oldvideo002", "oldvideo003", "oldvideo004", "oldvideo005"]);
    expect(p[0]).toMatchObject({ source: "found", title: "Why Arsenal can't stop scoring from corners", kind: "short", seconds: 41, link: "https://www.youtube.com/shorts/oldvideo000", caption: expect.stringContaining("#football") }); expect(p[3]).toMatchObject({ kind: "long", seconds: 544, link: "https://www.youtube.com/watch?v=oldvideo003" }); for (const x of p) { expect(x.views).toBeGreaterThan(100); expect(x.likes).toBeGreaterThan(0); expect(x.avgPct).toBeGreaterThan(0.4); expect(x.avgPct).toBeLessThan(1); expect(x.minutes).toBeGreaterThan(0); }
    // Compared at the same age, also for videos from long before the hub: 1, 3, 7 and 28 days.
    expect(p[5]).toMatchObject({ v1: expect.any(Number), v3: expect.any(Number), v7: expect.any(Number), v28: expect.any(Number) }); expect(p[5]!.v1).toBeLessThan(p[5]!.v3); expect(p[5]!.v7).toBeLessThan(p[5]!.v28); expect(p[5]!.v28).toBeLessThanOrEqual(p[5]!.views);
    const days = s.w.db.all<{ day: string; followers: number; views: number; minutes: number }>("SELECT * FROM days ORDER BY day"); expect(days.at(-1)).toMatchObject({ day: "2026-12-28", followers: 48_300 }); expect(days.length).toBeGreaterThan(30); expect(days[0]!.followers).toBeLessThan(48_300); expect(days[5]!.views).toBeGreaterThan(0);
    expect(s.w.db.all("SELECT author,text,likes,replied FROM comments ORDER BY at DESC")).toMatchObject([{ text: "Do Spurs next, please", likes: 31 }, { text: "Best explanation of a corner routine I have seen" }, { text: "What app do you use for the drawings?" }, { text: "Still hurts", likes: 480 }]);
    const kinds = s.w.db.all<{ kind: string; n: number }>("SELECT kind, count(*) n FROM details GROUP BY kind ORDER BY kind"); expect(kinds).toEqual(["audience", "countries", "retention", "traffic"].map((kind) => ({ kind, n: 6 }))); expect(account()).toMatchObject({ handle: "@knowitball", syncNote: null, syncedAt: expect.any(Number) });
    expect(s.calls(/GET .*\/youtube\/v3\/videos/).every((l) => l.query.id!.split(",").length > 1)).toBe(true);
  });
  it("after that a reading costs four units", async () => { await begin(); await s.to(s.w.clock.now + 5 * MIN, true); const had = units(), n = s.calls(/analytics/).length; await s.to(s.w.clock.now + 6 * HOUR + 5 * MIN, true); expect(units() - had).toBe(4); expect(s.calls(/analytics/).length).toBe(n); });
  it("three hundred videos: fifty at a time, all of them once a day", async () => {
    await begin(); const g = s.google; await fetch(`${s.P.base}/accounts.google.com/time`); for (let i = 0; i < 300; i++) { const v = structuredClone(s.google.videos.oldvideo000); Object.assign(v, { id: `many${String(i).padStart(7, "0")}`, uploadedAt: v.uploadedAt - (i + 60) * 5 * HOUR, publicAt: v.publicAt - (i + 60) * 5 * HOUR }); v.snippet.publishedAt = v.publicAt; v.snippet.title = `Number ${i}`; s.google.videos[v.id] = v; }
    void g; await s.to(s.w.clock.now + 10 * MIN, true); expect(said).toEqual([]); expect(posts().length).toBe(306); expect(posts().every((p) => p.views > 0)).toBe(true); expect(units()).toBeLessThan(30); expect(s.calls(/GET .*\/youtube\/v3\/videos/).length).toBeLessThan(12); const filled = posts().filter((p) => p.v28 != null).length; expect(filled).toBeGreaterThan(20);
    await s.to(s.w.clock.now + 5 * DAY, true); expect(posts().filter((p) => p.v28 != null).length).toBeGreaterThan(filled + 150);
  });
  it("a video that is deleted there is gone here, one that was only made private isn't, and a wrong answer changes nothing", async () => {
    await begin(); await s.to(s.w.clock.now + 5 * MIN, true); delete s.google.videos.oldvideo004; s.google.videos.oldvideo002.status.privacyStatus = "private"; await s.to(s.w.clock.now + DAY + HOUR, true); expect(posts().filter((p) => p.goneAt).map((p) => p.externalId)).toEqual(["oldvideo004"]);
    s.how.google = { hides: 400 * DAY }; await s.to(s.w.clock.now + 2 * DAY, true); expect(posts().filter((p) => p.goneAt).length).toBe(1);
  });
  it("the numbers of a post the hub made, soon after it went out", async () => { const a = await begin(), p = s.post({ accounts: [a] }); await s.to(AT + 6 * HOUR, true); const x = posts().find((y) => y.targetId === p.t().id)!; expect(x).toMatchObject({ source: "hub", externalId: p.t().externalId, videoId: p.v.id }); expect(x.views).toBeGreaterThan(0); expect(posts().length).toBe(7); });
  it("thumbnail views and click rate: ordered at the first reading, taken in as YouTube makes them, and only shown where they are the whole", async () => {
    await begin(); await s.to(s.w.clock.now + 4 * DAY, true); expect(s.calls(/POST .*youtubereporting[^ ]*\/v1\/jobs/).length).toBe(1);
    const sheets = s.w.db.all<{ publishedId: string; data: string }>("SELECT publishedId,data FROM details WHERE kind='reach'"); expect(sheets.length).toBeGreaterThan(0); const { since } = JSON.parse(sheets[0]!.data) as { since: string };
    for (const p of posts()) { const whole = new Date(p.at - 8 * HOUR).toISOString().slice(0, 10) >= since; if (whole && sheets.some((x) => x.publishedId === p.id)) { expect(p.impressions).toBeGreaterThan(300); expect(p.clickRate).toBeGreaterThan(0.01); expect(p.clickRate).toBeLessThan(0.1); } else expect(p.impressions).toBeNull(); }
    expect(posts().some((p) => p.impressions != null)).toBe(true); expect(account().syncNote).toBe(null);
  });
  it("the title of a video that is out changes on YouTube only for a yes, and goes back", async () => {
    await begin(); await s.to(s.w.clock.now + 5 * MIN, true); const p = posts().find((x) => x.externalId === "oldvideo003")!, was = s.google.videos.oldvideo003.snippet.title as string, tags = s.google.videos.oldvideo003.snippet.tags;
    expect(() => s.w.as({ ...harry, canApprove: false }, "published.change", { id: p.id, title: "No" })).toThrow();
    s.w.as(harry, "published.change", { id: p.id, title: "ChatGPT v Claude (INSANE MATCH)" }); await s.to(s.w.clock.now + MIN, true); expect(s.google.videos.oldvideo003.snippet).toMatchObject({ title: "ChatGPT v Claude (INSANE MATCH)", tags }); expect(posts().find((x) => x.id === p.id)!.title).toBe("ChatGPT v Claude (INSANE MATCH)");
    s.w.as(harry, "published.change", { id: p.id, undo: 1 }); await s.to(s.w.clock.now + MIN, true); expect(s.google.videos.oldvideo003.snippet.title).toBe(was); expect(said).toEqual([]);
  });
  it("statistics that aren't turned on: the views still come in, and the account says what to do", async () => {
    await begin(); s.how.google = { off: ["youtubeanalytics"] }; await s.to(s.w.clock.now + 5 * MIN, true); expect(posts().length).toBe(6); expect(account()).toMatchObject({ state: "ok", syncNote: expect.stringMatching(/"YouTube Analytics API" turned on\. Turn it on in Google Cloud/) }); await s.to(s.w.clock.now + 6 * HOUR + MIN, true); expect(account().syncNote).toMatch(/Analytics/);
    s.how.google = {}; await s.to(s.w.clock.now + DAY, true); expect(account().syncNote).toBe(null); expect(posts()[5]!.minutes).toBeGreaterThan(0);
  });
  it("an app that is still in Testing: the account says when it stops, then it does, with the reason", async () => {
    s = await stage(); s.how.google = { testing: true }; await s.join(google); await s.to(s.w.clock.now + 5 * MIN, true); expect(account().syncNote).toMatch(/^This sign-in ends on Mon 4 Jan, because the hub's Google app is still set to Testing\. Set it to In production/);
    await s.to(s.w.clock.now + 7 * DAY + 7 * HOUR, true); expect(account()).toMatchObject({ state: "lost", stateNote: "Google signed the hub out of KnowItBall after a week, because the hub's Google app is still set to Testing. Set it to In production in Google Cloud, then connect it again." });
  });
  it("the day's limit used up: it says until when, and waits for that", async () => {
    await begin(); s.how.google = { quota: true }; await s.to(s.w.clock.now + 5 * MIN, true); expect(account().syncNote).toBe("The hub has used up what YouTube allows it in one day. It can go on from Tue 29 Dec at 08:00."); const n = s.sent; await s.to(Date.parse("2026-12-29T07:59:00Z"), true); expect(s.sent).toBe(n); s.how.google = {}; await s.to(Date.parse("2026-12-29T08:10:00Z"), true); expect(posts().length).toBe(6);
  });
});
