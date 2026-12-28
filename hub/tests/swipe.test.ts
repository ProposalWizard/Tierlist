/** The swipe file: links read the same way however they were shared, strangers' pages kept at arm's length, one card per post. */
import { describe, expect, it } from "vitest";
import { cleanLink, embedOf, idFromLink, isShortLink, linkIn, linkKey, makerFromLink, nameFor, openWeb, ourOwn, shutNote, siteOf } from "../shared/link";
import { asTitle, CALLS, FULL, lookAtSome, lookUp, metaOf, notHome, pageSays, pictureFrom, pictureType, plain, Refused, type Door, tiktokSays } from "../worker/engine/lookup";
import { beatOf, choicesIn, fits, followersOf, formatFrom, pointsOf, type Wanted } from "../web/src/screens/swipe/find";
import { handedOver } from "../web/src/screens/save/from";
import { claude, harry, helper, mikey, viewer, world } from "./world";

/* ---- the same pretend websites the dev site uses; anything else is out of bounds ---- */
type Answers = Record<string, (q: Request, url: URL, ctx: { how: Record<string, unknown> }) => Promise<Response>>;
const { hosts, picture } = (await import(String(new URL("../scripts/pretend/links.mjs", import.meta.url)))) as { hosts: Answers; picture: (seed: string, w: number, h: number) => Uint8Array<ArrayBuffer> };
function open(more: Record<string, (url: URL) => Response | Promise<Response>> = {}, how: Record<string, unknown> = {}) {
  const asked: string[] = [], door: Door = { get: async (real) => { asked.push(real); const u = new URL(real), own = more[u.hostname + u.pathname] ?? more[u.hostname]; if (own) return own(u); const h = hosts[u.hostname]; if (!h) throw new Error(`The test tried to reach ${real}`); return h(new Request(real), u, { how }); } };
  return { door, asked };
}
const page = (s: string) => new Response(s, { headers: { "content-type": "text/html" } }), go = (to: string) => new Response(null, { status: 302, headers: { location: to } });

