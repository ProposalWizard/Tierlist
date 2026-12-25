import { afterEach, expect, test, vi } from "vitest";
import { afterStop, HANDLERS, nextJobAt, tick } from "./index";
import { CALLS, Engine } from "./engine";
import { harry, world } from "../../tests/world";

afterEach(() => { vi.unstubAllGlobals(); delete HANDLERS["test.calls"]; delete HANDLERS["test.slow"]; });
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
/* A job that ends when the test says so. */
const soon = (ms = 0) => new Promise<void>((ok) => { setTimeout(ok, ms); }), open = (l: (() => void)[]) => { HANDLERS["test.slow"] = () => new Promise<void>((ok) => { l.push(ok); }); };
test("a run that may start nothing more doesn't wait for something slow: that goes on beside the next run, and is never started twice", async () => {
  vi.stubGlobal("fetch", async () => new Response("ok")); const w = world(), e = engine(w), slow: (() => void)[] = []; w.db.run("DELETE FROM jobs"); let done = 0; open(slow);
  HANDLERS["test.calls"] = async (x) => { for (let i = 0; i < 8; i++) await x.fetch("https://example.com/"); w.clock.now += 3000; done++; };
  w.in((c) => { c.job("test.slow", "one", w.clock.now - 1); for (let i = 0; i < 12; i++) c.job("test.calls", String(i)); });
  await tick(e); expect(done).toBeLessThan(12); expect(e.running.size).toBe(1); expect(nextJobAt(w.db)).toBeLessThanOrEqual(w.clock.now);
  // Nobody counts on something that has been going for longer than any call may take: only Cloudflare can end that, together with the run. Until then it isn't started again either, also when its mark in the list is over.
  w.clock.now += 13 * 60_000; let back = false; const run = tick(e).then(() => { back = true; }); await soon(100); expect(back).toBe(false); expect(done).toBeLessThan(12); expect(slow).toHaveLength(1);
  slow[0]!(); await run; while ((nextJobAt(w.db) ?? Infinity) <= w.clock.now) await tick(e); expect(done).toBe(12); expect(slow).toHaveLength(1); expect(e.running.size).toBe(0); expect(nextJobAt(w.db)).toBe(null);
});
test("work that isn't a post never takes the last free place, so a post whose time comes goes out", async () => {
  const w = world(), e = engine(w), slow: (() => void)[] = []; w.db.run("DELETE FROM jobs"); open(slow); w.in((c) => { for (let i = 0; i < 6; i++) c.job("test.slow", String(i)); c.job("post.step", "a target that is gone", w.clock.now + 50); });
  const steps = () => w.jobs().filter((j) => j.kind === "post.step").length, run = tick(e); await soon(); expect(slow).toHaveLength(3); expect(steps()).toBe(1); w.clock.now += 60; await soon(150); expect(steps()).toBe(0); while (slow.length) { slow.shift()!(); await soon(); } await run; expect(nextJobAt(w.db)).toBe(null);
});
test("work that stops the whole profile is left alone after a few tries: the nightly copy for six hours, anything else for good", async () => {
  const was = { daily: HANDLERS.daily!, "test.calls": HANDLERS["test.calls"]! }, w = world(), ran = { daily: 0, "test.calls": 0 }; w.db.run("DELETE FROM jobs"); w.in((c) => { c.job("daily", "night"); c.job("test.calls", "one"); });
  // It runs, the object dies in the middle, and starts again.
  try { for (const k of ["daily", "test.calls"] as const) HANDLERS[k] = () => { ran[k]++; return new Promise<void>(() => undefined); };
    for (let i = 0; i < 40; i++) { void tick(engine(w)); await new Promise((r) => setTimeout(r, 0)); afterStop(w.db, w.clock.now); w.clock.now += 60_000; }
    expect(ran).toEqual({ daily: 6, "test.calls": 6 }); expect(w.jobs().map((j) => j.kind)).toEqual(["daily"]); w.clock.now += 6 * 3_600_000; void tick(engine(w)); await new Promise((r) => setTimeout(r, 0)); expect(ran.daily).toBe(7);
  } finally { Object.assign(HANDLERS, was); }
});
test("a reading of numbers wakes no open page, unless somebody pressed the button and is waiting", async () => {
  const w = world(), g = w.as(harry, "group.save", { name: "Main" }), a = w.as(harry, "account.add", { groupId: g.id, platform: "practice", name: "Practice" }), told: string[] = [], e = new Engine({} as never, w.db, w.out, (r) => void told.push(...r.changed), {} as never);
  const read = async (asked: boolean) => { told.length = 0; await HANDLERS["account.sync"]!(e, { id: "one", kind: "account.sync", key: a.id, runAt: w.clock.now, tries: 0, data: asked ? { asked } : null }); return [...new Set(told)].sort(); };
  expect(await read(false)).toEqual(["numbers"]); expect(await read(true)).toEqual(["accounts", "numbers", "results"]);
});
