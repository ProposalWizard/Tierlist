/** Series: how a series and its groups are read from one word, and what counts as left. */
import { describe, expect, it } from "vitest";
import { countOf, seriesOf, splitSeries } from "../shared/series";
import { firstAsks } from "../worker/core/first";
import type { Stage } from "../shared/lists";

const v = (id: string, series: string | null, stage: Stage = "idea", o: object = {}) => ({ id, kind: "short" as const, series, stage, archivedAt: null, ...o });
describe("series", () => {
  it("reads the group after the first colon with a space", () => {
    expect(splitSeries("The Filter: Win the Prem")).toEqual({ name: "The Filter", group: "Win the Prem" }); expect(splitSeries("3D Shorts")).toEqual({ name: "3D Shorts", group: null });
    expect(splitSeries("Late 90:00")).toEqual({ name: "Late 90:00", group: null }); expect(splitSeries("Filter: ")).toEqual({ name: "Filter:", group: null }); expect(splitSeries("A: B: C")).toEqual({ name: "A", group: "B: C" });
  });
  it("puts groups under one series A to Z, whatever the capitals, and leaves out other formats and what was put away", () => {
    const { list, none } = seriesOf([v("1", "The Filter: Win the Prem", "posted"), v("2", "the filter: La Liga"), v("3", "The Filter"), v("4", "Born as"), v("5", null), v("6", "Born as", "idea", { kind: "long" }), v("7", "Born as", "idea", { archivedAt: 5 })], "short");
    expect(list.map((s) => [s.name, s.videos.length])).toEqual([["Born as", 1], ["The Filter", 3]]); expect(list[1]!.groups.map((g) => g.name)).toEqual(["La Liga", "Win the Prem", null]); expect(none.map((x) => x.id)).toEqual(["5"]);
  });
  it("counts everything that is not out as left", () => { expect(countOf((["idea", "script", "review", "ready", "scheduled", "posted"] as const).map((stage) => ({ stage })))).toEqual({ ideas: 1, works: 3, booked: 1, posted: 1, all: 6, left: 5 }); });
  it("brings its first answers along", () => { expect(firstAsks("/series", new URLSearchParams(), "2026-12-31").map((a) => a.do)).toContain("videos.list"); });
});
