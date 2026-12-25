import { afterEach, expect, test, vi } from "vitest";
import { afterStop, HANDLERS, nextJobAt, tick } from "./index";
import { CALLS, Engine } from "./engine";
import { harry, world } from "../../tests/world";

afterEach(() => { vi.unstubAllGlobals(); delete HANDLERS["test.calls"]; });
const engine = (w: ReturnType<typeof world>) => new Engine({ HUB_SECRET: "x".repeat(32) } as never, w.db, w.out, () => undefined, {} as never);

test("one run of the clock never makes more than 50 calls to other services, and nothing is left behind", async () => {
  vi.stubGlobal("fetch", async () => new Response("ok")); const w = world(), e = engine(w), most: number[] = []; w.db.run("DELETE FROM jobs"); let done = 0;
  HANDLERS["test.calls"] = async (x) => { for (let i = 0; i < 8; i++) { await x.fetch("https://example.com/"); await new Promise((r) => setTimeout(r, 0)); } done++; };
  w.in((c) => { for (let i = 0; i < 40; i++) c.job("test.calls", String(i)); }); let runs = 0;
  while ((nextJobAt(w.db) ?? Infinity) <= w.clock.now) { runs++; await tick(e); most.push(e.calls); expect(runs).toBeLessThan(20); }
  expect(done).toBe(40); expect(Math.max(...most)).toBeLessThanOrEqual(CALLS); expect(runs).toBeGreaterThan(5);
});
test("a job that makes far too many is stopped before the call that Cloudflare would refuse", async () => {
  let sent = 0; vi.stubGlobal("fetch", async () => { sent++; return new Response("ok"); }); vi.spyOn(console, "warn").mockImplementation(() => undefined); const w = world(), e = engine(w); w.db.run("DELETE FROM jobs");
  HANDLERS["test.calls"] = async (x) => { for (let i = 0; i < 80; i++) await x.fetch("https://example.com/"); }; w.in((c) => c.job("test.calls", "one")); await tick(e); expect(sent).toBe(CALLS); expect(nextJobAt(w.db)).toBeGreaterThan(w.clock.now);
});
test("the clock knows its next job without reading them all", () => {
  const w = world(); w.db.run("DELETE FROM jobs"); expect(nextJobAt(w.db)).toBe(null); w.in((c) => { c.job("daily", "b", w.clock.now + 5000); c.job("daily", "a", w.clock.now + 9000); }); expect(nextJobAt(w.db)).toBe(w.clock.now + 5000);
  w.db.run("UPDATE jobs SET busyUntil=? WHERE key='b'", w.clock.now + 60_000); expect(nextJobAt(w.db)).toBe(w.clock.now + 9000); w.db.run("DELETE FROM jobs WHERE key='a'"); expect(nextJobAt(w.db)).toBe(w.clock.now + 60_000);
});
test("a job that is asked for again while it runs is done again, also when that was in the very same millisecond", async () => {
  for (const how of ["again", "dropped, and then again"]) {
    const w = world(), e = engine(w); w.db.run("DELETE FROM jobs"); let ran = 0;
    HANDLERS["test.calls"] = async () => { if (!ran++) w.in((c) => { if (how !== "again") c.dropJob("test.calls", "one"); c.job("test.calls", "one"); }); };
    w.in((c) => c.job("test.calls", "one")); await tick(e); w.clock.now += 10; await tick(e); expect(ran).toBe(2); expect(nextJobAt(w.db)).toBe(null);
  }
});
test("work that stops the whole profile is left alone after a few tries: the nightly copy for six hours, anything else for good", async () => {
  const was = { daily: HANDLERS.daily!, "test.calls": HANDLERS["test.calls"]! }, w = world(), e = engine(w), ran = { daily: 0, "test.calls": 0 }; w.db.run("DELETE FROM jobs"); w.in((c) => { c.job("daily", "night"); c.job("test.calls", "one"); });
  // It runs, the object dies in the middle, and starts again.
  try { for (const k of ["daily", "test.calls"] as const) HANDLERS[k] = () => { ran[k]++; return new Promise<void>(() => undefined); };
    for (let i = 0; i < 40; i++) { void tick(e); await new Promise((r) => setTimeout(r, 0)); afterStop(w.db, w.clock.now); w.clock.now += 60_000; }
    expect(ran).toEqual({ daily: 6, "test.calls": 6 }); expect(w.jobs().map((j) => j.kind)).toEqual(["daily"]); w.clock.now += 6 * 3_600_000; void tick(e); await new Promise((r) => setTimeout(r, 0)); expect(ran.daily).toBe(7);
  } finally { Object.assign(HANDLERS, was); }
});
test("a reading of numbers wakes no open page, unless somebody pressed the button and is waiting", async () => {
  const w = world(), g = w.as(harry, "group.save", { name: "Main" }), a = w.as(harry, "account.add", { groupId: g.id, platform: "practice", name: "Practice" }), told: string[] = [], e = new Engine({} as never, w.db, w.out, (r) => void told.push(...r.changed), {} as never);
  const read = async (asked: boolean) => { told.length = 0; await HANDLERS["account.sync"]!(e, { id: "one", kind: "account.sync", key: a.id, runAt: w.clock.now, tries: 0, data: asked ? { asked } : null }); return [...new Set(told)].sort(); };
  expect(await read(false)).toEqual(["numbers"]); expect(await read(true)).toEqual(["accounts", "numbers", "results"]);
});
