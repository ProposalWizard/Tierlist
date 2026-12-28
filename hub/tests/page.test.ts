/** A page of the site brings its first answers along: only what this person may see, never late, and never able to break out of its box. */
import { describe, expect, it } from "vitest";
import { firstAsks, inPage } from "../worker/core/first";
import { attempt } from "../worker/lib/reply";
import { door } from "./door";

type Page = (req: Request, env: unknown, url: URL, t: string | null, ctx: { waitUntil: (p: Promise<unknown>) => void }) => Promise<Response>;
const { page } = (await import("../worker/page" as string)) as { page: Page };
const HTML = '<!doctype html><html><head><title>Content hub</title></head><body>\n<div id="root"></div>\n</body></html>', PATHS = ["/plan", "/video/VID", "/video/VID?tab=review", "/video/VID?tab=post", "/swipe", "/calendar", "/library", "/results", "/accounts", "/settings", ""];
function site() {
  const d = door(), wait = { ms: 0, broken: false }, late = async <T>(v: T) => { if (wait.broken) throw new Error("asleep"); if (wait.ms) await new Promise((r) => setTimeout(r, wait.ms)); return v; };
  const env = {
    SITE: "https://hub.test", PAGES: { plan: ["/assets/Plan-1.js", "/assets/Plan-1.css"], video: ["/assets/Video-1.js"], "video:review": ["/assets/Review-1.js"] },
    ASSETS: { fetch: async (r: Request) => (new URL(r.url).pathname.startsWith("/assets/") ? new Response("let x", { headers: { "content-type": "text/javascript", etag: '"1"' } }) : new Response(HTML, { headers: { "content-type": "text/html; charset=utf-8", etag: '"2"', "x-frame-options": "DENY" } })) },
    DIRECTORY: { idFromName: (x: string) => x, get: () => ({ me: async (t: string) => late(d.book.me(t)), enter: async (t: string, s: string) => late(attempt(() => d.book.enter(t, s))) }) },
    SPACE: { idFromName: (x: string) => x, get: (id: string) => ({ opening: async (who: never, path: string, q: string) => late(inPage(firstAsks(path, new URLSearchParams(q), "2026-12-25").flatMap((a) => { const r = attempt(() => d.rooms.get(id)!.answers.run(who, a.do, a.with).result); return r.ok ? [[a.do, a.with, r.value]] : []; }))) }) },
  };
  const open = async (path: string, t: string | null) => { const url = new URL(path, "https://hub.test"); let done: Promise<unknown> = Promise.resolve(); const r = await page(new Request(url), env, url, t, { waitUntil: (p) => { done = p; } }); return { r, done: () => done }; };
  const read = async (path: string, t: string | null) => { const { r } = await open(path, t), text = await r.text(), box = /<script type="application\/json" id="start">([\s\S]*?)<\/script>/.exec(text); return { r, text, start: box ? (JSON.parse(box[1]!) as { out?: true; me?: { person: { name: string }; spaces: { handle: string }[] }; space?: string; said?: [string, unknown, unknown][] }) : null }; };
  return { d, env, wait, open, read };
}
describe("a page and its first answers", () => {
  it("brings what that page asks first, and every one of those questions is a real one", async () => {
    const s = site(), M = s.d.site(s.d.ids.mikey, "Mikey"), t = s.d.session(s.d.ids.mikey, "mikey"), v = s.d.room().as(M, "video.create", { title: "The slip", kind: "short" });
    for (const p of PATHS) { const path = p.replace("VID", v.id), { start } = await s.read(`/knowitball${path}`, t), want = firstAsks(path.split("?")[0]!, new URLSearchParams(path.split("?")[1]), "2026-12-25"); expect(start!.said!.map((x) => x[0]), p).toEqual(want.map((x) => x.do)); expect(start!.said!.map((x) => x[1])).toEqual(want.map((x) => x.with)); expect(start!.me!.person.name).toBe("Mikey"); }
    expect(new Set(PATHS.flatMap((p) => firstAsks(p.split("?")[0]!, new URLSearchParams(p.split("?")[1]), "2026-12-25").map((a) => a.do))).size).toBeGreaterThan(9);
  });
  it("tells a stranger nothing, and nobody about a profile that isn't theirs", async () => {
    const s = site(), H = s.d.site(s.d.ids.harry, "Harry"); s.d.room(s.d.ids.own).as(H, "video.create", { title: "Only for Harry", kind: "short" });
    for (const t of [null, "made-up"]) { const { start, text } = await s.read("/knowitball/plan", t); expect(start).toEqual({ out: true }); expect(text).not.toContain("Mikey"); }
    const { start, text } = await s.read("/harry/plan", s.d.session(s.d.ids.mikey, "mikey")); expect(start!.said).toBeUndefined(); expect(start!.space).toBeUndefined(); expect(text).not.toContain("Only for Harry"); expect(start!.me!.spaces.map((x) => x.handle)).toEqual(["knowitball"]);
    expect((await s.read("/harry/plan", s.d.session(s.d.ids.harry, "harry"))).text).toContain("Only for Harry");
  });
  it("keeps a title from ending the box it stands in", async () => {
    const s = site(), M = s.d.site(s.d.ids.mikey, "Mikey"), title = `</script><script>alert(1)</script><!-- "'\\ &lt;`; s.d.room().as(M, "video.create", { title, kind: "short" });
    const { text, start } = await s.read("/knowitball/plan", s.d.session(s.d.ids.mikey, "mikey")); expect(text.match(/<script/g)).toHaveLength(1); expect(text).not.toContain("<!--"); expect((start!.said!.find((x) => x[0] === "videos.list")![2] as { title: string }[])[0]!.title).toBe(title);
  });
  it("sends its first part before anything was looked up, with the files of that page", async () => {
    const s = site(); s.wait.ms = 300; const { r, done } = await s.open("/knowitball/video/v1?tab=review", s.d.session(s.d.ids.mikey, "mikey")), read = r.body!.getReader(), at = Date.now(), first = new TextDecoder().decode((await read.read()).value);
    expect(Date.now() - at).toBeLessThan(150); expect(first).toContain('<link rel="modulepreload" href="/assets/Video-1.js" crossorigin><link rel="modulepreload" href="/assets/Review-1.js" crossorigin></head>'); expect(first).not.toContain("root");
    let rest = ""; for (;;) { const x = await read.read(); if (x.done) break; rest += new TextDecoder().decode(x.value); } await done(); expect(rest).toContain('id="start"'); expect(rest.trim().endsWith("</html>")).toBe(true); expect((await s.read("/knowitball/plan", null)).text).toContain('<link rel="preload" as="style" href="/assets/Plan-1.css" crossorigin>');
  });
  it("is still a whole page when the looking up fails, and is never kept by a browser or anyone between", async () => {
    const s = site(), t = s.d.session(s.d.ids.mikey, "mikey"); s.wait.broken = true; const { r, text, start } = await s.read("/knowitball/plan", t); expect(start).toBeNull(); expect(text.replace(/<link[^>]*>/g, "")).toBe(HTML);
    expect(r.headers.get("cache-control")).toBe("private, no-store"); expect(r.headers.get("etag")).toBeNull(); expect(r.headers.get("x-frame-options")).toBe("DENY");
  });
  it("opens Get the app for anybody, with its own file and nothing about anyone", async () => {
    const s = site(); (s.env.PAGES as Record<string, string[]>).app = ["/assets/GetApp-1.js"]; for (const t of [null, s.d.session(s.d.ids.mikey, "mikey")]) { const { start, text } = await s.read("/app", t); expect(start).toBeNull(); expect(text).toContain("/assets/GetApp-1.js"); expect(text).not.toContain("Mikey"); expect(text).not.toContain("Plan-1"); }
    // So no profile can ever have this address.
    expect(s.d.book.sheet(s.d.book.addSpace({ name: "App", by: s.d.ids.harry }))!.space.handle).not.toBe("app");
  });
  it("leaves files and private links alone", async () => {
    const s = site(), t = s.d.session(s.d.ids.mikey, "mikey"), f = await s.open("/assets/Plan-1.js", t); expect(await f.r.text()).toBe("let x"); expect(f.r.headers.get("etag")).toBe('"1"'); expect((await s.read("/in/abc", t)).start).toBeNull(); expect((await s.read("/", t)).start!.me!.person.name).toBe("Mikey"); expect((await s.read("/", t)).start!.said).toBeUndefined();
  });
});
