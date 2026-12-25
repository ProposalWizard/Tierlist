/** Holes the long random test found in the rules of posting (./soak.test.ts), each one on its own, and two people at the same post. */
import { describe, expect, it, vi } from "vitest";
import type { Platform } from "../shared/lists";
import type { Account } from "../shared/types";
import { afterRestore, beforeRestore, pack, unpack } from "../worker/core/copies";
import { postMissed, settle, targetDone, targetFailed, targetsOf } from "../worker/core/posts";
import { harry, world } from "./world";

const HOUR = 3_600_000;
function ready(platforms: Platform[]) {
  const w = world(), a = Object.fromEntries(platforms.map((p) => {
    const row = w.as(harry, "account.add", { platform: p, name: `My ${p}` }); if (row.how === "own" || row.how === "service") w.hub("account.joined", { id: row.id, platform: p, how: row.how, externalId: `x-${p}`, name: row.name, personId: harry.personId, sealed: "x" }); return [p, row];
  })) as unknown as Record<Platform, Account>;
  const v = w.as(harry, "video.create", { title: "Real Madrid 2018", words: { caption: "Who is still there?" } }); w.upload(harry, v.id);
  const on = (ps: Platform[]) => ps.map((p) => ({ accountId: a[p].id })), get = (id: string) => w.as(harry, "post.get", { id }), target = (id: string, p: Platform) => w.in((c) => targetsOf(c, id).find((t) => t.accountId === a[p].id)!), jobs = (kind: string) => w.jobs().filter((j) => j.kind === kind).map((j) => j.key);
  const out = (id: string, p: Platform) => w.in((c) => targetDone(c, target(id, p), { externalId: `${p}-${id}`, link: `https://example.com/${p}/${id}`, at: c.now, source: "hub" })), fail = (id: string, p: Platform) => w.in((c) => targetFailed(c, target(id, p), "It said no."));
  return { w, a, v, on, get, target, jobs, out, fail };
}

describe("one account marked as posted by hand", () => {
  it("on a post nobody approved: the others are not approved with it, and nothing hangs", () => {
    const { w, v, on, get, target, jobs } = ready(["instagram", "facebook_profile"]), p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram", "facebook_profile"]) });
    w.as(harry, "post.handDone", { targetId: target(p.id, "facebook_profile").id });
    expect(get(p.id)).toMatchObject({ state: "draft", approvedBy: null }); expect(target(p.id, "facebook_profile").state).toBe("done"); expect(jobs("post.missed")).toEqual([p.id]); expect(jobs("post.step")).toEqual([]);
    w.as(harry, "post.approve", { id: p.id }); expect(get(p.id)).toMatchObject({ state: "approved", approvedBy: "u_harry" }); expect(jobs("post.step")).toEqual([target(p.id, "instagram").id]);
  });
  it("the only one left: then the whole post is out", () => { const { w, v, on, get, target } = ready(["facebook_profile"]), p = w.as(harry, "post.prepare", { videoId: v.id, accounts: on(["facebook_profile"]) }); w.as(harry, "post.handDone", { targetId: target(p.id, "facebook_profile").id }); expect(get(p.id)).toMatchObject({ state: "done", approvedBy: "u_harry" }); });
});

