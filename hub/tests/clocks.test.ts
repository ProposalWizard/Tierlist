/**
 * Clocks: summer time that starts and ends, midnight, New Year, 29 February, a post for a minute from now, one for the past, how long before its time each
 * platform is started, and an alarm that goes off early, twice, hours late or not at all. The right moments are written out by hand, in UTC.
 */
import { afterEach, describe, expect, test } from "vitest";
import { MIN, SEC, seen, Site, world, type World } from "./posting/site";
import { HOUR, over, scene, wrong } from "./posting/scene";
import type * as T from "../shared/types";
import { harry, helper, mikey } from "./world";

let w: World | null = null; afterEach(() => { w?.end(); w = null; over(); });
const utc = (s: string) => Date.parse(`${s}Z`), show = (ms: number | null | undefined) => (ms == null ? "never" : new Date(ms).toISOString().slice(0, 16));
type Place = "instagram" | "youtube" | "tiktok" | "practice" | "facebook_profile";
/** A profile that has these accounts, and one video that is ready. */
async function profile(now: string, places: Place[], tz = "Europe/London", slow?: number) {
  w?.end(); w = world(utc(now), slow == null ? {} : { slow: () => slow }); const s = new Site(w, "one", [harry, mikey, helper]); s.tz = tz; await s.open(); const accounts: T.Account[] = []; for (const p of places) accounts.push(await s.join(harry, p, p)); s.rows("DELETE FROM jobs WHERE kind='account.sync'");
  const v = await s.must(harry, "video.create", { kind: "short", title: "One" }); await s.upload(harry, v.id); const on = accounts.map((a) => ({ accountId: a.id }));
  return { w, s, v, on, accounts, get: (id: string) => s.must(harry, "post.get", { id }), send: async (when: object) => { const p = await s.must(harry, "post.send", { videoId: v.id, accounts: on, ...when }); w!.judge.says(seen(p)); return p; } };
}

describe("a day and a time become the right moment, and it goes out then", () => {
  // What: when it is planned (UTC), the day and the time on the screen, and the moment it has to be public (UTC).
  const CASES: [string, string, string, string, string, string?][] = [
    ["the night the clocks go forward: there is no 01:30, so an hour later", "2027-03-27T20:00", "2027-03-28", "01:30", "2027-03-28T01:30"], ["the night the clocks go back: 01:30 comes twice, it is the second", "2027-10-30T20:00", "2027-10-31", "01:30", "2027-10-31T01:30"],
    ["that same night, after 01:30 has been once", "2027-10-31T00:45", "2027-10-31", "01:30", "2027-10-31T01:30"], ["planned in winter time for a day in summer time", "2027-03-20T12:00", "2027-03-29", "18:00", "2027-03-29T17:00"],
    ["planned in summer time for a day in winter time", "2027-10-25T12:00", "2027-11-01", "18:00", "2027-11-01T18:00"], ["the evening before the clocks go forward", "2027-03-27T12:00", "2027-03-27", "23:59", "2027-03-27T23:59"], ["just after they went forward", "2027-03-27T20:00", "2027-03-28", "02:00", "2027-03-28T01:00"],
    ["midnight in winter", "2026-12-28T20:00", "2026-12-29", "00:00", "2026-12-29T00:00"], ["midnight in summer", "2027-06-30T18:00", "2027-07-01", "00:00", "2027-06-30T23:00"], ["the last minute of the year", "2026-12-31T20:00", "2026-12-31", "23:59", "2026-12-31T23:59"], ["the first minute of the year", "2026-12-31T20:00", "2027-01-01", "00:00", "2027-01-01T00:00"],
    ["29 February", "2028-02-28T20:00", "2028-02-29", "18:00", "2028-02-29T18:00"], ["1 March after 29 February", "2028-02-28T20:00", "2028-03-01", "00:30", "2028-03-01T00:30"],
    ["New York, the night the clocks go forward: there is no 02:30", "2027-03-13T20:00", "2027-03-14", "02:30", "2027-03-14T07:30", "America/New_York"], ["New York, midnight", "2027-01-05T20:00", "2027-01-06", "00:00", "2027-01-06T05:00", "America/New_York"], ["Kolkata, half an hour off", "2027-01-05T06:00", "2027-01-05", "18:00", "2027-01-05T12:30", "Asia/Kolkata"],
  ];
  for (const [what, now, day, time, out, tz] of CASES) test(what, async () => {
    const x = await profile(now, ["instagram", "youtube", "tiktok"], tz), p = await x.send({ day, time }); expect(show(p.at)).toBe(out);
    await x.w.time.to(utc(out) + 5 * MIN); expect((await x.get(p.id)).state).toBe("done"); expect(x.w.judge.wrong).toEqual([]); expect(x.w.judge.live).toHaveLength(3); for (const l of x.w.judge.live) { expect(l.at).toBeGreaterThanOrEqual(utc(out)); expect(l.at - utc(out)).toBeLessThan(MIN); }
  });
  test("a day that doesn't exist is refused", async () => { const x = await profile("2027-02-01T10:00", ["instagram"]); expect((await x.s.ask(harry, "post.send", { videoId: x.v.id, accounts: x.on, day: "2027-02-29", time: "18:00" })).ok).toBe(false); });
  test("moved by a day over the change of the clocks, it keeps its time on the clock", async () => { const x = await profile("2027-03-26T12:00", ["instagram"]), p = await x.send({ day: "2027-03-27", time: "18:00" }), q = await x.s.must(harry, "post.move", { id: p.id, day: "2027-03-28", time: "18:00" }); expect([show(p.at), show(q.at)]).toEqual(["2027-03-27T18:00", "2027-03-28T17:00"]); });
});

