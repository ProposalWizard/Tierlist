/** The site is updated while people have it open: nobody gets half a page, and an app that stays open for days takes the new version by itself. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Page = (req: Request, env: unknown, url: URL, t: string | null, ctx: { waitUntil: (p: Promise<unknown>) => void }) => Promise<Response>;
const { page } = (await import("../worker/page" as string)) as { page: Page };
describe("a file of another version", () => {
  const asked: string[] = [], env = {
    ASSETS: { fetch: async (r: Request) => (new URL(r.url).pathname === "/assets/index-New1.js" ? new Response("new", { headers: { "content-type": "text/javascript" } }) : new Response("That file is from an older version.", { status: 404, headers: { "cache-control": "no-store" } })) },
    MEDIA: { get: async (k: string) => { asked.push(k); if (k.includes("broken")) throw new Error("storage"); return ["site/assets/index-Old1.js", "site/assets/Plan-Old1.css", "site/assets/inter-latin-wght.var-Ab_1.woff2", "site/assets/page-Old1.html", "backups/x.js"].includes(k) ? { body: "old" } : null; } },
  };
  const open = (path: string, method = "GET") => { const url = new URL(path, "https://hub.test"); return page(new Request(url, { method }), env, url, null, { waitUntil: () => {} }); };
  it("comes out of the storage, as what it is, to be kept for good", async () => {
    for (const [f, type] of [["index-Old1.js", "text/javascript"], ["Plan-Old1.css", "text/css"], ["inter-latin-wght.var-Ab_1.woff2", "font/woff2"]] as const) { const r = await open(`/assets/${f}`); expect(r.status, f).toBe(200); expect(await r.text()).toBe("old"); expect(r.headers.get("content-type")).toContain(type); expect(r.headers.get("cache-control")).toContain("immutable"); expect(r.headers.get("x-content-type-options")).toBe("nosniff"); }
  });
  it("is only looked for when this version doesn't have it", async () => { asked.length = 0; expect(await (await open("/assets/index-New1.js")).text()).toBe("new"); expect(asked).toEqual([]); });
  it("opens nothing else in the storage, and is a plain no when it isn't there", async () => {
    for (const p of ["/assets/never-1.js", "/assets/broken-1.js", "/assets/page-Old1.html", "/assets/..%2F..%2Fbackups%2Fx.js", "/assets/../backups/x.js", "/assets/sub/index-Old1.js", "/assets/", "/assets/index-Old1", "/backups/x.js", "/assets/x.constructor"]) { const r = await open(p); expect(r.status, p).toBe(404); expect(r.headers.get("cache-control")).toBe("no-store"); }
    expect(asked.every((k) => /^site\/assets\/[\w.-]+$/.test(k) && !k.includes(".."))).toBe(true); expect((await open("/assets/index-Old1.js", "POST")).status).toBe(404);
  });
});

describe("a page that stayed open", () => {
  let now = 0, its: string | null = "index-A.js", seen = "visible", hold = false, reloads = 0, asks = 0, lib: typeof import("../web/src/lib/newer"), going: { n: number };
  beforeEach(async () => {
    now = 1_000_000; its = "index-A.js"; seen = "visible"; hold = false; reloads = 0; asks = 0; vi.resetModules(); vi.spyOn(Date, "now").mockImplementation(() => now);
    vi.stubGlobal("document", { querySelector: () => ({ src: "https://hub.test/assets/index-A.js" }), get visibilityState() { return seen; }, addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal("location", { reload: () => { reloads++; } }); vi.stubGlobal("dispatchEvent", (e: Event) => { if (hold) e.preventDefault(); return !e.defaultPrevented; });
    vi.stubGlobal("fetch", async () => { asks++; if (its === null) throw new Error("offline"); return Response.json({ value: "ok", ...(its ? { version: its } : {}) }); });
    lib = await import("../web/src/lib/newer"); going = (await import("../web/src/lib/api")).going;
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const later = async (min = 11) => { now += min * 60_000; await lib.askVersion(); };
  it("takes the new version at the next change of page", async () => { its = "index-B.js"; await later(); expect(reloads).toBe(0); lib.takeNewer(); expect(reloads).toBe(1); });
  it("stays as it is while the hub has the same version, says none, or doesn't answer", async () => { for (const v of ["index-A.js", "", null]) { its = v; await later(); lib.takeNewer(); } expect(asks).toBe(3); expect(reloads).toBe(0); });
  it("waits while something is on its way: a change, or whatever holds a page back when it is closed", async () => {
    its = "index-B.js"; await later(); going.n = 1; lib.takeNewer(); expect(reloads).toBe(0); going.n = 0; hold = true; lib.takeNewer(); expect(reloads).toBe(0); hold = false; lib.takeNewer(); expect(reloads).toBe(1);
  });
  it("asks once in ten minutes at most, and not while nobody is looking", async () => { await lib.askVersion(); expect(asks).toBe(0); await later(9); expect(asks).toBe(0); await later(2); await lib.askVersion(); expect(asks).toBe(1); seen = "hidden"; await later(60); expect(asks).toBe(1); });
});
