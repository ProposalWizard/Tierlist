import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

/* The live line with a made-up hub at the other end, and a page that can be looked at or not. */
class Line {
  static all: Line[] = []; onopen: (() => void) | null = null; onmessage: ((m: { data: string }) => void) | null = null; onclose: ((e: { code: number; reason: string }) => void) | null = null; onerror: (() => void) | null = null; sent: string[] = []; shut = false;
  constructor(readonly url: string) { Line.all.push(this); }
  send(s: string) { this.sent.push(s); if (s === "ping") this.onmessage?.({ data: "pong" }); }
  close() { this.shut = true; }
  says(...changed: string[]) { this.onmessage?.({ data: JSON.stringify({ changed }) }); }
}
const ears = new Map<string, () => void>(), doc = { visibilityState: "visible", addEventListener: (k: string, f: () => void) => void ears.set(k, f), removeEventListener: (k: string) => void ears.delete(k) };
const START = Date.UTC(2026, 11, 28, 12);
type Hub = typeof import("../web/src/lib/hub"); let hub: Hub, refresh: ReturnType<typeof vi.spyOn>, stop = () => {}, day = "2026-12-28"; const asks: { areas: string[]; before: number; look: boolean }[] = [];
const line = () => Line.all.at(-1)!, look = (on: boolean) => { doc.visibilityState = on ? "visible" : "hidden"; ears.get("visibilitychange")?.(); }, pass = (ms: number) => vi.advanceTimersByTime(ms);
beforeEach(async () => {
  vi.useFakeTimers({ now: START }); doc.visibilityState = "visible"; day = "2026-12-28"; Line.all = []; asks.length = 0;
  vi.stubGlobal("document", doc); vi.stubGlobal("window", { setTimeout: (f: () => void, ms: number) => setTimeout(f, ms), setInterval: (f: () => void, ms: number) => setInterval(f, ms), addEventListener() {}, removeEventListener() {} }); vi.stubGlobal("location", { protocol: "https:", host: "hub.test" }); vi.stubGlobal("WebSocket", Line);
  vi.resetModules(); vi.doMock("../web/src/lib/hub", () => ({ own: { at: 0 }, hear() {}, refreshBook() {}, setLive() {}, refresh: (_: string, areas: string[], before: number, look: boolean) => void asks.push({ areas: [...areas].sort(), before, look }) }));
  const { startLive } = await import("../web/src/lib/live"); hub = await import("../web/src/lib/hub"); stop = startLive("sp1", () => {}, () => day); line().onopen!(); pass(100); asks.length = 0;
});
afterEach(() => { stop(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.doUnmock("../web/src/lib/hub"); });
const said = () => asks.splice(0).map((a) => a.areas);

describe("a page asks no more often than it has to", () => {
  test("nobody looks at it: it gathers what changed, and asks once when somebody looks again", () => {
    look(false); for (let i = 0; i < 40; i++) { line().says(i % 2 ? "videos" : "notes"); pass(60_000); } expect(said()).toEqual([]);
    look(true); expect(said()).toEqual([["notes", "videos"]]); pass(60_000); expect(said()).toEqual([]);
    look(false); pass(600_000); look(true); pass(60_000); expect(said()).toEqual([[]]);
  });
  test("a page that is looked at stays live: the first news at once, a row of news together", () => {
    line().says("posts", "videos"); pass(100); expect(said()).toEqual([["posts", "videos"]]);
    for (let i = 0; i < 20; i++) { line().says(i % 2 ? "posts" : "files"); pass(100); } expect(said()).toEqual([]); pass(1000); expect(said()).toEqual([["files", "posts"]]);
    pass(10_000); expect(said()).toEqual([]); line().says("notes"); pass(100); expect(said()).toEqual([["notes"]]);
  });
  test("what this person did themselves they see at once, and things on a whiteboard never wait", () => {
    for (let i = 0; i < 4; i++) { hub.own.at = Date.now(); line().says("notes"); pass(100); expect(said()).toEqual([["notes"]]); }
    pass(6000); line().says("videos"); pass(100); said(); for (let i = 0; i < 4; i++) { line().says("things"); pass(100); expect(said()).toEqual([["things"]]); }
  });
  test("it says when somebody is really looking: they came back, or changed something themselves", () => {
    const looks = () => asks.splice(0).map((a) => a.look); line().says("videos"); pass(100); expect(looks()).toEqual([false]); look(false); look(true); expect(looks()).toEqual([true]);
    pass(10_000); hub.own.at = Date.now(); line().says("videos"); pass(100); expect(looks()).toEqual([true]); pass(10_000); line().says("videos"); pass(100); expect(looks()).toEqual([false]);
  });
  test("new numbers: once, then every hour, and right away when somebody comes back", () => {
    let n = 0; for (let i = 0; i < 24 * 9; i++) { line().says("numbers"); pass(400_000); n += said().length; } expect(n).toBeGreaterThan(20); expect(n).toBeLessThanOrEqual(25);
    line().says("numbers"); look(false); look(true); expect(said()).toEqual([["numbers"]]);
  });
  test("after the line was down it asks for what it may have missed, once, and not before somebody looks", () => {
    const at = () => asks.splice(0).map((a) => Math.round((Date.now() - a.before) / 1000));
    line().onclose!({ code: 1006, reason: "" }); pass(40_000); expect(Line.all).toHaveLength(2); line().onopen!(); pass(100); expect(at()).toEqual([8]);
    look(false); line().onclose!({ code: 1006, reason: "" }); pass(40_000); line().onopen!(); pass(600_000); expect(asks).toEqual([]); look(true); pass(100); expect(asks).toHaveLength(1);
  });
  test("left open overnight, it turns to the new day by itself", () => {
    pass(3_600_000); expect(asks).toEqual([]); day = "2026-12-29"; pass(30_000); expect(asks).toHaveLength(1); expect(Date.now() - asks[0]!.before).toBeLessThan(30_000); pass(3_600_000); expect(asks).toHaveLength(1);
  });
});

describe("the answers a page already has", () => {
  test("stay good while the live line is open, and only in that profile", async () => {
    vi.doUnmock("../web/src/lib/hub"); vi.resetModules(); const { cache, setLive, refresh: again } = await import("../web/src/lib/hub"), put = (space: string, name: string, ago = 0) => cache.setQueryData([space, name, {}], 1, { updatedAt: Date.now() - ago });
    const o = cache.getDefaultOptions().queries as unknown as { staleTime: (q: unknown) => number; refetchOnWindowFocus: (q: unknown) => boolean }, get = (space: string, name: string) => cache.getQueryCache().find({ queryKey: [space, name, {}] })!;
    put("sp1", "today"); put("sp2", "today"); put("book", "people.list"); expect(o.refetchOnWindowFocus(get("sp1", "today"))).toBe(true); setLive("sp1");
    expect([get("sp1", "today"), get("sp2", "today"), get("book", "people.list")].map((q) => [o.refetchOnWindowFocus(q), o.staleTime(q)])).toEqual([[false, 300_000], [true, 20_000], [true, 20_000]]);
    put("sp1", "videos.list", 60_000); put("sp1", "swipes.list"); again("sp1", ["posts"], Date.now() - 8000); expect(["today", "videos.list", "swipes.list"].map((n) => get("sp1", n).state.isInvalidated)).toEqual([true, true, false]); expect(get("sp2", "today").state.isInvalidated).toBe(false);
  });
  test("a page asks at once for what it is about, and for what it shows in passing when somebody looks, or after an hour", async () => {
    vi.doUnmock("../web/src/lib/hub"); vi.resetModules(); const { cache, refresh: again } = await import("../web/src/lib/hub"), { QueryObserver } = await import("@tanstack/react-query"), asked: string[] = [];
    const open = (name: string) => new QueryObserver(cache, { queryKey: ["sp1", name, {}], queryFn: () => { asked.push(name); return Promise.resolve(1); } }).subscribe(() => {}), now = async () => { await vi.advanceTimersByTimeAsync(10); return asked.splice(0).sort(); };
    const ends = ["notebook.list", "results.data", "video.get"].map(open); await now(); again("sp1", ["videos", "docs"]); expect(await now()).toEqual(["video.get"]); again("sp1", ["pages"]); expect(await now()).toEqual(["notebook.list"]); again("sp1", ["posts"]); expect(await now()).toEqual(["video.get"]);
    again("sp1", [], 0, true); expect(await now()).toEqual(["results.data"]); again("sp1", [], 0, true); expect(await now()).toEqual([]);
    // A page that is opened anew asks as well.
    again("sp1", ["videos"]); expect(await now()).toEqual(["video.get"]); ends[1]!(); ends[1] = open("results.data"); expect(await now()).toEqual(["results.data"]);
    // The first words of a page have changed, but nobody comes to look: an hour later any other news takes it along.
    again("sp1", ["docs"]); await now(); await vi.advanceTimersByTimeAsync(50 * 60_000); again("sp1", ["posts"]); expect(await now()).toEqual(["video.get"]); await vi.advanceTimersByTimeAsync(11 * 60_000); again("sp1", ["posts"]); expect(await now()).toEqual(["notebook.list", "video.get"]);
    for (const f of ends) f();
  });
});
