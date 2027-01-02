import { describe, expect, it } from "vitest";
import { inHand, standing } from "../web/src/screens/office/facts";
import type { VideoCard } from "../shared/types";

const card = (o: Partial<VideoCard>): VideoCard => ({ id: "v", kind: "long", num: 1, who: "me", stage: "making", planDate: null, nextPostAt: null, postState: null, latest: null, approved: null, working: null, archivedAt: null, outAt: null, stageAt: 0, out: 0, ...o }) as VideoCard;
const got = (l: VideoCard[]) => inHand(l, ["long"], "me", "2027-01-02", () => "2027-01-03").map((v) => v.id);

describe("what an agent has in hand", () => {
  it("shows what is worked on now and what is due close by, worked-on first", () => {
    expect(got([card({ id: "near", planDate: "2027-01-03" }), card({ id: "now", planDate: "2027-03-01", working: { text: "Cutting", by: "me", via: "claude" as never, label: null, at: 0 } })])).toEqual(["now", "near"]);
  });
  it("leaves out old ideas, far days, gone days, other people's, other kinds and what is put away", () => {
    expect(got([
      card({ id: "idea", stage: "idea", planDate: "2027-01-03" }), card({ id: "far", planDate: "2027-02-01" }), card({ id: "old", planDate: "2026-12-01" }), card({ id: "none" }),
      card({ id: "theirs", who: "them", planDate: "2027-01-03" }), card({ id: "short", kind: "short", planDate: "2027-01-03" }), card({ id: "away", planDate: "2027-01-03", archivedAt: 1 }),
    ])).toEqual([]);
  });
  it("says where a video stands", () => {
    expect(standing(card({}))).toBe("Being made, no cut yet");
    expect(standing(card({ latest: { id: "x", n: 3, at: 0, by: "me", approved: false, seconds: null, notes: 0 } }))).toBe("Version 3 waits for a yes");
  });
});
