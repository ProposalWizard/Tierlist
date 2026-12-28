import { describe, expect, test } from "vitest";
import { Answers, migrate } from "../worker/core/areas";
import type { Db } from "../worker/core/db";
import { HUB, type Actor, type Outside } from "../worker/core/kit";
import { ALLOWED } from "../worker/core/meter";
import { claude, harry, memoryDb, mikey, START, viewer } from "./world";

const people = [harry, mikey, viewer].map((p) => ({ id: p.personId, name: p.name, colour: "#1f7a4a", role: p.role, canApprove: p.canApprove }));
function counted(o: Partial<Outside> = {}) {
  const inner = memoryDb(), n = { reads: 0 }, clock = { now: START }, db: Db = { ...inner, all: (sql, ...a) => { n.reads++; return inner.all(sql, ...a); } }; migrate(db);
  const answers = new Answers(db, { now: () => clock.now, site: "https://hub.test", link: (f) => `https://hub.test/m/${f.key}`, ...o });
  answers.run(HUB, "people.set", { space: { id: "sp1", handle: "knowitball", name: "Knowitball", colour: "#14432a", tz: "Europe/London" }, people }); answers.run(harry, "video.create", { kind: "short", title: "The slip" });
  const ask = (who: Actor, name: string, args: unknown = {}) => { const at = n.reads, r = answers.run(who, name, args).result; return { r, read: n.reads - at }; };
  return { ask, clock, answers };
}

describe("answers are kept until something changes", () => {
  test("three screens asking the same thing read the database once", () => {
    const { ask } = counted(), a = ask(harry, "videos.list"), b = ask(mikey, "videos.list"), c = ask(claude, "videos.list");
    expect(a.read).toBeGreaterThan(0); expect([b.read, c.read]).toEqual([0, 0]); expect(b.r).toEqual(a.r); expect(ask(harry, "videos.list", { kind: "long" }).read).toBeGreaterThan(0);
  });
  test("any change at all is seen straight away", () => {
    const { ask } = counted(); const v = (ask(harry, "videos.list").r as { id: string; title: string }[])[0]!; ask(mikey, "video.update", { id: v.id, title: "The slip, part 2" });
    const after = ask(harry, "videos.list"); expect(after.read).toBeGreaterThan(0); expect((after.r as { title: string }[])[0]!.title).toBe("The slip, part 2");
  });
  test("a change that is refused leaves the answers alone, and they run out after a minute", () => {
    const { ask, clock } = counted(); ask(harry, "today"); expect(() => ask(viewer, "video.create", { kind: "short", title: "No" })).toThrow(/look and leave notes/);
    expect(ask(harry, "today").read).toBe(0); clock.now += 61_000; expect(ask(harry, "today").read).toBeGreaterThan(0);
  });
  test("a key that may not look gets nothing, even when the answer is ready", () => {
    const { ask } = counted(); ask(harry, "videos.list"); const button: Actor = { ...harry, via: "browser", label: "Chrome", canApprove: false, only: ["swipe.save"] }; expect(() => ask(button, "videos.list")).toThrow(/isn't allowed/);
  });
  test("a bot stuck in a loop can't use up the day: near the end of the free allowance only people and the hub itself go on", () => {
    const m = { day: "2026-12-28", read: 0, wrote: ALLOWED.wrote * 0.84, days: [] }, { ask } = counted({ meter: () => m }), bot: Actor = { ...claude, via: "bot", label: "Numbers bot" }; ask(bot, "video.create", { kind: "short", title: "Still room" }); m.wrote = ALLOWED.wrote * 0.86;
    for (const who of [bot, claude]) for (const [name, args] of [["video.create", { kind: "short", title: "No room" }], ["videos.list", {}]] as const) expect(() => ask(who, name, args)).toThrow("after midnight UTC"); expect((ask(harry, "videos.list").r as unknown[]).length).toBe(2); ask(harry, "video.create", { kind: "short", title: "A person" }); ask(HUB, "basics");
    m.wrote = 0; m.read = ALLOWED.read; expect(() => ask(bot, "videos.list")).toThrow("after midnight UTC"); const paid = counted({ meter: () => m, paid: true }); paid.ask(bot, "videos.list");
  });
  test("it never grows without end", () => {
    const { ask, answers } = counted(); for (let i = 0; i < 80; i++) ask(harry, "videos.list", { q: `word ${i}` }); expect((answers as unknown as { kept: Map<string, unknown> }).kept.size).toBeLessThanOrEqual(24);
  });
});
