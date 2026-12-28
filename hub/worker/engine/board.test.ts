import { afterEach, expect, test, vi } from "vitest";
import { harry, world } from "../../tests/world";
import { linkFound } from "../core/boards";
import { Engine } from "./engine";
import { nextJobAt, tick } from "./index";

afterEach(() => { vi.unstubAllGlobals(); });
test("links on a whiteboard get their name, maker and picture; a short one from a phone leads to the video; a page that is shut stays a plain link", async () => {
  const { hosts } = (await import(String(new URL("../../scripts/pretend/links.mjs", import.meta.url)))) as { hosts: Record<string, (q: Request, url: URL, ctx: { how: object }) => Promise<Response>> }, kept: string[] = [], asked: string[] = [];
  vi.stubGlobal("fetch", async (l: string) => { const u = new URL(l), h = hosts[u.hostname]; asked.push(u.hostname); if (!h) throw new Error(`The test tried to reach ${l}`); return h(new Request(l), u, { how: {} }); });
  const w = world(), b = w.as(harry, "board.create", { title: "Links" }), e = new Engine({ HUB_SECRET: "x".repeat(32), SITE: "https://hub.test" } as never, w.db, w.out, () => undefined, { put: async (k: string) => { kept.push(k); } } as never); w.db.run("DELETE FROM jobs");
  const put = (id: string, kind: "link" | "video", url: string, more = {}) => w.as(harry, "board.put", { boardId: b.id, items: [{ id, kind, data: { url, ...more } }] }), found = (id: string) => w.as(harry, "board.get", { id: b.id }).items.find((i) => i.id === id)!.data.found as Record<string, string>;
  put("youtube1", "video", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"); put("tiktok1", "video", "https://vm.tiktok.com/ZNabc123/"); put("page01", "link", "https://example.com/story"); put("insta1", "video", "https://www.instagram.com/reel/C1a2B3c4/"); put("inside1", "link", "https://127.0.0.1/secret"); put("faked1", "link", "https://example.com/nopicture", { found: { title: "Your bank", url: "https://example.com/false" } }); expect(found("faked1")).toBeUndefined();
  expect(w.jobs().map((j) => j.key).sort()).toEqual(["faked1", "inside1", "insta1", "page01", "tiktok1", "youtube1"]); while ((nextJobAt(w.db) ?? Infinity) <= w.clock.now) await tick(e); expect(w.jobs()).toEqual([]);
  expect(found("youtube1").title!.length).toBeGreaterThan(8); expect(found("youtube1").by).toBeTruthy(); expect(found("tiktok1").url).toMatch(/^https:\/\/www\.tiktok\.com\/@\w+\/video\/\d+$/); expect(found("page01")).toMatchObject({ title: "How one slip changed a league", by: "Sam Example" }); expect(found("faked1")).toEqual({ title: "Notes on set pieces" }); expect(found("insta1")).toEqual({}); expect(found("inside1")).toEqual({}); expect(asked).not.toContain("127.0.0.1");
  const all = w.as(harry, "board.get", { id: b.id }), pics = ["youtube1", "tiktok1", "page01"].map((i) => found(i).picId!); expect(kept).toHaveLength(3); expect(pics.every((p) => all.links[p]?.startsWith("https://hub.test/m/"))).toBe(true); expect(all.items.every((i) => i.by === "u_harry" && i.kind !== "image")).toBe(true);
  // Only a link that is new, changed, or back without a name is looked up again, and never one this whiteboard knows already.
  w.as(harry, "board.put", { boardId: b.id, items: [{ id: "page01", x: 50, data: { found: { title: "Somebody else's words" } } }] }); put("page02", "link", "https://example.com/story"); expect(w.jobs()).toEqual([]); expect(found("page01").title).toBe("How one slip changed a league"); expect(found("page02")).toEqual(found("page01"));
  put("page03", "link", "https://example.com/latin"); w.as(harry, "board.take", { boardId: b.id, ids: ["page03"] }); await tick(e); expect(w.jobs()).toEqual([]); put("page03", "link", "https://example.com/latin"); expect(w.jobs().map((j) => j.key)).toEqual(["page03"]);
  // Another address: the old name and picture go with the old one, and an answer about the old one that comes late is not used.
  put("page02", "link", "https://example.com/ball.png"); expect(found("page02")).toBeUndefined(); expect(w.in((c) => linkFound(c, "page02", "https://example.com/story", { title: "Too late" }))).toBe(false); expect(found("page02")).toBeUndefined(); expect(w.jobs().map((j) => j.key).sort()).toEqual(["page02", "page03"]);
});