describe("close to now", () => {
  const ALL: Place[] = ["instagram", "youtube", "tiktok", "practice"];
  test("a minute from now, on every platform", async () => { const x = await profile("2026-12-28T10:00", ALL), at = x.w.time.now + MIN, p = await x.send({ at }); await x.w.time.on(2 * MIN); expect((await x.get(p.id)).targets.map((t) => t.state)).toEqual(ALL.map(() => "done")); expect(x.w.judge.wrong).toEqual([]); for (const l of x.w.judge.live) expect(Math.abs(l.at - at - 10 * SEC)).toBeLessThanOrEqual(10 * SEC); });
  test("right now", async () => { const x = await profile("2026-12-28T10:00", ALL), p = await x.send({ now: true }); await x.w.time.on(MIN); expect((await x.get(p.id)).state).toBe("done"); expect(x.w.judge.wrong).toEqual([]); });
  test("a minute from now, and the platform needs six minutes for the file: late, but it goes out once", async () => { const x = await profile("2026-12-28T10:00", ["instagram", "youtube", "tiktok"], undefined, 6 * MIN), p = await x.send({ at: x.w.time.now + MIN }); await x.w.time.on(8 * MIN); expect((await x.get(p.id)).state).toBe("done"); expect(x.w.judge.wrong).toEqual([]); expect(x.w.judge.live).toHaveLength(3); });
  test("in the past it is refused, also by a second, and nothing is made", async () => {
    const x = await profile("2026-12-28T10:00", ["instagram"]); for (const ago of [SEC, 30 * SEC, 2 * MIN, HOUR, 300 * 24 * HOUR]) { const r = await x.s.ask(harry, "post.send", { videoId: x.v.id, accounts: x.on, at: x.w.time.now - ago }); expect(r.ok ? "" : r.message).toMatch(/time has (already )?gone by/); }
    expect(x.s.rows("SELECT 1 FROM posts")).toEqual([]); await x.w.time.on(HOUR); expect(x.w.judge.boxes.size).toBe(0);
  });
  test("a draft whose time went by needs a new time, and says once that it was missed", async () => {
    const x = await profile("2026-12-28T10:00", ["instagram"]), p = await x.s.must(helper, "post.prepare", { videoId: x.v.id, accounts: x.on, at: x.w.time.now + HOUR }); await x.w.time.on(5 * HOUR); expect(x.s.rows("SELECT text FROM events WHERE kind='post_missed'")).toHaveLength(1);
    expect((await x.s.ask(harry, "post.approve", { id: p.id })).ok).toBe(false); expect(x.w.judge.live).toEqual([]); const q = await x.s.must(harry, "post.approve", { id: p.id, now: true }); x.w.judge.says(seen(q)); await x.w.time.on(MIN); expect((await x.get(p.id)).state).toBe("done"); expect(x.w.judge.wrong).toEqual([]);
  });
});

