import { describe, expect, it } from "vitest";
import { Book } from "../worker/core/book";
import { ALLOWED, take, turn, usedOf, type Meter } from "../worker/core/meter";
import { harry, memoryDb, world } from "./world";

const meter = (): Meter => ({ day: "", read: 0, wrote: 0, days: [] }), at = (s: string) => Date.parse(s);
describe("the daily allowance", () => {
  it("starts again at midnight UTC and keeps the days before", () => {
    const m = meter(); expect(turn(m, at("2026-12-25T10:00:00Z"))).toBe(true); expect(m.days).toEqual([]); m.read = 900; m.wrote = 4; expect(turn(m, at("2026-12-25T23:59:59Z"))).toBe(false);
    expect(turn(m, at("2026-12-26T00:00:01Z"))).toBe(true); expect(m).toEqual({ day: "2026-12-26", read: 0, wrote: 0, days: [{ day: "2026-12-25", read: 900, wrote: 4 }] });
    for (let i = 0; i < 40; i++) { m.read = i; turn(m, at("2026-12-27T00:00:00Z") + i * 86_400_000); } expect(m.days).toHaveLength(30); expect(m.days[0]!.read).toBe(39);
  });
  it("is one count for the whole hub: every profile adds what it used since last time", () => {
    let now = at("2026-12-25T10:00:00Z"); const book = new Book(memoryDb(), () => now); book.migrate(); const one = { read: 1_500_000, wrote: 900 }, two = { read: 1_000_000, wrote: 60_000 };
    expect(usedOf(book.tally(take(one)))).toBeCloseTo(0.3); expect(one).toEqual({ read: 0, wrote: 0 }); const all = book.tally(take(two)); expect(all).toMatchObject({ day: "2026-12-25", read: 2_500_000, wrote: 60_900 }); expect(usedOf(all)).toBeCloseTo(0.609);
    // The first one was asleep and forgot everything. What it said before still counts, and once.
    expect(book.tally(take({ read: 500, wrote: 0 }))).toMatchObject({ read: 2_500_500, wrote: 60_900 }); expect(book.tally({ read: 0, wrote: 0 })).toMatchObject({ read: 2_500_500, wrote: 60_900 });
    now = at("2026-12-26T00:00:05Z"); expect(book.tally({ read: 40, wrote: 1 })).toEqual({ day: "2026-12-26", read: 40, wrote: 1, days: [{ day: "2026-12-25", read: 2_500_500, wrote: 60_900 }] });
  });
  it("counts whichever runs out first", () => { expect(usedOf({ read: ALLOWED.read / 2, wrote: 10 })).toBe(0.5); expect(usedOf({ read: 10, wrote: ALLOWED.wrote * 0.8 })).toBe(0.8); });
  it("says nothing until most of it is gone, and nothing at all on the paid plan", () => {
    const w = world(), m = meter(); w.out.meter = () => m; m.day = "2026-12-28"; m.read = ALLOWED.read * 0.5; expect(w.as(harry, "today", {}).allowance).toBeNull(); m.read = ALLOWED.read * 0.724; expect(w.as(harry, "today", {}).allowance).toBe(0.72);
    expect(w.as(harry, "usage", {})).toMatchObject({ used: 0.724, most: ALLOWED }); w.out.paid = true; expect(w.as(harry, "today", {}).allowance).toBeNull(); expect(w.as(harry, "usage", {})).toMatchObject({ used: 0, most: null });
  });
});
