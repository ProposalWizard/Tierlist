import { describe, expect, it } from "vitest";
// @ts-expect-error a plain script, without types
import { dayOf, readComments, secondsOf, sortOut } from "../scripts/frameio.mjs";

const now = new Date("2026-12-25T09:00:00Z");
const videos = [
  { id: "vaaaaaaaaa", num: 23, kind: "short", title: "Championship Promoted" }, { id: "vbbbbbbbbb", num: 69, kind: "short", title: "Where Are They Now: Man United 2017" }, { id: "vccccccccc", num: 77, kind: "short", title: "Why Goalkeepers Wear Gloves" },
  { id: "vddddddddd", num: 8, kind: "long", title: "The Slip, Part 2" }, { id: "veeeeeeeee", num: 13, kind: "long", title: "Why Is Bellingham Always On The Floor?" },
];
const f = (name: string, size: number, at = "2026-12-14T10:00:00Z", type = /\.(png|jpe?g)$/.test(name) ? "image/png" : "video/mp4") => ({ id: `${name}-${size}`, name, size, type, at });
const one = (path: string[], x: ReturnType<typeof f>) => ({ path, name: x.name, versions: [x] });

describe("copying from Frame.io", () => {
  it("reads the day out of a folder's name", () => {
    expect(dayOf(["Upload Schedule", "Monday 14th December 2026", "Short Form"], now)).toBe("2026-12-14");
    expect(dayOf(["YouTube Long Form", "Upload Schedule", "2026 W53 (Mon 28 Dec – Sun 3 Jan)", "Mon 28 Dec", "Long form"], now)).toBe("2026-12-28");
    expect(dayOf(["Upload Schedule", "Fri 1 Jan"], now)).toBe("2027-01-01"); expect(dayOf(["Upload Schedule", "2026-12-12"], now)).toBe("2026-12-12"); expect(dayOf(["Short Form", "Bank", "Last To Win"], now)).toBeNull(); expect(dayOf(["Monday Night Football"], now)).toBeNull();
  });
  it("tells words for the upload from feedback", () => {
    const r = readComments([{ text: "CAPTION: Who wins? #football" }, { text: "TITLE: The Slip" }, { text: "COVER (attached)" }, { text: "Make the logo smaller", at: 7.4 }, { text: "Old one", done: true }, { text: "UPLOAD COPY\nTitle A" }]);
    expect(r.words).toEqual({ caption: "Who wins? #football", title: "The Slip", copy: "UPLOAD COPY\nTitle A" }); expect(r.notes).toEqual([{ text: "Make the logo smaller", at: 7.4, for: null }]); expect(r.cover).toBe(true);
  });
  it("reads a moment in either way Frame.io writes it", () => { expect(secondsOf("00:00:07:15", 30)).toBe(7.5); expect(secondsOf(90, 30)).toBe(3); expect(secondsOf("00:01:02")).toBe(62); expect(secondsOf(null)).toBeNull(); });
  it("puts every file with its video, and a scheduled copy only gives the day", () => {
    const { jobs, left } = sortOut([
      one(["Upload Schedule", "Monday 14th December 2026", "Short Form"], f("023 - Championship Promoted - Short - v2.mp4", 200)),
      { path: ["Short Form", "Bank", "Last To Win"], name: "stack", versions: [f("023 - Championship Promoted - Short - v2.mp4", 200, "2026-12-13T00:00:00Z"), f("023 - Championship Promoted - Short - v1.mp4", 100, "2026-12-14T00:00:00Z")] },
      one(["Short Form", "Bank", "Last To Win"], f("023 - Championship Promoted - COVER.png", 9)),
      one(["Short Form", "Archive", "Where Are They Now"], f("069 - Man United 2017 - Short - v3.mp4", 300)), one(["Short Form", "Bank", "Not used"], f("020 - Old one - Short - v1.mp4", 5)), one(["Short Form"], f("notes.pdf", 5, "", "application/pdf")),
    ], videos, now), a = jobs.find((j: { video: { num: number } }) => j.video.num === 23), b = jobs.find((j: { video: { num: number } }) => j.video.num === 69);
    expect(a.versions.map((v: { size: number }) => v.size)).toEqual([100, 200]); expect(a.day).toBe("2026-12-14"); expect(a.posted).toBe(false); expect(a.covers).toHaveLength(1); expect(b.posted).toBe(true); expect(left.map((l: { why: string }) => l.why)).toEqual(["set aside on Frame.io", "not a video or a picture"]);
  });
  it("trusts the title when an old series number says another video", () => {
    const { jobs } = sortOut([one(["Short Form", "Bank", "3D Shorts"], f("023 - Why Goalkeepers Wear Gloves - Short - v1 - 9x16.mp4", 70))], videos, now); expect(jobs[0].video.id).toBe("vccccccccc");
  });
  it("a thumbnail goes to the long video whose folder it is in", () => {
    const { jobs } = sortOut([one(["YouTube Long Form", "Yet to upload", "008 The Slip, Part 2", "Thumbnails", "Recommended"], f("option-3.png", 4)), one(["YouTube Long Form", "Yet to upload", "008 The Slip, Part 2", "Long"], f("008 - The Slip, Part 2 - Long - v7.mp4", 900))], videos, now);
    expect(jobs).toHaveLength(1); expect(jobs[0].video.id).toBe("vddddddddd"); expect(jobs[0].covers).toHaveLength(1); expect(jobs[0].versions).toHaveLength(1);
  });
  it("a static with no number becomes a static of its own, with its day", () => {
    const { jobs } = sortOut([one(["Upload Schedule", "Saturday 12th December 2026", "Statics", "Slot 1 - Morning"], f("12:58 - City v Chelsea poll - POSTED.png", 33))], videos, now); expect(jobs[0].video).toMatchObject({ fresh: true, kind: "static", title: "City v Chelsea poll" }); expect(jobs[0].day).toBe("2026-12-12"); expect(jobs[0].posted).toBe(true);
  });
});
describe("when the name and the number say different videos", () => {
  const files = [one(["Short Form"], f("023 - Red Card Rules - Short - v1.mp4", 1)), one(["YouTube Long Form"], f("013 - The Old Name - Long - v1.mp4", 2))];
  it("copies nothing on a guess, and says what it might be", () => { const { jobs, unsure } = sortOut(files, videos, now); expect(jobs).toEqual([]); expect(unsure.map((u: { guess: string }) => u.guess)).toEqual(["023 Championship Promoted", "013 Why Is Bellingham Always On The Floor?"]); });
  it("a person's word settles it", () => { const { jobs, unsure } = sortOut(files, videos, now, [{ part: "red card" }, { part: "old name", kind: "long", num: 13 }]); expect(unsure).toEqual([]); expect(jobs.map((j: { video: { title: string; fresh?: boolean } }) => [j.video.title, !!j.video.fresh])).toEqual([["Red Card Rules", true], ["Why Is Bellingham Always On The Floor?", false]]); });
});
describe("two new videos with one old number", () => {
  it("stay two videos", () => {
    const { jobs } = sortOut([one(["Short Form"], f("023 - Red Card Rules - Short - v1.mp4", 1)), one(["Short Form"], f("023 - Who Invented The Offside Trap - Short - v1.mp4", 2)), one(["Short Form"], f("023 - Red Card Rules - Short - v2.mp4", 3))], [], now);
    expect(jobs.map((j: { video: { title: string }; versions: unknown[] }) => [j.video.title, j.versions.length])).toEqual([["Red Card Rules", 2], ["Who Invented The Offside Trap", 1]]);
  });
  it("and so do two whose titles differ in one word", () => {
    const { jobs } = sortOut([one(["Short Form"], f("032 - La Liga Winner - v1.mp4", 1)), one(["Short Form"], f("015 - La Liga Relegation - v1.mp4", 2)), one(["Short Form"], f("032 - La Liga Winner - v2.mp4", 3))], [], now);
    expect(jobs.map((j: { video: { title: string }; versions: unknown[] }) => [j.video.title, j.versions.length])).toEqual([["La Liga Winner", 2], ["La Liga Relegation", 1]]);
  });
});
