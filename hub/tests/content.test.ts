/** What moves into a new hub out of this repository: everything once, and nothing that isn't told yet. */
import { describe, expect, it } from "vitest";
import { harry, world } from "./world";
type Moved = { kind: string; num?: number; key?: string; title: string; stage: string; note?: string | null; script?: string; series?: string | null };
const { gather, HELD } = (await import("../scripts/content.mjs" as string)) as { HELD: RegExp; gather: () => { accounts: object[]; videos: Moved[]; swipes: { title: string; tags: string[] }[]; pages: { title: string; body: string }[]; published: { kind: string; title: string; video?: string }[] } };

describe("what moves in", () => {
  const all = gather();
  it("brings every video once, the numbered ones first", () => {
    const names = all.videos.map((v) => (v.num ? `${v.kind} ${v.num}` : v.key)); expect(names.length).toBeGreaterThan(200); expect(names.filter((n, i) => !n || names.indexOf(n) !== i)).toEqual([]);
    const titles = all.videos.map((v) => `${v.kind} ${v.title}`); expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]); const free = all.videos.findIndex((v) => !v.num); if (free >= 0) expect(all.videos.slice(free).every((v) => !v.num)).toBe(true);
    expect(all.videos.filter((v) => /\((out since|was |working name)/i.test(v.title))).toEqual([]);
  });
  it("takes a new version of a numbered short for that short, and marks what is out as posted", () => {
    // Short 219 was drawn four times, as episodes 53 to 56 of the 3D shorts.
    expect(all.videos.filter((v) => /^shorts3d:05[3-6]$/.test(v.key ?? "")).map((v) => v.title)).toEqual([]); expect(all.videos.filter((v) => v.kind === "short" && v.num === 219).length).toBe(1);
    const out = new Set(all.published.map((p) => p.video).filter(Boolean)); expect(out.size).toBeGreaterThan(45); expect(all.videos.filter((v) => out.has(v.num ? `${v.kind} ${String(v.num).padStart(3, "0")}` : `key ${v.key}`) || (v.num && out.has(`${v.kind} ${v.num}`))).filter((v) => v.stage !== "posted").map((v) => v.title)).toEqual([]);
  });
  it("fills an empty hub, gives the next free number after the last one, and adds nothing the second time", () => {
    const w = world(), put = () => w.hub("load", { by: "Harry", accounts: all.accounts, videos: all.videos, published: all.published, swipes: all.swipes, pages: all.pages } as never) as { videos: number; published: number }; const first = put(); expect(first.videos).toBe(all.videos.length); expect(put()).toEqual({ videos: 0, swipes: 0, published: 0, pages: 0, accounts: 0 });
    const top = Math.max(...w.as(harry, "videos.list", {}).filter((v) => v.kind === "short").map((v) => v.num)); expect(w.as(harry, "video.create", { title: "The next one", kind: "short" }).num).toBe(top + 1);
    // A post that is out belongs to its video, and that video is out.
    const linked = w.db.all<{ title: string; stage: string }>("SELECT p.title, v.stage FROM published p JOIN videos v ON v.id=p.videoId"); expect(linked.length).toBe(all.published.filter((p) => p.video).length); expect(linked.filter((x) => x.stage !== "posted")).toEqual([]);
  });
  it("brings a video with a working name in with that name only, and says nothing about it anywhere else", () => {
    const text = [...all.pages.map((p) => `${p.title}: ${p.body}`), ...all.swipes.map((s) => `${s.title}: ${s.tags.join(" ")}`), ...all.videos.map((v) => `${v.title} ${v.note ?? ""}`)]; expect(text.filter((t) => HELD.test(t)).map((t) => t.slice(0, 40))).toEqual([]);
  });
});
