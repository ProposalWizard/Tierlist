/** The yes, looked at by somebody who wants to get around it. */
import { beforeEach, describe, expect, it } from "vitest";
import { targetDone, targetFailed } from "../worker/core/posts";
import { claude, harry, START, trusted, world, type World } from "./world";

let w: World, group: string, page: string, vid: string;
beforeEach(() => {
  w = world(); group = w.as(harry, "group.save", { name: "Knowitball" }).id; page = w.as(harry, "account.add", { groupId: group, platform: "practice", name: "Practice" }).id;
  vid = w.as(harry, "video.create", { kind: "short", title: "The slip" }).id; w.upload(harry, vid);
});
const prepare = (o: object = {}) => w.as(claude, "post.prepare", { videoId: vid, at: START + 3600_000, accounts: [{ accountId: page, words: { caption: "The good words" } }], ...o });

describe("a yes is for what the person was looking at", () => {
  it("not for words a chat changed in the meantime", () => {
    const p = prepare(); w.as(claude, "post.words", { targetId: p.targets[0]!.id, words: { caption: "Other words" } });
    expect(() => w.as(harry, "post.approve", { id: p.id, seen: p.print })).toThrow("changed while you were looking"); const now = w.as(harry, "post.get", { id: p.id }); expect(now.state).toBe("draft"); expect(w.as(harry, "post.approve", { id: p.id, seen: now.print }).state).toBe("approved");
  });
  it("nor for another cover, time, version or account", () => {
    const p = prepare(), other = w.as(harry, "account.add", { groupId: group, platform: "practice", name: "Practice two" }).id, cover = () => { const f = w.as(claude, "file.start", { name: "cover.jpg", type: "image/jpeg", bytes: 9, what: { to: "cover", videoId: vid } }); w.hub("file.ready", { id: f.id, bytes: 9 }); }, next = w.upload(harry, vid);
    for (const change of [cover, () => w.as(claude, "post.move", { id: p.id, at: START + 7200_000 }), () => w.as(claude, "post.version", { id: p.id, versionId: next.id }), () => w.as(claude, "post.accounts", { id: p.id, accountIds: [page, other] }), () => w.as(claude, "post.approve" as "post.note", { id: p.id, note: "" })]) {
      const was = w.as(harry, "post.get", { id: p.id }).print; try { change(); } catch { /* the last one: a chat can't say yes, and trying changes nothing */ expect(w.as(harry, "post.approve", { id: p.id, seen: was }).state).toBe("approved"); return; } expect(() => w.as(harry, "post.approve", { id: p.id, seen: was })).toThrow("changed while you were looking");
    }
  });
  it("a note for each other is not part of it", () => { const p = prepare(); w.as(claude, "post.note", { id: p.id, note: "The clip is from Tuesday" }); expect(w.as(harry, "post.approve", { id: p.id, seen: p.print }).state).toBe("approved"); });
  it("a chat can tick 'post it again', but the person still sees that it is a second time", () => {
    const one = prepare(); w.as(harry, "post.approve", { id: one.id }); const wait = prepare({ repeatOk: true, at: START + 9 * 3600_000 }); expect(wait.problems).toContainEqual(expect.objectContaining({ level: "warn", text: expect.stringMatching(/already set to go to Practice.*once more/) }));
    w.in((c) => targetDone(c, c.t.targets.get(one.targets[0]!.id)!, { externalId: "1", link: null, at: c.now, source: "hub" })); const two = w.as(harry, "post.get", { id: wait.id }); expect(two.problems).toContainEqual(expect.objectContaining({ level: "warn", text: expect.stringMatching(/already went to Practice.*once more/) }));
    const yes = w.as(harry, "post.approve", { id: two.id, seen: two.print }); expect(yes.state).toBe("approved"); expect(yes.problems).toEqual([]); // Once he said yes there is nothing left to warn about.
  });

  /** A post that had its yes, and failed on the platform. */
  const failed = () => { const p = prepare(); w.as(harry, "post.approve", { id: p.id }); w.clock.now += 3600_000; w.in((c) => targetFailed(c, c.t.targets.get(p.targets[0]!.id)!, "The platform said no.")); return { id: p.id, target: p.targets[0]!.id }; }, get = (id: string) => w.as(harry, "post.get", { id });
  it("'Try again' sends what had the yes, and nothing a chat put there since", () => {
    const p = failed(); w.as(claude, "post.words", { targetId: p.target, words: { caption: "Other words" } }); expect(() => w.as(claude, "post.retry", { targetId: p.target })).toThrow("new yes");
    expect(() => w.as(harry, "post.retry", { targetId: p.target })).toThrow("changed after the yes"); expect(() => w.as(harry, "post.retry", { targetId: p.target, now: true })).toThrow("changed after the yes"); expect(get(p.id).state).toBe("failed");
    expect(w.as(harry, "post.retry", { targetId: p.target, seen: get(p.id).print }).state).not.toBe("failed"); // He read the new words, so this is his yes for them.
  });
  it("and still works without a fuss when nothing changed", () => { const p = failed(); w.as(harry, "post.retry", { targetId: p.target }); expect(get(p.id).state).not.toBe("failed"); });
  it("moving a failed post doesn't let changed words through either: it waits for a new yes", () => {
    const p = failed(); w.as(claude, "post.words", { targetId: p.target, words: { caption: "Other words" } }); expect(w.as(harry, "post.move", { id: p.id, at: w.clock.now + 7200_000 }).state).toBe("draft"); expect(w.jobs().some((j) => j.kind === "post.step")).toBe(false);
    const q = failed(); expect(w.as(harry, "post.move", { id: q.id, at: w.clock.now + 7200_000 }).state).toBe("approved"); // Nothing was changed there, so his moving it keeps the yes.
  });
});

describe("a yes is never given on the side", () => {
  it("a chat that may pass on a yes passes on the words too, for a video as for a post", () => {
    const v = w.as(harry, "video.get", { id: vid }).versions[0]!.id; expect(() => w.as(trusted, "version.approve", { id: v })).toThrow("own words"); expect(() => w.as(trusted, "version.approve", { id: v, said: "  " })).toThrow("own words"); expect(w.as(trusted, "version.approve", { id: v, said: "looks great, go" }).approvedVia).toBe('passed on by Mikey\'s Claude: "looks great, go"');
  });
  it("posting one account by hand is not a yes for the others in a draft", () => {
    const hand = w.as(harry, "account.add", { groupId: group, platform: "facebook_profile", name: "Mikey on Facebook" }).id, p = prepare({ accounts: [{ accountId: hand }, { accountId: page }] }), t = p.targets.find((x) => x.accountId === hand)!.id;
    expect(() => w.as(harry, "post.handDone", { targetId: t })).toThrow("Other accounts are still waiting"); const now = w.as(harry, "post.get", { id: p.id }); expect(now.state).toBe("draft"); expect(now.approvedBy).toBeNull(); expect(w.jobs().some((j) => j.kind === "post.step")).toBe(false);
    // On its own it is: there is nothing else his yes could be for.
    const q = prepare({ accounts: [{ accountId: hand }] }); expect(w.as(harry, "post.handDone", { targetId: q.targets[0]!.id }).state).toBe("done");
  });
});
