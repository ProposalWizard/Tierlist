/** The browser button: it asks for no more than it needs, reads links and names right, and the zip on the site is the one we tested. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanLink, siteOf } from "../shared/link";
import { sheetOf, SHEET_WIDE } from "../shared/sheet";

const from = (p: string) => String(new URL(p, import.meta.url));
const { FOLDER, ZIP, filesIn, pack } = (await import(from("../scripts/button.mjs"))) as { FOLDER: string; ZIP: string; filesIn: (f: string) => { name: string; bytes: Uint8Array }[]; pack: (f: { name: string; bytes: Uint8Array }[]) => Uint8Array };
await import(from("../extension/find.js")); await import(from("../extension/frames.js"));
const on = globalThis as unknown as { location: { href: string; hostname: string }; HubFind: { post(link: string): string | null; named(title: string): { title: string; author: string } }; HubFrames: { moments(length: number, n: number): number[]; clock(s: number, fine?: boolean): string; grid(n: number, ratio: number): { width: number; height: number; w: number; h: number; at: { x: number; y: number }[] } } };
const manifest = JSON.parse(readFileSync(`${FOLDER}/manifest.json`, "utf8")) as { permissions: string[]; optional_host_permissions: string[]; content_scripts: { matches: string[]; js: string[] }[] } & Record<string, unknown>;

describe("the browser button", () => {
  it("is on the site as it is in the folder (run: node scripts/button.mjs)", () => { const files = filesIn(FOLDER); expect(files.map((f) => f.name)).toContain("manifest.json"); expect(Buffer.compare(pack(files), readFileSync(ZIP))).toBe(0); });
  it("asks only for the page you press it on, and may not read other tabs", () => {
    expect(manifest.permissions).toEqual(["activeTab", "scripting", "storage"]); expect(manifest).not.toHaveProperty("host_permissions"); expect(manifest).not.toHaveProperty("externally_connectable"); expect(manifest).not.toHaveProperty("web_accessible_resources");
    // Its small Save runs on the five video sites and nowhere else.
    expect(manifest.content_scripts.length).toBe(1); for (const m of manifest.content_scripts[0]!.matches) expect(siteOf(m.replace("*.", "www.").replace("/*", "/")), m).not.toBe("web");
  });
  it("never lets a page's script near the key", () => {
    for (const f of filesIn(FOLDER).filter((x) => x.name.endsWith(".js"))) { const s = Buffer.from(f.bytes).toString(); expect(s, f.name).not.toMatch(/\beval\(|new Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write/); if (manifest.content_scripts[0]!.js.includes(f.name)) expect(s, f.name).not.toMatch(/x-hub-key|chrome\.storage|\.key\b(?! ===)/); }
  });
  it("knows a video's own link when it sees one", () => {
    on.location = { href: "https://www.tiktok.com/foryou", hostname: "www.tiktok.com" };
    for (const l of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=4", "https://www.youtube.com/shorts/dQw4w9WgXcQ", "https://www.tiktok.com/@guy/video/7301112223334445556", "https://www.instagram.com/guy/reel/C1a2B3c4/", "https://www.instagram.com/p/C1a2B3c4/", "https://x.com/guy/status/1790000000000000000/photo/1", "https://www.facebook.com/watch/?v=123456", "https://www.facebook.com/reel/123456", "/@guy/video/7301112223334445556"]) { const p = on.HubFind.post(l); expect(p, l).toBeTruthy(); expect(siteOf(cleanLink(p!)), l).not.toBe("web"); }
    for (const l of ["https://www.youtube.com/@TifoFootball", "https://www.youtube.com/", "https://www.tiktok.com/@guy", "https://www.instagram.com/guy/", "https://x.com/guy", "https://www.facebook.com/watch/", "https://example.com/watch?v=dQw4w9WgXcQ", "javascript:alert(1)", "https://evilyoutube.com/watch?v=dQw4w9WgXcQ"]) expect(on.HubFind.post(l), l).toBeNull();
  });
  it("takes the video's name out of the page's", () => {
    for (const [t, title, author] of [["(3) The slip - YouTube", "The slip", ""], ['Ana (@ana.b) on Instagram: "The slip #ucl"', "The slip #ucl", "Ana"], ['Ben on X: "What a goal" / X', "What a goal", "Ben"], ["TikTok - Make Your Day", "", ""], ["Home / X", "", ""], ["A - B - C", "A - B - C", ""], ["Reels • Instagram", "", ""], ["YouTube", "", ""]] as const) expect(on.HubFind.named(t), t).toEqual({ title, author });
  });
  it("spreads its frames over the whole video, wherever it is stopped", () => {
    for (const n of [12, 16, 20, 24]) { const m = on.HubFrames.moments(100, n); expect(m.length).toBe(n); expect(new Set(m).size).toBe(n); expect(Math.min(...m)).toBeGreaterThan(0); expect(Math.max(...m)).toBeLessThan(100); const half = m.slice(0, n / 2).sort((a, b) => a - b); for (let i = 1; i < half.length; i++) expect(half[i]! - half[i - 1]!).toBeLessThan(26); }
    expect([on.HubFrames.clock(409), on.HubFrames.clock(3.25, true), on.HubFrames.clock(3725)]).toEqual(["6:49", "0:03.2", "1:02:05"]);
  });
  it("puts its frames on one picture the way the hub does, never wider than a chat should pay for", () => {
    for (const [sec, w, h] of [[8, 1080, 1920], [45, 1080, 1920], [200, 1080, 1920], [45, 1920, 1080], [900, 1920, 1080], [30, 1080, 1080]] as const) { const hub = sheetOf(sec, w, h), mine = on.HubFrames.grid(hub.at.length, h / w); expect(mine).toEqual({ width: hub.width, height: hub.height, w: hub.w, h: hub.h, at: hub.at }); }
    // Stopped early: fewer frames, the same size each.
    for (const n of [1, 2, 3, 7, 13, 16]) for (const r of [16 / 9, 9 / 16]) { const g = on.HubFrames.grid(n, r); expect(g.at).toHaveLength(n); expect(g.width).toBeLessThanOrEqual(SHEET_WIDE); expect(g.w).toBeLessThan(250); for (const a of g.at) { expect(a.x + g.w).toBeLessThan(g.width); expect(a.y + g.h).toBeLessThan(g.height); } }
  });
});
