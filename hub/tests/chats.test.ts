import { beforeEach, describe, expect, it } from "vitest";
import { claude, harry, helper, viewer, world, type World } from "./world";

let w: World; beforeEach(() => { w = world(); });
const made = (title: string, more: object = {}) => w.as(harry, "video.create", { title, who: null, ...more });

describe("what somebody is doing right now", () => {
  it("is shown with the video, moves an idea on to Making and gives it to whoever said it", () => {
    const v = made("Real Madrid 2018"); expect(v.stage).toBe("idea");
    const c = w.as(claude, "video.working", { id: v.id, text: "making the images, posting tonight" }); expect(c.stage).toBe("making"); expect(c.who).toBe("u_mikey");
    const e = w.as(harry, "events.list", { kinds: ["working"] })[0]!; expect(e.data).toEqual({ text: "making the images, posting tonight" }); expect(e.label).toBe("Mikey's Claude"); expect(e.videoId).toBe(v.id);
  });
  it("never moves a video back and never takes it from somebody", () => {
    const v = made("The slip", { who: "Harry", stage: "review" }), c = w.as(claude, "video.working", { id: v.id, text: "fixing the captions" }); expect(c.stage).toBe("review"); expect(c.who).toBe("u_harry");
  });
  it("is not for people who can only look, and not for a video that was put away", () => {
    const v = made("Old one"); expect(() => w.as(viewer, "video.working", { id: v.id, text: "hello" })).toThrow(/look and leave notes/);
    w.as(harry, "video.archive", { id: v.id }); expect(() => w.as(helper, "video.working", { id: v.id, text: "hello" })).toThrow(/put away/);
  });
});

describe("finding what somebody means", () => {
  it("finds a video by id, number, format and number, or title", () => {
    const v = made("Why Raphinha left"), l = made("The whole story of Raphinha", { kind: "long" });
    for (const q of [v.id, "short 1", "short 001", "Why Raphinha left"]) expect(w.as(claude, "video.find", { q }).video?.id).toBe(v.id);
    expect(w.as(claude, "video.find", { q: "long 001" }).video?.id).toBe(l.id);
    expect(() => w.as(claude, "video.find", { q: "001" })).toThrow(/2 videos numbered 001/);
  });
  it("gives the ones it could be when the words only nearly fit", () => {
    const v = made("Why Raphinha left"); made("Cunha slips");
    const r = w.as(claude, "video.find", { q: "the raphinha video" }); expect(r.video).toBeNull(); expect(r.close.map((x) => x.id)).toEqual([v.id]); expect(r.why).toMatch(/no video called/);
    expect(w.as(claude, "video.find", { q: "Mbappe" }).close).toEqual([]);
    const five = w.as(harry, "video.create", { title: "5 clubs that no longer exist" }), three = w.as(harry, "video.create", { title: "Guess the player from 3 clubs, not 5" }); expect(w.as(claude, "video.find", { q: "5 clubs" }).close.map((x) => x.id)).toEqual([five.id]); expect(w.as(claude, "video.find", { q: "clubs 5" }).close.map((x) => x.id).sort()).toEqual([five.id, three.id].sort());
  });
  it("knows what a web link is: an example, one of our posts, or an account", () => {
    const s = w.as(claude, "swipe.save", { url: "https://www.tiktok.com/@someone/video/7400000000000000001?lang=en", title: "A nice one" }), g = w.as(harry, "accounts.list", {}).groups[0]?.id ?? w.as(harry, "group.save", { name: "Main" }).id;
    const a = w.as(harry, "account.add", { groupId: g, platform: "facebook_profile", name: "Harry", byHand: true, url: "https://www.facebook.com/harry.example" });
    w.as(harry, "post.log", { accountId: a.id, link: "https://www.facebook.com/reel/1234567890123456", title: "A reel" });
    expect(w.as(claude, "link.find", { url: "https://www.tiktok.com/@someone/video/7400000000000000001" }).swipeId).toBe(s.id);
    expect(w.as(claude, "link.find", { url: "https://www.facebook.com/reel/1234567890123456" }).post?.title).toBe("A reel");
    expect(w.as(claude, "link.find", { url: "https://www.facebook.com/harry.example" }).account?.id).toBe(a.id);
    expect(w.as(claude, "link.find", { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })).toEqual({ swipeId: null, post: null, account: null });
  });
  it("knows what a small id is part of", () => {
    const v = made("Ids"), r = w.upload(harry, v.id), k = w.as(harry, "note.add", { videoId: v.id, text: "Louder" }), b = w.as(claude, "note.add", { videoId: v.id, text: "Done", parentId: k.id }), d = w.as(harry, "doc.save", { videoId: v.id, kind: "script", body: "One" });
    expect(w.as(claude, "id.find", { id: r.id })).toMatchObject({ what: "version", videoId: v.id, n: 1 }); expect(w.as(claude, "id.find", { id: k.id })).toMatchObject({ what: "note", videoId: v.id }); expect(w.as(claude, "id.find", { id: b.id })).toMatchObject({ what: "answer", in: k.id });
    expect(w.as(claude, "id.find", { id: r.files[0]! })).toMatchObject({ what: "file", videoId: v.id }); expect(w.as(claude, "id.find", { id: "rzzzzzzzzz" })).toBeNull(); expect(w.as(claude, "id.find", { id: d.id })).toBeNull();
    const f = w.as(claude, "file.look", { id: r.files[0]! }); expect(f).toMatchObject({ as: "version", n: 1, videoId: v.id, kind: "video" }); expect(f.url).toMatch(/^https:\/\/hub\.test\/m\//);
  });
});
