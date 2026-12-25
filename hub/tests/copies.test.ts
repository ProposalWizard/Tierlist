import { describe, expect, it } from "vitest";
import { afterRestore, pack, unpack } from "../worker/core/copies";
import { claude, harry, mikey, world, type World } from "./world";

/** Three videos on one YouTube account and one by hand: one with a yes, one half way out, one finished. */
function busy() {
  const w = world(), g = w.as(harry, "group.save", { name: "Main" }), yt = w.as(harry, "account.add", { groupId: g.id, platform: "youtube", name: "KnowItBall" }), fb = w.as(harry, "account.add", { groupId: g.id, platform: "facebook_profile", name: "Knowit Ball" });
  w.hub("account.joined", { id: yt.id, platform: "youtube", how: "own", externalId: "UC1", name: "KnowItBall", personId: harry.personId, sealed: "x" });
  const post = (title: string, time: string) => { const v = w.as(mikey, "video.create", { title, kind: "short" }); const ver = w.upload(mikey, v.id); w.as(harry, "version.approve", { id: ver.id }); const p = w.as(mikey, "post.prepare", { videoId: v.id, day: "2026-12-29", time, accounts: [{ accountId: yt.id }, { accountId: fb.id }] }); return w.as(harry, "post.approve", { id: p.id }); };
  const waiting = post("Why the goalkeeper sweats", "18:00"), out = post("Four kits in ten seconds", "19:00"), done = post("The Haaland paradox", "20:00");
  const of = (p: { id: string }, a: { id: string }) => w.db.all<{ id: string }>("SELECT id FROM targets WHERE postId=? AND accountId=?", p.id, a.id)[0]!.id;
  w.db.run("UPDATE targets SET state='sending' WHERE id=?", of(out, yt)); w.db.run("UPDATE posts SET state='sending' WHERE id=?", out.id);
  w.db.run("UPDATE targets SET state='done' WHERE postId=?", done.id); w.db.run("UPDATE posts SET state='done' WHERE id=?", done.id);
  return { w, yt, fb, waiting, out, done, of };
}
const back = (from: World, keepLogins = false) => { const to = world(); if (keepLogins) for (const s of from.db.all<Record<string, string>>("SELECT * FROM secrets")) to.db.run("INSERT INTO secrets (name,sealed,by,at) VALUES (?,?,?,?)", s.name!, s.sealed!, s.by!, s.at!); unpack(to.db, pack(from.db)); to.events.length = 0; return { to, did: to.in((c) => afterRestore(c, "2026-12-27")) }; };

describe("bringing a profile back from its copy", () => {
  it("brings the content back and sends nothing twice", () => {
    const b = busy(), { to, did } = back(b.w); expect(did).toEqual({ posts: 2, accounts: 1 });
    expect(to.as(harry, "videos.list", {}).length ?? 0).toBe(3);
    const a = to.as(harry, "post.get", { id: b.waiting.id }); expect(a.state).toBe("draft"); expect(a.approvedBy).toBeNull(); expect(a.targets.every((t) => t.state === "waiting")).toBe(true);
    const o = to.as(harry, "post.get", { id: b.out.id }); expect(o.state).toBe("failed"); expect(o.targets[0]!.error).toMatch(/Look on the account first/);
    expect(to.as(harry, "post.get", { id: b.done.id }).state).toBe("done");
    expect(to.jobs().filter((j) => j.kind === "post.step")).toEqual([]); expect(to.events).toContain("post_back");
  });
  it("a half-sent one, or one that failed, may be out by now: only a new yes sends it again", () => {
    const b = busy(); b.w.db.run("UPDATE targets SET state='failed' WHERE id=?", b.of(b.waiting, b.yt)); b.w.db.run("UPDATE posts SET state='failed' WHERE id=?", b.waiting.id); const { to } = back(b.w, true);
    for (const p of [b.out, b.waiting]) { const targetId = b.of(p, b.yt), again = (who: typeof harry, seen?: string) => to.as(who, "post.retry", { targetId, seen }); expect(() => again(claude)).toThrow("new yes"); expect(() => again(harry)).toThrow("Read it again"); expect(to.jobs().some((j) => j.kind === "post.step")).toBe(false); expect(again(harry, to.as(harry, "post.get", { id: p.id }).print).approvedBy).toBe("u_harry"); to.db.run("DELETE FROM jobs"); }
  });
  it("shows which accounts need joining again, and leaves the ones whose login is still here", () => {
    const b = busy(), gone = back(b.w).to.as(harry, "accounts.list", {}).accounts, kept = back(b.w, true).to.as(harry, "accounts.list", {}).accounts;
    expect(gone.map((x) => x.state).sort()).toEqual(["lost", "ok"]); expect(gone.find((x) => x.state === "lost")!.platform).toBe("youtube"); expect(kept.every((x) => x.state === "ok")).toBe(true);
  });
  it("a post sent back this way can be given a new yes once the account is back", () => {
    const b = busy(), { to } = back(b.w, true); const p = to.as(harry, "post.approve", { id: b.waiting.id }); expect(p.state).toBe("approved"); expect(to.jobs().some((j) => j.kind === "post.step")).toBe(true);
  });
});

describe("moving the real content in", () => {
  it("keeps write-ups and never doubles or overwrites", () => {
    const w = world(), read = { hook: "A phone in the grass", beats: ["0s: the ball rolls over the lens"], why: "You see what the ball sees", copy: "Film one shot from the grass" };
    const all = { by: "Harry", videos: [{ kind: "short" as const, num: 47, title: "The Football's POV", stage: "making" as const, script: "One line.\n\nTwo lines." }], swipes: [{ url: "https://www.tiktok.com/@someone/video/7412345678901234567", title: "Ball view", views: 1_200_000, seconds: 14, author: "someone", read }], pages: [{ title: "Rules", body: "Say one thing." }], accounts: [{ group: "Main", platform: "youtube" as const, name: "KnowItBall", handle: "@KnowItBallHQ" }] };
    w.hub("load", all); const v = w.as(harry, "videos.list", {})[0]!; expect(v.code).toBe("047"); w.as(mikey, "video.update", { id: v.id, title: "What the ball sees" }); w.hub("load", all);
    expect(w.as(harry, "videos.list", {}).map((x) => x.title)).toEqual(["What the ball sees"]);
    const s = w.as(harry, "swipes.list", {}); expect(s.length).toBe(1); expect(s[0]!.state).toBe("read"); expect(s[0]!.read!.hook).toBe("A phone in the grass"); expect(s[0]!.views).toBe(1_200_000);
    expect(w.as(harry, "docs.list", {}).length).toBe(1); expect(w.as(harry, "accounts.list", {}).accounts.length).toBe(1);
  });
  it("gives a video without a code the next free one, once, even after it is renamed", () => {
    const w = world(), all = { by: "Harry", videos: [{ kind: "short" as const, num: 76, title: "Spurs 2019", stage: "making" as const }, { kind: "short" as const, key: "shorts3d:015", title: "He Dropped The Cup", stage: "script" as const, script: "He'd just won the cup." }] };
    w.hub("load", all); const v = w.as(harry, "videos.list", {}).find((x) => x.title === "He Dropped The Cup")!; expect(v.code).toBe("077"); w.as(harry, "video.update", { id: v.id, title: "Under the bus" }); w.hub("load", all);
    expect(w.as(harry, "videos.list", {}).map((x) => x.code).sort()).toEqual(["076", "077"]);
    expect(() => w.hub("load", { by: "Harry", videos: [{ kind: "short", title: "No code", stage: "idea" }] })).toThrow(/no code and no key/);
  });
});