describe("links", () => {
  it("know which site they are on, and aren't fooled by a name that looks like one", () => {
    for (const [l, s] of [["https://youtu.be/dQw4w9WgXcQ", "youtube"], ["https://m.youtube.com/watch?v=dQw4w9WgXcQ", "youtube"], ["https://vm.tiktok.com/ZNabc/", "tiktok"], ["https://www.instagram.com/reel/Cabc/", "instagram"], ["https://fb.watch/abc/", "facebook_page"], ["https://mobile.twitter.com/a/status/12", "x"], ["https://x.com/a/status/12", "x"], ["https://notyoutube.com/watch?v=abc", "web"], ["https://youtube.com.evil.example/watch?v=abc", "web"], ["https://netflix.com/x.com", "web"], ["nonsense", "web"]] as const) expect(siteOf(l), l).toBe(s);
  });
  it("drop tracking junk, one spelling per site", () => {
    for (const [l, clean] of [
      ["https://youtu.be/dQw4w9WgXcQ?si=AbC_123&t=43", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"], ["https://m.youtube.com/watch?v=dQw4w9WgXcQ&feature=share&pp=ygU&list=PL1", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"], ["https://youtube.com/shorts/dQw4w9WgXcQ?feature=share", "https://www.youtube.com/shorts/dQw4w9WgXcQ"],
      ["https://www.tiktok.com/@guy/video/7301112223334445556?is_from_webapp=1&sender_device=pc&web_id=1", "https://www.tiktok.com/@guy/video/7301112223334445556"], ["https://vm.tiktok.com/ZNabc123/?k=1&u_code=x", "https://vm.tiktok.com/ZNabc123/"],
      ["https://www.instagram.com/guy/reel/C1a2B3c4/?igsh=MWx&utm_source=ig_web_copy_link", "https://www.instagram.com/reel/C1a2B3c4/"], ["https://www.instagram.com/p/C1a2B3c4/?img_index=2", "https://www.instagram.com/p/C1a2B3c4/"], ["https://twitter.com/guy/status/1790000000000000000?s=20&t=abc", "https://x.com/guy/status/1790000000000000000"],
      ["http://Example.com/story?utm_source=x&id=7&fbclid=abc#top", "https://example.com/story?id=7"], ["https://example.com/?s=panenka&t=2", "https://example.com/?s=panenka&t=2"], ["https://example.com/app#/clubs/7", "https://example.com/app#/clubs/7"], ["https://example.com/", "https://example.com"],
    ] as const) expect(cleanLink(l), l).toBe(clean);
  });
  it("give the same post the same key, and different posts different ones", () => {
    const key = linkKey("https://www.youtube.com/watch?v=dQw4w9WgXcQ"); for (const l of ["https://youtu.be/dQw4w9WgXcQ?si=1", "https://youtube.com/shorts/dQw4w9WgXcQ", "https://www.youtube.com/live/dQw4w9WgXcQ?t=5", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", "http://m.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ"]) expect(linkKey(l), l).toBe(key);
    expect(linkKey("https://youtu.be/dQw4w9WgXcR")).not.toBe(key); expect(linkKey("https://www.example.com/a/")).toBe(linkKey("http://example.com/a")); expect(linkKey("https://example.com/a?id=1")).not.toBe(linkKey("https://example.com/a?id=2"));
    expect(idFromLink("https://www.youtube.com/@TifoFootball")).toBeNull(); expect(idFromLink("https://vm.tiktok.com/ZNabc123/")).toBeNull(); expect(isShortLink("https://www.facebook.com/share/r/1AbC/")).toBe(true); expect(isShortLink("https://www.instagram.com/reel/Cabc/")).toBe(false);
  });
  it("are found inside shared words", () => {
    for (const [t, l] of [["Check this out! https://vm.tiktok.com/ZNabc123/ TikTok video", "https://vm.tiktok.com/ZNabc123/"], ["youtu.be/dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ"], ["look (https://example.com/a).", "https://example.com/a"], ["https://en.wikipedia.org/wiki/Panenka_(penalty_kick)", "https://en.wikipedia.org/wiki/Panenka_(penalty_kick)"], ["“https://x.com/a/status/12”", "https://x.com/a/status/12"], ["www.example.com/story, nice", "https://www.example.com/story"], ["no link here", null], ["mbox.com/hello", null], ["javascript:alert(1)", null], ["", null]] as const) expect(linkIn(t), t).toBe(l);
  });
  it("say whose page they are, and what to call a post for now", () => {
    expect(makerFromLink("https://www.youtube.com/@TifoFootball/videos")).toEqual({ platform: "youtube", name: "TifoFootball" }); expect(makerFromLink("https://www.instagram.com/433/?hl=en")).toEqual({ platform: "instagram", name: "433" }); expect(makerFromLink("https://www.instagram.com/reel/Cabc/")).toBeNull(); expect(makerFromLink("https://www.tiktok.com/@guy?lang=en")).toEqual({ platform: "tiktok", name: "guy" }); expect(makerFromLink("https://example.com/me")).toBeNull();
    expect([nameFor("https://vm.tiktok.com/Z/"), nameFor("https://www.instagram.com/p/Cabc/"), nameFor("https://www.instagram.com/reel/Cabc/"), nameFor("https://www.example.com/a")]).toEqual(["TikTok video", "Instagram post", "Instagram reel", "example.com"]);
  });
  it("never lead the hub to a private or odd address", () => {
    for (const l of ["https://example.com/a", "https://www.tiktok.com/@a/video/1", "https://example.com:443/a", "https://xn--mnchen-3ya.de/"]) expect(openWeb(l), l).toBe(true);
    for (const l of ["http://example.com/a", "https://127.0.0.1/", "https://127.1/", "https://2130706433/", "https://0x7f.0.0.1/", "https://[::1]/", "https://[::ffff:127.0.0.1]/", "https://10.0.0.8/", "https://192.168.1.1/", "https://169.254.169.254/latest/meta-data/", "https://localhost/", "https://localhost./", "https://printer.local/", "https://db.internal/", "https://127.0.0.1.nip.io/", "https://me:pw@example.com/", "https://example.com:8443/", "https://example/", "file:///etc/passwd", "ftp://example.com/", "data:text/html,hi", "javascript:alert(1)", "//example.com", ""]) expect(openWeb(l), l).toBe(false);
  });
  it("know the hub's own pages, however they are written", () => {
    const site = "https://hub.team.workers.dev"; for (const l of ["https://hub.team.workers.dev/", "https://HUB.Team.Workers.dev./m/a?s=1", "https://hub.team.workers.dev:443/api/ping", "https://x@hub.team.workers.dev/", "https://hub-test.team.workers.dev/", "https://team.workers.dev/"]) expect(ourOwn(l, site), l).toBe(true);
    for (const l of ["https://hub.other.workers.dev/", "https://hub.team.workers.dev.example.com/", "https://example.com/?u=https://hub.team.workers.dev/", "https://otherteam.workers.dev/", "nonsense"]) expect(ourOwn(l, site), l).toBe(false);
    expect(ourOwn("https://hub.example.com/a", "https://hub.example.com")).toBe(true); expect(ourOwn("https://www.example.com/a", "https://hub.example.com")).toBe(false);
  });
  it("become a player only from the site itself", () => {
    expect(embedOf("https://youtu.be/dQw4w9WgXcQ", { from: 75.4 })?.src).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&playsinline=1&start=75"); expect(embedOf("https://x.com/a/status/12", { dark: true })?.src).toContain("theme=dark"); expect(embedOf("https://example.com/video/12")).toBeNull(); expect(embedOf("https://vm.tiktok.com/ZNabc123/")).toBeNull();
  });
});

describe("reading a page", () => {
  it("gets title, maker, picture, kind and length from the sites that share them", async () => {
    const yt = await lookUp("https://youtu.be/dQw4w9WgXcQ?si=x", open().door, { length: true }); expect(yt.title!.length).toBeGreaterThan(8); expect(yt.author).toBeTruthy(); expect(yt.seconds).toBeGreaterThan(180); expect(yt.kind).toBe("long"); expect(yt.pictures[0]).toContain("/vi/dQw4w9WgXcQ/maxresdefault.jpg");
    const s = await lookUp("https://youtube.com/shorts/s1mpl3SpoRt", open().door); expect(s.kind).toBe("short"); expect(s.pictures[0]).toContain("oardefault");
    const x = await lookUp("https://twitter.com/i/status/1790000000000000000", open().door); expect(x.author).toMatch(/^@/); expect(x.title).toMatch(/Thread & clips$/); expect(x.title).not.toMatch(/[<>]|https?:|pic\./);
    const w = await lookUp("https://example.com/story?utm_source=a", open().door); expect(w).toMatchObject({ title: "How one slip changed a league", author: "Sam Example", pictures: ["https://example.com/ball.png"] });
  });
  it("follows a short link to the real one", async () => {
    const o = open(), t = await lookUp("https://vm.tiktok.com/ZNabc123/", o.door); expect(t.url).toMatch(/^https:\/\/www\.tiktok\.com\/@\w+\/video\/\d+$/); expect(t.title).not.toContain("#"); expect(t.author).toMatch(/^@/); expect(t.kind).toBe("short");
    const f = await lookUp("https://www.facebook.com/share/r/1AbC/", open().door); expect(f.url).toMatch(/^https:\/\/www\.facebook\.com\/reel\/\d+\/$/); expect(f.note).toMatch(/Facebook doesn't let other sites read its posts/);
    await expect(lookUp("https://vm.tiktok.com/gone/", open().door)).rejects.toThrow(/doesn't lead to a TikTok post any more/);
  });
  it("reads a TikTok from its own page: its card for other sites says the same about every video", async () => {
    const link = "https://www.tiktok.com/@guy/video/7301112223334445556", o = open(), t = await lookUp(link, o.door); expect(o.asked).toEqual([link]); expect(t.title!.length).toBeGreaterThan(5); expect(t.title).not.toMatch(/#|TikTok - Make/); expect(t.author).toMatch(/^@/); expect(t.authorUrl).toBe(`https://www.tiktok.com/${t.author}`); expect(t.seconds).toBeGreaterThan(5); expect(t.views).toBeGreaterThan(0); expect(t.pictures.length).toBe(1); expect((await pictureFrom(t.pictures, open().door))?.type).toBe("image/png");
    expect(await lookUp("https://www.tiktok.com/@guy/video/4041112223334445556", open().door)).toEqual({ kind: "short", pictures: [], note: "TikTok says this video is private or gone." });
    // A page without the video on it is a check for robots, not a no: the link is tried again.
    await expect(lookUp("https://www.tiktok.com/@guy/video/9991112223334445556", open().door)).rejects.not.toBeInstanceOf(Refused); await expect(lookUp(link, open({ "www.tiktok.com": () => new Response("<title>Please wait...</title>", { headers: { "content-type": "text/html" } }) }).door)).rejects.toThrow(/TikTok answered 200/);
    const page = (x: unknown) => `<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify({ __DEFAULT_SCOPE__: { "webapp.video-detail": x } })}</script>`; expect(tiktokSays(page({ statusCode: 10204 }))).toBe(false); expect(tiktokSays(page(undefined))).toBeNull(); expect(tiktokSays("<script id=\"__UNIVERSAL_DATA_FOR_REHYDRATION__\">{oops</script>")).toBeNull();
    const still = await lookUp("https://www.tiktok.com/@guy/video/7301112223334445557", open({ "www.tiktok.com": () => new Response(page({ statusCode: 0, itemInfo: { itemStruct: { desc: "<b>Best XI</b> ever || #football", author: { uniqueId: "guy" }, stats: { playCount: "many" }, video: { duration: 0 }, imagePost: { images: [{ imageURL: { urlList: ["https://p16-sign.tiktokcdn-us.com/a.jpeg", "http://10.0.0.1/b.jpeg"] } }] } } } }), { headers: { "content-type": "text/html" } }) }).door); expect(still).toMatchObject({ kind: "static", author: "@guy", pictures: ["https://p16-sign.tiktokcdn-us.com/a.jpeg"] }); expect(still.title).toMatch(/Best XI.* ever$/); expect(still.views).toBeUndefined(); expect(still.seconds).toBeUndefined();
  });
  it("says plainly when a site says no, and still keeps the link", async () => {
    expect(await lookUp("https://www.instagram.com/reel/C1a2B3c4/", open().door)).toEqual({ kind: "short", pictures: [], note: "Instagram doesn't let other sites read its posts. Add a screenshot, or save it with the browser button." });
    expect((await lookUp("https://www.instagram.com/p/C1a2B3c4/", open({ "www.instagram.com": (u) => go(`${u.href}#`) }).door)).note).toMatch(/Instagram doesn't let/);
    const i = await lookUp("https://www.instagram.com/reel/openAbc12/", open().door); expect(i.author).toBe("Football Daily"); expect(i.title).not.toMatch(/Instagram|#|"/); expect(i.pictures.length).toBe(1);
    expect((await lookUp("https://www.youtube.com/watch?v=gone0000000", open().door)).note).toMatch(/no video at this link/); expect((await lookUp("https://www.youtube.com/watch?v=private0000", open().door)).note).toMatch(/private/); await expect(lookUp("https://www.youtube.com/watch?v=busy0000000", open().door)).rejects.toThrow(/429/);
    expect((await lookUp("https://example.com/shut", open().door)).note).toMatch(/doesn't let us read it/); expect((await lookUp("https://example.com/nothing-here", open().door)).note).toMatch(/nothing at this link/); await expect(lookUp("https://example.com/broken", open().door)).rejects.not.toBeInstanceOf(Refused);
  });
  it("never opens a private address, whatever a page says", async () => {
    for (const p of ["inside", "localhost"]) { const o = open(); await expect(lookUp(`https://example.com/${p}`, o.door)).rejects.toThrow(/isn't on the open web/); expect(o.asked).toEqual([`https://example.com/${p}`]); }
    const o = open(); await expect(lookUp("https://example.com/round", o.door)).rejects.toThrow(/round in circles/); expect(o.asked.length).toBe(5); await expect(lookUp("https://192.168.0.1/", open().door)).rejects.toThrow(/isn't on the open web/); await expect(lookUp("http://example.com/story", open().door)).resolves.toMatchObject({ url: "https://example.com/story" });
    const p = open({ "example.com/pic": () => go("https://10.0.0.1/a.png"), "example.com/ok.png": () => new Response(picture("a", 20, 20), { headers: { "content-type": "image/png" } }) }); expect((await pictureFrom(["http://example.com/a.png", "https://127.0.0.1/a.png", "https://example.com/pic", "https://example.com/ok.png"], p.door))?.type).toBe("image/png"); expect(p.asked).toEqual(["https://example.com/pic", "https://example.com/ok.png"]);
  });
  it("never asks the hub itself, not even when a page sends it there", async () => {
    const asked: string[] = [], out = (to: string) => notHome("https://hub.team.workers.dev", { get: async (u) => { asked.push(u); return go(to); } });
    for (const to of ["https://hub.team.workers.dev/m/a.jpg?s=1", "https://Hub.Team.workers.dev./api/ping", "//hub-test.team.workers.dev/"]) { asked.length = 0; await expect(lookUp("https://example.com/a", out(to))).rejects.toThrow(/leads back to this hub/); expect(asked).toEqual(["https://example.com/a"]); }
    asked.length = 0; await expect(lookUp("https://hub.team.workers.dev/m/a", out("/"))).rejects.toBeInstanceOf(Refused); expect(await pictureFrom(["https://hub.team.workers.dev/m/a.jpg"], out("/"))).toBeNull(); expect(asked).toEqual([]);
  });
  it("reads only the start of a huge page, and gives up on a slow one", async () => {
    let sent = 0; const endless = () => new Response(new ReadableStream({ pull(c) { sent++; c.enqueue(new TextEncoder().encode(sent === 1 ? "<title>A page that never ends</title>" : "<p>football</p>".repeat(1000))); } }), { headers: { "content-type": "text/html" } });
    expect((await lookUp("https://example.com/endless", open({ "example.com/endless": endless }).door)).title).toBe("A page that never ends"); expect(sent).toBeLessThan(60);
    await expect(lookUp("https://example.com/slow", open({ "example.com/slow": () => { throw new DOMException("The operation was aborted due to timeout", "TimeoutError"); } }).door)).rejects.not.toBeInstanceOf(Refused);
  });
  it("hands back words, never a script", async () => {
    const f = await lookUp("https://example.com/script", open().door); expect(f.title).toBe("<script>alert(1)</script>Nice & tidy <b>title</b>"); expect(f.author).toBe("<img src=x onerror=alert(1)>"); expect(f.pictures).toEqual([]);
    expect(plain("a\u202eb\u0000c\n\n d &amp;lt;b&gt;")).toBe("a b c d <b>"); expect(plain("é".repeat(400)).length).toBe(300); expect(plain("👍🏽".repeat(300), 20).length).toBeLessThan(45); expect(plain({ a: 1 })).toBe("");
    expect((await lookUp("https://example.com/latin", open().door)).title).toBe("Atlético, ¡olé!"); expect(asTitle("He did it #fyp #football")).toBe("He did it"); expect(asTitle("#fyp #football")).toBe("#fyp #football");
  });
  it("isn't slowed down or confused by strange tags", () => {
    const t = Date.now(); metaOf(`${"<meta ".repeat(60_000)}`); metaOf(`<meta content="${"a=".repeat(200_000)}`); metaOf(`<meta ${"x".repeat(400_000)}>`); expect(Date.now() - t).toBeLessThan(1500);
    expect(pageSays("<meta content='One > two' property=og:title><meta property=\"og:title\" content=\"Second\">", "https://example.com/a").title).toBe("One > two"); expect(pageSays("<title>Just a moment...</title>", "https://example.com/a").title).toBeUndefined(); expect(pageSays('<title>Facebook</title><meta property="og:title" content="12K views · 300 reactions | He did what? | Football Daily">', "https://www.facebook.com/reel/77/")).toMatchObject({ title: "He did what?", author: "Football Daily" });
  });
  it("keeps only real pictures, whatever they are called", async () => {
    const svg = () => new Response("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>".padEnd(300), { headers: { "content-type": "image/png" } }); expect(await pictureFrom(["https://example.com/a.png"], open({ "example.com/a.png": svg }).door)).toBeNull(); expect(pictureType(picture("a", 8, 8))).toEqual({ type: "image/png", ext: "png" });
    const big = () => new Response(new ReadableStream({ pull(c) { c.enqueue(new Uint8Array(1_000_000).fill(255)); } })); expect(await pictureFrom(["https://example.com/b.png"], open({ "example.com/b.png": big }).door)).toBeNull();
  });
});

describe("many links at once", () => {
  const line = (n: number, link: (i: number) => string) => Array.from({ length: n }, (_, i) => ({ id: i, url: link(i), pictured: false, seconds: 30 }));
  it("72 links are looked at a few at a time, with few calls each", async () => {
    let left = line(72, (i) => (i % 3 ? `https://youtu.be/video${String(i).padStart(6, "0")}` : `https://vm.tiktok.com/ZN${i}x/`)), goes = 0, most = 0, pictures = 0;
    while (left.length) { const o = open(), did = await lookAtSome(left, o.door); goes++; most = Math.max(most, o.asked.length); expect(did.length).toBeGreaterThan(0); expect(did.every((d) => d.found?.title)).toBe(true); pictures += did.filter((d) => d.picture).length; left = left.filter((s) => !did.some((d) => d.s === s)); }
    expect(pictures).toBe(72); expect(most).toBeLessThanOrEqual(FULL + 2 * CALLS); expect(goes).toBeLessThan(40);
  });
  it("a link that sends the hub round the houses gets 8 calls and no more, and one that is down doesn't hold up the rest", async () => {
    let n = 0; const o = open({ "example.com": () => page(`<title>Many pictures</title><meta property="og:image" content="https://example.org/a"><meta property="twitter:image" content="https://example.org/b">`), "example.org": () => go(`https://example.org/${n++}`) }), [d] = await lookAtSome(line(1, () => "https://example.com/a"), o.door); expect(d!.found!.title).toBe("Many pictures"); expect(d!.picture).toBeNull(); expect(o.asked.length).toBeLessThanOrEqual(CALLS);
    const r = await lookAtSome([...line(1, () => "https://example.com/broken"), ...line(1, () => "https://example.com/story"), ...line(1, () => "https://example.com/inside")], open().door); expect(r.map((x) => [!!x.trouble, x.found?.title ?? x.found?.note]).sort()).toEqual([[false, "How one slip changed a league"], [false, "That link leads somewhere that isn't on the open web, so it was not opened."], [true, undefined]]);
  });
});

describe("the swipe file", () => {
  const LINK = "https://www.tiktok.com/@guy/video/7301112223334445556";
  it("gives a saved link a name for now, and the real one later, unless a person chose one", () => {
    const w = world(), a = w.as(harry, "swipe.save", { url: LINK }); expect(a).toMatchObject({ title: "TikTok video", looking: true, already: false });
    w.hub("swipe.found", { id: a.id, title: "He did what?", author: "@guy", kind: "short", seconds: 21 }); expect(w.as(harry, "swipe.get", { id: a.id })).toMatchObject({ title: "He did what?", author: "@guy", kind: "short", seconds: 21, state: "new", stateNote: null });
    const b = w.as(harry, "swipe.save", { url: "https://example.com/b", title: "My own name" }); w.hub("swipe.found", { id: b.id, title: "Page title" }); expect(w.as(harry, "swipe.get", { id: b.id }).title).toBe("My own name");
    const c = w.as(harry, "swipe.save", { url: "https://example.com/c", title: "Tab title - TikTok", guess: true }); w.hub("swipe.found", { id: c.id, title: "Real title" }); expect(w.as(harry, "swipe.get", { id: c.id }).title).toBe("Real title"); w.as(harry, "swipe.update", { id: c.id, title: "Mine" }); w.hub("swipe.found", { id: c.id, title: "Real title" }); expect(w.as(harry, "swipe.get", { id: c.id }).title).toBe("Mine");
  });
  it("one card for the same video by two different links, before and after the short one is followed", () => {
    const w = world(), long = w.as(harry, "swipe.save", { url: `${LINK}?_t=1`, note: "Good ending" }), short = w.as(mikey, "swipe.save", { url: "https://vm.tiktok.com/ZNabc123/", note: "Look at the hook", tags: ["hook"] }); expect(short.id).not.toBe(long.id);
    const v = w.as(harry, "video.create", { title: "Ours", swipeId: short.id }), f = w.as(claude, "file.start", { name: "s.jpg", type: "image/jpeg", bytes: 10, what: { to: "swipe-sheet", swipeId: short.id } });
    w.as(mikey, "swipe.write", { id: short.id, read: { hook: "h", beats: ["0:00 a"], why: "w", copy: "c" } });
    expect(w.hub("swipe.found", { id: short.id, url: LINK, title: "He did what?" }).id).toBe(long.id); w.hub("file.ready", { id: f.id, bytes: 10 });
    const s = w.as(harry, "swipe.get", { id: short.id }); expect(s).toMatchObject({ id: long.id, note: "Good ending\nLook at the hook", tags: ["hook"], state: "read", url: LINK, archivedAt: null }); expect(s.sheet).toBeTruthy(); expect(s.usedIn.map((u) => u.id)).toEqual([v.id]);
    expect(w.as(harry, "swipes.list", {}).map((x) => x.id)).toEqual([long.id]); expect(w.as(harry, "swipes.list", { archived: true })).toEqual([]); expect(w.as(harry, "swipe.many", { ids: [short.id, long.id] }).map((x) => x.id)).toEqual([short.id, long.id]);
    expect(w.as(harry, "swipe.save", { url: "https://vm.tiktok.com/ZNabc123/?k=2" })).toMatchObject({ id: long.id, already: true }); expect(w.as(harry, "swipes.list", { q: "look https://vm.tiktok.com/ZNabc123/" }).map((x) => x.id)).toEqual([long.id]);
    w.as(harry, "swipe.update", { id: short.id, note: "Still works" }); expect(w.as(harry, "swipe.get", { id: long.id }).note).toBe("Still works");
  });
  it("says no to a page of the hub itself, and drops addresses that aren't web addresses", () => {
    const w = world(); expect(() => w.as(harry, "swipe.save", { url: "Look: https://hub.test/knowitball/library" })).toThrow(/a page of this hub/); expect(w.jobs().filter((j) => j.kind === "swipe.look")).toEqual([]); expect(w.as(harry, "swipes.list", { q: "https://hub.test/knowitball/library" })).toEqual([]);
    const s = w.as(claude, "swipe.save", { url: "https://example.com/a", authorUrl: "javascript:alert(1)", thumbUrl: "data:text/html,<b>" }); expect([s.authorUrl, s.thumbUrl]).toEqual([null, null]); expect(() => w.as(harry, "swipe.update", { id: w.as(harry, "swipe.save", { title: "A clip" }).id, url: "https://hub.test/save" })).toThrow(/a page of this hub/);
  });
  it("brings back a put-away example when it is saved again, and says so", () => {
    const w = world(), a = w.as(harry, "swipe.save", { url: LINK }); w.as(harry, "swipe.archive", { id: a.id }); expect(w.as(harry, "swipes.list", {})).toEqual([]); expect(w.as(harry, "swipe.save", { url: LINK })).toMatchObject({ id: a.id, already: true, wasAway: true, archivedAt: null }); expect(w.as(harry, "swipes.list", {}).length).toBe(1);
  });
  it("saves a file with a name first and a link later", () => {
    const w = world(), a = w.as(harry, "swipe.save", { title: "Screen recording" }); expect(a).toMatchObject({ url: null, platform: "web", looking: false }); expect(w.jobs()).toEqual([]); expect(w.db.all("SELECT id FROM swipes WHERE lookAt IS NOT NULL")).toEqual([]);
    const b = w.as(harry, "swipe.update", { id: a.id, url: "https://youtu.be/dQw4w9WgXcQ?si=1" }); expect(b).toMatchObject({ id: a.id, platform: "youtube", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "Screen recording", looking: true }); expect(() => w.as(harry, "swipe.update", { id: a.id, url: "https://youtu.be/anotherOne1" })).toThrow(/already has a link/);
    const c = w.as(harry, "swipe.save", { title: "Same one again" }); expect(w.as(harry, "swipe.update", { id: c.id, url: "https://www.youtube.com/shorts/dQw4w9WgXcQ" }).id).toBe(a.id);
    expect(() => w.as(harry, "swipe.save", {})).toThrow(/Give a link, or a name/); expect(() => w.as(harry, "swipe.save", { url: "not a link" })).toThrow(/not a web link/);
  });
  it("makes one job for any number of links, and waits longer after each time a site doesn't answer", () => {
    const w = world(); for (let i = 0; i < 20; i++) w.as(harry, "swipe.save", { url: `https://www.tiktok.com/@guy/video/73000000000000000${10 + i}` }); expect(w.jobs().filter((j) => j.kind === "swipe.look").map((j) => j.key)).toEqual(["all"]);
    const a = w.as(harry, "swipes.list", {})[0]!; expect(a.looking).toBe(true); w.hub("swipe.found", { id: a.id, again: w.clock.now + 20_000 }); expect(w.as(harry, "swipe.get", { id: a.id })).toMatchObject({ looking: false, lookTries: 1, state: "new" }); w.hub("swipe.found", { id: a.id, title: "There it is" }); expect(w.as(harry, "swipe.get", { id: a.id })).toMatchObject({ title: "There it is", lookAt: null, lookTries: 0 });
    expect(w.db.all<{ text: string }>("SELECT text FROM events WHERE kind='swipe_saved' AND text<>'TikTok video'").map((e) => e.text)).toEqual(["There it is"]);
  });
  it("says in one line when nothing could be found, and can look again", () => {
    const w = world(), a = w.as(harry, "swipe.save", { url: "https://www.instagram.com/reel/C1a2B3c4/" }); w.hub("swipe.found", { id: a.id, note: "Instagram said no.", failed: true }); expect(w.as(harry, "swipe.get", { id: a.id })).toMatchObject({ title: "Instagram reel", state: "failed", stateNote: "Instagram said no." });
    expect(w.as(harry, "swipe.look", { id: a.id })).toMatchObject({ state: "new", stateNote: null, looking: true }); expect(() => w.as(viewer, "swipe.look", { id: a.id })).toThrow(); expect(() => w.as(claude, "swipe.found" as never, { id: a.id } as never)).toThrow();
  });
  it("stops asking for a screenshot once there is one, whichever came first", () => {
    const w = world(), a = w.as(harry, "swipe.save", { url: "https://www.instagram.com/reel/C1a2B3c4/" }), note = () => w.as(harry, "swipe.get", { id: a.id }).stateNote; w.hub("swipe.found", { id: a.id, note: shutNote("instagram"), failed: true }); expect(note()).toMatch(/Add a screenshot/);
    const f = w.as(harry, "file.start", { name: "frames.jpg", type: "image/jpeg", bytes: 1000, what: { to: "swipe-sheet", swipeId: a.id } }); w.hub("file.ready", { id: f.id, bytes: 1000 }); expect(note()).toBeNull();
    w.hub("swipe.found", { id: a.id, note: shutNote("instagram"), failed: true }); expect(note()).toBeNull(); w.hub("swipe.found", { id: a.id, note: "There is nothing at this link any more.", failed: true }); expect(note()).toMatch(/nothing at this link/);
  });
  it("another file for the same example: the old one's frames go, so nobody reads the wrong video", () => {
    const w = world(), send = (id: string, to: "swipe" | "swipe-sheet" | "swipe-thumb", type = "image/jpeg", more: { seconds?: number } = {}) => { const f = w.as(harry, "file.start", { name: "a", type, bytes: 1000, what: { to, swipeId: id } }); w.hub("file.ready", { id: f.id, bytes: 1000, ...more }); return f.id; }, now = (id: string) => w.as(harry, "swipe.get", { id });
    const a = w.as(harry, "swipe.save", { title: "A clip I was sent" }).id, first = send(a, "swipe", "video/mp4", { seconds: 21 }), still = send(a, "swipe-thumb"), frames = send(a, "swipe-sheet"); w.as(harry, "swipe.update", { id: a, note: "Good ending" }); expect(now(a)).toMatchObject({ fileId: first, thumbId: still, sheetId: frames });
    const second = send(a, "swipe", "video/mp4", { seconds: 9 }); expect(now(a)).toMatchObject({ fileId: second, thumbId: null, sheetId: null, seconds: 9, note: "Good ending" });
    const newer = send(a, "swipe-sheet"); expect(now(a).sheetId).toBe(newer);
    // The first file keeps the frames that came before it, and a link keeps the picture its own site gave it.
    const b = w.as(harry, "swipe.save", { url: LINK }).id, theirs = send(b, "swipe-thumb"), early = send(b, "swipe-sheet"); send(b, "swipe", "video/mp4"); expect(now(b)).toMatchObject({ thumbId: theirs, sheetId: early }); send(b, "swipe", "video/mp4"); expect(now(b)).toMatchObject({ thumbId: theirs, sheetId: null });
  });
  it("shows a saved picture by its small copy once there is one, and never calls that frames", () => {
    const w = world(), a = w.as(harry, "swipe.save", { title: "A screenshot", kind: "static" }).id, send = (to: "swipe" | "swipe-sheet") => { const f = w.as(harry, "file.start", { name: to, type: to === "swipe" ? "image/png" : "image/jpeg", bytes: 1000, what: { to, swipeId: a } }); w.hub("file.ready", { id: f.id, bytes: 1000 }); return f.id; }, now = () => w.as(harry, "swipe.get", { id: a });
    const whole = send("swipe"); expect(now().thumb).toContain(whole); const small = send("swipe-sheet"); expect(now().thumb).toContain(small); expect(now().file!.url).toContain(whole);
    expect(w.as(claude, "file.look", { id: small }).as).toBe("still"); expect(w.as(claude, "file.look", { id: whole }).as).toBe("example");
  });
  it("finds words in what Claude saw, and lets a viewer only look", () => {
    const w = world(), a = w.as(harry, "swipe.save", { url: LINK, title: "A" }); w.as(harry, "swipe.save", { url: "https://example.com/b", title: "B" }); w.as(claude, "swipe.write", { id: a.id, read: { hook: "Black card held up", beats: ["0:00 The referee"], why: "It is odd", copy: "Use a prop" } });
    expect(w.as(viewer, "swipes.list", { q: "black CARD" }).map((s) => s.title)).toEqual(["A"]); expect(w.as(viewer, "swipes.list", { q: "100%" })).toEqual([]); expect(() => w.as(viewer, "swipe.save", { url: LINK })).toThrow(); expect(w.as(helper, "swipe.save", { url: LINK }).already).toBe(true);
  });
  it("300 examples are quick to list", () => { const w = world(); for (let i = 0; i < 300; i++) w.as(harry, "swipe.save", { url: `https://www.tiktok.com/@guy/video/73${String(i).padStart(17, "0")}`, title: `Example ${i}` }); const t = Date.now(); expect(w.as(harry, "swipes.list", {}).length).toBe(300); expect(Date.now() - t).toBeLessThan(400); });
});

describe("partners", () => {
  it("are added from a link alone, and not twice", () => {
    const w = world(), a = w.as(harry, "partner.save", { link: "https://www.youtube.com/@TifoFootball?si=1" }); expect(a).toMatchObject({ name: "TifoFootball", platform: "youtube", state: "idea", link: "https://www.youtube.com/@TifoFootball" });
    expect(() => w.as(mikey, "partner.save", { name: "tifofootball" })).toThrow(/already on the list/); expect(() => w.as(mikey, "partner.save", { name: "Tifo", link: "https://youtube.com/@TifoFootball" })).toThrow(/already on the list|TifoFootball/);
    const b = w.as(mikey, "partner.save", { name: "Pod", platform: "Podcast", followers: 42_000, who: "Mikey" }); expect(b).toMatchObject({ platform: "Podcast", who: "u_mikey" }); expect(w.as(mikey, "partner.save", { id: b.id, state: "asked", platform: "IG" })).toMatchObject({ state: "asked", platform: "instagram", name: "Pod", followers: 42_000 });
    expect(() => w.as(harry, "partner.save", {})).toThrow(/Give the partner a name/); expect(() => w.as(viewer, "partner.save", { name: "No" })).toThrow();
  });
});

describe("the swipe file's own page", () => {
  const all: Wanted = { q: "", platform: "", tag: "", kind: "", hook: "", read: "" };
  it("finds words in what Claude saw, a tag however it is written, and a pasted link", () => {
    const w = world(), a = w.as(harry, "swipe.save", { url: "https://youtu.be/dQw4w9WgXcQ", title: "The slip", tags: ["fm27"], note: "Good ending" }); w.as(claude, "swipe.write", { id: a.id, read: { hook: "Black card held up", beats: ["0:07 The referee laughs"], why: "Odd", copy: "Use a prop" } }); const s = w.as(harry, "swipe.get", { id: a.id });
    for (const f of [{}, { q: "REFEREE slip" }, { q: "prop ending" }, { tag: "FM27" }, { platform: "youtube" }, { read: "yes" }, { q: "https://www.youtube.com/shorts/dQw4w9WgXcQ?si=1" }, { q: "youtu.be/dQw4w9WgXcQ" }]) expect(fits(s, { ...all, ...f }), JSON.stringify(f)).toBe(true);
    for (const f of [{ q: "referee penalty" }, { tag: "fm2" }, { platform: "tiktok" }, { read: "no" }, { kind: "long" }, { q: "https://youtu.be/anotherOne1" }]) expect(fits(s, { ...all, ...f }), JSON.stringify(f)).toBe(false);
    expect(choicesIn([s, { ...s, tags: ["FM27", "ai v ai", "Évolution"] }], (x) => x.tags ?? [])).toEqual(["ai v ai", "Évolution", "fm27"]);
  });
  it("reads times, points and followers the way people write them", () => {
    expect(beatOf("0:08-1:01 Prompt, model picker")).toEqual({ from: 8, time: "0:08–1:01", words: "Prompt, model picker" }); expect(beatOf("6:49 Black card")).toEqual({ from: 409, time: "6:49", words: "Black card" }); expect(beatOf("1:02:03 - Late on")).toEqual({ from: 3723, time: "1:02:03", words: "Late on" });
    expect(beatOf("Ends on a question")).toEqual({ from: null, time: "", words: "Ends on a question" }); expect(beatOf("0:15")).toEqual({ from: null, time: "", words: "0:15" }); expect(beatOf("4:3 crop")).toEqual({ from: null, time: "", words: "4:3 crop" });
    expect(pointsOf("• One\n- Two\nThree")).toEqual([{ point: true, words: "One" }, { point: true, words: "Two" }, { point: false, words: "Three" }]);
    for (const [t, n] of [["42K", 42_000], ["1.2m", 1_200_000], ["42,000", 42_000], [" 950 ", 950], ["3 million followers", 3_000_000], ["lots", null], ["", null], ["-5", null]] as const) expect(followersOf(t), t).toBe(n);
  });
  it("lets a file set the format only where that can be right", () => {
    const link = "https://www.instagram.com/reel/C1a2B3c4/", of = (file: Parameters<typeof formatFrom>[0], url: string | null, kind: Parameters<typeof formatFrom>[0]) => formatFrom(file, { url, kind });
    expect([of("short", null, null), of("static", null, null), of("short", null, "static"), of("static", null, "long")]).toEqual(["short", "static", "short", "static"]);
    // A person's own choice stays, and a screenshot beside a link is not what the post is.
    expect([of("short", null, "long"), of("static", null, "static"), of("static", link, null), of("static", link, "short"), of("long", link, "short"), of(null, null, "static")]).toEqual([null, null, null, null, null, null]); expect(of("short", link, null)).toBe("short");
  });
});

describe("what a phone hands over", () => {
  const YT = "https://www.youtube.com/watch?v=abc123def45&t=5";
  it("finds the link wherever the other app put it", () => {
    const enc = encodeURIComponent;
    // Android: everything written the tidy way. TikTok puts the link inside the text, YouTube the title beside it.
    expect(handedOver(`?title=&text=${enc("Check out Goal Guy's video! #football https://vm.tiktok.com/ZMabc123/")}&url=`)).toEqual({ link: "https://vm.tiktok.com/ZMabc123/", title: "Check out Goal Guy's video! #football" });
    expect(handedOver(`?title=${enc('Watch "The slip" on YouTube')}&text=${enc(YT)}`)).toEqual({ link: YT, title: 'Watch "The slip" on YouTube' }); expect(handedOver(`?url=${enc(YT)}&title=YouTube`)).toEqual({ link: YT, title: null }); expect(handedOver("?title=A+B&text=https%3A%2F%2Fx.com%2Fa%2Fstatus%2F1")).toEqual({ link: "https://x.com/a/status/1", title: "A B" });
    // iPhone: the link stands there as it is, with its own ? and &.
    expect(handedOver(`?url=${YT}`)).toEqual({ link: YT, title: null }); expect(handedOver(`?url=${YT}&title=Look`)).toEqual({ link: YT, title: "Look" }); expect(handedOver("?url=https://vm.tiktok.com/ZMabc/%0Ahttps://www.tiktok.com/").link).toBe("https://vm.tiktok.com/ZMabc/");
    for (const s of ["", "?", "?url=", "?text=hello", "?url=javascript:alert(1)", "?title=%F0%9F%98%80"]) expect(handedOver(s).link, s).toBeNull(); expect(handedOver("?text=%E0%A4%A").link).toBeNull();
  });
});