describe("how long before its time each platform is started", () => {
  const first = (x: Awaited<ReturnType<typeof profile>>, what: string) => { const line = x.w.log.find((l) => l.includes(` ${what} `)); return line ? Date.parse(`2026-${line.slice(0, 14)}Z`) : null; };
  for (const [place, what, lead] of [["instagram", "make", 40 * MIN], ["youtube", "make", 3 * HOUR], ["tiktok", "send", 0]] as const) test(`${place}: ${lead / MIN} minutes`, async () => {
    const x = await profile("2026-12-28T10:00", [place]), at = x.w.time.now + 6 * HOUR; await x.send({ at }); await x.w.time.to(at - Math.max(lead, 10 * MIN) - MIN); expect(first(x, what)).toBeNull(); await x.w.time.to(at + MIN); expect(first(x, what)).toBe(at - lead); expect(x.w.judge.wrong).toEqual([]); expect(x.w.judge.live).toHaveLength(1);
  });
  test("less than that is left: it starts at once and is still in time", async () => { const x = await profile("2026-12-28T10:00", ["youtube", "instagram"]), at = x.w.time.now + 20 * MIN; await x.send({ at }); await x.w.time.on(MIN); expect(x.w.judge.boxes.size).toBe(2); await x.w.time.to(at + MIN); expect(x.w.judge.live.map((l) => l.at - at < 30 * SEC)).toEqual([true, true]); expect(x.w.judge.wrong).toEqual([]); });
});

describe("the alarm", () => {
  test("goes off early, again and again: nothing goes out before its time", async () => { for (const place of ["instagram", "youtube", "tiktok"] as const) { const x = await scene(place, { in: 50 * MIN }); while (x.w.time.now + 47 * SEC < x.at) { x.s.ring(); await x.w.time.on(47 * SEC); } expect(x.w.judge.live).toEqual([]); await x.w.time.to(x.at + 5 * MIN); expect(wrong(x, "done")).toBeNull(); } });
  test("goes off twice at the very same moment, all the way", async () => { for (const place of ["instagram", "youtube", "tiktok"] as const) { const x = await scene(place); while (x.target().state !== "done" && x.w.time.now < x.at + HOUR) { x.s.ring(); x.s.ring(); if (!(await x.w.time.next(x.at + HOUR))) break; } expect(wrong(x, "done")).toBeNull(); } });
  for (const [late, must] of [[20 * MIN, "done"], [2 * HOUR, "done"], [4 * HOUR, "failed"]] as const) test(`goes off ${late / MIN} minutes late: ${must === "done" ? "it goes out late" : "it doesn't go out any more, and people hear it"}`, async () => {
    for (const place of ["instagram", "youtube", "tiktok"] as const) {
      // The quarter-hour call would come first, so that one is off as well.
      const x = await scene(place, { in: 5 * HOUR }); x.s.quarter = false; const next = x.s.alarm!; expect(next).toBeGreaterThan(x.w.time.now); x.s.alarm = null; await x.w.time.to(x.at + late - 1); expect(x.w.judge.live).toEqual([]); x.s.ring(); await x.w.time.on(HOUR);
      expect(wrong(x, must)).toBeNull(); if (must === "failed") expect(x.target().error).toBe("It was more than 3 hours late, so it was not sent. Pick a new time."); else expect(Math.abs(x.w.judge.live[0]!.at - x.at - late)).toBeLessThan(MIN);
    }
  });
  test("the next step itself is lost: the quarter-hour call puts it back, and only for what has a yes", async () => {
    for (const place of ["instagram", "youtube", "tiktok"] as const) { const x = await scene(place, { in: 5 * HOUR }); x.s.rows("DELETE FROM jobs WHERE kind='post.step'"); await x.w.time.to(x.at + 16 * MIN); expect(wrong(x, "done")).toBeNull(); }
    for (const words of [true, false]) { const x = await scene("instagram", { in: 50 * MIN }); if (words) await x.s.must(helper, "post.words", { targetId: x.id, words: { caption: "Other words" } }); else await x.s.must(mikey, "post.cancel", { id: x.p.id }); await x.w.time.to(x.at + HOUR); expect(x.s.rows("SELECT id FROM jobs WHERE kind='post.step'")).toEqual([]); expect(x.w.judge.live).toEqual([]); expect(x.w.judge.wrong).toEqual([]); }
  });
  test("is lost altogether: the quarter-hour call finds the work", async () => { for (const place of ["instagram", "youtube", "tiktok"] as const) { const x = await scene(place, { in: 5 * HOUR }); x.s.alarm = null; await x.w.time.to(x.at + 16 * MIN); expect(wrong(x, "done")).toBeNull(); } });
});