describe("the same video on the same account through two posts", () => {
  /** It failed on Instagram, and before anyone tried again it went there with another post. */
  const twice = () => { const r = ready(["instagram", "facebook_profile"]), { w, v, on, out, fail } = r, now = () => w.clock.now, one = w.as(harry, "post.send", { videoId: v.id, at: now(), accounts: on(["instagram"]) }); fail(one.id, "instagram"); const two = w.as(harry, "post.send", { videoId: v.id, at: now(), accounts: on(["instagram"]) }); return { ...r, one, two, out: () => out(two.id, "instagram") }; };
  it("trying the failed one again says so, on its way or out already, and doesn't send it", () => {
    const { w, one, target, jobs, out } = twice(), again = (more: object = {}) => w.as(harry, "post.retry", { targetId: target(one.id, "instagram").id, ...more });
    expect(() => again()).toThrow(/already set to go to My instagram.*make a new post/); out(); expect(() => again()).toThrow(/already went to My instagram/); expect(() => again({ all: true })).toThrow(/already went/); expect(() => again({ at: w.clock.now + HOUR })).toThrow(/already went/); expect(jobs("post.step")).toEqual([]);
  });
  it("a new yes for the failed one asks too, and sends it when they say \"post it again\"", () => {
    const { w, one, out, get, target } = twice(); out(); const yes = (more: object = {}) => w.as(harry, "post.approve", { id: one.id, at: w.clock.now + HOUR, ...more }); expect(() => yes()).toThrow(/already went to My instagram/); expect(get(one.id).state).toBe("failed"); yes({ repeatOk: true }); expect(get(target(one.id, "instagram").postId)).toMatchObject({ state: "approved", repeatOk: true });
  });
  it("an account that was left out of the post doesn't ask for \"post it again\" any more", () => {
    const { w, v, on, out, target, get } = ready(["instagram", "facebook_profile"]), first = w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) }); out(first.id, "instagram");
    const p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram", "facebook_profile"]) }); expect(() => w.as(harry, "post.approve", { id: p.id })).toThrow(/post it again/);
    w.as(harry, "post.handSkip", { targetId: target(p.id, "instagram").id }); expect(get(p.id).problems.filter((x) => x.level === "stop")).toEqual([]); expect(w.as(harry, "post.approve", { id: p.id })).toMatchObject({ state: "approved", repeatOk: false });
  });
});

describe("a profile brought back from its copy of last night", () => {
  const back = (r: ReturnType<typeof ready>, copy: Uint8Array) => r.w.in((c) => { const was = beforeRestore(c.db); unpack(c.db, copy); return afterRestore(c, "2026-12-27", was); });
  it("remembers what went out since, also from a post the copy doesn't know: the same video asks before it goes there again", () => {
    const r = ready(["instagram"]), { w, v, on, out } = r, copy = pack(w.db), p = w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) }); out(p.id, "instagram"); back(r, copy); back(r, copy);
    expect(w.as(harry, "posts.list", {})).toEqual([]); expect(w.db.all("SELECT videoId FROM published")).toEqual([{ videoId: v.id }]); expect(() => w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) })).toThrow(/already went to My instagram/);
  });
  it("a draft in it still says when its time goes by without a yes, once, and the numbers go on being read", () => {
    const r = ready(["instagram"]), { w, v, on, jobs, a } = r, old = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram"]) }); w.clock.now += 2 * HOUR; w.in((c) => postMissed(c, old.id));
    const p = w.as(harry, "post.prepare", { videoId: v.id, at: w.clock.now + HOUR, accounts: on(["instagram"]) }), copy = pack(w.db); w.clock.now += 5 * HOUR; back(r, copy); expect(jobs("post.missed")).toEqual([p.id]); expect(jobs("account.sync")).toEqual([a.instagram.id]);
  });
  it("what was going out when the copy was made is a message on the phones, not only a red line somewhere", () => {
    const r = ready(["instagram"]), { w, v, on, get, target } = r, p = w.as(harry, "post.send", { videoId: v.id, at: w.clock.now, accounts: on(["instagram"]) }); w.in((c) => { c.t.targets.patch(target(p.id, "instagram").id, { state: "sending" }); settle(c, p.id); });
    const copy = pack(w.db); w.clock.now += 9 * HOUR; w.events.length = 0; back(r, copy); expect(get(p.id)).toMatchObject({ state: "failed" }); expect(target(p.id, "instagram").error).toMatch(/Look on the account first/); expect(w.events.filter((e) => e === "post_failed")).toHaveLength(1);
  });
  it("comes back even when what is there now can't be read any more", () => { const r = ready(["instagram"]), { w } = r, copy = pack(w.db), warn = vi.spyOn(console, "warn").mockImplementation(() => undefined); w.db.run("INSERT INTO targets (id,postId,accountId,words,state,step,changedAt) VALUES ('t1','s1','a1','{','ready','{',1)"); expect(() => back(r, copy)).not.toThrow(); expect(warn).toHaveBeenCalled(); warn.mockRestore(); expect(w.db.all("SELECT id FROM targets")).toEqual([]); });
});
